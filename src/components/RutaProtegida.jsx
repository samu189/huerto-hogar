import React from 'react';
import { Navigate, useLocation, Link } from 'react-router';

/**
 * Ruta protegida por rol.
 * - Sin sesión: redirige a /login y recuerda la página pedida para volver después.
 * - Con sesión pero sin permiso: muestra "Acceso restringido" (el bloqueo también lo hace el backend con 403).
 */
export default function RutaProtegida({ usuario, cargando, permitido = () => true, children }) {
  const location = useLocation();
  if (cargando) return <p className="container py-5 text-muted" id="verificandoSesion">Verificando sesión...</p>;
  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  if (!permitido(usuario)) return <AccesoDenegado usuario={usuario} />;
  return children;
}

export function AccesoDenegado({ usuario }) {
  return (
    <section className="container py-5 text-center" id="accesoDenegado" style={{ maxWidth: '520px' }}>
      <span className="display-4" aria-hidden="true">🔒</span>
      <h1 className="h3 fw-bold mt-2">Acceso restringido</h1>
      <p className="text-muted">
        Tu cuenta ({usuario?.rol}) no tiene permiso para ver esta sección.
      </p>
      <Link className="btn btn-success" to="/">Volver a la tienda</Link>
    </section>
  );
}

export function NoEncontrado() {
  return (
    <section className="container py-5 text-center" id="noEncontrado" style={{ maxWidth: '520px' }}>
      <span className="display-4" aria-hidden="true">🌱</span>
      <h1 className="h3 fw-bold mt-2">Página no encontrada</h1>
      <p className="text-muted">La dirección que escribiste no existe en HuertoHogar.</p>
      <Link className="btn btn-success" to="/">Ir al inicio</Link>
    </section>
  );
}

// Si alguien con sesión abre /login o /registro, se le avisa en vez de mostrar el formulario.
export function YaConectado({ usuario }) {
  return (
    <section className="container py-5 text-center" id="yaConectado" style={{ maxWidth: '520px' }}>
      <h1 className="h4 fw-bold">Ya iniciaste sesión</h1>
      <p className="text-muted">Estás conectado como {usuario.nombre} ({usuario.rol}).</p>
      <Link className="btn btn-success" to="/">Ir a la tienda</Link>
    </section>
  );
}
