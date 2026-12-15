// Utilidades compartidas por las pantallas del panel.
export const clp = (valor) => `$${Number(valor).toLocaleString('es-CL')}`;
export const fecha = (iso) => new Date(iso).toLocaleString('es-CL');
export const COLOR_ESTADO = { PAGADA: 'bg-primary', ENVIADA: 'bg-info text-dark', ENTREGADA: 'bg-success', ANULADA: 'bg-secondary' };
export const TITULOS = {
  dashboard: '📊 Dashboard',
  productos: '📦 Productos',
  criticos: '⚠️ Stock Crítico',
  ordenes: '🧾 Órdenes',
  categorias: '📂 Categorías',
  usuarios: '👥 Usuarios'
};
