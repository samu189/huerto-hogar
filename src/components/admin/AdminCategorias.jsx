import React, { useEffect, useState } from 'react';
import { getCategorias, getProductos, saveCategoria, deleteCategoria } from '../../data/data';
import AlertaError from '../comunes/AlertaError';
import Confirmacion from '../comunes/Confirmacion';
import Campo from '../comunes/Campo';

// Mantenedor de categorías (solo ADMIN). No se elimina una categoría con productos (el backend responde 409).
export default function AdminCategorias() {
  const [categorias, setCategorias] = useState([]);
  const [productos, setProductos] = useState([]);
  const [nueva, setNueva] = useState('');
  const [errorCampo, setErrorCampo] = useState('');
  const [error, setError] = useState(null);
  const [exito, setExito] = useState('');
  const [aEliminar, setAEliminar] = useState(null);

  const cargar = () => Promise.all([getCategorias(), getProductos()])
    .then(([cats, prods]) => { setCategorias(cats); setProductos(prods); })
    .catch(setError);

  useEffect(() => { cargar(); }, []);

  const crear = async (e) => {
    e.preventDefault();
    setError(null);
    setExito('');
    if (nueva.trim() === '') return setErrorCampo('El nombre de la categoría es obligatorio.');
    try {
      await saveCategoria(nueva.trim());
      await cargar();
      setExito(`Categoría ${nueva.trim()} creada.`);
      setNueva('');
      setErrorCampo('');
    } catch (err) {
      setError(err);
    }
  };

  const eliminar = async () => {
    const c = aEliminar;
    setAEliminar(null);
    try {
      await deleteCategoria(c.id);
      await cargar();
      setExito(`Categoría ${c.nombre} eliminada.`);
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div style={{ maxWidth: '560px' }}>
      <h1 className="h3 fw-bold mb-3">Gestión de Categorías</h1>
      <AlertaError error={error} id="avisoPanel" onCerrar={() => setError(null)} />
      {exito && <div className="alert alert-success" id="avisoExito">{exito}</div>}
      <form onSubmit={crear} className="d-flex gap-2 align-items-start mb-3" noValidate>
        <Campo id="nuevaCategoria" nombre="nombre" etiqueta="Nueva categoría" valor={nueva} className="flex-grow-1" maxLength={60}
          onChange={(e) => { setNueva(e.target.value); setErrorCampo(e.target.value.trim() ? '' : 'El nombre de la categoría es obligatorio.'); }}
          error={errorCampo} requerido />
        <button type="submit" className="btn btn-success mt-4" id="btnCrearCategoria">Agregar</button>
      </form>
      <ul className="list-group" id="listaCategorias">
        {categorias.map((c) => {
          const cantidad = productos.filter((p) => p.categoriaId === c.id).length;
          return (
            <li key={c.id} className="list-group-item d-flex justify-content-between align-items-center">
              <span>{c.nombre} <span className="badge bg-secondary ms-1">{cantidad} prod.</span></span>
              <button className="btn btn-outline-danger btn-sm" disabled={cantidad > 0}
                title={cantidad > 0 ? 'No se puede eliminar: tiene productos asociados' : 'Eliminar categoría'}
                onClick={() => setAEliminar(c)}>
                Eliminar
              </button>
            </li>
          );
        })}
      </ul>
      <small className="text-muted d-block mt-2">Solo se pueden eliminar categorías sin productos asociados.</small>
      <Confirmacion abierta={Boolean(aEliminar)} titulo="Eliminar categoría"
        mensaje={`¿Seguro que quieres eliminar la categoría ${aEliminar?.nombre}?`} textoConfirmar="Sí, eliminar"
        onCancelar={() => setAEliminar(null)} onConfirmar={eliminar} />
    </div>
  );
}
