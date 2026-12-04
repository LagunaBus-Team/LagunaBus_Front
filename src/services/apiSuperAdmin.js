const BASE = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1').replace(/\/+$/, '');

async function request(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' };
  const token = localStorage.getItem('lb_token');
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${BASE}/superadmin${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  const result = await response.json();

  if (!response.ok || result.ok !== true) {
    throw Object.assign(
      new Error(result.mensaje ?? `Error al gestionar usuarios (HTTP ${response.status}).`),
      { status: response.status },
    );
  }
  return result.data;
}

export const apiSuperAdmin = {
  async listar(options = {}) {
    const data = await request('/usuarios', options);
    if (!Array.isArray(data?.usuarios)) {
      throw new Error('La respuesta del backend para usuarios no tiene el formato esperado.');
    }
    return data.usuarios;
  },

  async crear(datos) {
    const data = await request('/usuarios', { method: 'POST', body: datos });
    if (!data?.usuario) throw new Error('La respuesta del backend para crear usuario no es válida.');
    return data.usuario;
  },

  async actualizar(id, datos) {
    const data = await request(`/usuarios/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: datos,
    });
    if (!data?.usuario) throw new Error('La respuesta del backend para actualizar usuario no es válida.');
    return data.usuario;
  },

  async cambiarEstado(id, estadoCuenta) {
    const data = await request(`/usuarios/${encodeURIComponent(id)}/estado`, {
      method: 'PATCH',
      body: { estado_cuenta: estadoCuenta },
    });
    if (!data?.usuario) throw new Error('La respuesta del backend para cambiar estado no es válida.');
    return data.usuario;
  },

  async eliminar(id) {
    return request(`/usuarios/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
