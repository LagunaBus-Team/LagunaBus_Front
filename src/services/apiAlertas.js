const BASE = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1').replace(/\/+$/, '');

async function request(path, { method = 'GET', body, signal, query } = {}) {
  const url = new URL(`${BASE}${path}`);
  const headers = { Accept: 'application/json' };
  const token = localStorage.getItem('lb_token');

  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  if (query?.estado) url.searchParams.set('estado', query.estado);
  if (query?.rutaId) url.searchParams.set('ruta_id', query.rutaId);

  const response = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  const result = await response.json();

  if (!response.ok || result.ok !== true) {
    throw Object.assign(
      new Error(result.mensaje ?? `Error al consultar alertas (HTTP ${response.status}).`),
      { status: response.status }
    );
  }

  return result.data;
}

export const apiAlertas = {
  async listar(options = {}) {
    const alertas = await request('/alertas', options);
    if (!Array.isArray(alertas)) {
      throw new Error('La respuesta del backend para alertas no tiene el formato esperado.');
    }
    return alertas;
  },

  actualizarEstado(id, estado) {
    return request(`/alertas/${encodeURIComponent(id)}/estado`, {
      method: 'PATCH',
      body: { estado },
    });
  },
};