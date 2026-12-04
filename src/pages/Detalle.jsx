import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import AvisoDesvio from '../components/AvisoDesvio.jsx';
import { apiRutas } from '../services/apiRutas';
import { apiRouteStops } from '../services/apiRouteStops';
import MapaRuta from '../components/MapaRuta.jsx';
import { obtenerGeometriaVigente } from '../utils/desvios.js';
import { alternarRutaFavorita, obtenerRutasFavoritas } from '../utils/favoritas.js';
import BusViewer from '../components/BusViewer.jsx';
import '../styles/detalle.css';

const S = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const IcoFlecha   = () => <svg width="22" height="22" strokeWidth="2.4" {...S}><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>;
const IcoEstrella = ({ llena }) => <svg width="22" height="22" strokeWidth="2" {...S} fill={llena ? 'currentColor' : 'none'}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
const IcoReloj    = () => <svg width="22" height="22" strokeWidth="2" {...S}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const IcoTelefono = () => <svg width="22" height="22" strokeWidth="2" {...S}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>;
const IcoBus      = () => <svg width="18" height="18" strokeWidth="2.2" {...S}><rect x="4" y="3" width="16" height="14" rx="2"/><line x1="4" y1="11" x2="20" y2="11"/><circle cx="8" cy="20" r="1"/><circle cx="16" cy="20" r="1"/></svg>;

