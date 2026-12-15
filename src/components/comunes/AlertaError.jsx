import React from 'react';

// Muestra el error que devolvió la API: el mensaje y, si vienen, los detalles campo por campo (400).
export default function AlertaError({ error, onCerrar, id = 'alertaError' }) {
  if (!error) return null;
  const mensaje = typeof error === 'string' ? error : error.message;
  const detalles = typeof error === 'string' ? [] : error.detalles || [];
  const estado = typeof error === 'string' ? null : error.estado;
  return (
    <div className="alert alert-danger" role="alert" id={id}>
      <div className="d-flex justify-content-between align-items-start">
        <div>
          <strong>{estado ? `Error ${estado}: ` : ''}</strong>{mensaje}
          {detalles.length > 0 && (
            <ul className="mb-0 mt-1 small" id={`${id}-detalles`}>
              {detalles.map((d) => <li key={d}>{d}</li>)}
            </ul>
          )}
        </div>
        {onCerrar && <button type="button" className="btn-close" aria-label="Cerrar" onClick={onCerrar}></button>}
      </div>
    </div>
  );
}
