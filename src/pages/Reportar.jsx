import { useEffect, useState } from 'react';
import { apiRutas } from '../services/apiRutas.js';
import { apiParadas } from '../services/apiParadas.js';
import { crearReporte } from '../services/apiReportes.js';
import '../styles/reportes.css';

const TIPOS = [
  { value: 'bloqueo', label: 'Bloqueo' },
  { value: 'choque', label: 'Choque / accidente' },
  { value: 'desvio', label: 'Desvío temporal' },
  { value: 'lentitud', label: 'Lentitud / demora' },
];

export default function Reportar() {
  const [rutas, setRutas] = useState([]);
  const [paradas, setParadas] = useState([]);
  const [tipo, setTipo] = useState('');
  const [rutaId, setRutaId] = useState('');
  const [paradaId, setParadaId] = useState('');
  const [latitud, setLatitud] = useState('');
  const [longitud, setLongitud] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState(false);

  useEffect(() => {
    Promise.all([
      apiRutas.listar({ activo: true }).catch(() => []),
      apiParadas.listar({ activo: 'true' }).then((r) => r.paradas).catch(() => []),
    ]).then(([rutasData, paradasData]) => {
      setRutas(rutasData);
      setParadas(paradasData);
    });
  }, []);
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setExito(false);

    if (!tipo) {
      setError('Selecciona el tipo de incidente.');
      return;
    }
    if (!rutaId && !paradaId) {
      setError('Selecciona al menos una ruta o una parada.');
      return;
    }

    const lat = latitud.trim() === '' ? null : Number(latitud);
    const lon = longitud.trim() === '' ? null : Number(longitud);
    if ((lat === null) !== (lon === null)) {
      setError('Latitud y longitud deben proporcionarse juntas.');
      return;
    }
    if (lat !== null && (!Number.isFinite(lat) || lat < -90 || lat > 90)) {
      setError('La latitud debe estar entre -90 y 90.');
      return;
    }
    if (lon !== null && (!Number.isFinite(lon) || lon < -180 || lon > 180)) {
      setError('La longitud debe estar entre -180 y 180.');
      return;
    }

    setGuardando(true);
    try {
      await crearReporte({
        tipo,
        ruta_id: rutaId || null,
        parada_id: paradaId || null,
        latitud: lat,
        longitud: lon,
        descripcion: descripcion.trim() || null,
      });
      setExito(true);
      setTipo('');
      setRutaId('');
      setParadaId('');
      setLatitud('');
      setLongitud('');
      setDescripcion('');
    } catch (err) {
      setError(err.message || 'No se pudo enviar el reporte.');
    } finally {
      setGuardando(false);
    }
  };
  return (
    <div className="iu-page-inner reportes-page">
      <header className="reportes-header">
        <div>
          <h1>Reportar incidente</h1>
          <p>Tu reporte ayuda a priorizar una revisión humana. No confirma por sí solo una falla del servicio.</p>
        </div>
      </header>

      {exito && (
        <div className="reportes-exito" role="status">Reporte enviado. Quedará pendiente de revisión.</div>
      )}
      {error && <div className="reportes-error" role="alert">{error}</div>}

      <form className="reportes-form" onSubmit={handleSubmit}>
        <div className="reportes-grid">
          <label>
            Tipo de incidente
            <select value={tipo} onChange={(event) => setTipo(event.target.value)} disabled={guardando}>
              <option value="">Selecciona una opción</option>
              {TIPOS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>

          <label>
            Ruta
            <select value={rutaId} onChange={(event) => setRutaId(event.target.value)} disabled={guardando}>
              <option value="">Sin ruta específica</option>
              {rutas.map((ruta) => (
                <option key={ruta.id} value={ruta.id}>{ruta.numero ? `${ruta.numero} · ` : ''}{ruta.nombre}</option>
              ))}
            </select>
          </label>

          <label>
            Parada
            <select value={paradaId} onChange={(event) => setParadaId(event.target.value)} disabled={guardando}>
              <option value="">Sin parada específica</option>
              {paradas.map((parada) => <option key={parada.id} value={parada.id}>{parada.nombre}</option>)}
            </select>
          </label>

          <label>
            Latitud aproximada
            <input type="number" min="-90" max="90" step="any" value={latitud}
              onChange={(event) => setLatitud(event.target.value)} disabled={guardando} placeholder="25.54" />
          </label>

          <label>
            Longitud aproximada
            <input type="number" min="-180" max="180" step="any" value={longitud}
              onChange={(event) => setLongitud(event.target.value)} disabled={guardando} placeholder="-103.42" />
          </label>

          <label className="reportes-descripcion">
            Comentario
            <textarea value={descripcion} maxLength={2000}
              onChange={(event) => setDescripcion(event.target.value)} disabled={guardando}
              placeholder="Describe brevemente lo que observaste" />
            <small>{descripcion.length}/2000</small>
          </label>
        </div>

        <div className="reportes-footer">
          <button type="submit" disabled={guardando}>
            {guardando ? 'Enviando…' : 'Enviar reporte'}
          </button>
        </div>
      </form>
    </div>
  );
}
