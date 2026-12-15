import React, { useEffect, useState } from 'react';
import { getUsuarios, saveUsuario, deleteUsuario } from '../../data/data';
import { validarUsuario, sugerenciasCorreo } from '../../utils/validaciones';
import useFormulario from '../../hooks/useFormulario';
import AlertaError from '../comunes/AlertaError';
import Confirmacion from '../comunes/Confirmacion';
import Campo from '../comunes/Campo';
import SelectorRegionComuna from '../comunes/SelectorRegionComuna';

const USUARIO_VACIO = {
  run: '', nombre: '', apellido: '', correo: '', password: '', fechaNacimiento: '', rol: 'VENDEDOR', region: '', comuna: '', direccion: ''
};
const ROLES = [{ valor: 'ADMIN', texto: 'Administrador' }, { valor: 'VENDEDOR', texto: 'Vendedor' }, { valor: 'CLIENTE', texto: 'Cliente' }];

/**
 * Mantenedor de usuarios (solo ADMIN): crear y editar con todos los campos del Anexo 1
 * (RUN, nombre, apellidos, correo, contraseña, fecha de nacimiento, tipo de usuario, región, comuna y dirección)
 * y eliminar con confirmación. Si el usuario tiene compras, la API responde 409 y se muestra el motivo.
 */
