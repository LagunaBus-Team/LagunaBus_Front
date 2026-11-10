const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });

  const json = await res.json();

  if (!res.ok) {
    throw Object.assign(new Error(json.mensaje ?? 'Error en la solicitud.'), { status: res.status });
  }

  return json.data;
}

export const apiAuth = {
  login: (credenciales) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(credenciales) }),

  registro: (datos) =>
    request('/auth/registro', { method: 'POST', body: JSON.stringify(datos) }),

  verificar: (token) =>
    request('/auth/verificar', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  logout: (token) =>
    request('/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }),
};
