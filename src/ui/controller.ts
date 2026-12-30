import { MAIN_CHAPTER_IDS, WORLDS } from '../data/memories';
import { AudioEngine } from '../game/audio';
import { Our2026Engine } from '../game/engine';
import { mountConstellationGame, mountMemoryPairsGame } from '../game/minigames';
import { NarrationEngine } from '../game/narration';
import {
  appendNewMemory,
  createInitialSave,
  getFinalGift,
  getFinalLetter,
  getMergedMemories,
  getMergedNotes,
  getMergedTreasures,
  hydrateMemories,
  loadAudioClip,
  loadCustomPhoto,
  loadSave,
  persistSave,
  resetGameplayProgressOnly,
  saveCustomPhoto,
} from '../game/storage';
import type {
  Interactable,
  MemoryItem,
  NoteItem,
  SaveState,
  TreasureItem,
  TreasureShape,
  WorldId,
} from '../types';
import { EndingDirector } from './ending';

function qs<T extends HTMLElement>(sel: string): T {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`Missing element: ${sel}`);
  return el;
}

const SHAPE_ICON: Record<TreasureShape, string> = {
  heart_box: '💝',
  envelope: '💌',
  gift_box: '🎁',
  secret_door: '🚪',
  star: '⭐',
  flower: '🌸',
  chest: '🗝️',
};

export class GameApp {
  private save: SaveState;
  private audio: AudioEngine;
  private narration: NarrationEngine;
  private engine: Our2026Engine;
  private endingDirector: EndingDirector | null = null;

  private activeModal: string | null = null;
  private toastTimer = 0;
  private narratorTimer = 0;
  private slideshowTimer = 0;
  private slideshowActive = false;

  private activeMemoriesCache: MemoryItem[] = [];
  private lightboxPlaylist: MemoryItem[] = [];
  private lightboxIdx = 0;
  private savingNewMemory = false;
  private nainaDialogIdx = 0;

  constructor() {
    this.save = loadSave();
    // If previous journey completed & player exited, cleanly start next journey from Chapter I (ALL photos/captions preserved!)
    if (this.save.pendingJourneyReset) {
      this.save = resetGameplayProgressOnly(this.save);
      persistSave(this.save);
    }
    this.audio = new AudioEngine(this.save.settings);
    this.narration = new NarrationEngine();
    this.narration.setEnabled(this.save.settings.narrationEnabled);
    this.narration.setVolume(this.save.settings.masterVolume);

    const canvas = qs<HTMLCanvasElement>('#game-canvas');
    this.engine = new Our2026Engine(
      canvas,
      this.save.settings,
      {
        openMemory: (mem, opts) => void this.openMemoryModal(mem, opts),
        openNote: (note) => this.openNoteModal(note),
        openTreasure: (tr) => void this.openTreasureModal(tr),
        openTimeline: () => this.openGalleryModal('timeline'),
        collectCrystal: (wid) => this.onCrystalCollected(wid),
        goToWorld: (wid) => void this.transitionToWorld(wid),
        startMinigame: (wid) => this.openMinigameModal(wid),
        triggerCompanionMoment: (kind, anchor) => {
          this.audio.unlock();
          this.narration.unlock();
          if (kind === 'hold-hands') {
            this.handleHoldHands();
          } else {
            const mapped = kind === 'kiss' ? 'first-kiss' : kind;
            this.engine.triggerRomanticMoment(mapped, anchor);
            if (kind === 'kiss') {
              this.unlockAchievement('ach-kiss', '14 July — Our First Kiss', 'Time slowed beneath the sunset.');
              this.showLine('Our Little ODYSSEY', '14 July. Even if I could travel through time, I would still come right back to this sunset with you.', true);
            }
          }
        },
        onDawnOrbCollected: (c, t) => {
          this.setMinigameBanner('11 March Orbs', `${c} / ${t}`);
          if (c >= t) {
            this.markMinigameComplete('beginning');
            this.showToast('Pathway Illuminated', 'Claim the 11 March Heart', 'Head to the glowing shrine ahead.');
            this.showLine('Naina', 'Look how warmly everything glows! Let us go claim the shrine together.', true);
          }
        },
        onAdventureSparkCollected: (c, t) => {
          this.setMinigameBanner('City Sparks', `${c} / ${t}`);
          if (c >= t) {
            this.markMinigameComplete('adventures');
            this.showToast('Sparks Gathered', 'Claim the Twilight Spark', 'Visit the shrine past the bridge.');
          }
        },
        onLavasaViewpointVisited: (c, t) => {
          this.setMinigameBanner('Lavasa Viewpoints', `${c} / ${t}`);
          if (c >= t) {
            this.markMinigameComplete('lavasa');
            this.unlockAchievement('ach-lavasa', 'Lavasa Explorer', 'Visited every scenic lake viewpoint with Naina.');
            this.showToast('2 August — Lavasa', 'Claim the Adventure Crystal', 'Head to the lakeside shrine!');
            this.showLine('Naina', 'That view of the hills and lake was unforgettable! Let us visit the shrine.', true);
          }
        },
        onStormLanternLit: (c, t) => {
          this.setMinigameBanner('Storm Lanterns Lit', `${c} / ${t}`);
          if (c >= t) {
            this.markMinigameComplete('through');
            this.showToast('The Rain Softens', 'Claim the Resilience Lantern', 'A silver rainbow rises ahead.');
          }
        },
        setRainLevel: (lvl) => this.audio.setRainLevel(lvl),
        showNarrator: (txt) => this.showLine('Our Little ODYSSEY', txt, false),
        playChime: (pitch) => this.audio.playChime(pitch),
      },
      {
        onInteractableChange: (item) => this.updateInteractPrompt(item),
        onStep: () => this.audio.playStep(),
        onJump: () => this.audio.playJump(),
      },
    );

    this.bindUI();
    this.syncSettingsUI();
    this.setupJoystick();
    void this.bootSequence();
  }

  private async bootSequence(): Promise<void> {
    const bar = qs('#loading-bar');
    const status = qs('#loading-status');
    const steps: [number, string][] = [
      [25, 'Gathering all 20 real photographs...'],
      [55, 'Preparing 11 March, 8 April, 14 July & Lavasa...'],
      [84, 'Warming up music, breeze & Naina...'],
      [100, 'Welcome to OUR 2026 — WITH NAINA.'],
    ];

    this.activeMemoriesCache = await hydrateMemories(getMergedMemories(this.save));
    this.loadWorldIntoEngine(this.save.currentWorld);
    this.refreshHud();

    for (const [pct, msg] of steps) {
      bar.style.width = `${pct}%`;
      status.textContent = msg;
      await new Promise((r) => setTimeout(r, 220));
    }

    const loader = qs('#loading-screen');
    loader.classList.remove('visible');
    window.setTimeout(() => loader.classList.add('hidden'), 650);

    qs('#btn-continue').classList.toggle('hidden', !this.save.started);
    qs('#main-menu').classList.add('visible');
    this.engine.setMode('menu');
  }

  private unlockAchievement(id: string, title: string, desc: string): void {
    if (this.save.achievements.includes(id)) return;
    this.save.achievements.push(id);
    persistSave(this.save);
    this.audio.playChime(783.99);
    this.showToast('Achievement Unlocked ✦', title, desc);
  }

