import { Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import RutaProtegida from './componnents/common/RutaProtegida';
import Login from './pages/Login';
import Registro from './pages/Registro';
import Rutas from './pages/Rutas';
import OlvideContrasena from './pages/OlvideContrasena';
import NuevaContrasena from './pages/NuevaContrasena';
import UsuarioLayout from './componnents/usuario/UsuarioLayout';
import Inicio from './pages/Inicio';
import Detalle from './pages/Detalle';
import Perfil from './pages/Perfil';
import AdminLayout from './componnents/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import Paradas from './pages/admin/Paradas';
import RutasAdmin from './pages/admin/Rutas';
import Alertas from './pages/admin/Alertas.jsx';
import Camion from './pages/admin/Camion.jsx';
import Resenas from './pages/admin/Resenas.jsx';
import Reportar from './pages/Reportar.jsx';
import UsuariosSuperAdmin from './pages/superadmin/UsuariosSuperAdmin.jsx';
import SuperAdminLayout from './componnents/superadmin/SuperAdminLayout.jsx';
import Favoritas from './pages/Favoritas.jsx';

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
        <Route path="/olvide-contrasena" element={<OlvideContrasena />} />
        <Route path="/nueva-contrasena"  element={<NuevaContrasena />} />

        <Route element={<RutaProtegida><UsuarioLayout /></RutaProtegida>}>
          <Route path="/inicio"  element={<Inicio />} />
          <Route path="/detalle" element={<Detalle />} />
          <Route path="/favoritas" element={<Favoritas />} />
          <Route path="/reportar" element={<Reportar />} />
          <Route path="/perfil"  element={<Perfil />} />
        </Route>

        <Route
          path="/admin"
          element={(
            <RutaProtegida requiereRol="route_admin" excluirRol="application_admin">
              <AdminLayout />
            </RutaProtegida>
          )}
        >
          <Route index           element={<Dashboard />} />
          <Route path="rutas"    element={<RutasAdmin />} />
          <Route path="paradas"  element={<Paradas />} />
          <Route path="alertas"  element={<Alertas />} />
          <Route path="resenas"  element={<Resenas />} />
          <Route path="camiones" element={<Camion />} />
          <Route path="perfil"   element={<Perfil />} />
        </Route>

        <Route
          path="/superadmin"
          element={(
            <RutaProtegida requiereRol="application_admin">
              <SuperAdminLayout />
            </RutaProtegida>
          )}
        >
          <Route index element={<UsuariosSuperAdmin />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  );
}
