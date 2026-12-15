import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getStockCritico, umbralCritico } from '../../data/data';
import AlertaError from '../comunes/AlertaError';

// Productos con stock igual o menor a su stock crítico (GET /productos/stock-critico, protegido).
export default function AdminCriticos() {
  const [criticos, setCriticos] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => { getStockCritico().then(setCriticos).catch(setError); }, []);

  return (
    <div>
      <h1 className="h3 fw-bold text-danger mb-3">Stock Crítico</h1>
      <p className="text-muted">Productos con stock igual o menor a su stock crítico (5 si el producto no define uno).</p>
      <AlertaError error={error} />
      {criticos && criticos.length === 0 && <div className="alert alert-success">Todo el inventario tiene stock suficiente. 🎉</div>}
      {criticos && criticos.length > 0 && (
        <ul className="list-group" id="listaCriticos">
          {criticos.map((p) => (
            <li key={p.id} className="list-group-item d-flex justify-content-between align-items-center">
              <span><strong>{p.nombre}</strong> ({p.categoria}) · crítico: {umbralCritico(p)}</span>
              <span className="d-flex align-items-center gap-2">
                <span className="badge bg-danger fs-6">{p.stock} disponibles</span>
                <Link className="btn btn-outline-primary btn-sm" to={`/admin/productos?editar=${p.id}`}>Reponer</Link>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
