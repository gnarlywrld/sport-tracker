import { useState, ReactNode } from 'react';
import client from '../api/client';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [userEmail, setUserEmail] = useState<string | null>(() => localStorage.getItem('userEmail'));

  const login = async (email: string, password: string) => {
    const { data } = await client.post<{ token: string }>('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    localStorage.setItem('userEmail', email);
    setToken(data.token);
    setUserEmail(email);
  };

  const register = async (name: string, email: string, password: string) => {
    const { data } = await client.post<{ token: string }>('/auth/register', { name, email, password });
    localStorage.setItem('token', data.token);
    localStorage.setItem('userEmail', email);
    setToken(data.token);
    setUserEmail(email);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');
    setToken(null);
    setUserEmail(null);
  };

  return (
    <AuthContext.Provider value={{ token, userEmail, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
