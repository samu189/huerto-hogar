import React from 'react';
import { Link, useParams } from 'react-router';

export const POSTS = [
  {
    id: 1,
    titulo: 'Cómo iniciar tu primer huerto en el balcón',
    fecha: '02 de Octubre, 2026',
    resumen: 'Aprende los conceptos básicos para cultivar albahaca y tomates en maceteros.',
    contenido: [
      'Para iniciar tu huerto en balcón requieres al menos 4 horas de luz solar directa, maceteros con buen drenaje y un sustrato ligero enriquecido con compost.',
      'Comienza con especies fáciles como albahaca, lechuga, rabanitos o tomates cherry. Riega temprano en la mañana y revisa la humedad del sustrato metiendo un dedo: si está seco a 2 cm, es momento de regar.'
    ],
    imagen: 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&w=800&q=80',
    video: 'https://www.youtube-nocookie.com/embed/AhW6X5f9L_w',
    tituloVideo: 'Cómo empezar un huerto desde cero (laTanina)'
  },
  {
    id: 2,
    titulo: 'Beneficios del Humus de Lombriz en tus cultivos',
    fecha: '15 de Septiembre, 2026',
    resumen: 'Descubre por qué este abono orgánico mejora el crecimiento vegetal.',
    contenido: [
      'El humus aporta bacterias benéficas, regula el pH del suelo y retiene la humedad óptima sin correr riesgos de sobre-fertilización.',
      'Mezcla una parte de humus por cada cuatro de sustrato al trasplantar, o aplica una capa de 1 cm sobre la tierra cada mes como abono de mantención.'
    ],
    imagen: 'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=800&q=80'
  }
];

export default function Blogs() {
  return (
    <section className="container py-4">
      <h1 className="h2 fw-bold text-success mb-4">Blog y Consejos Verdes</h1>
      <div className="row row-cols-1 row-cols-md-2 g-4">
        {POSTS.map((post) => (
          <div key={post.id} className="col">
            <article className="card h-100 shadow-sm">
              <img src={post.imagen} className="card-img-top" alt={post.titulo} style={{ height: '200px', objectFit: 'cover' }} />
              <div className="card-body">
                <time className="text-muted small">{post.fecha}</time>
                <h2 className="h5 card-title fw-bold mt-1">{post.titulo}</h2>
                <p className="card-text">{post.resumen}</p>
                <Link className="btn btn-outline-success btn-sm" to={`/blog/${post.id}`}>Leer Entrada Completa</Link>
              </div>
            </article>
          </div>
        ))}
      </div>
    </section>
  );
}

// Detalle de una entrada (/blog/:id). La primera incluye un video embebido.
export function DetalleBlog() {
  const { id } = useParams();
  const post = POSTS.find((p) => String(p.id) === id);
  if (!post) {
    return (
      <div className="container py-5 text-center" id="blogNoEncontrado">
        <p className="text-muted">La entrada que buscas no existe.</p>
        <Link to="/blog">← Volver al Blog</Link>
      </div>
    );
  }
  return (
    <article className="container py-4" style={{ maxWidth: '900px' }}>
      <Link className="btn btn-link text-decoration-none mb-3 px-0" to="/blog">← Volver al Blog</Link>
      <img src={post.imagen} alt={post.titulo} className="img-fluid rounded mb-3 w-100" style={{ height: '320px', objectFit: 'cover' }} />
      <h1 className="h2 fw-bold">{post.titulo}</h1>
      <p className="text-muted"><time>{post.fecha}</time></p>
      {post.contenido.map((parrafo) => <p className="fs-5" key={parrafo}>{parrafo}</p>)}
      {post.video && (
        <section className="mt-4" aria-label="Video de la entrada">
          <div className="ratio ratio-16x9 rounded shadow-sm overflow-hidden">
            <iframe id="videoBlog" src={post.video} title={post.tituloVideo} loading="lazy" allowFullScreen
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe>
          </div>
          <p className="small text-muted mt-2">Video: {post.tituloVideo}.</p>
        </section>
      )}
    </article>
  );
}
