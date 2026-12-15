import React from 'react';
import { Link } from 'react-router';
import { clp, fecha, COLOR_ESTADO } from './comun';

export default function TablaOrdenes({ ordenes }) {
  return (
    <div className="card shadow-sm">
      <div className="table-responsive">
        <table className="table table-sm align-middle mb-0" id="tablaOrdenes">
          <thead><tr><th scope="col">N°</th><th scope="col">Fecha</th><th scope="col">Cliente</th><th scope="col">Total</th><th scope="col">Estado</th><th scope="col"><span className="visually-hidden">Acciones</span></th></tr></thead>
          <tbody>
            {ordenes.map((o) => (
              <tr key={o.id}>
                <td>#{o.id}</td>
                <td>{fecha(o.fecha)}</td>
                <td>{o.nombreCliente} {o.apellidoCliente}</td>
                <td className="fw-bold">{clp(o.total)}</td>
                <td><span className={`badge ${COLOR_ESTADO[o.estado]}`}>{o.estado}</span></td>
                <td><Link className="btn btn-outline-primary btn-sm" to={`/admin/ordenes/${o.id}`}>Ver detalle</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
