const BASE = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1').replace(/\/+$/, '');

function qs(params = {}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') q.set(k, v);
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

async function request(path, signal) {
  const headers = { Accept: 'application/json' };
  const token = localStorage.getItem('lb_token');
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}/admin/estadisticas${path}`, { headers, signal });
  const json = await res.json();
  if (!res.ok || json.ok !== true) {
    throw Object.assign(new Error(json.mensaje ?? `Error HTTP ${res.status}`), { status: res.status });
  }
  return json.data;
}

async function descargarCSV({ fechaInicio, fechaFin } = {}) {
  const headers = { Authorization: `Bearer ${localStorage.getItem('lb_token')}` };
  const url = `${BASE}/admin/estadisticas/exportar${qs({ formato: 'csv', fecha_inicio: fechaInicio, fecha_fin: fechaFin })}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`Error al exportar (HTTP ${res.status}).`);
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') ?? '';
  const nombre = disposition.match(/filename="([^"]+)"/)?.[1] ?? 'reportes.csv';
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: nombre });
  a.click();
  URL.revokeObjectURL(a.href);
}

export const apiEstadisticasAdmin = {
  resumen({ fechaInicio, fechaFin } = {}, signal) {
    return request(`/resumen${qs({ fecha_inicio: fechaInicio, fecha_fin: fechaFin })}`, signal);
  },
  serie({ fechaInicio, fechaFin } = {}, signal) {
    return request(`/serie${qs({ fecha_inicio: fechaInicio, fecha_fin: fechaFin })}`, signal);
  },
  exportarCSV(filtros) { return descargarCSV(filtros); },
};
