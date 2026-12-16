// frontend/src/contexts/AuthContext.jsx
import { createContext, useContext, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('soligest_user');
    return saved ? JSON.parse(saved) : null;
  });

  async function login(email, senha) {
    const res = await authService.login(email, senha);
    localStorage.setItem('soligest_token', res.token);
    localStorage.setItem('soligest_user', JSON.stringify(res.gestor));
    setUser(res.gestor);
    return res.gestor;
  }

  function logout() {
    localStorage.removeItem('soligest_token');
    localStorage.removeItem('soligest_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: Boolean(user), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}