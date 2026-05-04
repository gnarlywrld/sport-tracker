import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';

// SVG ikony místo externích URL — vyhýbáme se problémům s cestami při bundlování
function makePinIcon(color: string): L.DivIcon {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="36" viewBox="0 0 24 36">
      <path d="M12 0C5.373 0 0 5.373 0 12c0 9 12 24 12 24S24 21 24 12C24 5.373 18.627 0 12 0z"
            fill="${color}" stroke="#fff" stroke-width="1.5"/>
      <circle cx="12" cy="12" r="5" fill="#fff"/>
    </svg>`.trim();
  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [24, 36],
    iconAnchor: [12, 36],
    popupAnchor: [0, -36],
  });
}

const greenIcon = makePinIcon('#86C232');
const redIcon   = makePinIcon('#e74c3c');

interface Point { lat: number; lng: number }

function FitBounds({ positions }: { positions: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 1) {
      map.fitBounds(L.latLngBounds(positions), { padding: [24, 24] });
    } else if (positions.length === 1) {
      map.setView(positions[0], 15);
    }
  // positions je memoizováno v rodiči — bezpečné použít jako závislost
   
  }, [map, positions]);
  return null;
}

interface Props {
  trackPoints: Point[];
}

export default function ActivityMap({ trackPoints }: Props) {
  const positions = useMemo<[number, number][]>(
    () => trackPoints.map((p) => [p.lat, p.lng]),
    [trackPoints],
  );

  if (positions.length === 0) {
    return <p style={{ color: 'var(--text-secondary)' }}>Žádná data trasy</p>;
  }

  const start = positions[0];
  const end   = positions[positions.length - 1];

  return (
    <div style={{
      position: 'relative',
      zIndex: 0,
      overflow: 'hidden',
      borderRadius: '8px',
      isolation: 'isolate',
    }}>
      <MapContainer
        center={start}
        zoom={14}
        style={{ height: '400px', width: '100%' }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds positions={positions} />
        <Polyline positions={positions} color="#86C232" weight={3} opacity={0.9} />
        <Marker position={start} icon={greenIcon} />
        <Marker position={end}   icon={redIcon}   />
      </MapContainer>
    </div>
  );
}
