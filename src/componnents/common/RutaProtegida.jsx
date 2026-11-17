import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

function RutaProtegida({ children, requiereRol, destinoSinRol = '/inicio' }) {
  const { estaAutenticado, usuario, cargando } = useAuth();

  if (cargando) {
    return (
      <div className="loading-container">
        <div className="loading">Verificando sesión…</div>
      </div>
    );
  }

  if (!estaAutenticado) {
    return <Navigate to="/login" replace />;
  }

  if (requiereRol) {
    const rolesPermitidos = Array.isArray(requiereRol) ? requiereRol : [requiereRol];
    if (!rolesPermitidos.includes(usuario?.rol)) {
      return <Navigate to={destinoSinRol} replace />;
    }
  }

  return children;
}

export default RutaProtegida;