  private handleHoldHands(): void {
    const on = this.engine.toggleHoldHands();
    qs('#btn-naina-hand').classList.toggle('active', on);
    qs('#lbl-hand').textContent = on ? 'Holding Hands ❤️' : 'Hold Hands';
    this.audio.playChime(on ? 659.25 : 440);
    if (on) {
      this.unlockAchievement('ach-hand', '8 April — Holding Hands', 'Walked hand-in-hand with Naina.');
      this.showLine('Naina', 'Your hand feels so warm... I love walking right beside you.', true);
    }
  }

  private handleHug(): void {
    this.audio.playChime(587.33);
    this.engine.triggerRomanticMoment('hug');
    this.unlockAchievement('ach-hug', 'Warm Embrace', 'Shared a quiet hug with Naina.');
    this.showLine('Naina', 'I always feel safest right here with you.', true);
  }

  private handleTalkToNaina(): void {
    const meta = WORLDS.find((w) => w.id === this.save.currentWorld)!;
    const lines = [
      meta.nainaGreeting,
      meta.nainaReaction,
      'Click any floating photograph if you want to look closer together.',
      'I wonder if we missed any hidden gifts around this corner...',
    ];
    const line = lines[this.nainaDialogIdx % lines.length];
    this.nainaDialogIdx++;
    this.audio.playChime(523.25);
    this.showLine('Naina', line, true);
  }

  private async refreshHydratedMemories(): Promise<void> {
    this.activeMemoriesCache = await hydrateMemories(getMergedMemories(this.save));
  }

  private getMainCompletedCount(): number {
    return MAIN_CHAPTER_IDS.filter((id) => this.save.crystals.includes(id)).length;
  }

  private loadWorldIntoEngine(worldId: WorldId): void {
    const meta = WORLDS.find((w) => w.id === worldId)!;
    const memories = this.activeMemoriesCache.filter((m) => m.worldId === worldId);
    const notes = getMergedNotes(this.save).filter((n) => n.worldId === worldId);
    const treasures = getMergedTreasures(this.save).filter((t) => t.worldId === worldId);
    const allMainDone = this.getMainCompletedCount() >= 4;

    this.engine.loadWorld(worldId, {
      memories,
      allMemories: this.activeMemoriesCache,
      notes,
      treasures,
      discoveredTreasures: this.save.discoveredTreasures,
      crystalCollected: this.save.crystals.includes(worldId),
      minigameCompleted: this.save.completedMinigames.includes(worldId),
      nextWorldUnlocked:
        worldId === 'lavasa'
          ? allMainDone || this.save.unlockedWorlds >= 4
          : meta.isMainChapter
            ? this.save.unlockedWorlds > meta.index || this.save.crystals.includes(worldId)
            : true,
    });
    this.audio.setWorld(worldId);
    this.updateObjectiveBanner(meta.id);
  }

  private startJourney(continueExisting: boolean): void {
    this.audio.unlock();
    this.narration.unlock();
    this.audio.playChime(523.25);
    qs('#main-menu').classList.remove('visible');

    if (!continueExisting) {
      this.save.started = true;
      this.save.currentWorld = 'beginning';
      persistSave(this.save);
      this.loadWorldIntoEngine('beginning');
    } else {
      this.loadWorldIntoEngine(this.save.currentWorld);
    }

    qs('#hud').classList.remove('hidden');
    this.updateTouchVisibility();
    this.refreshHud();
    this.engine.setMode('intro-pan');
    const meta = WORLDS.find((w) => w.id === this.save.currentWorld)!;
    window.setTimeout(() => {
      this.showLine('Our Little ODYSSEY', meta.introNarrator, true);
      this.showToast(
        meta.dateLabel ? `Chapter ${meta.roman} • ${meta.dateLabel}` : meta.title,
        meta.title,
        meta.subtitle,
      );
    }, 900);
  }

  private async transitionToWorld(worldId: WorldId): Promise<void> {
    this.audio.unlock();
    this.narration.unlock();
    this.endingDirector?.stop();
    this.closeAllModals(false);
    qs('#main-menu').classList.remove('visible');
    const fade = qs('#world-fade');
    fade.classList.add('active');
    this.audio.playChime(587.33);

    window.setTimeout(async () => {
      await this.refreshHydratedMemories();
      this.save.currentWorld = worldId;
      this.save.started = true;
      persistSave(this.save);
      this.loadWorldIntoEngine(worldId);
      this.refreshHud();
      qs('#hud').classList.remove('hidden');
      this.engine.setMode('playing');
      fade.classList.remove('active');

      const meta = WORLDS.find((w) => w.id === worldId)!;
      // Track actual entry into the 3 bonus worlds!
      const bonusIds = ['memories_world', 'through', 'adventures'] as const;
      let justUnlockedGate4 = false;
      if ((bonusIds as readonly string[]).includes(worldId)) {
        const bId = worldId as 'memories_world' | 'through' | 'adventures';
        if (!this.save.visitedBonusWorlds.includes(bId)) {
          this.save.visitedBonusWorlds.push(bId);
          if (this.save.visitedBonusWorlds.length >= 3 && !this.save.finalGateUnlocked) {
            this.save.finalGateUnlocked = true;
            justUnlockedGate4 = true;
            this.audio.playCrystalFanfare();
          }
          persistSave(this.save);
        }
      }
      qs('#btn-return-ch4').classList.toggle('hidden', !(bonusIds as readonly string[]).includes(worldId));
      if (justUnlockedGate4) {
        this.showToast(
          'Gate 4 Unlocked! ✨',
          'Final Memory Destination',
          'Every little world has brought us closer to forever. Our final destination awaits.',
        );
      } else {
        this.showToast(
          meta.dateLabel ? `Chapter ${meta.roman} • ${meta.dateLabel}` : meta.title,
          meta.title,
          meta.subtitle,
        );
      }
      this.showLine('Our Little ODYSSEY', meta.introNarrator, true);
    }, 560);
  }

  private markMinigameComplete(worldId: WorldId): void {
    if (!this.save.completedMinigames.includes(worldId)) {
      this.save.completedMinigames.push(worldId);
      persistSave(this.save);
    }
    this.setMinigameBanner('', '');
    this.refreshWorldState();
    this.updateObjectiveBanner(worldId);
  }

  private onCrystalCollected(worldId: WorldId): void {
    this.audio.playCrystalFanfare();
    const meta = WORLDS.find((w) => w.id === worldId)!;
    if (!this.save.crystals.includes(worldId)) this.save.crystals.push(worldId);
    if (meta.isMainChapter && meta.index + 1 > this.save.unlockedWorlds) {
      this.save.unlockedWorlds = Math.min(4, meta.index + 1);
    }
    persistSave(this.save);
    this.refreshHud();
    this.refreshWorldState();
    this.updateObjectiveBanner(worldId);

    const mainDone = this.getMainCompletedCount();
    this.showToast(
      meta.dateLabel ? `${meta.dateLabel} Complete` : `${meta.title} Complete`,
      meta.crystalName,
      mainDone >= 4
        ? 'All 4 chapters complete! Secret Final Destination unlocked!'
        : 'The portal gate to the next chapter is open!',
    );
    this.showLine('Our Little ODYSSEY', meta.unlockNarrator, true);

    if (worldId === 'forever' || (worldId === 'lavasa' && mainDone >= 4)) {
      if (worldId === 'forever') {
        this.unlockAchievement('ach-forever', 'I Love You, Naina', 'Reached the Secret Final Destination.');
        window.setTimeout(() => void this.launchSurpriseEnding(), 1800);
      } else {
        window.setTimeout(() => this.openFourGatesModal(), 1600);
      }
    }
  }

