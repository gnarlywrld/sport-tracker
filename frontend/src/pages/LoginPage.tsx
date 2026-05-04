import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/useAuth';
import styles from './AuthPage.module.css';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      if (msg?.includes('e-mail') || msg?.includes('heslo')) {
        setError('Neplatný e-mail nebo heslo');
      } else {
        setError(msg ?? 'Chyba při přihlášení');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <h2 className={styles.title}>Přihlásit se</h2>
        {error && <p className={styles.error}>{error}</p>}
        <label className={styles.label}>
          E-mail
          <input
            className={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vas@email.cz"
            required
            autoFocus
          />
        </label>
        <label className={styles.label}>
          Heslo
          <input
            className={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </label>
        <button className={styles.button} type="submit" disabled={loading}>
          {loading ? 'Přihlašuji…' : 'Přihlásit se'}
        </button>
        <p className={styles.hint}>
          Nemáte účet? <Link to="/register">Registrovat se</Link>
        </p>
      </form>
    </div>
  );
}
