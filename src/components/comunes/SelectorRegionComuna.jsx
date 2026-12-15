import React from 'react';
import Campo from './Campo';
import { nombresRegiones, comunasDe } from '../../data/regiones';

/**
 * Selects dependientes de región y comuna: al cambiar la región se reinicia la comuna
 * y la lista de comunas se filtra según la región elegida.
 */
export default function SelectorRegionComuna({ prefijo, region, comuna, onCambiar, onBlur, errorRegion, errorComuna, tamano, columnas = true }) {
  const contenedor = columnas ? 'row g-2' : '';
  const col = columnas ? 'col-md-6 mb-3' : 'mb-3';
  return (
    <div className={contenedor}>
      <Campo
        id={`${prefijo}-region`} nombre="region" etiqueta="Región" valor={region} requerido tamano={tamano}
        opciones={nombresRegiones()} autoComplete="address-level1" className={col}
        onChange={(e) => onCambiar({ region: e.target.value, comuna: '' })} onBlur={onBlur} error={errorRegion}
      />
      <Campo
        id={`${prefijo}-comuna`} nombre="comuna" etiqueta="Comuna" valor={comuna} requerido tamano={tamano}
        opciones={comunasDe(region)} autoComplete="address-level2" className={col} disabled={!region}
        ayuda={region ? '' : 'Primero elige una región.'}
        onChange={(e) => onCambiar({ comuna: e.target.value })} onBlur={onBlur} error={errorComuna}
      />
    </div>
  );
}
