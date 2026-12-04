import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import logoLetras from '../../assets/images/logo.svg';
import '../../styles/admin.css';

export default function SuperAdminLayout() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();

  const cerrarSesion = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="admin-layout superadmin-layout">
      <main className="admin-main superadmin-main">
        <header className="admin-topbar superadmin-topbar">
          <div className="superadmin-brand">
            <img src={logoLetras} alt="LagunaBus" />
            <div>
              <span className="superadmin-brand__eyebrow">Administración del sistema</span>
              <strong>SuperAdmin</strong>
            </div>
          </div>
          <div className="superadmin-session">
            <div>
              <strong>{usuario?.nombre ?? usuario?.correo}</strong>
              <span>SuperAdmin</span>
            </div>
            <button type="button" className="btn-secondary" onClick={cerrarSesion}>
              Cerrar sesión
            </button>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}
