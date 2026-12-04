import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiAuth } from '../services/apiAuth';
import logoLetras from '../assets/images/logo-letras.svg';
import '../styles/auth.css';

export default function OlvideContrasena() {
  const [correo, setCorreo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [exito, setExito] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!correo.trim()) {
      setError('Ingresa tu correo electrónico.');
      return;
    }

    setEnviando(true);
    try {
      await apiAuth.solicitarReset(correo.trim());
      setExito(true);
    } catch (err) {
      setError(err.message || 'No se pudo enviar el correo. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-header">
        <img src={logoLetras} alt="LagunaBus" className="auth-logo-img" />
        <div className="auth-subtitle">Torreón, Coahuila</div>
      </div>

      <div className="auth-container">
        <div className="auth-card">
          <h2 className="auth-title">Recuperar contraseña</h2>

          {exito ? (
            <div style={{
              padding: '14px 16px',
              borderRadius: '12px',
              background: '#E3F8EA',
              border: '1px solid #86efac',
              color: '#15803d',
              fontSize: '0.95rem',
              fontWeight: 600,
              lineHeight: 1.5,
              marginBottom: '20px',
            }}>
              Revisa tu correo, te enviamos las instrucciones para recuperar tu contraseña.
            </div>
          ) : (
            <>
              <p style={{ margin: '0 0 20px', fontSize: '0.95rem', color: '#5B6578', textAlign: 'center' }}>
                Te enviaremos un correo con instrucciones.
              </p>

              {error && (
                <div className="auth-error" role="alert" aria-live="assertive">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="auth-form">
                <div className="form-group">
                  <label htmlFor="correo" className="form-label">Correo electrónico</label>
                  <input
                    type="email"
                    id="correo"
                    name="correo"
                    className="form-input"
                    value={correo}
                    onChange={(e) => { setError(''); setCorreo(e.target.value); }}
                    autoComplete="email"
                    disabled={enviando}
                    required
                  />
                </div>

                <button type="submit" className="btn-auth" disabled={enviando}>
                  {enviando ? 'Enviando…' : 'Enviar correo de recuperación'}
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
