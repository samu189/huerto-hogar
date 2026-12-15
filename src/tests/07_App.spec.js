// Pruebas de integración de la app completa: rutas (React Router), sesión persistente, rutas protegidas por rol y compra.
import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import App from '../App';
import { leerSesion } from '../services/api';
import {
  simularApi, limpiarTodo, iniciarSesionPrueba, esperar, fireEvent, screen,
  PRODUCTOS_API, CATEGORIAS, ADMIN, VENDEDOR, CLIENTE, BOLETA
} from './helpers';

const CATALOGO = { 'GET /productos': { data: PRODUCTOS_API }, 'GET /categorias': { data: CATEGORIAS } };
const montarApp = (ruta) => render(<MemoryRouter initialEntries={[ruta]}><App /></MemoryRouter>);
const escribir = (id, valor) => fireEvent.change(document.getElementById(id), { target: { value: valor } });

describe('App con rutas y sesión', () => {
  afterEach(() => limpiarTodo());

  it('Visitante: carga el catálogo, agrega al carrito y el carrito queda guardado en localStorage', async () => {
    simularApi(CATALOGO);
    montarApp('/');
    await esperar(() => document.querySelectorAll('#destacados article').length === 2);
    fireEvent.click(document.querySelectorAll('#destacados button')[0]);
    expect(document.getElementById('avisoGlobal').textContent).toContain('se agregó al carrito');
    expect(document.getElementById('btnCarrito').textContent).toContain('Carrito (1) - $1.990');
    expect(JSON.parse(localStorage.getItem('hh_carrito')).length).toBe(1);
    fireEvent.click(document.querySelector('#avisoGlobal .btn-close'));
    expect(document.getElementById('avisoGlobal')).toBeNull();
  });

  it('Visitante en una URL protegida va a /login; tras iniciar sesión vuelve a la página pedida', async () => {
    const llamadas = simularApi({ ...CATALOGO, 'POST /auth/login': { data: { token: 't', refreshToken: 'r', usuario: CLIENTE } },
      'GET /boletas/mis-boletas': { data: [BOLETA] } });
    montarApp('/mis-compras');
    await esperar(() => document.getElementById('formLogin'));
    expect(document.getElementById('avisoLoginRequerido')).not.toBeNull();
    escribir('acc-correo', 'cliente@gmail.com');
    escribir('acc-password', 'cliente123');
    fireEvent.click(screen.getByText('Entrar'));
    await esperar(() => document.getElementById('listaMisCompras'));
    expect(leerSesion().usuario.rol).toBe('CLIENTE');
    expect(llamadas.some((l) => l.url === '/auth/login')).toBeTrue();
  });

  it('Cliente: no puede entrar al panel (/admin/dashboard muestra Acceso restringido)', async () => {
    iniciarSesionPrueba(CLIENTE);
    simularApi({ ...CATALOGO, 'GET /auth/me': { data: CLIENTE } });
    montarApp('/admin/dashboard');
    await esperar(() => document.getElementById('accesoDenegado'));
    expect(screen.queryByText('Panel Admin')).toBeNull();
  });

  it('Vendedor: la sesión se restaura al recargar; entra a productos y órdenes pero no a usuarios', async () => {
    iniciarSesionPrueba(VENDEDOR);
    simularApi({ ...CATALOGO, 'GET /auth/me': { data: VENDEDOR }, 'GET /boletas': { data: [BOLETA] } });
    const r = montarApp('/admin');
    await esperar(() => document.getElementById('tablaProductos'));
    expect(document.querySelectorAll('#menuPanel a').length).toBe(2);
    r.unmount();
    montarApp('/admin/usuarios');
    await esperar(() => document.getElementById('accesoDenegado'));
  });

  it('Admin: login redirige al dashboard; cerrar sesión revoca el token y vuelve a la tienda', async () => {
    const llamadas = simularApi({
      ...CATALOGO,
      'POST /auth/login': { data: { token: 't', refreshToken: 'r', usuario: ADMIN } },
      'GET /usuarios': { data: [ADMIN] }, 'GET /boletas': { data: [] }, 'GET /productos/stock-critico': { data: [] },
      'POST /auth/logout': { status: 204 }
    });
    montarApp('/login');
    await esperar(() => document.getElementById('formLogin'));
    escribir('acc-correo', 'admin@duoc.cl');
    escribir('acc-password', 'admin123');
    fireEvent.click(screen.getByText('Entrar'));
    await esperar(() => document.getElementById('metricaUsuarios'));
    fireEvent.click(screen.getByText('Cerrar Sesión'));
    await esperar(() => document.getElementById('avisoGlobal')?.textContent.includes('Cerraste sesión'));
    expect(llamadas.some((l) => l.url === '/auth/logout')).toBeTrue();
    expect(leerSesion()).toBeNull();
  });

  it('Compra completa: el checkout envía la boleta, vacía el carrito y muestra el resultado en /compra/exito/:id', async () => {
    iniciarSesionPrueba(CLIENTE);
    localStorage.setItem('hh_carrito', JSON.stringify([{ id: 1, nombre: 'Semillas de Tomate', precio: 1990, stock: 45, cantidad: 2 }]));
    const llamadas = simularApi({ ...CATALOGO, 'GET /auth/me': { data: CLIENTE }, 'POST /boletas': { status: 201, data: BOLETA } });
    montarApp('/carrito');
    await esperar(() => document.getElementById('chk-calle')?.value === 'Av. Paicaví 890');
    fireEvent.click(document.getElementById('btnPagar'));
    await esperar(() => document.getElementById('numeroBoleta'));
    expect(llamadas.find((l) => l.url === '/boletas').cuerpo.items).toEqual([{ productoId: 1, cantidad: 2 }]);
    expect(JSON.parse(localStorage.getItem('hh_carrito'))).toEqual([]);
  });

  it('Registro: crea la cuenta, inicia sesión y da la bienvenida', async () => {
    simularApi({ ...CATALOGO, 'POST /auth/registro': { status: 201, data: { token: 't', refreshToken: 'r', usuario: { ...CLIENTE, nombre: 'Ana' } } } });
    montarApp('/registro');
    await esperar(() => document.getElementById('formRegistro'));
    escribir('acc-run', '19011029K');
    escribir('acc-nombre', 'Ana');
    escribir('acc-apellido', 'Rojas');
    escribir('acc-correo', 'ana@gmail.com');
    escribir('acc-password', 'ana1234');
    fireEvent.change(document.getElementById('reg-region'), { target: { value: 'Región de Tarapacá' } });
    fireEvent.change(document.getElementById('reg-comuna'), { target: { value: 'Iquique' } });
    escribir('acc-direccion', 'Calle 1');
    fireEvent.click(screen.getByText('Registrarme'));
    await esperar(() => document.getElementById('avisoGlobal')?.textContent.includes('Bienvenido/a Ana'));
  });

  it('Con sesión iniciada, /login muestra "Ya iniciaste sesión"', async () => {
    iniciarSesionPrueba(CLIENTE);
    simularApi({ ...CATALOGO, 'GET /auth/me': { data: CLIENTE } });
    montarApp('/login');
    await esperar(() => document.getElementById('yaConectado'));
  });

  it('Sesión vencida que no se puede renovar: cierra la sesión y lleva a /login con un aviso', async () => {
    iniciarSesionPrueba(CLIENTE, 'vencido', 'revocado');
    simularApi({ ...CATALOGO, 'GET /auth/me': { data: CLIENTE }, 'GET /boletas/mis-boletas': { status: 401, data: {} },
      'POST /auth/refresh': { status: 401, data: { mensaje: 'Refresh token ya utilizado o revocado' } } });
    montarApp('/mis-compras');
    await esperar(() => document.getElementById('formLogin'));
    expect(document.getElementById('avisoGlobal').textContent).toContain('Tu sesión expiró');
    expect(leerSesion()).toBeNull();
  });

  it('Sin backend muestra el error de conexión; una URL inexistente muestra la página 404', async () => {
    simularApi({ 'GET /productos': 'RED', 'GET /categorias': 'RED' });
    montarApp('/no-existe');
    await esperar(() => document.getElementById('errorConexion'));
    expect(document.getElementById('noEncontrado')).not.toBeNull();
  });

  it('Rutas de la tienda: blog, nosotros, contacto, ofertas, categorías, detalle y pago rechazado', async () => {
    simularApi(CATALOGO);
    const rutas = [['/blog', 'Blog y Consejos Verdes'], ['/nosotros', 'Sobre HuertoHogar'], ['/contacto', 'Contáctanos'],
      ['/ofertas', '¡Ofertas Exclusivas'], ['/categorias', 'Nuestras Categorías'], ['/productos', 'Catálogo de Productos'],
      ['/blog/1', 'Cómo iniciar tu primer huerto en el balcón'], ['/compra/rechazada', 'No se pudo realizar el pago.']];
    for (const [ruta, texto] of rutas) {
      const r = montarApp(ruta);
      expect(await screen.findByText(new RegExp(texto.replace(/[.*+?^${}()|[\]\\¡]/g, '.')))).toBeTruthy();
      r.unmount();
    }
    const d = montarApp('/productos/2');
    expect(await screen.findByText('Código: HE001')).toBeTruthy();
    d.unmount();
  });
});
