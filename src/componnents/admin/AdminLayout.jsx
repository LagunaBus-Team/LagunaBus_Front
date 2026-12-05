import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import logoLetras from '../../assets/images/logo.svg';
import '../../styles/admin.css';

const svgProps = {
  width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
};

function IconoDashboard() { return <svg {...svgProps}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>; }
function IconoParadas()   { return <svg {...svgProps}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>; }
function IconoRutas()     { return <svg {...svgProps}><circle cx="6" cy="19" r="2" /><circle cx="18" cy="5" r="2" /><path d="M8 19h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7" /></svg>; }
function IconoAlerta()    { return <svg {...svgProps}><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>; }
function IconoResena()    { return <svg {...svgProps}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>; }
function IconoCamion()    { return <svg {...svgProps}><rect x="2" y="5" width="13" height="12" rx="2" /><path d="M15 9h4l3 3v5h-7z" /><circle cx="7" cy="19" r="2" /><circle cx="18" cy="19" r="2" /></svg>; }
function IconoSalir()     { return <svg {...svgProps}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>; }
function IconoMenu()      { return <svg {...svgProps} width="20" height="20"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>; }

const TITULOS = {
  '/admin':         { titulo: 'Dashboard General',  sub: 'Resumen general del sistema LagunaBus' },
  '/admin/rutas':   { titulo: 'Gestión de Rutas',   sub: 'Captura y edición de rutas, paradas y unidades del transporte público de Torreón' },
  '/admin/paradas': { titulo: 'Gestión de Paradas', sub: 'Captura y edición de paradas y su asignación a rutas' },
  '/admin/alertas': { titulo: 'Alertas priorizadas', sub: 'Revisión de incidentes agrupados en tus rutas asignadas' },
  '/admin/resenas': { titulo: 'Reseñas de Usuarios', sub: 'Opiniones y calificaciones de los usuarios sobre las rutas' },
  '/admin/camiones': { titulo: 'Gestión de Camión', sub: 'Vista previa y configuración del camión por ruta' },
  '/admin/perfil': { titulo: 'Mi perfil', sub: 'Administra tu foto, datos y seguridad de tu cuenta' },
};

export default function AdminLayout() {
  const { usuario, logout } = useAuth();
  const navigate  = useNavigate();
  const { pathname } = useLocation();
  const info = TITULOS[pathname.replace(/\/$/, '')] ?? TITULOS['/admin'];

  const [colapsado, setColapsado] = useState(false);
  const [menuMovil, setMenuMovil] = useState(false);

  // Cierra el menú móvil al navegar a otra sección
  useEffect(() => { setMenuMovil(false); }, [pathname]);

  const alternarMenu = () => {
    if (window.matchMedia('(max-width: 768px)').matches) setMenuMovil(v => !v);
    else setColapsado(v => !v);
  };

  const handleLogout = async () => { await logout(); navigate('/login'); };

  const clase = ({ isActive }) => `sidebar-link${isActive ? ' activo' : ''}`;
  const iniciales = (usuario?.nombre ?? usuario?.correo ?? 'A')
    .split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

  return (
    <div className={`admin-layout${colapsado ? ' sidebar-colapsado' : ''}${menuMovil ? ' menu-movil-abierto' : ''}`}>

      <aside className="admin-sidebar" aria-label="Menú de navegación">

        <div className="sidebar-logo">
          <button
            className="sidebar-toggle"
            onClick={alternarMenu}
            aria-label={colapsado ? 'Expandir menú' : 'Colapsar menú'}
            aria-expanded={menuMovil}
            title={colapsado ? 'Expandir menú' : 'Colapsar menú'}
          >
            <IconoMenu />
          </button>
          <img src={logoLetras} alt="LagunaBus" className="sidebar-logo-img" />
          <span className="sidebar-logo-texto">
            <span className="sidebar-logo-nombre">LagunaBus</span>
            <span className="sidebar-logo-sub">Panel administrativo</span>
          </span>
        </div>

        <nav className="admin-nav" aria-label="Navegación del panel">
          <NavLink to="/admin" end className={clase}>
            <IconoDashboard /> <span className="sidebar-link-texto">Dashboard General</span>
          </NavLink>
          <NavLink to="/admin/rutas" className={clase}>
            <IconoRutas /> <span className="sidebar-link-texto">Gestión de Rutas</span>
          </NavLink>
          <NavLink to="/admin/paradas" className={clase}>
            <IconoParadas /> <span className="sidebar-link-texto">Gestión de Paradas</span>
          </NavLink>
          <NavLink to="/admin/alertas" className={clase}>
            <IconoAlerta /> <span className="sidebar-link-texto">Alertas Priorizadas</span>
          </NavLink>
          <NavLink to="/admin/resenas" className={clase}>
            <IconoResena /> <span className="sidebar-link-texto">Reseñas de Usuarios</span>
          </NavLink>
          <NavLink to="/admin/camiones" className={clase}>
            <IconoCamion /> <span className="sidebar-link-texto">Gestión de Camión</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <Link to="/admin/perfil" className="sidebar-footer-usuario" title="Ver mi perfil">
            <div className="sidebar-avatar">{iniciales}</div>
            <div className="sidebar-usuario-info">
              <div className="sidebar-usuario-nombre">{usuario?.nombre ?? usuario?.correo}</div>
              <div className="sidebar-usuario-rol">Administrador de rutas</div>
            </div>
          </Link>
          <button className="btn-logout" onClick={handleLogout} aria-label="Cerrar sesión">
            <IconoSalir />
          </button>
        </div>
      </aside>

      <div className="admin-main" role="main">
        <header className="admin-topbar">
          <div>
            <h1 className="admin-topbar-titulo">{info.titulo}</h1>
            <p className="admin-topbar-sub">{info.sub}</p>
          </div>
        </header>
        <Outlet />
      </div>
    </div>
  );
}
