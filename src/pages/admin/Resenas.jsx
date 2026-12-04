import { useCallback, useEffect, useState } from 'react';
import { apiResenas } from '../../services/apiResenas.js';
import { apiRutas } from '../../services/apiRutas.js';
import '../../styles/alertas.css';
import '../../styles/resenas-admin.css';

function Estrellas({ calificacion }) {
  return (
    <span className="resenas-estrellas" aria-label={`Calificación: ${calificacion} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} width="16" height="16" viewBox="0 0 24 24"
          fill={n <= calificacion ? 'currentColor' : 'none'}
          stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </span>
  );
}

function formatoFecha(fecha) {
  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return 'Fecha no disponible';
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(valor);
}

function nombreRuta(resena) {
  if (!resena.ruta) return 'Ruta no disponible';
  return [resena.ruta.numero, resena.ruta.nombre].filter(Boolean).join(' · ') || 'Ruta sin nombre';
}

export default function Resenas() {
  const [resenas, setResenas]     = useState([]);
  const [rutas, setRutas]         = useState([]);
  const [rutaFiltro, setRutaFiltro] = useState('');
  const [cargando, setCargando]   = useState(true);
  const [error, setError]        = useState('');
  const [enProceso, setEnProceso] = useState('');

  const cargarRutas = useCallback(async (signal) => {
    try {
      const lista = await apiRutas.listar({ signal });
      if (!signal?.aborted) setRutas(lista);
    } catch { /* el filtro queda vacío si falla */ }
  }, []);

  const cargar = useCallback(async (rutaId, signal) => {
    setCargando(true);
    setError('');
    try {
      const datos = await apiResenas.listar(rutaId || undefined);
      if (!signal?.aborted) setResenas(datos?.resenas ?? []);
    } catch (err) {
      if (!signal?.aborted) setError(err.message || 'No se pudieron cargar las reseñas.');
    } finally {
      if (!signal?.aborted) setCargando(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    cargarRutas(controller.signal);
    return () => controller.abort();
  }, [cargarRutas]);

  useEffect(() => {
    const controller = new AbortController();
    cargar(rutaFiltro, controller.signal);
    return () => controller.abort();
  }, [rutaFiltro, cargar]);

  const eliminar = async (resena) => {
    if (!window.confirm(`¿Eliminar la reseña de ${resena.usuario?.nombre ?? resena.usuario?.usuario ?? 'este usuario'}?`)) return;
    setEnProceso(resena.id);
    setError('');
    try {
      await apiResenas.eliminar(resena.id);
      setResenas((actuales) => actuales.filter((r) => r.id !== resena.id));
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la reseña.');
    } finally {
      setEnProceso('');
    }
  };

  const promedio = resenas.length
    ? resenas.reduce((suma, r) => suma + Number(r.calificacion), 0) / resenas.length
    : null;

  return (
    <div className="admin-content resenas-page">
      <div className="page-header resenas-header">
        <div>
          <h2 className="page-title">Reseñas de Usuarios</h2>
          <p className="page-subtitle">Opiniones y calificaciones que los usuarios dejaron sobre las rutas.</p>
        </div>
        <div className="resenas-toolbar">
          <label className="resenas-filtro" htmlFor="resena-ruta">
            Ruta
            <select
              id="resena-ruta"
              className="admin-select"
              value={rutaFiltro}
              onChange={(e) => setRutaFiltro(e.target.value)}
            >
              <option value="">Todas las rutas</option>
              {rutas.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.numero ? `${r.numero} · ` : ''}{r.nombre}
                </option>
              ))}
            </select>
          </label>
          <button className="btn-secondary" onClick={() => cargar(rutaFiltro)} disabled={cargando}>
            {cargando ? 'Actualizando…' : 'Actualizar'}
          </button>
        </div>
      </div>

      {error && <div className="admin-alert-error" role="alert">{error}</div>}

      <div className="alertas-resumen" aria-label="Resumen de reseñas">
        <div className="alertas-resumen__item">
          <span>Reseñas</span>
          <strong>{cargando ? '—' : resenas.length}</strong>
        </div>
        <div className="alertas-resumen__item">
          <span>Calificación promedio</span>
          <strong>{cargando || promedio == null ? '—' : `★ ${promedio.toFixed(1)} / 5`}</strong>
        </div>
      </div>

      <section className="admin-panel" aria-labelledby="resenas-lista-titulo">
        <div className="admin-panel-header">
          <div>
            <h3 className="admin-panel-titulo" id="resenas-lista-titulo">
              {rutaFiltro ? 'Reseñas de la ruta seleccionada' : 'Todas las reseñas'}
            </h3>
            <p className="panel-sub">{resenas.length} resultado{resenas.length === 1 ? '' : 's'}</p>
          </div>
        </div>

        {cargando ? (
          <div className="tabla-vacia" role="status">Cargando reseñas…</div>
        ) : resenas.length === 0 ? (
          <div className="tabla-vacia">
            <div className="tabla-vacia-texto">
              {error ? 'No fue posible consultar las reseñas.' : 'Aún no hay reseñas para este filtro.'}
            </div>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table resenas-tabla">
              <caption className="alertas-sr-only">Reseñas de usuarios sobre rutas</caption>
              <thead>
                <tr>
                  <th scope="col">Ruta</th>
                  <th scope="col">Usuario</th>
                  <th scope="col">Calificación</th>
                  <th scope="col">Comentario</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {resenas.map((resena) => (
                  <tr key={resena.id}>
                    <td data-label="Ruta">{nombreRuta(resena)}</td>
                    <td data-label="Usuario">
                      {resena.usuario?.nombre ?? resena.usuario?.usuario ?? 'Usuario'}
                    </td>
                    <td data-label="Calificación"><Estrellas calificacion={resena.calificacion} /></td>
                    <td data-label="Comentario" className="resenas-comentario">{resena.comentario}</td>
                    <td data-label="Fecha">{formatoFecha(resena.fecha_creacion)}</td>
                    <td data-label="Acciones">
                      <button
                        className="alertas-accion alertas-accion--descartar"
                        onClick={() => eliminar(resena)}
                        disabled={enProceso === resena.id}
                      >
                        {enProceso === resena.id ? 'Eliminando…' : 'Eliminar'}
                      </button>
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
