import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import logoLetras from '../assets/images/logo-letras.svg';
import SkeletonLoader from '../components/SkeletonLoader.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { apiRutas } from '../services/apiRutas.js';
import '../styles/rutas.css';

function AdminRoutesListSkeleton() {
  return Array.from({ length: 5 }, (_, index) => (
    <div className="rutas-admin__route rutas-admin__route--skeleton" key={index}>
      <SkeletonLoader width={34} height={34} borderRadius={7} />
      <span className="rutas-skeleton-card__copy">
        <SkeletonLoader width="76%" height={10} />
        <SkeletonLoader width="48%" height={9} />
      </span>
    </div>
  ));
}

function AdminRouteDetailSkeleton() {
  return (
    <section className="rutas-admin__card rutas-admin__skeleton-detail" aria-label="Cargando datos de ruta">
      <header className="rutas-admin__card-heading">
        <SkeletonLoader width={145} height={14} />
        <span className="rutas-skeleton-actions">
          <SkeletonLoader width={58} height={34} borderRadius={8} />
          <SkeletonLoader width={82} height={34} borderRadius={8} />
        </span>
      </header>
      <div className="rutas-skeleton-admin-rows">
        {Array.from({ length: 7 }, (_, index) => (
          <SkeletonLoader width={index % 2 ? '62%' : '82%'} height={12} key={index} />
        ))}
      </div>
    </section>
  );
}

const CAMPOS_EDITABLES = [
  'numero',
  'nombre',
  'descripcion',
  'tarifa',
  'horario_inicio',
  'horario_fin',
  'frecuencia_minutos',
  'color_hex',
  'activo',
  'estado_dato',
  'fuente_dato',
  'verificado_en',
  'geometria_original',
  'geometria_actual',
];

function crearValoresFormulario(ruta) {
  return {
    numero: ruta?.numero ?? '',
    nombre: ruta?.nombre ?? '',
    descripcion: ruta?.descripcion ?? '',
    tarifa: ruta?.tarifa ?? '',
    horario_inicio: ruta?.horario_inicio ?? '',
    horario_fin: ruta?.horario_fin ?? '',
    frecuencia_minutos: ruta?.frecuencia_minutos ?? '',
    color_hex: ruta?.color_hex ?? '',
    activo: ruta?.activo ?? true,
    estado_dato: ruta?.estado_dato ?? 'demo',
    fuente_dato: ruta?.fuente_dato ?? '',
    verificado_en: ruta?.verificado_en ?? '',
    geometria_original: ruta?.geometria_original
      ? JSON.stringify(ruta.geometria_original, null, 2)
      : '',
    geometria_actual: ruta?.geometria_actual
      ? JSON.stringify(ruta.geometria_actual, null, 2)
      : '',
  };
}

function numeroOpcional(valor, campo) {
  if (valor === '') return null;
  const numero = Number(valor);
  if (!Number.isFinite(numero)) throw new Error(`${campo} debe ser un número válido.`);
  return numero;
}

function geometriaOpcional(valor, campo) {
  if (!valor.trim()) return null;
  try {
    return JSON.parse(valor);
  } catch {
    throw new Error(`${campo} debe contener JSON válido.`);
  }
}

function crearPayload(valores) {
  return {
    numero: valores.numero.trim() || null,
    nombre: valores.nombre.trim(),
    descripcion: valores.descripcion || null,
    tarifa: numeroOpcional(valores.tarifa, 'tarifa'),
    horario_inicio: valores.horario_inicio || null,
    horario_fin: valores.horario_fin || null,
    frecuencia_minutos: numeroOpcional(valores.frecuencia_minutos, 'frecuencia_minutos'),
    color_hex: valores.color_hex || null,
    activo: valores.activo,
    estado_dato: valores.estado_dato,
    fuente_dato: valores.fuente_dato || null,
    verificado_en: valores.verificado_en || null,
    geometria_original: geometriaOpcional(valores.geometria_original, 'geometria_original'),
    geometria_actual: geometriaOpcional(valores.geometria_actual, 'geometria_actual'),
  };
}

