// Pruebas de la lógica de validación de formularios (reglas del Anexo 1).
import {
  validarRun, digitoVerificador, validarCorreo, validarCorreoGeneral, validarPassword, sugerenciasCorreo,
  validarFechaNacimiento, validarLogin, validarUsuario, validarContacto, validarProducto, validarDespacho, requerido, maximo
} from '../utils/validaciones';
import { REGIONES, comunasDe, nombresRegiones } from '../data/regiones';

describe('Validaciones de formularios', () => {
  it('RUN: calcula el dígito verificador con módulo 11 (incluye K y 0)', () => {
    expect(digitoVerificador('19011029')).toBe('K');
    expect(digitoVerificador('11111111')).toBe('1');
    expect(digitoVerificador('12345678')).toBe('5');
    expect(digitoVerificador('7')).toBe('8');
    expect(digitoVerificador('10000004')).toBe('0');
  });

  it('RUN: acepta RUN válidos y rechaza vacío, puntos/guion, largo, letras y dígito incorrecto', () => {
    expect(validarRun('19011029K')).toBe('');
    expect(validarRun('19011029k')).toBe('');
    expect(validarRun('')).toContain('obligatorio');
    expect(validarRun('19.011.029-K')).toContain('sin puntos ni guion');
    expect(validarRun('12345')).toContain('entre 7 y 9');
    expect(validarRun('1234A678')).toContain('solo puede tener números');
    expect(validarRun('190110292')).toContain('dígito verificador');
  });

  it('Correo: obligatorio, máximo 100 y solo @duoc.cl, @profesor.duoc.cl o @gmail.com', () => {
    expect(validarCorreo('ana@duoc.cl')).toBe('');
    expect(validarCorreo('profe@profesor.duoc.cl')).toBe('');
    expect(validarCorreo('ANA@GMAIL.COM')).toBe('');
    expect(validarCorreo('')).toContain('obligatorio');
    expect(validarCorreo('', { obligatorio: false })).toBe('');
    expect(validarCorreo('ana@hotmail.com')).toContain('Solo se aceptan');
    expect(validarCorreo(`${'a'.repeat(95)}@gmail.com`)).toContain('100');
  });

  it('Correo de despacho: acepta cualquier dominio con formato válido', () => {
    expect(validarCorreoGeneral('papa@empresa.com')).toBe('');
    expect(validarCorreoGeneral('')).toContain('obligatorio');
    expect(validarCorreoGeneral('sin-arroba')).toContain('formato válido');
    expect(validarCorreoGeneral(`${'a'.repeat(100)}@x.cl`)).toContain('100');
  });

  it('Contraseña: entre 4 y 10 caracteres; opcional al editar', () => {
    expect(validarPassword('1234')).toBe('');
    expect(validarPassword('123')).toContain('entre 4 y 10');
    expect(validarPassword('12345678901')).toContain('entre 4 y 10');
    expect(validarPassword('')).toContain('obligatoria');
    expect(validarPassword('', { obligatorio: false })).toBe('');
  });

  it('Sugerencias de correo con los dominios permitidos', () => {
    expect(sugerenciasCorreo('ana@gm')).toEqual(['ana@duoc.cl', 'ana@profesor.duoc.cl', 'ana@gmail.com']);
    expect(sugerenciasCorreo('')).toEqual([]);
  });

  it('Fecha de nacimiento: opcional y anterior a hoy', () => {
    expect(validarFechaNacimiento('')).toBe('');
    expect(validarFechaNacimiento('2000-05-10')).toBe('');
    expect(validarFechaNacimiento('2999-01-01')).toContain('anterior a hoy');
    expect(validarFechaNacimiento('no-es-fecha')).toBe('Fecha inválida.');
  });

  it('Formulario de usuario: devuelve solo los campos con error', () => {
    const errores = validarUsuario({ run: '1', nombre: '', apellido: 'X'.repeat(101), correo: 'a@b.com', password: '1',
      fechaNacimiento: '', region: '', comuna: '', direccion: '' });
    expect(Object.keys(errores).sort()).toEqual(['apellido', 'comuna', 'correo', 'direccion', 'nombre', 'password', 'region', 'run']);
    const ok = validarUsuario({ run: '19011029K', nombre: 'Ana', apellido: 'Rojas', correo: 'ana@gmail.com', password: '',
      region: 'Región de Ñuble', comuna: 'Chillán', direccion: 'Calle 1' }, { esEdicion: true });
    expect(ok).toEqual({});
  });

  it('Login, contacto y despacho', () => {
    expect(validarLogin({ correo: 'admin@duoc.cl', password: 'admin123' })).toEqual({});
    expect(Object.keys(validarLogin({ correo: '', password: '' }))).toEqual(['correo', 'password']);
    expect(validarContacto({ nombre: 'Ana', correo: 'ana@duoc.cl', comentario: 'Hola' })).toEqual({});
    expect(validarContacto({ nombre: 'Ana', correo: 'ana@duoc.cl', comentario: 'x'.repeat(501) }).comentario).toContain('500');
    const d = validarDespacho({ nombre: '', apellido: 'A', correo: 'x', calle: '', depto: '', region: '', comuna: '', indicaciones: '' });
    expect(Object.keys(d).sort()).toEqual(['calle', 'comuna', 'correo', 'nombre', 'region']);
  });

  it('Producto: código mín. 3, precio desde 0, stock entero, stock crítico opcional y precio de oferta menor', () => {
    const base = { codigo: 'SE001', nombre: 'Pala', descripcion: '', precio: '0', stock: '3', stockCritico: '', categoriaId: '1', oferta: false, precioOferta: '' };
    expect(validarProducto(base)).toEqual({});
    expect(validarProducto({ ...base, codigo: 'AB' }).codigo).toContain('al menos 3');
    expect(validarProducto({ ...base, precio: '-1' }).precio).toContain('negativo');
    expect(validarProducto({ ...base, precio: '' }).precio).toContain('obligatorio');
    expect(validarProducto({ ...base, stock: '2.5' }).stock).toContain('entero');
    expect(validarProducto({ ...base, stock: '' }).stock).toContain('obligatorio');
    expect(validarProducto({ ...base, stockCritico: '-2' }).stockCritico).toContain('entero');
    expect(validarProducto({ ...base, categoriaId: '' }).categoriaId).toContain('obligatoria');
    expect(validarProducto({ ...base, precio: '1000', oferta: true, precioOferta: '1500' }).precioOferta).toContain('menor');
    expect(validarProducto({ ...base, precio: '1000', oferta: true, precioOferta: '900' })).toEqual({});
  });

  it('Funciones genéricas y regiones dependientes', () => {
    expect(requerido('  ', 'El nombre')).toBe('El nombre es obligatorio.');
    expect(maximo('abcd', 3, 'X')).toBe('X admite hasta 3 caracteres.');
    expect(REGIONES.length).toBe(16);
    expect(nombresRegiones()).toContain('Región Metropolitana de Santiago');
    expect(comunasDe('Región de Ñuble')).toContain('Chillán');
    expect(comunasDe('Región inventada')).toEqual([]);
  });
});
