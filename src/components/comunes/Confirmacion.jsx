import React from 'react';

/**
 * Ventana de confirmación (modal de Bootstrap controlado por React) antes de eliminar o anular.
 * Se usa en lugar de window.confirm para mostrar qué se va a hacer y poder probarla.
 */
export default function Confirmacion({ abierta, titulo, mensaje, textoConfirmar = 'Sí, continuar', peligro = true, onConfirmar, onCancelar }) {
  if (!abierta) return null;
  return (
    <>
      <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true" aria-labelledby="confirmacionTitulo" id="modalConfirmacion">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title" id="confirmacionTitulo">{titulo}</h5>
              <button type="button" className="btn-close" aria-label="Cerrar" onClick={onCancelar}></button>
            </div>
            <div className="modal-body"><p className="mb-0">{mensaje}</p></div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline-secondary" onClick={onCancelar} id="btnCancelarConfirmacion">Cancelar</button>
              <button type="button" className={`btn ${peligro ? 'btn-danger' : 'btn-success'}`} onClick={onConfirmar} id="btnConfirmar">
                {textoConfirmar}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show"></div>
    </>
  );
}
