import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { apiAuth } from '../services/apiAuth';
import '../styles/perfil.css';

const S = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const IcoLogout = () => <svg width="20" height="20" strokeWidth="2" {...S}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>;
const IcoCam = () => <svg width="18" height="18" strokeWidth="2" {...S}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>;
const IcoUser = () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8.5" r="4.2" /><path d="M3.5 21c0-4.4 3.8-7.2 8.5-7.2s8.5 2.8 8.5 7.2c0 .5-.4.8-.8.8H4.3c-.4 0-.8-.3-.8-.8z" /></svg>;

const MAX_FOTO_MB = 2;
const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp'];

function Modal({ titulo, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="perfil-modal-fondo" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="perfil-modal" role="dialog" aria-modal="true" aria-labelledby="perfil-modal-titulo">
        <h2 id="perfil-modal-titulo">{titulo}</h2>
        {children}
      </div>
    </div>
  );
}

function CampoModal({ id, label, type = 'text', value, onChange, autoFocus, autoComplete, minLength, maxLength }) {
  return (
    <div className="perfil-campo">
      <label className="perfil-campo__label" htmlFor={id}>{label}</label>
      <input
        id={id}
        className="perfil-input-caja"
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus={autoFocus}
        autoComplete={autoComplete}
        minLength={minLength}
        maxLength={maxLength}
      />
    </div>
  );
}

export default function Perfil() {
  const { usuario, logout, setUsuario } = useAuth();
  const navigate = useNavigate();
  const inputFoto = useRef(null);

  const [modal, setModal]       = useState(null); 
  const [vals, setVals]         = useState({});
  const [enviando, setEnviando] = useState(false);
  const [errorModal, setErrorModal] = useState('');
  const [aviso, setAviso]       = useState({ tipo: '', texto: '' });
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [preview, setPreview]   = useState('');

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const fotoSrc = preview || apiAuth.resolverFoto(usuario?.foto);
  const nombreCompleto = usuario?.nombre || '';

  const abrir = (cual) => {
    setVals(cual === 'usuario' ? { usuario: usuario?.nombreUsuario ?? '' } : {});
    setErrorModal('');
    setModal(cual);
  };
  const cerrar = () => { if (!enviando) setModal(null); };
  const set = (k) => (v) => { setVals((p) => ({ ...p, [k]: v })); setErrorModal(''); };

  const exito = (texto) => setAviso({ tipo: 'ok', texto });
  const fallo = (texto) => setAviso({ tipo: 'error', texto });

  /* ── Foto ── */
  const handleFoto = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    if (!TIPOS_FOTO.includes(archivo.type)) return fallo('Usa una imagen JPG, PNG o WebP.');
    if (archivo.size > MAX_FOTO_MB * 1024 * 1024) return fallo('La imagen no debe pasar de 2 MB.');

    setAviso({ tipo: '', texto: '' });
    setSubiendoFoto(true);
    setPreview(URL.createObjectURL(archivo));

    try {
      const data = await apiAuth.actualizarFoto(archivo);
      if (setUsuario) setUsuario(data.usuario);
      setPreview('');
      exito('Foto de perfil actualizada.');
    } catch (err) {
      setPreview('');
      fallo(err.message || 'No se pudo subir la foto. Intenta de nuevo.');
    } finally {
      setSubiendoFoto(false);
    }
  };

  /* ── Guardar desde modal ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorModal('');

    try {
      if (modal === 'usuario') {
        const nombreUsuario = (vals.usuario ?? '').trim();
        if (!nombreUsuario) return setErrorModal('El nombre de usuario es requerido.');
        if (nombreUsuario.length < 3) return setErrorModal('El nombre de usuario debe tener al menos 3 caracteres.');
        if (nombreUsuario.length > 50) return setErrorModal('El nombre de usuario no puede tener más de 50 caracteres.');
        setEnviando(true);
        const data = await apiAuth.actualizarPerfil(nombreUsuario);
        if (setUsuario) setUsuario(data.usuario);
        exito('Nombre de usuario actualizado.');
      }

      setModal(null);
    } catch (err) {
      setErrorModal(err.message || 'No se pudo guardar. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const filas = [
    { id: 'nombre',   label: 'Nombre completo',    valor: usuario?.nombre || '—' },
    { id: 'usuario',  label: 'Nombre de usuario',  valor: usuario?.nombreUsuario || '—', accion: 'Cambiar usuario' },
    { id: 'correo',   label: 'Correo electrónico', valor: usuario?.correo || '—' },
    { id: 'password', label: 'Contraseña',         valor: '••••••••••' },
  ];

  return (
    <div className="perfil-page">
      <div className="perfil-inner">
        <div className="perfil-titulo">
          <h1>Mi perfil</h1>
          <p>Administra tu foto y los datos de tu cuenta.</p>
          {nombreCompleto && (
            <div className="perfil-nombre-completo">{nombreCompleto}</div>
          )}
        </div>

        {aviso.texto && (
          <div className={`perfil-alert perfil-alert--${aviso.tipo}`} role={aviso.tipo === 'error' ? 'alert' : 'status'}>
            {aviso.texto}
          </div>
        )}

        {/* Foto */}
        <section className="perfil-avatar-card">
          <div className="perfil-avatar-circulo">
            {fotoSrc ? <img src={fotoSrc} alt="Tu foto de perfil" /> : <IcoUser />}
          </div>
          <div className="perfil-avatar-info">
            <div className="perfil-avatar-label">Foto de perfil</div>
            <div className="perfil-avatar-ayuda">JPG, PNG o WebP. Máximo 2 MB.</div>
            <input ref={inputFoto} type="file" accept={TIPOS_FOTO.join(',')} onChange={handleFoto} hidden disabled={subiendoFoto} />
            <button
              type="button"
              className="perfil-avatar-btn"
              onClick={() => inputFoto.current?.click()}
              disabled={subiendoFoto}
            >
              <IcoCam /> {subiendoFoto ? 'Subiendo foto…' : 'Cambiar foto'}
            </button>
          </div>
        </section>

        {/* Datos */}
        <section className="perfil-datos">
          {filas.map((f) => (
            <div className="perfil-fila" key={f.id}>
              <div className="perfil-fila__texto">
                <div className="perfil-fila__label">{f.label}</div>
                <div className="perfil-fila__valor">{f.valor}</div>
              </div>
              {f.accion && (
                <button type="button" className="perfil-btn-cambiar" onClick={() => abrir(f.id)}>{f.accion}</button>
              )}
            </div>
          ))}
        </section>

        <button type="button" className="perfil-btn-logout" onClick={handleLogout}>
          <IcoLogout /> Cerrar sesión
        </button>
      </div>

      {modal && (
        <Modal
          titulo={{ usuario: 'Cambiar nombre de usuario', correo: 'Cambiar correo', password: 'Cambiar contraseña' }[modal]}
          onClose={cerrar}
        >
          <form onSubmit={handleSubmit} noValidate className="perfil-modal-form">
            {errorModal && <div className="perfil-alert perfil-alert--error" role="alert">{errorModal}</div>}

            {modal === 'usuario' && (
              <CampoModal id="m-usuario" label="Nuevo nombre de usuario" value={vals.usuario ?? ''} onChange={set('usuario')} autoFocus minLength={3} maxLength={50} autoComplete="username" />
            )}

            <div className="perfil-modal-acciones">
              <button type="button" className="perfil-btn-sec" onClick={cerrar} disabled={enviando}>Cancelar</button>
              <button type="submit" className="perfil-btn-guardar" disabled={enviando}>
                {enviando ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}