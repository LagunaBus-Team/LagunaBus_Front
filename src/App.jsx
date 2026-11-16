import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './hooks/useAuth';
import RutaProtegida from './componnents/common/RutaProtegida';
import Login from './pages/Login';
import Registro from './pages/Registro';
import Rutas from './pages/Rutas';
import AdminRutas from './pages/AdminRutas';

function InicioPage() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <main>
      <h1>LagunaBus — Inicio</h1>
      <p>Hola, <strong>{usuario?.nombre}</strong> ({usuario?.rol})</p>
      <button onClick={() => { logout(); navigate('/login'); }}>Cerrar sesión</button>
    </main>
  );
}

function AdminPage() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <main>
      <h1>LagunaBus — Panel Administrativo</h1>
      <p>Hola, <strong>{usuario?.nombre}</strong> ({usuario?.rol})</p>
      <button onClick={() => { logout(); navigate('/login'); }}>Cerrar sesión</button>
    </main>
  );
}

function NotFoundPage() {
  return (
    <main>
      <h1>Página no encontrada</h1>
      <Link to="/">Volver al inicio</Link>
    </main>
  );
}


export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login"    element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/rutas" element={<Rutas />} />
        <Route
          path="/admin/rutas"
          element={(
            <RutaProtegida requiereRol={['admin']} destinoSinRol="/login">
              <AdminRutas />
            </RutaProtegida>
          )}
        />

        <Route
          path="/inicio"
          element={
            <RutaProtegida>
              <InicioPage />
            </RutaProtegida>
          }
        />

        <Route
          path="/admin/*"
          element={
            <RutaProtegida requiereRol={['admin']}>
              <AdminPage />
            </RutaProtegida>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  );
}
