import type { CatchRecord } from '../types/catch';
import { buildLocationLabel } from './geo';

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function formatWeight(catchRecord: CatchRecord): string {
  if (catchRecord.weight == null) return '—';
  return catchRecord.units === 'imperial'
    ? `${catchRecord.weight} lb`
    : `${catchRecord.weight} kg`;
}

export function formatLength(catchRecord: CatchRecord): string {
  if (catchRecord.length == null) return '—';
  return catchRecord.units === 'imperial'
    ? `${catchRecord.length} in`
    : `${catchRecord.length} cm`;
}

export function formatLocation(catchRecord: CatchRecord): string {
  const loc = catchRecord.location;
  const composed = buildLocationLabel(loc.spotName ?? '', loc.area ?? '');
  if (composed) return composed;
  if (loc.label?.trim()) return loc.label.trim();
  if (loc.lat != null && loc.lng != null) {
    return `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`;
  }
  return 'No location';
}
