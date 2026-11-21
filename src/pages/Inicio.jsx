import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRutas } from '../services/apiRutas';
import { apiParadas } from '../services/apiParadas';
import '../styles/inicio.css';
import MapaRuta from '../components/MapaRuta.jsx';

const svgProps = { viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':true };
const IcoBuscar = () => <svg width="20" height="20" strokeWidth="2.2" {...svgProps}><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;

export default function Inicio() {
  const [rutas,    setRutas]    = useState([]);
  const [paradas,  setParadas]  = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    Promise.all([
      apiRutas.listar({ activo: true }),
      apiParadas.listar({ activo: 'true' }),
    ]).then(([r, p]) => {
      setRutas(r);
      setParadas(p.paradas);
    }).catch(() => {})
    .finally(() => setCargando(false));
  }, []);

  const rutasFiltradas = useMemo(() => {
    const t = busqueda.trim().toLocaleLowerCase('es');
    if (!t) return rutas;
    return rutas.filter(r =>
      `${r.numero ?? ''} ${r.nombre} ${r.descripcion ?? ''}`.toLocaleLowerCase('es').includes(t)
    );
  }, [busqueda, rutas]);

  const paradasConCoords = useMemo(
    () => paradas.filter(p => p.latitud != null),
    [paradas]
  );

  return (
    <div className="iu-page-inner">

      <section className="iu-hero">
        <h1 className="iu-hero__titulo">¿A dónde viajas hoy?</h1>
        <div className="iu-busqueda">
          <IcoBuscar />
          <input
            type="search"
            aria-label="Buscar ruta o colonia"
            placeholder="Buscar ruta o colonia..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
            autoComplete="off"
          />
        </div>
        {!busqueda && rutas.length > 0 && (
          <div className="iu-chips">
            {rutas.slice(0, 5).map(r => (
              <button key={r.id} type="button" className="iu-chip"
                onClick={() => setBusqueda(r.nombre)}>
                {r.numero ? `${r.numero} · ` : ''}{r.nombre}
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="iu-grid">

        <section className="iu-grid__lista">
          <h2 className="iu-seccion__titulo">Rutas Disponibles</h2>
          {cargando ? (
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {Array.from({length:3},(_,i)=>(
                <div key={i} className="iu-skeleton" style={{ height:72, borderRadius:18 }} />
              ))}
            </div>
          ) : rutasFiltradas.length === 0 ? (
            <div className="iu-vacio">
              {busqueda ? `Sin rutas que coincidan con "${busqueda}".` : 'No hay rutas activas.'}
            </div>
          ) : (
            <div className="iu-rutas">
              {rutasFiltradas.map(r => (
                <div key={r.id} className="iu-ruta-card">
                  <div className="iu-ruta-card__barra"
                    style={r.color_hex ? { background: r.color_hex } : {}} />
                  <div className="iu-ruta-card__info">
                    <div className="iu-ruta-card__nombre">
                      {r.numero ? `${r.numero} · ` : ''}{r.nombre}
                    </div>
                    <div className="iu-ruta-card__sub">
                      {[
                        r.descripcion,
                        r.tarifa != null && `$${Number(r.tarifa).toFixed(2)} MXN`,
                        r.horario_inicio && `${r.horario_inicio}–${r.horario_fin ?? '?'}`,
                      ].filter(Boolean).join(' · ') || 'Sin descripción'}
                    </div>
                  </div>
                  <div className="iu-ruta-card__acciones">
                    <span className="iu-btn iu-btn--activo">Activo</span>
                    <Link className="iu-btn iu-btn--detalle" to={`/detalle?ruta=${r.id}`}>Detalle</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="iu-grid__mapa">
          <div className="iu-seccion__encabezado">
            <h2 className="iu-seccion__titulo">Ubicación de Paradas</h2>
            {paradasConCoords.length > 0 && (
              <span className="iu-mapa__badge">{paradasConCoords.length} paradas</span>
            )}
          </div>
          <div className="iu-mapa">
            {cargando
              ? <div className="iu-skeleton" style={{ height: 360, borderRadius: 0 }} />
              : <MapaRuta paradas={paradasConCoords} colorLinea="#5FA0D9" altura={360} />
            }
          </div>
        </section>

      </div>
    </div>
  );
}