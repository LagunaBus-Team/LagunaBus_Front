import '../styles/desvio.css';

function fechaLegible(fecha) {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(fecha));
}

export default function AvisoDesvio({ desvio }) {
  if (!desvio) return null;

  return (
    <aside className="desvio-aviso" role="status" aria-label="Aviso de desvío temporal">
      <div className="desvio-aviso__encabezado">
        <span aria-hidden="true">!</span>
        <h3>Desvío temporal vigente</h3>
      </div>
      <p>{desvio.motivo}</p>
      <dl>
        <div>
          <dt>Desde</dt>
          <dd><time dateTime={desvio.fecha_inicio}>{fechaLegible(desvio.fecha_inicio)}</time></dd>
        </div>
        <div>
          <dt>Hasta</dt>
          <dd><time dateTime={desvio.fecha_fin}>{fechaLegible(desvio.fecha_fin)}</time></dd>
        </div>
      </dl>
    </aside>
  );
}
