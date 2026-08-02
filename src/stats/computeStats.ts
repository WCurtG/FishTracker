import type { CatchRecord } from '../types/catch';
import { buildLocationLabel } from '../utils/geo';

export type StatsRange = 'all' | 'month' | 'year';

export type CountRow = {
  key: string;
  label: string;
  count: number;
};

export type PersonalBest = {
  catchRecord: CatchRecord;
  /** Value in original units for display. */
  value: number;
  /** Normalized metric value used for ranking. */
  metricValue: number;
};

export type CatchStats = {
  range: StatsRange;
  total: number;
  released: number;
  kept: number;
  withPhoto: number;
  speciesCount: number;
  bySpecies: CountRow[];
  bySpot: CountRow[];
  byLure: CountRow[];
  byTechnique: CountRow[];
  longest: PersonalBest | null;
  heaviest: PersonalBest | null;
  /** Per-species personal bests (by length, then weight). */
  speciesPBs: Array<{
    species: string;
    longest: PersonalBest | null;
    heaviest: PersonalBest | null;
    count: number;
  }>;
};

function startOfRange(range: StatsRange, now = new Date()): Date | null {
  if (range === 'all') return null;
  const d = new Date(now);
  if (range === 'month') {
    return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
  }
  // year
  return new Date(d.getFullYear(), 0, 1, 0, 0, 0, 0);
}

export function filterCatchesByRange(
  catches: CatchRecord[],
  range: StatsRange
): CatchRecord[] {
  const start = startOfRange(range);
  if (!start) return catches;
  const startMs = start.getTime();
  return catches.filter((c) => {
    const t = new Date(c.caughtAt).getTime();
    return Number.isFinite(t) && t >= startMs;
  });
}

function weightToKg(value: number, units: CatchRecord['units']): number {
  return units === 'imperial' ? value * 0.45359237 : value;
}

function lengthToCm(value: number, units: CatchRecord['units']): number {
  return units === 'imperial' ? value * 2.54 : value;
}

function normalizeKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

function displayLabel(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

function countBy(
  items: string[],
  limit = 8
): CountRow[] {
  const map = new Map<string, { label: string; count: number }>();
  for (const raw of items) {
    const label = displayLabel(raw);
    if (!label) continue;
    const key = normalizeKey(label);
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(key, { label, count: 1 });
    }
  }
  return [...map.entries()]
    .map(([key, v]) => ({ key, label: v.label, count: v.count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit);
}

function spotLabel(c: CatchRecord): string {
  const composed = buildLocationLabel(
    c.location.spotName ?? '',
    c.location.area ?? ''
  );
  if (composed) return composed;
  if (c.location.label?.trim()) return c.location.label.trim();
  return '';
}

function findHeaviest(catches: CatchRecord[]): PersonalBest | null {
  let best: PersonalBest | null = null;
  for (const c of catches) {
    if (c.weight == null || !Number.isFinite(c.weight)) continue;
    const metricValue = weightToKg(c.weight, c.units);
    if (!best || metricValue > best.metricValue) {
      best = { catchRecord: c, value: c.weight, metricValue };
    }
  }
  return best;
}

function findLongest(catches: CatchRecord[]): PersonalBest | null {
  let best: PersonalBest | null = null;
  for (const c of catches) {
    if (c.length == null || !Number.isFinite(c.length)) continue;
    const metricValue = lengthToCm(c.length, c.units);
    if (!best || metricValue > best.metricValue) {
      best = { catchRecord: c, value: c.length, metricValue };
    }
  }
  return best;
}

export function computeStats(
  allCatches: CatchRecord[],
  range: StatsRange = 'all'
): CatchStats {
  const catches = filterCatchesByRange(allCatches, range);

  const bySpeciesMap = new Map<string, CatchRecord[]>();
  for (const c of catches) {
    const label = displayLabel(c.species) || 'Unknown';
    const key = normalizeKey(label);
    const list = bySpeciesMap.get(key) ?? [];
    list.push(c);
    bySpeciesMap.set(key, list);
    // keep first-seen display label on first record
    if (list.length === 1 && label !== 'Unknown') {
      // no-op; label taken from first catch below
    }
  }

  const speciesPBs = [...bySpeciesMap.entries()]
    .map(([key, list]) => {
      const species =
        displayLabel(list[0]?.species || '') ||
        (key === 'unknown' ? 'Unknown' : key);
      return {
        species,
        count: list.length,
        longest: findLongest(list),
        heaviest: findHeaviest(list),
      };
    })
    .sort((a, b) => b.count - a.count || a.species.localeCompare(b.species));

  return {
    range,
    total: catches.length,
    released: catches.filter((c) => c.released).length,
    kept: catches.filter((c) => !c.released).length,
    withPhoto: catches.filter((c) => Boolean(c.photoUri)).length,
    speciesCount: bySpeciesMap.size,
    bySpecies: countBy(
      catches.map((c) => c.species || 'Unknown'),
      12
    ),
    bySpot: countBy(catches.map(spotLabel), 8),
    byLure: countBy(
      catches.map((c) => c.gear.lureOrBait),
      8
    ),
    byTechnique: countBy(
      catches.map((c) => c.gear.technique),
      6
    ),
    longest: findLongest(catches),
    heaviest: findHeaviest(catches),
    speciesPBs,
  };
}

export function formatPbWeight(pb: PersonalBest): string {
  const u = pb.catchRecord.units === 'imperial' ? 'lb' : 'kg';
  return `${pb.value} ${u}`;
}

export function formatPbLength(pb: PersonalBest): string {
  const u = pb.catchRecord.units === 'imperial' ? 'in' : 'cm';
  return `${pb.value} ${u}`;
}

export function rangeLabel(range: StatsRange): string {
  switch (range) {
    case 'month':
      return 'This month';
    case 'year':
      return 'This year';
    default:
      return 'All time';
  }
}
