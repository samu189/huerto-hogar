import React from 'react';
import TarjetaProducto from './TarjetaProducto';

export default function Ofertas({ productos, agregarAlCarrito }) {
  const ofertas = productos.filter((p) => p.oferta);
  return (
    <section className="container py-4">
      <h1 className="alert alert-warning text-center fw-bold fs-4 shadow-sm mb-4">🔥 ¡Ofertas Exclusivas de la Semana! 🔥</h1>
      {ofertas.length === 0 && <p className="text-muted text-center">Por ahora no hay ofertas activas.</p>}
      <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 g-4" id="listaOfertas">
        {ofertas.map((prod) => (
          <div key={prod.id} className="col"><TarjetaProducto producto={prod} agregarAlCarrito={agregarAlCarrito} /></div>
        ))}
      </div>
    </section>
  );
}
