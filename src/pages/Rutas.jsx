import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import logoLetras from '../assets/images/logo-letras.svg';
import AvisoDesvio from '../components/AvisoDesvio.jsx';
import MapaRuta from '../components/MapaRuta.jsx';
import SkeletonLoader from '../components/SkeletonLoader.jsx';
import { apiRouteStops } from '../services/apiRouteStops.js';
import { apiRutas } from '../services/apiRutas.js';
import { obtenerGeometriaVigente } from '../utils/desvios.js';
import '../styles/rutas.css';

function RoutesListSkeleton() {
  return Array.from({ length: 4 }, (_, index) => (
    <div className="rutas-skeleton-card" key={index}>
      <SkeletonLoader width={42} height={42} borderRadius={9} />
      <span className="rutas-skeleton-card__copy">
        <SkeletonLoader width="70%" height={12} />
        <SkeletonLoader width="42%" height={9} />
      </span>
      <SkeletonLoader width={8} height={16} borderRadius={4} />
    </div>
  ));
}

function RouteDetailSkeleton() {
  return (
    <article className="rutas-detail rutas-skeleton-detail" aria-label="Cargando ficha de ruta">
      <header className="rutas-detail__heading">
        <div className="rutas-skeleton-detail__title">
          <SkeletonLoader width={92} height={9} />
          <SkeletonLoader width="55%" height={22} />
          <SkeletonLoader width="34%" height={11} />
        </div>
      </header>
      <div className="rutas-facts">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="rutas-skeleton-fact" key={index}>
            <SkeletonLoader width="55%" height={9} />
            <SkeletonLoader width="72%" height={13} />
          </div>
        ))}
      </div>
      <section className="rutas-detail__section">
        <SkeletonLoader width={125} height={14} />
        <div className="rutas-skeleton-rows">
          {Array.from({ length: 4 }, (_, index) => (
            <SkeletonLoader width={index % 2 ? '80%' : '95%'} height={12} key={index} />
          ))}
        </div>
      </section>
    </article>
  );
}

function coincideHorario(ruta, filtro) {
  if (filtro === 'todos') return true;
  if (!ruta.horario_inicio) return false;

  const horaInicio = Number(ruta.horario_inicio.slice(0, 2));
  if (filtro === 'manana') return horaInicio < 9;
  if (filtro === 'dia') return horaInicio >= 9 && horaInicio < 17;
  return horaInicio >= 17;
}