export default function AdminUsuarios({ usuario }) {
  const [usuarios, setUsuarios] = useState([]);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);
  const f = useFormulario(USUARIO_VACIO, (v) => validarUsuario(v, { esEdicion: Boolean(editandoId) }));

  const cargar = () => getUsuarios().then(setUsuarios).catch(setError);
  useEffect(() => { cargar(); }, []);

  const editar = (u) => {
    setEditandoId(u.id);
    setExito('');
    f.reiniciar({
      run: u.run || '', nombre: u.nombre, apellido: u.apellido, correo: u.correo, password: '', fechaNacimiento: u.fechaNacimiento || '',
      rol: u.rol, region: u.region || '', comuna: u.comuna || '', direccion: u.direccion || ''
    });
  };

  const cancelar = () => {
    setEditandoId(null);
    f.reiniciar(USUARIO_VACIO);
  };

  const guardar = async (e) => {
    e.preventDefault();
    setError(null);
    setExito('');
    if (!f.esValido()) return;
    try {
      const v = f.valores;
      await saveUsuario({ id: editandoId, ...v, nombre: v.nombre.trim(), apellido: v.apellido.trim(), correo: v.correo.trim().toLowerCase(), direccion: v.direccion.trim() });
      await cargar();
      setExito(editandoId ? `Usuario ${v.nombre} actualizado.` : `Usuario ${v.nombre} creado.`);
      cancelar();
    } catch (err) {
      setError(err);
    }
  };

  const eliminar = async () => {
    const u = aEliminar;
    setAEliminar(null);
    setError(null);
    setExito('');
    try {
      await deleteUsuario(u.id);
      await cargar();
      setExito(`Usuario ${u.nombre} eliminado.`);
    } catch (err) {
      setError(err);
    }
  };

  const campo = (clave, props) => (
    <Campo id={`usr-${clave}`} nombre={clave} valor={f.valores[clave]} onChange={f.manejarCambio}
      onBlur={f.manejarSalida} error={f.errorDe(clave)} tamano="sm" className="mb-2" {...props} />
  );

  return (
    <div>
      <h1 className="h3 fw-bold mb-3">Usuarios del Sistema</h1>
      <AlertaError error={error} id="avisoPanel" onCerrar={() => setError(null)} />
      {exito && <div className="alert alert-success" id="avisoExito">{exito}</div>}

      <form id="formUsuario" onSubmit={guardar} noValidate className={`card p-3 shadow-sm mb-4 ${editandoId ? 'border-warning' : ''}`}>
        <h2 className="h6 fw-bold text-success">{editandoId ? `Editando usuario #${editandoId}` : 'Crear usuario'}</h2>
        <div className="row g-2">
          <div className="col-md-3">{campo('run', { etiqueta: 'RUN', requerido: true, maxLength: 9, ayuda: 'Sin puntos ni guion. Ej: 19011029K' })}</div>
          <div className="col-md-3">{campo('nombre', { etiqueta: 'Nombre', requerido: true, maxLength: 50, autoComplete: 'off' })}</div>
          <div className="col-md-3">{campo('apellido', { etiqueta: 'Apellidos', requerido: true, maxLength: 100, autoComplete: 'off' })}</div>
          <div className="col-md-3">{campo('fechaNacimiento', { etiqueta: 'Fecha de nacimiento', tipo: 'date', ayuda: 'Opcional' })}</div>
          <div className="col-md-4">{campo('correo', { etiqueta: 'Correo', tipo: 'email', requerido: true, maxLength: 100,
            sugerencias: sugerenciasCorreo(f.valores.correo), ayuda: '@duoc.cl, @profesor.duoc.cl o @gmail.com' })}</div>
          <div className="col-md-4">{campo('password', { etiqueta: 'Contraseña', tipo: 'password', requerido: !editandoId, maxLength: 10, autoComplete: 'new-password',
            ayuda: editandoId ? 'Vacía = mantener la actual' : 'Entre 4 y 10 caracteres' })}</div>
          <div className="col-md-4">{campo('rol', { etiqueta: 'Tipo de usuario', requerido: true, opciones: ROLES, disabled: editandoId && f.valores.correo === usuario.correo })}</div>
        </div>
        <SelectorRegionComuna prefijo="usr" tamano="sm" region={f.valores.region} comuna={f.valores.comuna}
          onCambiar={(cambios) => Object.entries(cambios).forEach(([k, val]) => f.cambiar(k, val))}
          errorRegion={f.errorDe('region')} errorComuna={f.errorDe('comuna')} />
        {campo('direccion', { etiqueta: 'Dirección', requerido: true, maxLength: 300 })}
        <div className="d-flex gap-2">
          <button type="submit" className="btn btn-success btn-sm" id="btnGuardarUsuario">{editandoId ? '💾 Guardar Cambios' : '+ Crear Usuario'}</button>
          {editandoId && <button type="button" className="btn btn-outline-secondary btn-sm" onClick={cancelar}>Cancelar</button>}
        </div>
      </form>

      <div className="card shadow-sm">
        <div className="table-responsive">
          <table className="table table-bordered align-middle mb-0" id="tablaUsuarios">
            <thead><tr><th scope="col">RUN</th><th scope="col">Nombre</th><th scope="col">Correo</th><th scope="col">Rol</th><th scope="col">Comuna</th><th scope="col">Acciones</th></tr></thead>
            <tbody>
              {usuarios.map((u) => {
                const esYo = u.correo === usuario.correo;
                return (
                  <tr key={u.id} className={editandoId === u.id ? 'table-warning' : ''}>
                    <td>{u.run || '—'}</td>
                    <td>{u.nombre} {u.apellido}</td>
                    <td>{u.correo}</td>
                    <td><span className="badge bg-secondary">{u.rol}</span></td>
                    <td>{u.comuna || '—'}</td>
                    <td className="text-nowrap">
                      <button className="btn btn-outline-primary btn-sm me-1" onClick={() => editar(u)}>Editar</button>
                      <button className="btn btn-outline-danger btn-sm" disabled={esYo}
                        title={esYo ? 'No puedes eliminar tu propia cuenta' : 'Eliminar usuario'} onClick={() => setAEliminar(u)}>
                        Eliminar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <Confirmacion abierta={Boolean(aEliminar)} titulo="Eliminar usuario"
        mensaje={`¿Seguro que quieres eliminar a ${aEliminar?.nombre} ${aEliminar?.apellido}? Los usuarios con compras no se pueden eliminar.`}
        textoConfirmar="Sí, eliminar" onCancelar={() => setAEliminar(null)} onConfirmar={eliminar} />
    </div>
  );
}
