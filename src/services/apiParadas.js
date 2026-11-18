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

export const apiParadas = {
  listar: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.activo !== undefined) qs.set('activo', params.activo);
    if (params.busqueda) qs.set('busqueda', params.busqueda);
    return request(`/paradas${qs.size ? `?${qs}` : ''}`);
  },
  obtener:    (id)       => request(`/paradas/${id}`),
  crear:      (datos)    => request('/paradas', { method: 'POST', body: JSON.stringify(datos) }),
  actualizar: (id, datos)=> request(`/paradas/${id}`, { method: 'PUT', body: JSON.stringify(datos) }),
  desactivar: (id)       => request(`/paradas/${id}/desactivar`, { method: 'PATCH' }),
  activar:    (id)       => request(`/paradas/${id}/activar`,    { method: 'PATCH' }),
  eliminar:   (id)       => request(`/paradas/${id}`, { method: 'DELETE' }),
};
