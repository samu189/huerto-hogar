import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Campo from './comunes/Campo';
import AlertaError from './comunes/AlertaError';
import SelectorRegionComuna from './comunes/SelectorRegionComuna';
import useFormulario from '../hooks/useFormulario';
import { validarDespacho } from '../utils/validaciones';

const clp = (v) => `$${Number(v).toLocaleString('es-CL')}`;

/**
 * Carrito y checkout. Los datos de despacho parten con los datos del propio usuario (nombre, correo,
 * región, comuna y dirección de su cuenta); no hay datos de ejemplo. Se validan antes de enviar la compra.
 */
export default function CarritoCheckout({ carrito, usuario, onPagar }) {
  const navigate = useNavigate();
  const f = useFormulario({
    nombre: usuario?.nombre || '',
    apellido: usuario?.apellido || '',
    correo: usuario?.correo || '',
    calle: usuario?.direccion || '',
    depto: '',
    region: usuario?.region || '',
    comuna: usuario?.comuna || '',
    indicaciones: ''
  }, validarDespacho);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState(null);
  const items = carrito.carrito;

  // El pago se envía al backend (POST /api/v1/boletas). Si falla (por ejemplo, sin stock: 409), se muestra el mensaje de la API.
  const procesarPago = async (e) => {
    e.preventDefault();
    setError(null);
    if (items.length === 0 || !f.esValido()) return;
    setProcesando(true);
    try {
      await onPagar(f.valores);
    } catch (err) {
      setError(err);
      setProcesando(false);
    }
  };

  const simularRechazo = () => {
    if (!f.esValido()) return;
    navigate('/compra/rechazada');
  };

  const campo = (clave, props) => (
    <Campo id={`chk-${clave}`} nombre={clave} valor={f.valores[clave]} onChange={f.manejarCambio}
      onBlur={f.manejarSalida} error={f.errorDe(clave)} tamano="sm" {...props} />
  );

  return (
    <div className="container py-4">
      <h1 className="h2 fw-bold text-success mb-4">Carrito de Compra y Checkout</h1>

      <div className="row g-4">
        <section className="col-lg-7" aria-labelledby="tituloCarrito">
          <div className="card shadow-sm p-3 mb-4">
            <h2 className="h5 fw-bold mb-3" id="tituloCarrito">Detalle del Carrito</h2>
            {items.length === 0 ? (
              <p className="text-muted" id="carritoVacio">El carrito está vacío. <Link to="/productos">Ver productos</Link></p>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle" id="tablaCarrito">
                  <thead>
                    <tr><th scope="col">Producto</th><th scope="col">Precio</th><th scope="col">Cant.</th><th scope="col">Subtotal</th><th scope="col"><span className="visually-hidden">Quitar</span></th></tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td>{item.nombre}</td>
                        <td>{clp(item.precio)}</td>
                        <td>
                          <div className="btn-group btn-group-sm" role="group" aria-label={`Cantidad de ${item.nombre}`}>
                            <button type="button" className="btn btn-outline-secondary" aria-label="Restar uno" onClick={() => carrito.cambiarCantidad(item.id, -1)}>-</button>
                            <span className="btn btn-light disabled">{item.cantidad}</span>
                            <button type="button" className="btn btn-outline-secondary" aria-label="Sumar uno"
                              disabled={item.stock !== undefined && item.cantidad >= item.stock} onClick={() => carrito.cambiarCantidad(item.id, 1)}>+</button>
                          </div>
                        </td>
                        <td>{clp(item.precio * item.cantidad)}</td>
                        <td><button type="button" className="btn btn-danger btn-sm" aria-label={`Quitar ${item.nombre}`} onClick={() => carrito.quitar(item.id)}>X</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
              <span className="fs-5 fw-bold">Total a pagar:</span>
              <span className="fs-4 fw-bold text-success" id="totalCarrito">{clp(carrito.total)}</span>
            </div>
            <p className="small text-muted mb-0 mt-2">El carrito se guarda en tu navegador: no se pierde al recargar la página.</p>
          </div>
        </section>

        <section className="col-lg-5" aria-labelledby="tituloDespacho">
          <form className="card shadow-sm p-4" noValidate onSubmit={procesarPago} id="formCheckout">
            <h2 className="h5 fw-bold mb-3" id="tituloDespacho">Información del Cliente y Dirección</h2>
            {!usuario && (
              <div className="alert alert-warning py-2" id="avisoLogin">
                Para comprar debes iniciar sesión. <Link to="/login" state={{ desde: '/carrito' }}>Iniciar sesión</Link>
              </div>
            )}
            <AlertaError error={error} id="errPago" />
            <div className="row g-2">
              {campo('nombre', { etiqueta: 'Nombre', requerido: true, maxLength: 50, autoComplete: 'given-name', className: 'col-sm-6 mb-2' })}
              {campo('apellido', { etiqueta: 'Apellidos', requerido: true, maxLength: 100, autoComplete: 'family-name', className: 'col-sm-6 mb-2' })}
            </div>
            {campo('correo', { etiqueta: 'Correo', tipo: 'email', requerido: true, maxLength: 100, autoComplete: 'email', className: 'mb-2',
              ayuda: 'Te enviaremos aquí el comprobante.' })}
            <div className="row g-2">
              {campo('calle', { etiqueta: 'Calle y número', requerido: true, maxLength: 150, autoComplete: 'address-line1', className: 'col-sm-8 mb-2' })}
              {campo('depto', { etiqueta: 'Depto (opcional)', maxLength: 60, autoComplete: 'address-line2', className: 'col-sm-4 mb-2' })}
            </div>
            <SelectorRegionComuna prefijo="chk" tamano="sm" region={f.valores.region} comuna={f.valores.comuna}
              onCambiar={(cambios) => Object.entries(cambios).forEach(([k, v]) => f.cambiar(k, v))}
              errorRegion={f.errorDe('region')} errorComuna={f.errorDe('comuna')} />
            {campo('indicaciones', { etiqueta: 'Indicaciones para la entrega (opcional)', filas: 2, maxLength: 300,
              placeholder: 'Ej: dejar con conserje', ayuda: `${f.valores.indicaciones.length}/300 caracteres` })}

            <div className="d-flex flex-column gap-2">
              <button type="submit" className="btn btn-success fw-bold py-2" id="btnPagar" disabled={items.length === 0 || !usuario || procesando}>
                {procesando ? 'Procesando pago...' : `✅ Pagar Ahora ${clp(carrito.total)}`}
              </button>
              <button type="button" className="btn btn-outline-danger btn-sm" id="btnSimularRechazo" disabled={items.length === 0} onClick={simularRechazo}>
                ⚠️ Simular Error en Pago
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
