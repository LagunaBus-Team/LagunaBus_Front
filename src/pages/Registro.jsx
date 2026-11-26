import { useState, useId, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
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

const DOMINIOS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com'];

const REGLAS = [
  { id: 'length',  label: 'Mínimo 8 caracteres',                 test: v => v.length >= 8 },
  { id: 'upper',   label: 'Al menos una mayúscula (A–Z)',          test: v => /[A-Z]/.test(v) },
  { id: 'lower',   label: 'Al menos una minúscula (a–z)',          test: v => /[a-z]/.test(v) },
  { id: 'number',  label: 'Al menos un número (0–9)',              test: v => /[0-9]/.test(v) },
  { id: 'special', label: 'Al menos un carácter especial (!@#$…)', test: v => /[^A-Za-z0-9]/.test(v) },
];

function evaluarFortaleza(contrasena) {
  const n = REGLAS.filter(r => r.test(contrasena)).length;
  if (n <= 1) return { nivel: 0, texto: 'Muy débil',  color: '#C1272D' };
  if (n === 2) return { nivel: 1, texto: 'Débil',      color: '#e07b00' };
  if (n === 3) return { nivel: 2, texto: 'Regular',    color: '#E0B400' };
  if (n === 4) return { nivel: 3, texto: 'Fuerte',     color: '#4CAF50' };
  return              { nivel: 4, texto: 'Muy fuerte', color: '#00897B' };
}

function generarContrasenaAleatoria() {
  const mayus = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const minus = 'abcdefghjkmnpqrstuvwxyz';
  const nums  = '23456789';
  const esp   = '!@#$%&*-_+=?';
  const todos = mayus + minus + nums + esp;
  const lon   = 8 + Math.floor(Math.random() * 4); 
  const arr   = new Uint32Array(lon);
  crypto.getRandomValues(arr);
  const chars = [
    mayus[arr[0] % mayus.length], minus[arr[1] % minus.length],
    nums[arr[2] % nums.length],   esp[arr[3] % esp.length],
    ...Array.from({ length: lon - 4 }, (_, i) => todos[arr[i + 4] % todos.length]),
  ];
  const sh = new Uint32Array(chars.length);
  crypto.getRandomValues(sh);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = sh[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function Registro() {
  const { registro, cargando } = useAuth();
  const navigate = useNavigate();
  const sugerenciaId = useId();
  const correoWrapperRef = useRef(null);

  const [formData, setFormData] = useState({
    nombre: '', correo: '', usuario: '', contrasena: '', confirmarContrasena: '',
  });

  const [erroresCampo, setErroresCampo] = useState({});
  const [errorGlobal, setErrorGlobal] = useState('');
  const [verContrasena, setVerContrasena] = useState(false);
  const [verConfirmar, setVerConfirmar] = useState(false);
  const [contrasenaGenerada, setContrasenaGenerada] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [sugerenciasCorreo, setSugerenciasCorreo] = useState([]);
  const [indiceSugerencia, setIndiceSugerencia] = useState(-1);

  const fortaleza   = evaluarFortaleza(formData.contrasena);
  const reglasCheck = REGLAS.map(r => ({ ...r, cumplida: r.test(formData.contrasena) }));
  const todasCumplidas = reglasCheck.every(r => r.cumplida);
  const noCoinciden = formData.confirmarContrasena && formData.contrasena !== formData.confirmarContrasena;

  useEffect(() => {
    function cerrar(e) {
      if (correoWrapperRef.current && !correoWrapperRef.current.contains(e.target)) {
        setSugerenciasCorreo([]);
      }
    }
    document.addEventListener('mousedown', cerrar);
    return () => document.removeEventListener('mousedown', cerrar);
  }, []);

  function validarNombre(valor) {
    if (/\d/.test(valor)) return 'El nombre no puede contener números.';
    return '';
  }

  function validarUsuario(valor) {
    const nombreUsuario = valor.trim();
    if (nombreUsuario.length < 3) return 'El nombre de usuario debe tener al menos 3 caracteres.';
    if (nombreUsuario.length > 50) return 'El nombre de usuario no puede tener más de 50 caracteres.';
    return '';
  }

  function validarCorreo(valor) {
    if (!valor.includes('@')) return 'Ingresa un correo válido con @.';
    const [, dominio] = valor.split('@');
    if (!dominio || !dominio.includes('.')) return 'El dominio del correo no es válido.';
    return '';
  }

  function calcularSugerencias(valor) {
    if (!valor || !valor.includes('@')) return [];
    const [usuario] = valor.split('@');
    if (!usuario) return [];
    const partesDominio = valor.split('@')[1] ?? '';
    return DOMINIOS
      .filter(d => d.startsWith(partesDominio));
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setErrorGlobal('');
    setFormData(f => ({ ...f, [name]: value }));

    if (name === 'nombre') {
      setErroresCampo(prev => ({ ...prev, nombre: validarNombre(value) }));
    }

    if (name === 'usuario') {
      setErroresCampo(prev => ({ ...prev, usuario: validarUsuario(value) }));
    }

    if (name === 'correo') {
      setErroresCampo(prev => ({ ...prev, correo: value ? validarCorreo(value) : '' }));
      const sugs = calcularSugerencias(value);
      setSugerenciasCorreo(sugs);
      setIndiceSugerencia(-1);
    }
  };

  const handleSeleccionarSugerencia = (dominio) => {
    const [usuarioParte] = formData.correo.split('@');
    const correoCompleto = `${usuarioParte}@${dominio}`;
    setFormData(f => ({ ...f, correo: correoCompleto }));
    setErroresCampo(prev => ({ ...prev, correo: validarCorreo(correoCompleto) }));
    setSugerenciasCorreo([]);
    setIndiceSugerencia(-1);
  };

  const handleCorreoKeyDown = (e) => {
    if (!sugerenciasCorreo.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndiceSugerencia(i => Math.min(i + 1, sugerenciasCorreo.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndiceSugerencia(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && indiceSugerencia >= 0) {
      e.preventDefault();
      handleSeleccionarSugerencia(sugerenciasCorreo[indiceSugerencia]);
    } else if (e.key === 'Escape') {
      setSugerenciasCorreo([]);
      setIndiceSugerencia(-1);
    }
  };

  const handleGenerarContrasena = () => {
    setContrasenaGenerada(generarContrasenaAleatoria());
    setCopiado(false);
  };

  const handleUsarGenerada = () => {
    setFormData(f => ({ ...f, contrasena: contrasenaGenerada, confirmarContrasena: contrasenaGenerada }));
    setContrasenaGenerada('');
  };

  const handleCopiar = async () => {
    try {
      await navigator.clipboard.writeText(contrasenaGenerada);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorGlobal('');

    const errNombre = validarNombre(formData.nombre);
    const errCorreo = validarCorreo(formData.correo);
    const errUsuario = validarUsuario(formData.usuario);
    if (errNombre || errCorreo || errUsuario) {
      setErroresCampo({ nombre: errNombre, correo: errCorreo, usuario: errUsuario });
      return;
    }
    if (!todasCumplidas) {
      setErrorGlobal('La contraseña no cumple todos los requisitos.');
      return;
    }
    if (formData.contrasena !== formData.confirmarContrasena) {
      setErrorGlobal('Las contraseñas no coinciden.');
      return;
    }

    try {
      await registro(formData);
      navigate('/inicio');
    } catch (err) {
      setErrorGlobal(err.message || 'Error al crear la cuenta.');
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
          <h2 className="auth-title">
            Crear tu<br />
            <span className="auth-title-highlight">cuenta</span>
          </h2>

          {errorGlobal && (
            <div className="auth-error" role="alert" aria-live="assertive">
              {errorGlobal}
            </div>
          )}

          <form onSubmit={handleSubmit} method="post" className="auth-form" noValidate>

            <div className="form-group">
              <label htmlFor="nombre" className="form-label">Nombre completo</label>
              <input
                type="text"
                id="nombre"
                name="nombre"
                className={`form-input ${erroresCampo.nombre ? 'form-input--error' : ''}`}
                value={formData.nombre}
                onChange={handleChange}
                autoComplete="name"
                disabled={cargando}
                required
              />
              {erroresCampo.nombre && (
                <span className="field-error" role="alert">{erroresCampo.nombre}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="correo" className="form-label">Correo electrónico</label>
              <div className="correo-wrapper" ref={correoWrapperRef}>
                <input
                  type="email"
                  id="correo"
                  name="correo"
                  className={`form-input ${erroresCampo.correo ? 'form-input--error' : ''}`}
                  value={formData.correo}
                  onChange={handleChange}
                  onKeyDown={handleCorreoKeyDown}
                  autoComplete="email"
                  disabled={cargando}
                  required
                />
                {sugerenciasCorreo.length > 0 && (
                  <div className="correo-chips" role="listbox" aria-label="Sugerencias de dominio">
                    {sugerenciasCorreo.map((dominio, i) => {
                      const [usuarioParte] = formData.correo.split('@');
                      return (
                        <button
                          key={dominio}
                          type="button"
                          role="option"
                          aria-selected={indiceSugerencia === i}
                          className={`correo-chip ${indiceSugerencia === i ? 'correo-chip--activo' : ''}`}
                          onMouseDown={() => handleSeleccionarSugerencia(dominio)}
                        >
                          {usuarioParte}<strong>@{dominio}</strong>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              {erroresCampo.correo && (
                <span className="field-error" role="alert">{erroresCampo.correo}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="usuario" className="form-label">Nombre de usuario</label>
              <input
                type="text"
                id="usuario"
                name="usuario"
                className={`form-input ${erroresCampo.usuario ? 'form-input--error' : ''}`}
                value={formData.usuario}
                onChange={handleChange}
                autoComplete="off"
                minLength={3}
                maxLength={50}
                disabled={cargando}
                required
              />
              {erroresCampo.usuario && (
                <span className="field-error" role="alert">{erroresCampo.usuario}</span>
              )}
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label htmlFor="contrasena" className="form-label">Contraseña</label>
                <button type="button" className="btn-sugerir" onClick={handleGenerarContrasena} disabled={cargando} aria-controls={sugerenciaId}>
                  Sugerir contraseña
                </button>
              </div>

              <div className="input-password-wrapper">
                <input
                  type={verContrasena ? 'text' : 'password'}
                  id="contrasena"
                  name="contrasena"
                  className="form-input form-input--password"
                  value={formData.contrasena}
                  onChange={handleChange}
                  autoComplete="new-password"
                  disabled={cargando}
                  aria-describedby="fortaleza-texto requisitos-lista"
                  required
                />
                <button type="button" className="btn-toggle-password" onClick={() => setVerContrasena(v => !v)} aria-label={verContrasena ? 'Ocultar' : 'Mostrar'} disabled={cargando}>
                  <IconoOjo visible={verContrasena} />
                </button>
              </div>

              {formData.contrasena && (
                <div className="password-strength" aria-live="polite">
                  <div className="strength-bar">
                    {[0, 1, 2, 3, 4].map(i => (
                      <div key={i} className="strength-segment"
                        style={{ background: i <= fortaleza.nivel ? fortaleza.color : '#D8E4F0' }} />
                    ))}
                  </div>
                  <span id="fortaleza-texto" className="strength-label" style={{ color: fortaleza.color }}>
                    {fortaleza.texto}
                  </span>
                </div>
              )}

              <ul id="requisitos-lista" className="password-rules" aria-label="Requisitos de contraseña">
                {reglasCheck.map(r => (
                  <li key={r.id} className={`rule-item ${r.cumplida ? 'rule-ok' : 'rule-pending'}`}>
                    <span aria-hidden="true">{r.cumplida ? '✓' : ''}</span>
                    {r.label}
                  </li>
                ))}
              </ul>
            </div>

            {contrasenaGenerada && (
              <div id={sugerenciaId} className="password-suggestion" role="region" aria-label="Contraseña sugerida">
                <code className="suggestion-value">{contrasenaGenerada}</code>
                <div className="suggestion-actions">
                  <button type="button" className="btn-suggestion" onClick={handleCopiar}>
                    {copiado ? 'Copiada' : 'Copiar'}
                  </button>
                  <button type="button" className="btn-suggestion btn-suggestion--primary" onClick={handleUsarGenerada}>
                    Usar
                  </button>
                </div>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="confirmarContrasena" className="form-label">Confirmar contraseña</label>
              <div className="input-password-wrapper">
                <input
                  type={verConfirmar ? 'text' : 'password'}
                  id="confirmarContrasena"
                  name="confirmarContrasena"
                  className={`form-input form-input--password ${noCoinciden ? 'form-input--error' : ''}`}
                  value={formData.confirmarContrasena}
                  onChange={handleChange}
                  autoComplete="new-password"
                  disabled={cargando}
                  required
                />
                <button type="button" className="btn-toggle-password" onClick={() => setVerConfirmar(v => !v)} aria-label={verConfirmar ? 'Ocultar' : 'Mostrar'} disabled={cargando}>
                  <IconoOjo visible={verConfirmar} />
                </button>
              </div>
              {noCoinciden && (
                <span className="field-error" role="alert">Las contraseñas no coinciden</span>
              )}
            </div>

            <button type="submit" className="btn-auth" disabled={cargando || !todasCumplidas}>
              {cargando ? 'Creando cuenta…' : 'Crear cuenta'}
            </button>

            <div className="auth-footer">
              <span>¿Ya tienes cuenta? </span>
              <Link to="/login" className="auth-link">Inicia sesión aquí</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Registro;
