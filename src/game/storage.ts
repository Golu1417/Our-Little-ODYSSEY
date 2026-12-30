import { BAKED_EDITS } from '../data/bakedEdits';
import { DEFAULT_FINAL_GIFT, DEFAULT_FINAL_LETTER, DEFAULT_MEMORIES, DEFAULT_NOTES, DEFAULT_TREASURES } from '../data/memories';
import type { FinalGift, FinalLetter, GameSettings, MemoryItem, NoteItem, SaveState, TreasureItem } from '../types';

const STORAGE_KEY = 'our_2026_with_naina_v3';
const LEGACY_KEYS = ['our_2026_save_v2', 'our_2026_save_v1'];
const MEDIA_DB = 'our_2026_media_db';
const AUDIO_STORE = 'clips';
const PHOTO_STORE = 'photos';
const GIFT_STORE = 'gift_media';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.72,
  musicVolume: 0.55,
  sfxVolume: 0.65,
  musicEnabled: true,
  sfxEnabled: true,
  narrationEnabled: true,
  quality: typeof window !== 'undefined' && window.innerWidth < 800 ? 'low' : 'high',
  bloom: true,
  sensitivity: 1,
  invertY: false,
  touchControls:
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0) &&
    window.innerWidth < 1024,
};

export function createInitialSave(): SaveState {
  return {
    started: false,
    currentWorld: 'beginning',
    unlockedWorlds: 0,
    crystals: [],
    visitedBonusWorlds: [],
    finalGateUnlocked: false,
    pendingJourneyReset: false,
    discoveredMemories: [],
    discoveredNotes: [],
    discoveredTreasures: [],
    achievements: [],
    completedMinigames: [],
    endingSeen: false,
    customMemories: {},
    addedMemories: [],
    removedMemoryIds: [],
    customNotes: {},
    customTreasures: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

// Safely reset ONLY gameplay progression while keeping EVERY photo, caption, title, date & custom edit untouched!
export function resetGameplayProgressOnly(save: SaveState): SaveState {
  return {
    ...createInitialSave(),
    customMemories: save.customMemories,
    addedMemories: save.addedMemories,
    removedMemoryIds: save.removedMemoryIds,
    customNotes: save.customNotes,
    customTreasures: save.customTreasures,
    customFinalLetter: save.customFinalLetter,
    customFinalGift: save.customFinalGift,
    settings: { ...save.settings },
  };
}

export function loadSave(): SaveState {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const k of LEGACY_KEYS) {
        const leg = localStorage.getItem(k);
        if (leg) {
          raw = leg;
          break;
        }
      }
    }
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const base = createInitialSave();
    return {
      ...base,
      ...parsed,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      visitedBonusWorlds: parsed.visitedBonusWorlds ?? [],
      finalGateUnlocked: parsed.finalGateUnlocked ?? false,
      pendingJourneyReset: parsed.pendingJourneyReset ?? false,
      discoveredTreasures: parsed.discoveredTreasures ?? [],
      achievements: parsed.achievements ?? [],
      addedMemories: parsed.addedMemories ?? [],
      removedMemoryIds: parsed.removedMemoryIds ?? [],
      customMemories: parsed.customMemories ?? {},
      customNotes: parsed.customNotes ?? {},
      customTreasures: parsed.customTreasures ?? {},
    };
  } catch {
    return createInitialSave();
  }
}

export function persistSave(save: SaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // ignore quota errors gracefully
  }
}

// Strict read-only guard: all built-in saved memories are permanently locked against edit, replacement, or deletion.
const LOCKED_MEMORY_IDS: ReadonlySet<string> = new Set(DEFAULT_MEMORIES.map((m) => m.id));

export function isMemoryReadOnly(memoryId: string, save: SaveState): boolean {
  return LOCKED_MEMORY_IDS.has(memoryId) || (save.addedMemories ?? []).some((m) => m.id === memoryId);
}

