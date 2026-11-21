import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const mkIcon = (color) => new L.Icon({
  iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-${color}.png`,
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

const ICON_ORIGEN     = mkIcon('red');
const ICON_DESTINO    = mkIcon('green');
const ICON_INTERMEDIA = mkIcon('blue');

const TORREON = [25.5428, -103.4068];

function AjustarVista({ puntos }) {
  const map = useMap();
  useEffect(() => {
    if (!puntos.length) return;
    if (puntos.length === 1) { map.setView(puntos[0], 15); return; }
    map.fitBounds(L.latLngBounds(puntos), { padding: [40, 40] });
  }, [puntos, map]);
  return null;
}

export default function MapaRuta({ paradas = [], colorLinea = '#1F4E8C', altura = 320 }) {
  const conCoords = paradas.filter(p => p.latitud != null && p.longitud != null);
  const linea     = conCoords.map(p => [p.latitud, p.longitud]);
  const centro    = linea.length ? linea[0] : TORREON;

  return (
    <MapContainer
      center={centro}
      zoom={13}
      style={{ height: altura, width: '100%' }}
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <AjustarVista puntos={linea} />

      {linea.length >= 2 && (
        <Polyline positions={linea} color={colorLinea} weight={4} opacity={0.9} />
      )}

      {conCoords.map((p, i) => {
        const esOrigen  = i === 0;
        const esDestino = i === conCoords.length - 1;
        const icono = esOrigen ? ICON_ORIGEN : esDestino ? ICON_DESTINO : ICON_INTERMEDIA;
        return (
          <Marker key={p.id ?? i} position={[p.latitud, p.longitud]} icon={icono}>
            <Popup>
              <strong>{p.nombre}</strong><br />
              <span style={{ fontSize: '0.75rem', color: '#666' }}>
                {esOrigen ? 'Origen' : esDestino ? 'Destino' : `Parada ${p.orden ?? i + 1}`}
              </span><br />
              <span style={{ fontSize: '0.72rem', fontFamily: 'monospace' }}>
                {Number(p.latitud).toFixed(5)}, {Number(p.longitud).toFixed(5)}
              </span>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
