import { useEffect, useState } from 'react';
import { apiParadas } from '../../services/apiParadas';
import { apiRutas } from '../../services/apiRutas';
import logo from '../../assets/images/logo.svg';

export default function Dashboard() {
  const [totalParadas,   setTotalParadas]   = useState('—');
  const [rutasActivas,   setRutasActivas]   = useState('—');
  const [rutasInactivas, setRutasInactivas] = useState('—');
  const [totalRutas,     setTotalRutas]     = useState('—');

  useEffect(() => {
    apiParadas.listar()
      .then(d => setTotalParadas(d.total))
      .catch(() => {});

    apiRutas.listar()
      .then(rutas => {
        setTotalRutas(rutas.length);
        setRutasActivas(rutas.filter(r => r.activo).length);
        setRutasInactivas(rutas.filter(r => !r.activo).length);
      })
      .catch(() => {});
  }, []);

  const metricas = [
    { label: 'Paradas registradas', valor: totalParadas,   desc: 'En el sistema' },
    { label: 'Rutas activas',       valor: rutasActivas,   desc: `De ${totalRutas} rutas totales` },
    { label: 'Rutas inactivas',     valor: rutasInactivas, desc: 'Desactivadas' },
    { label: 'Unidades',            valor: '—',            desc: 'Próximamente' },
  ];

  return (
    <div className="admin-content">
      <div className="dashboard-bienvenida">
        <img src={logo} alt="LagunaBus" className="dashboard-logo" />
        <div>
          <h2 className="dashboard-bienvenida-titulo">Panel Administrativo</h2>
          <p className="dashboard-bienvenida-sub">Torreón, Coahuila — Sistema de gestión de transporte público</p>
        </div>
      </div>
      <div className="metrics-grid">
        {metricas.map(m => (
          <div key={m.label} className="metric-card">
            <div className="metric-label">{m.label}</div>
            <div className="metric-valor">{m.valor}</div>
            <div className="metric-desc">{m.desc}</div>
          </div>
        ))}
      </div>
      <div className="admin-panel">
        <div className="admin-panel-header">
          <h2 className="admin-panel-titulo">Accesos rápidos</h2>
        </div>
        <div style={{ padding: '20px', color: 'var(--a-gris)', fontSize: '0.9rem' }}>
          Los módulos de Unidades, Reportes y Alertas se agregarán en próximas tareas.
        </div>
      </div>
    </div>
  );
}