// Photo Studio exclusive append-only write path: never modifies, replaces, deletes, or duplicates existing records.
export function appendNewMemory(
  save: SaveState,
  entry: Omit<MemoryItem, 'displayOrder' | 'isCustom' | 'hasCustomPhoto'>,
): MemoryItem | null {
  if (isMemoryReadOnly(entry.id, save)) return null;
  const dup = (save.addedMemories ?? []).some(
    (m) =>
      m.photoFile === entry.photoFile &&
      m.title.trim().toLowerCase() === entry.title.trim().toLowerCase() &&
      m.date === entry.date,
  );
  if (dup) return null;

  const allExisting = getMergedMemories(save);
  const maxOrder = allExisting.reduce((acc, m) => Math.max(acc, m.displayOrder ?? 0), allExisting.length);
  const created: MemoryItem = {
    ...entry,
    displayOrder: maxOrder + 1,
    isCustom: true,
    hasCustomPhoto: true,
  };
  save.addedMemories = [...(save.addedMemories ?? []), created];
  persistSave(save);
  return created;
}

export function getMergedMemories(save: SaveState): MemoryItem[] {
  const base = DEFAULT_MEMORIES.filter((m) => !save.removedMemoryIds.includes(m.id)).map((m) => ({
    ...m,
    ...(BAKED_EDITS.customMemories[m.id] ?? {}),
    ...(save.customMemories[m.id] ?? {}),
  }));
  const custom = (save.addedMemories ?? []).map((m) => ({
    ...m,
    ...(save.customMemories[m.id] ?? {}),
  }));
  return [...base, ...custom].sort(
    (a, b) => (a.displayOrder ?? 9999) - (b.displayOrder ?? 9999),
  );
}

export function getMergedNotes(save: SaveState): NoteItem[] {
  return DEFAULT_NOTES.map((n) => ({
    ...n,
    ...(BAKED_EDITS.customNotes[n.id] ?? {}),
    ...(save.customNotes[n.id] ?? {}),
  }));
}

export function getMergedTreasures(save: SaveState): TreasureItem[] {
  return DEFAULT_TREASURES.map((t) => ({
    ...t,
    ...(BAKED_EDITS.customTreasures[t.id] ?? {}),
    ...(save.customTreasures[t.id] ?? {}),
  }));
}

export function getFinalLetter(save: SaveState): FinalLetter {
  return save.customFinalLetter ?? { ...BAKED_EDITS.customFinalLetter };
}

export function getFinalGift(save: SaveState): FinalGift {
  return save.customFinalGift ?? { ...BAKED_EDITS.customFinalGift };
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(MEDIA_DB, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(AUDIO_STORE)) db.createObjectStore(AUDIO_STORE);
      if (!db.objectStoreNames.contains(PHOTO_STORE)) db.createObjectStore(PHOTO_STORE);
      if (!db.objectStoreNames.contains(GIFT_STORE)) db.createObjectStore(GIFT_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function putItem(store: string, key: string, value: string): Promise<void> {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function getItem(store: string, key: string): Promise<string | null> {
  try {
    const db = await openMediaDb();
    const res = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(key);
      req.onsuccess = () => resolve((req.result as string | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}

async function deleteItem(store: string, key: string): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export const saveAudioClip = (memoryId: string, dataUrl: string) => putItem(AUDIO_STORE, memoryId, dataUrl);
export const loadAudioClip = (memoryId: string) => getItem(AUDIO_STORE, memoryId);

export const saveCustomPhoto = (key: string, dataUrl: string) => putItem(PHOTO_STORE, key, dataUrl);
export const loadCustomPhoto = (key: string) => getItem(PHOTO_STORE, key);
export const deleteCustomPhoto = (key: string) => deleteItem(PHOTO_STORE, key);

export const saveGiftMedia = (key: 'photo' | 'media', dataUrl: string) => putItem(GIFT_STORE, key, dataUrl);
export const loadGiftMedia = (key: 'photo' | 'media') => getItem(GIFT_STORE, key);

export async function hydrateMemories(memories: MemoryItem[]): Promise<MemoryItem[]> {
  return Promise.all(
    memories.map(async (m) => {
      if (m.hasCustomPhoto || m.isCustom) {
        const local = await loadCustomPhoto(m.id);
        if (local) return { ...m, photoUrl: local };
      }
      return m;
    }),
  );
}

export function exportPersonalization(save: SaveState): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      customMemories: save.customMemories,
      addedMemories: save.addedMemories,
      removedMemoryIds: save.removedMemoryIds,
      customNotes: save.customNotes,
      customTreasures: save.customTreasures,
      customFinalLetter: save.customFinalLetter ?? BAKED_EDITS.customFinalLetter ?? DEFAULT_FINAL_LETTER,
      customFinalGift: save.customFinalGift ?? BAKED_EDITS.customFinalGift ?? DEFAULT_FINAL_GIFT,
    },
    null,
    2,
  );
}
