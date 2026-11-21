const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';

function getToken() {
  return localStorage.getItem('lb_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  });
  const json = await res.json();
  if (!res.ok) throw Object.assign(new Error(json.mensaje ?? 'Error en la solicitud.'), { status: res.status });
  return json.data;
}

export const apiRouteStops = {
  paradasDeRuta: (rutaId, { signal } = {}) =>
    request(`/rutas/${rutaId}/paradas`, { signal }),

  rutasDeParada: (paradaId) =>
    request(`/paradas/${paradaId}/rutas`),

  asignar: (rutaId, { parada_id, sentido = 'ida', orden }) =>
    request(`/rutas/${rutaId}/paradas`, {
      method: 'POST',
      body: JSON.stringify({ parada_id, sentido, orden }),
    }),

  quitar: (rutaId, paradaId, sentido) => {
    const qs = sentido ? `?sentido=${encodeURIComponent(sentido)}` : '';
    return request(`/rutas/${rutaId}/paradas/${paradaId}${qs}`, { method: 'DELETE' });
  },

  reordenar: (rutaId, sentido, paradas) =>
    request(`/rutas/${rutaId}/paradas/orden`, {
      method: 'PUT',
      body: JSON.stringify({ sentido, paradas }),
    }),
};
