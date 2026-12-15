import React from 'react';
import { NavLink, Outlet } from 'react-router';
import { esAdmin, pestanasPermitidas } from '../../services/permisos';
import { TITULOS } from './comun';

/**
 * Estructura del panel: menú lateral visible (cada opción es una ruta /admin/...) y el contenido al centro (<Outlet />).
 * El menú solo muestra las secciones que el rol puede ver: ADMIN todas; VENDEDOR solo productos y órdenes.
 */
export default function AdminLayout({ usuario }) {
  return (
    <div className="container-fluid py-4">
      <div className="row">
        <aside className="col-md-3 col-lg-2 mb-4">
          <nav className="bg-light p-3 rounded shadow-sm" aria-label="Menú del panel">
            <h2 className="h5 fw-bold text-success mb-1">{esAdmin(usuario) ? 'Panel Admin' : 'Panel Vendedor'}</h2>
            <p className="small text-muted mb-3">{usuario.nombre} · {usuario.rol}</p>
            <div className="nav flex-column nav-pills gap-1" id="menuPanel">
              {pestanasPermitidas(usuario).map((id) => (
                <NavLink key={id} to={`/admin/${id}`}
                  className={({ isActive }) => `nav-link text-start ${isActive ? 'active bg-success' : 'text-dark'}`}>
                  {TITULOS[id]}
                </NavLink>
              ))}
            </div>
          </nav>
        </aside>
        <section className="col-md-9 col-lg-10">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
