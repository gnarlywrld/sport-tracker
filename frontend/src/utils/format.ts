export function formatDistance(meters: number): string {
  return (meters / 1000).toFixed(2) + ' km';
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('cs-CZ', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
