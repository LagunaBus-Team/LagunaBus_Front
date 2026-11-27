import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SkeletonLoader from '../../components/SkeletonLoader.jsx';
import AvisoDesvio from '../../components/AvisoDesvio.jsx';
import MapaRuta from '../../components/MapaRuta.jsx';
import { apiRutas } from '../../services/apiRutas.js';
import { apiRouteStops } from '../../services/apiRouteStops.js';
import { crearPayloadDesvio } from '../../utils/desvios.js';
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

const CAMPOS = [
  'numero','nombre','descripcion','tarifa',
  'horario_inicio','horario_fin','frecuencia_minutos',
  'color_hex','activo','estado_dato','fuente_dato',
  'verificado_en','geometria_original','geometria_actual',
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
    geometria_original: r?.geometria_original ? JSON.stringify(r.geometria_original, null, 2) : '',
    geometria_actual:   r?.geometria_actual   ? JSON.stringify(r.geometria_actual,   null, 2) : '',
  };
}

function valoresDesvioInicio() {
  return {
    motivo: '',
    geometria_nueva: '',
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
  if (!v?.trim()) return null;
  try { return JSON.parse(v); }
  catch { throw new Error(`${campo} debe contener JSON válido.`); }
}
function hacerPayload(v) {
  return {
    nombre:             v.nombre.trim(),
    numero:             v.numero.trim() || null,
    activo:             v.activo,
    tarifa:             numOpc(v.tarifa, 'tarifa'),
    frecuencia_minutos: numOpc(v.frecuencia_minutos, 'frecuencia_minutos'),
    horario_inicio:     v.horario_inicio || null,
    horario_fin:        v.horario_fin    || null,
    descripcion:        v.descripcion   || null,
    color_hex:          v.color_hex     || null,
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
  const [paradasRuta,  setParadasRuta]  = useState([]);
  const [mostrarFormDesvio, setMostrarFormDesvio] = useState(false);
  const [valoresDesvio, setValoresDesvio] = useState(valoresDesvioInicio);
  const [guardandoDesvio, setGuardandoDesvio] = useState(false);
  const [errorDesvio, setErrorDesvio] = useState('');
  const [exitoDesvio, setExitoDesvio] = useState('');

  useEffect(() => {
    if (!rutaId || modoForm) { setParadasRuta([]); return; }
    apiRouteStops.paradasDeRuta(rutaId)
      .then(data => setParadasRuta(data.sort((a, b) => a.orden - b.orden)))
      .catch(() => setParadasRuta([]));
  }, [rutaId, modoForm]);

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
  }
  function abrirNueva() {
    setValores(valInicio(null)); setCreando(true); setModoForm(true); setError(''); setErrorForm('');
  }
  function cambiarCampo(e) {
    const { name, type, checked, value } = e.target;
    setValores(v => ({ ...v, [name]: type === 'checkbox' ? checked : value }));
  }
  async function guardar(e) {
    e && e.preventDefault(); setErrorForm('');
    let payload;
    try { payload = hacerPayload(valores); }
    catch (err) { setErrorForm(err.message); return; }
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

  async function guardarDesvio(event) {
    event.preventDefault();
    setErrorDesvio('');

    let payload;
    try {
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
                <p>Los campos coinciden con el contrato del backend.</p>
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
              <div className="rutas-form-grid rutas-form-grid--three">
                <label className="rutas-field">Color hex
                  <input name="color_hex" value={valores.color_hex} onChange={cambiarCampo} placeholder="#RRGGBB" />
                </label>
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
              <div className="rutas-form-grid rutas-form-grid--two">
                <label className="rutas-field">Geometría original (GeoJSON LineString)
                  <textarea name="geometria_original" value={valores.geometria_original}
                    onChange={cambiarCampo} rows={5}
                    placeholder='{"type":"LineString","coordinates":[[-103.45,25.55],[-103.44,25.56]]}' />
                </label>
                <label className="rutas-field">Geometría actual (opcional)
                  <textarea name="geometria_actual" value={valores.geometria_actual}
                    onChange={cambiarCampo} rows={5}
                    placeholder="Deja vacío si la ruta sigue su geometría original." />
                </label>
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
                      setCreando(false);
                      setMostrarFormDesvio(false);
                      setModoForm(true);
                    }}
                    disabled={guardando}>Editar</button>
                  {ruta.activo && (
                    <button className="rutas-button rutas-button--secondary" type="button"
                      onClick={() => {
                        setValoresDesvio(valoresDesvioInicio());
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
                    <p>Indica el motivo, el periodo y la geometría alterna que publicará el backend.</p>
                  </div>
                  <button className="rutas-button rutas-button--secondary" type="button"
                    onClick={() => { setMostrarFormDesvio(false); setErrorDesvio(''); }}
                    disabled={guardandoDesvio}>Cancelar</button>
                </div>
                {errorDesvio && <p className="rutas-api-message rutas-api-message--error" role="alert">{errorDesvio}</p>}
                <form onSubmit={guardarDesvio} className="rutas-route-form">
                  <label className="rutas-field">Motivo
                    <input name="motivo" value={valoresDesvio.motivo} onChange={cambiarCampoDesvio}
                      required maxLength={2000} />
                  </label>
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
                  <label className="rutas-field">
                    Geometría alterna (GeoJSON LineString)
                    <textarea name="geometria_nueva" value={valoresDesvio.geometria_nueva}
                      onChange={cambiarCampoDesvio} rows={5} required
                      aria-describedby="desvio-geometry-help"
                      placeholder='{"type":"LineString","coordinates":[[-103.46,25.54],[-103.43,25.57]]}' />
                  </label>
                  <p id="desvio-geometry-help" className="rutas-admin__form-help">
                    Las coordenadas deben ser pares [longitud, latitud]. El periodo no puede traslaparse con otro desvío de esta ruta.
                  </p>
                  <div className="rutas-admin__actions">
                    <button className="rutas-button rutas-button--primary" type="submit"
                      disabled={guardandoDesvio}>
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

            {paradasRuta.length > 0 && (
              <div className="rutas-admin__card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding:'14px 16px 10px', borderBottom:'1px solid var(--route-card-border)' }}>
                  <strong style={{ fontSize:'0.9rem' }}>Trayecto de la ruta</strong>
                  <p style={{ margin:'3px 0 0', fontSize:'0.75rem', color:'var(--route-navy-soft,#5B6B82)' }}>
                    {paradasRuta.filter(p => p.latitud != null).length} paradas con coordenadas
                  </p>
                </div>
                <MapaRuta
                  paradas={paradasRuta}
                  colorLinea={ruta.color_hex ?? '#1F4E8C'}
                  altura={340}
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
