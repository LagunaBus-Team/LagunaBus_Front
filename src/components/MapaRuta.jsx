import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Polyline, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const TORREON = [25.5428, -103.4068];
const OSRM_ROUTE_URL = 'https://router.project-osrm.org/route/v1/driving';
const COLORES_PARADAS = ['#F9A825', '#6A1B9A', '#00838F', '#EF6C00', '#3949AB', '#D81B60'];
const cacheRutas = new Map();

function coordenadaValida([latitud, longitud]) {
  return Number.isFinite(latitud)
    && Number.isFinite(longitud)
    && latitud >= -90
    && latitud <= 90
    && longitud >= -180
    && longitud <= 180;
}

export function geometriaAPuntos(geometria) {
  if (geometria?.type !== 'LineString' || !Array.isArray(geometria.coordinates)) return [];
  return geometria.coordinates
    .map(([longitud, latitud]) => [Number(latitud), Number(longitud)])
    .filter(coordenadaValida);
}

export function puntosALinea(puntos) {
  const coordenadas = puntos
    .filter(coordenadaValida)
    .map(([latitud, longitud]) => [
      Number(longitud.toFixed(6)),
      Number(latitud.toFixed(6)),
    ]);
  return coordenadas.length ? { type: 'LineString', coordinates: coordenadas } : null;
}

function AjustarVista({ puntos, clave }) {
  const map = useMap();
  useEffect(() => {
    if (!puntos.length) return;
    if (puntos.length === 1) { map.setView(puntos[0], 15, { animate: false }); return; }
    map.fitBounds(L.latLngBounds(puntos), { padding: [40, 40], animate: false });
  }, [clave, map]);
  return null;
}

function SeleccionarPunto({ onSeleccionar }) {
  useMapEvents({
    click: (evento) => onSeleccionar({ latitud: evento.latlng.lat, longitud: evento.latlng.lng }),
  });
  return null;
}

function EditarGeometria({ geometria, extremosFijos, onCambiarGeometria }) {
  useMapEvents({
    click: (evento) => {
      const punto = [evento.latlng.lat, evento.latlng.lng];
      const puntos = geometriaAPuntos(geometria);
      if (extremosFijos?.length === 2) {
        const intermedios = puntos.length > 2 ? puntos.slice(1, -1) : [];
        onCambiarGeometria(puntosALinea([extremosFijos[0], ...intermedios, punto, extremosFijos[1]]));
        return;
      }
      if (extremosFijos?.length === 1) {
        const intermedios = puntos.length > 1 ? puntos.slice(1) : [];
        onCambiarGeometria(puntosALinea([extremosFijos[0], ...intermedios, punto]));
        return;
      }
      onCambiarGeometria(puntosALinea([...puntos, punto]));
    },
  });
  return null;
}

function useRutaPorCalles(linea, habilitada = true) {
  const claveRuta = useMemo(
    () => linea.map(([lat, lon]) => `${Number(lat).toFixed(6)},${Number(lon).toFixed(6)}`).join('|'),
    [linea]
  );
  const coordenadasOsrm = useMemo(
    () => linea.map(([lat, lon]) => `${Number(lon).toFixed(6)},${Number(lat).toFixed(6)}`).join(';'),
    [linea]
  );
  const radiusesOsrm = useMemo(() => linea.map(() => '75').join(';'), [linea]);
  const tieneTrayecto = habilitada && linea.length >= 2;
  const [rutaCalculada, setRutaCalculada] = useState({
    clave: '', posiciones: [], cargando: false, error: false,
  });

  useEffect(() => {
    if (!tieneTrayecto) {
      setRutaCalculada({ clave: claveRuta, posiciones: [], cargando: false, error: false });
      return undefined;
    }

    const controller = new AbortController();
    setRutaCalculada({ clave: claveRuta, posiciones: [], cargando: true, error: false });
    const url = `${OSRM_ROUTE_URL}/${coordenadasOsrm}?overview=full&geometries=geojson&steps=false&radiuses=${radiusesOsrm}`;
    let solicitud = cacheRutas.get(claveRuta);

    if (!solicitud) {
      solicitud = fetch(url, { headers: { Accept: 'application/json' } })
        .then(response => {
          if (!response.ok) throw new Error('No se pudo calcular el recorrido.');
          return response.json();
        })
        .then(data => {
          const coordenadas = data?.routes?.[0]?.geometry?.coordinates;
          if (data.code !== 'Ok' || !Array.isArray(coordenadas)) {
            throw new Error('El servicio no devolvió una geometría válida.');
          }
          const posiciones = coordenadas
            .map(([lon, lat]) => [Number(lat), Number(lon)])
            .filter(coordenadaValida);
          if (posiciones.length < 2) throw new Error('El recorrido no tiene suficientes puntos.');
          return posiciones;
        })
        .catch(error => {
          cacheRutas.delete(claveRuta);
          throw error;
        });
      cacheRutas.set(claveRuta, solicitud);
    }

    solicitud
      .then(posiciones => {
        if (!controller.signal.aborted) {
          setRutaCalculada({ clave: claveRuta, posiciones, cargando: false, error: false });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setRutaCalculada({ clave: claveRuta, posiciones: [], cargando: false, error: true });
        }
      });

    return () => controller.abort();
  }, [claveRuta, coordenadasOsrm, radiusesOsrm, tieneTrayecto]);

  const rutaActual = rutaCalculada.clave === claveRuta;
  const usaRutaPorCalles = habilitada && rutaActual && rutaCalculada.posiciones.length >= 2;
  return {
    lineaDibujada: usaRutaPorCalles ? rutaCalculada.posiciones : linea,
    cargando: tieneTrayecto && (!rutaActual || rutaCalculada.cargando),
    error: tieneTrayecto && rutaActual && rutaCalculada.error,
  };
}

