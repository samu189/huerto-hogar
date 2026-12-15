// Pruebas del panel de administración y vendedor: restricciones por rol, CRUD contra la API simulada y confirmaciones.
import React from 'react';
import AdminLayout from '../components/admin/AdminLayout';
import AdminInicio from '../components/admin/AdminInicio';
import AdminProductos from '../components/admin/AdminProductos';
import AdminProductoDetalle from '../components/admin/AdminProductoDetalle';
import AdminCriticos from '../components/admin/AdminCriticos';
import AdminOrdenes from '../components/admin/AdminOrdenes';
import AdminOrdenDetalle from '../components/admin/AdminOrdenDetalle';
import AdminCategorias from '../components/admin/AdminCategorias';
import AdminUsuarios from '../components/admin/AdminUsuarios';
import {
  renderConRouter, simularApi, limpiarTodo, iniciarSesionPrueba, esperar, fireEvent, screen,
  PRODUCTOS_API, CATEGORIAS, ADMIN, VENDEDOR, CLIENTE, BOLETA
} from './helpers';

const escribir = (id, valor) => fireEvent.change(document.getElementById(id), { target: { value: valor } });
const filas = (id) => document.querySelectorAll(`#${id} tbody tr`).length;

describe('Panel de administración', () => {
  afterEach(() => limpiarTodo());

  it('Menú lateral: ADMIN ve 6 secciones; VENDEDOR solo Productos y Órdenes', () => {
    const r = renderConRouter(<AdminLayout usuario={ADMIN} />);
    expect(document.querySelectorAll('#menuPanel a').length).toBe(6);
    expect(screen.getByText('Panel Admin')).toBeTruthy();
    r.unmount();
    renderConRouter(<AdminLayout usuario={VENDEDOR} />);
    const textos = [...document.querySelectorAll('#menuPanel a')].map((a) => a.textContent);
    expect(textos).toEqual(['📦 Productos', '🧾 Órdenes']);
  });

  it('Dashboard: calcula métricas con datos reales (sin contar anuladas) y alerta stock crítico', async () => {
    iniciarSesionPrueba(ADMIN);
    simularApi({
      'GET /productos': { data: PRODUCTOS_API }, 'GET /usuarios': { data: [ADMIN, VENDEDOR, CLIENTE] },
      'GET /boletas': { data: [BOLETA, { ...BOLETA, id: 8, estado: 'ANULADA', total: 1000 }] },
      'GET /productos/stock-critico': { data: [PRODUCTOS_API[1]] }
    });
    renderConRouter(<AdminInicio />);
    await esperar(() => document.getElementById('metricaCompras'));
    expect(document.getElementById('metricaCompras').textContent).toBe('1');
    expect(document.getElementById('metricaVentas').textContent).toBe('$3.980');
    expect(document.getElementById('metricaUsuarios').textContent).toBe('3');
    expect(document.getElementById('alertaCriticos').textContent).toContain('1');
    expect(filas('tablaOrdenes')).toBe(2);
  });

  it('Dashboard: muestra el error si la API falla', async () => {
    iniciarSesionPrueba(ADMIN);
    simularApi({ 'GET /productos': 'RED' });
    renderConRouter(<AdminInicio />);
    expect(await screen.findByText(/No se pudo conectar/)).toBeTruthy();
  });

  it('Productos (VENDEDOR): solo lista y botón Ver, sin formulario ni acciones de edición', async () => {
    iniciarSesionPrueba(VENDEDOR);
    simularApi({ 'GET /productos': { data: PRODUCTOS_API }, 'GET /categorias': { data: CATEGORIAS } });
    renderConRouter(<AdminProductos usuario={VENDEDOR} />);
    await esperar(() => filas('tablaProductos') === 2);
    expect(document.getElementById('formProducto')).toBeNull();
    expect(screen.queryByText('Editar')).toBeNull();
    expect(screen.getAllByText('Ver')[0].getAttribute('href')).toBe('/admin/productos/1');
  });

  it('Productos (ADMIN): valida en tiempo real, crea con POST y avisa al catálogo', async () => {
    iniciarSesionPrueba(ADMIN);
    const avisar = jasmine.createSpy('catalogo');
    const llamadas = simularApi({
      'GET /productos': { data: PRODUCTOS_API }, 'GET /categorias': { data: CATEGORIAS },
      'POST /productos': { status: 201, data: { ...PRODUCTOS_API[0], id: 3 } }
    });
    renderConRouter(<AdminProductos usuario={ADMIN} onCatalogoCambiado={avisar} />);
    await esperar(() => filas('tablaProductos') === 2);
    fireEvent.click(document.getElementById('btnGuardarProducto'));
    expect(document.querySelectorAll('#formProducto .is-invalid').length).toBe(5);
    escribir('prod-codigo', 'AB');
    expect(document.getElementById('prod-codigo-error').textContent).toContain('al menos 3');
    escribir('prod-codigo', 'SE003');
    escribir('prod-nombre', 'Semillas de Cilantro');
    fireEvent.change(document.getElementById('prod-categoriaId'), { target: { value: '1' } });
    escribir('prod-precio', '1500');
    escribir('prod-stock', '20');
    escribir('prod-stockCritico', '4');
    fireEvent.click(document.getElementById('prod-oferta'));
    escribir('prod-precioOferta', '2000');
    expect(document.getElementById('prod-precioOferta-error').textContent).toContain('menor');
    escribir('prod-precioOferta', '1200');
    fireEvent.click(document.getElementById('btnGuardarProducto'));
    await esperar(() => document.getElementById('avisoExito'));
    const post = llamadas.find((l) => l.metodo === 'POST');
    expect(post.cuerpo).toEqual(jasmine.objectContaining({ codigo: 'SE003', precio: 1500, stock: 20, stockCritico: 4, oferta: true, precioOferta: 1200, categoriaId: 1 }));
    expect(avisar).toHaveBeenCalled();
  });

  it('Productos (ADMIN): editar usa PUT; eliminar pide confirmación y muestra el 409 de la API', async () => {
    iniciarSesionPrueba(ADMIN);
    const llamadas = simularApi({
      'GET /productos': { data: PRODUCTOS_API }, 'GET /categorias': { data: CATEGORIAS },
      'PUT /productos/1': { data: PRODUCTOS_API[0] },
      'DELETE /productos/1': { status: 409, data: { mensaje: 'No se puede eliminar Semillas de Tomate: ya tiene ventas registradas.' } }
    });
    renderConRouter(<AdminProductos usuario={ADMIN} />);
    await esperar(() => filas('tablaProductos') === 2);
    fireEvent.click(screen.getAllByText('Editar')[0]);
    expect(document.getElementById('prod-codigo').value).toBe('SE001');
    expect(screen.getByText('Editando producto #1')).toBeTruthy();
    escribir('prod-stock', '50');
    fireEvent.click(document.getElementById('btnGuardarProducto'));
    await esperar(() => llamadas.some((l) => l.metodo === 'PUT'));
    expect(llamadas.find((l) => l.metodo === 'PUT').cuerpo.stock).toBe(50);
    await esperar(() => document.getElementById('avisoExito'));
    fireEvent.click(screen.getAllByText('Eliminar')[0]);
    expect(document.getElementById('modalConfirmacion')).not.toBeNull();
    fireEvent.click(document.getElementById('btnCancelarConfirmacion'));
    expect(llamadas.some((l) => l.metodo === 'DELETE')).toBeFalse();
    fireEvent.click(screen.getAllByText('Eliminar')[0]);
    fireEvent.click(document.getElementById('btnConfirmar'));
    expect(await screen.findByText(/ya tiene ventas registradas/)).toBeTruthy();
  });

  it('Productos: "Reponer" abre la edición del producto desde la URL (?editar=2) y se puede cancelar', async () => {
    iniciarSesionPrueba(ADMIN);
    simularApi({ 'GET /productos': { data: PRODUCTOS_API }, 'GET /categorias': { data: CATEGORIAS } });
    renderConRouter(<AdminProductos usuario={ADMIN} />, { ruta: '/admin/productos?editar=2' });
    await esperar(() => document.getElementById('prod-codigo').value === 'HE001');
    fireEvent.click(screen.getByText('Cancelar'));
    expect(document.getElementById('prod-codigo').value).toBe('');
  });

  it('Detalle de producto y stock crítico', async () => {
    iniciarSesionPrueba(VENDEDOR);
    simularApi({ 'GET /productos/2': { data: PRODUCTOS_API[1] }, 'GET /productos/stock-critico': { data: [PRODUCTOS_API[1]] } });
    const r = renderConRouter(<AdminProductoDetalle />, { ruta: '/admin/productos/2', path: '/admin/productos/:id' });
    expect(await screen.findByText('HE001')).toBeTruthy();
    expect(screen.getByText('4 unidades').className).toContain('bg-danger');
    r.unmount();
    renderConRouter(<AdminCriticos />);
    await esperar(() => document.querySelector('#listaCriticos li'));
    expect(screen.getByText('Reponer').getAttribute('href')).toBe('/admin/productos?editar=2');
  });

  it('Stock crítico vacío muestra mensaje de éxito', async () => {
    iniciarSesionPrueba(ADMIN);
    simularApi({ 'GET /productos/stock-critico': { data: [] } });
    renderConRouter(<AdminCriticos />);
    expect(await screen.findByText(/Todo el inventario tiene stock suficiente/)).toBeTruthy();
  });

  it('Órdenes: lista con filtro por estado', async () => {
    iniciarSesionPrueba(VENDEDOR);
    simularApi({ 'GET /boletas': { data: [BOLETA, { ...BOLETA, id: 8, estado: 'ENTREGADA' }] } });
    renderConRouter(<AdminOrdenes />);
    await esperar(() => filas('tablaOrdenes') === 2);
    fireEvent.change(document.getElementById('filtroEstado'), { target: { value: 'ENTREGADA' } });
    expect(filas('tablaOrdenes')).toBe(1);
    fireEvent.change(document.getElementById('filtroEstado'), { target: { value: 'ANULADA' } });
    expect(document.getElementById('sinOrdenes')).not.toBeNull();
  });

  it('Detalle de orden (VENDEDOR): solo ve el detalle, sin acciones', async () => {
    iniciarSesionPrueba(VENDEDOR);
    simularApi({ 'GET /boletas/7': { data: BOLETA } });
    renderConRouter(<AdminOrdenDetalle usuario={VENDEDOR} />, { ruta: '/admin/ordenes/7', path: '/admin/ordenes/:id' });
    expect(await screen.findByText(/Dejar con conserje/)).toBeTruthy();
    expect(document.getElementById('accionesOrden')).toBeNull();
  });

  it('Detalle de orden (ADMIN): flujo de estados, anular con confirmación y eliminar solo si está anulada', async () => {
    iniciarSesionPrueba(ADMIN);
    const avisar = jasmine.createSpy('catalogo');
    const llamadas = simularApi({
      'GET /boletas/7': { data: BOLETA },
      'PUT /boletas/7/estado': (c, cuerpo) => ({ data: { ...BOLETA, estado: cuerpo.estado } }),
      'DELETE /boletas/7': { status: 204 },
      'GET /boletas': { data: [] }
    });
    renderConRouter(<AdminOrdenDetalle usuario={ADMIN} onCatalogoCambiado={avisar} />, {
      ruta: '/admin/ordenes/7', path: '/admin/ordenes/:id', extra: [['/admin/ordenes', <p id="listaOrdenes">lista</p>]]
    });
    await esperar(() => document.getElementById('btnEstadoENVIADA'));
    expect(document.getElementById('btnEstadoENTREGADA')).toBeNull(); // no se salta pasos
    fireEvent.click(document.getElementById('btnEstadoANULADA'));
    expect(document.getElementById('modalConfirmacion')).not.toBeNull();
    fireEvent.click(document.getElementById('btnConfirmar'));
    await esperar(() => document.getElementById('estadoActual').textContent === 'ANULADA');
    expect(avisar).toHaveBeenCalled();
    expect(document.getElementById('btnEstadoENVIADA')).toBeNull();
    fireEvent.click(document.getElementById('btnEliminarOrden'));
    fireEvent.click(document.getElementById('btnConfirmar'));
    await esperar(() => document.getElementById('listaOrdenes'));
    expect(llamadas.map((l) => l.metodo)).toContain('DELETE');
  });

  it('Detalle de orden (ADMIN): marcar como ENVIADA y mostrar error 409 de la API', async () => {
    iniciarSesionPrueba(ADMIN);
    simularApi({
      'GET /boletas/7': { data: BOLETA },
      'PUT /boletas/7/estado': { status: 409, data: { mensaje: 'No se puede pasar una boleta de PAGADA a ENVIADA' } }
    });
    renderConRouter(<AdminOrdenDetalle usuario={ADMIN} />, { ruta: '/admin/ordenes/7', path: '/admin/ordenes/:id' });
    await esperar(() => document.getElementById('btnEstadoENVIADA'));
    fireEvent.click(document.getElementById('btnEstadoENVIADA'));
    expect(await screen.findByText(/No se puede pasar/)).toBeTruthy();
  });

  it('Categorías: valida el nombre, crea y elimina con confirmación (deshabilitado si tiene productos)', async () => {
    iniciarSesionPrueba(ADMIN);
    const cats = [...CATEGORIAS, { id: 3, nombre: 'Vacía' }];
    const llamadas = simularApi({
      'GET /categorias': { data: cats }, 'GET /productos': { data: PRODUCTOS_API },
      'POST /categorias': { status: 201, data: { id: 4, nombre: 'Macetas' } }, 'DELETE /categorias/3': { status: 204 }
    });
    renderConRouter(<AdminCategorias />);
    await esperar(() => document.querySelectorAll('#listaCategorias li').length === 3);
    fireEvent.click(document.getElementById('btnCrearCategoria'));
    expect(document.getElementById('nuevaCategoria-error')).not.toBeNull();
    escribir('nuevaCategoria', 'Macetas');
    fireEvent.click(document.getElementById('btnCrearCategoria'));
    await esperar(() => document.getElementById('avisoExito'));
    const botones = document.querySelectorAll('#listaCategorias button');
    expect(botones[0].disabled).toBeTrue();
    fireEvent.click(botones[2]);
    fireEvent.click(document.getElementById('btnConfirmar'));
    await esperar(() => llamadas.some((l) => l.metodo === 'DELETE'));
  });

  it('Categorías: muestra el 409 si el nombre ya existe', async () => {
    iniciarSesionPrueba(ADMIN);
    simularApi({
      'GET /categorias': { data: CATEGORIAS }, 'GET /productos': { data: [] },
      'POST /categorias': { status: 409, data: { mensaje: 'Ya existe la categoría Semillas' } }
    });
    renderConRouter(<AdminCategorias />);
    escribir('nuevaCategoria', 'Semillas');
    fireEvent.click(document.getElementById('btnCrearCategoria'));
    expect(await screen.findByText('Ya existe la categoría Semillas')).toBeTruthy();
  });

  it('Usuarios: crea con todos los campos del Anexo, edita sin cambiar contraseña y muestra el 409 al eliminar con compras', async () => {
    iniciarSesionPrueba(ADMIN);
    const llamadas = simularApi({
      'GET /usuarios': { data: [ADMIN, CLIENTE] },
      'POST /usuarios': { status: 201, data: {} },
      'PUT /usuarios/3': { data: CLIENTE },
      'DELETE /usuarios/3': { status: 409, data: { mensaje: 'No se puede eliminar a Pedro Hacker: tiene 1 compra(s) registrada(s)' } }
    });
    renderConRouter(<AdminUsuarios usuario={ADMIN} />);
    await esperar(() => filas('tablaUsuarios') === 2);
    fireEvent.click(document.getElementById('btnGuardarUsuario'));
    expect(document.querySelectorAll('#formUsuario .is-invalid').length).toBeGreaterThan(5);
    escribir('usr-run', '19011029K');
    escribir('usr-nombre', 'Luis');
    escribir('usr-apellido', 'Pérez Soto');
    escribir('usr-correo', 'luis@duoc.cl');
    escribir('usr-password', 'clave12');
    fireEvent.change(document.getElementById('usr-region'), { target: { value: 'Región de Atacama' } });
    fireEvent.change(document.getElementById('usr-comuna'), { target: { value: 'Copiapó' } });
    escribir('usr-direccion', 'Calle Atacama 1');
    fireEvent.click(document.getElementById('btnGuardarUsuario'));
    await esperar(() => document.getElementById('avisoExito'));
    expect(llamadas.find((l) => l.metodo === 'POST').cuerpo).toEqual(jasmine.objectContaining({ run: '19011029K', rol: 'VENDEDOR', comuna: 'Copiapó' }));
    // Editar: la contraseña puede quedar vacía
    fireEvent.click(screen.getAllByText('Editar')[1]);
    expect(document.getElementById('usr-run').value).toBe('333333333');
    fireEvent.click(document.getElementById('btnGuardarUsuario'));
    await esperar(() => llamadas.some((l) => l.metodo === 'PUT'));
    expect(llamadas.find((l) => l.metodo === 'PUT').cuerpo.password).toBe('');
    // Eliminar: su propia cuenta está deshabilitada; el cliente con compras devuelve 409
    const eliminar = screen.getAllByText('Eliminar');
    expect(eliminar[0].disabled).toBeTrue();
    fireEvent.click(eliminar[1]);
    fireEvent.click(document.getElementById('btnConfirmar'));
    expect(await screen.findByText(/tiene 1 compra\(s\) registrada\(s\)/)).toBeTruthy();
  });

  it('Usuarios: cancelar edición y error 400 con detalle por campo', async () => {
    iniciarSesionPrueba(ADMIN);
    simularApi({
      'GET /usuarios': { data: [ADMIN] },
      'PUT /usuarios/1': { status: 400, data: { mensaje: 'Datos inválidos', detalles: ['run: RUN inválido'] } }
    });
    renderConRouter(<AdminUsuarios usuario={ADMIN} />);
    await esperar(() => filas('tablaUsuarios') === 1);
    fireEvent.click(screen.getByText('Editar'));
    expect(document.getElementById('usr-rol').disabled).toBeTrue(); // no se cambia su propio rol
    fireEvent.click(document.getElementById('btnGuardarUsuario'));
    expect(await screen.findByText('run: RUN inválido')).toBeTruthy();
    fireEvent.click(screen.getByText('Cancelar'));
    expect(document.getElementById('usr-run').value).toBe('');
  });
});