function Rutas() {
  const [rutas, setRutas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [error, setError] = useState('');
  const [errorDetalle, setErrorDetalle] = useState('');
  const [rutaSeleccionada, setRutaSeleccionada] = useState('');
  const [ruta, setRuta] = useState(null);
  const [paradasRuta, setParadasRuta] = useState([]);
  const [cargandoParadas, setCargandoParadas] = useState(false);
  const [errorParadas, setErrorParadas] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [tarifa, setTarifa] = useState('todas');
  const [horario, setHorario] = useState('todos');
  const [orden, setOrden] = useState('relevancia');

  useEffect(() => {
    const controller = new AbortController();
    apiRutas.listar({ activo: true, signal: controller.signal })
      .then((resultado) => {
        setRutas(resultado);
        const primeraRuta = resultado[0] ?? null;
        setCargandoDetalle(Boolean(primeraRuta));
        setRutaSeleccionada(primeraRuta?.id ?? '');
        setRuta(primeraRuta);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargando(false);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!rutaSeleccionada) {
      setRuta(null);
      setErrorDetalle('');
      setCargandoDetalle(false);
      return undefined;
    }

    const controller = new AbortController();
    setErrorDetalle('');
    setCargandoDetalle(true);
    apiRutas.buscarPorId(rutaSeleccionada, { signal: controller.signal })
      .then((resultado) => {
        if (resultado.activo === false) {
          setRutas((actuales) => actuales.filter((item) => item.id !== resultado.id));
          setRuta(null);
          setRutaSeleccionada((actual) => (actual === resultado.id ? '' : actual));
          return;
        }
        setRuta(resultado);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setErrorDetalle(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargandoDetalle(false);
      });

    return () => controller.abort();
  }, [rutaSeleccionada]);

  useEffect(() => {
    if (!rutaSeleccionada) {
      setParadasRuta([]);
      setErrorParadas('');
      setCargandoParadas(false);
      return undefined;
    }

    const controller = new AbortController();
    setParadasRuta([]);
    setErrorParadas('');
    setCargandoParadas(true);
    apiRouteStops.paradasDeRuta(rutaSeleccionada, { signal: controller.signal })
      .then((resultado) => {
        if (!Array.isArray(resultado)) {
          throw new Error('La respuesta del backend para las paradas no tiene el formato esperado.');
        }
        setParadasRuta([...resultado].sort((a, b) => a.orden - b.orden));
      })
      .catch((err) => {
        if (!controller.signal.aborted) setErrorParadas(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargandoParadas(false);
      });

    return () => controller.abort();
  }, [rutaSeleccionada]);

  const rutasVisibles = useMemo(() => {
    const termino = busqueda.trim().toLocaleLowerCase('es');
    const resultados = rutas.filter((item) => {
      const coincideTexto = !termino
        || `${item.numero ?? ''} ${item.nombre}`.toLocaleLowerCase('es').includes(termino);
      return coincideTexto
        && (tarifa === 'todas' || String(item.tarifa) === tarifa)
        && coincideHorario(item, horario);
    });

    if (orden === 'nombre') {
      return resultados.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    }
    if (orden === 'tarifa') {
      return resultados.sort((a, b) => (
        (a.tarifa ?? Number.POSITIVE_INFINITY) - (b.tarifa ?? Number.POSITIVE_INFINITY)
        || a.nombre.localeCompare(b.nombre, 'es')
      ));
    }
    if (termino) {
      return resultados.sort((a, b) => {
        const aExacto = `${a.numero ?? ''} ${a.nombre}`.toLocaleLowerCase('es').startsWith(termino);
        const bExacto = `${b.numero ?? ''} ${b.nombre}`.toLocaleLowerCase('es').startsWith(termino);
        return Number(bExacto) - Number(aExacto);
      });
    }
    return resultados;
  }, [busqueda, horario, orden, rutas, tarifa]);

  const tarifas = [...new Set(
    rutas.filter((item) => item.tarifa !== null && item.tarifa !== undefined && item.tarifa !== '')
      .map((item) => String(item.tarifa))
  )];
  const paradasConCoords = paradasRuta.filter((parada) => (
    parada.latitud != null && parada.longitud != null
  ));
  const vistaMapa = obtenerGeometriaVigente(ruta, paradasConCoords);
  const tieneMapa = Boolean(vistaMapa.geometria) || paradasConCoords.length > 0;
  const geometriaMapa = vistaMapa.tieneDesvio || paradasConCoords.length < 2
    ? vistaMapa.geometria ?? undefined
    : undefined;
  const colorMapa = vistaMapa.tieneDesvio ? '#C4103F' : ruta?.color_hex ?? '#1F4E8C';
  const detallesRuta = ruta ? [
    ['Descripción', ruta.descripcion],
    ['Color', ruta.color_hex],
    ['Estado del dato', ruta.estado_dato],
    ['Fuente', ruta.fuente_dato],
    ['Verificado en', ruta.verificado_en],
  ].filter(([, value]) => value !== null && value !== undefined && value !== '') : [];
  const datosTarifaHorario = ruta ? [
    ['Tarifa', Number.isFinite(ruta.tarifa) ? `$${ruta.tarifa.toFixed(2)}` : ruta.tarifa],
    ['Frecuencia', ruta.frecuencia_minutos],
    ['Horario de inicio', ruta.horario_inicio],
    ['Horario de fin', ruta.horario_fin],
  ].filter(([, value]) => value !== null && value !== undefined && value !== '') : [];
  const detallePendiente = cargando || cargandoDetalle
    || Boolean(rutaSeleccionada && ruta?.id !== rutaSeleccionada);

  return (
    <div className="rutas-public">
      <header className="rutas-public__header">
        <Link className="rutas-public__brand" to="/rutas" aria-label="LagunaBus, consulta de rutas">
          <img src={logoLetras} alt="LagunaBus" />
        </Link>
        <nav className="rutas-public__nav" aria-label="Navegación principal">
          <a className="is-current" href="#directorio">Rutas</a>
          <Link className="rutas-public__login" to="/login">Iniciar sesión</Link>
        </nav>
      </header>

      <main className="rutas-public__main">
        <section className="rutas-hero">
          <div>
            <h1>Encuentra tu ruta</h1>
            <p>Busca rutas y consulta los datos disponibles en el servicio.</p>
          </div>
          <span className="rutas-hero__badge"><i /> Catálogo de rutas</span>
        </section>

        <section className="rutas-filter-panel rutas-filter-panel--api" aria-label="Filtros de rutas">
          <label className="rutas-search">
            <span className="sr-only">Buscar por nombre o número de ruta</span>
            <input
              type="search"
              placeholder="Buscar por nombre o número..."
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
            />
          </label>
          <label className="rutas-filter">
            <span>Tarifa</span>
            <select value={tarifa} onChange={(event) => setTarifa(event.target.value)}>
              <option value="todas">Todas</option>
              {tarifas.map((item) => (
                <option key={item} value={item}>${Number(item).toFixed(2)}</option>
              ))}
            </select>
          </label>
          <label className="rutas-filter">
            <span>Horario de inicio</span>
            <select value={horario} onChange={(event) => setHorario(event.target.value)}>
              <option value="todos">Todos</option>
              <option value="manana">Mañana</option>
              <option value="dia">Día</option>
              <option value="noche">Noche</option>
            </select>
          </label>
          <label className="rutas-filter">
            <span>Ordenar</span>
            <select value={orden} onChange={(event) => setOrden(event.target.value)}>
              <option value="relevancia">Relevancia</option>
              <option value="nombre">Nombre</option>
              <option value="tarifa">Tarifa</option>
            </select>
          </label>
        </section>

        <div className="rutas-status-filters" aria-live="polite">
          <span>{rutasVisibles.length} rutas</span>
        </div>

        {error && <p className="rutas-api-message" role="alert">{error}</p>}

        <section className="rutas-public__layout" id="directorio">
          <aside className="rutas-public__list" aria-label="Rutas disponibles">
            <div className="rutas-section-heading">
              <div><h2>Rutas disponibles</h2><p>Selecciona una ruta para ver su ficha.</p></div>
            </div>
            {cargando && <RoutesListSkeleton />}
            {!cargando && !error && rutasVisibles.length ? rutasVisibles.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`rutas-card ${ruta?.id === item.id ? 'is-active' : ''}`}
                onClick={() => {
                  setRutaSeleccionada(item.id);
                }}
                aria-pressed={ruta?.id === item.id}
              >
                <span className="rutas-card__code">{item.numero ?? '—'}</span>
                <span className="rutas-card__copy">
                  <strong>{item.nombre}</strong>
                  {item.estado_dato && <span>{item.estado_dato}</span>}
                  {item.desvio_temporal && <span className="rutas-card__detour">Desvío vigente</span>}
                </span>
                <span className="rutas-card__arrow" aria-hidden="true">›</span>
              </button>
            )) : null}
            {!cargando && !error && !rutasVisibles.length && (
              <p className="rutas-empty">No hay rutas que coincidan con los filtros seleccionados.</p>
            )}
          </aside>

          {errorDetalle && <p className="rutas-api-message" role="alert">{errorDetalle}</p>}
          {detallePendiente && !errorDetalle && <RouteDetailSkeleton />}
          {!detallePendiente && ruta && (
            <article className="rutas-detail">
              <header className="rutas-detail__heading">
                <div>
                  <span className="rutas-eyebrow">Ficha de ruta</span>
                  <h2>{ruta.nombre}</h2>
                  {ruta.numero != null && ruta.numero !== '' && <p>Número: {ruta.numero}</p>}
                </div>
              </header>

              <AvisoDesvio desvio={ruta.desvio_temporal} />

              {datosTarifaHorario.length > 0 && (
                <div className="rutas-facts">
                  {datosTarifaHorario.map(([label, value]) => (
                    <div key={label}><span>{label}</span><strong>{value}</strong></div>
                  ))}
                </div>
              )}

              {detallesRuta.length > 0 && (
                <section className="rutas-detail__section">
                  <div className="rutas-section-heading"><div><h3>Datos disponibles</h3></div></div>
                  <dl className="rutas-api-details">
                    {detallesRuta.map(([label, value]) => (
                      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                    ))}
                  </dl>
                </section>
              )}

              <section className="rutas-detail__section rutas-public-map" aria-label="Trayecto de la ruta">
                <div className="rutas-section-heading">
                  <div>
                    <h3>Trayecto de la ruta</h3>
                    <p>
                      {vistaMapa.tieneDesvio
                        ? 'La línea roja conecta las paradas siguiendo el desvío; la línea punteada muestra la ruta base.'
                        : 'Consulta en el mapa las paradas registradas para esta ruta.'}
                    </p>
                  </div>
                  {!cargandoParadas && !errorParadas && (
                    <span className="rutas-state">
                      {vistaMapa.tieneDesvio
                        ? 'Desvío vigente'
                        : `${paradasConCoords.length} paradas con coordenadas`}
                    </span>
                  )}
                </div>
                {cargandoParadas && !tieneMapa ? (
                  <div className="rutas-public-map__skeleton" role="status" aria-label="Cargando mapa de paradas">
                    <SkeletonLoader width="100%" height={340} borderRadius={12} />
                  </div>
                ) : errorParadas && !tieneMapa ? (
                  <p className="rutas-api-message rutas-api-message--error" role="alert">{errorParadas}</p>
                ) : tieneMapa ? (
                  <>
                    {errorParadas && (
                      <p className="rutas-api-message rutas-api-message--error" role="alert">{errorParadas}</p>
                    )}
                    <div className="rutas-public-map__frame">
                      <MapaRuta
                        paradas={paradasConCoords}
                        geometria={geometriaMapa}
                        geometriaBase={vistaMapa.tieneDesvio ? vistaMapa.geometriaBase ?? undefined : undefined}
                        colorLinea={colorMapa}
                        altura={340}
                        trazarPorCalles={vistaMapa.tieneDesvio}
                        trazarBasePorCalles={vistaMapa.tieneDesvio && paradasConCoords.length >= 2}
                        mostrarLeyenda={vistaMapa.tieneDesvio}
                        etiquetaMapa={vistaMapa.tieneDesvio
                          ? 'Mapa del desvío vigente de la ruta'
                          : 'Mapa del trayecto de la ruta'}
                      />
                    </div>
                  </>
                ) : (
                  <p className="rutas-empty">
                    {paradasRuta.length > 0
                      ? 'Las paradas de esta ruta aún no tienen coordenadas para mostrarse en el mapa.'
                      : 'Esta ruta todavía no tiene paradas registradas.'}
                  </p>
                )}
              </section>
            </article>
          )}
        </section>
      </main>

    </div>
  );
}

export default Rutas;
