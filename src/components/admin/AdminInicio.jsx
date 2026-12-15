import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getProductos, getOrdenes, getUsuarios, getStockCritico } from '../../data/data';
import AlertaError from '../comunes/AlertaError';
import TablaOrdenes from './TablaOrdenes';
import { clp } from './comun';

// Dashboard del administrador: métricas calculadas con datos reales de la API.
export default function AdminInicio() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([getProductos(), getOrdenes(), getUsuarios(), getStockCritico()])
      .then(([productos, ordenes, usuarios, criticos]) => setDatos({ productos, ordenes, usuarios, criticos }))
      .catch(setError);
  }, []);

  if (error) return <AlertaError error={error} />;
  if (!datos) return <p className="text-muted">Cargando datos desde el servidor...</p>;

  const ventasValidas = datos.ordenes.filter((o) => o.estado !== 'ANULADA');
  const totalVentas = ventasValidas.reduce((suma, o) => suma + o.total, 0);
  const tarjeta = (titulo, valor, color, id) => (
    <div className="col-sm-6 col-xl-3">
      <div className={`card ${color} p-3 shadow-sm h-100`}><h3 className="h6">{titulo}</h3><p className="fs-3 fw-bold mb-0" id={id}>{valor}</p></div>
    </div>
  );

  return (
    <div>
      <h1 className="h3 fw-bold mb-4">Métricas del Sistema</h1>
      <div className="row g-3 mb-4">
        {tarjeta('Total Compras', ventasValidas.length, 'bg-primary text-white', 'metricaCompras')}
        {tarjeta('Ventas Totales', clp(totalVentas), 'bg-dark text-white', 'metricaVentas')}
        {tarjeta('Productos Activos', datos.productos.length, 'bg-success text-white', 'metricaProductos')}
        {tarjeta('Usuarios Registrados', datos.usuarios.length, 'bg-warning text-dark', 'metricaUsuarios')}
      </div>
      {datos.criticos.length > 0 && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center" id="alertaCriticos">
          <span>⚠️ Hay <strong>{datos.criticos.length}</strong> producto(s) con stock crítico.</span>
          <Link className="btn btn-sm btn-outline-danger" to="/admin/criticos">Ver detalle</Link>
        </div>
      )}
      <h2 className="h5 fw-bold mt-4 mb-3">Últimas compras</h2>
      {datos.ordenes.length === 0 ? <p className="text-muted">Aún no hay compras registradas.</p> : <TablaOrdenes ordenes={datos.ordenes.slice(0, 5)} />}
    </div>
  );
}
