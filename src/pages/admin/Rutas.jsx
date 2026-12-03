import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SkeletonLoader from '../../components/SkeletonLoader.jsx';
import AvisoDesvio from '../../components/AvisoDesvio.jsx';
import MapaRuta, { geometriaAPuntos, puntosALinea } from '../../components/MapaRuta.jsx';
import { apiRutas } from '../../services/apiRutas.js';
import { apiRouteStops } from '../../services/apiRouteStops.js';
import { crearPayloadDesvio, obtenerGeometriaVigente } from '../../utils/desvios.js';
import '../../styles/rutas.css';

function ListSkeleton() {
  return Array.from({ length: 4 }, (_, i) => (
    <div className="rutas-skeleton-card" key={i}>
      <SkeletonLoader width={34} height={34} borderRadius={7} />
      <span className="rutas-skeleton-card__copy">
        <SkeletonLoader width="76%" height={10} />
        <SkeletonLoader width="48%" height={9} />
      </span>
    </div>
  ));
}

function DetailSkeleton() {
  return (
    <div className="rutas-admin__card">
      <div className="rutas-admin__card-heading">
        <div style={{ display:'flex', flexDirection:'column', gap:8, flex:1 }}>
          <SkeletonLoader width={80} height={9} />
          <SkeletonLoader width="45%" height={15} />
        </div>
        <div className="rutas-skeleton-actions">
          <SkeletonLoader width={60} height={34} borderRadius={8} />
          <SkeletonLoader width={80} height={34} borderRadius={8} />
        </div>
      </div>
      <div className="rutas-skeleton-admin-rows">
        {Array.from({ length: 6 }, (_, i) => (
          <SkeletonLoader key={i} width={i % 2 ? '70%' : '90%'} height={48} borderRadius={9} />
        ))}
      </div>
    </div>
  );
}

const S = { viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':true };
const IcoMas    = () => <svg width="13" height="13" strokeWidth="2.5" {...S}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IcoParada = () => <svg width="16" height="16" strokeWidth="2" {...S}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;

const COLORES_RUTA = [
  { valor: '#1F4E8C', nombre: 'Azul' },
  { valor: '#C4103F', nombre: 'Rojo' },
  { valor: '#2E7D32', nombre: 'Verde' },
  { valor: '#F9A825', nombre: 'Ámbar' },
  { valor: '#6A1B9A', nombre: 'Morado' },
  { valor: '#00838F', nombre: 'Turquesa' },
  { valor: '#EF6C00', nombre: 'Naranja' },
  { valor: '#455A64', nombre: 'Gris' },
];

const MOTIVOS_DESVIO = [
  'Obras en la vía',
  'Accidente vehicular',
  'Cierre de calle',
  'Evento especial',
  'Condiciones climáticas',
  'Reparación de pavimento',
  'Manifestación',
  'Inundación o deslave',
];

function valInicio(r) {
  return {
    nombre:             r?.nombre             ?? '',
    numero:             r?.numero             ?? '',
    activo:             r?.activo             ?? true,
    tarifa:             r?.tarifa             != null ? String(r.tarifa) : '',
    frecuencia_minutos: r?.frecuencia_minutos != null ? String(r.frecuencia_minutos) : '',
    horario_inicio:     r?.horario_inicio     ?? '',
    horario_fin:        r?.horario_fin        ?? '',
    descripcion:        r?.descripcion        ?? '',
    color_hex:          r?.color_hex          ?? '',
    estado_dato:        r?.estado_dato        ?? 'demo',
    fuente_dato:        r?.fuente_dato        ?? '',
    verificado_en:      r?.verificado_en      ?? '',
    geometria_original: r?.geometria_original ?? null,
    geometria_actual:   r?.geometria_actual   ?? null,
  };
}

function valoresDesvioInicio() {
  return {
    motivo: '',
    geometria_nueva: null,
    fecha_inicio: '',
    fecha_fin: '',
  };
}

function numOpc(v, campo) {
  if (v === '' || v == null) return null;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`${campo} debe ser un número válido.`);
  return n;
}
function geoOpc(v, campo) {
  if (v == null || v === '') return null;
  let geometria = v;
  if (typeof geometria === 'string') {
    try { geometria = JSON.parse(geometria); }
    catch { throw new Error(`${campo} debe ser un trayecto seleccionado en el mapa.`); }
  }
  const coordenadasValidas = (punto) => (
    Array.isArray(punto)
    && punto.length === 2
    && Number.isFinite(punto[0])
    && Number.isFinite(punto[1])
    && punto[0] >= -180
    && punto[0] <= 180
    && punto[1] >= -90
    && punto[1] <= 90
  );
  if (geometria?.type !== 'LineString'
    || !Array.isArray(geometria.coordinates)
    || geometria.coordinates.length < 2
    || !geometria.coordinates.every(coordenadasValidas)) {
    throw new Error(`${campo} debe tener al menos dos puntos seleccionados en el mapa.`);
  }
  return geometria;
}
function hacerPayload(v) {
  const color = v.color_hex?.trim() ?? '';
  if (color && !/^#[\da-fA-F]{6}$/.test(color)) {
    throw new Error('El color de la ruta debe tener el formato #RRGGBB.');
  }
  return {
    nombre:             v.nombre.trim(),
    numero:             v.numero.trim() || null,
    activo:             v.activo,
    tarifa:             numOpc(v.tarifa, 'tarifa'),
    frecuencia_minutos: numOpc(v.frecuencia_minutos, 'frecuencia_minutos'),
    horario_inicio:     v.horario_inicio || null,
    horario_fin:        v.horario_fin    || null,
    descripcion:        v.descripcion   || null,
    color_hex:          color           || null,
    estado_dato:        v.estado_dato,
    fuente_dato:        v.fuente_dato   || null,
    verificado_en:      v.verificado_en || null,
    geometria_original: geoOpc(v.geometria_original, 'geometria_original'),
    geometria_actual:   geoOpc(v.geometria_actual,   'geometria_actual'),
  };
}

