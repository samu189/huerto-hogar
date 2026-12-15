import React, { useState } from 'react';
import { Link, useLocation } from 'react-router';
import Campo from './comunes/Campo';
import AlertaError from './comunes/AlertaError';
import SelectorRegionComuna from './comunes/SelectorRegionComuna';
import useFormulario from '../hooks/useFormulario';
import { validarLogin, validarUsuario, sugerenciasCorreo } from '../utils/validaciones';

const REGISTRO_VACIO = {
  run: '', nombre: '', apellido: '', correo: '', password: '', fechaNacimiento: '', region: '', comuna: '', direccion: ''
};

// Iniciar Sesión y Crear Cuenta. Se valida en tiempo real con las reglas del Anexo 1
// y luego el backend vuelve a validar (POST /api/v1/auth/login y /auth/registro).
export default function LoginRegistro({ modo, onLogin, onRegistro }) {
  const esRegistro = modo === 'registro';
  const location = useLocation();
  const f = useFormulario(
    esRegistro ? REGISTRO_VACIO : { correo: '', password: '' },
    esRegistro ? (v) => validarUsuario(v) : validarLogin
  );
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!f.esValido()) return;
    setEnviando(true);
    const v = f.valores;
    try {
      if (esRegistro) {
        await onRegistro({
          run: v.run.trim().toUpperCase(), nombre: v.nombre.trim(), apellido: v.apellido.trim(),
          correo: v.correo.trim().toLowerCase(), password: v.password, fechaNacimiento: v.fechaNacimiento || null,
          region: v.region, comuna: v.comuna, direccion: v.direccion.trim()
        });
      } else {
        await onLogin(v.correo.trim().toLowerCase(), v.password, location.state?.desde);
      }
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  };

  const campo = (clave, props) => (
    <Campo id={`acc-${clave}`} nombre={clave} valor={f.valores[clave]} onChange={f.manejarCambio}
      onBlur={f.manejarSalida} error={f.errorDe(clave)} {...props} />
  );

  return (
    <section className="container py-5" style={{ maxWidth: esRegistro ? '720px' : '450px' }}>
      <h1 className="h2 fw-bold text-success mb-4 text-center">{esRegistro ? 'Crear Cuenta' : 'Iniciar Sesión'}</h1>
      {location.state?.desde && !esRegistro && (
        <div className="alert alert-info py-2" id="avisoLoginRequerido">Inicia sesión para continuar.</div>
      )}
      <AlertaError error={error} id="errAcceso" />

      <form onSubmit={handleSubmit} className="card p-4 shadow-sm" noValidate id={esRegistro ? 'formRegistro' : 'formLogin'}>
        {esRegistro && (
          <>
            <div className="row g-2">
              {campo('run', { etiqueta: 'RUN', requerido: true, className: 'col-md-6 mb-3', maxLength: 9, autoComplete: 'off',
                ayuda: 'Sin puntos ni guion, con dígito verificador. Ej: 19011029K' })}
              {campo('fechaNacimiento', { etiqueta: 'Fecha de nacimiento', tipo: 'date', className: 'col-md-6 mb-3',
                autoComplete: 'bday', ayuda: 'Opcional.' })}
            </div>
            <div className="row g-2">
              {campo('nombre', { etiqueta: 'Nombre', requerido: true, className: 'col-md-6 mb-3', maxLength: 50, autoComplete: 'given-name' })}
              {campo('apellido', { etiqueta: 'Apellidos', requerido: true, className: 'col-md-6 mb-3', maxLength: 100, autoComplete: 'family-name' })}
            </div>
          </>
        )}
        {campo('correo', { etiqueta: 'Correo electrónico', tipo: 'email', requerido: true, maxLength: 100, autoComplete: 'email',
          sugerencias: sugerenciasCorreo(f.valores.correo), ayuda: 'Solo correos @duoc.cl, @profesor.duoc.cl o @gmail.com.' })}
        {campo('password', { etiqueta: 'Contraseña', tipo: 'password', requerido: true, maxLength: 10,
          autoComplete: esRegistro ? 'new-password' : 'current-password', ayuda: 'Entre 4 y 10 caracteres.' })}
        {esRegistro && (
          <>
            <SelectorRegionComuna prefijo="reg" region={f.valores.region} comuna={f.valores.comuna}
              onCambiar={(cambios) => Object.entries(cambios).forEach(([k, v]) => f.cambiar(k, v))}
              errorRegion={f.errorDe('region')} errorComuna={f.errorDe('comuna')} />
            {campo('direccion', { etiqueta: 'Dirección', requerido: true, maxLength: 300, autoComplete: 'street-address',
              ayuda: 'Calle, número y depto. Se usará como dirección de despacho.' })}
          </>
        )}
        <button type="submit" id="btnAcceso" className="btn btn-success w-100" disabled={enviando}>
          {enviando ? 'Validando...' : esRegistro ? 'Registrarme' : 'Entrar'}
        </button>

        <Link className="btn btn-link mt-2" to={esRegistro ? '/login' : '/registro'}>
          {esRegistro ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate'}
        </Link>
        {!esRegistro && (
          <div className="small text-muted text-center" id="cuentasPrueba">
            Cuentas de prueba:<br />
            Admin: admin@duoc.cl / admin123<br />
            Vendedor: vendedor@duoc.cl / vende123<br />
            Cliente: cliente@gmail.com / cliente123
          </div>
        )}
      </form>
    </section>
  );
}
