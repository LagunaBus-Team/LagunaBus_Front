import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { apiSuperAdmin } from '../../services/apiSuperAdmin.js';
import '../../styles/superadmin.css';

const CONTRASENA_PATTERN = '^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$';

function etiquetasRoles(roles = []) {
  return roles
    .filter((rol) => rol !== 'user')
    .map((rol) => (rol === 'route_admin' ? 'Administrador de rutas' : 'SuperAdmin'));
}

function ModalUsuario({ usuario, guardando, error, onCerrar, onGuardar }) {
  const [formulario, setFormulario] = useState({
    nombre: usuario?.nombre ?? '',
    correo: usuario?.correo ?? '',
    usuario: usuario?.usuario ?? '',
    contrasena: '',
    rol: 'user',
  });

  const cambiar = (event) => {
    setFormulario((actual) => ({ ...actual, [event.target.name]: event.target.value }));
  };

  const enviar = (event) => {
    event.preventDefault();
    const datos = {
      nombre: formulario.nombre.trim(),
      usuario: formulario.usuario.trim() || null,
    };
    if (!usuario) {
      datos.correo = formulario.correo.trim().toLowerCase();
      datos.contrasena = formulario.contrasena;
      datos.rol = formulario.rol;
      if (!datos.usuario) delete datos.usuario;
    }
    onGuardar(datos);
  };

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !guardando) onCerrar();
    }}>
      <section
        className="modal superadmin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="superadmin-modal-titulo"
      >
        <header className="modal-header">
          <div>
            <h2 className="modal-titulo" id="superadmin-modal-titulo">
              {usuario ? 'Editar usuario' : 'Registrar usuario'}
            </h2>
            <p className="panel-sub">
              {usuario ? 'Actualiza la información de perfil.' : 'Las cuentas administrativas solo se crean desde esta sesión.'}
            </p>
          </div>
          <button type="button" className="modal-cerrar" onClick={onCerrar} disabled={guardando} aria-label="Cerrar">
            ×
          </button>
        </header>

        <form onSubmit={enviar}>
          <div className="modal-body">
            {error && <div className="admin-alert-error" role="alert">{error}</div>}
            <label className="admin-form-group">
              <span className="admin-label">Nombre completo</span>
              <input
                className="admin-input"
                name="nombre"
                value={formulario.nombre}
                onChange={cambiar}
                minLength={2}
                maxLength={100}
                autoComplete="name"
                required
              />
            </label>

            {!usuario && (
              <>
                <label className="admin-form-group">
                  <span className="admin-label">Correo electrónico</span>
                  <input
                    className="admin-input"
                    name="correo"
                    type="email"
                    value={formulario.correo}
                    onChange={cambiar}
                    autoComplete="email"
                    required
                  />
                </label>
                <label className="admin-form-group">
                  <span className="admin-label">Nombre de usuario (opcional)</span>
                  <input
                    className="admin-input"
                    name="usuario"
                    value={formulario.usuario}
                    onChange={cambiar}
                    minLength={3}
                    maxLength={50}
                    autoComplete="username"
                  />
                </label>
                <label className="admin-form-group">
                  <span className="admin-label">Contraseña inicial</span>
                  <input
                    className="admin-input"
                    name="contrasena"
                    type="password"
                    value={formulario.contrasena}
                    onChange={cambiar}
                    minLength={8}
                    pattern={CONTRASENA_PATTERN}
                    title="Mínimo 8 caracteres, con mayúscula, minúscula, número y carácter especial."
                    autoComplete="new-password"
                    required
                  />
                  <span className="admin-field-hint">
                    Mínimo 8 caracteres, incluyendo mayúscula, minúscula, número y símbolo.
                  </span>
                </label>
                <label className="admin-form-group">
                  <span className="admin-label">Tipo de cuenta</span>
                  <select className="admin-select" name="rol" value={formulario.rol} onChange={cambiar}>
                    <option value="user">Usuario</option>
                    <option value="route_admin">Administrador de rutas</option>
                  </select>
                </label>
              </>
            )}

            {usuario && (
              <label className="admin-form-group">
                <span className="admin-label">Nombre de usuario</span>
                <input
                  className="admin-input"
                  name="usuario"
                  value={formulario.usuario}
                  onChange={cambiar}
                  minLength={formulario.usuario ? 3 : undefined}
                  maxLength={50}
                  autoComplete="username"
                  placeholder="Sin nombre de usuario"
                />
                <span className="admin-field-hint">Deja vacío para quitar el nombre de usuario.</span>
              </label>
            )}
          </div>
          <footer className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onCerrar} disabled={guardando}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={guardando}>
              {guardando ? 'Guardando…' : usuario ? 'Guardar cambios' : 'Crear cuenta'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default function UsuariosSuperAdmin() {
  const { usuario: sesion } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState('');
  const [error, setError] = useState('');
  const [errorModal, setErrorModal] = useState('');
  const [modal, setModal] = useState(null);

  const cargar = useCallback(async (signal) => {
    setCargando(true);
    setError('');
    try {
      setUsuarios(await apiSuperAdmin.listar({ signal }));
    } catch (err) {
      if (!signal?.aborted) setError(err.message || 'No se pudieron cargar las cuentas.');
    } finally {
      if (!signal?.aborted) setCargando(false);
    }
  }, []);

  useEffect(() => {
    const controlador = new AbortController();
    cargar(controlador.signal);
    return () => controlador.abort();
  }, [cargar]);

  const usuariosVisibles = useMemo(() => {
    const consulta = busqueda.trim().toLocaleLowerCase('es-MX');
    return usuarios.filter((item) => {
      const coincideEstado = filtroEstado === 'todos' || item.estado_cuenta === filtroEstado;
      const texto = [
        item.nombre,
        item.correo,
        item.usuario,
        ...(item.roles ?? []),
      ].filter(Boolean).join(' ').toLocaleLowerCase('es-MX');
      return coincideEstado && (!consulta || texto.includes(consulta));
    });
  }, [usuarios, busqueda, filtroEstado]);

  const guardar = async (datos) => {
    setErrorModal('');
    setActualizando(modal.usuario?.id ?? 'nuevo');
    try {
      if (modal.usuario) {
        const actualizado = await apiSuperAdmin.actualizar(modal.usuario.id, datos);
        setUsuarios((actuales) => actuales.map((item) => (
          item.id === actualizado.id ? { ...item, ...actualizado } : item
        )));
      } else {
        const creado = await apiSuperAdmin.crear(datos);
        setUsuarios((actuales) => [creado, ...actuales]);
      }
      setModal(null);
    } catch (err) {
      setErrorModal(err.message || 'No se pudo guardar la cuenta.');
    } finally {
      setActualizando('');
    }
  };

  const cambiarEstado = async (item) => {
    const nuevoEstado = item.estado_cuenta === 'active' ? 'deactivated' : 'active';
    const accion = nuevoEstado === 'active' ? 'activar' : 'desactivar';
    if (!window.confirm(`¿${accion[0].toUpperCase()}${accion.slice(1)} la cuenta de ${item.correo ?? item.nombre}?`)) return;

    setError('');
    setActualizando(item.id);
    try {
      const actualizado = await apiSuperAdmin.cambiarEstado(item.id, nuevoEstado);
      setUsuarios((actuales) => actuales.map((actual) => (
        actual.id === actualizado.id ? { ...actual, ...actualizado } : actual
      )));
    } catch (err) {
      setError(err.message || `No se pudo ${accion} la cuenta.`);
    } finally {
      setActualizando('');
    }
  };

  const eliminar = async (item) => {
    if (!window.confirm(`Esta acción elimina la cuenta de ${item.correo ?? item.nombre} y sus reportes. ¿Continuar?`)) return;

    setError('');
    setActualizando(item.id);
    try {
      await apiSuperAdmin.eliminar(item.id);
      setUsuarios((actuales) => actuales.filter((actual) => actual.id !== item.id));
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la cuenta.');
    } finally {
      setActualizando('');
    }
  };

  const activos = usuarios.filter((item) => item.estado_cuenta === 'active').length;
  const administradoresRuta = usuarios.filter((item) => item.roles?.includes('route_admin')).length;

  return (
    <div className="admin-content superadmin-user-management">
      <div className="page-header superadmin-header">
        <div>
          <h2 className="page-title">Gestión de usuarios</h2>
          <p className="page-subtitle">Administra las cuentas y los administradores de rutas del sistema.</p>
        </div>
        <button className="btn-primary" onClick={() => {
          setErrorModal('');
          setModal({ usuario: null });
        }}>
          <span aria-hidden="true">＋</span> Registrar usuario
        </button>
      </div>

      {error && <div className="admin-alert-error" role="alert">{error}</div>}

      <div className="superadmin-resumen" aria-label="Resumen de usuarios">
        <div><span>Cuentas registradas</span><strong>{cargando ? '—' : usuarios.length}</strong></div>
        <div><span>Cuentas activas</span><strong>{cargando ? '—' : activos}</strong></div>
        <div><span>Administradores de rutas</span><strong>{cargando ? '—' : administradoresRuta}</strong></div>
      </div>

      <section className="admin-panel" aria-labelledby="superadmin-tabla-titulo">
        <div className="admin-panel-header superadmin-toolbar">
          <div>
            <h3 className="admin-panel-titulo" id="superadmin-tabla-titulo">Directorio de cuentas</h3>
            <p className="panel-sub">{usuariosVisibles.length} resultado{usuariosVisibles.length === 1 ? '' : 's'}</p>
          </div>
          <div className="superadmin-filtros">
            <label className="admin-form-group">
              <span className="admin-label">Buscar</span>
              <input
                className="admin-input"
                type="search"
                value={busqueda}
                onChange={(event) => setBusqueda(event.target.value)}
                placeholder="Nombre, correo o rol"
              />
            </label>
            <label className="admin-form-group">
              <span className="admin-label">Estado</span>
              <select className="admin-select" value={filtroEstado} onChange={(event) => setFiltroEstado(event.target.value)}>
                <option value="todos">Todos</option>
                <option value="active">Activos</option>
                <option value="deactivated">Desactivados</option>
              </select>
            </label>
            <button className="btn-secondary" onClick={() => cargar()} disabled={cargando}>
              {cargando ? 'Cargando…' : 'Actualizar'}
            </button>
          </div>
        </div>

        {cargando ? (
          <div className="tabla-vacia" role="status">Cargando usuarios…</div>
        ) : usuariosVisibles.length === 0 ? (
          <div className="tabla-vacia">
            <div className="tabla-vacia-texto">
              {error ? 'No fue posible consultar las cuentas.' : 'No hay cuentas para este filtro.'}
            </div>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table superadmin-table">
              <caption className="superadmin-sr-only">Cuentas registradas en LagunaBus</caption>
              <thead>
                <tr>
                  <th scope="col">Usuario</th>
                  <th scope="col">Rol</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Registro</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuariosVisibles.map((item) => {
                  const esSuperAdmin = item.roles?.includes('application_admin');
                  const esCuentaPropia = item.id === sesion?.id;
                  const roles = etiquetasRoles(item.roles);
                  return (
                    <tr key={item.id}>
                      <td data-label="Usuario">
                        <strong>{item.nombre || 'Sin nombre'}</strong>
                        <span className="superadmin-identidad">{item.correo || 'Correo no disponible'}</span>
                        {item.usuario && <span className="superadmin-identidad">@{item.usuario}</span>}
                      </td>
                      <td data-label="Rol">
                        {esSuperAdmin ? (
                          <span className="superadmin-badge superadmin-badge--root">SuperAdmin</span>
                        ) : roles.length ? roles.map((rol) => (
                          <span className="superadmin-badge" key={rol}>{rol}</span>
                        )) : <span className="superadmin-badge">Usuario</span>}
                      </td>
                      <td data-label="Estado">
                        <span className={`superadmin-estado superadmin-estado--${item.estado_cuenta}`}>
                          {item.estado_cuenta === 'active' ? 'Activo' : 'Desactivado'}
                        </span>
                      </td>
                      <td data-label="Registro">
                        {item.fecha_creacion
                          ? new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' }).format(new Date(item.fecha_creacion))
                          : '—'}
                      </td>
                      <td data-label="Acciones">
                        <div className="superadmin-acciones">
                          <button
                            className="superadmin-accion"
                            onClick={() => {
                              setErrorModal('');
                              setModal({ usuario: item });
                            }}
                            disabled={actualizando === item.id}
                          >
                            Editar
                          </button>
                          {!esSuperAdmin && (
                            <>
                              <button
                                className="superadmin-accion"
                                onClick={() => cambiarEstado(item)}
                                disabled={actualizando === item.id}
                              >
                                {item.estado_cuenta === 'active' ? 'Desactivar' : 'Activar'}
                              </button>
                              <button
                                className="superadmin-accion superadmin-accion--peligro"
                                onClick={() => eliminar(item)}
                                disabled={esCuentaPropia || actualizando === item.id}
                                title={esCuentaPropia ? 'No puedes eliminar tu propia cuenta.' : undefined}
                              >
                                Eliminar
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal && (
        <ModalUsuario
          usuario={modal.usuario}
          guardando={Boolean(actualizando)}
          error={errorModal}
          onCerrar={() => setModal(null)}
          onGuardar={guardar}
        />
      )}
    </div>
  );
}
