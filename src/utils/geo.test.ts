import { describe, expect, it } from 'vitest';
import { buildLocationLabel, distanceMeters, formatDistanceMeters } from './geo';

describe('distanceMeters', () => {
  it('returns ~0 for the same point', () => {
    expect(distanceMeters(26.66, -80.24, 26.66, -80.24)).toBeLessThan(1);
  });

  it('measures a short known separation roughly', () => {
    // ~111 m per 0.001° latitude near the equator/mid-latitudes
    const d = distanceMeters(26.66, -80.24, 26.661, -80.24);
    expect(d).toBeGreaterThan(90);
    expect(d).toBeLessThan(130);
  });
});

describe('formatDistanceMeters', () => {
  it('formats meters and kilometers', () => {
    expect(formatDistanceMeters(42)).toBe('42 m');
    expect(formatDistanceMeters(1500)).toBe('1.5 km');
  });
});

describe('buildLocationLabel', () => {
  it('joins spot and area', () => {
    expect(buildLocationLabel('North pier', 'Wellington, Florida')).toBe(
      'North pier · Wellington, Florida'
    );
  });

  it('handles missing parts', () => {
    expect(buildLocationLabel('North pier', '')).toBe('North pier');
    expect(buildLocationLabel('', 'Wellington, Florida')).toBe(
      'Wellington, Florida'
    );
    expect(buildLocationLabel('', '')).toBe('');
  });
});
