import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { getOrden } from '../data/data';

// Resultado de la compra (/compra/exito/:id). Si se recarga la página, la boleta se vuelve a pedir
// a la API por su id (GET /boletas/{id}; el cliente solo puede ver las suyas).
export default function PagoResultado() {
  const { id } = useParams();
  const location = useLocation();
  const [boleta, setBoleta] = useState(location.state?.boleta || null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!boleta) getOrden(id).then(setBoleta).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="container py-5 text-center text-danger" id="errorBoleta">{error}</div>;
  if (!boleta) return <div className="container py-5 text-center text-muted">Cargando boleta...</div>;

  return (
    <section className="container py-5" style={{ maxWidth: '700px' }}>
      <div className="card border-success shadow p-4">
        <div className="text-center mb-4">
          <span className="display-1 text-success" aria-hidden="true">🎉</span>
          <h1 className="h3 fw-bold text-success mt-2">¡Se ha realizado la compra!</h1>
          <p className="text-muted" id="numeroBoleta">Boleta N° {boleta.id} · {new Date(boleta.fecha).toLocaleString('es-CL')}</p>
        </div>
        <h2 className="h5">Detalles de la Entrega:</h2>
        <p className="mb-1"><strong>Cliente:</strong> {boleta.nombreCliente} {boleta.apellidoCliente} ({boleta.correoCliente})</p>
        <p className="mb-3"><strong>Dirección:</strong> {boleta.calle}{boleta.departamento ? `, ${boleta.departamento}` : ''}, {boleta.comuna}, {boleta.region}</p>
        <div className="alert alert-light border">
          <h3 className="h6 fw-bold">Resumen de Productos:</h3>
          <ul className="mb-0">
            {boleta.detalles.map((d) => (
              <li key={d.id}>{d.nombreProducto} x {d.cantidad} - ${d.subtotal.toLocaleString('es-CL')}</li>
            ))}
          </ul>
          <div className="fw-bold text-end mt-2 fs-5">Total Pagado: ${boleta.total.toLocaleString('es-CL')}</div>
        </div>
        <div className="d-flex gap-2 mt-3">
          <Link className="btn btn-success flex-fill" to="/">Volver al Inicio</Link>
          <Link className="btn btn-outline-success flex-fill" to="/mis-compras">Ver Mis Compras</Link>
        </div>
      </div>
    </section>
  );
}

export function PagoRechazado() {
  return (
    <section className="container py-5" style={{ maxWidth: '700px' }}>
      <div className="card border-danger shadow p-4 text-center" id="pagoRechazado">
        <span className="display-1 text-danger" aria-hidden="true">❌</span>
        <h1 className="h3 fw-bold text-danger mt-2">No se pudo realizar el pago.</h1>
        <p className="text-muted">Transacción rechazada por el banco (simulación). No se registró la compra ni se descontó stock; tu carrito sigue guardado.</p>
        <div className="d-flex justify-content-center gap-3 mt-4">
          <Link className="btn btn-danger" to="/carrito">Volver a Intentar Pago</Link>
          <Link className="btn btn-outline-secondary" to="/">Ir al Inicio</Link>
        </div>
      </div>
    </section>
  );
}
