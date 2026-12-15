import React from 'react';
import { Link } from 'react-router';
import { precioVigente, enStockCritico } from '../data/data';

const clp = (v) => `$${Number(v).toLocaleString('es-CL')}`;

// Tarjeta reutilizable de producto (<article>): imagen, nombre, precio (con oferta) y botones.
export default function TarjetaProducto({ producto, agregarAlCarrito, alto = 200, mostrarDetalle = true }) {
  const agotado = producto.stock <= 0;
  return (
    <article className="card h-100 shadow-sm" data-testid="tarjeta-producto">
      <img src={producto.imagen} className="card-img-top" alt={producto.nombre} style={{ height: `${alto}px`, objectFit: 'cover' }} />
      <div className="card-body d-flex flex-column">
        <span className="badge bg-secondary mb-2 align-self-start">{producto.categoria}</span>
        <h3 className="h5 card-title">{producto.nombre}</h3>
        <div className="d-flex justify-content-between align-items-center mb-3 mt-auto">
          <span>
            {producto.oferta && <span className="text-decoration-line-through text-muted me-2 small">{clp(producto.precio)}</span>}
            <span className={`fs-5 fw-bold ${producto.oferta ? 'text-danger' : 'text-success'}`}>{clp(precioVigente(producto))}</span>
          </span>
          <small className={`badge ${enStockCritico(producto) ? 'bg-danger' : 'bg-success'}`}>
            {agotado ? 'Agotado' : `Stock: ${producto.stock}`}
          </small>
        </div>
        <div className="d-flex gap-2">
          {mostrarDetalle && (
            <Link className="btn btn-outline-primary btn-sm flex-grow-1" to={`/productos/${producto.id}`}>Ver Detalle</Link>
          )}
          <button className="btn btn-success btn-sm flex-grow-1" disabled={agotado} onClick={() => agregarAlCarrito(producto)}>
            🛒 Añadir
          </button>
        </div>
      </div>
    </article>
  );
}
