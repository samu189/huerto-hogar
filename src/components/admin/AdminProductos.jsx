import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { getProductos, getCategorias, saveProducto, deleteProducto, enStockCritico } from '../../data/data';
import { esAdmin } from '../../services/permisos';
import { validarProducto } from '../../utils/validaciones';
import useFormulario from '../../hooks/useFormulario';
import AlertaError from '../comunes/AlertaError';
import Confirmacion from '../comunes/Confirmacion';
import Campo from '../comunes/Campo';
import { clp } from './comun';

const IMAGEN_POR_DEFECTO = 'https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=400&q=80';
const FORM_VACIO = {
  codigo: '', nombre: '', categoriaId: '', precio: '', stock: '', stockCritico: '', descripcion: '', imagen: '', oferta: false, precioOferta: ''
};

/**
 * Productos del panel.
 * - ADMIN: mantenedor completo (crear, editar y eliminar con confirmación), con validación del Anexo 1.
 * - VENDEDOR: solo la lista y el botón "Ver" para el detalle (sin acciones de edición).
 */
export default function AdminProductos({ usuario, onCatalogoCambiado }) {
  const admin = esAdmin(usuario);
  const [parametros, setParametros] = useSearchParams();
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);
  const f = useFormulario(FORM_VACIO, validarProducto);

  const cargar = async () => {
    try {
      const [prods, cats] = await Promise.all([getProductos(), getCategorias()]);
      setProductos(prods);
      setCategorias(cats);
      return prods;
    } catch (e) {
      setError(e);
      return [];
    } finally {
      setCargando(false);
    }
  };

  // Al entrar desde "Reponer" (/admin/productos?editar=ID) se abre directo la edición de ese producto.
  useEffect(() => {
    cargar().then((prods) => {
      const editar = parametros.get('editar');
      const p = editar && prods.find((x) => String(x.id) === editar);
      if (p && admin) editarProducto(p);
    });
  }, []);

  const editarProducto = (p) => {
    setEditandoId(p.id);
    setExito('');
    f.reiniciar({
      codigo: p.codigo || '', nombre: p.nombre, categoriaId: String(p.categoriaId), precio: String(p.precio),
      stock: String(p.stock), stockCritico: p.stockCritico ?? '', descripcion: p.descripcion || '', imagen: p.imagen || '',
      oferta: Boolean(p.oferta), precioOferta: p.oferta ? String(p.precioOferta) : ''
    });
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    f.reiniciar(FORM_VACIO);
    if (parametros.get('editar')) setParametros({}, { replace: true });
  };

  const guardar = async (e) => {
    e.preventDefault();
    setError(null);
    setExito('');
    if (!f.esValido()) return;
    const v = f.valores;
    try {
      await saveProducto({
        id: editandoId, ...v, codigo: v.codigo.trim(), nombre: v.nombre.trim(), descripcion: v.descripcion.trim(),
        imagen: v.imagen.trim() || IMAGEN_POR_DEFECTO
      });
      await cargar();
      if (onCatalogoCambiado) onCatalogoCambiado();
      setExito(editandoId ? 'Producto actualizado.' : 'Producto creado.');
      cancelarEdicion();
    } catch (err) {
      setError(err);
    }
  };

  const eliminar = async () => {
    const p = aEliminar;
    setAEliminar(null);
    setError(null);
    try {
      await deleteProducto(p.id);
      await cargar();
      if (onCatalogoCambiado) onCatalogoCambiado();
      setExito(`Producto ${p.nombre} eliminado.`);
    } catch (err) {
      setError(err);
    }
  };

  const campo = (clave, props) => (
    <Campo id={`prod-${clave}`} nombre={clave} valor={f.valores[clave]} onChange={f.manejarCambio}
      onBlur={f.manejarSalida} error={f.errorDe(clave)} tamano="sm" className="mb-2" {...props} />
  );

  return (
    <div>
      <h1 className="h3 fw-bold mb-3">{admin ? 'Mantenedor de Productos' : 'Productos'}</h1>
      <AlertaError error={error} id="avisoPanel" onCerrar={() => setError(null)} />
      {exito && <div className="alert alert-success" id="avisoExito">{exito}</div>}

      {admin && (
        <form id="formProducto" onSubmit={guardar} noValidate className={`card p-3 shadow-sm mb-4 ${editandoId ? 'border-warning' : ''}`}>
          <h2 className="h6 fw-bold text-success">{editandoId ? `Editando producto #${editandoId}` : 'Agregar Nuevo Producto'}</h2>
          <div className="row g-2">
            <div className="col-md-3">{campo('codigo', { etiqueta: 'Código', requerido: true, ayuda: 'Mínimo 3 caracteres. Ej: SE003' })}</div>
            <div className="col-md-5">{campo('nombre', { etiqueta: 'Nombre', requerido: true, maxLength: 100 })}</div>
            <div className="col-md-4">{campo('categoriaId', {
              etiqueta: 'Categoría', requerido: true, opciones: categorias.map((c) => ({ valor: String(c.id), texto: c.nombre }))
            })}</div>
            <div className="col-md-3">{campo('precio', { etiqueta: 'Precio (CLP)', tipo: 'number', min: 0, requerido: true, ayuda: '0 = producto gratis' })}</div>
            <div className="col-md-3">{campo('stock', { etiqueta: 'Stock', tipo: 'number', min: 0, step: 1, requerido: true })}</div>
            <div className="col-md-3">{campo('stockCritico', { etiqueta: 'Stock crítico', tipo: 'number', min: 0, step: 1, ayuda: 'Opcional: alerta al llegar a este número' })}</div>
            <div className="col-md-3 d-flex align-items-center">
              <div className="form-check mt-3">
                <input className="form-check-input" type="checkbox" id="prod-oferta" name="oferta" checked={f.valores.oferta} onChange={f.manejarCambio} />
                <label className="form-check-label small" htmlFor="prod-oferta">En oferta</label>
              </div>
            </div>
            <div className="col-md-6">{campo('descripcion', { etiqueta: 'Descripción', filas: 2, maxLength: 500, ayuda: `${f.valores.descripcion.length}/500` })}</div>
            <div className="col-md-3">{campo('imagen', { etiqueta: 'URL de imagen', tipo: 'url', ayuda: 'Opcional' })}</div>
            <div className="col-md-3">{campo('precioOferta', { etiqueta: 'Precio oferta', tipo: 'number', min: 1, disabled: !f.valores.oferta })}</div>
            <div className="col-md-3"><button type="submit" id="btnGuardarProducto" className="btn btn-success btn-sm w-100">{editandoId ? '💾 Guardar Cambios' : '+ Guardar Producto'}</button></div>
            {editandoId && <div className="col-md-3"><button type="button" className="btn btn-outline-secondary btn-sm w-100" onClick={cancelarEdicion}>Cancelar</button></div>}
          </div>
        </form>
      )}

      {cargando && <p className="text-muted">Cargando datos desde el servidor...</p>}
      <div className="card shadow-sm">
        <div className="table-responsive">
          <table className="table table-striped align-middle mb-0" id="tablaProductos">
            <thead><tr><th scope="col">Código</th><th scope="col">Nombre</th><th scope="col">Categoría</th><th scope="col">Precio</th><th scope="col">Stock</th><th scope="col">Acciones</th></tr></thead>
            <tbody>
              {productos.map((p) => (
                <tr key={p.id} className={editandoId === p.id ? 'table-warning' : ''}>
                  <td>{p.codigo}</td>
                  <td>{p.nombre}</td>
                  <td>{p.categoria}</td>
                  <td>
                    {p.oferta
                      ? <><span className="text-decoration-line-through text-muted me-1">{clp(p.precio)}</span><span className="text-danger fw-bold">{clp(p.precioOferta)}</span></>
                      : clp(p.precio)}
                  </td>
                  <td><span className={`badge ${enStockCritico(p) ? 'bg-danger' : 'bg-success'}`}>{p.stock}</span></td>
                  <td className="text-nowrap">
                    <Link className="btn btn-outline-secondary btn-sm me-1" to={`/admin/productos/${p.id}`}>Ver</Link>
                    {admin && <button className="btn btn-outline-primary btn-sm me-1" onClick={() => editarProducto(p)}>Editar</button>}
                    {admin && <button className="btn btn-danger btn-sm" onClick={() => setAEliminar(p)}>Eliminar</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Confirmacion abierta={Boolean(aEliminar)} titulo="Eliminar producto"
        mensaje={`¿Seguro que quieres eliminar ${aEliminar?.nombre}? Si ya tiene ventas, el sistema no lo permitirá.`}
        textoConfirmar="Sí, eliminar" onCancelar={() => setAEliminar(null)} onConfirmar={eliminar} />
    </div>
  );
}
