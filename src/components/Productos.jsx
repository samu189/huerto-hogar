import React from 'react';
import { useSearchParams } from 'react-router';
import TarjetaProducto from './TarjetaProducto';

// Catálogo con búsqueda y filtro. Los filtros se guardan en la URL (?q=...&categoria=...):
// al recargar o volver con el botón Atrás se mantienen.
export default function Productos({ productos, agregarAlCarrito, categorias }) {
  const [parametros, setParametros] = useSearchParams();
  const busqueda = parametros.get('q') || '';
  const catFiltro = parametros.get('categoria') || 'Todas';
  const opciones = categorias && categorias.length > 0
    ? categorias.map((c) => c.nombre || c)
    : [...new Set(productos.map((p) => p.categoria))];

  const actualizar = (clave, valor, vacio) => {
    const nuevos = new URLSearchParams(parametros);
    if (valor === vacio) nuevos.delete(clave); else nuevos.set(clave, valor);
    setParametros(nuevos, { replace: true });
  };

  const productosFiltrados = productos.filter((p) => {
    const coincideNombre = p.nombre.toLowerCase().includes(busqueda.toLowerCase());
    const coincideCat = catFiltro === 'Todas' || p.categoria === catFiltro;
    return coincideNombre && coincideCat;
  });

  return (
    <section className="container py-4">
      <h1 className="h2 fw-bold text-success mb-4">Catálogo de Productos</h1>

      <form className="row g-3 mb-4" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="col-md-6">
          <label className="form-label" htmlFor="buscarProducto">Buscar</label>
          <input type="search" id="buscarProducto" className="form-control" placeholder="Nombre del producto..."
            autoComplete="off" value={busqueda} onChange={(e) => actualizar('q', e.target.value, '')} />
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="filtroCategoria">Categoría</label>
          <select id="filtroCategoria" className="form-select" value={catFiltro} onChange={(e) => actualizar('categoria', e.target.value, 'Todas')}>
            <option value="Todas">Todas las categorías</option>
            {opciones.map((nombre) => <option key={nombre} value={nombre}>{nombre}</option>)}
          </select>
        </div>
      </form>

      {productosFiltrados.length === 0 && <p className="text-muted" id="sinResultados">No hay productos que coincidan con la búsqueda.</p>}
      <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 g-4" id="lista-productos">
        {productosFiltrados.map((prod) => (
          <div key={prod.id} className="col"><TarjetaProducto producto={prod} agregarAlCarrito={agregarAlCarrito} alto={220} /></div>
        ))}
      </div>
    </section>
  );
}
