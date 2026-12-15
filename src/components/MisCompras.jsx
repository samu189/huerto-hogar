import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getMisOrdenes, getOrden } from '../data/data';
import AlertaError from './comunes/AlertaError';

const COLOR_ESTADO = { PAGADA: 'bg-primary', ENVIADA: 'bg-info text-dark', ENTREGADA: 'bg-success', ANULADA: 'bg-secondary' };
const clp = (v) => `$${Number(v).toLocaleString('es-CL')}`;

// Historial de compras del usuario con sesión (GET /api/v1/boletas/mis-boletas).
export default function MisCompras() {
  const [ordenes, setOrdenes] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getMisOrdenes().then(setOrdenes).catch(setError);
  }, []);

  return (
    <section className="container py-4" style={{ maxWidth: '800px' }}>
      <h1 className="h2 fw-bold text-success mb-4">Mis Compras</h1>
      <AlertaError error={error} />
      {!ordenes && !error && <p className="text-muted">Cargando...</p>}
      {ordenes && ordenes.length === 0 && <p className="text-muted" id="sinCompras">Todavía no tienes compras. <Link to="/productos">Ver productos</Link></p>}
      {ordenes && ordenes.length > 0 && (
        <div className="list-group shadow-sm" id="listaMisCompras">
          {ordenes.map((o) => (
            <Link key={o.id} to={`/mis-compras/${o.id}`} className="list-group-item list-group-item-action d-flex justify-content-between align-items-center">
              <span><strong>Boleta N° {o.id}</strong> · {new Date(o.fecha).toLocaleString('es-CL')} · {o.detalles.length} producto(s)</span>
              <span className="d-flex align-items-center gap-2">
                <span className="fw-bold">{clp(o.total)}</span>
                <span className={`badge ${COLOR_ESTADO[o.estado]}`}>{o.estado}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

// Detalle de una compra propia (/mis-compras/:id → GET /boletas/{id}).
export function DetalleMiCompra() {
  const { id } = useParams();
  const [boleta, setBoleta] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getOrden(id).then(setBoleta).catch(setError);
  }, [id]);

  return (
    <article className="container py-4" style={{ maxWidth: '800px' }}>
      <Link className="btn btn-link px-0 text-decoration-none mb-2" to="/mis-compras">← Volver a Mis Compras</Link>
      <AlertaError error={error} id="errorMiCompra" />
      {boleta && (
        <div className="card shadow-sm" id="detalleMiCompra">
          <div className="card-header d-flex justify-content-between">
            <h1 className="h5 mb-0">Boleta N° {boleta.id} · {new Date(boleta.fecha).toLocaleString('es-CL')}</h1>
            <span className={`badge ${COLOR_ESTADO[boleta.estado]}`}>{boleta.estado}</span>
          </div>
          <div className="card-body">
            <p className="mb-3"><strong>Despacho:</strong> {boleta.calle}{boleta.departamento ? `, ${boleta.departamento}` : ''}, {boleta.comuna}, {boleta.region}</p>
            <ul className="list-group mb-3">
              {boleta.detalles.map((d) => (
                <li key={d.id} className="list-group-item d-flex justify-content-between">
                  <span>{d.nombreProducto} x {d.cantidad} ({clp(d.precioUnitario)} c/u)</span>
                  <span>{clp(d.subtotal)}</span>
                </li>
              ))}
            </ul>
            <p className="text-end fw-bold fs-5 mb-0">Total: {clp(boleta.total)}</p>
          </div>
        </div>
      )}
    </article>
  );
}
