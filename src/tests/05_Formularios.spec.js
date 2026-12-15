// Pruebas de formularios: label asociado, autocomplete, mensajes de error en tiempo real (DOM) y envío.
import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import Contacto from '../components/Contacto';
import LoginRegistro from '../components/LoginRegistro';
import CarritoCheckout from '../components/CarritoCheckout';
import Campo from '../components/comunes/Campo';
import AlertaError from '../components/comunes/AlertaError';
import Confirmacion from '../components/comunes/Confirmacion';
import RutaProtegida, { NoEncontrado, YaConectado } from '../components/RutaProtegida';
import { ApiError } from '../services/api';
import { renderConRouter, limpiarTodo, esperar, fireEvent, screen, CLIENTE, ADMIN } from './helpers';

const escribir = (id, valor) => fireEvent.change(document.getElementById(id), { target: { value: valor } });
const salir = (id) => fireEvent.blur(document.getElementById(id));

describe('Formularios y validación en tiempo real', () => {
  afterEach(() => limpiarTodo());

  it('Campo: label con htmlFor, autocomplete, ayuda, datalist de sugerencias y error accesible', () => {
    const { container, rerender } = render(<Campo id="c1" nombre="correo" etiqueta="Correo" valor="ana@" onChange={() => {}}
      autoComplete="email" ayuda="Usa tu correo" sugerencias={['ana@gmail.com']} requerido />);
    expect(container.querySelector('label').getAttribute('for')).toBe('c1');
    expect(container.querySelector('input').getAttribute('autocomplete')).toBe('email');
    expect(container.querySelector('#c1-sugerencias option').value).toBe('ana@gmail.com');
    expect(screen.getByText('Usa tu correo')).toBeTruthy();
    rerender(<Campo id="c1" nombre="correo" etiqueta="Correo" valor="x" onChange={() => {}} error="Correo inválido" tamano="sm" />);
    const input = container.querySelector('input');
    expect(input.className).toContain('is-invalid');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('c1-error');
    rerender(<Campo id="c2" nombre="r" etiqueta="Región" valor="" onChange={() => {}} opciones={[{ valor: 'a', texto: 'A' }, 'b']} />);
    expect(container.querySelectorAll('select option').length).toBe(3);
    rerender(<Campo id="c3" nombre="t" etiqueta="Texto" valor="" onChange={() => {}} filas={3} />);
    expect(container.querySelector('textarea').getAttribute('rows')).toBe('3');
  });

  it('Contacto: errores en tiempo real al escribir y salir del campo; envío correcto limpia el comentario', () => {
    const { container } = render(<Contacto usuario={null} />);
    fireEvent.click(screen.getByText('Enviar Consulta'));
    expect(container.querySelectorAll('.invalid-feedback').length).toBe(3);
    escribir('correoContacto', 'ana@hotmail.com');
    expect(container.querySelector('#correoContacto-error').textContent).toContain('Solo se aceptan');
    expect(container.querySelectorAll('#correoContacto-sugerencias option').length).toBe(3);
    escribir('correoContacto', 'ana@gmail.com');
    escribir('nombreContacto', 'Ana Rojas');
    escribir('comentarioContacto', 'Hola, ¿tienen semillas de cilantro?');
    expect(screen.getByText(/\d+\/500 caracteres/).textContent).toBe(`${'Hola, ¿tienen semillas de cilantro?'.length}/500 caracteres`);
    fireEvent.click(screen.getByText('Enviar Consulta'));
    expect(container.querySelector('#msgExito')).not.toBeNull();
    expect(document.getElementById('comentarioContacto').value).toBe('');
  });

  it('Contacto: con sesión precarga nombre y correo del usuario', () => {
    render(<Contacto usuario={CLIENTE} />);
    expect(document.getElementById('nombreContacto').value).toBe('Pedro Hacker');
    expect(document.getElementById('correoContacto').value).toBe('cliente@gmail.com');
  });

  it('Login: valida dominio y largo de la contraseña antes de llamar al backend; muestra el error 401 de la API', async () => {
    const onLogin = jasmine.createSpy('login').and.returnValue(Promise.reject(new ApiError('Correo o contraseña incorrectos', 401)));
    const { container } = renderConRouter(<LoginRegistro modo="login" onLogin={onLogin} onRegistro={() => {}} />);
    expect(document.getElementById('acc-password').getAttribute('autocomplete')).toBe('current-password');
    escribir('acc-correo', 'admin@hotmail.com');
    escribir('acc-password', '12');
    fireEvent.click(screen.getByText('Entrar'));
    expect(onLogin).not.toHaveBeenCalled();
    expect(container.querySelectorAll('.is-invalid').length).toBe(2);
    escribir('acc-correo', 'ADMIN@duoc.cl');
    escribir('acc-password', 'mala1');
    fireEvent.click(screen.getByText('Entrar'));
    expect(onLogin).toHaveBeenCalledWith('admin@duoc.cl', 'mala1', undefined);
    expect(await screen.findByText('Correo o contraseña incorrectos')).toBeTruthy();
    expect(screen.getByText(/Cliente: cliente@gmail.com/)).toBeTruthy();
  });

  it('Login: si viene de una ruta protegida avisa y la entrega a onLogin para volver allí', () => {
    const onLogin = jasmine.createSpy('login').and.returnValue(new Promise(() => {}));
    render(
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { desde: '/mis-compras' } }]}>
        <Routes><Route path="/login" element={<LoginRegistro modo="login" onLogin={onLogin} onRegistro={() => {}} />} /></Routes>
      </MemoryRouter>
    );
    expect(document.getElementById('avisoLoginRequerido')).not.toBeNull();
    escribir('acc-correo', 'cliente@gmail.com');
    escribir('acc-password', 'cliente123');
    fireEvent.click(screen.getByText('Entrar'));
    expect(onLogin).toHaveBeenCalledWith('cliente@gmail.com', 'cliente123', '/mis-compras');
    expect(screen.getByText('Validando...')).toBeTruthy();
  });

  it('Registro: RUN con dígito verificador, región y comuna dependientes y envío con todos los datos', () => {
    const onRegistro = jasmine.createSpy('registro').and.returnValue(Promise.resolve());
    const { container } = renderConRouter(<LoginRegistro modo="registro" onLogin={() => {}} onRegistro={onRegistro} />);
    escribir('acc-run', '190110292');
    expect(container.querySelector('#acc-run-error').textContent).toContain('dígito verificador');
    expect(document.getElementById('reg-comuna').disabled).toBeTrue();
    fireEvent.change(document.getElementById('reg-region'), { target: { value: 'Región de Ñuble' } });
    const comunas = [...document.querySelectorAll('#reg-comuna option')].map((o) => o.value);
    expect(comunas).toContain('Chillán');
    expect(comunas).not.toContain('Santiago');
    escribir('acc-run', '19011029k');
    escribir('acc-nombre', 'Ana');
    escribir('acc-apellido', 'Rojas Díaz');
    escribir('acc-correo', 'Ana@Gmail.com');
    escribir('acc-password', 'ana1234');
    fireEvent.change(document.getElementById('reg-comuna'), { target: { value: 'Chillán' } });
    escribir('acc-direccion', 'Av. Libertad 12');
    salir('acc-direccion');
    fireEvent.click(screen.getByText('Registrarme'));
    expect(onRegistro).toHaveBeenCalledWith(jasmine.objectContaining({
      run: '19011029K', correo: 'ana@gmail.com', region: 'Región de Ñuble', comuna: 'Chillán', fechaNacimiento: null
    }));
  });

  it('Checkout: sin datos de ejemplo, precarga los datos del usuario y valida antes de pagar', async () => {
    const carrito = { carrito: [{ id: 1, nombre: 'Tomate', precio: 1990, cantidad: 2, stock: 2 }], total: 3980,
      cambiarCantidad: jasmine.createSpy('cantidad'), quitar: jasmine.createSpy('quitar') };
    const onPagar = jasmine.createSpy('pagar').and.returnValue(Promise.reject(new ApiError('Stock insuficiente para Tomate: quedan 1 unidad(es)', 409)));
    renderConRouter(<CarritoCheckout carrito={carrito} usuario={CLIENTE} onPagar={onPagar} />);
    expect(document.getElementById('chk-calle').value).toBe('Av. Paicaví 890');
    expect(document.getElementById('chk-region').value).toBe('Región del Biobío');
    expect(document.getElementById('chk-comuna').value).toBe('Concepción');
    expect(document.getElementById('chk-indicaciones').value).toBe('');
    expect(screen.getByLabelText('Sumar uno').disabled).toBeTrue(); // tope de stock
    fireEvent.click(screen.getByLabelText('Restar uno'));
    expect(carrito.cambiarCantidad).toHaveBeenCalledWith(1, -1);
    fireEvent.click(screen.getByLabelText('Quitar Tomate'));
    expect(carrito.quitar).toHaveBeenCalledWith(1);
    // Al cambiar la región se reinicia la comuna y la validación lo marca
    fireEvent.change(document.getElementById('chk-region'), { target: { value: 'Región de Los Ríos' } });
    expect(document.getElementById('chk-comuna').value).toBe('');
    fireEvent.click(document.getElementById('btnPagar'));
    expect(onPagar).not.toHaveBeenCalled();
    expect(document.getElementById('chk-comuna-error').textContent).toContain('La comuna es obligatoria');
    fireEvent.change(document.getElementById('chk-comuna'), { target: { value: 'Valdivia' } });
    fireEvent.click(document.getElementById('btnPagar'));
    expect(onPagar).toHaveBeenCalledWith(jasmine.objectContaining({ region: 'Región de Los Ríos', comuna: 'Valdivia', calle: 'Av. Paicaví 890' }));
    expect(await screen.findByText(/Stock insuficiente/)).toBeTruthy();
  });

  it('Checkout: sin sesión pide iniciar sesión y deshabilita el pago; el carrito vacío lo informa', () => {
    const carrito = { carrito: [], total: 0, cambiarCantidad: () => {}, quitar: () => {} };
    renderConRouter(<CarritoCheckout carrito={carrito} usuario={null} onPagar={() => {}} />);
    expect(document.getElementById('avisoLogin')).not.toBeNull();
    expect(document.getElementById('carritoVacio')).not.toBeNull();
    expect(document.getElementById('btnPagar').disabled).toBeTrue();
    expect(document.getElementById('chk-calle').value).toBe('');
  });

  it('Checkout: "Simular error en pago" valida y lleva a la página de pago rechazado', async () => {
    const carrito = { carrito: [{ id: 1, nombre: 'Tomate', precio: 1990, cantidad: 1, stock: 5 }], total: 1990, cambiarCantidad: () => {}, quitar: () => {} };
    renderConRouter(<CarritoCheckout carrito={carrito} usuario={CLIENTE} onPagar={() => {}} />, {
      ruta: '/carrito', path: '/carrito', extra: [['/compra/rechazada', <p id="rechazada">rechazada</p>]]
    });
    escribir('chk-nombre', '');
    fireEvent.click(document.getElementById('btnSimularRechazo'));
    expect(document.getElementById('rechazada')).toBeNull();
    escribir('chk-nombre', 'Pedro');
    fireEvent.click(document.getElementById('btnSimularRechazo'));
    await esperar(() => document.getElementById('rechazada'));
  });

  it('AlertaError muestra estado, mensaje y detalles; Confirmación pide confirmar o cancelar', () => {
    const cerrar = jasmine.createSpy('cerrar');
    const { container, rerender } = render(<AlertaError error={new ApiError('Datos inválidos', 400, ['precio: no puede ser negativo'])} onCerrar={cerrar} />);
    expect(container.textContent).toContain('Error 400: Datos inválidos');
    expect(container.querySelectorAll('#alertaError-detalles li').length).toBe(1);
    fireEvent.click(screen.getByLabelText('Cerrar'));
    expect(cerrar).toHaveBeenCalled();
    rerender(<AlertaError error="Texto simple" />);
    expect(container.textContent).toBe('Texto simple');
    rerender(<AlertaError error={null} />);
    expect(container.innerHTML).toBe('');
    const ok = jasmine.createSpy('ok');
    const no = jasmine.createSpy('no');
    rerender(<Confirmacion abierta titulo="Eliminar" mensaje="¿Seguro?" onConfirmar={ok} onCancelar={no} peligro={false} />);
    expect(container.querySelector('#btnConfirmar').className).toContain('btn-success');
    fireEvent.click(screen.getByText('Sí, continuar'));
    fireEvent.click(screen.getByText('Cancelar'));
    expect(ok).toHaveBeenCalled();
    expect(no).toHaveBeenCalled();
    rerender(<Confirmacion abierta={false} titulo="x" mensaje="y" />);
    expect(container.querySelector('.modal')).toBeNull();
  });

  it('RutaProtegida: sin sesión redirige a /login; sin permiso muestra Acceso restringido; con permiso muestra el contenido', () => {
    const r1 = renderConRouter(<RutaProtegida usuario={null}><p>secreto</p></RutaProtegida>, {
      ruta: '/admin', path: '/admin', extra: [['/login', <p id="paginaLogin">login</p>]]
    });
    expect(document.getElementById('paginaLogin')).not.toBeNull();
    r1.unmount();
    const r2 = renderConRouter(<RutaProtegida usuario={CLIENTE} permitido={() => false}><p>secreto</p></RutaProtegida>);
    expect(document.getElementById('accesoDenegado').textContent).toContain('CLIENTE');
    r2.unmount();
    const r3 = renderConRouter(<RutaProtegida usuario={ADMIN} cargando><p>secreto</p></RutaProtegida>);
    expect(document.getElementById('verificandoSesion')).not.toBeNull();
    r3.unmount();
    renderConRouter(<><RutaProtegida usuario={ADMIN}><p>secreto</p></RutaProtegida><NoEncontrado /><YaConectado usuario={ADMIN} /></>);
    expect(screen.getByText('secreto')).toBeTruthy();
    expect(screen.getByText('Página no encontrada')).toBeTruthy();
    expect(screen.getByText(/Estás conectado como Admin/)).toBeTruthy();
  });
});
