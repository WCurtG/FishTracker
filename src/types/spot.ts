/** A saved fishing spot the angler can reuse. */
export type FishingSpot = {
  id: string;
  /** User-given name, e.g. "North pier" or "Dock #3". */
  name: string;
  /** City / area from reverse geocode, e.g. "Austin, Texas". */
  area: string;
  lat: number;
  lng: number;
  createdAt: string;
  updatedAt: string;
  lastUsedAt: string;
  useCount: number;
};

/** Default match radius for “same spot” (meters). */
export const SPOT_MATCH_RADIUS_METERS = 150;
