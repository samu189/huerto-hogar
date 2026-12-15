// Utilidades compartidas por las pruebas (Jasmine + Karma + Testing Library).
import React from 'react';
import { render, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { AxiosError } from 'axios';
import { api } from '../services/api';

const adaptadorOriginal = api.defaults.adapter;

/**
 * Simula el backend: reemplaza el "adapter" de axios por una función que responde según la ruta.
 * rutas: { 'GET /productos': { status: 200, data: [...] } } o una función (config, cuerpo) => respuesta.
 * Devuelve la lista de llamadas hechas, para revisar método, URL, cuerpo y encabezados.
 */
export function simularApi(rutas = {}) {
  const llamadas = [];
  api.defaults.adapter = async (config) => {
    const metodo = config.method.toUpperCase();
    const url = config.url;
    const cuerpo = config.data ? JSON.parse(config.data) : undefined;
    const auth = config.headers?.Authorization || config.headers?.get?.('Authorization');
    llamadas.push({ metodo, url, cuerpo, auth });
    const clave = `${metodo} ${url}`;
    let r = rutas[clave];
    if (typeof r === 'function') r = r(config, cuerpo, llamadas);
    if (r === undefined) r = { status: 404, data: { mensaje: `Ruta no simulada: ${clave}`, detalles: [] } };
    if (r === 'RED') throw new AxiosError('Network Error', 'ERR_NETWORK', config, {});
    const respuesta = { data: r.data ?? null, status: r.status ?? 200, statusText: '', headers: {}, config, request: {} };
    if (respuesta.status >= 200 && respuesta.status < 300) return respuesta;
    throw new AxiosError(`Error ${respuesta.status}`, 'ERR_BAD_REQUEST', config, {}, respuesta);
  };
  return llamadas;
}

export function restaurarApi() {
  api.defaults.adapter = adaptadorOriginal;
}

// Renderiza un componente dentro de un router en memoria (para Link, useParams, useNavigate...).
export function renderConRouter(ui, { ruta = '/', path = '*', extra = [] } = {}) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path={path} element={ui} />
        {extra.map(([p, el]) => <Route key={p} path={p} element={el} />)}
      </Routes>
    </MemoryRouter>
  );
}

// Espera hasta que la condición sea verdadera (Jasmine no lanza excepciones con expect, por eso se usa throw).
export async function esperar(condicion, mensaje = 'La condición no se cumplió') {
  await waitFor(() => {
    if (!condicion()) throw new Error(mensaje);
  }, { timeout: 2000 });
}

export function iniciarSesionPrueba(usuario, token = 'token-de-prueba', refreshToken = 'refresh-de-prueba') {
  localStorage.setItem('hh_sesion', JSON.stringify({ token, refreshToken, usuario }));
}

export function limpiarTodo() {
  cleanup();
  localStorage.clear();
  restaurarApi();
}

// Cambia el valor de un input/select y dispara los eventos como lo haría el usuario.
export { fireEvent, screen, waitFor, act } from '@testing-library/react';

// ---------- Datos de prueba ----------
export const CATEGORIAS = [{ id: 1, nombre: 'Semillas' }, { id: 2, nombre: 'Herramientas' }];

export const PRODUCTOS_API = [
  { id: 1, codigo: 'SE001', nombre: 'Semillas de Tomate', precio: 2500, stock: 45, stockCritico: 10, oferta: true, precioOferta: 1990,
    imagen: 'tomate.jpg', descripcion: 'Orgánicas', categoria: { id: 1, nombre: 'Semillas' } },
  { id: 2, codigo: 'HE001', nombre: 'Macetero', precio: 4500, stock: 4, stockCritico: null, oferta: false, precioOferta: null,
    imagen: 'macetero.jpg', descripcion: 'Cerámica', categoria: { id: 2, nombre: 'Herramientas' } }
];

export const ADMIN = { id: 1, run: '111111111', nombre: 'Admin', apellido: 'Huerto', correo: 'admin@duoc.cl', rol: 'ADMIN',
  region: 'Región Metropolitana de Santiago', comuna: 'Santiago', direccion: 'Av. Siempre Viva 1' };
export const VENDEDOR = { id: 2, run: '222222222', nombre: 'Valentina', apellido: 'Soto', correo: 'vendedor@duoc.cl', rol: 'VENDEDOR',
  region: 'Región de Valparaíso', comuna: 'Viña del Mar', direccion: 'Calle 2' };
export const CLIENTE = { id: 3, run: '333333333', nombre: 'Pedro', apellido: 'Hacker', correo: 'cliente@gmail.com', rol: 'CLIENTE',
  region: 'Región del Biobío', comuna: 'Concepción', direccion: 'Av. Paicaví 890' };

export const BOLETA = {
  id: 7, fecha: '2026-12-01T10:30:00', total: 3980, estado: 'PAGADA', usuarioId: 3,
  nombreCliente: 'Pedro', apellidoCliente: 'Hacker', correoCliente: 'cliente@gmail.com',
  calle: 'Av. Paicaví 890', departamento: null, region: 'Región del Biobío', comuna: 'Concepción', indicaciones: 'Dejar con conserje',
  detalles: [{ id: 1, productoId: 1, nombreProducto: 'Semillas de Tomate', cantidad: 2, precioUnitario: 1990, subtotal: 3980 }]
};
