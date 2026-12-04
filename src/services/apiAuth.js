const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';
const API_ORIGEN = new URL(BASE, window.location.origin).origin;

async function request(path, options = {}) {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const json = await res.json().catch(() => ({}));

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

  actualizarPerfil: (nombreUsuario) =>
    request('/auth/perfil', {
      method: 'PATCH',
      body: JSON.stringify({ usuario: nombreUsuario }),
      headers: { Authorization: `Bearer ${localStorage.getItem('lb_token')}` },
    }),

  actualizarFoto: (foto) => {
    const datos = new FormData();
    datos.append('foto', foto);
    return request('/auth/perfil/foto', {
      method: 'POST',
      body: datos,
      headers: { Authorization: `Bearer ${localStorage.getItem('lb_token')}` },
    });
  },

  resolverFoto: (ruta) => {
    if (!ruta) return '';
    if (/^(https?:|blob:|data:)/i.test(ruta)) return ruta;
    return new URL(ruta, API_ORIGEN).href;
  },

  // Password reset
  solicitarReset: (correo) =>
    request('/auth/reset/solicitar', { method: 'POST', body: JSON.stringify({ correo }) }),

  confirmarReset: (nuevaContrasena, accessToken) =>
    request('/auth/reset/confirmar', { method: 'POST', body: JSON.stringify({ nuevaContrasena, accessToken }) }),

  // MFA
  mfaFactores: () =>
    request('/auth/mfa/factores', { headers: { Authorization: `Bearer ${localStorage.getItem('lb_token')}` } }),

  mfaIniciar: () =>
    request('/auth/mfa/iniciar', { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('lb_token')}` } }),

  mfaVerificarEnrolamiento: (factorId, codigo) =>
    request('/auth/mfa/verificar-enrolamiento', {
      method: 'POST',
      body: JSON.stringify({ factorId, codigo }),
      headers: { Authorization: `Bearer ${localStorage.getItem('lb_token')}` },
    }),

  mfaDesactivar: (factorId) =>
    request('/auth/mfa/desactivar', {
      method: 'DELETE',
      body: JSON.stringify({ factorId }),
      headers: { Authorization: `Bearer ${localStorage.getItem('lb_token')}` },
    }),

  mfaVerificarLogin: (accessToken, factorId, codigo) =>
    request('/auth/mfa/verificar-login', {
      method: 'POST',
      body: JSON.stringify({ accessToken, factorId, codigo }),
    }),
};
