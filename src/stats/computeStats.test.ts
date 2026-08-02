import { describe, expect, it } from 'vitest';
import type { CatchRecord } from '../types/catch';
import { emptyLocation } from '../types/catch';
import { computeStats, filterCatchesByRange } from './computeStats';

function catchOf(
  partial: Partial<CatchRecord> & Pick<CatchRecord, 'id' | 'species'>
): CatchRecord {
  return {
    weight: null,
    length: null,
    units: 'imperial',
    notes: '',
    caughtAt: '2026-08-01T12:00:00.000Z',
    location: emptyLocation(),
    photoUri: null,
    gear: {
      rod: '',
      reel: '',
      line: '',
      lureOrBait: '',
      technique: '',
      depth: '',
    },
    released: true,
    createdAt: '2026-08-01T12:00:00.000Z',
    updatedAt: '2026-08-01T12:00:00.000Z',
    ...partial,
  };
}

describe('computeStats', () => {
  const sample: CatchRecord[] = [
    catchOf({
      id: '1',
      species: 'Largemouth Bass',
      weight: 4,
      length: 18,
      released: true,
      photoUri: 'x',
      gear: {
        rod: 'r',
        reel: '',
        line: '',
        lureOrBait: 'Senko',
        technique: 'Texas rig',
        depth: '',
      },
      location: {
        ...emptyLocation(),
        spotName: 'North pier',
        area: 'Wellington, Florida',
      },
    }),
    catchOf({
      id: '2',
      species: 'largemouth bass',
      weight: 5,
      length: 20,
      released: false,
      gear: {
        rod: '',
        reel: '',
        line: '',
        lureOrBait: 'Senko',
        technique: 'Wacky',
        depth: '',
      },
      location: {
        ...emptyLocation(),
        spotName: 'North pier',
        area: 'Wellington, Florida',
      },
    }),
    catchOf({
      id: '3',
      species: 'Bluegill',
      weight: 0.5,
      length: 8,
      units: 'imperial',
      gear: {
        rod: '',
        reel: '',
        line: '',
        lureOrBait: 'Worm',
        technique: 'Bobber',
        depth: '',
      },
      location: {
        ...emptyLocation(),
        spotName: 'South bank',
        area: 'Wellington, Florida',
      },
    }),
  ];

  it('counts totals and released', () => {
    const stats = computeStats(sample, 'all');
    expect(stats.total).toBe(3);
    // catch 1 released true, catch 2 false, catch 3 default true
    expect(stats.released).toBe(2);
    expect(stats.kept).toBe(1);
    expect(stats.withPhoto).toBe(1);
    expect(stats.speciesCount).toBe(2);
  });

  it('finds heaviest and longest overall', () => {
    const stats = computeStats(sample, 'all');
    expect(stats.heaviest?.catchRecord.id).toBe('2');
    expect(stats.heaviest?.value).toBe(5);
    expect(stats.longest?.catchRecord.id).toBe('2');
    expect(stats.longest?.value).toBe(20);
  });

  it('ranks species case-insensitively', () => {
    const stats = computeStats(sample, 'all');
    expect(stats.bySpecies[0].count).toBe(2);
    expect(stats.bySpecies[0].label.toLowerCase()).toContain('bass');
  });

  it('ranks spots and lures', () => {
    const stats = computeStats(sample, 'all');
    expect(stats.bySpot[0].label).toContain('North pier');
    expect(stats.bySpot[0].count).toBe(2);
    expect(stats.byLure[0].label).toBe('Senko');
    expect(stats.byLure[0].count).toBe(2);
  });

  it('compares mixed units by converting to metric', () => {
    const mixed = [
      catchOf({
        id: 'm1',
        species: 'A',
        weight: 10,
        units: 'imperial', // ~4.5 kg
      }),
      catchOf({
        id: 'm2',
        species: 'B',
        weight: 5,
        units: 'metric', // 5 kg heavier
      }),
    ];
    const stats = computeStats(mixed, 'all');
    expect(stats.heaviest?.catchRecord.id).toBe('m2');
  });
});

describe('filterCatchesByRange', () => {
  it('keeps all for all-time range', () => {
    const list = [
      catchOf({ id: '1', species: 'A', caughtAt: '2020-01-01T00:00:00.000Z' }),
    ];
    expect(filterCatchesByRange(list, 'all')).toHaveLength(1);
  });
});
