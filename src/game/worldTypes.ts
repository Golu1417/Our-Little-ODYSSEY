import type * as THREE from 'three';
import type { CylinderCollider, Interactable, MemoryItem, NoteItem, TreasureItem, WorldId } from '../types';

export interface WorldCallbacks {
  openMemory: (memory: MemoryItem, opts?: { zoomFromWorld?: boolean; playlist?: MemoryItem[] }) => void;
  openNote: (note: NoteItem) => void;
  openTreasure: (treasure: TreasureItem) => void;
  openTimeline: () => void;
  collectCrystal: (worldId: WorldId) => void;
  goToWorld: (worldId: WorldId) => void;
  startMinigame: (worldId: WorldId) => void;
  triggerCompanionMoment: (kind: 'hold-hands' | 'hug' | 'sit' | 'kiss', benchPos?: { x: number; y: number; z: number; yaw: number }) => void;
  onDawnOrbCollected: (count: number, total: number) => void;
  onAdventureSparkCollected: (count: number, total: number) => void;
  onLavasaViewpointVisited: (count: number, total: number) => void;
  onStormLanternLit: (count: number, total: number) => void;
  setRainLevel: (level: number) => void;
  showNarrator: (text: string) => void;
  playChime: (pitch?: number) => void;
}

export interface WorldBuildContext {
  scene: THREE.Scene;
  memories: MemoryItem[];
  allMemories: MemoryItem[];
  notes: NoteItem[];
  treasures: TreasureItem[];
  discoveredTreasures: string[];
  crystalCollected: boolean;
  minigameCompleted: boolean;
  nextWorldUnlocked: boolean;
  quality: 'low' | 'medium' | 'high';
  callbacks: WorldCallbacks;
}

export interface BuiltWorld {
  id: WorldId;
  group: THREE.Group;
  spawn: { x: number; y: number; z: number; yaw: number };
  boundsRadius: number;
  interactables: Interactable[];
  colliders: CylinderCollider[];
  raycastTargets: THREE.Object3D[];
  getGroundHeight: (x: number, z: number) => number;
  guideTarget?: () => THREE.Vector3 | undefined;
  refreshState?: (opts: {
    crystalCollected: boolean;
    minigameCompleted: boolean;
    nextWorldUnlocked: boolean;
    discoveredTreasures?: string[];
  }) => void;
  update: (dt: number, time: number, playerPos: THREE.Vector3) => void;
  onWorldEvent?: (event: string) => void;
}
