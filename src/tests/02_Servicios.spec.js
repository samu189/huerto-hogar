// Pruebas de la integración REST con axios: interceptores, renovación del token y capa de servicios.
import { api, ApiError, mensajeDeError, leerSesion, onSesionExpirada } from '../services/api';
import * as datos from '../data/data';
import { puedeVerPanel, puedeVerSeccion, inicioPanel, nombrePanel, pestanasPermitidas, esAdmin } from '../services/permisos';
import { simularApi, limpiarTodo, iniciarSesionPrueba, PRODUCTOS_API, ADMIN, CLIENTE, BOLETA } from './helpers';

describe('Servicios REST (axios)', () => {
  afterEach(() => limpiarTodo());

  it('La instancia de axios usa la URL base de la API y un tiempo límite', () => {
    expect(api.defaults.baseURL).toContain('/api/v1');
    expect(api.defaults.timeout).toBe(10000);
  });

  it('El interceptor agrega Authorization: Bearer <token> si hay sesión, y no lo agrega en rutas públicas', async () => {
    const llamadas = simularApi({ 'GET /boletas': { data: [] }, 'GET /productos': { data: [] } });
    iniciarSesionPrueba(ADMIN, 'abc123');
    await datos.getOrdenes();
    await datos.getProductos();
    expect(llamadas[0].auth).toBe('Bearer abc123');
    expect(llamadas[1].auth).toBeUndefined();
  });

  it('Login guarda token, refresh y usuario en localStorage (la sesión sobrevive a recargar)', async () => {
    const llamadas = simularApi({ 'POST /auth/login': { data: { token: 't1', refreshToken: 'r1', usuario: ADMIN } } });
    const u = await datos.loginUsuario('admin@duoc.cl', 'admin123');
    expect(u.rol).toBe('ADMIN');
    expect(llamadas[0].cuerpo).toEqual({ correo: 'admin@duoc.cl', password: 'admin123' });
    expect(leerSesion()).toEqual({ token: 't1', refreshToken: 'r1', usuario: ADMIN });
  });

  it('Con 401 renueva el token UNA vez (aunque fallen varias llamadas a la vez) y repite las peticiones', async () => {
    iniciarSesionPrueba(CLIENTE, 'vencido', 'r-viejo');
    const llamadas = simularApi({
      'GET /boletas/mis-boletas': (config) => (config.headers.Authorization === 'Bearer nuevo' ? { data: [BOLETA] } : { status: 401, data: { mensaje: 'El token expiró' } }),
      'GET /auth/me': (config) => (config.headers.Authorization === 'Bearer nuevo' ? { data: CLIENTE } : { status: 401, data: {} }),
      'POST /auth/refresh': { data: { token: 'nuevo', refreshToken: 'r-nuevo', usuario: CLIENTE } }
    });
    const [compras, yo] = await Promise.all([datos.getMisOrdenes(), datos.restaurarSesion()]);
    expect(compras.length).toBe(1);
    expect(yo.correo).toBe('cliente@gmail.com');
    expect(llamadas.filter((l) => l.url === '/auth/refresh').length).toBe(1);
    expect(llamadas.find((l) => l.url === '/auth/refresh').cuerpo).toEqual({ refreshToken: 'r-viejo' });
    expect(leerSesion().refreshToken).toBe('r-nuevo');
  });

  it('Si el refresh falla: borra la sesión, avisa a la app y lanza "Tu sesión expiró"', async () => {
    iniciarSesionPrueba(CLIENTE, 'vencido', 'r-revocado');
    const aviso = jasmine.createSpy('sesionExpirada');
    onSesionExpirada(aviso);
    simularApi({ 'GET /boletas/mis-boletas': { status: 401, data: {} }, 'POST /auth/refresh': { status: 401, data: { mensaje: 'Refresh token ya utilizado' } } });
    await expectAsync(datos.getMisOrdenes()).toBeRejectedWith(jasmine.objectContaining({ estado: 401, message: 'Tu sesión expiró. Inicia sesión nuevamente.' }));
    expect(leerSesion()).toBeNull();
    expect(aviso).toHaveBeenCalled();
    onSesionExpirada(null);
  });

  it('Convierte los errores en ApiError: respuesta del servidor, sin conexión y error local', async () => {
    simularApi({ 'POST /productos': { status: 400, data: { mensaje: 'Datos inválidos', detalles: ['precio: no puede ser negativo'] } } });
    iniciarSesionPrueba(ADMIN);
    await expectAsync(datos.saveProducto({ codigo: 'X01', nombre: 'X', precio: -1, stock: 1, categoriaId: 1 }))
      .toBeRejectedWith(jasmine.objectContaining({ estado: 400, detalles: ['precio: no puede ser negativo'] }));
    simularApi({ 'GET /productos': 'RED' });
    await expectAsync(datos.getProductos()).toBeRejectedWith(jasmine.objectContaining({ estado: 0, message: jasmine.stringMatching('No se pudo conectar') }));
    expect(mensajeDeError(new Error('falló antes')).message).toBe('falló antes');
    const e = new ApiError('ya', 409);
    expect(mensajeDeError(e)).toBe(e);
    expect(mensajeDeError({ response: { status: 500, data: null } }).message).toBe('Error 500');
  });

  it('CRUD de productos: POST para crear, PUT para editar, DELETE para eliminar (y normaliza la categoría)', async () => {
    iniciarSesionPrueba(ADMIN);
    const llamadas = simularApi({
      'POST /productos': { status: 201, data: PRODUCTOS_API[0] },
      'PUT /productos/1': { data: PRODUCTOS_API[0] },
      'DELETE /productos/1': { status: 204 },
      'GET /productos/1': { data: PRODUCTOS_API[0] },
      'GET /productos/stock-critico': { data: [PRODUCTOS_API[1]] }
    });
    const creado = await datos.saveProducto({ codigo: 'SE001', nombre: 'Semillas de Tomate', precio: '2500', stock: '45', stockCritico: '', categoriaId: '1', oferta: true, precioOferta: '1990' });
    expect(creado.categoria).toBe('Semillas');
    expect(llamadas[0].cuerpo).toEqual(jasmine.objectContaining({ precio: 2500, stock: 45, stockCritico: null, categoriaId: 1, precioOferta: 1990 }));
    await datos.saveProducto({ id: 1, codigo: 'SE001', nombre: 'X', precio: 1, stock: 1, stockCritico: 3, categoriaId: 1, oferta: false });
    expect(llamadas[1].metodo).toBe('PUT');
    expect(llamadas[1].cuerpo.precioOferta).toBeNull();
    expect(await datos.deleteProducto(1)).toBeNull();
    expect((await datos.getProducto(1)).categoriaId).toBe(1);
    expect((await datos.getStockCritico())[0].nombre).toBe('Macetero');
  });

  it('Categorías, usuarios y boletas llaman a los endpoints correctos', async () => {
    iniciarSesionPrueba(ADMIN);
    const llamadas = simularApi({
      'GET /categorias': { data: [] }, 'POST /categorias': { status: 201, data: { id: 3 } }, 'DELETE /categorias/3': { status: 204 },
      'GET /usuarios': { data: [] }, 'POST /usuarios': { status: 201, data: {} }, 'PUT /usuarios/5': { data: {} }, 'DELETE /usuarios/5': { status: 204 },
      'POST /boletas': { status: 201, data: BOLETA }, 'GET /boletas/7': { data: BOLETA },
      'PUT /boletas/7/estado': { data: { ...BOLETA, estado: 'ENVIADA' } }, 'DELETE /boletas/7': { status: 204 }
    });
    await datos.getCategorias(); await datos.saveCategoria('Macetas'); await datos.deleteCategoria(3);
    await datos.getUsuarios();
    await datos.saveUsuario({ run: ' 19011029k ', nombre: 'Luis', fechaNacimiento: '' });
    await datos.saveUsuario({ id: 5, run: '19011029K', nombre: 'Luis' });
    await datos.deleteUsuario(5);
    const boleta = await datos.registrarOrden([{ id: 1, cantidad: 2, precio: 99 }], {
      nombre: ' Pedro ', apellido: 'Hacker', correo: 'p@gmail.com', calle: 'Calle 1', depto: '', region: 'R', comuna: 'C', indicaciones: '' });
    await datos.getOrden(7); await datos.cambiarEstadoOrden(7, 'ENVIADA'); await datos.deleteOrden(7);
    expect(boleta.id).toBe(7);
    const usuarioNuevo = llamadas.find((l) => l.metodo === 'POST' && l.url === '/usuarios');
    expect(usuarioNuevo.cuerpo.run).toBe('19011029K');
    expect(usuarioNuevo.cuerpo.fechaNacimiento).toBeNull();
    expect(usuarioNuevo.cuerpo.id).toBeUndefined();
    const compra = llamadas.find((l) => l.url === '/boletas' && l.metodo === 'POST').cuerpo;
    expect(compra.items).toEqual([{ productoId: 1, cantidad: 2 }]); // el precio NO viaja al servidor
    expect(compra.despacho).toEqual(jasmine.objectContaining({ nombre: 'Pedro', departamento: null, indicaciones: null }));
    expect(llamadas.map((l) => `${l.metodo} ${l.url}`)).toContain('PUT /boletas/7/estado');
  });

  it('Cerrar sesión llama a /auth/logout y borra la sesión aunque el servidor falle', async () => {
    iniciarSesionPrueba(CLIENTE);
    const llamadas = simularApi({ 'POST /auth/logout': { status: 500, data: {} } });
    await datos.cerrarSesion();
    expect(llamadas[0].url).toBe('/auth/logout');
    expect(leerSesion()).toBeNull();
    await datos.cerrarSesion(); // sin sesión no llama al servidor
    expect(llamadas.length).toBe(1);
  });

  it('Restaurar sesión: sin token devuelve null; si /auth/me falla borra la sesión', async () => {
    expect(await datos.restaurarSesion()).toBeNull();
    iniciarSesionPrueba(CLIENTE, 't', null);
    simularApi({ 'GET /auth/me': { status: 401, data: {} } });
    expect(await datos.restaurarSesion()).toBeNull();
    expect(leerSesion()).toBeNull();
  });

  it('Utilidades de productos y permisos por rol', () => {
    const p = datos.normalizarProducto(PRODUCTOS_API[1]);
    expect(p.categoria).toBe('Herramientas');
    expect(p.precioOferta).toBe(4500);
    expect(datos.precioVigente(datos.normalizarProducto(PRODUCTOS_API[0]))).toBe(1990);
    expect(datos.umbralCritico(p)).toBe(5);
    expect(datos.enStockCritico(p)).toBeTrue();
    expect(datos.SIGUIENTES_ESTADOS.PAGADA).toEqual(['ENVIADA', 'ANULADA']);
    expect(esAdmin(ADMIN)).toBeTrue();
    expect(puedeVerPanel(CLIENTE)).toBeFalse();
    expect(puedeVerPanel(null)).toBeFalse();
    expect(pestanasPermitidas({ rol: 'VENDEDOR' })).toEqual(['productos', 'ordenes']);
    expect(puedeVerSeccion({ rol: 'VENDEDOR' }, 'usuarios')).toBeFalse();
    expect(inicioPanel(ADMIN)).toBe('/admin/dashboard');
    expect(inicioPanel({ rol: 'VENDEDOR' })).toBe('/admin/productos');
    expect(nombrePanel({ rol: 'VENDEDOR' })).toBe('Panel Vendedor');
  });
});
