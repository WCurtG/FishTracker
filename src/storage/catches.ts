import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CatchInput, CatchRecord } from '../types/catch';
import { normalizeLocation } from '../types/catch';

const STORAGE_KEY = 'fishtracker:catches:v1';

function createId(): string {
  return `catch_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeCatch(record: CatchRecord): CatchRecord {
  return {
    ...record,
    location: normalizeLocation(record.location),
  };
}

export async function loadCatches(): Promise<CatchRecord[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as CatchRecord[];
    return Array.isArray(parsed) ? parsed.map(normalizeCatch) : [];
  } catch {
    return [];
  }
}

async function saveAll(catches: CatchRecord[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(catches));
}

export async function addCatch(input: CatchInput): Promise<CatchRecord> {
  const now = new Date().toISOString();
  const record: CatchRecord = {
    ...input,
    id: createId(),
    createdAt: now,
    updatedAt: now,
  };
  const all = await loadCatches();
  all.unshift(record);
  await saveAll(all);
  return record;
}

export async function updateCatch(
  id: string,
  input: CatchInput
): Promise<CatchRecord | null> {
  const all = await loadCatches();
  const index = all.findIndex((c) => c.id === id);
  if (index === -1) return null;
  const updated: CatchRecord = {
    ...all[index],
    ...input,
    id,
    createdAt: all[index].createdAt,
    updatedAt: new Date().toISOString(),
  };
  all[index] = updated;
  await saveAll(all);
  return updated;
}

export async function deleteCatch(id: string): Promise<void> {
  const all = await loadCatches();
  await saveAll(all.filter((c) => c.id !== id));
}

export async function getCatch(id: string): Promise<CatchRecord | null> {
  const all = await loadCatches();
  return all.find((c) => c.id === id) ?? null;
}
