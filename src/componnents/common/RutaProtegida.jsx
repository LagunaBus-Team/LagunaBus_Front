import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { tieneAccesoPorRol } from '../../utils/rolesAcceso.js';

function RutaProtegida({
  children,
  requiereRol,
  excluirRol,
  destinoSinRol = '/inicio',
}) {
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
    if (!tieneAccesoPorRol(usuario, requiereRol, excluirRol)) {
      return <Navigate to={destinoSinRol} replace />;
    }
  } else if (excluirRol) {
    const rolesExcluidos = Array.isArray(excluirRol) ? excluirRol : [excluirRol];
    if (rolesExcluidos.some((rol) => usuario?.roles?.includes(rol))) {
      return <Navigate to={destinoSinRol} replace />;
    }
  }

  return children;
}

export default RutaProtegida;
