import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiParadas } from '../../services/apiParadas';
import { apiRutas } from '../../services/apiRutas';
import { apiRouteStops } from '../../services/apiRouteStops';
import MapaRuta from '../../components/MapaRuta.jsx';
import '../../styles/paradas.css';

const ESTADO_DATO_OPTS = [
  { value: 'demo',       label: 'Demo' },
  { value: 'estimado',   label: 'Estimado' },
  { value: 'verificado', label: 'Verificado' },
];
const VACIA = { nombre: '', coordenadas: '', descripcion: '', estado_dato: 'demo', fuente_dato: '' };
const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';

function parsearCoordenadas(texto) {
  if (!texto.trim()) return { latitud: null, longitud: null, error: null };
  const partes = texto.trim().split(/[\s,]+/);
  if (partes.length !== 2) return { latitud: null, longitud: null, error: 'Formato: latitud, longitud (ej: 25.5356, -103.4243)' };
  const lat = Number(partes[0]);
  const lon = Number(partes[1]);
  if (!Number.isFinite(lat) || lat < -90  || lat > 90)  return { latitud: null, longitud: null, error: 'Latitud debe estar entre -90 y 90.' };
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) return { latitud: null, longitud: null, error: 'Longitud debe estar entre -180 y 180.' };
  return { latitud: lat, longitud: lon, error: null };
}

function validar(form) {
  const e = {};
  if (!form.nombre.trim()) e.nombre = 'El nombre es requerido.';
  if (form.nombre.trim().length > 200) e.nombre = 'Máximo 200 caracteres.';
  if (form.coordenadas.trim()) {
    const { error } = parsearCoordenadas(form.coordenadas);
    if (error) e.coordenadas = error;
  }
  return e;
}

function nombreDesdeDireccion(data) {
  const direccion = data?.address ?? {};
  const via = direccion.road ?? direccion.pedestrian ?? direccion.footway
    ?? direccion.path ?? direccion.cycleway;
  const zona = direccion.neighbourhood ?? direccion.suburb ?? direccion.city_district
    ?? direccion.village ?? direccion.town ?? direccion.city;
  const numero = direccion.house_number ? `${direccion.house_number} ` : '';
  const nombre = via
    ? `${numero}${via}${zona && zona !== via ? `, ${zona}` : ''}`
    : zona ?? data?.display_name?.split(',')[0]?.trim() ?? '';
  return nombre.slice(0, 200);
}

