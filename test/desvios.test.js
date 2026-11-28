import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearPayloadDesvio } from '../src/utils/desvios.js';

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

test('prepara el payload con motivo limpio, LineString y fechas ISO', () => {
  const payload = crearPayloadDesvio(datosDesvio());

  assert.equal(payload.motivo, 'Obras en la avenida');
  assert.deepEqual(payload.geometria_nueva, JSON.parse(geometriaValida));
  assert.equal(payload.fecha_inicio, new Date('2026-11-27T08:00').toISOString());
  assert.equal(payload.fecha_fin, new Date('2026-11-27T18:00').toISOString());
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
    geometria_nueva: JSON.stringify({
      type: 'LineString',
      coordinates: [[-103.45, 25.55], [181, 25.56]],
    }),
  })), /LineString/);
});
