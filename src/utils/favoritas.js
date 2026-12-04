const FAVORITAS_PREFIX = 'lb_rutas_favoritas:';

function obtenerClave(usuario) {
  const identidad = String(usuario?.correo ?? usuario?.id ?? '').trim().toLocaleLowerCase('es');
  return identidad ? `${FAVORITAS_PREFIX}${encodeURIComponent(identidad)}` : null;
}

export function obtenerRutasFavoritas(usuario) {
  const clave = obtenerClave(usuario);
  if (!clave) return [];

  try {
    const favoritas = JSON.parse(localStorage.getItem(clave) ?? '[]');
    return Array.isArray(favoritas) ? favoritas.map(String) : [];
  } catch {
    return [];
  }
}

export function alternarRutaFavorita(usuario, rutaId) {
  const clave = obtenerClave(usuario);
  if (!clave || rutaId == null) return [];

  const id = String(rutaId);
  const actuales = obtenerRutasFavoritas(usuario);
  const siguientes = actuales.includes(id)
    ? actuales.filter((favorita) => favorita !== id)
    : [...actuales, id];

  localStorage.setItem(clave, JSON.stringify(siguientes));
  return siguientes;
}
