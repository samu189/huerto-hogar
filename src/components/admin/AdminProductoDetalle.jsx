import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getProducto, umbralCritico, enStockCritico } from '../../data/data';
import AlertaError from '../comunes/AlertaError';
import { clp } from './comun';

// Detalle de un producto en el panel (/admin/productos/:id). Lo ven administrador y vendedor.
export default function AdminProductoDetalle() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => { getProducto(id).then(setP).catch(setError); }, [id]);

  return (
    <div>
      <Link className="btn btn-link px-0 text-decoration-none mb-2" to="/admin/productos">← Volver a Productos</Link>
      <AlertaError error={error} />
      {p && (
        <article className="card shadow-sm border-primary" id="detalleProducto">
          <div className="row g-0">
            <div className="col-md-4"><img src={p.imagen} alt={p.nombre} className="img-fluid rounded-start h-100 w-100" style={{ objectFit: 'cover', maxHeight: '320px' }} /></div>
            <div className="col-md-8">
              <div className="card-body">
                <h1 className="h4 card-title fw-bold">{p.nombre}</h1>
                <dl className="row mb-0">
                  <dt className="col-sm-4">Código</dt><dd className="col-sm-8">{p.codigo}</dd>
                  <dt className="col-sm-4">Categoría</dt><dd className="col-sm-8">{p.categoria}</dd>
                  <dt className="col-sm-4">Precio</dt><dd className="col-sm-8">{clp(p.precio)}{p.oferta ? ` (oferta ${clp(p.precioOferta)})` : ''}</dd>
                  <dt className="col-sm-4">Stock</dt>
                  <dd className="col-sm-8"><span className={`badge ${enStockCritico(p) ? 'bg-danger' : 'bg-success'}`}>{p.stock} unidades</span> · crítico: {umbralCritico(p)}</dd>
                  <dt className="col-sm-4">Descripción</dt><dd className="col-sm-8 text-muted">{p.descripcion || '—'}</dd>
                </dl>
              </div>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
