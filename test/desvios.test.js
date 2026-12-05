import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearPayloadDesvio, obtenerGeometriaVigente } from '../src/utils/desvios.js';

const geometriaValida = JSON.stringify({
  type: 'LineString',
  coordinates: [[-103.45, 25.55], [-103.44, 25.56]],
});

function datosDesvio(overrides = {}) {
  return {
    motivo: '  Obras en la avenida  ',
    geometria_nueva: geometriaValida,
    fecha_inicio: '2026-11-27T08:00',
    fecha_fin: '2026-11-27T18:00',
    ...overrides,
  };
}

test('la vista del mapa usa la geometría actual cuando no hay desvío', () => {
  const original = { type: 'LineString', coordinates: [[-103.45, 25.55], [-103.44, 25.56]] };
  const actual = { type: 'LineString', coordinates: [[-103.46, 25.54], [-103.43, 25.57]] };

  assert.deepEqual(obtenerGeometriaVigente({
    geometria_original: original,
    geometria_actual: actual,
    desvio_temporal: null,
  }), {
    geometria: actual,
    geometriaBase: null,
    tieneDesvio: false,
  });
});

test('la vista del mapa prioriza el desvío vigente y conserva la ruta base', () => {
  const original = { type: 'LineString', coordinates: [[-103.45, 25.55], [-103.44, 25.56]] };
  const alterna = { type: 'LineString', coordinates: [[-103.46, 25.54], [-103.43, 25.57]] };

  assert.deepEqual(obtenerGeometriaVigente({
    geometria_original: original,
    geometria_actual: null,
    desvio_temporal: { geometria_nueva: alterna },
  }), {
    geometria: alterna,
    geometriaBase: original,
    tieneDesvio: true,
  });
});

test('la vista del mapa mantiene separado el desvío y construye la base con las paradas', () => {
  const base = { type: 'LineString', coordinates: [[0, 0], [10, 0], [20, 0], [30, 0]] };
  const desvio = { type: 'LineString', coordinates: [[10, 0], [15, 1], [20, 0]] };
  const paradas = [
    { orden: 2, longitud: 14, latitud: 2 },
    { orden: 1, longitud: 12, latitud: 1 },
  ];

  const vista = obtenerGeometriaVigente({
    geometria_original: base,
    desvio_temporal: { geometria_nueva: desvio },
  }, paradas);

  assert.deepEqual(vista.geometria, desvio);
  assert.deepEqual(vista.geometriaBase.coordinates, [[12, 1], [14, 2]]);
  assert.equal(vista.tieneDesvio, true);
});

test('la vista del mapa no modifica el orden original de los puntos del desvío', () => {
  const base = { type: 'LineString', coordinates: [[0, 0], [10, 0], [20, 0], [30, 0]] };
  const desvio = { type: 'LineString', coordinates: [[20, 0], [15, 1], [10, 0]] };

  const vista = obtenerGeometriaVigente({
    geometria_original: base,
    desvio_temporal: { geometria_nueva: desvio },
  });

  assert.deepEqual(vista.geometria, desvio);
  assert.deepEqual(vista.geometriaBase, base);
});

test('la vista del mapa permanece vacía si la ruta no tiene geometría', () => {
  assert.deepEqual(obtenerGeometriaVigente(null), {
    geometria: null,
    geometriaBase: null,
    tieneDesvio: false,
  });
});

test('prepara el payload con motivo limpio, LineString y fechas ISO', () => {
  const payload = crearPayloadDesvio(datosDesvio());

  assert.equal(payload.motivo, 'Obras en la avenida');
  assert.deepEqual(payload.geometria_nueva, JSON.parse(geometriaValida));
  assert.equal(payload.fecha_inicio, new Date('2026-11-27T08:00').toISOString());
  assert.equal(payload.fecha_fin, new Date('2026-11-27T18:00').toISOString());
});

test('acepta la geometría LineString como objeto para el editor del mapa', () => {
  const geometria = JSON.parse(geometriaValida);
  const payload = crearPayloadDesvio(datosDesvio({ geometria_nueva: geometria }));

  assert.deepEqual(payload.geometria_nueva, geometria);
});

test('rechaza motivo vacío y fechas no válidas o fuera de orden', () => {
  assert.throws(() => crearPayloadDesvio(datosDesvio({ motivo: '   ' })), /motivo/);
  assert.throws(() => crearPayloadDesvio(datosDesvio({ fecha_inicio: '' })), /inicio/);
  assert.throws(() => crearPayloadDesvio(datosDesvio({
    fecha_fin: '2026-11-27T08:00',
  })), /posterior/);
});

test('rechaza geometría inválida y coordenadas fuera de rango', () => {
  assert.throws(() => crearPayloadDesvio(datosDesvio({ geometria_nueva: '{' })), /JSON válido/);
  assert.throws(() => crearPayloadDesvio(datosDesvio({
    geometria_nueva: { type: 'LineString', coordinates: [[-103.45, 25.55]] },
  })), /LineString/);
  assert.throws(() => crearPayloadDesvio(datosDesvio({
    geometria_nueva: JSON.stringify({
      type: 'LineString',
      coordinates: [[-103.45, 25.55], [181, 25.56]],
    }),
  })), /LineString/);
});