const svgP = { viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':true };
const IcoEditar  = () => <svg width="15" height="15" strokeWidth="2" {...svgP}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const IcoToggle  = () => <svg width="15" height="15" strokeWidth="2" {...svgP}><circle cx="12" cy="12" r="10"/><line x1="8" y1="12" x2="16" y2="12"/></svg>;
const IcoBorrar  = () => <svg width="15" height="15" strokeWidth="2" {...svgP}><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>;
const IcoMas     = () => <svg width="16" height="16" strokeWidth="2.5" {...svgP}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IcoMapa    = () => <svg width="15" height="15" strokeWidth="2" {...svgP}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
const IcoBuscar  = () => <svg width="16" height="16" strokeWidth="2" {...svgP}><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const IcoParada  = () => <svg width="32" height="32" strokeWidth="1.5" {...svgP}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
const IcoQuitar  = () => <svg width="13" height="13" strokeWidth="2.5" {...svgP}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;

const badgeEstado = (activo) => (
  <span className={`badge ${activo ? 'badge-verde' : 'badge-rojo'}`}>{activo ? 'Activa' : 'Inactiva'}</span>
);
const badgeDato = (estado) => {
  const map    = { demo:'badge-amarillo', estimado:'badge-azul', verificado:'badge-verde' };
  const labels = { demo:'Demo', estimado:'Estimado', verificado:'Verificado' };
  return <span className={`badge ${map[estado] ?? 'badge-azul'}`}>{labels[estado] ?? estado}</span>;
};

function ModalParada({ parada, rutaPreseleccionada, todasRutas, onGuardar, onCerrar, guardando }) {
  const esEdicion = !!parada?.id;
  const coordsIniciales = parada?.latitud != null ? `${parada.latitud}, ${parada.longitud}` : '';

  const [form, setForm] = useState(parada ? {
    nombre:      parada.nombre      ?? '',
    coordenadas: coordsIniciales,
    descripcion: parada.descripcion ?? '',
    estado_dato: parada.estado_dato ?? 'demo',
    fuente_dato: parada.fuente_dato ?? '',
  } : VACIA);
  const [rutaId,      setRutaId]      = useState(rutaPreseleccionada ?? '');
  const [errores,     setErrores]     = useState({});
  const [errorGlobal, setErrorGlobal] = useState('');
  const [mostrarMapa, setMostrarMapa] = useState(false);
  const [nombreSugerido, setNombreSugerido] = useState('');
  const [buscandoNombre, setBuscandoNombre] = useState(false);
  const [errorNombre, setErrorNombre] = useState('');
  const geocodeController = useRef(null);
  const ultimaConsultaNombre = useRef('');

  useEffect(() => () => geocodeController.current?.abort(), []);

  const previewCoords = form.coordenadas.trim() ? parsearCoordenadas(form.coordenadas) : null;
  const puntoSeleccionado = previewCoords && !previewCoords.error
    ? [previewCoords.latitud, previewCoords.longitud]
    : null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'nombre' || name === 'coordenadas') {
      geocodeController.current?.abort();
      ultimaConsultaNombre.current = '';
      setBuscandoNombre(false);
      setNombreSugerido('');
      setErrorNombre('');
    }
    setForm(f => ({ ...f, [name]: value }));
    setErrores(prev => ({ ...prev, [name]: '' }));
    setErrorGlobal('');
  };

  const solicitarNombre = async (latitud, longitud) => {
    const clave = `${latitud.toFixed(6)},${longitud.toFixed(6)}`;
    if (ultimaConsultaNombre.current === clave && (nombreSugerido || buscandoNombre)) return;

    geocodeController.current?.abort();
    const controller = new AbortController();
    geocodeController.current = controller;
    ultimaConsultaNombre.current = clave;
    setBuscandoNombre(true);
    setNombreSugerido('');
    setErrorNombre('');

    try {
      const params = new URLSearchParams({
        format: 'jsonv2',
        lat: String(latitud),
        lon: String(longitud),
        zoom: '18',
        addressdetails: '1',
        'accept-language': 'es',
      });
      const response = await fetch(`${NOMINATIM_REVERSE_URL}?${params}`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error('No se pudo consultar OpenStreetMap.');
      const data = await response.json();
      if (controller.signal.aborted) return;
      const nombre = nombreDesdeDireccion(data);
      if (!nombre) throw new Error('No encontramos una referencia para este punto.');

      setNombreSugerido(nombre);
      setForm(f => ({
        ...f,
        nombre: f.nombre.trim() ? f.nombre : nombre,
        fuente_dato: f.fuente_dato?.trim() ? f.fuente_dato : 'OpenStreetMap',
      }));
      setErrores(prev => ({ ...prev, nombre: '' }));
    } catch (err) {
      if (!controller.signal.aborted) {
        ultimaConsultaNombre.current = '';
        setErrorNombre(err.message || 'No se pudo obtener el nombre desde el mapa.');
      }
    } finally {
      if (geocodeController.current === controller) {
        geocodeController.current = null;
        setBuscandoNombre(false);
      }
    }
  };

  const handleSeleccionarMapa = ({ latitud, longitud }) => {
    setForm(f => ({
      ...f,
      coordenadas: `${latitud.toFixed(6)}, ${longitud.toFixed(6)}`,
      fuente_dato: f.fuente_dato?.trim() ? f.fuente_dato : 'OpenStreetMap',
    }));
    setErrores(prev => ({ ...prev, coordenadas: '' }));
    setErrorGlobal('');
    solicitarNombre(latitud, longitud);
  };

  const handleCoordsBlur = () => {
    if (guardando || buscandoNombre || !form.coordenadas.trim()) return;
    const coords = parsearCoordenadas(form.coordenadas);
    if (!coords.error) solicitarNombre(coords.latitud, coords.longitud);
  };

  const usarNombreSugerido = () => {
    setForm(f => ({ ...f, nombre: nombreSugerido }));
    setErrores(prev => ({ ...prev, nombre: '' }));
    setErrorGlobal('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const e2 = validar(form);
    if (Object.keys(e2).length) { setErrores(e2); return; }
    const { latitud, longitud } = parsearCoordenadas(form.coordenadas);
    const payload = {
      nombre:      form.nombre.trim(),
      latitud,
      longitud,
      descripcion: form.descripcion.trim() || null,
      estado_dato: form.estado_dato,
      fuente_dato: form.fuente_dato?.trim() || null,
    };
    try { await onGuardar(payload, rutaId || null); }
    catch (err) { setErrorGlobal(err.message || 'Error al guardar.'); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onCerrar()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo-parada">
        <div className="modal-header">
          <h2 className="modal-titulo" id="modal-titulo-parada">
            {esEdicion ? 'Editar parada' : 'Nueva parada'}
          </h2>
          <button className="modal-cerrar" onClick={onCerrar} aria-label="Cerrar">×</button>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {errorGlobal && <div className="admin-alert-error">{errorGlobal}</div>}

            <div className="admin-form-group">
              <div className="coords-label-row">
                <label className="admin-label" htmlFor="p-nombre">Nombre *</label>
                <button type="button" className="coords-mapa-toggle"
                  onClick={() => puntoSeleccionado && solicitarNombre(puntoSeleccionado[0], puntoSeleccionado[1])}
                  disabled={!puntoSeleccionado || buscandoNombre || guardando}>
                  {buscandoNombre ? 'Buscando…' : 'Sugerir desde el mapa'}
                </button>
              </div>
              <span className="admin-field-hint">Se completa al seleccionar un punto y siempre puedes editarlo.</span>
              <input id="p-nombre" name="nombre"
                className={`admin-input${errores.nombre ? ' error' : ''}`}
                value={form.nombre} onChange={handleChange} disabled={guardando} required />
              {errores.nombre && <span className="admin-field-error">{errores.nombre}</span>}
              {(buscandoNombre || nombreSugerido || errorNombre) && (
                <div className={`nombre-sugerencia${errorNombre ? ' nombre-sugerencia--error' : ''}`}
                  aria-live="polite">
                  <span className="nombre-sugerencia__texto">
                    {buscandoNombre && 'Buscando el nombre en OpenStreetMap…'}
                    {!buscandoNombre && errorNombre}
                    {!buscandoNombre && !errorNombre && nombreSugerido && (
                      <>Sugerencia de <a href="https://www.openstreetmap.org/copyright"
                        target="_blank" rel="noreferrer">OpenStreetMap</a>: <strong>{nombreSugerido}</strong></>
                    )}
                  </span>
                  {nombreSugerido && form.nombre.trim() !== nombreSugerido && (
                    <button type="button" className="nombre-sugerencia__usar" onClick={usarNombreSugerido}>
                      Usar
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="admin-form-group">
              <div className="coords-label-row">
                <label className="admin-label" htmlFor="p-coords">Coordenadas</label>
                <button type="button" className="coords-mapa-toggle"
                  onClick={() => setMostrarMapa(v => !v)}
                  aria-expanded={mostrarMapa}
                  aria-controls={mostrarMapa ? 'parada-mapa' : undefined}
                  disabled={guardando}>
                  <IcoMapa /> {mostrarMapa ? 'Ocultar mapa' : 'Seleccionar en el mapa'}
                </button>
              </div>
              <span className="admin-field-hint">Pega desde Google Maps o selecciona un punto en el mapa.</span>
              <input id="p-coords" name="coordenadas"
                className={`admin-input${errores.coordenadas ? ' error' : ''}`}
                value={form.coordenadas} onChange={handleChange} onBlur={handleCoordsBlur} disabled={guardando}
                placeholder="25.535604739326843, -103.42430765201678"
                autoComplete="off" spellCheck={false} />
              {errores.coordenadas && <span className="admin-field-error">{errores.coordenadas}</span>}
              {previewCoords && !previewCoords.error && (
                <span className="coords-preview">
                  <span className="coords-preview__dot" />
                  Lat {previewCoords.latitud.toFixed(6)} · Lon {previewCoords.longitud.toFixed(6)}
                </span>
              )}
              {mostrarMapa && (
                <div className="parada-mapa" id="parada-mapa">
                  <p className="parada-mapa__hint">Haz clic en el mapa para fijar la ubicación y sugerir el nombre de la parada.</p>
                  <MapaRuta
                    altura={240}
                    puntoSeleccionado={puntoSeleccionado}
                    onSeleccionar={guardando ? null : handleSeleccionarMapa}
                  />
                </div>
              )}
            </div>

            <div className="admin-form-group">
              <label className="admin-label" htmlFor="p-desc">Descripción</label>
              <textarea id="p-desc" name="descripcion" className="admin-textarea"
                value={form.descripcion} onChange={handleChange} disabled={guardando}
                placeholder="Referencia o descripción de la parada" />
            </div>

            <div className="admin-form-row">
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="p-estado">Estado del dato</label>
                <select id="p-estado" name="estado_dato" className="admin-select"
                  value={form.estado_dato} onChange={handleChange} disabled={guardando}>
                  {ESTADO_DATO_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="p-fuente">Fuente del dato</label>
                <input id="p-fuente" name="fuente_dato" className="admin-input"
                  value={form.fuente_dato ?? ''} onChange={handleChange} disabled={guardando}
                  placeholder="Ej: Google Maps" />
              </div>
            </div>

            <div className="modal-ruta-asignar">
              <div className="modal-ruta-asignar__header">
                <span>Asignar a una ruta</span>
                <span className="admin-field-hint">opcional</span>
              </div>
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="p-ruta">Ruta</label>
                <select id="p-ruta" className="admin-select"
                  value={rutaId} onChange={e => setRutaId(e.target.value)} disabled={guardando}>
                  <option value="">— Sin asignar —</option>
                  {todasRutas.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.numero ? `${r.numero} · ` : ''}{r.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onCerrar} disabled={guardando}>Cancelar</button>
            <button type="submit" className="btn-primary" disabled={guardando}>
              {guardando ? 'Guardando…' : esEdicion ? 'Guardar cambios' : 'Crear parada'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TrayectoRuta({ rutaId, colorRuta, onQuitarParada }) {
  const [paradas,  setParadas]  = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error,    setError]    = useState('');

  const cargar = useCallback(async () => {
    if (!rutaId) return;
    setCargando(true); setError('');
    try {
      const data = await apiRouteStops.paradasDeRuta(rutaId);
      setParadas(data.sort((a, b) => a.orden - b.orden));
    }
    catch (e) { setError(e.message); }
    finally { setCargando(false); }
  }, [rutaId]);

  useEffect(() => { cargar(); }, [cargar]);

  const handleQuitar = async (p) => {
    if (!window.confirm(`¿Quitar "${p.nombre}" de esta ruta?`)) return;
    try {
      await apiRouteStops.quitar(rutaId, p.id, p.sentido);
      setParadas(prev => prev.filter(x => x.id !== p.id));
      onQuitarParada?.();
    } catch (e) { setError(e.message); }
  };

  const color = colorRuta ?? '#1F4E8C';

  return (
    <div className="trayecto-ruta">
      <div className="trayecto-ruta__tabs">
        <span className="trayecto-ruta__count">
          {paradas.length} parada{paradas.length !== 1 ? 's' : ''}
        </span>
      </div>

      {error && <p style={{ color:'#dc2626', fontSize:'0.85rem', margin:'8px 14px' }}>{error}</p>}

      {cargando ? (
        <p style={{ color:'#5B6B82', fontSize:'0.85rem', padding:'12px 14px' }}>Cargando paradas…</p>
      ) : paradas.length === 0 ? (
        <p style={{ color:'#5B6B82', fontSize:'0.85rem', fontStyle:'italic', padding:'12px 14px' }}>
          Sin paradas registradas en esta ruta.
        </p>
      ) : (
        <ol className="trayecto-lista">
          {paradas.map((p, i) => {
            const esOrigen  = i === 0;
            const esDestino = i === paradas.length - 1;
            return (
              <li key={p.id} className="trayecto-lista__item">
                <div className="trayecto-lista__linea-wrap">
                  <div
                    className={`trayecto-lista__dot${esOrigen ? ' is-origen' : esDestino ? ' is-destino' : ''}`}
                    style={!esOrigen && !esDestino ? { borderColor: color } : {}}
                  />
                  {!esDestino && (
                    <div className="trayecto-lista__linea" style={{ background: color }} />
                  )}
                </div>
                <div className="trayecto-lista__contenido">
                  <span className="trayecto-lista__nombre">{p.nombre}</span>
                  {p.latitud != null && (
                    <span className="trayecto-lista__coords">
                      {Number(p.latitud).toFixed(5)}, {Number(p.longitud).toFixed(5)}
                    </span>
                  )}
                </div>
                <button className="trayecto-lista__quitar" title="Quitar de la ruta"
                  onClick={() => handleQuitar(p)}>
                  <IcoQuitar />
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export default function Paradas() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rutaIdParam = searchParams.get('ruta') ?? '';

  const [paradas,         setParadas]         = useState([]);
  const [cargando,        setCargando]        = useState(true);
  const [busqueda,        setBusqueda]        = useState('');
  const [filtroActivo,    setFiltroActivo]    = useState('');
  const [modal,           setModal]           = useState(null);
  const [guardando,       setGuardando]       = useState(false);
  const [confirmEliminar, setConfirmEliminar] = useState(null);
  const [paradasTrayecto, setParadasTrayecto] = useState([]);
  const [trayectoVersion, setTrayectoVersion] = useState(0);
  const [cargandoTrayecto, setCargandoTrayecto] = useState(false);
  const [errorTrayecto, setErrorTrayecto] = useState('');

  const [todasRutas,      setTodasRutas]      = useState([]);
  const [rutaFiltro,      setRutaFiltro]      = useState(rutaIdParam);
  const [rutaSeleccionada, setRutaSeleccionada] = useState(null);
  const [cargandoRutas,   setCargandoRutas]   = useState(true);

  useEffect(() => {
    apiRutas.listar()
      .then(r => {
        setTodasRutas(r);
        if (rutaIdParam) {
          setRutaSeleccionada(r.find(x => x.id === rutaIdParam) ?? null);
        }
      })
      .catch(() => {})
      .finally(() => setCargandoRutas(false));
  }, [rutaIdParam]);

  useEffect(() => {
    if (rutaFiltro) {
      setRutaSeleccionada(todasRutas.find(r => r.id === rutaFiltro) ?? null);
      setSearchParams(rutaFiltro ? { ruta: rutaFiltro } : {}, { replace: true });
    } else {
      setRutaSeleccionada(null);
      setParadasTrayecto([]);
      setSearchParams({}, { replace: true });
    }
  }, [rutaFiltro, todasRutas, setSearchParams]);

  useEffect(() => {
    if (!rutaFiltro) {
      setParadasTrayecto([]);
      setCargandoTrayecto(false);
      setErrorTrayecto('');
      return undefined;
    }

    const controller = new AbortController();
    setParadasTrayecto([]);
    setCargandoTrayecto(true);
    setErrorTrayecto('');
    apiRouteStops.paradasDeRuta(rutaFiltro, { signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) {
          setParadasTrayecto([...data].sort((a, b) => a.orden - b.orden));
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setParadasTrayecto([]);
          setErrorTrayecto(err.message || 'No se pudieron cargar las paradas de la ruta.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargandoTrayecto(false);
      });

    return () => controller.abort();
  }, [rutaFiltro, trayectoVersion]);

  const paradasFiltradas = useMemo(() => {
    if (!rutaFiltro) return paradas;
    const idsRuta = new Set(paradasTrayecto.map(p => p.id));
    return paradas.filter(p => idsRuta.has(p.id));
  }, [paradas, paradasTrayecto, rutaFiltro]);
  const cargandoLista = cargando || (!!rutaFiltro && cargandoTrayecto);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const params = {};
      if (busqueda) params.busqueda = busqueda;
      if (filtroActivo !== '') params.activo = filtroActivo;
      const data = await apiParadas.listar(params);
      setParadas(data.paradas);
    } catch (err) { console.error(err); }
    finally { setCargando(false); }
  }, [busqueda, filtroActivo]);

  useEffect(() => { cargar(); }, [cargar]);

  const handleGuardar = async (payload, rutaId) => {
    setGuardando(true);
    try {
      let paradaGuardada;
      if (modal?.id) {
        paradaGuardada = await apiParadas.actualizar(modal.id, payload);
      } else {
        paradaGuardada = await apiParadas.crear(payload);
        if (rutaId && paradaGuardada?.id) {
          try {
            const paradasRuta = await apiRouteStops.paradasDeRuta(rutaId);
            const sigOrden = paradasRuta.length
              ? Math.max(...paradasRuta.map(p => p.orden)) + 1
              : 1;
            await apiRouteStops.asignar(rutaId, {
              parada_id: paradaGuardada.id,
              sentido: 'ida',
              orden: sigOrden,
            });
          } catch (e) { console.warn('Parada creada pero no asignada:', e.message); }
        }
      }
      setModal(null);
      cargar();
      setTrayectoVersion(v => v + 1);
    } finally { setGuardando(false); }
  };

  const [errorEliminar, setErrorEliminar] = useState('');

  const handleToggle = async (parada) => {
    try {
      if (parada.activo) await apiParadas.desactivar(parada.id);
      else               await apiParadas.activar(parada.id);
      cargar();
    } catch (err) { console.error(err); }
  };

  const handleEliminar = async () => {
    if (!confirmEliminar) return;
    setErrorEliminar('');
    try {
      await apiParadas.eliminar(confirmEliminar.id);
      setConfirmEliminar(null);
      cargar();
    } catch (err) {
      setErrorEliminar(err.message || 'Error al eliminar.');
    }
  };

  return (
    <>
      <div className="admin-content">
        <div className="page-header">
          <div>
            <h2 className="page-title">Catálogo de paradas</h2>
            <p className="page-subtitle">
              {paradasFiltradas.length} parada{paradasFiltradas.length !== 1 ? 's' : ''}
              {rutaSeleccionada ? ` en esta ruta · ${rutaSeleccionada.nombre}` : ' en el sistema'}
            </p>
          </div>
          <button className="btn-primary" onClick={() => setModal({})}>
            <IcoMas /> Nueva parada
          </button>
        </div>

        <div className={`paradas-layout${rutaSeleccionada ? ' paradas-layout--con-panel' : ''}`}>

          <div className="paradas-layout__main">
            <div className="admin-panel">
              <div className="admin-panel-header">
                <h3 className="admin-panel-titulo">Listado de paradas</h3>
                <div className="toolbar">
                  <div className="search-wrap">
                    <IcoBuscar />
                    <input className="search-input" type="search" placeholder="Buscar por nombre…"
                      value={busqueda} onChange={e => setBusqueda(e.target.value)} aria-label="Buscar parada" />
                  </div>
                  <select className="admin-select toolbar-select toolbar-select--ruta"
                    value={rutaFiltro}
                    onChange={e => setRutaFiltro(e.target.value)}>
                    <option value="">Todas las rutas</option>
                    {todasRutas.map(r => (
                      <option key={r.id} value={r.id}>
                        {r.numero ? `${r.numero} · ` : ''}{r.nombre}
                      </option>
                    ))}
                  </select>
                  <select className="admin-select toolbar-select toolbar-select--estado"
                    value={filtroActivo} onChange={e => setFiltroActivo(e.target.value)}>
                    <option value="">Todas</option>
                    <option value="true">Activas</option>
                    <option value="false">Inactivas</option>
                  </select>
                </div>
              </div>

              {errorTrayecto && (
                <div className="admin-alert-error" style={{ margin: '12px' }} role="alert">
                  {errorTrayecto}
                </div>
              )}

              {cargandoLista ? (
                <div className="spinner-wrapper"><div className="spinner" /></div>
              ) : paradasFiltradas.length === 0 ? (
                <div className="tabla-vacia">
                  <div className="tabla-vacia-icono"><IcoParada /></div>
                  <div className="tabla-vacia-texto">
                    {busqueda
                      ? 'No se encontraron paradas con ese nombre.'
                      : rutaFiltro
                        ? 'Esta ruta no tiene paradas registradas.'
                        : 'Aún no hay paradas registradas.'}
                  </div>
                </div>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-table admin-table--responsiva">
                    <thead>
                      <tr>
                        <th>Nombre</th>
                        <th>Coordenadas</th>
                        <th>Estado</th>
                        <th>Dato</th>
                        <th>Fuente</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paradasFiltradas.map(p => (
                        <tr key={p.id}>
                          <td data-label="Nombre" style={{ fontWeight: 600 }}>{p.nombre}</td>
                          <td data-label="Coordenadas" style={{ fontFamily: 'ui-monospace, monospace', fontSize: '0.8rem', color: 'var(--a-gris)' }}>
                            {p.latitud != null
                              ? `${Number(p.latitud).toFixed(5)}, ${Number(p.longitud).toFixed(5)}`
                              : <span style={{ opacity: 0.4 }}>Sin coordenadas</span>}
                          </td>
                          <td data-label="Estado">{badgeEstado(p.activo)}</td>
                          <td data-label="Dato">{badgeDato(p.estado_dato)}</td>
                          <td data-label="Fuente" style={{ fontSize: '0.82rem', color: 'var(--a-gris)' }}>{p.fuente_dato || '—'}</td>
                          <td data-label="Acciones">
                            <div className="table-actions">
                              <button className="btn-icon" title="Editar" onClick={() => setModal(p)}><IcoEditar /></button>
                              <button className="btn-icon" title={p.activo ? 'Desactivar' : 'Activar'} onClick={() => handleToggle(p)}><IcoToggle /></button>
                              <button className="btn-icon btn-peligro" title="Eliminar" onClick={() => setConfirmEliminar(p)}><IcoBorrar /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {rutaSeleccionada && (
            <aside className="paradas-layout__panel">
              <div className="panel-trayecto">
                <div className="panel-trayecto__header">
                  <div>
                    <span
                      className="panel-trayecto__badge"
                      style={rutaSeleccionada.color_hex ? { background: rutaSeleccionada.color_hex } : {}}>
                      {rutaSeleccionada.numero ?? '—'}
                    </span>
                    <strong className="panel-trayecto__nombre">{rutaSeleccionada.nombre}</strong>
                  </div>
                  <button className="panel-trayecto__cerrar" onClick={() => setRutaFiltro('')}
                    title="Quitar filtro de ruta" aria-label="Cerrar panel de ruta">×</button>
                </div>
                <p className="panel-trayecto__sub">
                  Paradas registradas en el trayecto.
                  Usa el botón <strong>+ Nueva parada</strong> y selecciona esta ruta para agregar.
                </p>
                <TrayectoRuta
                  key={trayectoVersion}
                  rutaId={rutaSeleccionada.id}
                  colorRuta={rutaSeleccionada.color_hex}
                  onQuitarParada={() => { cargar(); setTrayectoVersion(v => v + 1); }}
                />
              </div>

              {paradasTrayecto.filter(p => p.latitud != null).length > 0 && (
                <div style={{ borderTop: '1px solid var(--a-borde)' }}>
                  <div style={{ padding:'12px 16px 8px', fontSize:'0.82rem', fontWeight:700, color:'var(--a-tinta)' }}>
                    Mapa del trayecto
                  </div>
                  <MapaRuta
                    paradas={paradasTrayecto}
                    colorLinea={rutaSeleccionada.color_hex ?? '#1F4E8C'}
                    altura={280}
                  />
                </div>
              )}
            </aside>
          )}
        </div>
      </div>

      {modal !== null && (
        <ModalParada
          parada={modal.id ? modal : null}
          rutaPreseleccionada={rutaFiltro || ''}
          todasRutas={todasRutas}
          onGuardar={handleGuardar}
          onCerrar={() => setModal(null)}
          guardando={guardando}
        />
      )}

      {confirmEliminar && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setConfirmEliminar(null)}>
          <div className="modal" role="alertdialog" aria-modal="true">
            <div className="modal-header">
              <h2 className="modal-titulo">Confirmar eliminación</h2>
              <button className="modal-cerrar" onClick={() => { setConfirmEliminar(null); setErrorEliminar(''); }}>×</button>
            </div>
            <div className="modal-body">
              {errorEliminar && <div className="admin-alert-error" style={{ marginBottom: 12 }}>{errorEliminar}</div>}
              <p style={{ margin: 0 }}>
                ¿Eliminar la parada <strong>"{confirmEliminar.nombre}"</strong>?
                Esta acción no se puede deshacer. Si está asignada a una ruta no podrá eliminarse.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => { setConfirmEliminar(null); setErrorEliminar(''); }}>Cancelar</button>
              <button className="btn-primary" onClick={handleEliminar}>Eliminar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
