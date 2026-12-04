import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiParadas } from '../../services/apiParadas';
import { apiRutas } from '../../services/apiRutas';
import { apiAlertas } from '../../services/apiAlertas.js';
import { apiEstadisticasAdmin } from '../../services/apiEstadisticasAdmin.js';
import logo from '../../assets/images/logo.svg';
import '../../styles/dashboard.css';

/* Chart.js se registra una sola vez, de forma lazy */
let chartRegistered = false;
let ChartClass = null;
async function registrarChart() {
  if (chartRegistered) return;
  const mod = await import('chart.js');
  const {
    Chart,
    ArcElement, DoughnutController,
    BarElement, BarController,
    LineElement, LineController, PointElement,
    CategoryScale, LinearScale,
    Tooltip, Legend, Filler,
  } = mod;
  Chart.register(
    ArcElement, DoughnutController,
    BarElement, BarController,
    LineElement, LineController, PointElement,
    CategoryScale, LinearScale,
    Tooltip, Legend, Filler,
  );
  ChartClass = Chart;
  chartRegistered = true;
}

/* ── colores del sistema ───────────────────────────── */
const AZUL   = '#5FA0D9';
const AZUL2  = '#1F4E8C';
const ROJO   = '#BF0F3E';
const VERDE  = '#22c55e';
const AMBAR  = '#f59e0b';
const GRIS   = '#5B6B82';

const COLOR_TIPO = {
  bloqueo:  ROJO,
  choque:   AMBAR,
  desvio:   AZUL,
  lentitud: AZUL2,
};

const LABEL_TIPO = {
  bloqueo:  'Bloqueo',
  choque:   'Choque',
  desvio:   'Desvío',
  lentitud: 'Lentitud',
};

const COLOR_ESTADO = {
  pendiente: AMBAR,
  revisado:  AZUL,
  resuelto:  VERDE,
};

const LABEL_ESTADO = {
  pendiente: 'Pendiente',
  revisado:  'Revisado',
  resuelto:  'Resuelto',
};

/* ── utilidades ────────────────────────────────────── */
const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

function rangoMes(anio, mes) {
  const ini = new Date(Date.UTC(anio, mes - 1, 1)).toISOString();
  const fin = new Date(Date.UTC(anio, mes, 0, 23, 59, 59, 999)).toISOString();
  return { fechaInicio: ini, fechaFin: fin };
}

function usarGrafica(factory) {
  const canvasRef = useRef(null);
  const chartRef  = useRef(null);

  const render = useCallback(async (datos) => {
    if (!canvasRef.current) return;
    await registrarChart();
    chartRef.current?.destroy();
    chartRef.current = factory(canvasRef.current, datos, ChartClass);
  }, [factory]);

  useEffect(() => () => chartRef.current?.destroy(), []);
  return { canvasRef, render };
}

