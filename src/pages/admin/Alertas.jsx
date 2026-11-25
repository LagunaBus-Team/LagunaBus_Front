import { useCallback, useEffect, useState } from 'react';
import { apiAlertas } from '../../services/apiAlertas.js';
import '../../styles/alertas.css';

const ESTADOS = [
  { value: '', label: 'Todos los estados' },
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'en_revision', label: 'En revisión' },
  { value: 'confirmada', label: 'Confirmada' },
  { value: 'descartada', label: 'Descartada' },
  { value: 'resuelta', label: 'Resuelta' },
];

const TIPOS = {
  bloqueo: 'Bloqueo',
  choque: 'Choque',
  desvio: 'Desvío',
  lentitud: 'Lentitud',
};

const ESTADOS_ACTIVOS = new Set(['pendiente', 'en_revision', 'confirmada']);

function etiquetaEstado(estado) {
  return ESTADOS.find((item) => item.value === estado)?.label ?? estado;
}

function formatoFecha(fecha) {
  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return 'Fecha no disponible';
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(valor);
}

function nombreRuta(alerta) {
  if (!alerta.ruta) return 'Ruta no disponible';
  return [alerta.ruta.numero, alerta.ruta.nombre].filter(Boolean).join(' · ') || 'Ruta sin nombre';
}

function accionesDisponibles(estado) {
  if (estado === 'pendiente') {
    return [
      { estado: 'en_revision', etiqueta: 'Revisar', clase: 'alertas-accion--secundaria' },
      { estado: 'confirmada', etiqueta: 'Confirmar', clase: 'alertas-accion--confirmar' },
      { estado: 'descartada', etiqueta: 'Descartar', clase: 'alertas-accion--descartar' },
    ];
  }
  if (estado === 'en_revision') {
    return [
      { estado: 'confirmada', etiqueta: 'Confirmar', clase: 'alertas-accion--confirmar' },
      { estado: 'descartada', etiqueta: 'Descartar', clase: 'alertas-accion--descartar' },
    ];
  }
  if (estado === 'confirmada') {
    return [{ estado: 'resuelta', etiqueta: 'Resolver', clase: 'alertas-accion--secundaria' }];
  }
  return [];
}

function IconoActualizar() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 7v5h-5" />
      <path d="M4 17v-5h5" />
      <path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" />
    </svg>
  );
}

