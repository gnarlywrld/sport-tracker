import { useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  ChartDataset,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import styles from './ActivityChart.module.css';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip);

interface TrackPoint {
  lat: number;
  lng: number;
  timestamp: string;
  elevation?: number | null;
  heartRate?: number | null;
}

interface Props {
  trackPoints: TrackPoint[];
}

const GRID_COLOR = 'rgba(71, 75, 79, 0.5)';
const TICK_COLOR = '#6B6E70';
const COLOR_PACE = '#86C232';
const COLOR_ELEV = '#38bdf8';
const COLOR_HR   = '#f87171';

function calcPace(points: TrackPoint[]): (number | null)[] {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const pace: (number | null)[] = [null];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const dLat = toRad(curr.lat - prev.lat);
    const dLng = toRad(curr.lng - prev.lng);
    const a = Math.sin(dLat / 2) ** 2
      + Math.cos(toRad(prev.lat)) * Math.cos(toRad(curr.lat)) * Math.sin(dLng / 2) ** 2;
    const dist = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const dt = (new Date(curr.timestamp).getTime() - new Date(prev.timestamp).getTime()) / 1000;
    if (dist < 1 || dt <= 0) { pace.push(null); continue; }
    const paceVal = dt / 60 / (dist / 1000);
    pace.push(paceVal > 30 ? null : +paceVal.toFixed(2));
  }
  return pace;
}

export default function ActivityChart({ trackPoints }: Props) {
  const [showPace, setShowPace] = useState(true);
  const [showElevation, setShowElevation] = useState(true);
  const [showHR, setShowHR] = useState(true);

  if (trackPoints.length < 2) {
    return <p className={styles.empty}>Nedostatek dat pro graf</p>;
  }

  const t0 = new Date(trackPoints[0].timestamp).getTime();
  const labels = trackPoints.map((p) =>
    ((new Date(p.timestamp).getTime() - t0) / 60000).toFixed(1)
  );

  const paceData = calcPace(trackPoints);
  const elevationData = trackPoints.map((p) => p.elevation ?? null);
  const hrData = trackPoints.map((p) => p.heartRate ?? null);
  const hasHR = hrData.some((v) => v !== null);

  const datasets = [
    showPace && {
      label: 'Tempo (min/km)',
      data: paceData,
      borderColor: COLOR_PACE,
      backgroundColor: 'transparent',
      tension: 0.3,
      pointRadius: 0,
      yAxisID: 'yPace',
      spanGaps: true,
    },
    showElevation && {
      label: 'Nadmořská výška (m)',
      data: elevationData,
      borderColor: COLOR_ELEV,
      backgroundColor: 'transparent',
      tension: 0.3,
      pointRadius: 0,
      yAxisID: 'yElev',
      spanGaps: true,
    },
    hasHR && showHR && {
      label: 'Tepová frekvence (bpm)',
      data: hrData,
      borderColor: COLOR_HR,
      backgroundColor: 'transparent',
      tension: 0.3,
      pointRadius: 0,
      yAxisID: 'yHR',
      spanGaps: true,
    },
  ].filter(Boolean) as ChartDataset<'line', (number | null)[]>[];

  const options = {
    responsive: true,
    interaction: { mode: 'index' as const, intersect: false },
    plugins: { legend: { display: false } },
    scales: {
      x: {
        grid: { color: GRID_COLOR },
        ticks: { color: TICK_COLOR, maxTicksLimit: 10 },
        title: { display: true, text: 'Čas (min)', color: TICK_COLOR },
      },
      yPace: {
        type: 'linear' as const,
        position: 'left' as const,
        reverse: true,
        display: showPace,
        grid: { color: GRID_COLOR, drawOnChartArea: showPace },
        ticks: { color: TICK_COLOR },
        title: { display: true, text: 'Tempo (min/km)', color: TICK_COLOR },
      },
      yElev: {
        type: 'linear' as const,
        position: 'right' as const,
        display: showElevation,
        grid: { color: GRID_COLOR, drawOnChartArea: !showPace && showElevation },
        ticks: { color: TICK_COLOR },
        title: { display: true, text: 'Výška (m)', color: TICK_COLOR },
      },
      yHR: {
        type: 'linear' as const,
        position: 'right' as const,
        display: hasHR && showHR,
        grid: { drawOnChartArea: false },
        ticks: { color: TICK_COLOR },
        title: { display: true, text: 'Tepová frekvence', color: TICK_COLOR },
      },
    },
  };

  return (
    <div>
      <div className={styles.toggles}>
        <button
          className={`${styles.toggle} ${showPace ? styles.active : ''}`}
          style={{ '--color': COLOR_PACE } as React.CSSProperties}
          onClick={() => setShowPace((v) => !v)}
        >
          Tempo
        </button>
        <button
          className={`${styles.toggle} ${showElevation ? styles.active : ''}`}
          style={{ '--color': COLOR_ELEV } as React.CSSProperties}
          onClick={() => setShowElevation((v) => !v)}
        >
          Nadmořská výška
        </button>
        {hasHR && (
          <button
            className={`${styles.toggle} ${showHR ? styles.active : ''}`}
            style={{ '--color': COLOR_HR } as React.CSSProperties}
            onClick={() => setShowHR((v) => !v)}
          >
            Tepová frekvence
          </button>
        )}
      </div>
      <Line data={{ labels, datasets }} options={options} />
    </div>
  );
}
