import React, { useState } from 'react';
import Campo from './comunes/Campo';
import useFormulario from '../hooks/useFormulario';
import { validarContacto, sugerenciasCorreo } from '../utils/validaciones';

// Formulario de contacto con validación en tiempo real (Anexo 1):
// nombre obligatorio (máx. 100), correo @duoc.cl/@profesor.duoc.cl/@gmail.com (máx. 100), comentario obligatorio (máx. 500).
export default function Contacto({ usuario }) {
  const inicial = { nombre: usuario ? `${usuario.nombre} ${usuario.apellido}` : '', correo: usuario?.correo || '', comentario: '' };
  const f = useFormulario(inicial, validarContacto);
  const [exito, setExito] = useState(false);

  const enviar = (e) => {
    e.preventDefault();
    setExito(false);
    if (!f.esValido()) return;
    setExito(true);
    f.reiniciar({ ...inicial, comentario: '' });
  };

  return (
    <section className="container py-4" style={{ maxWidth: '600px' }}>
      <h1 className="h2 fw-bold text-success mb-4 text-center">Contáctanos</h1>
      {exito && <div id="msgExito" className="alert alert-success" role="status">¡Mensaje enviado con éxito! Te responderemos pronto.</div>}

      <form onSubmit={enviar} className="card p-4 shadow-sm" noValidate id="formContacto">
        <Campo id="nombreContacto" nombre="nombre" etiqueta="Nombre completo" requerido autoComplete="name" maxLength={100}
          valor={f.valores.nombre} onChange={f.manejarCambio} onBlur={f.manejarSalida} error={f.errorDe('nombre')}
          ayuda="Máximo 100 caracteres." />
        <Campo id="correoContacto" nombre="correo" etiqueta="Correo electrónico" tipo="email" requerido autoComplete="email" maxLength={100}
          valor={f.valores.correo} onChange={f.manejarCambio} onBlur={f.manejarSalida} error={f.errorDe('correo')}
          sugerencias={sugerenciasCorreo(f.valores.correo)} ayuda="Usa un correo @duoc.cl, @profesor.duoc.cl o @gmail.com." />
        <Campo id="comentarioContacto" nombre="comentario" etiqueta="Comentario" filas={4} requerido maxLength={500}
          valor={f.valores.comentario} onChange={f.manejarCambio} onBlur={f.manejarSalida} error={f.errorDe('comentario')}
          ayuda={`${f.valores.comentario.length}/500 caracteres`} />
        <button type="submit" id="btnEnviarContacto" className="btn btn-success w-100">Enviar Consulta</button>
      </form>
    </section>
  );
}
