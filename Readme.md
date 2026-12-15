# HuertoHogar 🌱

Tienda web de semillas, sustratos, herramientas y fertilizantes para huertos urbanos.
Proyecto de **DSY1104 (Desarrollo Fullstack II, sección 003D, Duoc UC)** — versión final para la **Evaluación Final Transversal**.
Este repositorio es el **frontend React**, conectado a un backend **Spring Boot + MySQL** con autenticación **JWT por roles**:
👉 Backend: https://github.com/antonioespinoza10/huerto-hogar-backend

## 👥 Equipo

- Samuel Berrios
- Antonio Espinoza
- Tomás González Llanos

## 🛠️ Tecnologías

| Área | Herramienta |
|---|---|
| Interfaz | React 18.3 (componentes, props, estado, hooks propios) |
| Rutas | React Router 7.1 (una URL por vista, rutas protegidas por rol) |
| Diseño responsivo | Bootstrap 5.3 y Bootstrap Icons |
| Comunicación REST | axios 1.7 con interceptores (token y renovación automática) |
| Servidor de desarrollo | Vite 5.4 |
| Pruebas | Jasmine 4.6 + Karma 6.4 + React Testing Library |
| Cobertura | karma-coverage (Istanbul) sobre todos los componentes, umbral mínimo de 80 % |

## ✨ Funcionalidades

- **Rutas:** cada vista tiene su URL (`app.html#/productos`, `#/productos/1`, `#/admin/ordenes`...). Se puede recargar sin perder la vista y el botón **Atrás** funciona.
- **Tienda:** inicio, catálogo con búsqueda y filtros en la URL, detalle, categorías, ofertas, nosotros con **video embebido**, blog con detalle y contacto.
- **Carrito:** se guarda en `localStorage` (no se pierde al recargar) y respeta el stock disponible.
- **Checkout:** los datos de despacho parten con los del usuario; región y comuna se eligen de listas dependientes (16 regiones) y todo se valida antes de enviar.
- **Cuentas:** registro con RUN (módulo 11), correos `@duoc.cl` / `@profesor.duoc.cl` / `@gmail.com`, contraseña de 4 a 10 caracteres, región, comuna y dirección.
- **Sesión:** token, refresh token y usuario en `localStorage`; al recargar se valida con el backend y, si el token venció, se renueva solo (con rotación del refresh).
- **Roles:** **administrador** con acceso total; **vendedor** solo ve productos y órdenes; **cliente** solo la tienda. Una URL no permitida muestra "Acceso restringido".
- **Panel:** dashboard, CRUD de productos (código, stock crítico), stock crítico, órdenes con flujo de estados, categorías y usuarios; confirmación antes de eliminar o anular y errores de la API con su detalle.
- **Formularios accesibles:** `label` con `htmlFor`, `autocomplete`, sugerencias y mensajes de error en tiempo real.

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@duoc.cl | admin123 |
| Vendedor | vendedor@duoc.cl | vende123 |
| Cliente | cliente@gmail.com | cliente123 |

## 🚀 Cómo ejecutar

1. Inicia el **backend** (ver su README): crea su archivo `.env` y ejecuta `.\mvnw.cmd spring-boot:run` con MySQL encendido.
2. En este repositorio (Node.js 18 o superior):

```bash
npm install
npm run dev        # abrir http://localhost:5173/app.html
```

> Si PowerShell bloquea `npm`, usa `npm.cmd install` y `npm.cmd run dev`.

La dirección de la API se puede cambiar creando un archivo `.env` con `VITE_API_URL=http://localhost:8080/api/v1`.

## 🧪 Pruebas unitarias

```bash
npm test           # Karma abre Chrome, ejecuta las pruebas y genera la cobertura
npm run test:ci    # lo mismo en modo headless (sin abrir ventana)
```

- **82 pruebas** en 7 archivos de `src/tests/`: validaciones, servicios axios (interceptores y renovación), carrito y hooks, tienda, formularios, panel por rol y la app completa con rutas.
- Tipos de prueba: renderizado y renderizado condicional, props, estado, eventos y **manipulación del DOM**. La API se simula reemplazando el adapter de axios (`src/tests/helpers.js`).
- Cobertura medida sobre **todos los componentes** (40 archivos): 97,26 % sentencias, 92,62 % ramas, 96,55 % funciones y 96,96 % líneas.
- El informe HTML queda en `coverage/html/index.html`.

## 📁 Estructura del repositorio

```text
huerto-hogar/
├── app.html                 # entrada de la tienda React
├── index.html               # sitio estático de la EP1 (se conserva)
├── src/
│   ├── main.jsx             # monta la app con HashRouter y Bootstrap
│   ├── App.jsx              # rutas, sesión, carrito y catálogo
│   ├── components/          # vistas de la tienda (Navbar, Productos, CarritoCheckout...)
│   │   ├── admin/           # panel: layout, dashboard, productos, órdenes, categorías, usuarios
│   │   └── comunes/         # Campo, AlertaError, Confirmacion, SelectorRegionComuna
│   ├── hooks/               # useCarrito (localStorage) y useFormulario (validación en tiempo real)
│   ├── services/            # api.js (axios + JWT), config.js, permisos.js (roles)
│   ├── data/                # data.js (servicios por endpoint) y regiones.js
│   ├── utils/validaciones.js
│   └── tests/               # pruebas Jasmine (*.spec.js) y helpers.js
├── karma.conf.cjs           # Karma, cobertura y umbrales
├── vite.config.js
├── docs/                    # documentación final del examen
└── Readme.md
```

## 📄 Documentación (carpeta `docs/`)

- `ERS_HuertoHogar_v4.0.docx` y `Planilla_Requerimientos_HuertoHogar_v4.0.xlsx` — requisitos (IEEE 830).
- `Manual_de_Usuario_HuertoHogar_v2.0.docx` — instalación y uso con capturas.
- `DSY1104-003D-HuertoHogar-ICP-001_v2.0.docx` — informe de cobertura de pruebas.
- `Documentacion_APIs_HuertoHogar_v2.0.xlsx` — documentación de la API.
- `Documentacion_APIs_e_Integracion_HuertoHogar_v2.0.docx` — modelo de datos, endpoints, seguridad, integración, pruebas y resultados.
