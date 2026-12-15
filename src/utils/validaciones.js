// Reglas de validación de los formularios (Anexo 1 del caso).
// Cada función recibe el valor del campo y devuelve el mensaje de error, o '' si el valor es correcto.
// Se usan mientras el usuario escribe (validación en tiempo real) y antes de enviar al backend,
// que vuelve a validar lo mismo por seguridad.

export const DOMINIOS_PERMITIDOS = ['duoc.cl', 'profesor.duoc.cl', 'gmail.com'];
const REGEX_CORREO = /^[A-Za-z0-9._%+-]+@(duoc\.cl|profesor\.duoc\.cl|gmail\.com)$/i;
const REGEX_CORREO_GENERAL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Concuerda el género y número: "La región es obligatoria", "Los apellidos son obligatorios".
const obligatorioPara = (campo) => {
  if (campo.startsWith('Las ')) return 'son obligatorias';
  if (campo.startsWith('Los ')) return 'son obligatorios';
  if (campo.startsWith('La ')) return 'es obligatoria';
  return 'es obligatorio';
};

export const requerido = (valor, campo = 'Este campo') =>
  String(valor ?? '').trim() === '' ? `${campo} ${obligatorioPara(campo)}.` : '';

export const maximo = (valor, max, campo = 'Este campo') =>
  String(valor ?? '').length > max ? `${campo} admite hasta ${max} caracteres.` : '';

// ---------- Correo y contraseña ----------

export function validarCorreo(correo, { obligatorio = true } = {}) {
  const valor = String(correo ?? '').trim();
  if (valor === '') return obligatorio ? 'El correo es obligatorio.' : '';
  if (valor.length > 100) return 'El correo admite hasta 100 caracteres.';
  if (!REGEX_CORREO.test(valor)) return 'Solo se aceptan correos @duoc.cl, @profesor.duoc.cl o @gmail.com.';
  return '';
}

// Correo de despacho: cualquier correo con formato válido (puede ser de otra persona que recibe el pedido).
export function validarCorreoGeneral(correo) {
  const valor = String(correo ?? '').trim();
  if (valor === '') return 'El correo es obligatorio.';
  if (valor.length > 100) return 'El correo admite hasta 100 caracteres.';
  return REGEX_CORREO_GENERAL.test(valor) ? '' : 'Ingresa un correo con formato válido (ej: nombre@gmail.com).';
}

export function validarPassword(password, { obligatorio = true } = {}) {
  const valor = String(password ?? '');
  if (valor === '') return obligatorio ? 'La contraseña es obligatoria.' : '';
  if (valor.length < 4 || valor.length > 10) return 'La contraseña debe tener entre 4 y 10 caracteres.';
  return '';
}

// Sugerencias de autocompletado del correo: al escribir "ana@" propone ana@duoc.cl, ana@gmail.com, etc.
export function sugerenciasCorreo(texto) {
  const usuario = String(texto ?? '').split('@')[0].trim();
  if (usuario === '') return [];
  return DOMINIOS_PERMITIDOS.map((d) => `${usuario}@${d}`);
}

// ---------- RUN (algoritmo módulo 11) ----------

export function digitoVerificador(cuerpo) {
  let suma = 0;
  let factor = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  if (resto === 11) return '0';
  if (resto === 10) return 'K';
  return String(resto);
}

export function validarRun(run) {
  const valor = String(run ?? '').trim().toUpperCase();
  if (valor === '') return 'El RUN es obligatorio.';
  if (/[.-]/.test(valor)) return 'Escribe el RUN sin puntos ni guion (ej: 19011029K).';
  if (valor.length < 7 || valor.length > 9) return 'El RUN debe tener entre 7 y 9 caracteres.';
  if (!/^\d+[0-9K]$/.test(valor)) return 'El RUN solo puede tener números y una K al final.';
  const cuerpo = valor.slice(0, -1);
  return digitoVerificador(cuerpo) === valor.slice(-1) ? '' : 'El RUN no es válido: revisa el dígito verificador.';
}

// ---------- Fecha de nacimiento (opcional) ----------

