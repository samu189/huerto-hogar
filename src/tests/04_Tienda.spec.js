// Pruebas de los componentes de la tienda: renderizado, props, renderizado condicional, eventos y DOM.
import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Home from '../components/Home';
import Productos from '../components/Productos';
import DetalleProducto from '../components/DetalleProducto';
import TarjetaProducto from '../components/TarjetaProducto';
import Categorias from '../components/Categorias';
import Ofertas from '../components/Ofertas';
import Nosotros from '../components/Nosotros';
import Blogs, { DetalleBlog } from '../components/Blogs';
import PagoResultado, { PagoRechazado } from '../components/PagoResultado';
import MisCompras, { DetalleMiCompra } from '../components/MisCompras';
import { normalizarProducto } from '../data/data';
import {
  renderConRouter, simularApi, limpiarTodo, iniciarSesionPrueba, esperar, fireEvent, screen,
  PRODUCTOS_API, CATEGORIAS, ADMIN, VENDEDOR, CLIENTE, BOLETA
} from './helpers';

const PRODUCTOS = PRODUCTOS_API.map(normalizarProducto);

describe('Componentes de la tienda', () => {
  afterEach(() => limpiarTodo());

  it('Navbar: usa <header> y <nav>, muestra carrito y botones de acceso sin sesión', () => {
    const { container } = render(<MemoryRouter><Navbar carritoCount={2} totalCarrito={3980} usuario={null} onSalir={() => {}} /></MemoryRouter>);
    expect(container.querySelector('header nav')).not.toBeNull();
    expect(screen.getByText('Carrito (2) - $3.980')).toBeTruthy();
    expect(screen.getByText('Iniciar Sesión')).toBeTruthy();
    expect(container.querySelectorAll('.navbar-nav .nav-link').length).toBe(7);
  });

  it('Navbar: el panel aparece solo para ADMIN y VENDEDOR; el cliente solo ve "Mis Compras"', () => {
    const salir = jasmine.createSpy('salir');
    const r1 = render(<MemoryRouter><Navbar carritoCount={0} totalCarrito={0} usuario={ADMIN} onSalir={salir} /></MemoryRouter>);
    expect(screen.getByText('Panel Admin')).toBeTruthy();
    fireEvent.click(screen.getByText('Cerrar Sesión'));
    expect(salir).toHaveBeenCalled();
    r1.unmount();
    const r2 = render(<MemoryRouter><Navbar carritoCount={0} totalCarrito={0} usuario={VENDEDOR} onSalir={salir} /></MemoryRouter>);
    expect(screen.getByText('Panel Vendedor').getAttribute('href')).toBe('/admin/productos');
    r2.unmount();
    render(<MemoryRouter><Navbar carritoCount={0} totalCarrito={0} usuario={CLIENTE} onSalir={salir} /></MemoryRouter>);
    expect(screen.queryByText(/Panel/)).toBeNull();
    expect(screen.getByText('Mis Compras')).toBeTruthy();
  });

  it('Footer y Home: footer semántico y 3 productos destacados en <article>', () => {
    const agregar = jasmine.createSpy('agregar');
    const { container } = renderConRouter(<><Home productos={PRODUCTOS} agregarAlCarrito={agregar} /><Footer /></>);
    expect(container.querySelector('footer')).not.toBeNull();
    expect(container.querySelectorAll('#destacados article').length).toBe(2);
    fireEvent.click(container.querySelectorAll('#destacados button')[0]);
    expect(agregar).toHaveBeenCalledWith(PRODUCTOS[0]);
  });

  it('TarjetaProducto: precio tachado en oferta, badge de stock crítico y botón deshabilitado si está agotado', () => {
    const { container, rerender } = renderConRouter(<TarjetaProducto producto={PRODUCTOS[0]} agregarAlCarrito={() => {}} />);
    expect(container.querySelector('.text-decoration-line-through').textContent).toBe('$2.500');
    expect(container.querySelector('.badge.bg-success')).not.toBeNull();
    rerender(<MemoryRouter><TarjetaProducto producto={{ ...PRODUCTOS[1], stock: 0 }} agregarAlCarrito={() => {}} /></MemoryRouter>);
    expect(screen.getByText('Agotado').className).toContain('bg-danger');
    expect(screen.getByText('🛒 Añadir').disabled).toBeTrue();
  });

  it('Productos: filtra por nombre y por categoría, y muestra un mensaje si no hay resultados', () => {
    const { container } = renderConRouter(<Productos productos={PRODUCTOS} categorias={CATEGORIAS} agregarAlCarrito={() => {}} />);
    expect(container.querySelectorAll('#lista-productos article').length).toBe(2);
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'mace' } });
    expect(container.querySelectorAll('#lista-productos article').length).toBe(1);
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Categoría'), { target: { value: 'Semillas' } });
    expect(container.querySelector('#lista-productos h3').textContent).toBe('Semillas de Tomate');
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'zzz' } });
    expect(container.querySelector('#sinResultados')).not.toBeNull();
  });

  it('Productos: los filtros vienen de la URL y sin categorías usa las de los productos', () => {
    const { container } = renderConRouter(<Productos productos={PRODUCTOS} agregarAlCarrito={() => {}} />, { ruta: '/productos?categoria=Herramientas' });
    expect(container.querySelectorAll('#lista-productos article').length).toBe(1);
    expect(container.querySelectorAll('#filtroCategoria option').length).toBe(3);
  });

  it('DetalleProducto: busca por id en el catálogo y, si no está, lo pide a la API', async () => {
    const agregar = jasmine.createSpy('agregar');
    const r = renderConRouter(<DetalleProducto productos={PRODUCTOS} agregarAlCarrito={agregar} />, { ruta: '/productos/1', path: '/productos/:id' });
    expect(screen.getByText('Código: SE001')).toBeTruthy();
    fireEvent.click(screen.getByText('🛒 Añadir al Carrito'));
    expect(agregar).toHaveBeenCalled();
    r.unmount();
    simularApi({ 'GET /productos/2': { data: PRODUCTOS_API[1] } });
    renderConRouter(<DetalleProducto productos={[]} agregarAlCarrito={agregar} />, { ruta: '/productos/2', path: '/productos/:id' });
    expect(await screen.findByText('Macetero')).toBeTruthy();
  });

  it('DetalleProducto: muestra el error 404 de la API', async () => {
    simularApi({ 'GET /productos/99': { status: 404, data: { mensaje: 'Producto 99 no encontrado' } } });
    renderConRouter(<DetalleProducto productos={[]} agregarAlCarrito={() => {}} />, { ruta: '/productos/99', path: '/productos/:id' });
    expect(await screen.findByText('Producto 99 no encontrado')).toBeTruthy();
  });

  it('Categorías y Ofertas: agrupan productos y muestran mensajes cuando no hay', () => {
    const { container, unmount } = renderConRouter(<Categorias categorias={[...CATEGORIAS, { id: 3, nombre: 'Vacía' }]} productos={PRODUCTOS} agregarAlCarrito={() => {}} />);
    expect(container.querySelectorAll('section').length).toBe(3);
    expect(screen.getByText('No hay productos disponibles en esta categoría.')).toBeTruthy();
    unmount();
    const r = renderConRouter(<Ofertas productos={PRODUCTOS} agregarAlCarrito={() => {}} />);
    expect(r.container.querySelectorAll('#listaOfertas article').length).toBe(1);
    r.unmount();
    renderConRouter(<Ofertas productos={[PRODUCTOS[1]]} agregarAlCarrito={() => {}} />);
    expect(screen.getByText('Por ahora no hay ofertas activas.')).toBeTruthy();
  });

  it('Nosotros: incluye un video embebido (iframe de YouTube) y el equipo', () => {
    const { container } = render(<Nosotros />);
    const video = container.querySelector('#videoNosotros');
    expect(video.tagName).toBe('IFRAME');
    expect(video.getAttribute('src')).toContain('youtube-nocookie.com/embed/');
    expect(container.querySelectorAll('li').length).toBe(3);
  });

  it('Blog: lista de entradas en <article>, detalle por URL con video y entrada inexistente', () => {
    const r = renderConRouter(<Blogs />);
    expect(r.container.querySelectorAll('article').length).toBe(2);
    r.unmount();
    const d = renderConRouter(<DetalleBlog />, { ruta: '/blog/1', path: '/blog/:id' });
    expect(d.container.querySelector('#videoBlog')).not.toBeNull();
    d.unmount();
    const d2 = renderConRouter(<DetalleBlog />, { ruta: '/blog/2', path: '/blog/:id' });
    expect(d2.container.querySelector('iframe')).toBeNull();
    d2.unmount();
    renderConRouter(<DetalleBlog />, { ruta: '/blog/9', path: '/blog/:id' });
    expect(screen.getByText('La entrada que buscas no existe.')).toBeTruthy();
  });

  it('PagoResultado: usa la boleta recibida o la pide por id al recargar; PagoRechazado no registra la compra', async () => {
    iniciarSesionPrueba(CLIENTE);
    simularApi({ 'GET /boletas/7': { data: BOLETA }, 'GET /boletas/8': { status: 403, data: { mensaje: 'Solo puedes ver tus propias boletas' } } });
    const r = renderConRouter(<PagoResultado />, { ruta: '/compra/exito/7', path: '/compra/exito/:id' });
    expect(await screen.findByText(/Boleta N° 7/)).toBeTruthy();
    expect(screen.getByText('Total Pagado: $3.980')).toBeTruthy();
    r.unmount();
    const r2 = renderConRouter(<PagoResultado />, { ruta: '/compra/exito/8', path: '/compra/exito/:id' });
    expect(await screen.findByText('Solo puedes ver tus propias boletas')).toBeTruthy();
    r2.unmount();
    renderConRouter(<PagoRechazado />);
    expect(screen.getByText('No se pudo realizar el pago.')).toBeTruthy();
  });

  it('Mis Compras: lista con enlaces al detalle; detalle por id y lista vacía', async () => {
    iniciarSesionPrueba(CLIENTE);
    simularApi({ 'GET /boletas/mis-boletas': { data: [BOLETA] }, 'GET /boletas/7': { data: { ...BOLETA, departamento: 'Depto 4' } } });
    const r = renderConRouter(<MisCompras />);
    await esperar(() => r.container.querySelector('#listaMisCompras a'));
    expect(r.container.querySelector('#listaMisCompras a').getAttribute('href')).toBe('/mis-compras/7');
    r.unmount();
    const d = renderConRouter(<DetalleMiCompra />, { ruta: '/mis-compras/7', path: '/mis-compras/:id' });
    expect(await screen.findByText(/Depto 4/)).toBeTruthy();
    d.unmount();
    simularApi({ 'GET /boletas/mis-boletas': { data: [] } });
    renderConRouter(<MisCompras />);
    expect(await screen.findByText(/Todavía no tienes compras/)).toBeTruthy();
  });

  it('Mis Compras: muestra el error de la API', async () => {
    iniciarSesionPrueba(CLIENTE);
    simularApi({ 'GET /boletas/mis-boletas': 'RED' });
    renderConRouter(<MisCompras />);
    expect(await screen.findByText(/No se pudo conectar/)).toBeTruthy();
  });
});
