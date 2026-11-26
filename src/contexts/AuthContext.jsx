import { createContext, useState, useEffect, useRef } from 'react';
import { apiAuth } from '../services/apiAuth.js';

export const AuthContext = createContext();

const TOKEN_KEY = 'lb_token';

async function guardarCredenciales({ correo, contrasena, nombre }) {
  if (!('PasswordCredential' in window) || !navigator.credentials?.store) return;

  try {
    await navigator.credentials.store(new PasswordCredential({
      id: correo.trim().toLowerCase(),
      name: nombre || correo,
      password: contrasena,
    }));
  } catch {}
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const restauracion = useRef(null);

  useEffect(() => {
    let vigente = true;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setCargando(false);
      return;
    }

    if (!restauracion.current) {
      restauracion.current = apiAuth.verificar(token);
    }

    restauracion.current
      .then(data => { if (vigente) setUsuario(data.usuario); })
      .catch((err) => {
        if (!vigente) return;
        setUsuario(null);
        if (err.status === 401) localStorage.removeItem(TOKEN_KEY);
      })
      .finally(() => { if (vigente) setCargando(false); });

    return () => { vigente = false; };
  }, []);

  const login = async ({ correo, contrasena }) => {
    setCargando(true);
    try {
      const data = await apiAuth.login({ correo, contrasena });
      localStorage.setItem(TOKEN_KEY, data.token);
      setUsuario(data.usuario);
      void guardarCredenciales({ correo, contrasena, nombre: data.usuario.nombre });
      return data.usuario;
    } finally {
      setCargando(false);
    }
  };

  const registro = async ({ nombre, correo, usuario, contrasena }) => {
    setCargando(true);
    try {
      const data = await apiAuth.registro({ nombre, correo, usuario, contrasena });
      if (data.token) {
        localStorage.setItem(TOKEN_KEY, data.token);
        setUsuario(data.usuario);
        void guardarCredenciales({ correo, contrasena, nombre: data.usuario.nombre });
      }
      return data.usuario;
    } finally {
      setCargando(false);
    }
  };

  const logout = async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    setUsuario(null);
    if (token) apiAuth.logout(token).catch(() => {});
  };

  return (
    <AuthContext.Provider value={{
      usuario, cargando, login, registro, logout,
      estaAutenticado: !!usuario,
      setUsuario,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
