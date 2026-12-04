import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { apiRutas } from '../services/apiRutas';
import { alternarRutaFavorita, obtenerRutasFavoritas } from '../utils/favoritas';
import '../styles/favoritas.css';

function Estrella() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="m12 2 3.09 6.26 6.91 1-5 4.87 1.18 6.87L12 17.77l-6.18 3.23L7 14.13 2 9.26l6.91-1L12 2Z" />
    </svg>
  );
}

export default function Favoritas() {
  const { usuario } = useAuth();
  const [rutas, setRutas] = useState([]);
  const [favoritas, setFavoritas] = useState(() => obtenerRutasFavoritas(usuario));
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const sincronizar = useCallback(() => setFavoritas(obtenerRutasFavoritas(usuario)), [usuario]);

  useEffect(() => {
    sincronizar();
    apiRutas.listar({ activo: true })
      .then(setRutas)
      .catch((err) => setError(err.message || 'No se pudieron cargar tus rutas favoritas.'))
      .finally(() => setCargando(false));
  }, [sincronizar]);

  useEffect(() => {
    window.addEventListener('storage', sincronizar);
    return () => window.removeEventListener('storage', sincronizar);
  }, [sincronizar]);

  const rutasFavoritas = rutas.filter((ruta) => favoritas.includes(String(ruta.id)));

  const quitarFavorita = (rutaId) => {
    setFavoritas(alternarRutaFavorita(usuario, rutaId));
  };

  return (
    <div className="iu-page-inner fav-page">
      <header className="fav-hero">
        <div className="fav-hero__icono"><Estrella /></div>
        <div>
          <p className="fav-hero__eyebrow">Tu transporte, a la mano</p>
          <h1>Mis rutas favoritas</h1>
          <p>Guarda las rutas que usas con frecuencia para encontrarlas rápidamente.</p>
        </div>
        <Link className="fav-hero__accion" to="/inicio">Explorar rutas</Link>
      </header>

      {cargando ? (
        <div className="fav-lista" aria-label="Cargando rutas favoritas">
          {[1, 2, 3].map((item) => <div className="fav-skeleton" key={item} />)}
        </div>
      ) : error ? (
        <div className="fav-estado fav-estado--error" role="alert">{error}</div>
      ) : rutasFavoritas.length === 0 ? (
        <section className="fav-estado">
          <div className="fav-estado__estrella"><Estrella /></div>
          <h2>Aún no tienes rutas favoritas</h2>
          <p>Abre el detalle de una ruta y toca la estrella para guardarla aquí.</p>
          <Link className="fav-boton" to="/inicio">Ver rutas disponibles</Link>
        </section>
      ) : (
        <section className="fav-resultados" aria-label="Rutas favoritas">
          <div className="fav-resultados__cabecera">
            <h2>Guardadas por ti</h2>
            <span>{rutasFavoritas.length} {rutasFavoritas.length === 1 ? 'ruta' : 'rutas'}</span>
          </div>
          <div className="fav-lista">
            {rutasFavoritas.map((ruta) => (
              <article className="fav-card" key={ruta.id}>
                <span className="fav-card__barra" style={{ background: ruta.color_hex || '#5FA0D9' }} />
                <div className="fav-card__contenido">
                  <span className="fav-card__numero">
                    {ruta.numero ? `Ruta ${ruta.numero}` : 'Ruta'}
                    {ruta.desvio_temporal && <span className="fav-card__desvio">Desvío vigente</span>}
                  </span>
                  <h3>{ruta.nombre}</h3>
                  <p>{ruta.descripcion || 'Consulta el trayecto y las paradas de esta ruta.'}</p>
                  <div className="fav-card__datos">
                    {ruta.tarifa != null && <span>${Number(ruta.tarifa).toFixed(2)} MXN</span>}
                    {ruta.horario_inicio && <span>{String(ruta.horario_inicio).slice(0, 5)} – {String(ruta.horario_fin || '').slice(0, 5)}</span>}
                  </div>
                </div>
                <div className="fav-card__acciones">
                  <Link className="fav-boton" to={`/detalle?ruta=${encodeURIComponent(ruta.id)}`}>Ver ruta</Link>
                  <button type="button" className="fav-quitar" onClick={() => quitarFavorita(ruta.id)}>
                    <Estrella /> Quitar
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
