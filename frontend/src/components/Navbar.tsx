import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/useAuth';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { userEmail, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className={styles.navbar}>
      <span className={styles.logo} onClick={() => navigate('/dashboard')}>
        ⚡ SPORT TRACKER
      </span>
      <div className={styles.right}>
        {userEmail && <span className={styles.email}>{userEmail}</span>}
        <button className={styles.logoutBtn} onClick={handleLogout}>
          Odhlásit se
        </button>
      </div>
    </nav>
  );
}
