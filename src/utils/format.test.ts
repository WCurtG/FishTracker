import { describe, expect, it } from 'vitest';
import type { CatchRecord } from '../types/catch';
import { emptyLocation } from '../types/catch';
import {
  formatLength,
  formatLocation,
  formatWeight,
} from './format';

function baseCatch(overrides: Partial<CatchRecord> = {}): CatchRecord {
  return {
    id: 'c1',
    species: 'Bass',
    weight: 2.5,
    length: 18,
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
    ...overrides,
  };
}

describe('formatWeight / formatLength', () => {
  it('formats imperial and metric', () => {
    expect(formatWeight(baseCatch({ weight: 3, units: 'imperial' }))).toBe(
      '3 lb'
    );
    expect(formatWeight(baseCatch({ weight: 1.2, units: 'metric' }))).toBe(
      '1.2 kg'
    );
    expect(formatLength(baseCatch({ length: 20, units: 'imperial' }))).toBe(
      '20 in'
    );
    expect(formatLength(baseCatch({ length: 50, units: 'metric' }))).toBe(
      '50 cm'
    );
  });

  it('shows dash when missing', () => {
    expect(formatWeight(baseCatch({ weight: null }))).toBe('—');
    expect(formatLength(baseCatch({ length: null }))).toBe('—');
  });
});

describe('formatLocation', () => {
  it('prefers spotName · area', () => {
    const c = baseCatch({
      location: {
        ...emptyLocation(),
        spotName: 'Dock',
        area: 'Wellington, Florida',
        label: 'old label',
      },
    });
    expect(formatLocation(c)).toBe('Dock · Wellington, Florida');
  });

  it('falls back to label then coords', () => {
    expect(
      formatLocation(
        baseCatch({
          location: { ...emptyLocation(), label: 'My lake' },
        })
      )
    ).toBe('My lake');

    expect(
      formatLocation(
        baseCatch({
          location: {
            ...emptyLocation(),
            lat: 26.66,
            lng: -80.24,
          },
        })
      )
    ).toBe('26.6600, -80.2400');
  });
});