function colorParada(indice, total) {
  if (indice === 0) return '#C4103F';
  if (indice === total - 1) return '#2E7D32';
  return COLORES_PARADAS[(indice - 1) % COLORES_PARADAS.length];
}

export default function MapaRuta({
  paradas = [],
  geometria = undefined,
  geometriaBase = undefined,
  colorLinea = '#1F4E8C',
  altura = 320,
  puntoSeleccionado = null,
  extremosFijos = null,
  trazarPorCalles = false,
  trazarBasePorCalles = false,
  onSeleccionar = null,
  onSeleccionarParada = null,
  onCambiarGeometria = null,
  paradaInicioSeleccionada = null,
  paradaFinSeleccionada = null,
  etiquetaMapa = null,
  mostrarLeyenda = false,
}) {
  const conCoords = useMemo(
    () => paradas.filter(p => Number.isFinite(Number(p.latitud)) && Number.isFinite(Number(p.longitud))),
    [paradas]
  );
  const linea = useMemo(
    () => (geometria !== undefined
      ? geometriaAPuntos(geometria)
      : conCoords.map(p => [Number(p.latitud), Number(p.longitud)])),
    [conCoords, geometria]
  );
  const lineaBase = useMemo(() => geometriaAPuntos(geometriaBase), [geometriaBase]);
  const rutaPrincipal = useRutaPorCalles(linea, geometria === undefined || trazarPorCalles);
  const rutaBase = useRutaPorCalles(lineaBase, trazarBasePorCalles);
  const lineaDibujada = rutaPrincipal.lineaDibujada;
  const lineaBaseDibujada = rutaBase.lineaDibujada;
  const centro = linea[0] ?? lineaBase[0] ?? puntoSeleccionado ?? TORREON;
  const puntosVista = [
    ...lineaDibujada,
    ...lineaBaseDibujada,
    ...conCoords.map(p => [Number(p.latitud), Number(p.longitud)]),
    ...(puntoSeleccionado ? [puntoSeleccionado] : []),
  ];
  const claveVista = [
    linea.map(punto => punto.join(',')).join('|'),
    lineaBase.map(punto => punto.join(',')).join('|'),
    rutaPrincipal.lineaDibujada.length,
    rutaBase.lineaDibujada.length,
    puntoSeleccionado?.join(',') ?? '',
  ].join(':');
  const editando = Boolean(onCambiarGeometria);
  const claseMapa = `mapa-ruta${onSeleccionar || editando ? ' mapa-ruta--seleccion' : ''}`;
  const etiqueta = etiquetaMapa ?? (editando
    ? 'Mapa para seleccionar el trayecto'
    : onSeleccionar
      ? 'Mapa para seleccionar la ubicación de la parada'
      : 'Mapa del trayecto de la ruta');

  return (
    <MapContainer
      className={claseMapa}
      center={centro}
      zoom={onSeleccionar || editando ? 15 : 13}
      style={{ height: altura, width: '100%' }}
      scrollWheelZoom
      zoomAnimation={false}
      aria-label={etiqueta}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &middot; <a href="https://project-osrm.org/">OSRM</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <AjustarVista puntos={puntosVista} clave={claveVista} />
      {onSeleccionar && <SeleccionarPunto onSeleccionar={onSeleccionar} />}
      {editando && (
        <EditarGeometria
          geometria={geometria}
          extremosFijos={extremosFijos}
          onCambiarGeometria={onCambiarGeometria}
        />
      )}

      {lineaBaseDibujada.length >= 2 && (
        <Polyline
          positions={lineaBaseDibujada}
          color="#64748B"
          weight={3}
          opacity={0.65}
          dashArray="8 8"
        />
      )}

      {lineaDibujada.length >= 2 && (
        <Polyline
          key={`trayecto-${colorLinea}`}
          positions={lineaDibujada}
          pathOptions={{ color: colorLinea, weight: 4, opacity: 0.9 }}
        />
      )}

      {(rutaPrincipal.cargando || rutaPrincipal.error) && (
        <div className="mapa-ruta__estado" role="status" aria-live="polite">
          {rutaPrincipal.cargando ? 'Trazando ruta por calles…' : 'Mostrando conexión directa entre los puntos seleccionados.'}
        </div>
      )}

      {mostrarLeyenda && lineaBaseDibujada.length >= 2 && lineaDibujada.length >= 2 && (
        <div className="mapa-ruta__leyenda" aria-label="Leyenda del trayecto">
          <span><i style={{ background: colorLinea }} /> Desvío vigente</span>
          <span><i className="mapa-ruta__leyenda-base" /> Ruta base</span>
        </div>
      )}

      {puntoSeleccionado && (
        <CircleMarker
          center={puntoSeleccionado}
          radius={8}
          pathOptions={{ color: '#fff', fillColor: '#C4103F', fillOpacity: 1, weight: 2 }}
        >
          <Popup>
            <strong>Parada seleccionada</strong><br />
            <span style={{ fontSize: '0.72rem', fontFamily: 'monospace' }}>
              {Number(puntoSeleccionado[0]).toFixed(6)}, {Number(puntoSeleccionado[1]).toFixed(6)}
            </span>
          </Popup>
        </CircleMarker>
      )}

      {editando && linea.map((posicion, indice) => (
        <CircleMarker
          key={`punto-${indice}`}
          center={posicion}
          radius={5}
          pathOptions={{ color: '#fff', fillColor: colorLinea, fillOpacity: 1, weight: 2 }}
        >
          <Popup>
            <strong>Punto {indice + 1} del trayecto</strong><br />
            <span style={{ fontSize: '0.72rem', fontFamily: 'monospace' }}>
              {posicion[0].toFixed(6)}, {posicion[1].toFixed(6)}
            </span>
          </Popup>
        </CircleMarker>
      ))}

      {conCoords.map((p, i) => {
        const claveParada = p.claveDesvio ?? p.id ?? i;
        const esInicioSeleccionado = claveParada === paradaInicioSeleccionada;
        const esFinSeleccionado = claveParada === paradaFinSeleccionada;
        const color = esInicioSeleccionado
          ? '#00838F'
          : esFinSeleccionado
            ? '#C4103F'
            : colorParada(i, conCoords.length);
        const esOrigen = i === 0;
        const esDestino = i === conCoords.length - 1;
        return (
          <CircleMarker
            key={p.claveDesvio ?? p.id ?? i}
            center={[Number(p.latitud), Number(p.longitud)]}
            radius={esInicioSeleccionado || esFinSeleccionado ? 9 : 6}
            bubblingMouseEvents={!onSeleccionarParada}
            pathOptions={{ color: '#fff', fillColor: color, fillOpacity: 1, weight: esInicioSeleccionado || esFinSeleccionado ? 3 : 2 }}
            eventHandlers={onSeleccionarParada
              ? {
                click: (evento) => {
                  L.DomEvent.stopPropagation(evento.originalEvent);
                  onSeleccionarParada(p);
                },
              }
              : undefined}
          >
            <Popup>
              <strong>{p.nombre}</strong><br />
              {onSeleccionarParada && <span>Haz clic para elegir esta parada</span>}
              {onSeleccionarParada && <br />}
              <span style={{ fontSize: '0.75rem', color: '#666' }}>
                {esOrigen ? 'Origen' : esDestino ? 'Destino' : `Parada ${p.orden ?? i + 1}`}
              </span><br />
              <span style={{ fontSize: '0.72rem', fontFamily: 'monospace' }}>
                {Number(p.latitud).toFixed(5)}, {Number(p.longitud).toFixed(5)}
              </span>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
