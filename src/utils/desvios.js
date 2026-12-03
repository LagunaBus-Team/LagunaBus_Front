function coordenadaValida(punto) {
  return Array.isArray(punto)
    && punto.length === 2
    && Number.isFinite(punto[0])
    && Number.isFinite(punto[1])
    && punto[0] >= -180
    && punto[0] <= 180
    && punto[1] >= -90
    && punto[1] <= 90;
}

function geometriaDeParadas(paradas) {
  if (!Array.isArray(paradas)) return null;
  const coordinates = paradas
    .map((parada, indice) => ({
      orden: parada.orden != null && Number.isFinite(Number(parada.orden))
        ? Number(parada.orden)
        : indice,
      indice,
      coordenada: parada.longitud != null && parada.latitud != null
        ? [Number(parada.longitud), Number(parada.latitud)]
        : null,
    }))
    .filter(({ coordenada }) => coordenadaValida(coordenada))
    .sort((a, b) => a.orden - b.orden || a.indice - b.indice)
    .map(({ coordenada }) => coordenada);

  return coordinates.length >= 2 ? { type: 'LineString', coordinates } : null;
}

function parsearGeometria(texto) {
  let geometria = texto;
  if (typeof texto === 'string') {
    try {
      geometria = JSON.parse(texto);
    } catch {
      throw new Error('La geometría alterna debe ser JSON válido.');
    }
  }

  if (geometria?.type !== 'LineString'
    || !Array.isArray(geometria.coordinates)
    || geometria.coordinates.length < 2
    || !geometria.coordinates.every(coordenadaValida)) {
    throw new Error('La geometría alterna debe ser un LineString con al menos dos coordenadas [longitud, latitud].');
  }

  return geometria;
}

function parsearFechaLocal(valor, etiqueta) {
  if (!valor) throw new Error(`Indica la fecha de ${etiqueta} del desvío.`);
  const fecha = new Date(valor);
  if (!Number.isFinite(fecha.getTime())) {
    throw new Error(`La fecha de ${etiqueta} del desvío no es válida.`);
  }
  return fecha;
}

export function obtenerGeometriaVigente(ruta, paradas = []) {
  const geometriaGuardada = ruta?.geometria_actual ?? ruta?.geometria_original ?? null;
  const geometriaBase = geometriaDeParadas(paradas) ?? geometriaGuardada;
  const geometriaDesvioOriginal = ruta?.desvio_temporal?.geometria_nueva ?? null;
  const tieneDesvio = Boolean(geometriaDesvioOriginal);

  return {
    geometria: tieneDesvio ? geometriaDesvioOriginal : geometriaBase,
    geometriaBase: tieneDesvio ? geometriaBase : null,
    tieneDesvio,
  };
}

export function crearPayloadDesvio({ motivo, geometria_nueva, fecha_inicio, fecha_fin }) {
  const motivoNormalizado = motivo.trim();
  if (!motivoNormalizado) throw new Error('Indica el motivo del desvío.');

  const inicio = parsearFechaLocal(fecha_inicio, 'inicio');
  const fin = parsearFechaLocal(fecha_fin, 'fin');
  if (fin <= inicio) throw new Error('La fecha de fin debe ser posterior a la fecha de inicio.');

  return {
    motivo: motivoNormalizado,
    geometria_nueva: parsearGeometria(geometria_nueva),
    fecha_inicio: inicio.toISOString(),
    fecha_fin: fin.toISOString(),
  };
}