  private refreshWorldState(): void {
    const meta = WORLDS.find((w) => w.id === this.save.currentWorld)!;
    const allMainDone = this.getMainCompletedCount() >= 4;
    this.engine.refreshCurrentWorld({
      crystalCollected: this.save.crystals.includes(meta.id),
      minigameCompleted: this.save.completedMinigames.includes(meta.id),
      nextWorldUnlocked:
        meta.id === 'lavasa'
          ? allMainDone || this.save.unlockedWorlds >= 4
          : this.save.unlockedWorlds > meta.index || this.save.crystals.includes(meta.id) || !meta.isMainChapter,
      discoveredTreasures: this.save.discoveredTreasures,
    });
  }

  private updateObjectiveBanner(worldId: WorldId): void {
    const meta = WORLDS.find((w) => w.id === worldId)!;
    const objEl = qs('#hud-objective');
    const crystalDone = this.save.crystals.includes(worldId);
    const mgDone = this.save.completedMinigames.includes(worldId);
    if (crystalDone) {
      objEl.textContent =
        worldId === 'forever'
          ? 'I LOVE YOU, NAINA ❤️'
          : worldId === 'lavasa'
            ? 'Step through to the Secret Final Destination!'
            : 'Walk through the glowing portal gate';
    } else if (mgDone) {
      objEl.textContent = `Claim the ${meta.crystalName} at the shrine`;
    } else {
      objEl.textContent = meta.objective;
    }
  }

  private refreshHud(): void {
    const meta = WORLDS.find((w) => w.id === this.save.currentWorld)!;
    qs('#hud-chapter-num').textContent = meta.roman;
    qs('#hud-chapter-title').textContent = meta.dateLabel ? `${meta.title} • ${meta.dateLabel}` : meta.title;
    this.updateObjectiveBanner(meta.id);

    const slots = document.querySelectorAll('.crystal-slot');
    MAIN_CHAPTER_IDS.forEach((id, i) => {
      slots[i]?.classList.toggle('collected', this.save.crystals.includes(id));
    });
    qs('#hud-crystal-count').textContent = `${this.getMainCompletedCount()} / 4`;

    const allTreasures = getMergedTreasures(this.save);
    const validFound = allTreasures.filter((t) => this.save.discoveredTreasures.includes(t.id)).length;
    qs('#hud-memories-count').textContent = `${this.save.discoveredMemories.length} / ${this.activeMemoriesCache.length}`;
    qs('#hud-treasures-count').textContent = `${validFound} / ${allTreasures.length}`;
  }

  private updateInteractPrompt(item: Interactable | null): void {
    const prompt = qs('#interact-prompt');
    const touchBtn = qs('#btn-touch-interact');
    if (!item) {
      prompt.classList.add('hidden');
      touchBtn.classList.add('hidden');
      return;
    }
    qs('#interact-label').textContent = item.label;
    prompt.classList.remove('hidden');
    touchBtn.classList.remove('hidden');
  }

  private setMinigameBanner(label: string, progress: string): void {
    const el = qs('#minigame-banner');
    if (!label) {
      el.classList.add('hidden');
      return;
    }
    qs('#minigame-banner-text').textContent = label;
    qs('#minigame-banner-progress').textContent = progress;
    el.classList.remove('hidden');
  }

  private showLine(speaker: string, text: string, speak: boolean): void {
    const bar = qs('#narrator-bar');
    qs('#narrator-speaker').textContent = speaker;
    qs('#narrator-text').textContent = text;
    bar.classList.remove('hidden');
    if (speak) this.narration.speak(text);
    window.clearTimeout(this.narratorTimer);
    this.narratorTimer = window.setTimeout(() => bar.classList.add('hidden'), 6500);
  }