export function validarFechaNacimiento(fecha) {
  if (!fecha) return '';
  const valor = new Date(`${fecha}T00:00:00`);
  if (Number.isNaN(valor.getTime())) return 'Fecha inválida.';
  return valor >= new Date() ? 'La fecha de nacimiento debe ser anterior a hoy.' : '';
}

// ---------- Formularios completos ----------

// Devuelve un objeto { campo: mensaje } solo con los campos que tienen error.
const soloErrores = (errores) => Object.fromEntries(Object.entries(errores).filter(([, msg]) => msg));

export const validarLogin = ({ correo, password }) => soloErrores({
  correo: validarCorreo(correo),
  password: validarPassword(password)
});

// Registro de clientes y creación/edición de usuarios en el administrador (mismas reglas).
export const validarUsuario = (u, { esEdicion = false } = {}) => soloErrores({
  run: validarRun(u.run),
  nombre: requerido(u.nombre, 'El nombre') || maximo(u.nombre, 50, 'El nombre'),
  apellido: requerido(u.apellido, 'Los apellidos') || maximo(u.apellido, 100, 'Los apellidos'),
  correo: validarCorreo(u.correo),
  password: validarPassword(u.password, { obligatorio: !esEdicion }),
  fechaNacimiento: validarFechaNacimiento(u.fechaNacimiento),
  region: requerido(u.region, 'La región'),
  comuna: requerido(u.comuna, 'La comuna'),
  direccion: requerido(u.direccion, 'La dirección') || maximo(u.direccion, 300, 'La dirección')
});

export const validarContacto = ({ nombre, correo, comentario }) => soloErrores({
  nombre: requerido(nombre, 'El nombre') || maximo(nombre, 100, 'El nombre'),
  correo: validarCorreo(correo),
  comentario: requerido(comentario, 'El comentario') || maximo(comentario, 500, 'El comentario')
});

export function validarProducto(p) {
  const numero = (v) => (String(v ?? '').trim() === '' ? NaN : Number(v));
  const precio = numero(p.precio);
  const stock = numero(p.stock);
  const critico = numero(p.stockCritico);
  const oferta = numero(p.precioOferta);
  return soloErrores({
    codigo: requerido(p.codigo, 'El código') || (String(p.codigo).trim().length < 3 ? 'El código debe tener al menos 3 caracteres.' : ''),
    nombre: requerido(p.nombre, 'El nombre') || maximo(p.nombre, 100, 'El nombre'),
    descripcion: maximo(p.descripcion, 500, 'La descripción'),
    precio: Number.isNaN(precio) ? 'El precio es obligatorio.' : precio < 0 ? 'El precio no puede ser negativo (0 = gratis).' : '',
    stock: Number.isNaN(stock) ? 'El stock es obligatorio.' : (!Number.isInteger(stock) || stock < 0) ? 'El stock debe ser un número entero mayor o igual a 0.' : '',
    stockCritico: String(p.stockCritico ?? '').trim() === '' ? ''
      : (!Number.isInteger(critico) || critico < 0) ? 'El stock crítico debe ser un número entero mayor o igual a 0.' : '',
    categoriaId: requerido(p.categoriaId, 'La categoría'),
    precioOferta: !p.oferta ? ''
      : (Number.isNaN(oferta) || oferta <= 0 || (!Number.isNaN(precio) && oferta >= precio)) ? 'El precio de oferta debe ser mayor a 0 y menor que el precio normal.' : ''
  });
}

// Datos de despacho del checkout.
export const validarDespacho = (d) => soloErrores({
  nombre: requerido(d.nombre, 'El nombre') || maximo(d.nombre, 50, 'El nombre'),
  apellido: requerido(d.apellido, 'Los apellidos') || maximo(d.apellido, 100, 'Los apellidos'),
  correo: validarCorreoGeneral(d.correo),
  calle: requerido(d.calle, 'La calle y número') || maximo(d.calle, 150, 'La calle y número'),
  depto: maximo(d.depto, 60, 'El departamento'),
  region: requerido(d.region, 'La región'),
  comuna: requerido(d.comuna, 'La comuna'),
  indicaciones: maximo(d.indicaciones, 300, 'Las indicaciones')
});
