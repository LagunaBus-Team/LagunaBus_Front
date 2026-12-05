const BASE = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1').replace(/\/+$/, '');

async function request(path, opciones = {}) {
  const { signal } = opciones;
  const headers = { Accept: 'application/json' };
  const token = localStorage.getItem('lb_token');
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${BASE}/estadisticas${path}`, { headers, signal });

  if (!response.ok) {
    let mensaje = `Error al obtener estadísticas (HTTP ${response.status}).`;
    try {
      const result = await response.json();
      if (result?.mensaje) mensaje = result.mensaje;
    } catch (_) {}
    throw Object.assign(new Error(mensaje), { status: response.status });
  }

  const result = await response.json();
  if (result.ok !== true) {
    throw new Error(result.mensaje ?? 'Respuesta inesperada del servidor.');
  }
  return result.data;
}

async function descargarCSV(path) {
  const headers = { Accept: 'text/csv' };
  const token = localStorage.getItem('lb_token');
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${BASE}/estadisticas${path}`, { headers });
  if (!response.ok) throw new Error(`Error al exportar (HTTP ${response.status}).`);

  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const nombreMatch = disposition.match(/filename="([^"]+)"/);
  const nombre = nombreMatch?.[1] ?? 'exportacion.csv';

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

function construirQuery(params = {}) {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      q.set(key, value);
    }
  }
  const str = q.toString();
  return str ? `?${str}` : '';
}

export const apiEstadisticas = {
  resumen({ fechaInicio, fechaFin } = {}, signal) {
    return request(`/resumen${construirQuery({ fecha_inicio: fechaInicio, fecha_fin: fechaFin })}`, { signal });
  },

  porMes({ anio, mes } = {}, signal) {
    return request(`/por-mes${construirQuery({ anio, mes })}`, { signal });
  },

  usuarios({ fechaInicio, fechaFin, estado, limite, offset } = {}, signal) {
    return request(`/usuarios${construirQuery({ fecha_inicio: fechaInicio, fecha_fin: fechaFin, estado, limite, offset })}`, { signal });
  },

  reportes({ fechaInicio, fechaFin, tipo, estado, limite, offset } = {}, signal) {
    return request(`/reportes${construirQuery({ fecha_inicio: fechaInicio, fecha_fin: fechaFin, tipo, estado, limite, offset })}`, { signal });
  },

  rutas({ fechaInicio, fechaFin, activo, limite, offset } = {}, signal) {
    return request(`/rutas${construirQuery({ fecha_inicio: fechaInicio, fecha_fin: fechaFin, activo, limite, offset })}`, { signal });
  },

  exportarCSV({ tipo, fechaInicio, fechaFin, estado, activo } = {}) {
    return descargarCSV(`/exportar${construirQuery({ tipo, formato: 'csv', fecha_inicio: fechaInicio, fecha_fin: fechaFin, estado, activo })}`);
  },
};
