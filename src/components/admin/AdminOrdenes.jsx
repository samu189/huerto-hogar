import React, { useEffect, useState } from 'react';
import { getOrdenes } from '../../data/data';
import AlertaError from '../comunes/AlertaError';
import TablaOrdenes from './TablaOrdenes';

const ESTADOS = ['TODAS', 'PAGADA', 'ENVIADA', 'ENTREGADA', 'ANULADA'];

// Lista de órdenes (ADMIN y VENDEDOR) con filtro por estado.
export default function AdminOrdenes() {
  const [ordenes, setOrdenes] = useState(null);
  const [filtro, setFiltro] = useState('TODAS');
  const [error, setError] = useState(null);

  useEffect(() => { getOrdenes().then(setOrdenes).catch(setError); }, []);

  const lista = (ordenes || []).filter((o) => filtro === 'TODAS' || o.estado === filtro);
  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h1 className="h3 fw-bold mb-0">Órdenes de Compra</h1>
        <div className="d-flex align-items-center gap-2">
          <label className="small" htmlFor="filtroEstado">Estado:</label>
          <select id="filtroEstado" className="form-select form-select-sm" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            {ESTADOS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <AlertaError error={error} />
      {!ordenes && !error && <p className="text-muted">Cargando...</p>}
      {ordenes && (lista.length === 0 ? <p className="text-muted" id="sinOrdenes">No hay órdenes para mostrar.</p> : <TablaOrdenes ordenes={lista} />)}
    </div>
  );
}
