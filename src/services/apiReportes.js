const BASE = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1').replace(/\/+$/, '');

export async function crearReporte(datos) {
  const token = localStorage.getItem('lb_token');
  const response = await fetch(`${BASE}/reportes`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(datos),
  });

  const result = await response.json();
  if (!response.ok || result.ok !== true) {
    throw Object.assign(
      new Error(result.mensaje ?? `No se pudo enviar el reporte (HTTP ${response.status}).`),
      { status: response.status }
    );
  }
  return result.data;
}
