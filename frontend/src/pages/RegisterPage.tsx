import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/useAuth';
import styles from './AuthPage.module.css';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(name, email, password);
      navigate('/dashboard');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      if (msg?.includes('již existuje')) {
        setError('Uživatel s tímto e-mailem již existuje');
      } else {
        setError(msg ?? 'Chyba při registraci');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <h2 className={styles.title}>Registrovat se</h2>
        {error && <p className={styles.error}>{error}</p>}
        <label className={styles.label}>
          Jméno
          <input
            className={styles.input}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jan Novák"
            required
            autoFocus
          />
        </label>
        <label className={styles.label}>
          E-mail
          <input
            className={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vas@email.cz"
            required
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
            minLength={6}
          />
        </label>
        <button className={styles.button} type="submit" disabled={loading}>
          {loading ? 'Registruji…' : 'Registrovat se'}
        </button>
        <p className={styles.hint}>
          Máte již účet? <Link to="/login">Přihlásit se</Link>
        </p>
      </form>
    </div>
  );
}
