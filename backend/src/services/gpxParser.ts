import { parseStringPromise } from 'xml2js';

export interface TrackPoint {
  lat: number;
  lng: number;
  elevation?: number;
  heartRate?: number;
  timestamp: Date;
}

export interface GPXResult {
  trackPoints: TrackPoint[];
  distance: number;
  duration: number;
  elevationGain: number;
  avgPace: number;
  avgHeartRate?: number;
}

type GpxXmlNode = Record<string, unknown>;

interface GpxTrkpt {
  $: { lat: string; lon: string };
  ele?: string[];
  time?: string[];
  extensions?: GpxXmlNode[];
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function extractHeartRate(trkpt: GpxTrkpt): number | undefined {
  const ext = trkpt.extensions?.[0];
  if (!ext) return undefined;

  // Garmin ukládá HR pod různými prefixy jmenného prostoru (gpxtpx, ns3) podle verze firmware
  const tpeNode = (ext['gpxtpx:TrackPointExtension'] ??
    ext['ns3:TrackPointExtension'] ??
    ext['TrackPointExtension']) as GpxXmlNode[] | undefined;
  const tpe = tpeNode?.[0];
  if (tpe) {
    const hrArr = (tpe['gpxtpx:hr'] ?? tpe['ns3:hr'] ?? tpe['hr']) as string[] | undefined;
    const hr = hrArr?.[0];
    if (hr !== undefined) return parseInt(hr, 10);
  }

  // Polar a generická zařízení ukládají HR přímo v extensions bez obálky TrackPointExtension
  const hrArr = (ext['hr'] ?? ext['heartrate']) as string[] | undefined;
  const hr = hrArr?.[0];
  if (hr !== undefined) return parseInt(hr, 10);

  return undefined;
}

function resolveActivityDate(gpx: GpxXmlNode, rawPoints: GpxTrkpt[]): Date {
  // různá GPS zařízení ukládají čas do různých míst GPX struktury — procházíme v pořadí spolehlivosti
  const trkptTime = rawPoints[0]?.time?.[0];
  if (trkptTime) {
    const d = new Date(trkptTime);
    if (!isNaN(d.getTime())) {
      console.log('Date source: trackpoint');
      return d;
    }
  }

  const metadata = (gpx['metadata'] as GpxXmlNode[] | undefined)?.[0];
  const metadataTime = (metadata?.['time'] as string[] | undefined)?.[0];
  if (metadataTime) {
    const d = new Date(metadataTime);
    if (!isNaN(d.getTime())) {
      console.log('Date source: metadata');
      return d;
    }
  }

  const tracks = (gpx['trk'] ?? []) as GpxXmlNode[];
  for (const trk of tracks) {
    const segs = (trk['trkseg'] ?? []) as GpxXmlNode[];
    for (const seg of segs) {
      const pts = (seg['trkpt'] ?? []) as GpxTrkpt[];
      for (const pt of pts) {
        const t = pt.time?.[0];
        if (t) {
          const d = new Date(t);
          if (!isNaN(d.getTime())) {
            console.log('Date source: trackpoint (deep scan)');
            return d;
          }
        }
      }
    }
  }

  console.log('Date source: fallback');
  return new Date();
}

export async function parseGPX(fileBuffer: Buffer): Promise<GPXResult> {
  const xml = await parseStringPromise(fileBuffer.toString('utf-8'));

  const gpx = xml['gpx'] as GpxXmlNode | undefined;
  if (!gpx) throw new Error('Neplatný formát GPX: chybí kořenový element <gpx>');

  const trk = (gpx['trk'] as GpxXmlNode[] | undefined)?.[0];
  if (!trk) throw new Error('Neplatný formát GPX: chybí element <trk>');

  const trkseg = (trk['trkseg'] as GpxXmlNode[] | undefined)?.[0];
  if (!trkseg) throw new Error('Neplatný formát GPX: chybí element <trkseg>');

  const rawPoints = (trkseg['trkpt'] ?? []) as GpxTrkpt[];
  if (rawPoints.length === 0) throw new Error('GPX soubor neobsahuje žádné body trasy');

  const activityDate = resolveActivityDate(gpx, rawPoints);

  const trackPoints: TrackPoint[] = rawPoints.map((pt) => {
    const lat = parseFloat(pt.$.lat);
    const lng = parseFloat(pt.$.lon);
    const elevation = pt.ele?.[0] !== undefined ? parseFloat(pt.ele[0]) : undefined;
    const rawTime = pt.time?.[0];
    const parsed = rawTime ? new Date(rawTime) : null;
    const timestamp = parsed && !isNaN(parsed.getTime()) ? parsed : activityDate;
    const heartRate = extractHeartRate(pt);
    return { lat, lng, elevation, heartRate, timestamp };
  });

  let distance = 0;
  for (let i = 1; i < trackPoints.length; i++) {
    const prev = trackPoints[i - 1];
    const curr = trackPoints[i];
    distance += haversine(prev.lat, prev.lng, curr.lat, curr.lng);
  }

  const first = trackPoints[0].timestamp.getTime();
  const last = trackPoints[trackPoints.length - 1].timestamp.getTime();
  const durationSec = Math.round((last - first) / 1000);

  // počítáme pouze kladné delty — klesání se do převýšení nepočítá
  let elevationGain = 0;
  for (let i = 1; i < trackPoints.length; i++) {
    const prev = trackPoints[i - 1].elevation;
    const curr = trackPoints[i].elevation;
    if (prev !== undefined && curr !== undefined && curr > prev) {
      elevationGain += curr - prev;
    }
  }

  const distanceKm = distance / 1000;
  const durationMin = durationSec / 60;
  const avgPace = distanceKm > 0 ? durationMin / distanceKm : 0;

  const hrPoints = trackPoints.filter((p) => p.heartRate !== undefined);
  const avgHeartRate =
    hrPoints.length > 0
      ? Math.round(hrPoints.reduce((sum, p) => sum + p.heartRate!, 0) / hrPoints.length)
      : undefined;

  return { trackPoints, distance, duration: durationSec, elevationGain, avgPace, avgHeartRate };
}
