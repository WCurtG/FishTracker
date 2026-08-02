/** Shared identification prompt for Gemini and OpenRouter vision models. */
export const FISH_ID_PROMPT = `You are an expert ichthyologist helping an angler identify a fish from a photo.

Look at the image and identify the fish species (prefer the common English sport-fishing name).

Respond with ONLY valid JSON (no markdown fences) in this exact shape:
{
  "species": "Common name, e.g. Largemouth Bass",
  "scientificName": "Genus species or empty string",
  "confidence": 0.0,
  "alternatives": [
    { "species": "Other possible species", "confidence": 0.0 }
  ],
  "notes": "One short sentence about distinguishing features or uncertainty"
}

Rules:
- confidence is from 0 to 1
- include up to 3 alternatives ordered by likelihood
- if the image is not a fish or too unclear, set species to "Unknown", confidence to 0, and explain in notes
- do not invent a species if you cannot see a fish`;

export function parseFishIdJson(text: string): {
  species: string;
  scientificName?: string;
  confidence: number;
  alternatives: Array<{ species: string; confidence: number }>;
  notes?: string;
} {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // Prefer outermost JSON object if model added extra prose
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  const jsonSlice =
    start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned;

  const parsed = JSON.parse(jsonSlice) as {
    species?: string;
    scientificName?: string;
    confidence?: number;
    alternatives?: Array<{ species?: string; confidence?: number }>;
    notes?: string;
  };

  let species = (parsed.species ?? 'Unknown').trim() || 'Unknown';
  if (['none', 'n/a', 'null', 'unknown', 'not a fish'].includes(species.toLowerCase())) {
    species = 'Unknown';
  }
  const confidence = clamp01(Number(parsed.confidence ?? 0));
  const alternatives = (parsed.alternatives ?? [])
    .map((a) => ({
      species: (a.species ?? '').trim(),
      confidence: clamp01(Number(a.confidence ?? 0)),
    }))
    .filter((a) => a.species.length > 0)
    .slice(0, 3);

  return {
    species,
    scientificName: parsed.scientificName?.trim() || undefined,
    confidence,
    alternatives,
    notes: parsed.notes?.trim() || undefined,
  };
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}