/* ── gráfica donut ─────────────────────────────────── */
function GraficaDonut({ titulo, pares, sinDatos = 'Sin datos en este período' }) {
  const factory = useCallback((canvas, { labels, values, colors }, Chart) => {
    return new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: '#fff',
          hoverOffset: 6,
        }],
      },
      options: {
        cutout: '68%',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.label}: ${ctx.raw}`,
            },
          },
        },
        animation: { duration: 500 },
      },
    });
  }, []);

  const { canvasRef, render } = usarGrafica(factory);

  useEffect(() => {
    if (!pares || pares.length === 0) return;
    render({
      labels: pares.map(p => p.label),
      values: pares.map(p => p.valor),
      colors: pares.map(p => p.color),
    });
  }, [pares, render]);

  const hayDatos = pares && pares.length > 0;

  return (
    <div className="db-chart-card">
      <h3 className="db-chart-title">{titulo}</h3>
      {hayDatos ? (
        <div className="db-donut-wrap">
          <canvas ref={canvasRef} />
          <ul className="db-leyenda">
            {pares.map(p => (
              <li key={p.label} className="db-leyenda__item">
                <span className="db-leyenda__dot" style={{ background: p.color }} />
                <span className="db-leyenda__label">{p.label}</span>
                <span className="db-leyenda__val">{p.valor}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="db-chart-empty">{sinDatos}</div>
      )}
    </div>
  );
}

/* ── gráfica barras horizontales ────────────────────── */
function GraficaBarrasRutas({ rutas }) {
  const factory = useCallback((canvas, data, Chart) => {
    return new Chart(canvas, {
      type: 'bar',
      data: {
        labels: data.map(r => `Ruta ${r.numero}`),
        datasets: [{
          label: 'Reportes',
          data: data.map(r => r.total),
          backgroundColor: data.map((_, i) =>
            i === 0 ? ROJO : i === 1 ? AZUL2 : AZUL
          ),
          borderRadius: 6,
          borderSkipped: false,
        }],
      },
      options: {
        indexAxis: 'y',
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => ` ${ctx.raw} reportes` } },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: { stepSize: 1, font: { size: 11 } },
            grid: { color: 'rgba(0,0,0,0.05)' },
          },
          y: { ticks: { font: { size: 12, weight: '600' } }, grid: { display: false } },
        },
        animation: { duration: 500 },
      },
    });
  }, []);

  const { canvasRef, render } = usarGrafica(factory);

  useEffect(() => {
    if (!rutas || rutas.length === 0) return;
    render(rutas);
  }, [rutas, render]);

  const hayDatos = rutas && rutas.length > 0;

  return (
    <div className="db-chart-card db-chart-card--wide">
      <h3 className="db-chart-title">Reportes por ruta</h3>
      {hayDatos ? (
        <div className="db-bar-wrap">
          <canvas ref={canvasRef} />
        </div>
      ) : (
        <div className="db-chart-empty">Sin reportes en este período</div>
      )}
    </div>
  );
}

/* ── gráfica línea temporal ─────────────────────────── */
function GraficaLinea({ serie }) {
  const factory = useCallback((canvas, data, Chart) => {
    return new Chart(canvas, {
      type: 'line',
      data: {
        labels: data.map(d => {
          const [, m, dia] = d.fecha.split('-');
          return `${dia}/${m}`;
        }),
        datasets: [{
          label: 'Reportes',
          data: data.map(d => d.total),
          borderColor: AZUL2,
          backgroundColor: `${AZUL}33`,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: AZUL2,
          tension: 0.35,
          fill: true,
        }],
      },
      options: {
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => ` ${ctx.raw} reportes` } },
        },
        scales: {
          x: {
            ticks: { font: { size: 11 }, maxTicksLimit: 10 },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, font: { size: 11 } },
            grid: { color: 'rgba(0,0,0,0.06)' },
          },
        },
        animation: { duration: 500 },
      },
    });
  }, []);

  const { canvasRef, render } = usarGrafica(factory);

  useEffect(() => {
    if (!serie || serie.length === 0) return;
    render(serie);
  }, [serie, render]);

  const hayDatos = serie && serie.length > 0;

  return (
    <div className="db-chart-card db-chart-card--full">
      <h3 className="db-chart-title">Actividad de reportes en el período</h3>
      {hayDatos ? (
        <div className="db-line-wrap">
          <canvas ref={canvasRef} />
        </div>
      ) : (
        <div className="db-chart-empty">Sin actividad en este período</div>
      )}
    </div>
  );
}

/* ── tabla alertas recientes ────────────────────────── */
const BADGE_ALERTA = {
  pendiente:   { cls: 'badge-amarillo', label: 'Pendiente' },
  en_revision: { cls: 'badge-azul',     label: 'En revisión' },
  confirmada:  { cls: 'badge-rojo',     label: 'Confirmada' },
  resuelta:    { cls: 'badge-verde',    label: 'Resuelta' },
  descartada:  { cls: '',               label: 'Descartada' },
};

function TablaAlertasRecientes({ alertas }) {
  if (!alertas || alertas.length === 0) {
    return (
      <div className="db-chart-card db-chart-card--full">
        <h3 className="db-chart-title">Alertas recientes</h3>
        <div className="db-chart-empty">No hay alertas en este período</div>
      </div>
    );
  }
  return (
    <div className="db-chart-card db-chart-card--full">
      <div className="db-chart-title-row">
        <h3 className="db-chart-title">Alertas recientes</h3>
        <Link to="/admin/alertas" className="db-ver-todas">Ver todas →</Link>
      </div>
      <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Ruta</th>
              <th>Tipo</th>
              <th>Reportes</th>
              <th>Estado</th>
              <th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            {alertas.map(a => {
              const badge = BADGE_ALERTA[a.estado] ?? { cls: '', label: a.estado };
              return (
                <tr key={a.id}>
                  <td>
                    {a.ruta
                      ? <><strong>{a.ruta.numero}</strong> — {a.ruta.nombre}</>
                      : '—'}
                  </td>
                  <td><span className="badge badge-azul">{LABEL_TIPO[a.tipo_incidente] ?? a.tipo_incidente}</span></td>
                  <td><strong>{a.cantidad_reportes}</strong></td>
                  <td><span className={`badge ${badge.cls}`}>{badge.label}</span></td>
                  <td>{a.fecha_generacion
                    ? new Intl.DateTimeFormat('es-MX', { dateStyle: 'short', timeStyle: 'short' })
                        .format(new Date(a.fecha_generacion))
                    : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── componente principal ───────────────────────────── */
export default function Dashboard() {
  const hoy = new Date();
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [mes,  setMes]  = useState(hoy.getMonth() + 1);
  const [modo, setModo] = useState('mes');

  // Estado de las métricas originales
  const [totalParadas,   setTotalParadas]   = useState('—');
  const [rutasActivas,   setRutasActivas]   = useState('—');
  const [rutasInactivas, setRutasInactivas] = useState('—');
  const [totalRutas,     setTotalRutas]     = useState('—');
  const [alertasActivas, setAlertasActivas] = useState('—');
  const [camionesConModelo, setCamionesConModelo] = useState('—');

  // Estado de estadísticas avanzadas
  const [resumen, setResumen] = useState(null);
  const [serie,   setSerie]   = useState(null);
  const [cargando,   setCargando]   = useState(true);
  const [exportando, setExportando] = useState(false);
  const [error, setError] = useState('');

  // Cargar métricas originales
  useEffect(() => {
    apiParadas.listar()
      .then(d => setTotalParadas(d.total))
      .catch(() => {});

    apiRutas.listar()
      .then(rutas => {
        setTotalRutas(rutas.length);
        setRutasActivas(rutas.filter(r => r.activo).length);
        setRutasInactivas(rutas.filter(r => !r.activo).length);
        setCamionesConModelo(rutas.filter(r =>
          r.texto_frente_1 || r.texto_frente_2 || r.texto_lado_izq || r.texto_lado_der
        ).length);
      })
      .catch(() => {});

    apiAlertas.listar()
      .then(alertas => setAlertasActivas(
        alertas.filter(alerta => ['pendiente', 'en_revision', 'confirmada'].includes(alerta.estado)).length
      ))
      .catch(() => {});
  }, []);

  const filtros = useCallback(() =>
    modo === 'mes' ? rangoMes(anio, mes) : {}
  , [modo, anio, mes]);

  const cargar = useCallback(async (signal) => {
    setCargando(true);
    setError('');
    try {
      const f = filtros();
      const [res, ser] = await Promise.all([
        apiEstadisticasAdmin.resumen(f, signal),
        apiEstadisticasAdmin.serie(f, signal),
      ]);
      setResumen(res);
      setSerie(ser?.serie ?? []);
    } catch (err) {
      if (!signal?.aborted) setError(err.message);
    } finally {
      if (!signal?.aborted) setCargando(false);
    }
  }, [filtros]);

  useEffect(() => {
    const ctrl = new AbortController();
    cargar(ctrl.signal);
    return () => ctrl.abort();
  }, [cargar]);

  const exportar = async () => {
    setExportando(true);
    try { await apiEstadisticasAdmin.exportarCSV(filtros()); }
    catch (err) { alert(err.message); }
    finally { setExportando(false); }
  };

  const paresToTipo = resumen?.reportes?.porTipo
    ? Object.entries(resumen.reportes.porTipo).map(([k, v]) => ({
        label: LABEL_TIPO[k] ?? k, valor: v, color: COLOR_TIPO[k] ?? GRIS,
      }))
    : [];

  const paresToEstado = resumen?.reportes?.porEstado
    ? Object.entries(resumen.reportes.porEstado).map(([k, v]) => ({
        label: LABEL_ESTADO[k] ?? k, valor: v, color: COLOR_ESTADO[k] ?? GRIS,
      }))
    : [];

  const anioOpciones = [];
  for (let y = hoy.getFullYear(); y >= 2024; y--) anioOpciones.push(y);

  const periodoLabel = modo === 'general'
    ? 'Todo el tiempo'
    : `${MESES[mes - 1]} ${anio}`;

  const metricas = [
    { label: 'Paradas registradas', valor: totalParadas,   desc: 'En el sistema' },
    { label: 'Rutas activas',       valor: rutasActivas,   desc: `De ${totalRutas} rutas totales` },
    { label: 'Rutas inactivas',     valor: rutasInactivas, desc: 'Desactivadas' },
    { label: 'Alertas activas',     valor: alertasActivas, desc: 'Revisión administrativa' },
    { label: 'Unidades',            valor: camionesConModelo,  desc: 'Ver y gestionar', link: '/admin/camiones' },
  ];

  return (
    <div className="admin-content db-root">

      {/* ── bienvenida ── */}
      <div className="dashboard-bienvenida">
        <img src={logo} alt="LagunaBus" className="dashboard-logo" />
        <div>
          <h2 className="dashboard-bienvenida-titulo">Panel Administrativo</h2>
          <p className="dashboard-bienvenida-sub">Torreón, Coahuila · {periodoLabel}</p>
        </div>
      </div>

      {/* ── tarjetas originales del sistema ── */}
      <div className="metrics-grid">
        {metricas.map(m => {
          const content = (
            <div key={m.label} className="metric-card">
              <div className="metric-label">{m.label}</div>
              <div className="metric-valor">{m.valor}</div>
              <div className="metric-desc">{m.desc}</div>
            </div>
          );
          return m.link ? <Link key={m.label} to={m.link} style={{ textDecoration: 'none' }}>{content}</Link> : content;
        })}
      </div>

      {/* ── sección de estadísticas avanzadas ── */}
      <div className="admin-panel" style={{ marginTop: 24 }}>
        <div className="admin-panel-header">
          <h2 className="admin-panel-titulo">Estadísticas de tus rutas</h2>
          <div className="db-filtros__toggle">
            <button
              className={`chip ${modo === 'mes' ? 'activo' : ''}`}
              onClick={() => setModo('mes')}
            >Por mes</button>
            <button
              className={`chip ${modo === 'general' ? 'activo' : ''}`}
              onClick={() => setModo('general')}
            >General</button>
          </div>
        </div>

        <div style={{ padding: '16px 20px' }}>
          {/* Filtros de período */}
          <div className="db-filtros-inline">
            {modo === 'mes' && (
              <div className="db-filtros__mes">
                <select
                  className="admin-select db-select"
                  value={mes}
                  onChange={e => setMes(Number(e.target.value))}
                >
                  {MESES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
                <select
                  className="admin-select db-select"
                  value={anio}
                  onChange={e => setAnio(Number(e.target.value))}
                >
                  {anioOpciones.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            )}

            <div className="db-filtros__acciones">
              <button className="btn-secondary db-btn-sm" onClick={() => cargar()} disabled={cargando}>
                {cargando ? 'Cargando…' : '↺ Actualizar'}
              </button>
              <button className="btn-secondary db-btn-sm" onClick={exportar} disabled={exportando || cargando}>
                {exportando ? 'Exportando…' : '↓ Exportar CSV'}
              </button>
            </div>
          </div>

          {error && (
            <div className="admin-alert-error" style={{ marginTop: 16 }}>{error}</div>
          )}

          {/* Gráficas */}
          {!cargando && (
            <>
              <div className="db-charts-row" style={{ marginTop: 20 }}>
                <GraficaDonut
                  titulo="Tipos de reporte"
                  pares={paresToTipo}
                />
                <GraficaDonut
                  titulo="Estado de reportes"
                  pares={paresToEstado}
                />
                <GraficaBarrasRutas rutas={resumen?.reportes?.porRuta ?? []} />
              </div>

              <div className="db-charts-row db-charts-row--full" style={{ marginTop: 16 }}>
                <GraficaLinea serie={serie} />
              </div>

              <div className="db-charts-row db-charts-row--full" style={{ marginTop: 16 }}>
                <TablaAlertasRecientes alertas={resumen?.alertas?.recientes ?? []} />
              </div>
            </>
          )}

          {cargando && (
            <div className="db-loading">
              <div className="spinner" />
              <span>Cargando estadísticas…</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
