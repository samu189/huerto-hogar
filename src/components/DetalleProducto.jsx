import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getProducto, precioVigente } from '../data/data';

// Detalle por URL (/productos/:id): funciona al recargar porque busca el producto por su id
// (primero en el catálogo cargado y, si no está, lo pide a la API).
export default function DetalleProducto({ productos = [], agregarAlCarrito }) {
  const { id } = useParams();
  const enCatalogo = productos.find((p) => String(p.id) === id);
  const [producto, setProducto] = useState(enCatalogo || null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (enCatalogo) {
      setProducto(enCatalogo);
      setError('');
      return;
    }
    getProducto(id).then(setProducto).catch((e) => setError(e.message));
  }, [id, enCatalogo]);

  if (error) return <div className="container py-5 text-center" id="errorDetalle"><p className="text-danger">{error}</p><Link to="/productos">← Volver a Productos</Link></div>;
  if (!producto) return <div className="container py-5 text-center text-muted">Cargando producto...</div>;

  return (
    <article className="container py-5">
      <Link className="btn btn-link text-decoration-none mb-3 px-0" to="/productos">← Volver a Productos</Link>
      <div className="card shadow-sm p-4">
        <div className="row g-4 align-items-center">
          <div className="col-md-6">
            <img src={producto.imagen} alt={producto.nombre} className="img-fluid rounded shadow-sm w-100" />
          </div>
          <div className="col-md-6">
            <span className="badge bg-secondary fs-6 mb-2">{producto.categoria}</span>
            <h1 className="h2 fw-bold">{producto.nombre}</h1>
            <p className="small text-muted mb-1">Código: {producto.codigo}</p>
            <p className="lead text-muted">{producto.descripcion}</p>
            <p className="h3 text-success fw-bold my-3" id="precioDetalle">
              {producto.oferta && <span className="text-decoration-line-through text-muted fs-5 me-2">${producto.precio.toLocaleString('es-CL')}</span>}
              ${precioVigente(producto).toLocaleString('es-CL')} CLP
            </p>
            <p className="mb-4"><strong>Disponibilidad:</strong> {producto.stock} unidades en bodega</p>
            <button className="btn btn-success btn-lg w-100" disabled={producto.stock <= 0} onClick={() => agregarAlCarrito(producto)}>
              🛒 Añadir al Carrito
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
