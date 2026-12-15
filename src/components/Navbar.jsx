import React from 'react';
import { Link, NavLink } from 'react-router';
import { puedeVerPanel, nombrePanel, inicioPanel } from '../services/permisos';

const ENLACES = [
  { ruta: '/', texto: 'Home', fin: true },
  { ruta: '/productos', texto: 'Productos' },
  { ruta: '/categorias', texto: 'Categorías' },
  { ruta: '/ofertas', texto: 'Ofertas' },
  { ruta: '/nosotros', texto: 'Nosotros' },
  { ruta: '/blog', texto: 'Blog' },
  { ruta: '/contacto', texto: 'Contacto' }
];

// Encabezado del sitio: <header> con la barra de navegación (<nav>) de Bootstrap, responsiva con botón hamburguesa.
export default function Navbar({ carritoCount, totalCarrito, usuario, onSalir }) {
  return (
    <header className="sticky-top shadow-sm">
      <nav className="navbar navbar-expand-lg navbar-light bg-light" aria-label="Navegación principal">
        <div className="container">
          <Link className="navbar-brand fw-bold text-success fs-4" to="/">🌱 HuertoHogar</Link>

          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navContent"
            aria-controls="navContent" aria-expanded="false" aria-label="Abrir menú">
            <span className="navbar-toggler-icon"></span>
          </button>

          <div className="collapse navbar-collapse" id="navContent">
            <ul className="navbar-nav me-auto mb-2 mb-lg-0">
              {ENLACES.map((e) => (
                <li className="nav-item" key={e.ruta}>
                  <NavLink to={e.ruta} end={e.fin}
                    className={({ isActive }) => `nav-link ${isActive ? 'fw-bold text-success active' : ''}`}>
                    {e.texto}
                  </NavLink>
                </li>
              ))}
            </ul>

            <div className="d-flex flex-wrap flex-lg-nowrap align-items-center gap-2">
              <Link className="btn btn-success btn-sm d-flex align-items-center gap-2 text-nowrap" to="/carrito" id="btnCarrito">
                <i className="bi bi-cart-fill" aria-hidden="true"></i>
                <span>Carrito ({carritoCount}) - ${totalCarrito.toLocaleString('es-CL')}</span>
              </Link>

              {usuario ? (
                <div className="dropdown">
                  <button className="btn btn-outline-secondary btn-sm dropdown-toggle" type="button" data-bs-toggle="dropdown"
                    aria-expanded="false" id="menuUsuario">
                    👤 {usuario.nombre}
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end">
                    <li><span className="dropdown-item-text small text-muted">Rol: {usuario.rol}</span></li>
                    {/* El panel solo aparece para administrador y vendedor; el cliente solo ve la tienda */}
                    {puedeVerPanel(usuario) && (
                      <li><Link className="dropdown-item" to={inicioPanel(usuario)}>{nombrePanel(usuario)}</Link></li>
                    )}
                    <li><Link className="dropdown-item" to="/mis-compras">Mis Compras</Link></li>
                    <li><hr className="dropdown-divider" /></li>
                    <li><button className="dropdown-item text-danger" type="button" onClick={onSalir}>Cerrar Sesión</button></li>
                  </ul>
                </div>
              ) : (
                <>
                  <Link className="btn btn-outline-primary btn-sm text-nowrap" to="/login">Iniciar Sesión</Link>
                  <Link className="btn btn-primary btn-sm text-nowrap" to="/registro">Crear Cuenta</Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
