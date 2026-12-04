import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { apiAuth } from '../../services/apiAuth.js';
import logoLetras from '../../assets/images/logo.svg';
import '../../styles/inicio.css';

const S = { viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':true };
const IcoInicio = () => <svg width="20" height="20" strokeWidth="2" {...S}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
const IcoReporte = () => <svg width="20" height="20" strokeWidth="2" {...S}><path d="M10.3 2.4 2.5 16a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 2.4a2 2 0 0 0-3.4 0Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
const IcoFavoritas = () => <svg width="20" height="20" strokeWidth="2" {...S}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
const IcoSalir  = () => <svg width="18" height="18" strokeWidth="2" {...S}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;

export default function UsuarioLayout() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();

  const nombreVisible = usuario?.nombreUsuario || usuario?.nombre || usuario?.correo || 'U';
  const iniciales = nombreVisible
    .split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const fotoSrc = apiAuth.resolverFoto(usuario?.foto);

  const handleLogout = async () => { await logout(); navigate('/login'); };
  const navClass = ({ isActive }) => `iu-sidebar__link${isActive ? ' is-active' : ''}`;

  return (
    <div className="iu-layout">
      <aside className="iu-sidebar">
        <div className="iu-sidebar__logo">
          <img src={logoLetras} alt="LagunaBus" className="iu-sidebar__logo-img" />
          <div>
            <span className="iu-sidebar__logo-nombre">LagunaBus</span>
            <span className="iu-sidebar__logo-sub">Portal de usuario</span>
          </div>
        </div>

        <nav className="iu-sidebar__nav">
          <NavLink to="/inicio" end className={navClass}>
            <IcoInicio /> Inicio
          </NavLink>
          <NavLink to="/favoritas" className={navClass}>
            <IcoFavoritas /> Mis rutas favoritas
          </NavLink>
          <NavLink to="/reportar" className={navClass}>
            <IcoReporte /> Reportar incidente
          </NavLink>
        </nav>

        <div className="iu-sidebar__footer">
          <Link to="/perfil" className="iu-sidebar__avatar" title="Mi perfil" style={{ textDecoration:'none' }}>
            {fotoSrc ? <img src={fotoSrc} alt="Tu foto de perfil" /> : iniciales}
          </Link>
          <div className="iu-sidebar__user-info">
            <Link to="/perfil" style={{ textDecoration:'none' }}>
              <span className="iu-sidebar__user-nombre">
                {nombreVisible}
              </span>
            </Link>
            <span className="iu-sidebar__user-rol">{usuario?.correo}</span>
          </div>
          <button className="iu-sidebar__salir" onClick={handleLogout} title="Cerrar sesión">
            <IcoSalir />
          </button>
        </div>
      </aside>

      <div className="iu-main-wrapper">
        <header className="iu-topbar">
          <div className="iu-topbar__brand">LagunaBus</div>
          <div className="iu-topbar__usuario">
            <div className="iu-topbar__avatar">
              {fotoSrc ? <img src={fotoSrc} alt="Tu foto de perfil" /> : iniciales}
            </div>
            <span>{nombreVisible}</span>
            <button className="iu-topbar__salir" onClick={handleLogout} title="Cerrar sesión">
              <IcoSalir />
            </button>
          </div>
        </header>

        <main className="iu-contenido">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