  private showToast(eyebrow: string, title: string, sub: string): void {
    const toast = qs('#toast');
    qs('#toast-eyebrow').textContent = eyebrow;
    qs('#toast-title').textContent = title;
    qs('#toast-sub').textContent = sub;
    toast.classList.remove('hidden');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => toast.classList.add('hidden'), 4200);
  }

  private openModal(id: string): void {
    this.closeAllModals(false);
    this.activeModal = id;
    qs('#modal-backdrop').classList.remove('hidden');
    qs(`#${id}`).classList.remove('hidden');
    if (this.engine.getMode() === 'playing') this.engine.setMode('modal');
  }

  private closeAllModals(resume = true): void {
    this.stopSlideshow();
    document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
    qs('#modal-backdrop').classList.add('hidden');
    this.activeModal = null;
    qs<HTMLAudioElement>('#mem-audio').pause();
    if (resume) this.engine.clearCameraFocus();
  }

  private async openTreasureModal(tr: TreasureItem): Promise<void> {
    const isNew = !this.save.discoveredTreasures.includes(tr.id);
    this.engine.spawnDiscoveryBurst(tr.position, tr.rare);
    this.audio.playChime(tr.rare ? 783.99 : 659.25);
    if (isNew) {
      this.save.discoveredTreasures.push(tr.id);
      persistSave(this.save);
      this.refreshHud();
      this.refreshWorldState();
      this.showLine('Naina', 'Ooh, look what we just found together!', false);
    }

    const badge = qs('#tr-badge');
    badge.textContent = tr.rare ? 'RARE Hidden Surprise ✨' : 'Hidden Surprise Unlocked';
    badge.classList.toggle('rare', tr.rare);
    qs('#tr-icon-wrap').textContent = SHAPE_ICON[tr.shape];
    qs('#tr-cat').textContent = tr.category;
    qs('#tr-title').textContent = tr.title;
    qs('#tr-message').textContent = tr.message;
    qs('#tr-extra').textContent = tr.extraCaption ?? '';

    const imgEl = qs<HTMLImageElement>('#tr-photo');
    const custom = await loadCustomPhoto(tr.id);
    const fallback = tr.photoRefId ? this.activeMemoriesCache.find((m) => m.id === tr.photoRefId)?.photoUrl : undefined;
    const src = custom ?? tr.photoUrl ?? fallback;
    if (src) {
      imgEl.src = src;
      imgEl.classList.remove('hidden');
    } else {
      imgEl.classList.add('hidden');
    }
    this.openModal('modal-treasure');
  }

  private openTreasuresCollection(): void {
    const all = getMergedTreasures(this.save);
    const unlocked = all.filter((t) => this.save.discoveredTreasures.includes(t.id)).length;
    const pct = Math.round((unlocked / all.length) * 100);
    const rareUnlocked = all.filter((t) => t.rare && this.save.discoveredTreasures.includes(t.id)).length;
    const rareTotal = all.filter((t) => t.rare).length;

    qs('#tr-stats-pill').textContent = `${unlocked} / ${all.length} • ${pct}%`;
    qs('#tr-progress-bar').style.width = `${pct}%`;
    qs('#tr-summary-line').textContent = `Unlocked: ${unlocked} • Locked: ${all.length - unlocked} • Rare: ${rareUnlocked} / ${rareTotal}`;

    const grid = qs('#treasures-grid');
    grid.innerHTML = '';
    all.forEach((tr) => {
      const found = this.save.discoveredTreasures.includes(tr.id);
      const w = WORLDS.find((x) => x.id === tr.worldId)!;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `treasure-card ${tr.rare ? 'rare' : ''} ${found ? '' : 'locked'}`;
      card.innerHTML = `
        <div class="tc-top">
          <span>${w.dateLabel ?? w.title}${tr.rare ? ' • RARE ✨' : ''}</span>
          <span class="tc-icon">${found ? SHAPE_ICON[tr.shape] : '🔒'}</span>
        </div>
        <div class="tc-title">${found ? tr.title : 'Hidden Surprise'}</div>
        <div class="tc-hint">${found ? tr.category : `Hint: ${tr.hint}`}</div>
      `;
      card.addEventListener('click', () => {
        if (found) void this.openTreasureModal(tr);
        else this.showToast('Still Hidden', w.title, tr.hint);
      });
      grid.appendChild(card);
    });
    this.openModal('modal-treasures');
  }

  private async openMemoryModal(
    mem: MemoryItem,
    opts?: { zoomFromWorld?: boolean; playlist?: MemoryItem[] },
  ): Promise<void> {
    this.audio.playMemoryOpen();
    const list = opts?.playlist ?? this.activeMemoriesCache;
    this.lightboxPlaylist = list;
    this.lightboxIdx = Math.max(0, list.findIndex((m) => m.id === mem.id));
    if (!this.save.discoveredMemories.includes(mem.id)) {
      this.save.discoveredMemories.push(mem.id);
      persistSave(this.save);
      this.refreshHud();
      if (this.save.discoveredMemories.length >= 10) {
        this.unlockAchievement('ach-mem-10', 'Memory Keeper', 'Discovered 10 real photographs from Our 2026.');
      }
    }
    const render = async () => {
      await this.populateLightbox(this.lightboxPlaylist[this.lightboxIdx]);
      this.openModal('modal-memory');
    };
    if (opts?.zoomFromWorld) window.setTimeout(() => void render(), 460);
    else await render();
  }

  private async populateLightbox(mem: MemoryItem): Promise<void> {
    if (!this.save.discoveredMemories.includes(mem.id)) {
      this.save.discoveredMemories.push(mem.id);
      persistSave(this.save);
      this.refreshHud();
    }
    const frame = qs('.lightbox-frame');
    frame.classList.add('swap');
    const world = WORLDS.find((w) => w.id === mem.worldId)!;
    qs('#mem-eyebrow').textContent = `${world.dateLabel ? world.dateLabel + ' • ' : ''}${world.title} (${this.lightboxIdx + 1}/${this.lightboxPlaylist.length})`;
    qs('#mem-title').textContent = mem.title;
    qs('#mem-story').textContent = mem.story;
    qs('#mem-message').textContent = mem.message;
    qs('#mem-date-badge').textContent = mem.date;
    qs('#mem-loc-badge').textContent = mem.location;
    qs<HTMLImageElement>('#mem-img').src = mem.photoUrl;

    const audioWrap = qs('#mem-audio-wrap');
    const audioEl = qs<HTMLAudioElement>('#mem-audio');
    const clip = await loadAudioClip(mem.id);
    if (clip) {
      audioEl.src = clip;
      audioWrap.classList.remove('hidden');
    } else {
      audioWrap.classList.add('hidden');
    }
    window.setTimeout(() => frame.classList.remove('swap'), 60);
  }

  private stepLightbox(delta: number): void {
    if (this.lightboxPlaylist.length === 0) return;
    this.lightboxIdx = (this.lightboxIdx + delta + this.lightboxPlaylist.length) % this.lightboxPlaylist.length;
    this.audio.playChime(500);
    void this.populateLightbox(this.lightboxPlaylist[this.lightboxIdx]);
  }

  private toggleSlideshow(): void {
    if (this.slideshowActive) return this.stopSlideshow();
    this.slideshowActive = true;
    qs('#btn-slideshow-toggle').textContent = '❚❚ Pause Slideshow';
    this.slideshowTimer = window.setInterval(() => this.stepLightbox(1), 3600);
  }

  private stopSlideshow(): void {
    this.slideshowActive = false;
    window.clearInterval(this.slideshowTimer);
    const btn = document.querySelector('#btn-slideshow-toggle');
    if (btn) btn.textContent = '▶ Slideshow';
  }

  private openGalleryModal(tab: 'grid' | 'timeline' = 'grid'): void {
    const all = [...this.activeMemoriesCache].sort(
      (a, b) => (a.displayOrder ?? 9999) - (b.displayOrder ?? 9999),
    );
    qs('#gallery-count').textContent = `${this.save.discoveredMemories.length} / ${all.length}`;
    document.querySelectorAll('.gallery-tab').forEach((t) => {
      t.classList.toggle('active', (t as HTMLElement).dataset.gtab === tab);
    });
    qs('#gallery-grid').classList.toggle('hidden', tab !== 'grid');
    qs('#gallery-timeline').classList.toggle('hidden', tab !== 'timeline');

    const grid = qs('#gallery-grid');
    grid.innerHTML = '';
    all.forEach((mem) => {
      const world = WORLDS.find((w) => w.id === mem.worldId)!;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gallery-item';
      btn.innerHTML = `
        <img class="gallery-thumb cine-grade" src="${mem.photoUrl}" alt="${mem.title}" loading="lazy" />
        <div class="gallery-meta">
          <div class="gallery-title">${mem.title}</div>
          <div class="gallery-world">${mem.date} • ${world.title}</div>
        </div>
      `;
      btn.addEventListener('click', () => void this.openMemoryModal(mem, { playlist: all }));
      grid.appendChild(btn);
    });

    const tl = qs('#gallery-timeline');
    tl.innerHTML = '';
    const sorted = [...all].sort((a, b) => a.date.localeCompare(b.date));
    sorted.forEach((mem) => {
      const world = WORLDS.find((w) => w.id === mem.worldId)!;
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'timeline-entry';
      row.innerHTML = `
        <img class="cine-grade" src="${mem.photoUrl}" alt="${mem.title}" loading="lazy" />
        <div>
          <div class="tl-date">${mem.date} &bull; ${world.title}</div>
          <div class="tl-title">${mem.title}</div>
          <div class="tl-loc">${mem.location}</div>
          <div class="tl-story">${mem.story}</div>
        </div>
      `;
      row.addEventListener('click', () => void this.openMemoryModal(mem, { playlist: sorted }));
      tl.appendChild(row);
    });

    this.openModal('modal-gallery');
  }

  private openNoteModal(note: NoteItem): void {
    this.audio.playChime(659.25);
    if (!this.save.discoveredNotes.includes(note.id)) {
      this.save.discoveredNotes.push(note.id);
      persistSave(this.save);
      this.refreshHud();
    }
    qs('#letter-eyebrow').textContent = note.kind === 'secret' ? 'Hidden Secret Found ✨' : note.kind === 'joke' ? 'Inside Joke' : 'Love Note';
    qs('#letter-title').textContent = note.title;
    qs('#letter-body').textContent = note.body;
    qs('#letter-sign').textContent = note.sign;
    this.openModal('modal-letter');
  }

  private openMinigameModal(worldId: WorldId): void {
    const container = qs('#mg-container');
    const footer = qs('#mg-footer');
    this.audio.playChime(587.33);

    if (worldId === 'universe') {
      qs('#mg-eyebrow').textContent = '8 April • Memory Garden';
      qs('#mg-title').textContent = 'Our First Touch';
      qs('#mg-desc').textContent = 'Match six pairs of our photographs to relive 8 April and hold hands under the roses.';
      mountMemoryPairsGame(
        container,
        footer,
        this.activeMemoriesCache.filter((m) => m.worldId === 'universe' || m.worldId === 'beginning'),
        () => {
          this.closeAllModals();
          this.markMinigameComplete('universe');
          this.handleHoldHands();
          this.showToast('8 April Relived', 'Claim the First Touch Crystal', 'Visit the north garden shrine.');
        },
        (p) => this.audio.playChime(p),
      );
    } else if (worldId === 'lavasa') {
      this.openFourGatesModal();
      return;
    } else if (worldId === 'forever') {
      qs('#mg-eyebrow').textContent = 'Final Destination';
      qs('#mg-title').textContent = 'Trace the Star Heart';
      qs('#mg-desc').textContent = 'Connect the stars 1 to 8 to light the sky for Naina.';
      mountConstellationGame(
        container,
        footer,
        () => {
          this.closeAllModals();
          this.markMinigameComplete('forever');
          this.engine.triggerWorldEvent('fireworks');
          this.audio.playFirework();
          this.showToast('Constellation Lit', 'Claim the Forever Heart', 'Walk beneath the Glowing Heart!');
        },
        (p) => this.audio.playChime(p),
      );
    }
    this.openModal('modal-minigame');
  }

  private openFourGatesModal(): void {
    const ch4Done = this.save.crystals.includes('lavasa') || this.save.unlockedWorlds >= 4;
    const visited = this.save.visitedBonusWorlds;
    const gate4Open = this.save.finalGateUnlocked || visited.length >= 3;
    const grid = qs('#four-gates-grid');
    grid.innerHTML = '';

    qs('#gates-subtitle').textContent = gate4Open
      ? 'Every little world has brought us closer to forever. Our final destination awaits.'
      : `Visited ${visited.length} / 3 bonus worlds. Visit all three and return here to unlock Gate 4.`;

    const gates: { id: WorldId; num: string; icon: string; title: string; desc: string; glow: string; unlocked: boolean; isVisited: boolean; isFinale?: boolean }[] = [
      {
        id: 'memories_world',
        num: 'Gate 1',
        icon: '📸',
        title: 'Our Memories',
        desc: 'Step inside our celestial 3D photo gallery & timeline.',
        glow: 'radial-gradient(circle at 50% 25%, #f5c4d0, transparent 70%)',
        unlocked: ch4Done,
        isVisited: visited.includes('memories_world'),
      },
      {
        id: 'through',
        num: 'Gate 2',
        icon: '🌧️',
        title: 'Through Everything',
        desc: 'Peaceful rainy sanctuary, glowing pavilion & steady lanterns.',
        glow: 'radial-gradient(circle at 50% 25%, #8bb4e8, transparent 70%)',
        unlocked: ch4Done,
        isVisited: visited.includes('through'),
      },
      {
        id: 'adventures',
        num: 'Gate 3',
        icon: '☕',
        title: 'Twilight Promenade',
        desc: 'Evening café plaza, arched canal bridge & glowing Ferris wheel.',
        glow: 'radial-gradient(circle at 50% 25%, #f5be7a, transparent 70%)',
        unlocked: ch4Done,
        isVisited: visited.includes('adventures'),
      },
      {
        id: 'forever',
        num: 'Gate 4',
        icon: gate4Open ? '💍' : '🔒',
        title: 'Secret Final Destination',
        desc: gate4Open
          ? 'Unlocked! Enter the starry finale and experience the proposal.'
          : 'Three worlds hold three pieces of our story. Discover every one to unlock our forever.',
        glow: 'radial-gradient(circle at 50% 25%, #ffd97a, transparent 70%)',
        unlocked: gate4Open,
        isVisited: this.save.endingSeen,
        isFinale: true,
      },
    ];

    gates.forEach((g) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gate-door ${g.unlocked ? '' : 'locked'} ${g.isVisited && !g.isFinale ? 'visited' : ''} ${g.isFinale && g.unlocked ? 'unlocked-finale' : ''}`;
      btn.style.setProperty('--gate-glow', g.glow);
      btn.innerHTML = `
        <span class="gate-num">${g.num}</span>
        <span class="gate-icon">${g.icon}</span>
        <span class="gate-title">${g.title}</span>
        <span class="gate-desc">${g.desc}</span>
        <span class="gate-badge">${!g.unlocked ? 'Locked' : g.isFinale ? 'Enter Forever →' : g.isVisited ? 'Visited ✓ (Revisit)' : 'Enter Door →'}</span>
      `;
      btn.addEventListener('click', () => {
        if (!g.unlocked) {
          this.showToast(
            g.isFinale ? 'Gate 4 Locked' : 'Complete Chapter IV First',
            g.title,
            g.isFinale
              ? 'Three worlds hold three pieces of our story. Discover every one to unlock our forever.'
              : 'Finish Chapter IV (Lavasa) to open the bonus world doors.',
          );
          return;
        }
        if (g.isFinale) {
          void this.launchSurpriseEnding();
        } else {
          void this.transitionToWorld(g.id);
        }
      });
      grid.appendChild(btn);
    });
    this.openModal('modal-four-gates');
  }

  private openChaptersModal(): void {
    const grid = qs('#chapters-grid');
    grid.innerHTML = '';
    const mainDone = this.getMainCompletedCount();
    WORLDS.forEach((w) => {
      const unlocked =
        w.isBonus ||
        (w.id === 'forever' ? mainDone >= 4 || this.save.unlockedWorlds >= 4 : w.index <= this.save.unlockedWorlds || this.save.crystals.includes(w.id));
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `chapter-card ${unlocked ? '' : 'locked'} ${this.save.currentWorld === w.id ? 'current' : ''}`;
      const crystal = this.save.crystals.includes(w.id);
      card.innerHTML = `
        <div class="cc-swatch" style="background:${w.swatch}"></div>
        <span class="cc-num">${w.isBonus ? 'Bonus World' : w.id === 'forever' ? 'Secret Finale' : `Chapter ${w.roman}`}</span>
        ${w.dateLabel ? `<span class="cc-date">${w.dateLabel}</span>` : ''}
        <span class="cc-title">${w.title}</span>
        <span class="cc-desc">${w.description}</span>
        <span class="cc-status">${crystal ? '✦ Completed' : unlocked ? 'Explore →' : 'Complete Previous Chapter'}</span>
      `;
      if (unlocked) card.addEventListener('click', () => void this.transitionToWorld(w.id));
      grid.appendChild(card);
    });
    this.openModal('modal-chapters');
  }

  private openPhotoStudioModal(): void {
    this.renderPhotoStudio();
    this.openModal('modal-studio');
  }

  private renderPhotoStudio(): void {
    const body = qs('#studio-body');
    const today = new Date().toISOString().slice(0, 10);
    let selectedDataUrl = '';
    let selectedFileName = '';
    let selectedAspect = 0.75;

    body.innerHTML = `
      <div class="photo-studio-card">
        <div class="photo-studio-preview-col">
          <label class="photo-studio-drop" for="ps-file-input" id="ps-drop-zone">
            <img id="ps-preview-img" class="photo-studio-preview cine-grade hidden" alt="New memory preview" />
            <div id="ps-drop-empty" class="photo-studio-empty">
              <span class="ps-empty-icon">&#128247;</span>
              <strong>Choose a Photograph</strong>
              <span>Tap or click to preview before saving</span>
            </div>
            <input id="ps-file-input" type="file" accept="image/*" hidden />
          </label>
          <p id="ps-file-name" class="ps-file-name">No photo selected yet</p>
        </div>
        <div class="studio-fields">
          <div class="studio-field">
            <label for="ps-title">Memory Title *</label>
            <input id="ps-title" type="text" placeholder="e.g. Evening Coffee Walk" maxlength="120" />
          </div>
          <div class="studio-field">
            <label for="ps-date">Date *</label>
            <input id="ps-date" type="date" value="${today}" />
          </div>
          <div class="studio-field full">
            <label for="ps-location">Location (optional)</label>
            <input id="ps-location" type="text" placeholder="e.g. Pune Lakeside" maxlength="120" />
          </div>
          <div class="studio-field full">
            <label for="ps-story">Caption / Story</label>
            <textarea id="ps-story" placeholder="Write the memory behind this photograph..."></textarea>
          </div>
          <div class="studio-field full">
            <label for="ps-message">Personal Note (optional)</label>
            <textarea id="ps-message" placeholder="Add a short love note for this page of our album..."></textarea>
          </div>
          <div class="studio-field full photo-studio-actions">
            <p id="ps-status" class="ps-status"></p>
            <button id="ps-save-btn" type="button" class="btn btn-primary btn-glow">Save New Memory &#10084;&#65039;</button>
          </div>
        </div>
      </div>
      <div class="readonly-lock-note">
        <span>&#128274;</span>
        <span>All <strong>${this.activeMemoriesCache.length}</strong> saved memories and treasures are permanently read-only and cannot be edited, replaced, or deleted. Only new memories can be added through Photo Studio.</span>
      </div>
    `;

    const fileInput = body.querySelector<HTMLInputElement>('#ps-file-input')!;
    const previewImg = body.querySelector<HTMLImageElement>('#ps-preview-img')!;
    const dropEmpty = body.querySelector<HTMLElement>('#ps-drop-empty')!;
    const fileNameEl = body.querySelector<HTMLElement>('#ps-file-name')!;
    const titleEl = body.querySelector<HTMLInputElement>('#ps-title')!;
    const dateEl = body.querySelector<HTMLInputElement>('#ps-date')!;
    const locEl = body.querySelector<HTMLInputElement>('#ps-location')!;
    const storyEl = body.querySelector<HTMLTextAreaElement>('#ps-story')!;
    const msgEl = body.querySelector<HTMLTextAreaElement>('#ps-message')!;
    const statusEl = body.querySelector<HTMLElement>('#ps-status')!;
    const saveBtn = body.querySelector<HTMLButtonElement>('#ps-save-btn')!;

    fileInput.addEventListener('change', () => {
      const f = fileInput.files?.[0];
      if (!f) return;
      if (!f.type.startsWith('image/')) {
        statusEl.textContent = 'Please select a valid image file.';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result);
        const img = new Image();
        img.onload = () => {
          selectedDataUrl = dataUrl;
          selectedFileName = f.name;
          selectedAspect = Number((img.width / Math.max(1, img.height)).toFixed(3));
          previewImg.src = dataUrl;
          previewImg.classList.remove('hidden');
          dropEmpty.classList.add('hidden');
          fileNameEl.textContent = `${f.name} (${img.width}×${img.height})`;
          if (!titleEl.value.trim()) {
            titleEl.value = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
          }
          statusEl.textContent = 'Ready to save this new memory!';
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(f);
    });

    saveBtn.addEventListener('click', async () => {
      if (this.savingNewMemory) return;
      const title = titleEl.value.trim();
      const date = dateEl.value.trim() || today;
      if (!selectedDataUrl) {
        statusEl.textContent = 'Please choose a photograph first.';
        return;
      }
      if (!title) {
        statusEl.textContent = 'Please enter a title for this new memory.';
        titleEl.focus();
        return;
      }
      this.savingNewMemory = true;
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';
      try {
        const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const created = appendNewMemory(this.save, {
          id,
          worldId: 'memories_world',
          photoFile: selectedFileName || `${id}.jpg`,
          photoUrl: selectedDataUrl,
          aspect: selectedAspect,
          title,
          date,
          location: locEl.value.trim() || 'Our Little Odyssey',
          story: storyEl.value.trim() || 'A new page added to our love story.',
          message: msgEl.value.trim() || 'Saved forever in our album.',
        });
        if (!created) {
          statusEl.textContent = 'This memory was already saved (duplicate prevented).';
          return;
        }
        await saveCustomPhoto(id, selectedDataUrl);
        await this.refreshHydratedMemories();
        this.refreshHud();
        this.showToast('New Memory Saved ❤️', title, 'Added permanently to OUR MEMORIES.');
        this.openGalleryModal('grid');
        window.setTimeout(() => {
          const grid = document.querySelector('#gallery-grid');
          if (grid) grid.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      } catch {
        statusEl.textContent = 'Could not save this photo. Please try a smaller image file.';
      } finally {
        this.savingNewMemory = false;
        saveBtn.disabled = false;
        saveBtn.innerHTML = 'Save New Memory &#10084;&#65039;';
      }
    });
  }

  private async launchSurpriseEnding(): Promise<void> {
    this.audio.unlock();
    this.narration.unlock();
    this.save.endingSeen = true;
    this.save.unlockedWorlds = 4;
    persistSave(this.save);
    this.closeAllModals(false);
    qs('#main-menu').classList.remove('visible');
    qs('#hud').classList.add('hidden');

    if (this.save.currentWorld !== 'forever') {
      this.save.currentWorld = 'forever';
      this.loadWorldIntoEngine('forever');
    }

    const discovered = this.activeMemoriesCache.filter((m) => this.save.discoveredMemories.includes(m.id));
    this.endingDirector = new EndingDirector({
      overlay: qs('#ending-overlay'),
      wrap: qs('#ending-scene-wrap'),
      curtain: qs('#ending-fade-curtain'),
      memories: discovered.length >= 3 ? discovered : this.activeMemoriesCache.slice(0, 6),
      letter: getFinalLetter(this.save),
      gift: getFinalGift(this.save),
      setEngineMode: (m) => this.engine.setMode(m),
      setSoftMusic: () => this.audio.setWorld('forever', 0),
      narrate: (txt) => this.narration.speak(txt),
      playChime: (p) => this.audio.playChime(p),
      playFirework: () => this.audio.playFirework(),
      playFanfare: () => this.audio.playCrystalFanfare(),
      onJourneyCompleted: () => {
        // Mark completion so exiting cleanly resets gameplay progress on next launch ONLY (user content preserved!)
        this.save.pendingJourneyReset = true;
        this.save.endingSeen = true;
        persistSave(this.save);
      },
      onReliveJourney: () => {
        this.endingDirector?.stop();
        this.save = resetGameplayProgressOnly(this.save);
        this.save.started = true;
        persistSave(this.save);
        void this.transitionToWorld('beginning');
      },
      onExitStory: () => {
        this.endingDirector?.stop();
        this.save = resetGameplayProgressOnly(this.save);
        persistSave(this.save);
        qs('#hud').classList.add('hidden');
        qs('#btn-return-ch4').classList.add('hidden');
        qs('#btn-continue').classList.add('hidden');
        qs('#main-menu').classList.add('visible');
        this.engine.setMode('menu');
      },
    });
    await this.endingDirector.start();
  }

  private syncSettingsUI(): void {
    const s = this.save.settings;
    qs<HTMLInputElement>('#opt-music-en').checked = s.musicEnabled;
    qs<HTMLInputElement>('#opt-sfx-en').checked = s.sfxEnabled;
    qs<HTMLInputElement>('#opt-narration-en').checked = s.narrationEnabled;
    qs<HTMLInputElement>('#opt-master-vol').value = String(s.masterVolume);
    qs<HTMLInputElement>('#opt-music-vol').value = String(s.musicVolume);
    qs<HTMLInputElement>('#opt-sfx-vol').value = String(s.sfxVolume);
    qs<HTMLSelectElement>('#opt-quality').value = s.quality;
    qs<HTMLInputElement>('#opt-bloom').checked = s.bloom;
    qs<HTMLInputElement>('#opt-sens').value = String(s.sensitivity);
    qs<HTMLInputElement>('#opt-invert-y').checked = s.invertY;
    qs<HTMLInputElement>('#opt-touch').checked = s.touchControls;
  }

  private updateTouchVisibility(): void {
    qs('#touch-controls').classList.toggle('hidden', !this.save.settings.touchControls);
  }

  private setupJoystick(): void {
    const zone = qs('#joystick-zone');
    const knob = qs('#joystick-knob');
    let active = false;
    let cx = 0;
    let cy = 0;
    const maxR = 40;
    zone.addEventListener('pointerdown', (e) => {
      active = true;
      const r = zone.getBoundingClientRect();
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2;
      zone.setPointerCapture(e.pointerId);
    });
    zone.addEventListener('pointermove', (e) => {
      if (!active) return;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const clamped = Math.min(Math.hypot(dx, dy), maxR);
      const ang = Math.atan2(dy, dx);
      const tx = Math.cos(ang) * clamped;
      const ty = Math.sin(ang) * clamped;
      knob.style.transform = `translate(${tx}px, ${ty}px)`;
      this.engine.setTouchMove(tx / maxR, ty / maxR);
    });
    const end = () => {
      active = false;
      knob.style.transform = 'translate(0px, 0px)';
      this.engine.setTouchMove(0, 0);
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
    qs('#btn-touch-jump').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.engine.triggerJump();
    });
    qs('#btn-touch-interact').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.engine.triggerInteract();
    });
  }

  private bindUI(): void {
    qs('#btn-start').addEventListener('click', () => this.startJourney(false));
    qs('#btn-continue').addEventListener('click', () => this.startJourney(true));
    qs('#btn-menu-chapters').addEventListener('click', () => {
      this.audio.unlock();
      this.openChaptersModal();
    });
    qs('#btn-menu-gates').addEventListener('click', () => {
      this.audio.unlock();
      this.openFourGatesModal();
    });
    qs('#btn-return-ch4').addEventListener('click', () => {
      void this.transitionToWorld('lavasa').then(() => window.setTimeout(() => this.openFourGatesModal(), 700));
    });
    // PWA install prompt support on Android & desktop browsers
    let deferredPrompt: { prompt: () => Promise<void> } | null = null;
    window.addEventListener('beforeinstallprompt', (ev) => {
      ev.preventDefault();
      deferredPrompt = ev as unknown as { prompt: () => Promise<void> };
      qs('#btn-pwa-install').classList.remove('hidden');
    });
    qs('#btn-pwa-install').addEventListener('click', async () => {
      if (!deferredPrompt) return;
      await deferredPrompt.prompt();
      deferredPrompt = null;
      qs('#btn-pwa-install').classList.add('hidden');
    });
    qs('#btn-menu-treasures').addEventListener('click', () => {
      this.audio.unlock();
      this.openTreasuresCollection();
    });
    qs('#btn-menu-gallery').addEventListener('click', () => {
      this.audio.unlock();
      this.openGalleryModal('grid');
    });
    qs('#btn-menu-studio').addEventListener('click', () => {
      this.audio.unlock();
      this.openPhotoStudioModal();
    });
    qs('#btn-menu-settings').addEventListener('click', () => this.openModal('modal-settings'));

    // Companion bar
    qs('#btn-naina-hand').addEventListener('click', () => {
      this.audio.unlock();
      this.narration.unlock();
      this.handleHoldHands();
    });
    qs('#btn-naina-hug').addEventListener('click', () => {
      this.audio.unlock();
      this.narration.unlock();
      this.handleHug();
    });
    qs('#btn-naina-talk').addEventListener('click', () => {
      this.audio.unlock();
      this.narration.unlock();
      this.handleTalkToNaina();
    });

    // HUD
    qs('#interact-prompt').addEventListener('click', () => this.engine.triggerInteract());
    qs('#btn-hud-treasures').addEventListener('click', () => this.openTreasuresCollection());
    qs('#btn-hud-gallery').addEventListener('click', () => this.openGalleryModal('grid'));
    qs('#btn-hud-map').addEventListener('click', () => this.openChaptersModal());
    qs('#btn-hud-pause').addEventListener('click', () => this.openModal('modal-pause'));

    const syncMusicMiniUI = () => {
      const playing = this.audio.isMusicPlaying();
      const muted = this.audio.isMuted();
      qs('#music-play-icon').innerHTML = playing ? '&#10074;&#10074;' : '&#9654;';
      qs('#music-mute-icon').innerHTML = muted ? '&#128263;' : '&#128266;';
      qs('#icon-sound-on').classList.toggle('hidden', muted);
      qs('#icon-sound-off').classList.toggle('hidden', !muted);
      qs<HTMLInputElement>('#music-mini-vol').value = String(this.save.settings.musicVolume);
    };

    qs('#btn-music-play').addEventListener('click', () => {
      this.audio.toggleMusicPlay();
      syncMusicMiniUI();
    });
    qs('#btn-music-mute').addEventListener('click', () => {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (muted) this.narration.stop();
      syncMusicMiniUI();
    });
    qs<HTMLInputElement>('#music-mini-vol').addEventListener('input', (ev) => {
      const v = Number((ev.target as HTMLInputElement).value);
      this.save.settings.musicVolume = v;
      persistSave(this.save);
      this.audio.setMusicVolume(v);
      qs<HTMLInputElement>('#opt-music-vol').value = String(v);
    });
    // Sync play icon once user clicks Start / Continue
    qs('#btn-start').addEventListener('click', () => window.setTimeout(syncMusicMiniUI, 80));
    qs('#btn-continue').addEventListener('click', () => window.setTimeout(syncMusicMiniUI, 80));
    syncMusicMiniUI();

    qs('#btn-hud-sound').addEventListener('click', () => {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (muted) this.narration.stop();
      syncMusicMiniUI();
    });

    // Lightbox & Gallery
    qs('#btn-mem-prev').addEventListener('click', () => this.stepLightbox(-1));
    qs('#btn-mem-next').addEventListener('click', () => this.stepLightbox(1));
    qs('#btn-slideshow-toggle').addEventListener('click', () => this.toggleSlideshow());
    qs('#btn-gal-photo-studio').addEventListener('click', () => this.openPhotoStudioModal());
    qs('#btn-gal-slideshow').addEventListener('click', () => {
      if (this.activeMemoriesCache.length === 0) return;
      void this.openMemoryModal(this.activeMemoriesCache[0], { playlist: this.activeMemoriesCache });
      window.setTimeout(() => this.toggleSlideshow(), 120);
    });
    qs('#btn-tr-collection').addEventListener('click', () => this.openTreasuresCollection());
    document.querySelectorAll('.gallery-tab').forEach((tab) => {
      tab.addEventListener('click', () => this.openGalleryModal((tab as HTMLElement).dataset.gtab as 'grid' | 'timeline'));
    });

    // Pause
    qs('#btn-pause-resume').addEventListener('click', () => this.closeAllModals());
    qs('#btn-pause-chapters').addEventListener('click', () => this.openChaptersModal());
    qs('#btn-pause-treasures').addEventListener('click', () => this.openTreasuresCollection());
    qs('#btn-pause-gallery').addEventListener('click', () => this.openGalleryModal('grid'));
    qs('#btn-pause-studio').addEventListener('click', () => this.openPhotoStudioModal());
    qs('#btn-pause-settings').addEventListener('click', () => this.openModal('modal-settings'));
    qs('#btn-pause-menu').addEventListener('click', () => {
      this.closeAllModals(false);
      this.narration.stop();
      qs('#hud').classList.add('hidden');
      qs('#btn-continue').classList.toggle('hidden', !this.save.started);
      qs('#main-menu').classList.add('visible');
      this.engine.setMode('menu');
    });

    document.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', () => this.closeAllModals()));
    qs('#modal-backdrop').addEventListener('click', () => {
      if (this.activeModal !== 'modal-minigame') this.closeAllModals();
    });

    // Photo Studio (Add New Memories Only)
    qs('#btn-studio-view-gallery').addEventListener('click', () => this.openGalleryModal('grid'));

    // Settings
    const apply = () => {
      this.save.settings = {
        musicEnabled: qs<HTMLInputElement>('#opt-music-en').checked,
        sfxEnabled: qs<HTMLInputElement>('#opt-sfx-en').checked,
        narrationEnabled: qs<HTMLInputElement>('#opt-narration-en').checked,
        masterVolume: Number(qs<HTMLInputElement>('#opt-master-vol').value),
        musicVolume: Number(qs<HTMLInputElement>('#opt-music-vol').value),
        sfxVolume: Number(qs<HTMLInputElement>('#opt-sfx-vol').value),
        quality: qs<HTMLSelectElement>('#opt-quality').value as 'low' | 'medium' | 'high',
        bloom: qs<HTMLInputElement>('#opt-bloom').checked,
        sensitivity: Number(qs<HTMLInputElement>('#opt-sens').value),
        invertY: qs<HTMLInputElement>('#opt-invert-y').checked,
        touchControls: qs<HTMLInputElement>('#opt-touch').checked,
      };
      persistSave(this.save);
      this.audio.applySettings(this.save.settings);
      this.narration.setEnabled(this.save.settings.narrationEnabled);
      this.narration.setVolume(this.save.settings.masterVolume);
      this.engine.applySettings(this.save.settings);
      this.updateTouchVisibility();
    };
    [
      '#opt-music-en',
      '#opt-sfx-en',
      '#opt-narration-en',
      '#opt-master-vol',
      '#opt-music-vol',
      '#opt-sfx-vol',
      '#opt-quality',
      '#opt-bloom',
      '#opt-sens',
      '#opt-invert-y',
      '#opt-touch',
    ].forEach((sel) => qs(sel).addEventListener('change', apply));

    qs('#btn-unlock-all').addEventListener('click', () => {
      this.save.unlockedWorlds = 4;
      persistSave(this.save);
      this.refreshWorldState();
      this.showToast('All Worlds Unlocked', 'Preview Mode Active', 'Visit Sunset Love Point, Lavasa & Forever!');
    });
    qs('#btn-preview-ending').addEventListener('click', () => void this.launchSurpriseEnding());
    qs('#btn-reset-save').addEventListener('click', () => {
      if (!confirm('Reset journey progress? (Personalized notes & photos stay safe if exported.)')) return;
      const keep = {
        customMemories: this.save.customMemories,
        addedMemories: this.save.addedMemories,
        removedMemoryIds: this.save.removedMemoryIds,
        customNotes: this.save.customNotes,
        customTreasures: this.save.customTreasures,
        customFinalLetter: this.save.customFinalLetter,
        customFinalGift: this.save.customFinalGift,
      };
      this.save = { ...createInitialSave(), ...keep };
      persistSave(this.save);
      void this.transitionToWorld('beginning');
    });

    // Hotkeys
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Escape') {
        if (this.activeModal) this.closeAllModals();
        else if (this.engine.getMode() === 'playing') this.openModal('modal-pause');
      } else if (e.code === 'KeyG' && this.engine.getMode() === 'playing') {
        this.openGalleryModal('grid');
      } else if (e.code === 'KeyT' && this.engine.getMode() === 'playing') {
        this.openTreasuresCollection();
      } else if (e.code === 'KeyM' && this.engine.getMode() === 'playing') {
        this.openChaptersModal();
      } else if (e.code === 'KeyH' && this.engine.getMode() === 'playing') {
        this.handleHoldHands();
      } else if (e.code === 'KeyJ' && this.engine.getMode() === 'playing') {
        this.handleHug();
      } else if (e.code === 'KeyC' && this.engine.getMode() === 'playing') {
        this.handleTalkToNaina();
      } else if (e.code === 'ArrowRight' && this.activeModal === 'modal-memory') {
        this.stepLightbox(1);
      } else if (e.code === 'ArrowLeft' && this.activeModal === 'modal-memory') {
        this.stepLightbox(-1);
      }
    });
  }

  private esc(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
