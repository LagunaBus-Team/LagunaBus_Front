import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRutas } from '../services/apiRutas';
import { apiRouteStops } from '../services/apiRouteStops';
import AvisoDesvio from '../components/AvisoDesvio.jsx';
import { obtenerGeometriaVigente } from '../utils/desvios.js';
import '../styles/inicio.css';
import MapaRuta from '../components/MapaRuta.jsx';

const svgProps = { viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':true };
const IcoBuscar = () => <svg width="20" height="20" strokeWidth="2.2" {...svgProps}><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const IcoMapa = () => <svg width="34" height="34" strokeWidth="1.8" {...svgProps}><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>;

export default function Inicio() {
  const [rutas,    setRutas]    = useState([]);
  const [paradasRuta, setParadasRuta] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [cargandoParadas, setCargandoParadas] = useState(false);
  const [errorParadas, setErrorParadas] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [rutaSeleccionadaId, setRutaSeleccionadaId] = useState('');

  useEffect(() => {
    apiRutas.listar({ activo: true })
      .then(setRutas)
      .catch(() => {})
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
    () => paradasRuta.filter(p => Number.isFinite(Number(p.latitud)) && Number.isFinite(Number(p.longitud))),
    [paradasRuta]
  );
  const rutaSeleccionada = rutas.find(r => r.id === rutaSeleccionadaId) ?? null;
  const vistaMapa = obtenerGeometriaVigente(rutaSeleccionada, paradasConCoords);
  const tieneMapa = Boolean(vistaMapa.geometria) || paradasConCoords.length > 0;
  const geometriaMapa = vistaMapa.tieneDesvio || paradasConCoords.length < 2
    ? vistaMapa.geometria ?? undefined
    : undefined;
  const colorMapa = vistaMapa.tieneDesvio
    ? '#C4103F'
    : rutaSeleccionada?.color_hex ?? '#5FA0D9';

  useEffect(() => {
    if (cargando || !busqueda.trim()) return;
    setRutaSeleccionadaId((actual) => {
      if (rutasFiltradas.length === 1) return rutasFiltradas[0].id;
      return rutasFiltradas.some(r => r.id === actual) ? actual : '';
    });
  }, [busqueda, cargando, rutasFiltradas]);

  useEffect(() => {
    if (!rutaSeleccionadaId) {
      setParadasRuta([]);
      setErrorParadas('');
      setCargandoParadas(false);
      return;
    }

    const controller = new AbortController();
    setParadasRuta([]);
    setCargandoParadas(true);
    setErrorParadas('');
    apiRouteStops.paradasDeRuta(rutaSeleccionadaId, { signal: controller.signal })
      .then(data => setParadasRuta([...data].sort((a, b) => a.orden - b.orden)))
      .catch(error => {
        if (!controller.signal.aborted) {
          setParadasRuta([]);
          setErrorParadas(error.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargandoParadas(false);
      });

    return () => controller.abort();
  }, [rutaSeleccionadaId]);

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
            onChange={e => {
              setBusqueda(e.target.value);
              setRutaSeleccionadaId('');
            }}
            autoComplete="off"
          />
        </div>
        {!busqueda && rutas.length > 0 && (
          <div className="iu-chips">
            {rutas.slice(0, 5).map(r => (
              <button key={r.id} type="button" className="iu-chip"
                onClick={() => {
                  setBusqueda(r.nombre);
                  setRutaSeleccionadaId(r.id);
                }}>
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
                <div key={r.id} className={`iu-ruta-card${rutaSeleccionadaId === r.id ? ' is-selected' : ''}`}>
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
                        r.desvio_temporal && 'Desvío vigente',
                      ].filter(Boolean).join(' · ') || 'Sin descripción'}
                    </div>
                  </div>
                  <div className="iu-ruta-card__acciones">
                    <span className="iu-btn iu-btn--activo">Activo</span>
                    <button
                      type="button"
                      className={`iu-btn iu-btn--mapa${rutaSeleccionadaId === r.id ? ' is-active' : ''}`}
                      onClick={() => setRutaSeleccionadaId(r.id)}
                      aria-pressed={rutaSeleccionadaId === r.id}
                    >
                      Ver mapa
                    </button>
                    <Link className="iu-btn iu-btn--detalle" to={`/detalle?ruta=${r.id}`}>Detalle</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="iu-grid__mapa">
          <div className="iu-seccion__encabezado">
            <h2 className="iu-seccion__titulo">
              {rutaSeleccionada
                ? `Trayecto: ${rutaSeleccionada.numero ? `${rutaSeleccionada.numero} · ` : ''}${rutaSeleccionada.nombre}`
                : 'Ubicación de Paradas'}
            </h2>
            {rutaSeleccionada && !cargandoParadas && !errorParadas && (
              <span className="iu-mapa__badge">
                {vistaMapa.tieneDesvio ? 'Desvío vigente' : `${paradasConCoords.length} paradas`}
              </span>
            )}
          </div>
          <div className="iu-mapa">
            {cargando
              ? <div className="iu-skeleton" style={{ height: 360, borderRadius: 0 }} />
              : !rutaSeleccionada
                ? (
                  <div className="iu-mapa__vacio" role="status">
                    <IcoMapa />
                    <strong>Selecciona una ruta para ver su trayecto</strong>
                    <span>El mapa permanecerá vacío hasta elegir una ruta.</span>
                  </div>
                )
                : !cargandoParadas && !tieneMapa
                  ? (
                    <div className="iu-mapa__vacio" role="status">
                      <IcoMapa />
                      <strong>Esta ruta aún no tiene trayecto para mostrar</strong>
                      <span>Agrega geometría o paradas con coordenadas.</span>
                    </div>
                  )
                  : !tieneMapa
                    ? <div className="iu-skeleton" style={{ height: 360, borderRadius: 0 }} />
                    : (
                      <>
                        {vistaMapa.tieneDesvio && (
                          <div className="iu-mapa__desvio">
                            <AvisoDesvio desvio={rutaSeleccionada.desvio_temporal} />
                          </div>
                        )}
                        {cargandoParadas && (
                          <p className="iu-mapa__aviso" role="status">Cargando paradas de la ruta…</p>
                        )}
                        {errorParadas && (
                          <p className="iu-mapa__aviso iu-mapa__aviso--error" role="alert">{errorParadas}</p>
                        )}
                        <MapaRuta
                          paradas={paradasConCoords}
                          geometria={geometriaMapa}
                          geometriaBase={vistaMapa.tieneDesvio ? vistaMapa.geometriaBase ?? undefined : undefined}
                          colorLinea={colorMapa}
                          altura={360}
                          trazarPorCalles={vistaMapa.tieneDesvio}
                          trazarBasePorCalles={vistaMapa.tieneDesvio && paradasConCoords.length >= 2}
                          mostrarLeyenda={vistaMapa.tieneDesvio}
                          etiquetaMapa={vistaMapa.tieneDesvio
                            ? 'Mapa del desvío vigente de la ruta'
                            : 'Mapa del trayecto de la ruta'}
                        />
                      </>
                    )}
          </div>
        </section>

      </div>
    </div>
  );
}
