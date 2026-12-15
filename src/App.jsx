import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './components/Home';
import Productos from './components/Productos';
import DetalleProducto from './components/DetalleProducto';
import Categorias from './components/Categorias';
import Ofertas from './components/Ofertas';
import Nosotros from './components/Nosotros';
import Blogs, { DetalleBlog } from './components/Blogs';
import Contacto from './components/Contacto';
import CarritoCheckout from './components/CarritoCheckout';
import PagoResultado, { PagoRechazado } from './components/PagoResultado';
import LoginRegistro from './components/LoginRegistro';
import MisCompras, { DetalleMiCompra } from './components/MisCompras';
import AdminLayout from './components/admin/AdminLayout';
import AdminInicio from './components/admin/AdminInicio';
import AdminProductos from './components/admin/AdminProductos';
import AdminProductoDetalle from './components/admin/AdminProductoDetalle';
import AdminCriticos from './components/admin/AdminCriticos';
import AdminOrdenes from './components/admin/AdminOrdenes';
import AdminOrdenDetalle from './components/admin/AdminOrdenDetalle';
import AdminCategorias from './components/admin/AdminCategorias';
import AdminUsuarios from './components/admin/AdminUsuarios';
import RutaProtegida, { NoEncontrado, YaConectado } from './components/RutaProtegida';
import useCarrito from './hooks/useCarrito';
import {
  getProductos, getCategorias, loginUsuario, registrarUsuario, cerrarSesion, restaurarSesion, registrarOrden
} from './data/data';
import { onSesionExpirada } from './services/api';
import { puedeVerPanel, puedeVerSeccion, inicioPanel } from './services/permisos';

