import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import client from '../api/client';
import { formatDistance, formatDate } from '../utils/format';
import styles from './DashboardPage.module.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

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
}

const TYPE_LABELS: Record<string, string> = {
  RUN: 'Běh',
  BIKE: 'Kolo',
  SWIM: 'Plavání',
  OTHER: 'Jiné',
};

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m ${s}s`;
}

function weekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  return d;
}

function useWeeklyChart(activities: Activity[]) {
  return useMemo(() => {
    const now = new Date();
    const weeks: Date[] = [];
    for (let i = 7; i >= 0; i--) {
      const d = weekStart(new Date(now));
      d.setDate(d.getDate() - i * 7);
      weeks.push(d);
    }
    const labels = weeks.map((w) =>
      `${w.getDate().toString().padStart(2, '0')}.${(w.getMonth() + 1).toString().padStart(2, '0')}`
    );
    const data = weeks.map((weekMon) => {
      const weekEnd = new Date(weekMon);
      weekEnd.setDate(weekEnd.getDate() + 7);
      const km = activities
        .filter((a) => { const d = new Date(a.date); return d >= weekMon && d < weekEnd; })
        .reduce((sum, a) => sum + a.distance / 1000, 0);
      return +km.toFixed(2);
    });
    return { labels, data };
  }, [activities]);
}

const GRID_COLOR = 'rgba(71, 75, 79, 0.5)';
const TICK_COLOR = '#6B6E70';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'RUN' | 'BIKE' | 'SWIM' | 'OTHER'>('RUN');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    client.get<Activity[]>('/activities')
      .then(({ data }) => setActivities(data))
      .catch(() => setLoadError('Aktivity se nepodařilo načíst'))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Smazat aktivitu?')) return;
    try {
      await client.delete(`/activities/${id}`);
      setActivities((prev) => prev.filter((a) => a.id !== id));
    } catch {
      alert('Aktivitu se nepodařilo smazat');
    }
  };

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) { setUploadError('Vyberte GPX soubor'); return; }
    setUploadError('');
    setUploading(true);
    try {
      const form = new FormData();
      form.append('title', title);
      form.append('type', type);
      form.append('file', file);
      const { data } = await client.post<Activity>('/activities', form);
      setActivities((prev) => [data, ...prev]);
      setShowUpload(false);
      setTitle('');
      setFile(null);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setUploadError(msg ?? 'Chyba při nahrávání');
    } finally {
      setUploading(false);
    }
  };

  const stats = useMemo(() => ({
    count: activities.length,
    distanceKm: +(activities.reduce((s, a) => s + a.distance, 0) / 1000).toFixed(1),
    durationH: +(activities.reduce((s, a) => s + a.duration, 0) / 3600).toFixed(1),
    elevationM: Math.round(activities.reduce((s, a) => s + a.elevationGain, 0)),
  }), [activities]);

  const weekly = useWeeklyChart(activities);

  const chartData = {
    labels: weekly.labels,
    datasets: [{
      label: 'Vzdálenost (km)',
      data: weekly.data,
      backgroundColor: 'rgba(134, 194, 50, 0.7)',
      borderColor: '#86C232',
      borderWidth: 1,
      borderRadius: 4,
    }],
  };

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: GRID_COLOR },
        ticks: { color: TICK_COLOR },
        title: { display: true, text: 'km', color: TICK_COLOR },
      },
      x: {
        grid: { color: GRID_COLOR },
        ticks: { color: TICK_COLOR },
        title: { display: true, text: 'Týden (po)', color: TICK_COLOR },
      },
    },
  };

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <h1 className={styles.pageTitle}>MŮJ DASHBOARD</h1>

        {loadError && <p className={styles.error}>{loadError}</p>}

        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Aktivity celkem</span>
            <span className={styles.statValue}>{stats.count}</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Celková vzdálenost</span>
            <span className={styles.statValue}>{stats.distanceKm} <small>km</small></span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Celkový čas</span>
            <span className={styles.statValue}>{stats.durationH} <small>hod</small></span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Celkové převýšení</span>
            <span className={styles.statValue}>{stats.elevationM} <small>m</small></span>
          </div>
        </div>

        <div className={styles.chartSection}>
          <h2 className={styles.sectionTitle}>TÝDENNÍ POKROK</h2>
          <Bar data={chartData} options={chartOptions} />
        </div>

        <div className={styles.uploadSection}>
          <h2 className={styles.sectionTitle}>NAHRÁT AKTIVITU</h2>
          {!showUpload ? (
            <button className={styles.btnOutline} onClick={() => setShowUpload(true)}>
              + Nahrát GPX soubor
            </button>
          ) : (
            <form onSubmit={handleUpload}>
              {uploadError && <p className={styles.error}>{uploadError}</p>}
              <div className={styles.uploadRow}>
                <label className={styles.uploadLabel}>
                  Název aktivity
                  <input
                    className={styles.uploadInput}
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ranní běh"
                    required
                  />
                </label>
                <label className={styles.uploadLabel}>
                  Typ aktivity
                  <select
                    className={styles.uploadInput}
                    value={type}
                    onChange={(e) => setType(e.target.value as typeof type)}
                  >
                    {Object.entries(TYPE_LABELS).map(([val, label]) => (
                      <option key={val} value={val}>{label}</option>
                    ))}
                  </select>
                </label>
                <label className={styles.uploadLabel}>
                  GPX soubor
                  <input
                    className={styles.uploadInput}
                    type="file"
                    accept=".gpx"
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setFile(e.target.files?.[0] ?? null)}
                    required
                  />
                </label>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button className={styles.btnPrimary} type="submit" disabled={uploading}>
                  {uploading ? 'Nahrávám…' : 'Přidat aktivitu'}
                </button>
                <button type="button" className={styles.btnOutline} onClick={() => setShowUpload(false)}>
                  Zrušit
                </button>
              </div>
            </form>
          )}
        </div>

        <h2 className={styles.sectionTitle}>MOJE AKTIVITY</h2>
        {loading ? (
          <p className={styles.empty}>Načítám…</p>
        ) : activities.length === 0 ? (
          <p className={styles.empty}>Zatím žádné aktivity. Nahrajte první GPX soubor!</p>
        ) : (
          <div className={styles.list}>
            {activities.map((a) => (
              <div key={a.id} className={styles.card} onClick={() => navigate(`/activities/${a.id}`)}>
                <div className={styles.cardMain}>
                  <span className={styles.badge}>{TYPE_LABELS[a.type] ?? a.type}</span>
                  <h3 className={styles.cardTitle}>{a.title}</h3>
                  <p className={styles.cardDate}>{formatDate(a.date)}</p>
                </div>
                <div className={styles.cardStats}>
                  <span>{formatDistance(a.distance)}</span>
                  <span>{formatDuration(a.duration)}</span>
                  {a.elevationGain > 0 && <span>↑ {Math.round(a.elevationGain)} m</span>}
                  {a.avgPace !== null && <span>{a.avgPace.toFixed(1)} min/km</span>}
                </div>
                <button
                  className={styles.btnDelete}
                  onClick={(e) => { e.stopPropagation(); handleDelete(a.id); }}
                  title="Smazat"
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
