export type WorldId =
  | 'beginning'      // Chapter 1 — 11 March — The Day We Met (Romantic Beginning)
  | 'universe'       // Chapter 2 — 8 April — The First Touch (Memory Garden)
  | 'sunset_point'   // Chapter 3 — 14 July — Our First Kiss (Sunset Love Point)
  | 'lavasa'         // Chapter 4 — 2 August — Our Little Adventure (Lavasa-Inspired World)
  | 'adventures'     // Bonus — Twilight City Promenade
  | 'through'        // Bonus — Through Everything (Rainy Sanctuary)
  | 'memories_world' // Dedicated — OUR MEMORIES 3D Photo Gallery Sanctuary
  | 'forever';       // Secret Final Destination — unlocked after all 4 main chapters!

export type TreasureShape =
  | 'heart_box'
  | 'envelope'
  | 'gift_box'
  | 'secret_door'
  | 'star'
  | 'flower'
  | 'chest';

export type TreasureCategory =
  | 'Personal Message'
  | 'Cute Compliment'
  | 'Secret Photograph'
  | 'Virtual Gift'
  | 'Romantic Memory'
  | 'Surprise Love Note';

export type CompanionPose = 'follow' | 'hold-hands' | 'hug' | 'sit' | 'first-kiss';

export interface WorldMeta {
  index: number;
  id: WorldId;
  roman: string;
  title: string;
  dateLabel?: string;
  isMainChapter?: boolean;
  isBonus?: boolean;
  subtitle: string;
  description: string;
  swatch: string;
  objective: string;
  crystalName: string;
  introNarrator: string;
  unlockNarrator: string;
  nainaGreeting: string;
  nainaReaction: string;
  minigameType:
    | 'dawn-orbs'
    | 'memory-pairs'
    | 'sunset-moment'
    | 'lavasa-viewpoints'
    | 'adventure-sparks'
    | 'shelter-lanterns'
    | 'photo-gallery'
    | 'constellation';
}

export interface MemoryItem {
  id: string;
  displayOrder?: number;
  worldId: WorldId;
  photoFile: string;
  photoUrl: string;
  aspect: number;
  title: string;
  date: string;
  location: string;
  story: string;
  message: string;
  isCustom?: boolean;
  isPlaceholder?: boolean;
  hasCustomPhoto?: boolean;
}

export interface NoteItem {
  id: string;
  worldId: WorldId;
  kind: 'letter' | 'secret' | 'joke';
  title: string;
  body: string;
  sign: string;
}

export interface TreasureItem {
  id: string;
  worldId: WorldId;
  shape: TreasureShape;
  category: TreasureCategory;
  rare: boolean;
  title: string;
  hint: string;
  message: string;
  extraCaption?: string;
  photoRefId?: string;
  photoUrl?: string;
  position: { x: number; y: number; z: number };
}

export interface FinalLetter {
  salutation: string;
  body: string;
  signature: string;
}

export interface FinalGift {
  title: string;
  message: string;
  specialDate: string;
  mediaType: 'none' | 'audio' | 'video';
  hasPhoto: boolean;
  hasMedia: boolean;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  narrationEnabled: boolean;
  quality: 'low' | 'medium' | 'high';
  bloom: boolean;
  sensitivity: number;
  invertY: boolean;
  touchControls: boolean;
}

export interface SaveState {
  started: boolean;
  currentWorld: WorldId;
  unlockedWorlds: number; // highest main chapter index unlocked (0..3 -> finale unlocked when all 4 chapters + 3 bonus worlds visited)
  crystals: WorldId[];
  visitedBonusWorlds: ('memories_world' | 'through' | 'adventures')[];
  finalGateUnlocked: boolean;
  pendingJourneyReset: boolean;
  discoveredMemories: string[];
  discoveredNotes: string[];
  discoveredTreasures: string[];
  achievements: string[];
  completedMinigames: WorldId[];
  endingSeen: boolean;
  customMemories: Record<string, Partial<MemoryItem>>;
  addedMemories: MemoryItem[];
  removedMemoryIds: string[];
  customNotes: Record<string, Partial<NoteItem>>;
  customTreasures: Record<string, Partial<TreasureItem>>;
  customFinalLetter?: FinalLetter;
  customFinalGift?: FinalGift;
  settings: GameSettings;
}

export interface Interactable {
  id: string;
  kind: 'memory' | 'note' | 'treasure' | 'crystal' | 'portal' | 'minigame' | 'orb' | 'lantern' | 'spark' | 'bench' | 'milestone';
  label: string;
  position: { x: number; y: number; z: number };
  radius: number;
  cameraTarget?: { x: number; y: number; z: number };
  cameraLookAt?: { x: number; y: number; z: number };
  onInteract: () => void;
  completed?: boolean;
  active?: boolean;
}

export interface CylinderCollider {
  x: number;
  z: number;
  r: number;
  height?: number;
}
