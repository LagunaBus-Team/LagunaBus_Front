import { Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import RutaProtegida from './componnents/common/RutaProtegida';
import Login from './pages/Login';
import Registro from './pages/Registro';
import Rutas from './pages/Rutas';
import UsuarioLayout from './componnents/usuario/UsuarioLayout';
import Inicio from './pages/Inicio';
import Detalle from './pages/Detalle';
import AdminLayout from './componnents/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import Paradas from './pages/admin/Paradas';
import RutasAdmin from './pages/admin/Rutas';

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
        <Route path="/"       element={<Rutas />} />
        <Route path="/login"    element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/rutas"    element={<Rutas />} />

        <Route element={<RutaProtegida><UsuarioLayout /></RutaProtegida>}>
          <Route path="/inicio"  element={<Inicio />} />
          <Route path="/detalle" element={<Detalle />} />
        </Route>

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
