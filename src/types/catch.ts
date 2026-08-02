/** A single logged catch. */
export type CatchRecord = {
  id: string;
  /** Confirmed species name (user may accept or override AI). */
  species: string;
  /** Top AI suggestion (may differ from confirmed species). */
  speciesAiSuggestion?: string;
  speciesAiConfidence?: number;
  /** Which free provider produced the suggestion. */
  speciesAiProvider?: 'gemini' | 'openrouter';
  /** Other AI candidates the user could pick. */
  speciesAiAlternatives?: Array<{ species: string; confidence: number }>;
  weight: number | null;
  length: number | null;
  /** 'imperial' = lb + in; 'metric' = kg + cm */
  units: 'imperial' | 'metric';
  notes: string;
  caughtAt: string; // ISO date-time
  location: CatchLocation;
  photoUri: string | null;
  gear: {
    rod: string;
    reel: string;
    line: string;
    lureOrBait: string;
    technique: string;
    depth: string;
  };
  released: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CatchLocation = {
  lat: number | null;
  lng: number | null;
  /** City / area from reverse geocode (e.g. "Austin, Texas"). */
  area: string;
  /** User-named fishing spot (e.g. "North pier"). */
  spotName: string;
  /** Link to saved FishingSpot, if any. */
  spotId: string | null;
  /**
   * Display label. Prefer spotName · area; kept for older records that only
   * had a free-text place name.
   */
  label: string;
};

export type CatchInput = Omit<CatchRecord, 'id' | 'createdAt' | 'updatedAt'>;

export function emptyLocation(): CatchLocation {
  return {
    lat: null,
    lng: null,
    area: '',
    spotName: '',
    spotId: null,
    label: '',
  };
}

/** Normalize older catch records that may lack new location fields. */
export function normalizeLocation(
  loc: Partial<CatchLocation> | undefined | null
): CatchLocation {
  const base = emptyLocation();
  if (!loc) return base;
  return {
    lat: loc.lat ?? null,
    lng: loc.lng ?? null,
    area: loc.area ?? '',
    spotName: loc.spotName ?? '',
    spotId: loc.spotId ?? null,
    label: loc.label ?? '',
  };
}

export function emptyCatchInput(): CatchInput {
  return {
    species: '',
    weight: null,
    length: null,
    units: 'imperial',
    notes: '',
    caughtAt: new Date().toISOString(),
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
  };
}
