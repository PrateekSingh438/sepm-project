import { createContext, useContext, useMemo, useState } from 'react';
import client from '../api/client';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('hostel_token'));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hostel_user') || 'null');
    } catch {
      return null;
    }
  });
  async function login(email, password) {
    const { data } = await client.post('/auth/login', { email, password });
    setToken(data.data.token);
    setUser(data.data.user);
    localStorage.setItem('hostel_token', data.data.token);
    localStorage.setItem('hostel_user', JSON.stringify(data.data.user));
    return data.data.user;
  }
  function logout() {
    localStorage.removeItem('hostel_token');
    localStorage.removeItem('hostel_user');
    setToken(null);
    setUser(null);
  }
  const value = useMemo(() => ({ token, user, login, logout }), [token, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  return useContext(AuthContext);
}
