const API_URL = import.meta.env.VITE_API_URL;
const RUTAS_PATH = '/api/v1/rutas';

function getRutasUrl(id, subpath) {
  if (!API_URL) {
    throw new Error('Configura VITE_API_URL con la URL base del backend.');
  }

  const baseUrl = API_URL.replace(/\/+$/, '');
  const rutaUrl = `${baseUrl}${RUTAS_PATH}${id ? `/${encodeURIComponent(id)}` : ''}`;
  return subpath ? `${rutaUrl}/${subpath}` : rutaUrl;
}

function validarDesvio(desvio) {
  const geometria = desvio?.geometria_nueva;
  if (!desvio || typeof desvio !== 'object'
    || typeof desvio.id !== 'string'
    || typeof desvio.motivo !== 'string'
    || !desvio.motivo.trim()
    || typeof desvio.fecha_inicio !== 'string'
    || typeof desvio.fecha_fin !== 'string'
    || !Number.isFinite(Date.parse(desvio.fecha_inicio))
    || !Number.isFinite(Date.parse(desvio.fecha_fin))
    || geometria?.type !== 'LineString'
    || !Array.isArray(geometria.coordinates)
    || geometria.coordinates.length < 2) {
    throw new Error('La respuesta del backend para el desvío no tiene el formato esperado.');
  }
  return desvio;
}

function validarRuta(ruta) {
  if (!ruta || typeof ruta !== 'object' || Array.isArray(ruta)
    || typeof ruta.id !== 'string' || typeof ruta.nombre !== 'string') {
    throw new Error('La respuesta del backend para la ruta no tiene el formato esperado.');
  }
  if (ruta.desvio_temporal != null) validarDesvio(ruta.desvio_temporal);
  return ruta;
}

async function request(id, { method = 'GET', body, signal, query, subpath } = {}) {
  const headers = { Accept: 'application/json' };
  const token = localStorage.getItem('lb_token');
  const url = new URL(getRutasUrl(id, subpath));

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

  async registrarDesvio(id, datos) {
    return validarDesvio(await request(id, {
      subpath: 'desvios',
      method: 'POST',
      body: datos,
    }));
  },
};