export default function Alertas() {
  const [alertas, setAlertas] = useState([]);
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [alertaEnProceso, setAlertaEnProceso] = useState('');

  const cargar = useCallback(async (signal) => {
    setCargando(true);
    setError('');
    try {
      setAlertas(await apiAlertas.listar({ signal }));
    } catch (err) {
      if (!signal?.aborted) setError(err.message || 'No se pudieron cargar las alertas.');
    } finally {
      if (!signal?.aborted) setCargando(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    cargar(controller.signal);
    return () => controller.abort();
  }, [cargar]);

  const cambiarEstado = async (alerta, estado) => {
    setAlertaEnProceso(alerta.id);
    setError('');
    try {
      const actualizada = await apiAlertas.actualizarEstado(alerta.id, estado);
      setAlertas((actuales) => actuales.map((item) => (
        item.id === alerta.id ? { ...item, ...actualizada, ruta: item.ruta } : item
      )));
    } catch (err) {
      setError(err.message || 'No se pudo actualizar la alerta.');
    } finally {
      setAlertaEnProceso('');
    }
  };

  const alertasVisibles = estadoFiltro
    ? alertas.filter((alerta) => alerta.estado === estadoFiltro)
    : alertas;
  const totalActivas = alertas.filter((alerta) => ESTADOS_ACTIVOS.has(alerta.estado)).length;
  const pendientes = alertas.filter((alerta) => alerta.estado === 'pendiente').length;
  const enRevision = alertas.filter((alerta) => alerta.estado === 'en_revision').length;

  return (
    <div className="admin-content alertas-page">
      <div className="page-header alertas-header">
        <div>
          <h2 className="page-title">Alertas priorizadas</h2>
          <p className="page-subtitle">Incidentes agrupados para las rutas que tienes asignadas.</p>
        </div>
        <div className="alertas-toolbar">
          <label className="alertas-filtro" htmlFor="alertas-estado">
            Estado
            <select
              id="alertas-estado"
              className="admin-select"
              value={estadoFiltro}
              onChange={(event) => setEstadoFiltro(event.target.value)}
            >
              {ESTADOS.map((estado) => (
                <option key={estado.value || 'todos'} value={estado.value}>{estado.label}</option>
              ))}
            </select>
          </label>
          <button className="btn-secondary alertas-actualizar" onClick={() => cargar()} disabled={cargando}>
            <IconoActualizar />
            {cargando ? 'Actualizando…' : 'Actualizar'}
          </button>
        </div>
      </div>

      {error && <div className="admin-alert-error" role="alert">{error}</div>}

      <div className="alertas-resumen" aria-label="Resumen de alertas">
        <div className="alertas-resumen__item">
          <span>Activas</span>
          <strong>{cargando ? '—' : totalActivas}</strong>
        </div>
        <div className="alertas-resumen__item">
          <span>Pendientes</span>
          <strong>{cargando ? '—' : pendientes}</strong>
        </div>
        <div className="alertas-resumen__item">
          <span>En revisión</span>
          <strong>{cargando ? '—' : enRevision}</strong>
        </div>
      </div>

      <section className="admin-panel" aria-labelledby="alertas-lista-titulo">
        <div className="admin-panel-header">
          <div>
            <h3 className="admin-panel-titulo" id="alertas-lista-titulo">Bandeja de alertas</h3>
            <p className="panel-sub">{alertasVisibles.length} resultado{alertasVisibles.length === 1 ? '' : 's'}</p>
          </div>
        </div>

        {cargando ? (
          <div className="tabla-vacia" role="status">Cargando alertas…</div>
        ) : alertasVisibles.length === 0 ? (
          <div className="tabla-vacia">
            <div className="tabla-vacia-texto">
              {error ? 'No fue posible consultar las alertas.' : 'No hay alertas para este filtro.'}
            </div>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table alertas-tabla">
              <caption className="alertas-sr-only">Alertas de las rutas asignadas</caption>
              <thead>
                <tr>
                  <th scope="col">Incidente</th>
                  <th scope="col">Ruta</th>
                  <th scope="col">Reportantes</th>
                  <th scope="col">Ventana</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {alertasVisibles.map((alerta) => (
                  <tr key={alerta.id}>
                    <td data-label="Incidente">{TIPOS[alerta.tipo_incidente] ?? alerta.tipo_incidente}</td>
                    <td data-label="Ruta">{nombreRuta(alerta)}</td>
                    <td data-label="Reportantes">{alerta.cantidad_reportes} personas</td>
                    <td data-label="Ventana" className="alertas-ventana">
                      <span>{formatoFecha(alerta.ventana_inicio)}</span>
                      <span>{formatoFecha(alerta.ventana_fin)}</span>
                    </td>
                    <td data-label="Estado">
                      <span className={`badge alerta-estado alerta-estado--${alerta.estado}`}>
                        {etiquetaEstado(alerta.estado)}
                      </span>
                    </td>
                    <td data-label="Acciones">
                      <div className="alertas-acciones">
                        {accionesDisponibles(alerta.estado).length === 0 ? (
                          <span className="alertas-cerrada">Cerrada</span>
                        ) : accionesDisponibles(alerta.estado).map((accion) => (
                          <button
                            key={accion.estado}
                            className={`alertas-accion ${accion.clase}`}
                            onClick={() => cambiarEstado(alerta, accion.estado)}
                            disabled={alertaEnProceso === alerta.id}
                          >
                            {alertaEnProceso === alerta.id ? 'Guardando…' : accion.etiqueta}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}