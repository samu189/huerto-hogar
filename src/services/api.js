// Cliente HTTP de HuertoHogar hecho con axios: todas las llamadas al backend pasan por aquí.
// - axios.create fija la URL base (VITE_API_URL) y un tiempo límite: las pantallas solo escriben '/productos'.
// - Interceptor de solicitud: agrega el token JWT en el encabezado Authorization.
// - Interceptor de respuesta: si el token de acceso venció (401), lo renueva con el refresh token
//   (el backend entrega un refresh NUEVO en cada renovación) y repite la llamada una vez.
// - Todos los errores se convierten en un ApiError con el mensaje y el detalle que envía la API.
import axios from 'axios';
import { API_URL } from './config';

const CLAVE_SESION = 'hh_sesion';
let alExpirarSesion = null;
let renovacionEnCurso = null;

export const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
});

export class ApiError extends Error {
  constructor(mensaje, estado, detalles = []) {
    super(mensaje);
    this.name = 'ApiError';
    this.estado = estado;
    this.detalles = detalles;
  }
}

// ---------- Sesión guardada en el navegador (sobrevive a recargar la página) ----------
// Se guarda { token, refreshToken, usuario } en localStorage con la clave hh_sesion.

export const leerSesion = () => {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_SESION));
  } catch {
    return null;
  }
};

export const guardarSesion = (sesion) => localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));

export const borrarSesion = () => localStorage.removeItem(CLAVE_SESION);

// App.jsx registra aquí qué hacer si la sesión no se puede renovar (cerrar sesión en pantalla).
export const onSesionExpirada = (fn) => {
  alExpirarSesion = fn;
};

// Traduce cualquier error de axios a un mensaje entendible (los tres casos de error de axios).
export function mensajeDeError(error) {
  if (error instanceof ApiError) return error;
  if (error.response) {
    // 1) El servidor respondió con un código de error: se usa el mensaje que escribió Spring.
    const data = error.response.data || {};
    return new ApiError(data.mensaje || `Error ${error.response.status}`, error.response.status, data.detalles || []);
  }
  if (error.request) {
    // 2) La petición salió pero no volvió respuesta: backend apagado, URL equivocada o CORS.
    return new ApiError('No se pudo conectar con el servidor. Revisa que el backend esté encendido.', 0);
  }
  // 3) Falló antes de salir.
  return new ApiError(error.message || 'Error inesperado', 0);
}

// Pide tokens nuevos con el refresh token. Si varias llamadas fallan a la vez, se renueva UNA sola vez
// (importante: el backend invalida el refresh usado, así que no se puede enviar dos veces).
export function renovarToken() {
  if (!renovacionEnCurso) {
    const sesion = leerSesion();
    renovacionEnCurso = api
      .post('/auth/refresh', { refreshToken: sesion?.refreshToken }, { sinToken: true, sinRenovar: true })
      .then(({ data }) => {
        guardarSesion({ token: data.token, refreshToken: data.refreshToken, usuario: data.usuario });
        return data.token;
      })
      .finally(() => {
        renovacionEnCurso = null;
      });
  }
  return renovacionEnCurso;
}

// Interceptor de solicitud: agrega "Authorization: Bearer <token>" si hay sesión.
api.interceptors.request.use((config) => {
  const sesion = leerSesion();
  if (!config.sinToken && sesion?.token) {
    config.headers.Authorization = `Bearer ${sesion.token}`;
  }
  return config;
});

// Interceptor de respuesta: renueva el token vencido y repite la petición original una vez.
api.interceptors.response.use(
  (respuesta) => respuesta,
  async (error) => {
    const original = error.config || {};
    const sesion = leerSesion();
    const puedeRenovar = error.response?.status === 401 && !original.sinRenovar && !original._reintento
      && !original.sinToken && sesion?.refreshToken;
    if (!puedeRenovar) {
      throw mensajeDeError(error);
    }
    try {
      await renovarToken();
    } catch {
      borrarSesion();
      if (alExpirarSesion) alExpirarSesion();
      throw new ApiError('Tu sesión expiró. Inicia sesión nuevamente.', 401);
    }
    return api({ ...original, _reintento: true });
  }
);
