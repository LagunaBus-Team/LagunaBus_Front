import { Link, Route, Routes } from 'react-router-dom';

function HomePage() {
  return (
    <main>
      <h1>LagunaBus</h1>
      <p>Consulta de rutas de transporte público de Torreón.</p>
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
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
