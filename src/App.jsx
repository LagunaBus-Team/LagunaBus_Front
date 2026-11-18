import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import RutaProtegida from './componnents/common/RutaProtegida';
import Login from './pages/Login';
import Registro from './pages/Registro';
import Rutas from './pages/Rutas';
import AdminLayout from './componnents/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import Paradas from './pages/admin/Paradas';
import RutasAdmin from './pages/admin/Rutas';

function InicioPage() {
  return (
    <main style={{ padding: '2rem' }}>
      <h1>LagunaBus</h1>
      <p>Consulta de rutas de transporte público de Torreón.</p>
    </main>
  );
}

function NotFoundPage() {
  return (
    <main style={{ padding: '2rem' }}>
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
        <Route path="/rutas"    element={<Rutas />} />

        <Route path="/inicio" element={<RutaProtegida><InicioPage /></RutaProtegida>} />

        <Route path="/admin" element={<RutaProtegida requiereRol={['admin']}><AdminLayout /></RutaProtegida>}>
          <Route index           element={<Dashboard />} />
          <Route path="rutas"    element={<RutasAdmin />} />
          <Route path="paradas"  element={<Paradas />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  );
}
