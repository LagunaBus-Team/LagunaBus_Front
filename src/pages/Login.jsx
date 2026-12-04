import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { apiAuth } from '../services/apiAuth';
import logoLetras from '../assets/images/logo-letras.svg';
import '../styles/auth.css';

function IconoOjo({ visible }) {
  return visible ? (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  ) : (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  );
}

function Login() {
  const { login, loginConMfa, cargando } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ correo: '', contrasena: '' });
  const [error, setError] = useState('');
  const [verContrasena, setVerContrasena] = useState(false);

  // MFA step
  const [mfaPendiente, setMfaPendiente] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState('');
  const [mfaAccessToken, setMfaAccessToken] = useState('');
  const [mfaCodigo, setMfaCodigo] = useState('');
  const [mfaEnviando, setMfaEnviando] = useState(false);

  const handleChange = (e) => {
    setError('');
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.correo.trim() || !formData.contrasena) {
      setError('Completa todos los campos.');
      return;
    }

    try {
      const resultado = await login(formData);

      // MFA required
      if (resultado?.requiereMfa) {
        setMfaFactorId(resultado.factorId);
        setMfaAccessToken(resultado.accessToken);
        setMfaPendiente(true);
        return;
      }

      if (resultado.rol === 'admin') {
        navigate(
          resultado.roles?.includes('application_admin')
            ? '/superadmin'
            : '/admin',
        );
      } else {
        navigate('/inicio');
      }
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión.');
    }
  };

  const handleMfaCodigoChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
    setMfaCodigo(val);
    setError('');
    if (val.length === 6) {
      submitMfa(val);
    }
  };

  const submitMfa = async (codigo) => {
    setMfaEnviando(true);
    setError('');
    try {
      const data = await apiAuth.mfaVerificarLogin(mfaAccessToken, mfaFactorId, codigo);
      loginConMfa(data.usuario, data.token);
      if (data.usuario.rol === 'admin') {
        navigate(
          data.usuario.roles?.includes('application_admin')
            ? '/superadmin'
            : '/admin',
        );
      } else {
        navigate('/inicio');
      }
    } catch (err) {
      setError(err.message || 'Código incorrecto. Intenta de nuevo.');
      setMfaCodigo('');
    } finally {
      setMfaEnviando(false);
    }
  };

  const handleMfaSubmit = (e) => {
    e.preventDefault();
    if (mfaCodigo.length === 6) submitMfa(mfaCodigo);
  };

  return (
    <div className="auth-page">
      <div className="auth-header">
        <img src={logoLetras} alt="LagunaBus" className="auth-logo-img" />
        <div className="auth-subtitle">Torreón, Coahuila</div>
      </div>

      <div className="auth-container">
        <div className="auth-card">
          <h2 className="auth-title">
            Bienvenido a
            <br />
            <span className="auth-title-highlight">LagunaBus</span>
          </h2>

          {error && (
            <div className="auth-error" role="alert" aria-live="assertive">
              {error}
            </div>
          )}

          {mfaPendiente ? (
            <form onSubmit={handleMfaSubmit} noValidate className="auth-form">
              <p style={{ margin: '0 0 12px', fontSize: '0.95rem', color: '#5B6578', textAlign: 'center' }}>
                Ingresa el código de 6 dígitos de tu aplicación de autenticación.
              </p>
              <div className="form-group">
                <label htmlFor="mfa-codigo" className="form-label" style={{ textAlign: 'center' }}>
                  Código de verificación
                </label>
                <input
                  id="mfa-codigo"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  className="form-input"
                  value={mfaCodigo}
                  onChange={handleMfaCodigoChange}
                  disabled={mfaEnviando}
                  autoComplete="one-time-code"
                  style={{ textAlign: 'center', letterSpacing: '0.3em', fontSize: '1.5rem', fontFamily: 'ui-monospace, monospace' }}
                />
              </div>
              <button type="submit" className="btn-auth" disabled={mfaEnviando || mfaCodigo.length < 6}>
                {mfaEnviando ? 'Verificando…' : 'Verificar'}
              </button>
              <div className="auth-footer">
                <button
                  type="button"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  className="auth-link"
                  onClick={() => { setMfaPendiente(false); setError(''); setMfaCodigo(''); }}
                >
                  ← Volver
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit} method="post" className="auth-form" noValidate>
              <div className="form-group">
                <label htmlFor="correo" className="form-label">Correo electrónico</label>
                <input
                  type="email"
                  id="correo"
                  name="correo"
                  className="form-input"
                  value={formData.correo}
                  onChange={handleChange}
                  autoComplete="username"
                  disabled={cargando}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="contrasena" className="form-label">Contraseña</label>
                <div className="input-password-wrapper">
                  <input
                    type={verContrasena ? 'text' : 'password'}
                    id="contrasena"
                    name="contrasena"
                    className="form-input form-input--password"
                    value={formData.contrasena}
                    onChange={handleChange}
                    autoComplete="current-password"
                    disabled={cargando}
                    required
                  />
                  <button
                    type="button"
                    className="btn-toggle-password"
                    onClick={() => setVerContrasena(v => !v)}
                    aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    disabled={cargando}
                  >
                    <IconoOjo visible={verContrasena} />
                  </button>
                </div>
              </div>

              <div className="auth-footer" style={{ marginTop: '-4px', marginBottom: '4px' }}>
                <Link to="/olvide-contrasena" className="auth-link">¿Olvidaste tu contraseña?</Link>
              </div>

              <button type="submit" className="btn-auth" disabled={cargando}>
                {cargando ? 'Verificando…' : 'Iniciar sesión'}
              </button>

              <div className="auth-footer">
                <span>¿No tienes cuenta? </span>
                <Link to="/registro" className="auth-link">Regístrate aquí</Link>
              </div>
              <div className="auth-footer">
                <Link to="/rutas" className="auth-link">Consultar rutas sin iniciar sesión</Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default Login;
