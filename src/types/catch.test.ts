import { describe, expect, it } from 'vitest';
import { emptyLocation, normalizeLocation } from './catch';

describe('normalizeLocation', () => {
  it('fills defaults for missing fields (legacy records)', () => {
    const loc = normalizeLocation({
      lat: 1,
      lng: 2,
      label: 'old place',
    } as Partial<ReturnType<typeof emptyLocation>>);

    expect(loc.lat).toBe(1);
    expect(loc.lng).toBe(2);
    expect(loc.label).toBe('old place');
    expect(loc.area).toBe('');
    expect(loc.spotName).toBe('');
    expect(loc.spotId).toBeNull();
  });

  it('handles null/undefined', () => {
    expect(normalizeLocation(null)).toEqual(emptyLocation());
    expect(normalizeLocation(undefined)).toEqual(emptyLocation());
  });
});
