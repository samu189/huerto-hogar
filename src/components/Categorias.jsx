import React from 'react';
import TarjetaProducto from './TarjetaProducto';

export default function Categorias({ categorias, productos, agregarAlCarrito }) {
  return (
    <div className="container py-4">
      <h1 className="h2 fw-bold text-success mb-4">Nuestras Categorías</h1>
      {categorias.map((c) => {
        const cat = c.nombre || c;
        const prodsCat = productos.filter((p) => p.categoria === cat);
        return (
          <section key={cat} className="mb-5" aria-labelledby={`cat-${cat}`}>
            <h2 className="h3 border-bottom pb-2 text-dark" id={`cat-${cat}`}>{cat}</h2>
            {prodsCat.length > 0 ? (
              <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 g-3 mt-2">
                {prodsCat.map((p) => (
                  <div key={p.id} className="col"><TarjetaProducto producto={p} agregarAlCarrito={agregarAlCarrito} alto={160} /></div>
                ))}
              </div>
            ) : <p className="text-muted mt-2">No hay productos disponibles en esta categoría.</p>}
          </section>
        );
      })}
    </div>
  );
}