function AdminRutas() {
  const { usuario } = useAuth();
  const [rutas, setRutas] = useState([]);
  const [rutaSeleccionada, setRutaSeleccionada] = useState('');
  const [ruta, setRuta] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('todas');
  const [cargando, setCargando] = useState(true);
  const [cargandoDetalle, setCargandoDetalle] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [errorDetalle, setErrorDetalle] = useState('');
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [creando, setCreando] = useState(false);
  const [valores, setValores] = useState(() => crearValoresFormulario(null));

  useEffect(() => {
    const controller = new AbortController();
    apiRutas.listar({ signal: controller.signal })
      .then((resultado) => {
        setRutas(resultado);
        setRutaSeleccionada(resultado[0]?.id ?? '');
        setRuta(resultado[0] ?? null);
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
    if (!rutaSeleccionada || formularioAbierto) {
      setRuta(null);
      setErrorDetalle('');
      setCargandoDetalle(false);
      return undefined;
    }

    const controller = new AbortController();
    setErrorDetalle('');
    setCargandoDetalle(true);
    apiRutas.buscarPorId(rutaSeleccionada, { signal: controller.signal })
      .then(setRuta)
      .catch((err) => {
        if (!controller.signal.aborted) setErrorDetalle(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargandoDetalle(false);
      });

    return () => controller.abort();
  }, [formularioAbierto, rutaSeleccionada]);

  const rutasVisibles = useMemo(() => {
    const termino = busqueda.trim().toLocaleLowerCase('es');
    return rutas.filter((item) => (
      (filtro === 'todas' || (filtro === 'activas' ? item.activo : !item.activo))
      && (!termino || `${item.numero ?? ''} ${item.nombre}`.toLocaleLowerCase('es').includes(termino))
    ));
  }, [busqueda, filtro, rutas]);
  const fechaUltimaRuta = useMemo(() => {
    const fechas = rutas
      .map((item) => Date.parse(item.fecha_creacion))
      .filter(Number.isFinite);
    if (!fechas.length) return '';
    return new Date(Math.max(...fechas)).toLocaleDateString('es-MX');
  }, [rutas]);

  function abrirNuevaRuta() {
    setValores(crearValoresFormulario(null));
    setCreando(true);
    setFormularioAbierto(true);
    setError('');
  }

  function abrirEdicion() {
    setValores(crearValoresFormulario(ruta));
    setCreando(false);
    setFormularioAbierto(true);
    setError('');
  }

  function cambiarCampo(event) {
    const { name, type, checked, value } = event.target;
    setValores((actuales) => ({
      ...actuales,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  async function guardarRuta(event) {
    event.preventDefault();
    setError('');
    let payload;

    try {
      payload = crearPayload(valores);
    } catch (err) {
      setError(err.message);
      return;
    }

    setGuardando(true);
    try {
      const guardada = creando
        ? await apiRutas.crear(payload)
        : await apiRutas.actualizar(rutaSeleccionada, payload);

      setRutas((actuales) => {
        const existe = actuales.some((item) => item.id === guardada.id);
        const siguientes = existe
          ? actuales.map((item) => (item.id === guardada.id ? guardada : item))
          : [...actuales, guardada];
        return siguientes.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      });
      setRutaSeleccionada(guardada.id);
      setRuta(guardada);
      setCreando(false);
      setFormularioAbierto(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  async function desactivarRuta() {
    if (!ruta || !window.confirm(`¿Desactivar la ruta "${ruta.nombre}"?`)) return;

    setError('');
    setGuardando(true);
    try {
      const desactivada = await apiRutas.eliminar(ruta.id);
      setRutas((actuales) => actuales.map((item) => (
        item.id === desactivada.id ? desactivada : item
      )));
      setRuta(desactivada);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  function cancelarFormulario() {
    setFormularioAbierto(false);
    setCreando(false);
    setError('');
  }

  return (
    <div className="rutas-admin">
      <aside className="rutas-admin__sidebar">
        <Link className="rutas-admin__brand" to="/admin/rutas">
          <img src={logoLetras} alt="LagunaBus" />
          <span>Panel administrativo</span>
        </Link>
        <nav className="rutas-admin__nav" aria-label="Navegación administrativa">
          <span className="is-disabled" aria-disabled="true">Dashboard General</span>
          <Link className="is-active" to="/admin/rutas" aria-current="page">Gestión de Rutas</Link>
          <span className="is-disabled" aria-disabled="true">Alertas Priorizadas</span>
          <span className="is-disabled" aria-disabled="true">Reseñas de Usuarios</span>
        </nav>
        <div className="rutas-admin__profile">
          <span className="rutas-admin__avatar" aria-hidden="true">LB</span>
          <span><strong>{usuario?.nombre}</strong><small>Coordinador de Tránsito</small></span>
        </div>
      </aside>

      <div className="rutas-admin__main">
        <header className="rutas-admin__header">
          <div>
            <h1>Gestión de Rutas</h1>
            <p>Captura y edición de rutas, paradas y unidades del transporte público de Torreón</p>
          </div>
          <span className="rutas-admin__availability"><i /> Sistema disponible</span>
        </header>

        <main className="rutas-admin__content">
          <div className="rutas-admin__directory-heading">
            <div>
              <h2>Directorio de rutas</h2>
              <p>{rutasVisibles.length} rutas registradas · Última actualización: {fechaUltimaRuta}</p>
            </div>
            <div className="rutas-admin__actions">
              <button
                className="rutas-button rutas-button--primary"
                type="button"
                onClick={abrirNuevaRuta}
                disabled={guardando}
              >+ Nueva ruta</button>
            </div>
          </div>

          {error && <p className="rutas-api-message rutas-api-message--error" role="alert">{error}</p>}

          <div className="rutas-admin__directory">
            <aside className="rutas-admin__list">
              <div className="rutas-admin__list-heading">
                <h2>Rutas</h2><span className="rutas-badge">{rutasVisibles.length}</span>
              </div>
              <label className="rutas-admin__search">
                <span className="sr-only">Buscar por nombre o número</span>
                <input
                  type="search"
                  placeholder="Buscar por nombre o número..."
                  value={busqueda}
                  onChange={(event) => setBusqueda(event.target.value)}
                />
              </label>
              <div className="rutas-admin__chips" role="group" aria-label="Filtrar rutas">
                {[
                  ['todas', 'Todas'],
                  ['activas', 'Activas'],
                  ['inactivas', 'Inactivas'],
                ].map(([valor, texto]) => (
                  <button
                    className={filtro === valor ? 'is-active' : ''}
                    type="button"
                    key={valor}
                    aria-pressed={filtro === valor}
                    onClick={() => setFiltro(valor)}
                  >{texto}</button>
                ))}
              </div>
              {cargando && <AdminRoutesListSkeleton />}
              {!cargando && !error && rutasVisibles.map((item) => (
                <button
                  className={`rutas-admin__route ${rutaSeleccionada === item.id ? 'is-active' : ''}`}
                  type="button"
                  key={item.id}
                  aria-pressed={rutaSeleccionada === item.id}
                  onClick={() => {
                    setFormularioAbierto(false);
                    setCreando(false);
                    setRuta(item);
                    setRutaSeleccionada(item.id);
                    setError('');
                  }}
                >
                  <span className="rutas-admin__route-code">{item.numero ?? '—'}</span>
                  <span><strong>{item.nombre}</strong><small>{item.activo ? 'Activa' : 'Inactiva'} · {item.estado_dato}</small></span>
                </button>
              ))}
              {!cargando && !error && !rutasVisibles.length && (
                <p className="rutas-empty">No hay rutas que coincidan.</p>
              )}
            </aside>

            {formularioAbierto ? (
              <section className="rutas-admin__card">
                <header className="rutas-admin__card-heading">
                  <div>
                    <h2>{creando ? 'Crear ruta' : 'Editar ruta'}</h2>
                    <p>Los nombres de propiedades coinciden con el contrato del backend.</p>
                  </div>
                </header>
                <form className="rutas-route-form" onSubmit={guardarRuta}>
                  <div className="rutas-form-grid rutas-form-grid--three">
                    <label className="rutas-field">numero
                      <input name="numero" value={valores.numero} onChange={cambiarCampo} maxLength="20" />
                    </label>
                    <label className="rutas-field">nombre
                      <input name="nombre" value={valores.nombre} onChange={cambiarCampo} required maxLength="200" />
                    </label>
                    <label className="rutas-field">tarifa
                      <input name="tarifa" type="number" min="0" max="999999.99" step="0.01" value={valores.tarifa} onChange={cambiarCampo} />
                    </label>
                  </div>
                  <div className="rutas-form-grid rutas-form-grid--four">
                    <label className="rutas-field">horario_inicio
                      <input name="horario_inicio" value={valores.horario_inicio} onChange={cambiarCampo} placeholder="HH:mm o HH:mm:ss" />
                    </label>
                    <label className="rutas-field">horario_fin
                      <input name="horario_fin" value={valores.horario_fin} onChange={cambiarCampo} placeholder="HH:mm o HH:mm:ss" />
                    </label>
                    <label className="rutas-field">frecuencia_minutos
                      <input name="frecuencia_minutos" type="number" min="1" step="1" value={valores.frecuencia_minutos} onChange={cambiarCampo} />
                    </label>
                    <label className="rutas-field">color_hex
                      <input name="color_hex" value={valores.color_hex} onChange={cambiarCampo} placeholder="#RRGGBB" />
                    </label>
                  </div>
                  <div className="rutas-form-grid rutas-form-grid--two">
                    <label className="rutas-field">descripcion
                      <textarea name="descripcion" value={valores.descripcion} onChange={cambiarCampo} />
                    </label>
                    <label className="rutas-field">fuente_dato
                      <input name="fuente_dato" value={valores.fuente_dato} onChange={cambiarCampo} />
                    </label>
                  </div>
                  <div className="rutas-form-grid rutas-form-grid--three">
                    <label className="rutas-field">estado_dato
                      <select name="estado_dato" value={valores.estado_dato} onChange={cambiarCampo}>
                        <option value="demo">demo</option>
                        <option value="estimado">estimado</option>
                        <option value="verificado">verificado</option>
                      </select>
                    </label>
                    <label className="rutas-field">verificado_en
                      <input name="verificado_en" value={valores.verificado_en} onChange={cambiarCampo} placeholder="ISO 8601 con zona horaria" />
                    </label>
                    <label className="rutas-field rutas-field--checkbox">activo
                      <input name="activo" type="checkbox" checked={valores.activo} onChange={cambiarCampo} />
                    </label>
                  </div>
                  <div className="rutas-form-grid rutas-form-grid--two">
                    {CAMPOS_EDITABLES.slice(-2).map((campo) => (
                      <label className="rutas-field" key={campo}>{campo}
                        <textarea
                          name={campo}
                          value={valores[campo]}
                          onChange={cambiarCampo}
                          placeholder='GeoJSON LineString: {"type":"LineString","coordinates":[[longitud,latitud],[longitud,latitud]]}'
                          rows="5"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="rutas-admin__actions">
                    <button className="rutas-button rutas-button--secondary" type="button" onClick={cancelarFormulario} disabled={guardando}>Cancelar</button>
                    <button className="rutas-button rutas-button--primary" type="submit" disabled={guardando}>
                      {guardando ? 'Guardando…' : 'Guardar ruta'}
                    </button>
                  </div>
                </form>
              </section>
            ) : cargando || cargandoDetalle || Boolean(rutaSeleccionada && ruta?.id !== rutaSeleccionada) ? (
              <AdminRouteDetailSkeleton />
            ) : errorDetalle ? (
              <p className="rutas-api-message rutas-api-message--error" role="alert">{errorDetalle}</p>
            ) : ruta ? (
              <div className="rutas-admin__detail">
                <section className="rutas-admin__card">
                  <header className="rutas-admin__card-heading">
                    <div>
                      <h2>Datos de la ruta</h2>
                      <p>{ruta.activo ? 'Ruta activa' : 'Ruta inactiva'}</p>
                    </div>
                    <div className="rutas-admin__actions">
                      <button className="rutas-button rutas-button--secondary" type="button" onClick={abrirEdicion} disabled={guardando}>Editar</button>
                      <button className="rutas-button rutas-button--primary" type="button" onClick={desactivarRuta} disabled={guardando || !ruta.activo}>
                        {guardando ? 'Procesando…' : 'Desactivar'}
                      </button>
                    </div>
                  </header>
                  <dl className="rutas-api-details">
                    {CAMPOS_EDITABLES.filter((campo) => (
                      ruta[campo] !== null && ruta[campo] !== undefined && ruta[campo] !== ''
                    )).map((campo) => (
                      <div key={campo}>
                        <dt>{campo}</dt>
                        <dd>{typeof ruta[campo] === 'object' ? JSON.stringify(ruta[campo]) : String(ruta[campo])}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>
            ) : !cargando && !error ? (
              <section className="rutas-admin__card"><p className="rutas-empty">Selecciona una ruta o crea una nueva.</p></section>
            ) : null}
          </div>
        </main>

      </div>
    </div>
  );
}

export default AdminRutas;
