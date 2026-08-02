import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FishingSpot } from '../types/spot';
import { SPOT_MATCH_RADIUS_METERS } from '../types/spot';
import { distanceMeters } from '../utils/geo';

const STORAGE_KEY = 'fishtracker:spots:v1';

function createId(): string {
  return `spot_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function loadSpots(): Promise<FishingSpot[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as FishingSpot[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveAll(spots: FishingSpot[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(spots));
}

export type NearbySpot = FishingSpot & { distanceMeters: number };

/** Spots within radius, nearest first. */
export async function findNearbySpots(
  lat: number,
  lng: number,
  radiusMeters: number = SPOT_MATCH_RADIUS_METERS
): Promise<NearbySpot[]> {
  const spots = await loadSpots();
  return spots
    .map((spot) => ({
      ...spot,
      distanceMeters: distanceMeters(lat, lng, spot.lat, spot.lng),
    }))
    .filter((s) => s.distanceMeters <= radiusMeters)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

export type SpotUpsertInput = {
  id?: string | null;
  name: string;
  area: string;
  lat: number;
  lng: number;
};

/**
 * Save or reuse a fishing spot.
 * Prefers explicit id, then nearest spot within match radius, else creates new.
 */
export async function upsertSpot(input: SpotUpsertInput): Promise<FishingSpot> {
  const spots = await loadSpots();
  const now = new Date().toISOString();
  const name = input.name.trim() || 'Unnamed spot';
  const area = input.area.trim();

  if (input.id) {
    const index = spots.findIndex((s) => s.id === input.id);
    if (index >= 0) {
      const updated: FishingSpot = {
        ...spots[index],
        name,
        area: area || spots[index].area,
        // Keep original pin unless user moved far; mild average keeps pin stable
        lat: input.lat,
        lng: input.lng,
        updatedAt: now,
        lastUsedAt: now,
        useCount: spots[index].useCount + 1,
      };
      spots[index] = updated;
      await saveAll(spots);
      return updated;
    }
  }

  const nearby = spots
    .map((spot) => ({
      spot,
      d: distanceMeters(input.lat, input.lng, spot.lat, spot.lng),
    }))
    .filter((x) => x.d <= SPOT_MATCH_RADIUS_METERS)
    .sort((a, b) => a.d - b.d);

  if (nearby[0]) {
    const match = nearby[0].spot;
    const index = spots.findIndex((s) => s.id === match.id);
    const updated: FishingSpot = {
      ...match,
      name: name || match.name,
      area: area || match.area,
      updatedAt: now,
      lastUsedAt: now,
      useCount: match.useCount + 1,
    };
    spots[index] = updated;
    await saveAll(spots);
    return updated;
  }

  const created: FishingSpot = {
    id: createId(),
    name,
    area,
    lat: input.lat,
    lng: input.lng,
    createdAt: now,
    updatedAt: now,
    lastUsedAt: now,
    useCount: 1,
  };
  spots.unshift(created);
  await saveAll(spots);
  return created;
}

export async function deleteSpot(id: string): Promise<void> {
  const spots = await loadSpots();
  await saveAll(spots.filter((s) => s.id !== id));
}

/** Spots sorted by most recently used. */
export async function loadSpotsRecentFirst(): Promise<FishingSpot[]> {
  const spots = await loadSpots();
  return spots.sort((a, b) => (a.lastUsedAt < b.lastUsedAt ? 1 : -1));
}
