// Permisos del frontend según el rol del usuario.
// Administrador: acceso total. Vendedor: solo ve productos y órdenes (lista y detalle). Cliente: solo la tienda.
// Ojo: esto solo oculta pantallas y bloquea rutas en React. La protección real está en el backend,
// que revisa el rol del token en cada solicitud (si alguien fuerza la URL, la API responde 403).

export const ROLES = { ADMIN: 'ADMIN', VENDEDOR: 'VENDEDOR', CLIENTE: 'CLIENTE' };

export const PESTANAS_POR_ROL = {
  ADMIN: ['dashboard', 'productos', 'criticos', 'ordenes', 'categorias', 'usuarios'],
  VENDEDOR: ['productos', 'ordenes']
};

export const esAdmin = (usuario) => usuario?.rol === ROLES.ADMIN;

export const puedeVerPanel = (usuario) => Boolean(usuario && PESTANAS_POR_ROL[usuario.rol]);

export const pestanasPermitidas = (usuario) => (usuario && PESTANAS_POR_ROL[usuario.rol]) || [];

// ¿Puede el usuario entrar a esta sección del panel? (se usa en las rutas protegidas /admin/...)
export const puedeVerSeccion = (usuario, seccion) => pestanasPermitidas(usuario).includes(seccion);

export const nombrePanel = (usuario) => (esAdmin(usuario) ? 'Panel Admin' : 'Panel Vendedor');

// Primera pantalla del panel según el rol (admin → dashboard, vendedor → productos).
export const inicioPanel = (usuario) => `/admin/${pestanasPermitidas(usuario)[0] || ''}`;
