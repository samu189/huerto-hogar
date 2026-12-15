// Pruebas del carrito (hook useCarrito): estado, reglas de stock y persistencia en localStorage.
import React from 'react';
import { render, act } from '@testing-library/react';
import useCarrito, { CLAVE_CARRITO } from '../hooks/useCarrito';
import useFormulario from '../hooks/useFormulario';
import { normalizarProducto } from '../data/data';
import { limpiarTodo, PRODUCTOS_API } from './helpers';

function Sonda({ alCambiar }) {
  alCambiar(useCarrito());
  return null;
}

const montar = () => {
  const ref = {};
  render(<Sonda alCambiar={(c) => { ref.c = c; }} />);
  return ref;
};

describe('Carrito de compras (useCarrito)', () => {
  const tomate = normalizarProducto(PRODUCTOS_API[0]);
  const macetero = normalizarProducto(PRODUCTOS_API[1]);
  afterEach(() => limpiarTodo());

  it('Agrega productos con su precio vigente (oferta) y suma cantidades', () => {
    const ref = montar();
    let r;
    act(() => { r = ref.c.agregar(tomate); });
    expect(r.ok).toBeTrue();
    act(() => { ref.c.agregar(tomate); });
    act(() => { ref.c.agregar(macetero); });
    expect(ref.c.carrito.length).toBe(2);
    expect(ref.c.carrito[0]).toEqual(jasmine.objectContaining({ precio: 1990, cantidad: 2 }));
    expect(ref.c.total).toBe(2 * 1990 + 4500);
    expect(ref.c.cantidad).toBe(3);
  });

  it('No permite agregar más unidades que el stock disponible', () => {
    const ref = montar();
    const ultimo = { ...macetero, stock: 1 };
    act(() => { ref.c.agregar(ultimo); });
    let r;
    act(() => { r = ref.c.agregar(ultimo); });
    expect(r.ok).toBeFalse();
    expect(r.mensaje).toContain('No hay más stock');
    expect(ref.c.cantidad).toBe(1);
  });

  it('Cambia cantidades (respeta el stock), quita al llegar a 0 y vacía el carrito', () => {
    const ref = montar();
    act(() => { ref.c.agregar(macetero); });
    act(() => { ref.c.cambiarCantidad(2, 10); });
    expect(ref.c.carrito[0].cantidad).toBe(4); // tope = stock
    act(() => { ref.c.cambiarCantidad(2, -4); });
    expect(ref.c.carrito.length).toBe(0);
    act(() => { ref.c.agregar(tomate); });
    act(() => { ref.c.quitar(1); });
    expect(ref.c.carrito.length).toBe(0);
    act(() => { ref.c.agregar(tomate); });
    act(() => { ref.c.vaciar(); });
    expect(ref.c.total).toBe(0);
  });

  it('Se guarda en localStorage y se recupera al recargar (nuevo montaje)', () => {
    const ref = montar();
    act(() => { ref.c.agregar(tomate); });
    expect(JSON.parse(localStorage.getItem(CLAVE_CARRITO))[0].nombre).toBe('Semillas de Tomate');
    const otro = montar();
    expect(otro.c.cantidad).toBe(1);
  });

  it('Si localStorage tiene datos corruptos parte vacío', () => {
    localStorage.setItem(CLAVE_CARRITO, '{no es json');
    expect(montar().c.carrito).toEqual([]);
    localStorage.setItem(CLAVE_CARRITO, '{"a":1}');
    expect(montar().c.carrito).toEqual([]);
  });

  it('Sincroniza con el catálogo: actualiza precio y stock y quita productos que ya no existen', () => {
    const ref = montar();
    act(() => { ref.c.agregar(tomate); ref.c.agregar(tomate); });
    act(() => { ref.c.agregar(macetero); });
    act(() => { ref.c.sincronizar([{ ...tomate, oferta: false, precio: 2600, stock: 1 }]); });
    expect(ref.c.carrito.length).toBe(1);
    expect(ref.c.carrito[0]).toEqual(jasmine.objectContaining({ precio: 2600, stock: 1, cantidad: 1 }));
  });
});

describe('Formularios (useFormulario)', () => {
  afterEach(() => limpiarTodo());

  it('Muestra errores solo en campos tocados y valida todo antes de enviar', () => {
    const ref = {};
    function F() {
      ref.f = useFormulario({ nombre: '', acepta: false }, (v) => (v.nombre ? {} : { nombre: 'Falta' }));
      return null;
    }
    render(<F />);
    expect(ref.f.errorDe('nombre')).toBe('');
    let valido;
    act(() => { valido = ref.f.esValido(); });
    expect(valido).toBeFalse();
    expect(ref.f.errorDe('nombre')).toBe('Falta');
    act(() => { ref.f.manejarCambio({ target: { name: 'acepta', type: 'checkbox', checked: true } }); });
    act(() => { ref.f.manejarCambio({ target: { name: 'nombre', type: 'text', value: 'Ana' } }); });
    expect(ref.f.valores).toEqual({ nombre: 'Ana', acepta: true });
    act(() => { ref.f.manejarSalida({ target: { name: 'nombre' } }); ref.f.reiniciar(); });
    expect(ref.f.valores.nombre).toBe('');
  });
});
