import { useEffect, useState } from 'react';
import BusViewer from '../../components/BusViewer.jsx';
import { apiRutas } from '../../services/apiRutas';
import '../../styles/camion.css';

const COLOR_PREDETERMINADO = '#BF0F3E';
const COLORES = [
  { nombre: 'Carmesí', valor: '#BF0F3E' },
  { nombre: 'Azul oscuro', valor: '#1F4E8C' },
  { nombre: 'Amarillo', valor: '#F6E94B' },
  { nombre: 'Verde', valor: '#2E7D32' },
];
const CAMPOS_TEXTOS = [
  { campo: 'texto_frente_1', etiqueta: 'Frente · letrero 1' },
  { campo: 'texto_frente_2', etiqueta: 'Frente · letrero 2' },
  { campo: 'texto_lado_izq', etiqueta: 'Lado izquierdo' },
  { campo: 'texto_lado_der', etiqueta: 'Lado derecho' },
];

function colorValido(color) {
  return /^#[\da-fA-F]{6}$/.test(color ?? '');
}

function textosDeRuta(ruta) {
  return Object.fromEntries(CAMPOS_TEXTOS.map(({ campo }) => [campo, ruta?.[campo] ?? '']));
}

export default function Camion() {
  const [rutas, setRutas] = useState([]);
  const [rutaId, setRutaId] = useState('');
  const [color, setColor] = useState(COLOR_PREDETERMINADO);
  const [textosCamion, setTextosCamion] = useState(() => textosDeRuta(null));
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [confirmacion, setConfirmacion] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    apiRutas.listar({ signal: controller.signal })
      .then(lista => {
        setRutas(lista);
        if (lista[0]) {
          setRutaId(lista[0].id);
          setColor(colorValido(lista[0].color_hex) ? lista[0].color_hex : COLOR_PREDETERMINADO);
          setTextosCamion(textosDeRuta(lista[0]));
        }
      })
      .catch(err => {
        if (err.name !== 'AbortError') setError(err.message || 'No se pudieron cargar las rutas.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargando(false);
      });

    return () => controller.abort();
  }, []);

  const rutaSeleccionada = rutas.find(ruta => ruta.id === rutaId);

  function seleccionarRuta(e) {
    const id = e.target.value;
    const ruta = rutas.find(item => item.id === id);
    setRutaId(id);
    setColor(colorValido(ruta?.color_hex) ? ruta.color_hex : COLOR_PREDETERMINADO);
    setTextosCamion(textosDeRuta(ruta));
    setError('');
    setConfirmacion('');
  }

  function cambiarColor(valor) {
    setColor(valor);
    setError('');
    setConfirmacion('');
  }

  function cambiarTexto(campo, valor) {
    setTextosCamion(prev => ({ ...prev, [campo]: valor }));
    setError('');
    setConfirmacion('');
  }

  async function guardarAsignacion(e) {
    e.preventDefault();
    if (!rutaSeleccionada || !colorValido(color)) return;

    setGuardando(true);
    setError('');
    setConfirmacion('');
    try {
      const actualizada = await apiRutas.actualizar(rutaSeleccionada.id, {
        color_hex: color,
        ...textosCamion,
      });
      setRutas(prev => prev.map(ruta => ruta.id === actualizada.id ? actualizada : ruta));
      setConfirmacion(`Configuración guardada para ${actualizada.nombre}.`);
    } catch (err) {
      setError(err.message || 'No se pudo guardar la configuración de la ruta.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="admin-content camion-admin">
      {error && <div className="admin-alert-error" role="alert">{error}</div>}

      <div className="camion-admin__grid">
        <section className="admin-panel camion-admin__preview" aria-labelledby="camion-preview-titulo">
          <div className="admin-panel-header">
            <div>
              <h2 className="admin-panel-titulo" id="camion-preview-titulo">Vista previa del camión</h2>
              <p className="panel-sub">Arrastra para girar el modelo y revisa el color seleccionado.</p>
            </div>
          </div>
          <div className="camion-admin__visor">
            <BusViewer
              routeColor={color}
              targetMeshName="blinn5.001"
              texto_frente_1={textosCamion.texto_frente_1}
              texto_frente_2={textosCamion.texto_frente_2}
              texto_lado_izq={textosCamion.texto_lado_izq}
              texto_lado_der={textosCamion.texto_lado_der}
            />
          </div>
        </section>

        <section className="admin-panel camion-admin__config" aria-labelledby="camion-config-titulo">
          <div className="admin-panel-header">
            <div>
              <h2 className="admin-panel-titulo" id="camion-config-titulo">Configuración por ruta</h2>
              <p className="panel-sub">El color y los textos se guardan en la ruta seleccionada.</p>
            </div>
          </div>

          <form className="camion-admin__form" onSubmit={guardarAsignacion}>
            <div className="admin-form-group">
              <label className="admin-label" htmlFor="camion-ruta">Ruta</label>
              <select
                className="admin-select"
                id="camion-ruta"
                value={rutaId}
                onChange={seleccionarRuta}
                disabled={cargando || guardando || rutas.length === 0}
                required
              >
                {cargando && <option value="">Cargando rutas...</option>}
                {!cargando && rutas.length === 0 && <option value="">No hay rutas disponibles</option>}
                {rutas.map(ruta => (
                  <option key={ruta.id} value={ruta.id}>
                    {ruta.numero ? `${ruta.numero} · ` : ''}{ruta.nombre}
                  </option>
                ))}
              </select>
            </div>

            <fieldset className="camion-admin__colores" disabled={guardando || !rutaSeleccionada}>
              <legend className="admin-label">Color del detalle</legend>
              <div className="camion-admin__swatches" aria-label="Colores disponibles">
                {COLORES.map(opcion => (
                  <button
                    key={opcion.valor}
                    className={`camion-admin__swatch${color.toUpperCase() === opcion.valor ? ' is-selected' : ''}`}
                    type="button"
                    style={{ '--swatch-color': opcion.valor }}
                    onClick={() => cambiarColor(opcion.valor)}
                    aria-label={`Seleccionar color ${opcion.nombre}`}
                    aria-pressed={color.toUpperCase() === opcion.valor}
                    title={opcion.nombre}
                  />
                ))}
              </div>
            </fieldset>

            <div className="admin-form-group">
              <label className="admin-label" htmlFor="camion-color-personalizado">Color personalizado</label>
              <div className="camion-admin__color-input">
                <input
                  id="camion-color-personalizado"
                  type="color"
                  value={color}
                  onChange={e => cambiarColor(e.target.value.toUpperCase())}
                  disabled={guardando || !rutaSeleccionada}
                />
                <output htmlFor="camion-color-personalizado">{color.toUpperCase()}</output>
              </div>
            </div>

            <fieldset className="camion-admin__rotulos" disabled={guardando || !rutaSeleccionada}>
              <legend className="admin-label">Textos del camión</legend>
              {CAMPOS_TEXTOS.map(({ campo, etiqueta }) => (
                <div className="admin-form-group" key={campo}>
                  <label className="admin-label" htmlFor={`camion-${campo}`}>{etiqueta}</label>
                  <input
                    className="admin-input"
                    id={`camion-${campo}`}
                    type="text"
                    maxLength={200}
                    value={textosCamion[campo]}
                    onChange={e => cambiarTexto(campo, e.target.value)}
                    disabled={guardando || !rutaSeleccionada}
                  />
                </div>
              ))}
            </fieldset>

            {confirmacion && <p className="camion-admin__success" role="status">{confirmacion}</p>}
            <button
              className="btn-primary camion-admin__save"
              type="submit"
              disabled={cargando || guardando || !rutaSeleccionada || !colorValido(color)}
            >
              {guardando ? 'Guardando...' : 'Guardar asignación'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
