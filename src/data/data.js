// Capa de servicios de HuertoHogar: cada función llama a un endpoint de la API REST (Spring Boot + MySQL)
// usando la instancia de axios de services/api.js y devuelve respuesta.data (el JSON ya convertido).
// Las pantallas solo llaman a estas funciones: si un endpoint cambia, se corrige en un solo archivo.
import { api, guardarSesion, borrarSesion, leerSesion } from '../services/api';

// El backend envía la categoría como objeto {id, nombre}; la tienda trabaja con el nombre.
export const normalizarProducto = (p) => ({
  ...p,
  categoriaId: p.categoria?.id ?? p.categoriaId,
  categoria: p.categoria?.nombre ?? p.categoria,
  precioOferta: p.precioOferta ?? p.precio,
  stockCritico: p.stockCritico ?? null
});

// Precio que se cobra: el de oferta si corresponde (el backend calcula lo mismo al comprar).
export const precioVigente = (p) => (p.oferta && p.precioOferta ? p.precioOferta : p.precio);

// Umbral de alerta de stock: el stock crítico del producto, o 5 si no tiene uno.
export const umbralCritico = (p) => (p.stockCritico ?? 5);
export const enStockCritico = (p) => p.stock <= umbralCritico(p);

// ---------- AUTENTICACIÓN ----------

const iniciarSesionCon = (data) => {
  guardarSesion({ token: data.token, refreshToken: data.refreshToken, usuario: data.usuario });
  return data.usuario;
};

export async function loginUsuario(correo, password) {
  const { data } = await api.post('/auth/login', { correo, password }, { sinToken: true, sinRenovar: true });
  return iniciarSesionCon(data);
}

export async function registrarUsuario(datos) {
  const { data } = await api.post('/auth/registro', datos, { sinToken: true, sinRenovar: true });
  return iniciarSesionCon(data);
}

// Cerrar sesión: el backend revoca el refresh token y el navegador borra la sesión guardada.
export async function cerrarSesion() {
  try {
    if (leerSesion()?.token) await api.post('/auth/logout', null, { sinRenovar: true });
  } catch {
    // Si el token ya no sirve, igual se cierra la sesión en el navegador.
  } finally {
    borrarSesion();
  }
}

// Al recargar la página: si hay un token guardado, se valida contra el backend (/auth/me).
// Si venció, el interceptor lo renueva con el refresh token; si no se puede, la sesión se borra.
export async function restaurarSesion() {
  if (!leerSesion()?.token) return null;
  try {
    const { data: usuario } = await api.get('/auth/me');
    guardarSesion({ ...leerSesion(), usuario });
    return usuario;
  } catch {
    borrarSesion();
    return null;
  }
}

// ---------- PRODUCTOS (Create, Read, Update, Delete) ----------

export async function getProductos() {
  const { data } = await api.get('/productos', { sinToken: true });
  return data.map(normalizarProducto);
}

export async function getProducto(id) {
  const { data } = await api.get(`/productos/${id}`, { sinToken: true });
  return normalizarProducto(data);
}

export async function getStockCritico() {
  const { data } = await api.get('/productos/stock-critico');
  return data.map(normalizarProducto);
}

const numeroOpcional = (v) => (v === '' || v === null || v === undefined ? null : Number(v));

// Si el producto trae id lo actualiza (PUT → 200); si no, lo crea (POST → 201).
export async function saveProducto(producto) {
  const body = {
    codigo: producto.codigo,
    nombre: producto.nombre,
    descripcion: producto.descripcion,
    precio: Number(producto.precio),
    stock: Number(producto.stock),
    stockCritico: numeroOpcional(producto.stockCritico),
    oferta: Boolean(producto.oferta),
    precioOferta: producto.oferta ? Number(producto.precioOferta) : null,
    imagen: producto.imagen,
    categoriaId: Number(producto.categoriaId)
  };
  const { data } = producto.id
    ? await api.put(`/productos/${producto.id}`, body)
    : await api.post('/productos', body);
  return normalizarProducto(data);
}

// DELETE → 204 sin cuerpo.
export const deleteProducto = (id) => api.delete(`/productos/${id}`).then(() => null);

// ---------- CATEGORÍAS ----------

export const getCategorias = () => api.get('/categorias', { sinToken: true }).then((r) => r.data);

export const saveCategoria = (nombre) => api.post('/categorias', { nombre }).then((r) => r.data);

export const deleteCategoria = (id) => api.delete(`/categorias/${id}`).then(() => null);

// ---------- USUARIOS (solo administrador) ----------

export const getUsuarios = () => api.get('/usuarios').then((r) => r.data);

export const saveUsuario = (usuario) => {
  const body = { ...usuario, run: usuario.run?.trim().toUpperCase(), fechaNacimiento: usuario.fechaNacimiento || null };
  delete body.id;
  return (usuario.id ? api.put(`/usuarios/${usuario.id}`, body) : api.post('/usuarios', body)).then((r) => r.data);
};

export const deleteUsuario = (id) => api.delete(`/usuarios/${id}`).then(() => null);

// ---------- ÓRDENES (BOLETAS) ----------

// Envía la compra al backend: solo ids y cantidades (el precio NO viaja). El total y el stock los calcula el servidor.
export const registrarOrden = (carrito, cliente) =>
  api.post('/boletas', {
    items: carrito.map((item) => ({ productoId: item.id, cantidad: item.cantidad })),
    despacho: {
      nombre: cliente.nombre.trim(),
      apellido: cliente.apellido.trim(),
      correo: cliente.correo.trim(),
      calle: cliente.calle.trim(),
      departamento: cliente.depto?.trim() || null,
      region: cliente.region,
      comuna: cliente.comuna,
      indicaciones: cliente.indicaciones?.trim() || null
    }
  }).then((r) => r.data);

export const getOrdenes = () => api.get('/boletas').then((r) => r.data);

export const getOrden = (id) => api.get(`/boletas/${id}`).then((r) => r.data);

export const getMisOrdenes = () => api.get('/boletas/mis-boletas').then((r) => r.data);

export const cambiarEstadoOrden = (id, estado) => api.put(`/boletas/${id}/estado`, { estado }).then((r) => r.data);

export const deleteOrden = (id) => api.delete(`/boletas/${id}`).then(() => null);

// Estados a los que puede pasar una boleta (mismo flujo que valida el backend).
export const SIGUIENTES_ESTADOS = {
  PAGADA: ['ENVIADA', 'ANULADA'],
  ENVIADA: ['ENTREGADA'],
  ENTREGADA: [],
  ANULADA: []
};
