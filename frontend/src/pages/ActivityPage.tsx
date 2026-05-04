import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import client from '../api/client';
import ActivityMap from '../components/ActivityMap';
import ActivityChart from '../components/ActivityChart';
import { formatDistance, formatDate } from '../utils/format';
import styles from './ActivityPage.module.css';

interface TrackPoint {
  id: number;
  lat: number;
  lng: number;
  elevation: number | null;
  heartRate: number | null;
  timestamp: string;
}

interface Activity {
  id: number;
  title: string;
  type: string;
  date: string;
  duration: number;
  distance: number;
  elevationGain: number;
  avgPace: number | null;
  avgHeartRate: number | null;
  trackPoints: TrackPoint[];
}

const TYPE_LABELS: Record<string, string> = {
  RUN: 'Běh',
  BIKE: 'Kolo',
  SWIM: 'Plavání',
  OTHER: 'Jiné',
};

function formatDuration(s: number): string {
  const h = Math.floor(s / 3600).toString().padStart(2, '0');
  const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
  const sec = (s % 60).toString().padStart(2, '0');
  return `${h}:${m}:${sec}`;
}

export default function ActivityPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activity, setActivity] = useState<Activity | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    client.get<Activity>(`/activities/${id}`)
      .then(({ data }) => setActivity(data))
      .catch(() => setError('Aktivitu se nepodařilo načíst'));
  }, [id]);

  if (error) return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <p className={styles.error}>{error}</p>
        <button className={styles.back} onClick={() => navigate('/dashboard')}>← Zpět na dashboard</button>
      </div>
    </div>
  );

  if (!activity) return (
    <div className={styles.page}>
      <div className={styles.inner}><p className={styles.loading}>Načítám…</p></div>
    </div>
  );

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <button className={styles.back} onClick={() => navigate('/dashboard')}>
          ← Zpět na dashboard
        </button>

        <div className={styles.header}>
          <h1 className={styles.title}>{activity.title}</h1>
        </div>

        <div className={styles.meta}>
          <span className={styles.badge}>{TYPE_LABELS[activity.type] ?? activity.type}</span>
          <span>{formatDate(activity.date)}</span>
        </div>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Vzdálenost</span>
            <span className={styles.statValue}>{formatDistance(activity.distance)}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Čas</span>
            <span className={styles.statValue}>{formatDuration(activity.duration)}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Převýšení</span>
            <span className={styles.statValue}>{Math.round(activity.elevationGain)} m</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Průměrné tempo</span>
            <span className={styles.statValue}>
              {activity.avgPace !== null ? `${activity.avgPace.toFixed(1)} min/km` : '—'}
            </span>
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>TRASA</h2>
          <ActivityMap trackPoints={activity.trackPoints} />
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>VÝKONNOSTNÍ GRAFY</h2>
          <ActivityChart trackPoints={activity.trackPoints} />
        </div>
      </div>
    </div>
  );
}
