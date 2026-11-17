const API_URL = import.meta.env.VITE_API_URL;
const RUTAS_PATH = '/api/v1/rutas';

function getRutasUrl(id) {
  if (!API_URL) {
    throw new Error('Configura VITE_API_URL con la URL base del backend.');
  }

  const baseUrl = API_URL.replace(/\/+$/, '');
  return `${baseUrl}${RUTAS_PATH}${id ? `/${encodeURIComponent(id)}` : ''}`;
}

function validarRuta(ruta) {
  if (!ruta || typeof ruta !== 'object' || Array.isArray(ruta)
    || typeof ruta.id !== 'string' || typeof ruta.nombre !== 'string') {
    throw new Error('La respuesta del backend para la ruta no tiene el formato esperado.');
  }
  return ruta;
}

async function request(id, { method = 'GET', body, signal, query } = {}) {
  const headers = { Accept: 'application/json' };
  const token = localStorage.getItem('lb_token');
  const url = new URL(getRutasUrl(id));

  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  if (query?.activo !== undefined) url.searchParams.set('activo', String(query.activo));

  const response = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  const result = await response.json();

  if (!response.ok || result.ok !== true) {
    throw new Error(result.mensaje ?? `Error al consultar rutas (HTTP ${response.status}).`);
  }

  return result.data;
}

export const apiRutas = {
  async listar({ activo, ...options } = {}) {
    const rutas = await request('', { ...options, query: { activo } });
    if (!Array.isArray(rutas)) {
      throw new Error('La respuesta del backend para rutas no tiene el formato esperado.');
    }
    return rutas.map(validarRuta);
  },

  async buscarPorId(id, options) {
    return validarRuta(await request(id, options));
  },

  async crear(datos) {
    return validarRuta(await request('', { method: 'POST', body: datos }));
  },

  async actualizar(id, datos) {
    return validarRuta(await request(id, { method: 'PATCH', body: datos }));
  },

  async eliminar(id) {
    return validarRuta(await request(id, { method: 'DELETE' }));
  },
};
