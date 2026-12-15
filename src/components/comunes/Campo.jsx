import React from 'react';

/**
 * Campo de formulario accesible: label asociado (htmlFor), autocomplete, texto de ayuda,
 * sugerencias (datalist) y mensaje de error en tiempo real (clases is-invalid / invalid-feedback de Bootstrap).
 */
export default function Campo({
  id, etiqueta, nombre, valor, onChange, onBlur, error, ayuda, tipo = 'text', autoComplete = 'off',
  opciones, sugerencias, filas, requerido = false, className = 'mb-3', tamano, ...resto
}) {
  const clase = `${opciones ? 'form-select' : 'form-control'}${tamano ? ` ${opciones ? 'form-select' : 'form-control'}-${tamano}` : ''}${error ? ' is-invalid' : ''}`;
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  const comunes = {
    id, name: nombre, className: clase, value: valor ?? '', onChange, onBlur, autoComplete,
    'aria-invalid': error ? 'true' : 'false',
    'aria-describedby': [idAyuda, idError].filter(Boolean).join(' ') || undefined,
    required: requerido,
    ...resto
  };

  let control;
  if (opciones) {
    control = (
      <select {...comunes}>
        <option value="">Selecciona...</option>
        {opciones.map((o) => {
          const valorOpcion = typeof o === 'object' ? o.valor : o;
          const texto = typeof o === 'object' ? o.texto : o;
          return <option key={valorOpcion} value={valorOpcion}>{texto}</option>;
        })}
      </select>
    );
  } else if (filas) {
    control = <textarea {...comunes} rows={filas} />;
  } else {
    control = <input {...comunes} type={tipo} list={sugerencias?.length ? `${id}-sugerencias` : undefined} />;
  }

  return (
    <div className={className}>
      <label className="form-label" htmlFor={id}>
        {etiqueta}{requerido && <span className="text-danger" aria-hidden="true"> *</span>}
      </label>
      {control}
      {sugerencias?.length > 0 && (
        <datalist id={`${id}-sugerencias`}>
          {sugerencias.map((s) => <option key={s} value={s} />)}
        </datalist>
      )}
      {ayuda && !error && <div id={idAyuda} className="form-text">{ayuda}</div>}
      {error && <div id={idError} className="invalid-feedback d-block">{error}</div>}
    </div>
  );
}
