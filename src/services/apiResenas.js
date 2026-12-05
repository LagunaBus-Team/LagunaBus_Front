const BASE = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1').replace(/\/+$/, '');

function authHeaders() {
  const token = localStorage.getItem('lb_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...((options.body && !(options.body instanceof FormData)) ? { 'Content-Type': 'application/json' } : {}),
      ...authHeaders(),
      ...(options.headers ?? {}),
    },
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.ok !== true) {
    throw Object.assign(
      new Error(result.mensaje ?? `Error en la solicitud (HTTP ${response.status}).`),
      { status: response.status, errores: result.errores },
    );
  }
  return result.data;
}

export const apiResenas = {
  // ruta_id opcional: sin él trae todas (uso admin), con él solo las de la ruta
  listar: (rutaId) =>
    request(`/resenas${rutaId ? `?ruta_id=${encodeURIComponent(rutaId)}` : ''}`),

  crear: (rutaId, calificacion, comentario) =>
    request('/resenas', {
      method: 'POST',
      body: JSON.stringify({ ruta_id: rutaId, calificacion, comentario }),
    }),

  eliminar: (resenaId) =>
    request(`/resenas/${resenaId}`, { method: 'DELETE' }),
};
