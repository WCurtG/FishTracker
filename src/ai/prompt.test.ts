import { describe, expect, it } from 'vitest';
import { parseFishIdJson } from './prompt';

describe('parseFishIdJson', () => {
  it('parses clean JSON', () => {
    const result = parseFishIdJson(
      JSON.stringify({
        species: 'Largemouth Bass',
        scientificName: 'Micropterus salmoides',
        confidence: 0.9,
        alternatives: [{ species: 'Smallmouth Bass', confidence: 0.2 }],
        notes: 'Dark lateral stripe',
      })
    );
    expect(result.species).toBe('Largemouth Bass');
    expect(result.confidence).toBe(0.9);
    expect(result.alternatives).toHaveLength(1);
    expect(result.notes).toContain('stripe');
  });

  it('strips markdown fences and prose', () => {
    const raw = `Here you go:\n\`\`\`json\n{"species":"Bluegill","confidence":0.7,"alternatives":[]}\n\`\`\``;
    const result = parseFishIdJson(raw);
    expect(result.species).toBe('Bluegill');
    expect(result.confidence).toBe(0.7);
  });

  it('normalizes unknown-like species labels', () => {
    const result = parseFishIdJson(
      JSON.stringify({ species: 'none', confidence: 0, alternatives: [] })
    );
    expect(result.species).toBe('Unknown');
    expect(result.confidence).toBe(0);
  });

  it('clamps confidence to 0..1', () => {
    const high = parseFishIdJson(
      JSON.stringify({ species: 'Bass', confidence: 5, alternatives: [] })
    );
    const low = parseFishIdJson(
      JSON.stringify({ species: 'Bass', confidence: -2, alternatives: [] })
    );
    expect(high.confidence).toBe(1);
    expect(low.confidence).toBe(0);
  });
});
