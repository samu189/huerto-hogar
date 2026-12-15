import React from 'react';
import { Link } from 'react-router';

export default function Footer() {
  return (
    <footer className="bg-dark text-white py-4 mt-5">
      <div className="container">
        <div className="row g-3 text-center text-md-start">
          <section className="col-md-6">
            <h2 className="h6 fw-bold mb-1">🌱 HuertoHogar Chile</h2>
            <p className="mb-0 small text-secondary">Cultivando sustentabilidad y naturaleza en espacios urbanos.</p>
          </section>
          <nav className="col-md-6 text-md-end" aria-label="Enlaces del pie de página">
            <Link className="link-light me-3 small" to="/nosotros">Nosotros</Link>
            <Link className="link-light me-3 small" to="/blog">Blog</Link>
            <Link className="link-light small" to="/contacto">Contacto</Link>
          </nav>
        </div>
        <p className="text-center small text-secondary mt-3 mb-0">Proyecto DSY1104 - Evaluación Final Transversal | Duoc UC 2026</p>
      </div>
    </footer>
  );
}