export default function Detalle() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rutaIdParam = searchParams.get('ruta') ?? '';

  const [rutas,     setRutas]     = useState([]);
  const [rutaId,    setRutaId]    = useState(rutaIdParam);
  const [paradas,   setParadas]   = useState([]);
  const [cargando,  setCargando]  = useState(true);
  const [cargandoP, setCargandoP] = useState(false);
  const [favoritas, setFavoritas] = useState(() => obtenerRutasFavoritas(usuario));
  const [avisoFavorita, setAvisoFavorita] = useState('');

  useEffect(() => {
    apiRutas.listar({ activo: true })
      .then(r => {
        setRutas(r);
        if (!rutaIdParam && r[0]) setRutaId(r[0].id);
      })
      .catch(() => {})
      .finally(() => setCargando(false));
  }, [rutaIdParam]);

  useEffect(() => {
    if (!rutaId) return;
    setCargandoP(true);
    apiRouteStops.paradasDeRuta(rutaId)
      .then(p => setParadas(p.sort((a, b) => a.orden - b.orden)))
      .catch(() => setParadas([]))
      .finally(() => setCargandoP(false));
  }, [rutaId]);

  const ruta = useMemo(() => rutas.find(r => r.id === rutaId) ?? null, [rutas, rutaId]);
  const textosCamion = [
    { etiqueta: 'Frente · letrero 1', texto: ruta?.texto_frente_1 },
    { etiqueta: 'Frente · letrero 2', texto: ruta?.texto_frente_2 },
    { etiqueta: 'Lado izquierdo',     texto: ruta?.texto_lado_izq },
    { etiqueta: 'Lado derecho',       texto: ruta?.texto_lado_der },
  ].filter(item => item.texto?.trim());
  const favorita = favoritas.includes(String(rutaId));

  useEffect(() => {
    setFavoritas(obtenerRutasFavoritas(usuario));
  }, [usuario]);

  useEffect(() => {
    const sincronizar = () => setFavoritas(obtenerRutasFavoritas(usuario));
    window.addEventListener('storage', sincronizar);
    return () => window.removeEventListener('storage', sincronizar);
  }, [usuario]);

  useEffect(() => {
    if (!avisoFavorita) return undefined;
    const temporizador = window.setTimeout(() => setAvisoFavorita(''), 2600);
    return () => window.clearTimeout(temporizador);
  }, [avisoFavorita]);

  const cambiarFavorita = () => {
    setFavoritas(alternarRutaFavorita(usuario, rutaId));
    setAvisoFavorita(favorita ? 'Ruta quitada de favoritos.' : '¡Ruta agregada a favoritos!');
  };
  const paradasConCoords = paradas.filter((p) => (
    Number.isFinite(Number(p.latitud)) && Number.isFinite(Number(p.longitud))
  ));
  const vistaMapa = obtenerGeometriaVigente(ruta, paradasConCoords);
  const tieneMapa = Boolean(vistaMapa.geometria) || paradasConCoords.length > 0;
  const geometriaMapa = vistaMapa.tieneDesvio || paradasConCoords.length < 2
    ? vistaMapa.geometria ?? undefined
    : undefined;

  const origen  = paradas[0]?.nombre;
  const destino = paradas.length > 1 ? paradas[paradas.length - 1].nombre : null;
  const color   = ruta?.color_hex ?? '#BF0F3E';
  const colorMapa = vistaMapa.tieneDesvio ? '#C4103F' : color;
  const hhmm    = h => (h ? String(h).slice(0, 5) : h); 

  const unidadCodigo   = ruta?.unidad_codigo ?? null;
  const paradaActivaId = ruta?.parada_actual_id ?? null; 
  const etiquetaUnidad = ['UNIDAD', unidadCodigo, ruta?.numero].filter(Boolean).join(' · ').replace('UNIDAD ·', 'UNIDAD');

  return (
    <div className="dt-page" style={{ '--dt-ruta': color }}>
      {/* ── Cabecera ── */}
      <header className="dt-header">
        <button type="button" className="dt-header__btn dt-header__btn--atras"
          onClick={() => navigate(-1)} aria-label="Volver">
          <IcoFlecha />
        </button>

        <div className="dt-header__titulos">
          <h1 className="dt-header__titulo">
            {ruta ? `${ruta.nombre}${ruta.numero ? ` ${ruta.numero}` : ''}` : 'Detalle de Rutas'}
          </h1>
          {ruta && (origen && destino
            ? <p className="dt-header__sub">{origen} → {destino}</p>
            : ruta.descripcion && <p className="dt-header__sub">{ruta.descripcion}</p>)}
        </div>

        <div className="dt-fav-control">
          <button type="button"
            className={`dt-header__btn dt-header__btn--fav${favorita ? ' is-activa' : ''}`}
            onClick={cambiarFavorita}
            aria-pressed={favorita}
            aria-label={favorita ? 'Quitar de favoritas' : 'Agregar a favoritas'}>
            <IcoEstrella llena={favorita} />
          </button>
          {avisoFavorita && <span className="dt-fav-aviso" role="status" aria-live="polite">{avisoFavorita}</span>}
        </div>
      </header>

      <div className="dt-selector">
        <label className="dt-selector__label" htmlFor="sel-ruta">Ruta</label>
        {cargando ? (
          <div className="dt-skeleton" style={{ height: 44, flex: 1 }} />
        ) : (
          <select id="sel-ruta" className="dt-selector__select"
            value={rutaId} onChange={e => setRutaId(e.target.value)}>
            {rutas.map(r => (
              <option key={r.id} value={r.id}>
                {r.numero ? `${r.numero} · ` : ''}{r.nombre}
              </option>
            ))}
          </select>
        )}
      </div>

      {ruta && <AvisoDesvio desvio={ruta.desvio_temporal} />}

      {ruta && (
        <>
          <div className="dt-grid">
            <div className="dt-col">
              <section className="dt-ficha" aria-label="Datos de la ruta">
                <div className="dt-ficha__fila">
                  {ruta.tarifa != null && (
                    <div className="dt-ficha__dato">
                      <span className="dt-ficha__label">tarifa</span>
                      <strong className="dt-ficha__valor">
                        ${Number(ruta.tarifa).toFixed(2)} <small>MXN</small>
                      </strong>
                    </div>
                  )}
                  {(ruta.tiempo_estimado || ruta.frecuencia_minutos) && (
                    <div className="dt-ficha__dato dt-ficha__dato--der">
                      <span className="dt-ficha__label">
                        {ruta.tiempo_estimado ? 'tiempo estimado' : 'frecuencia'}
                      </span>
                      <strong className="dt-ficha__valor">
                        {ruta.tiempo_estimado ?? `c/${ruta.frecuencia_minutos} min`}
                      </strong>
                    </div>
                  )}
                </div>

                <div className="dt-ficha__fila dt-ficha__fila--pie">
                  {ruta.horario_inicio && (
                    <span className="dt-ficha__chip">
                      <IcoReloj />
                      {hhmm(ruta.horario_inicio)} – {hhmm(ruta.horario_fin) ?? '?'} h
                    </span>
                  )}
                  {ruta.telefono && (
                    <span className="dt-ficha__chip">
                      <IcoTelefono />
                      {ruta.telefono}
                    </span>
                  )}
                </div>
              </section>

              <section aria-label="Unidad de la ruta">
                <div className="dt-seccion__cab">
                  <h2 className="dt-seccion__titulo">Unidad de la Ruta</h2>
                  {unidadCodigo && <span className="dt-tag-amarillo">{unidadCodigo}</span>}
                </div>

                <div className="dt-unidad">
                  <span className="dt-unidad__etiqueta">{etiquetaUnidad}</span>
                  <BusViewer
                    routeColor={color}
                    targetMeshName="blinn5.001"
                    texto_frente_1={ruta.texto_frente_1 ?? ''}
                    texto_frente_2={ruta.texto_frente_2 ?? ''}
                    texto_lado_izq={ruta.texto_lado_izq ?? ''}
                    texto_lado_der={ruta.texto_lado_der ?? ''}
                  />
                </div>
                {textosCamion.length > 0 && (
                  <dl className="dt-rotulos" aria-label="Textos configurados del camión">
                    {textosCamion.map(({ etiqueta, texto }) => (
                      <div className="dt-rotulos__item" key={etiqueta}>
                        <dt>{etiqueta}</dt>
                        <dd>{texto}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            </div>

          </div>

          {cargandoP && !tieneMapa ? (
            <div className="dt-skeleton" style={{ height: 320, marginTop: 28 }} />
          ) : tieneMapa ? (
            <section className="dt-mapa" aria-label="Trayecto de la ruta">
              <div className="dt-seccion__cab">
                <h2 className="dt-seccion__titulo">Trayecto de la ruta</h2>
                <span className="dt-tag-amarillo">
                  {vistaMapa.tieneDesvio
                    ? 'Desvío vigente'
                    : `${paradasConCoords.length} paradas con coordenadas`}
                </span>
              </div>
              <div className="dt-mapa__marco">
                <MapaRuta
                  paradas={paradasConCoords}
                  geometria={geometriaMapa}
                  geometriaBase={vistaMapa.tieneDesvio ? vistaMapa.geometriaBase ?? undefined : undefined}
                  colorLinea={colorMapa}
                  altura={320}
                  trazarPorCalles={vistaMapa.tieneDesvio}
                  trazarBasePorCalles={vistaMapa.tieneDesvio && paradasConCoords.length >= 2}
                  mostrarLeyenda={vistaMapa.tieneDesvio}
                  etiquetaMapa={vistaMapa.tieneDesvio
                    ? 'Mapa del desvío vigente de la ruta'
                    : 'Mapa del trayecto de la ruta'}
                />
              </div>
            </section>
          ) : null}

          <div className="dt-grid">
            <section className="dt-col" aria-label="Secuencia de paradas">
              <h2 className="dt-seccion__titulo dt-seccion__titulo--azul">Secuencia de Paradas</h2>

              {cargandoP ? (
                <div className="dt-skeleton" style={{ height: 320 }} />
              ) : paradas.length === 0 ? (
                <p className="dt-vacio">Esta ruta aún no tiene paradas registradas.</p>
              ) : (
                <ol className="dt-stops">
                  {paradas.map((p, i) => {
                    const esOrigen  = i === 0;
                    const esDestino = i === paradas.length - 1 && paradas.length > 1;
                    const esActiva  = p.id === paradaActivaId;
                    const clase = [
                      'dt-stop',
                      esOrigen && 'is-origen',
                      esDestino && 'is-destino',
                      esActiva && 'is-activa',
                    ].filter(Boolean).join(' ');

                    return (
                      <li key={p.id} className={clase}>
                        <div className="dt-stop__marca">
                          <span className="dt-dot">{esActiva && <IcoBus />}</span>
                        </div>

                        <div className="dt-stop__info">
                          <strong className="dt-stop__nombre">{p.nombre}</strong>
                          {esActiva && p.proxima_unidad_min != null && (
                            <small className="dt-stop__sub">Próxima unidad: ~{p.proxima_unidad_min} min</small>
                          )}
                        </div>

                        {esOrigen  && <span className="dt-pill dt-pill--origen">ORIGEN</span>}
                        {esActiva  && <span className="dt-pill dt-pill--camino">EN CAMINO</span>}
                        {esDestino && <span className="dt-pill dt-pill--destino">DESTINO</span>}
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
