import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
// Hoja de estilos propia (paleta y tipografías de la marca); va después de Bootstrap para poder ajustarlo.
import './estilos.css';
import App from './App';

// HashRouter: cada vista tiene su URL (app.html#/productos, app.html#/admin/ordenes...).
// Funciona al recargar y con el botón Atrás sin configurar el servidor, porque la ruta va después del #.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>
);
