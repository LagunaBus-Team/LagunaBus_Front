import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

export default function NuevaContrasena() {
  const navigate = useNavigate();
  const [accessToken, setAccessToken] = useState('');
  const [tokenValido, setTokenValido] = useState(null); // null = loading

  const [nuevaContrasena, setNuevaContrasena] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [verNueva, setVerNueva] = useState(false);
  const [verConfirmar, setVerConfirmar] = useState(false);

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const token = params.get('access_token');
    const type = params.get('type');

    if (token && type === 'recovery') {
      setAccessToken(token);
      setTokenValido(true);
    } else {
      setTokenValido(false);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (nuevaContrasena.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (nuevaContrasena !== confirmar) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setEnviando(true);
    try {
      await apiAuth.confirmarReset(nuevaContrasena, accessToken);
      setExito(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.message || 'No se pudo cambiar la contraseña. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  if (tokenValido === null) {
    return (
      <div className="auth-page">
        <div className="auth-header">
          <img src={logoLetras} alt="LagunaBus" className="auth-logo-img" />
          <div className="auth-subtitle">Torreón, Coahuila</div>
        </div>
        <div className="auth-container">
          <div className="auth-card">
            <p style={{ textAlign: 'center', color: '#5B6578' }}>Verificando enlace…</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-header">
        <img src={logoLetras} alt="LagunaBus" className="auth-logo-img" />
        <div className="auth-subtitle">Torreón, Coahuila</div>
      </div>

      <div className="auth-container">
        <div className="auth-card">
          <h2 className="auth-title">Nueva contraseña</h2>

          {!tokenValido ? (
            <>
              <div className="auth-error" role="alert">
                Enlace inválido o expirado. Solicita uno nuevo.
              </div>
              <div className="auth-footer" style={{ marginTop: '16px' }}>
                <Link to="/olvide-contrasena" className="auth-link">Solicitar nuevo enlace</Link>
              </div>
            </>
          ) : exito ? (
            <div style={{
              padding: '14px 16px',
              borderRadius: '12px',
              background: '#E3F8EA',
              border: '1px solid #86efac',
              color: '#15803d',
              fontSize: '0.95rem',
              fontWeight: 600,
              lineHeight: 1.5,
              marginBottom: '8px',
            }}>
              Contraseña actualizada correctamente. Redirigiendo al inicio de sesión…
            </div>
          ) : (
            <>
              {error && (
                <div className="auth-error" role="alert" aria-live="assertive">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="auth-form">
                <div className="form-group">
                  <label htmlFor="nueva" className="form-label">Nueva contraseña</label>
                  <div className="input-password-wrapper">
                    <input
                      type={verNueva ? 'text' : 'password'}
                      id="nueva"
                      name="nueva"
                      className="form-input form-input--password"
                      value={nuevaContrasena}
                      onChange={(e) => { setError(''); setNuevaContrasena(e.target.value); }}
                      autoComplete="new-password"
                      minLength={8}
                      disabled={enviando}
                      required
                    />
                    <button
                      type="button"
                      className="btn-toggle-password"
                      onClick={() => setVerNueva(v => !v)}
                      aria-label={verNueva ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      disabled={enviando}
                    >
                      <IconoOjo visible={verNueva} />
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="confirmar" className="form-label">Confirmar contraseña</label>
                  <div className="input-password-wrapper">
                    <input
                      type={verConfirmar ? 'text' : 'password'}
                      id="confirmar"
                      name="confirmar"
                      className="form-input form-input--password"
                      value={confirmar}
                      onChange={(e) => { setError(''); setConfirmar(e.target.value); }}
                      autoComplete="new-password"
                      minLength={8}
                      disabled={enviando}
                      required
                    />
                    <button
                      type="button"
                      className="btn-toggle-password"
                      onClick={() => setVerConfirmar(v => !v)}
                      aria-label={verConfirmar ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      disabled={enviando}
                    >
                      <IconoOjo visible={verConfirmar} />
                    </button>
                  </div>
                </div>

                <button type="submit" className="btn-auth" disabled={enviando}>
                  {enviando ? 'Guardando…' : 'Cambiar contraseña'}
                </button>
              </form>
            </>
          )}

          <div className="auth-footer" style={{ marginTop: '16px' }}>
            <Link to="/login" className="auth-link">← Volver al inicio de sesión</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