export default function App() {
  const navigate = useNavigate();
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [usuario, setUsuario] = useState(null);
  const [cargandoSesion, setCargandoSesion] = useState(true);
  const [errorConexion, setErrorConexion] = useState('');
  const [aviso, setAviso] = useState(null); // { tipo, texto } mensaje breve arriba de la página
  const carrito = useCarrito();

  const cargarCatalogo = async () => {
    try {
      const [prods, cats] = await Promise.all([getProductos(), getCategorias()]);
      setProductos(prods);
      setCategorias(cats);
      carrito.sincronizar(prods);
      setErrorConexion('');
    } catch (e) {
      setErrorConexion(e.message);
    }
  };

  // Al abrir o recargar la app: se carga el catálogo y se restaura la sesión guardada (validándola con el backend).
  useEffect(() => {
    cargarCatalogo();
    restaurarSesion()
      .then(setUsuario)
      .finally(() => setCargandoSesion(false));
    // Si el token no se puede renovar, se cierra la sesión en pantalla y se pide iniciar sesión.
    onSesionExpirada(() => {
      setUsuario(null);
      setAviso({ tipo: 'warning', texto: 'Tu sesión expiró. Inicia sesión nuevamente.' });
      navigate('/login');
    });
  }, []);

  const mostrarAviso = (tipo, texto) => setAviso({ tipo, texto });

  const agregarAlCarrito = (producto) => {
    const resultado = carrito.agregar(producto);
    mostrarAviso(resultado.ok ? 'success' : 'warning', resultado.mensaje);
  };

  // Pago: se envía la compra al backend (POST /boletas → 201). El servidor valida stock, calcula el total y descuenta.
  const pagar = async (cliente) => {
    const boleta = await registrarOrden(carrito.carrito, cliente);
    carrito.vaciar();
    cargarCatalogo(); // el stock cambió
    navigate(`/compra/exito/${boleta.id}`, { state: { boleta } });
  };

  const iniciarSesion = async (correo, password, desde) => {
    const u = await loginUsuario(correo, password);
    setUsuario(u);
    setAviso(null);
    navigate(desde || (puedeVerPanel(u) ? inicioPanel(u) : '/'), { replace: true });
  };

  const registrarse = async (datos) => {
    const u = await registrarUsuario(datos);
    setUsuario(u);
    mostrarAviso('success', `¡Bienvenido/a ${u.nombre}! Tu cuenta fue creada.`);
    navigate('/', { replace: true });
  };

  const salir = async () => {
    await cerrarSesion();
    setUsuario(null);
    mostrarAviso('info', 'Cerraste sesión.');
    navigate('/');
  };

  const conSeccion = (seccion, elemento) => (
    <RutaProtegida usuario={usuario} cargando={cargandoSesion} permitido={(u) => puedeVerSeccion(u, seccion)}>
      {elemento}
    </RutaProtegida>
  );

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar carritoCount={carrito.cantidad} totalCarrito={carrito.total} usuario={usuario} onSalir={salir} />

      <main className="flex-grow-1" id="contenido">
        {errorConexion && (
          <div className="container mt-3"><div className="alert alert-danger" id="errorConexion">{errorConexion}</div></div>
        )}
        {aviso && (
          <div className="container mt-3">
            <div className={`alert alert-${aviso.tipo} alert-dismissible py-2 mb-0`} role="status" id="avisoGlobal">
              {aviso.texto}
              <button type="button" className="btn-close" aria-label="Cerrar" onClick={() => setAviso(null)}></button>
            </div>
          </div>
        )}

        <Routes>
          {/* Tienda (pública) */}
          <Route path="/" element={<Home productos={productos} agregarAlCarrito={agregarAlCarrito} />} />
          <Route path="/productos" element={<Productos productos={productos} categorias={categorias} agregarAlCarrito={agregarAlCarrito} />} />
          <Route path="/productos/:id" element={<DetalleProducto productos={productos} agregarAlCarrito={agregarAlCarrito} />} />
          <Route path="/categorias" element={<Categorias categorias={categorias} productos={productos} agregarAlCarrito={agregarAlCarrito} />} />
          <Route path="/ofertas" element={<Ofertas productos={productos} agregarAlCarrito={agregarAlCarrito} />} />
          <Route path="/nosotros" element={<Nosotros />} />
          <Route path="/blog" element={<Blogs />} />
          <Route path="/blog/:id" element={<DetalleBlog />} />
          <Route path="/contacto" element={<Contacto usuario={usuario} />} />
          <Route path="/carrito" element={
            <CarritoCheckout key={usuario?.id || 'invitado'} carrito={carrito} usuario={usuario} onPagar={pagar} />
          } />
          <Route path="/compra/rechazada" element={<PagoRechazado />} />
          <Route path="/login" element={usuario && !cargandoSesion ? <YaConectado usuario={usuario} />
            : <LoginRegistro key="login" modo="login" onLogin={iniciarSesion} onRegistro={registrarse} />} />
          <Route path="/registro" element={usuario && !cargandoSesion ? <YaConectado usuario={usuario} />
            : <LoginRegistro key="registro" modo="registro" onLogin={iniciarSesion} onRegistro={registrarse} />} />

          {/* Cliente con sesión */}
          <Route path="/compra/exito/:id" element={
            <RutaProtegida usuario={usuario} cargando={cargandoSesion}><PagoResultado /></RutaProtegida>
          } />
          <Route path="/mis-compras" element={
            <RutaProtegida usuario={usuario} cargando={cargandoSesion}><MisCompras /></RutaProtegida>
          } />
          <Route path="/mis-compras/:id" element={
            <RutaProtegida usuario={usuario} cargando={cargandoSesion}><DetalleMiCompra /></RutaProtegida>
          } />

          {/* Panel: administrador y vendedor. Cada sección revisa el rol (vendedor: solo productos y órdenes). */}
          <Route path="/admin" element={
            <RutaProtegida usuario={usuario} cargando={cargandoSesion} permitido={puedeVerPanel}>
              <AdminLayout usuario={usuario} />
            </RutaProtegida>
          }>
            <Route index element={<Navigate to={usuario ? inicioPanel(usuario) : '/login'} replace />} />
            <Route path="dashboard" element={conSeccion('dashboard', <AdminInicio />)} />
            <Route path="productos" element={conSeccion('productos', <AdminProductos usuario={usuario} onCatalogoCambiado={cargarCatalogo} />)} />
            <Route path="productos/:id" element={conSeccion('productos', <AdminProductoDetalle />)} />
            <Route path="criticos" element={conSeccion('criticos', <AdminCriticos />)} />
            <Route path="ordenes" element={conSeccion('ordenes', <AdminOrdenes />)} />
            <Route path="ordenes/:id" element={conSeccion('ordenes', <AdminOrdenDetalle usuario={usuario} onCatalogoCambiado={cargarCatalogo} />)} />
            <Route path="categorias" element={conSeccion('categorias', <AdminCategorias />)} />
            <Route path="usuarios" element={conSeccion('usuarios', <AdminUsuarios usuario={usuario} />)} />
          </Route>

          <Route path="*" element={<NoEncontrado />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}
