import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { getOrden, cambiarEstadoOrden, deleteOrden, SIGUIENTES_ESTADOS } from '../../data/data';
import { esAdmin } from '../../services/permisos';
import AlertaError from '../comunes/AlertaError';
import Confirmacion from '../comunes/Confirmacion';
import { clp, fecha, COLOR_ESTADO } from './comun';

/**
 * Detalle de una orden (/admin/ordenes/:id). El vendedor solo la ve.
 * El administrador cambia el estado siguiendo el flujo PAGADA → ENVIADA → ENTREGADA;
 * solo se puede ANULAR una boleta PAGADA (pide confirmación) y solo se elimina una boleta ANULADA.
 */
export default function AdminOrdenDetalle({ usuario, onCatalogoCambiado }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const admin = esAdmin(usuario);
  const [orden, setOrden] = useState(null);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState('');
  const [confirmar, setConfirmar] = useState(null); // { tipo: 'anular' | 'eliminar' }

  useEffect(() => { getOrden(id).then(setOrden).catch(setError); }, [id]);

  const cambiar = async (estado) => {
    setError(null);
    setExito('');
    try {
      const actualizada = await cambiarEstadoOrden(orden.id, estado);
      setOrden(actualizada);
      setExito(`Boleta N° ${orden.id} marcada como ${estado}.`);
      if (estado === 'ANULADA' && onCatalogoCambiado) onCatalogoCambiado(); // se devolvió stock
    } catch (e) {
      setError(e);
    }
  };

  const elegirEstado = (estado) => {
    if (estado === 'ANULADA') setConfirmar({ tipo: 'anular' });
    else cambiar(estado);
  };

  const eliminar = async () => {
    setConfirmar(null);
    try {
      await deleteOrden(orden.id);
      navigate('/admin/ordenes');
    } catch (e) {
      setError(e);
    }
  };

  const siguientes = orden ? SIGUIENTES_ESTADOS[orden.estado] : [];

  return (
    <div>
      <Link className="btn btn-link px-0 text-decoration-none mb-2" to="/admin/ordenes">← Volver a Órdenes</Link>
      <AlertaError error={error} id="avisoPanel" onCerrar={() => setError(null)} />
      {exito && <div className="alert alert-success" id="avisoExito">{exito}</div>}
      {orden && (
        <article className="card shadow-sm border-primary" id="detalleOrden">
          <header className="card-header d-flex justify-content-between align-items-center">
            <h1 className="h5 mb-0">Boleta N° {orden.id} · {fecha(orden.fecha)}</h1>
            <span className={`badge ${COLOR_ESTADO[orden.estado]} fs-6`} id="estadoActual">{orden.estado}</span>
          </header>
          <div className="card-body">
            <p className="mb-1"><strong>Cliente:</strong> {orden.nombreCliente} {orden.apellidoCliente} ({orden.correoCliente})</p>
            <p className="mb-1"><strong>Despacho:</strong> {orden.calle}{orden.departamento ? `, ${orden.departamento}` : ''}, {orden.comuna}, {orden.region}</p>
            {orden.indicaciones && <p className="mb-3"><strong>Indicaciones:</strong> {orden.indicaciones}</p>}
            <div className="table-responsive">
              <table className="table table-sm mb-3">
                <thead><tr><th scope="col">Producto</th><th scope="col">Cant.</th><th scope="col">Precio</th><th scope="col">Subtotal</th></tr></thead>
                <tbody>
                  {orden.detalles.map((d) => (
                    <tr key={d.id}><td>{d.nombreProducto}</td><td>{d.cantidad}</td><td>{clp(d.precioUnitario)}</td><td>{clp(d.subtotal)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span className="fs-5 fw-bold">Total: {clp(orden.total)}</span>
              {admin && (
                <div className="d-flex flex-wrap gap-2 align-items-center" id="accionesOrden">
                  {siguientes.length > 0 ? siguientes.map((s) => (
                    <button key={s} type="button" className={`btn btn-sm ${s === 'ANULADA' ? 'btn-outline-danger' : 'btn-success'}`}
                      onClick={() => elegirEstado(s)} id={`btnEstado${s}`}>
                      {s === 'ANULADA' ? 'Anular boleta' : `Marcar como ${s}`}
                    </button>
                  )) : <span className="small text-muted">Esta boleta ya no cambia de estado.</span>}
                  {orden.estado === 'ANULADA' && (
                    <button type="button" className="btn btn-danger btn-sm" id="btnEliminarOrden" onClick={() => setConfirmar({ tipo: 'eliminar' })}>Eliminar boleta</button>
                  )}
                </div>
              )}
            </div>
          </div>
        </article>
      )}
      <Confirmacion
        abierta={confirmar?.tipo === 'anular'}
        titulo={`Anular boleta N° ${orden?.id}`}
        mensaje="La boleta quedará ANULADA y se devolverá el stock de sus productos. Esta acción no se puede deshacer."
        textoConfirmar="Sí, anular"
        onCancelar={() => setConfirmar(null)}
        onConfirmar={() => { setConfirmar(null); cambiar('ANULADA'); }}
      />
      <Confirmacion
        abierta={confirmar?.tipo === 'eliminar'}
        titulo={`Eliminar boleta N° ${orden?.id}`}
        mensaje="La boleta anulada se borrará definitivamente del sistema."
        textoConfirmar="Sí, eliminar"
        onCancelar={() => setConfirmar(null)}
        onConfirmar={eliminar}
      />
    </div>
  );
}