export default function Rutas() {
  const navigate = useNavigate();

  const [rutas,        setRutas]        = useState([]);
  const [rutaId,       setRutaId]       = useState('');
  const [ruta,         setRuta]         = useState(null);
  const [busqueda,     setBusqueda]     = useState('');
  const [filtro,       setFiltro]       = useState('todas');
  const [cargando,     setCargando]     = useState(true);
  const [cargandoDet,  setCargandoDet]  = useState(false);
  const [guardando,    setGuardando]    = useState(false);
  const [error,        setError]        = useState('');
  const [errorDet,     setErrorDet]     = useState('');
  const [errorForm,    setErrorForm]    = useState('');
  const [modoForm,     setModoForm]     = useState(false);
  const [creando,      setCreando]      = useState(false);
  const [valores,      setValores]      = useState(() => valInicio(null));
  const [geometriaEdicion, setGeometriaEdicion] = useState(null);
  const [paradasRuta,  setParadasRuta]  = useState([]);
  const [mostrarFormDesvio, setMostrarFormDesvio] = useState(false);
  const [valoresDesvio, setValoresDesvio] = useState(valoresDesvioInicio);
  const [inicioDesvioId, setInicioDesvioId] = useState('');
  const [finDesvioId, setFinDesvioId] = useState('');
  const [guardandoDesvio, setGuardandoDesvio] = useState(false);
  const [errorDesvio, setErrorDesvio] = useState('');
  const [exitoDesvio, setExitoDesvio] = useState('');

  useEffect(() => {
    if (!rutaId) { setParadasRuta([]); return; }
    apiRouteStops.paradasDeRuta(rutaId)
      .then(data => setParadasRuta(data.sort((a, b) => a.orden - b.orden)))
      .catch(() => setParadasRuta([]));
  }, [rutaId]);

  useEffect(() => {
    const c = new AbortController();
    apiRutas.listar({ signal: c.signal })
      .then(r => { setRutas(r); if (r[0]) { setRutaId(r[0].id); setRuta(r[0]); } })
      .catch(e => { if (!c.signal.aborted) setError(e.message); })
      .finally(() => { if (!c.signal.aborted) setCargando(false); });
    return () => c.abort();
  }, []);

  useEffect(() => {
    if (!rutaId || modoForm) return;
    const c = new AbortController();
    setErrorDet(''); setCargandoDet(true);
    apiRutas.buscarPorId(rutaId, { signal: c.signal })
      .then(r => { setRuta(r); setValores(valInicio(r)); })
      .catch(e => { if (!c.signal.aborted) setErrorDet(e.message); })
      .finally(() => { if (!c.signal.aborted) setCargandoDet(false); });
    return () => c.abort();
  }, [rutaId, modoForm]);

  const rutasVisibles = useMemo(() => {
    const t = busqueda.trim().toLocaleLowerCase('es');
    return rutas.filter(r =>
      (filtro === 'todas' || (filtro === 'activas' ? r.activo : !r.activo))
      && (!t || `${r.numero ?? ''} ${r.nombre}`.toLocaleLowerCase('es').includes(t))
    );
  }, [busqueda, filtro, rutas]);
  const fechaUltimaRuta = useMemo(() => {
    const fechas = rutas
      .map(r => Date.parse(r.fecha_creacion))
      .filter(Number.isFinite);
    if (!fechas.length) return '';
    return new Date(Math.max(...fechas)).toLocaleDateString('es-MX');
  }, [rutas]);

  function seleccionar(item) {
    setModoForm(false); setCreando(false); setError(''); setErrorForm('');
    setMostrarFormDesvio(false); setErrorDesvio(''); setExitoDesvio('');
    setRuta(item); setRutaId(item.id);
    setGeometriaEdicion(item.geometria_actual ?? item.geometria_original ?? null);
  }
  function abrirNueva() {
    setValores(valInicio(null)); setGeometriaEdicion(null);
    setCreando(true); setModoForm(true); setError(''); setErrorForm('');
  }
  function cambiarCampo(e) {
    const { name, type, checked, value } = e.target;
    setValores(v => ({ ...v, [name]: type === 'checkbox' ? checked : value }));
  }
  async function guardar(e) {
    e && e.preventDefault(); setErrorForm('');
    let payload;
    try {
      payload = hacerPayload(valores);
      const tieneGeometriaPrevia = Boolean(ruta?.geometria_original || ruta?.geometria_actual);
      if (creando || !tieneGeometriaPrevia) {
        payload.geometria_original = geoOpc(geometriaEdicion, 'El trayecto de la ruta');
      } else {
        payload.geometria_actual = geoOpc(geometriaEdicion, 'El trayecto de la ruta');
      }
    } catch (err) { setErrorForm(err.message); return; }
    setGuardando(true);
    try {
      const g = creando
        ? await apiRutas.crear(payload)
        : await apiRutas.actualizar(rutaId, payload);
      const rutaGuardada = creando
        ? g
        : { ...g, desvio_temporal: g.desvio_temporal ?? ruta?.desvio_temporal ?? null };
      setRutas(prev => {
        const existe = prev.some(r => r.id === rutaGuardada.id);
        const sig = existe
          ? prev.map(r => r.id === rutaGuardada.id ? rutaGuardada : r)
          : [...prev, rutaGuardada];
        return sig.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      });
      setRutaId(rutaGuardada.id); setRuta(rutaGuardada); setValores(valInicio(rutaGuardada));
      setGeometriaEdicion(rutaGuardada.geometria_actual ?? rutaGuardada.geometria_original ?? null);
      setCreando(false); setModoForm(false);
    } catch (err) { setErrorForm(err.message); }
    finally { setGuardando(false); }
  }
  async function desactivar() {
    if (!ruta || !window.confirm(`¿Desactivar "${ruta.nombre}"?`)) return;
    setGuardando(true);
    try {
      const d = await apiRutas.eliminar(ruta.id);
      setRutas(prev => prev.map(r => r.id === d.id ? d : r));
      setRuta(d); setValores(valInicio(d));
    } catch (err) { setErrorForm(err.message); }
    finally { setGuardando(false); }
  }

  function cambiarCampoDesvio(event) {
    const { name, value } = event.target;
    setValoresDesvio((actual) => ({ ...actual, [name]: value }));
  }

  function seleccionarParadaDesvio(parada) {
    const clave = parada.claveDesvio;
    if (!inicioDesvioId || finDesvioId) {
      setInicioDesvioId(clave);
      setFinDesvioId('');
      setValoresDesvio((actual) => ({ ...actual, geometria_nueva: null }));
      setErrorDesvio('');
      return;
    }

    if (clave === inicioDesvioId) {
      setInicioDesvioId('');
      setValoresDesvio((actual) => ({ ...actual, geometria_nueva: null }));
      setErrorDesvio('');
      return;
    }
    const inicio = paradasDesvio.find((item) => item.claveDesvio === inicioDesvioId);
    if (!inicio
      || (Math.abs(Number(inicio.latitud) - Number(parada.latitud)) < 1e-6
        && Math.abs(Number(inicio.longitud) - Number(parada.longitud)) < 1e-6)) {
      setErrorDesvio('Elige dos paradas con ubicaciones distintas.');
      return;
    }
    if (puntosEdicionDesvio.length < 2) {
      setErrorDesvio('Dibuja al menos un tramo desde la parada de inicio antes de elegir el fin.');
      return;
    }

    setFinDesvioId(clave);
    setValoresDesvio((actual) => ({
      ...actual,
      geometria_nueva: puntosALinea([
        ...puntosEdicionDesvio,
        [Number(parada.latitud), Number(parada.longitud)],
      ]),
    }));
    setErrorDesvio('');
  }

  async function guardarDesvio(event) {
    event.preventDefault();
    setErrorDesvio('');

    let payload;
    try {
      if (!inicioDesvioId || !finDesvioId || inicioDesvioId === finDesvioId) {
        throw new Error('Selecciona dos paradas distintas para iniciar y terminar el desvío.');
      }
      if (puntosEdicionDesvio.length < 3) {
        throw new Error('Agrega al menos un punto al recorrido entre las dos paradas.');
      }
      payload = crearPayloadDesvio(valoresDesvio);
    } catch (err) {
      setErrorDesvio(err.message);
      return;
    }

    setGuardandoDesvio(true);
    try {
      const creado = await apiRutas.registrarDesvio(ruta.id, payload);
      const ahora = Date.now();
      const iniciaVigente = Date.parse(creado.fecha_inicio) <= ahora
        && Date.parse(creado.fecha_fin) > ahora;
      const desvioTemporal = iniciaVigente
        ? {
          id: creado.id,
          motivo: creado.motivo,
          geometria_nueva: creado.geometria_nueva,
          fecha_inicio: creado.fecha_inicio,
          fecha_fin: creado.fecha_fin,
        }
        : ruta.desvio_temporal ?? null;
      const rutaActualizada = { ...ruta, desvio_temporal: desvioTemporal };

      setRuta(rutaActualizada);
      setRutas((actuales) => actuales.map((item) => (
        item.id === rutaActualizada.id ? rutaActualizada : item
      )));
      setValoresDesvio(valoresDesvioInicio());
      setInicioDesvioId('');
      setFinDesvioId('');
      setMostrarFormDesvio(false);
      setExitoDesvio('Desvío registrado. El aviso se mostrará durante su vigencia.');
    } catch (err) {
      setErrorDesvio(err.message);
    } finally {
      setGuardandoDesvio(false);
    }
  }

  const detallePendiente = cargandoDet || Boolean(rutaId && ruta?.id !== rutaId);
  const conteoActivas    = rutas.filter(r => r.activo).length;
  const tieneGeometriaBase = Boolean(ruta?.geometria_actual ?? ruta?.geometria_original);
  const geometriaRuta = ruta?.geometria_actual ?? ruta?.geometria_original ?? null;
  const vistaMapa = obtenerGeometriaVigente(ruta, paradasRuta);
  const paradasConCoordsRuta = paradasRuta.filter((parada) => (
    parada.latitud != null && parada.longitud != null
      && Number.isFinite(Number(parada.latitud)) && Number.isFinite(Number(parada.longitud))
  ));
  const tieneMapa = Boolean(vistaMapa.geometria) || paradasConCoordsRuta.length > 0;
  const geometriaMapa = vistaMapa.tieneDesvio || paradasConCoordsRuta.length < 2
    ? vistaMapa.geometria ?? undefined
    : undefined;
  const colorMapa = vistaMapa.tieneDesvio ? '#C4103F' : ruta?.color_hex ?? '#1F4E8C';
  const puntosEdicionRuta = useMemo(() => geometriaAPuntos(geometriaEdicion), [geometriaEdicion]);
  const puntosEdicionDesvio = useMemo(
    () => geometriaAPuntos(valoresDesvio.geometria_nueva),
    [valoresDesvio.geometria_nueva]
  );
  const paradasDesvio = useMemo(
    () => paradasRuta
      .filter((parada) => parada.latitud != null && parada.longitud != null
        && Number.isFinite(Number(parada.latitud)) && Number.isFinite(Number(parada.longitud)))
      .map((parada, indice) => ({
        ...parada,
        claveDesvio: `${parada.id ?? indice}:${parada.sentido ?? ''}:${parada.orden ?? indice}`,
      })),
    [paradasRuta]
  );
  const geometriaParadasRuta = useMemo(
    () => puntosALinea(paradasDesvio.map((parada) => [Number(parada.latitud), Number(parada.longitud)])),
    [paradasDesvio]
  );
  const paradaInicioDesvio = paradasDesvio.find((parada) => parada.claveDesvio === inicioDesvioId) ?? null;
  const paradaFinDesvio = paradasDesvio.find((parada) => parada.claveDesvio === finDesvioId) ?? null;
  const puntosIntermediosDesvio = Math.max(0, puntosEdicionDesvio.length - (paradaFinDesvio ? 2 : paradaInicioDesvio ? 1 : 0));

  return (
    <div className="admin-content rutas-admin" style={{ display:'block', background:'transparent', minHeight:'unset' }}>

      <div className="rutas-admin__directory-heading" style={{ marginBottom: 16 }}>
        <div>
          <h2 style={{ margin:0, fontSize:'1.1rem', fontWeight:700 }}>Directorio operativo</h2>
          <p style={{ margin:'3px 0 0', fontSize:'0.8rem', color:'var(--route-navy-soft,#5B6B82)' }}>
            {rutas.length} rutas registradas · {conteoActivas} activas · Última actualización: {fechaUltimaRuta}
          </p>
        </div>
        <div className="rutas-admin__actions">
          <button className="rutas-button rutas-button--primary" type="button"
            onClick={abrirNueva} disabled={guardando}>
            <IcoMas /> Nueva ruta
          </button>
        </div>
      </div>

      {error && <p className="rutas-api-message rutas-api-message--error" role="alert">{error}</p>}

      <div className="rutas-admin__directory">

        <aside className="rutas-admin__list">
          <div className="rutas-admin__list-heading">
            <h2>Rutas</h2>
            <span className="rutas-badge">{conteoActivas} activas</span>
          </div>
          <label className="rutas-admin__search">
            <span className="sr-only">Buscar</span>
            <input type="search" placeholder="Buscar por nombre o código..."
              value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          </label>
          <div className="rutas-admin__chips">
            {[['todas','Todas'],['activas','Activas'],['inactivas','Inactivas']].map(([v,t]) => (
              <button key={v} type="button"
                className={filtro === v ? 'is-active' : ''}
                onClick={() => setFiltro(v)}>{t}</button>
            ))}
          </div>
          {cargando && <ListSkeleton />}
          {!cargando && rutasVisibles.map(item => (
            <button key={item.id} type="button"
              className={`rutas-admin__route${rutaId === item.id ? ' is-active' : ''}`}
              onClick={() => seleccionar(item)}
            >
              <span className="rutas-admin__route-code">
                {item.numero ?? '—'}
              </span>
              <span>
                <strong>{item.nombre}</strong>
                <small>
                  {item.activo ? 'Activa' : 'Inactiva'} · {item.estado_dato}
                  {item.desvio_temporal && ' · Desvío vigente'}
                </small>
              </span>
            </button>
          ))}
          {!cargando && !rutasVisibles.length && (
            <p className="rutas-empty">No hay rutas que coincidan.</p>
          )}
        </aside>

        {modoForm ? (
          <div className="rutas-admin__card">
            <div className="rutas-admin__card-heading">
              <div>
                <h2>{creando ? 'Nueva ruta' : 'Editar ruta'}</h2>
                <p>Define los datos de la ruta y dibuja su trayecto directamente en el mapa.</p>
              </div>
              <div className="rutas-admin__actions">
                <button className="rutas-button rutas-button--secondary" type="button"
                  onClick={() => { setModoForm(false); setCreando(false); setErrorForm(''); }}
                  disabled={guardando}>Cancelar</button>
                <button className="rutas-button rutas-button--primary" type="button"
                  onClick={guardar} disabled={guardando}>
                  {guardando ? 'Guardando…' : 'Guardar ruta'}
                </button>
              </div>
            </div>
            {errorForm && <p className="rutas-api-message rutas-api-message--error">{errorForm}</p>}
            <form onSubmit={guardar} className="rutas-route-form">
              <div className="rutas-form-grid rutas-form-grid--three">
                <label className="rutas-field" style={{ gridColumn:'1/3' }}>Nombre de la ruta
                  <input name="nombre" value={valores.nombre} onChange={cambiarCampo} required maxLength="200" />
                </label>
                <label className="rutas-field">Código
                  <input name="numero" value={valores.numero} onChange={cambiarCampo} maxLength="20" placeholder="R-12" />
                </label>
              </div>
              <div className="rutas-form-grid rutas-form-grid--four">
                <label className="rutas-field">Tarifa
                  <input name="tarifa" type="number" min="0" step="0.01" value={valores.tarifa} onChange={cambiarCampo} />
                </label>
                <label className="rutas-field">Frecuencia (min)
                  <input name="frecuencia_minutos" type="number" min="1" value={valores.frecuencia_minutos} onChange={cambiarCampo} />
                </label>
                <label className="rutas-field">Horario inicio
                  <input name="horario_inicio" value={valores.horario_inicio} onChange={cambiarCampo} placeholder="05:30" />
                </label>
                <label className="rutas-field">Horario cierre
                  <input name="horario_fin" value={valores.horario_fin} onChange={cambiarCampo} placeholder="22:30" />
                </label>
              </div>
              <div className="rutas-form-grid rutas-form-grid--settings">
                <div className="rutas-color-control">
                  <label className="rutas-field" htmlFor="ruta-color">Color de la ruta trazada
                    <input
                      id="ruta-color"
                      name="color_hex"
                      value={valores.color_hex}
                      onChange={cambiarCampo}
                      placeholder="#RRGGBB"
                      pattern="#[0-9A-Fa-f]{6}"
                      maxLength={7}
                    />
                  </label>
                  <div className="rutas-color-palette" role="group" aria-label="Paleta de colores para la ruta">
                    {COLORES_RUTA.map(({ valor, nombre }) => {
                      const activo = valores.color_hex?.toUpperCase() === valor;
                      return (
                        <button
                          key={valor}
                          type="button"
                          className={`rutas-color-swatch${activo ? ' is-active' : ''}`}
                          style={{
                            backgroundColor: valor,
                            color: valor === '#F9A825' ? '#0F2A55' : '#fff',
                          }}
                          onClick={() => setValores(actual => ({ ...actual, color_hex: valor }))}
                          aria-label={`Usar color ${nombre}`}
                          aria-pressed={activo}
                          title={nombre}
                        >
                          {activo && <span aria-hidden="true">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                  <p className="rutas-admin__form-help">Este color se usa para dibujar el trayecto en el mapa.</p>
                </div>
                <label className="rutas-field">Estado del dato
                  <select name="estado_dato" value={valores.estado_dato} onChange={cambiarCampo}>
                    <option value="demo">Demo</option>
                    <option value="estimado">Estimado</option>
                    <option value="verificado">Verificado</option>
                  </select>
                </label>
                <label className="rutas-field rutas-field--checkbox" style={{ justifyContent:'flex-start', gap:8 }}>
                  Activa
                  <input name="activo" type="checkbox" checked={valores.activo} onChange={cambiarCampo} />
                </label>
              </div>
              <div className="rutas-form-grid rutas-form-grid--two">
                <label className="rutas-field">Descripción operativa
                  <input name="descripcion" value={valores.descripcion} onChange={cambiarCampo}
                    placeholder="Terminal Centro → Soriana Triana" />
                </label>
                <label className="rutas-field">Fuente del dato
                  <input name="fuente_dato" value={valores.fuente_dato} onChange={cambiarCampo} />
                </label>
              </div>
              <div className="rutas-geometry-editor">
                <div className="rutas-geometry-editor__heading">
                  <div>
                    <h3>Trayecto de la ruta</h3>
                    <p>Haz clic en el mapa para agregar puntos en el orden del recorrido.</p>
                  </div>
                  <div className="rutas-geometry-editor__controls">
                    <span className="rutas-badge">{puntosEdicionRuta.length} puntos</span>
                    <button
                      className="rutas-button rutas-button--secondary"
                      type="button"
                      onClick={() => setGeometriaEdicion(puntosALinea(puntosEdicionRuta.slice(0, -1)))}
                      disabled={guardando || puntosEdicionRuta.length === 0}
                    >
                      Deshacer
                    </button>
                    <button
                      className="rutas-button rutas-button--secondary"
                      type="button"
                      onClick={() => setGeometriaEdicion(null)}
                      disabled={guardando || puntosEdicionRuta.length === 0}
                    >
                      Limpiar
                    </button>
                  </div>
                </div>
                <div className="rutas-geometry-editor__map">
                  <MapaRuta
                    geometria={geometriaEdicion}
                    geometriaBase={creando ? undefined : (valores.geometria_original ?? valores.geometria_actual ?? undefined)}
                    paradas={creando ? [] : paradasRuta}
                    colorLinea={valores.color_hex || '#1F4E8C'}
                    altura={340}
                    trazarPorCalles
                    onCambiarGeometria={setGeometriaEdicion}
                    etiquetaMapa="Mapa para dibujar el trayecto de la ruta"
                  />
                  {puntosEdicionRuta.length === 0 && (
                    <div className="rutas-geometry-editor__hint">Selecciona el primer punto del trayecto.</div>
                  )}
                  {puntosEdicionRuta.length === 1 && (
                    <div className="rutas-geometry-editor__hint">Agrega al menos un punto más para guardar el trayecto.</div>
                  )}
                </div>
                <p className="rutas-admin__form-help">
                  Puedes usar «Deshacer» para quitar el último punto o «Limpiar» para empezar de nuevo.
                </p>
              </div>
            </form>
          </div>

        ) : detallePendiente ? (
          <DetailSkeleton />

        ) : errorDet ? (
          <p className="rutas-api-message rutas-api-message--error">{errorDet}</p>

        ) : ruta ? (
          <div className="rutas-admin__detail">
            <div className="rutas-admin__card">
              <div className="rutas-admin__card-heading">
                <div>
                  <p style={{ margin:0 }}>
                    <span className={`rutas-badge${ruta.activo ? '' : ' rutas-state--borrador'}`}
                      style={ruta.activo ? { background:'#f7e83a', color:'#0f2a55' } : { background:'#e4e8ed', color:'#5b6b82' }}>
                      {ruta.activo ? 'En operación' : 'Inactiva'}
                    </span>
                    {' '}
                    <span style={{ fontSize:'0.75rem', color:'var(--route-navy-soft,#5B6B82)' }}>
                      Ruta seleccionada: {ruta.numero ?? ruta.nombre}
                    </span>
                  </p>
                  <h2 style={{ margin:'6px 0 0', fontSize:'1rem' }}>Datos de la ruta</h2>
                </div>
                  <div className="rutas-admin__actions">
                  <button className="rutas-button rutas-button--blue" type="button" disabled>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                    Ver Mapa
                  </button>
                  <button className="rutas-button rutas-button--secondary" type="button"
                    onClick={() => {
                      setValores(valInicio(ruta));
                      setGeometriaEdicion(ruta.geometria_actual ?? ruta.geometria_original ?? null);
                      setCreando(false);
                      setMostrarFormDesvio(false);
                      setModoForm(true);
                    }}
                    disabled={guardando}>Editar</button>
                  {ruta.activo && (
                    <button className="rutas-button rutas-button--secondary" type="button"
                      onClick={() => {
                        setValoresDesvio(valoresDesvioInicio());
                        setInicioDesvioId('');
                        setFinDesvioId('');
                        setErrorDesvio('');
                        setExitoDesvio('');
                        setMostrarFormDesvio(true);
                      }}
                      disabled={guardandoDesvio || !tieneGeometriaBase}>
                      Programar desvío
                    </button>
                  )}
                  <button className="rutas-button rutas-button--primary" type="button"
                    onClick={desactivar} disabled={guardando || !ruta.activo}>
                    {guardando ? 'Procesando…' : 'Desactivar'}
                  </button>
                </div>
              </div>

              {errorForm && <p className="rutas-api-message rutas-api-message--error">{errorForm}</p>}

              <AvisoDesvio desvio={ruta.desvio_temporal} />
              {exitoDesvio && <p className="rutas-api-message rutas-api-message--success" role="status">{exitoDesvio}</p>}
              {!tieneGeometriaBase && ruta.activo && (
                <p className="rutas-api-message">
                  Agrega la geometría base en «Editar» antes de programar un desvío.
                </p>
              )}

              <div className="rutas-route-form" style={{ marginTop: 0 }}>
                <div className="rutas-form-grid rutas-form-grid--three">
                  <label className="rutas-field" style={{ gridColumn:'1/3' }}>Nombre de la ruta
                    <div className="rutas-field-valor">{valores.nombre || '—'}</div>
                  </label>
                  <label className="rutas-field">Código
                    <div className="rutas-field-valor">{valores.numero || '—'}</div>
                  </label>
                </div>
                <div className="rutas-form-grid rutas-form-grid--four">
                  <label className="rutas-field">Tarifa general
                    <div className="rutas-field-valor">{valores.tarifa ? `$${Number(valores.tarifa).toFixed(2)} MXN` : '—'}</div>
                  </label>
                  <label className="rutas-field">Frecuencia
                    <div className="rutas-field-valor">{valores.frecuencia_minutos ? `${valores.frecuencia_minutos} min` : '—'}</div>
                  </label>
                  <label className="rutas-field">Horario de inicio
                    <div className="rutas-field-valor">{valores.horario_inicio || '—'}</div>
                  </label>
                  <label className="rutas-field">Horario de cierre
                    <div className="rutas-field-valor">{valores.horario_fin || '—'}</div>
                  </label>
                </div>
                <div className="rutas-form-grid" style={{ gridTemplateColumns:'1fr 1fr' }}>
                  <label className="rutas-field">Estado del dato
                    <div className="rutas-field-valor">{valores.estado_dato || '—'}</div>
                  </label>
                  <label className="rutas-field">Estado
                    <div className="rutas-field-valor">{valores.activo ? 'Activa' : 'Inactiva'}</div>
                  </label>
                </div>
                <div className="rutas-form-grid rutas-form-grid--two">
                  <label className="rutas-field">Descripción operativa
                    <div className="rutas-field-valor">{valores.descripcion || '—'}</div>
                  </label>
                  <label className="rutas-field">Fuente del dato
                    <div className="rutas-field-valor">{valores.fuente_dato || '—'}</div>
                  </label>
                </div>
              </div>
            </div>

            {mostrarFormDesvio && (
              <section className="rutas-admin__card" aria-labelledby="desvio-form-title">
                <div className="rutas-admin__card-heading">
                  <div>
                    <h2 id="desvio-form-title">Programar desvío temporal</h2>
                    <p>Elige dos paradas de esta ruta y dibuja el recorrido alternativo entre ellas.</p>
                  </div>
                  <button className="rutas-button rutas-button--secondary" type="button"
                    onClick={() => {
                      setMostrarFormDesvio(false);
                      setInicioDesvioId('');
                      setFinDesvioId('');
                      setValoresDesvio(valoresDesvioInicio());
                      setErrorDesvio('');
                    }}
                    disabled={guardandoDesvio}>Cancelar</button>
                </div>
                {errorDesvio && <p className="rutas-api-message rutas-api-message--error" role="alert">{errorDesvio}</p>}
                <form onSubmit={guardarDesvio} className="rutas-route-form">
                  <label className="rutas-field" htmlFor="desvio-motivo">Motivo del desvío
                    <input
                      id="desvio-motivo"
                      name="motivo"
                      value={valoresDesvio.motivo}
                      onChange={cambiarCampoDesvio}
                      required
                      maxLength={2000}
                    />
                  </label>
                  <div className="rutas-suggestions" role="group" aria-label="Motivos sugeridos para el desvío">
                    {MOTIVOS_DESVIO.map((motivo) => (
                      <button
                        key={motivo}
                        type="button"
                        className={valoresDesvio.motivo === motivo ? 'is-active' : ''}
                        onClick={() => setValoresDesvio(actual => ({ ...actual, motivo }))}
                        aria-pressed={valoresDesvio.motivo === motivo}
                      >
                        {motivo}
                      </button>
                    ))}
                  </div>
                  <p className="rutas-admin__form-help">Elige una sugerencia o escribe un motivo más específico.</p>
                  <div className="rutas-form-grid rutas-form-grid--two">
                    <label className="rutas-field">Fecha y hora de inicio
                      <input name="fecha_inicio" type="datetime-local" value={valoresDesvio.fecha_inicio}
                        onChange={cambiarCampoDesvio} required />
                    </label>
                    <label className="rutas-field">Fecha y hora de fin
                      <input name="fecha_fin" type="datetime-local" value={valoresDesvio.fecha_fin}
                        onChange={cambiarCampoDesvio} required />
                    </label>
                  </div>
                  {paradasDesvio.length < 2 && (
                    <p className="rutas-api-message rutas-api-message--error" role="alert">
                      Esta ruta necesita al menos dos paradas con coordenadas para programar un desvío.
                    </p>
                  )}
                  <div className="rutas-geometry-editor">
                    <div className="rutas-geometry-editor__heading">
                      <div>
                        <h3>Recorrido del desvío</h3>
                        <p>Elige una parada de inicio, dibuja el recorrido y toca una parada de color para terminar.</p>
                      </div>
                      <div className="rutas-geometry-editor__controls">
                        <span className="rutas-badge">{puntosIntermediosDesvio} puntos dibujados</span>
                        <button
                          className="rutas-button rutas-button--secondary"
                          type="button"
                          onClick={() => {
                            const restantes = paradaFinDesvio
                              ? puntosEdicionDesvio.slice(0, -2)
                              : puntosEdicionDesvio.slice(0, -1);
                            const puntosRestantes = paradaFinDesvio
                              ? [...restantes, puntosEdicionDesvio[puntosEdicionDesvio.length - 1]]
                              : restantes;
                            setValoresDesvio(actual => ({
                              ...actual,
                              geometria_nueva: puntosRestantes.length > 1
                                ? puntosALinea(puntosRestantes)
                                : null,
                            }));
                          }}
                          disabled={guardandoDesvio || puntosIntermediosDesvio === 0}
                        >
                          Deshacer
                        </button>
                        <button
                          className="rutas-button rutas-button--secondary"
                          type="button"
                          onClick={() => {
                            setFinDesvioId('');
                            setValoresDesvio(actual => ({
                              ...actual,
                              geometria_nueva: null,
                            }));
                          }}
                          disabled={guardandoDesvio || puntosIntermediosDesvio === 0 && !paradaFinDesvio}
                        >
                          Limpiar
                        </button>
                      </div>
                    </div>
                    <div className="rutas-geometry-editor__map">
                      <MapaRuta
                        geometria={valoresDesvio.geometria_nueva}
                        geometriaBase={geometriaParadasRuta ?? undefined}
                        trazarBasePorCalles
                        paradas={paradasDesvio}
                        paradaInicioSeleccionada={inicioDesvioId}
                        paradaFinSeleccionada={finDesvioId}
                        onSeleccionarParada={seleccionarParadaDesvio}
                        colorLinea="#C4103F"
                        altura={340}
                        trazarPorCalles
                        extremosFijos={paradaInicioDesvio
                          ? [
                            [Number(paradaInicioDesvio.latitud), Number(paradaInicioDesvio.longitud)],
                            ...(paradaFinDesvio
                              ? [[Number(paradaFinDesvio.latitud), Number(paradaFinDesvio.longitud)]]
                              : []),
                          ]
                          : null}
                        onCambiarGeometria={paradaInicioDesvio
                          ? (geometria) => {
                            setValoresDesvio(actual => ({ ...actual, geometria_nueva: geometria }));
                            setErrorDesvio('');
                          }
                          : null}
                        etiquetaMapa="Mapa para dibujar el desvío temporal"
                      />
                      {!paradaInicioDesvio && (
                        <div className="rutas-geometry-editor__hint">
                          Haz clic en una parada de color para elegir el inicio.
                        </div>
                      )}
                      {paradaInicioDesvio && !paradaFinDesvio && (
                        <div className="rutas-geometry-editor__hint">
                          Dibuja el recorrido con clics en el mapa y termina tocando una parada de color.
                        </div>
                      )}
                      {paradaInicioDesvio && paradaFinDesvio && puntosIntermediosDesvio === 0 && (
                        <div className="rutas-geometry-editor__hint">Agrega al menos un punto al recorrido.</div>
                      )}
                    </div>
                    <p id="desvio-geometry-help" className="rutas-admin__form-help">
                      Haz clic en la parada de inicio, dibuja el recorrido y haz clic en la parada donde termina. El periodo no puede traslaparse con otro desvío de esta ruta.
                    </p>
                  </div>
                  <div className="rutas-admin__actions">
                    <button className="rutas-button rutas-button--primary" type="submit"
                      disabled={guardandoDesvio || paradasDesvio.length < 2
                        || !paradaInicioDesvio || !paradaFinDesvio || puntosIntermediosDesvio < 1}>
                      {guardandoDesvio ? 'Guardando…' : 'Guardar desvío'}
                    </button>
                  </div>
                </form>
              </section>
            )}

            <div className="rutas-admin__card"
              style={{ display:'flex', alignItems:'center', justifyContent:'space-between',
                gap:16, padding:'14px 18px', background:'var(--route-blue-light)',
                borderColor:'var(--route-blue-border)' }}>
              <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                <span style={{ width:36, height:36, borderRadius:9, background:'var(--route-blue)',
                  color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <IcoParada />
                </span>
                <div>
                  <strong style={{ display:'block', fontSize:'0.85rem' }}>Paradas de esta ruta</strong>
                  <span style={{ fontSize:'0.75rem', color:'var(--route-navy-soft,#5B6B82)' }}>
                    Gestiona el trayecto completo en el módulo de Paradas.
                  </span>
                </div>
              </div>
              <button className="rutas-button rutas-button--primary" type="button"
                onClick={() => navigate(`/admin/paradas?ruta=${ruta.id}`)}>
                Ir a Paradas →
              </button>
            </div>

            {tieneMapa && (
              <div className="rutas-admin__card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding:'14px 16px 10px', borderBottom:'1px solid var(--route-card-border)' }}>
                  <strong style={{ fontSize:'0.9rem' }}>Trayecto de la ruta</strong>
                  <p style={{ margin:'3px 0 0', fontSize:'0.75rem', color:'var(--route-navy-soft,#5B6B82)' }}>
                    {vistaMapa.tieneDesvio
                      ? 'Tramo alternativo en rojo entre paradas; trayecto normal punteado'
                      : paradasRuta.length > 0
                        ? `${paradasRuta.filter(p => p.latitud != null).length} paradas con coordenadas`
                        : 'Trayecto guardado en el mapa'}
                  </p>
                </div>
                <MapaRuta
                  paradas={paradasConCoordsRuta}
                  geometria={geometriaMapa}
                  geometriaBase={vistaMapa.tieneDesvio ? (vistaMapa.geometriaBase ?? undefined) : undefined}
                  colorLinea={colorMapa}
                  altura={340}
                  trazarPorCalles={vistaMapa.tieneDesvio}
                  trazarBasePorCalles={vistaMapa.tieneDesvio && paradasConCoordsRuta.length >= 2}
                  mostrarLeyenda={vistaMapa.tieneDesvio}
                  etiquetaMapa={vistaMapa.tieneDesvio
                    ? 'Mapa del desvío vigente de la ruta'
                    : 'Mapa del trayecto de la ruta'}
                />
              </div>
            )}
          </div>

        ) : !cargando ? (
          <div className="rutas-admin__card" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:200 }}>
            <p className="rutas-empty">Selecciona una ruta o crea una nueva.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
