import { useState } from 'react';

/**
 * Manejo de formularios con validación en tiempo real.
 * - valores: lo que escribió el usuario.
 * - errores: se calculan con la función validar(valores) en cada cambio.
 * - Un error se muestra cuando el campo fue "tocado" (el usuario salió del campo o intentó enviar).
 */
export default function useFormulario(inicial, validar) {
  const [valores, setValores] = useState(inicial);
  const [tocados, setTocados] = useState({});

  const errores = validar(valores);

  const cambiar = (campo, valor) => {
    setValores((v) => ({ ...v, [campo]: valor }));
    setTocados((t) => ({ ...t, [campo]: true }));
  };

  // Para inputs: onChange={manejarCambio}
  const manejarCambio = (e) => {
    const { name, type, checked, value } = e.target;
    cambiar(name, type === 'checkbox' ? checked : value);
  };

  const manejarSalida = (e) => setTocados((t) => ({ ...t, [e.target.name]: true }));

  // Antes de enviar: marca todo como tocado y dice si el formulario es válido.
  const esValido = () => {
    setTocados(Object.keys({ ...valores, ...errores }).reduce((acc, k) => ({ ...acc, [k]: true }), {}));
    return Object.keys(errores).length === 0;
  };

  const errorDe = (campo) => (tocados[campo] ? errores[campo] : '');

  const reiniciar = (nuevo = inicial) => {
    setValores(nuevo);
    setTocados({});
  };

  return { valores, setValores, errores, errorDe, cambiar, manejarCambio, manejarSalida, esValido, reiniciar };
}
