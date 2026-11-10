import { createContext, useState, useEffect } from 'react';
import { apiAuth } from '../services/apiAuth.js';

export const AuthContext = createContext();

const TOKEN_KEY = 'lb_token';

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setCargando(false);
      return;
    }
    apiAuth.verificar(token)
      .then(data => setUsuario(data.usuario))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setCargando(false));
  }, []);

  const login = async ({ correo, contrasena }) => {
    setCargando(true);
    try {
      const data = await apiAuth.login({ correo, contrasena });
      localStorage.setItem(TOKEN_KEY, data.token);
      setUsuario(data.usuario);
      return data.usuario;
    } finally {
      setCargando(false);
    }
  };

  const registro = async ({ nombre, correo, contrasena }) => {
    setCargando(true);
    try {
      const data = await apiAuth.registro({ nombre, correo, contrasena });
      if (data.token) {
        localStorage.setItem(TOKEN_KEY, data.token);
        setUsuario(data.usuario);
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
    }}>
      {children}
    </AuthContext.Provider>
  );
}
