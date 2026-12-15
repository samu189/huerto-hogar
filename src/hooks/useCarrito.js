import { useEffect, useState } from 'react';
import { precioVigente } from '../data/data';

export const CLAVE_CARRITO = 'hh_carrito';

const leerCarrito = () => {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_CARRITO));
    return Array.isArray(guardado) ? guardado : [];
  } catch {
    return [];
  }
};

/**
 * Carrito de compras guardado en localStorage (sobrevive a recargar la página).
 * Reglas: se guarda el precio vigente (oferta si corresponde), no se puede pedir más que el stock
 * y al recargar el catálogo se actualizan precios y stock con los datos del servidor.
 */
export default function useCarrito() {
  const [carrito, setCarrito] = useState(leerCarrito);

  // Cada vez que el carrito cambia se guarda en el navegador.
  useEffect(() => {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
  }, [carrito]);

  // Devuelve un mensaje para mostrar al usuario.
  const agregar = (producto) => {
    const existe = carrito.find((item) => item.id === producto.id);
    const cantidad = (existe?.cantidad || 0) + 1;
    if (cantidad > producto.stock) {
      return { ok: false, mensaje: `No hay más stock de ${producto.nombre} (quedan ${producto.stock}).` };
    }
    if (existe) {
      setCarrito(carrito.map((item) => (item.id === producto.id ? { ...item, cantidad } : item)));
    } else {
      setCarrito([...carrito, {
        id: producto.id, nombre: producto.nombre, imagen: producto.imagen,
        precio: precioVigente(producto), stock: producto.stock, cantidad: 1
      }]);
    }
    return { ok: true, mensaje: `${producto.nombre} se agregó al carrito.` };
  };

  const cambiarCantidad = (id, delta) => {
    setCarrito(carrito
      .map((item) => (item.id === id ? { ...item, cantidad: Math.min(item.cantidad + delta, item.stock ?? Infinity) } : item))
      .filter((item) => item.cantidad > 0));
  };

  const quitar = (id) => setCarrito(carrito.filter((item) => item.id !== id));

  const vaciar = () => setCarrito([]);

  // Con el catálogo actualizado: se corrigen precios y stock, y se quitan productos que ya no existen.
  const sincronizar = (productos) => {
    setCarrito((actual) => actual
      .map((item) => {
        const p = productos.find((x) => x.id === item.id);
        if (!p) return null;
        return { ...item, nombre: p.nombre, precio: precioVigente(p), stock: p.stock, cantidad: Math.min(item.cantidad, p.stock) };
      })
      .filter((item) => item && item.cantidad > 0));
  };

  const total = carrito.reduce((suma, p) => suma + p.precio * p.cantidad, 0);
  const cantidad = carrito.reduce((suma, p) => suma + p.cantidad, 0);

  return { carrito, agregar, cambiarCantidad, quitar, vaciar, sincronizar, total, cantidad };
}
