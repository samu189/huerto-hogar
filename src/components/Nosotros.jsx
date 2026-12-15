import React from 'react';

// Video de YouTube embebido (versión sin cookies): "Huerto para Principiantes", canal Cosas del Jardín.
export const VIDEO_NOSOTROS = 'https://www.youtube-nocookie.com/embed/uniGzuqH3nE';

const EQUIPO = ['Samuel Berrios', 'Antonio Espinoza', 'Tomás González Llanos'];

export default function Nosotros() {
  return (
    <div className="container py-5">
      <section className="row align-items-center g-4 mb-5">
        <div className="col-md-6">
          <h1 className="h2 fw-bold text-success mb-3">Sobre HuertoHogar</h1>
          <p className="lead">Somos un emprendimiento chileno dedicado a promover el autocultivo sustentable en espacios urbanos.</p>
          <p>Entregamos herramientas, insumos de primera calidad y asesoría técnica especializada para que transformes tu hogar en un espacio verde y lleno de vida.</p>
        </div>
        <div className="col-md-6">
          <img
            src="https://images.unsplash.com/photo-1592150621744-aca64f48394a?auto=format&fit=crop&w=800&q=80"
            alt="Plantas cultivadas dentro de un hogar"
            className="img-fluid rounded shadow-sm w-100"
            style={{ height: '300px', objectFit: 'cover' }}
          />
        </div>
      </section>

      <section className="mb-5" aria-labelledby="tituloVideo">
        <h2 className="h4 fw-bold mb-3" id="tituloVideo">🎥 Empieza tu huerto desde cero</h2>
        <p className="text-muted">Te dejamos un video con los consejos más importantes para comenzar tu huerto en casa.</p>
        <div className="ratio ratio-16x9 rounded shadow-sm overflow-hidden">
          <iframe
            id="videoNosotros"
            src={VIDEO_NOSOTROS}
            title="Huerto para principiantes: consejos para comenzar desde cero"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          ></iframe>
        </div>
        <p className="small text-muted mt-2">Video: «Huerto para Principiantes», canal Cosas del Jardín (YouTube).</p>
      </section>

      <section aria-labelledby="tituloEquipo">
        <h2 className="h4 fw-bold mb-3" id="tituloEquipo">Equipo de desarrollo</h2>
        <ul className="list-group list-group-horizontal-md">
          {EQUIPO.map((nombre) => <li key={nombre} className="list-group-item flex-fill">👩‍💻 {nombre}</li>)}
        </ul>
      </section>
    </div>
  );
}
