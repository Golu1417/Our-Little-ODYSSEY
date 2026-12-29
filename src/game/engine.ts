import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { CompanionPose, GameSettings, Interactable, MemoryItem, NoteItem, TreasureItem, WorldId } from '../types';
import { createBoyfriend, createCompanionOrb, createHeroine, type CharacterPose, type CharacterRig } from './character';
import { updateWaterMaterials } from './textures';
import { DiscoveryBurstSystem } from './treasures';
import { buildWorldById } from './worlds';
import type { BuiltWorld, WorldCallbacks } from './worldTypes';

export type EngineMode =
  | 'menu'
  | 'intro-pan'
  | 'playing'
  | 'paused'
  | 'modal'
  | 'focus-frame'
  | 'companion-moment'
  | 'finale-walk'
  | 'finale-meet'
  | 'proposal-cine'
  | 'ending';

export class Our2026Engine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;

  private player: CharacterRig; // "Our Little ODYSSEY" (player)
  private naina: CharacterRig;  // Interactive living companion "Naina"
  private companionOrb: ReturnType<typeof createCompanionOrb>;
  private bursts: DiscoveryBurstSystem;
  private currentWorld: BuiltWorld | null = null;
  private settings: GameSettings;
  private callbacks: WorldCallbacks;

  private mode: EngineMode = 'menu';
  private time = 0;
  private lastTs = 0;
  private rafId = 0;
  private introTimer = 0;
  private finaleWalkT = 0;
  private proposalTimer = 0;
  private momentTimer = 0;
  private activeCompanionPose: CompanionPose = 'follow';
  private holdingHands = false;
  private momentAnchor: { x: number; y: number; z: number; yaw: number } | null = null;

  // Player physics state
  private playerPos = new THREE.Vector3(0, 0, 14);
  private playerYaw = Math.PI;
  private nainaPos = new THREE.Vector3(1.1, 0, 14.3);
  private nainaYaw = Math.PI;
  private vy = 0;
  private grounded = true;
  private coyoteTimer = 0;
  private stepTimer = 0;

  // Camera orbit & focus state
  private camYaw = 0;
  private camPitch = 0.28;
  private camDist = 7.6;
  private dragging = false;
  private downPtrX = 0;
  private downPtrY = 0;
  private lastPtrX = 0;
  private lastPtrY = 0;
  private raycaster = new THREE.Raycaster();
  private ptrNdc = new THREE.Vector2();
  private focusPos: THREE.Vector3 | null = null;
  private focusLook: THREE.Vector3 | null = null;

  // Input state
  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private closestInteractable: Interactable | null = null;
  private onInteractableChange: (item: Interactable | null) => void;
  private onStep: () => void;
  private onJump: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    settings: GameSettings,
    callbacks: WorldCallbacks,
    hooks: {
      onInteractableChange: (item: Interactable | null) => void;
      onStep: () => void;
      onJump: () => void;
    },
  ) {
    this.canvas = canvas;
    this.settings = settings;
    this.callbacks = callbacks;
    this.onInteractableChange = hooks.onInteractableChange;
    this.onStep = hooks.onStep;
    this.onJump = hooks.onJump;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.shadowMap.enabled = settings.quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 260);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.24,
      0.5,
      0.93,
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // Our Little ODYSSEY (player) + Naina (living interactive companion walking beside him!)
    this.player = createBoyfriend();
    this.naina = createHeroine();
    this.companionOrb = createCompanionOrb();
    this.bursts = new DiscoveryBurstSystem();
    this.scene.add(this.player.root, this.naina.root, this.companionOrb.group, this.bursts.group);

    this.applySettings(settings);
    this.bindInputs();
    this.handleResize();

    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  public applySettings(settings: GameSettings): void {
    this.settings = settings;
    const dprCap = settings.quality === 'high' ? 2 : settings.quality === 'medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    this.renderer.shadowMap.enabled = settings.quality !== 'low';
    this.bloomPass.enabled = settings.bloom && settings.quality !== 'low';
    this.bloomPass.strength = settings.quality === 'high' ? 0.24 : 0.18;
    this.handleResize();
  }

  public setMode(mode: EngineMode): void {
    this.mode = mode;
    const cinematic =
      mode === 'intro-pan' ||
      mode === 'companion-moment' ||
      mode === 'finale-walk' ||
      mode === 'finale-meet' ||
      mode === 'proposal-cine' ||
      mode === 'ending';
    document.body.classList.toggle('cinematic', cinematic);

    if (mode === 'intro-pan') {
      this.introTimer = 0;
    } else if (mode === 'proposal-cine') {
      this.proposalTimer = 0;
      this.currentWorld?.onWorldEvent?.('fireworks');
    } else if (mode === 'finale-walk') {
      this.finaleWalkT = 0;
      this.activeCompanionPose = 'follow';
      this.nainaPos.set(0.65, 0.28, -9.2);
      this.nainaYaw = 0;
      this.playerPos.set(0, 0, 12.2);
      this.playerYaw = Math.PI;
      this.currentWorld?.onWorldEvent?.('fireworks');
    } else if (mode === 'finale-meet' || mode === 'ending') {
      this.activeCompanionPose = 'hold-hands';
      this.nainaPos.set(0.58, 0.28, -9.1);
      this.nainaYaw = -0.35;
      this.playerPos.set(-0.58, 0.28, -9.1);
      this.playerYaw = Math.PI + 0.35;
      this.player.root.position.copy(this.playerPos);
      this.player.root.rotation.y = this.playerYaw;
      this.naina.root.position.copy(this.nainaPos);
      this.naina.root.rotation.y = this.nainaYaw;
      this.currentWorld?.onWorldEvent?.('fireworks');
    } else if (mode === 'playing') {
      this.focusPos = null;
      this.focusLook = null;
    }

    if (mode !== 'playing') {
      this.onInteractableChange(null);
      this.closestInteractable = null;
    }
  }

  public getMode(): EngineMode {
    return this.mode;
  }

  public toggleHoldHands(): boolean {
    this.holdingHands = !this.holdingHands;
    this.activeCompanionPose = this.holdingHands ? 'hold-hands' : 'follow';
    if (this.holdingHands) {
      this.spawnDiscoveryBurst({ x: (this.playerPos.x + this.nainaPos.x) / 2, y: this.playerPos.y + 1.1, z: (this.playerPos.z + this.nainaPos.z) / 2 }, false);
    }
    return this.holdingHands;
  }

  public triggerRomanticMoment(
    kind: 'hug' | 'sit' | 'first-kiss',
    anchor?: { x: number; y: number; z: number; yaw: number },
  ): void {
    this.activeCompanionPose = kind;
    this.momentTimer = kind === 'first-kiss' ? 4.8 : kind === 'hug' ? 3.8 : 4.2;
    this.momentAnchor = anchor ?? {
      x: this.playerPos.x,
      y: this.playerPos.y,
      z: this.playerPos.z,
      yaw: this.playerYaw,
    };
    this.setMode('companion-moment');
    this.spawnDiscoveryBurst({ x: this.momentAnchor.x, y: this.momentAnchor.y + 1.5, z: this.momentAnchor.z }, kind === 'first-kiss');
  }

  public focusCameraOn(pos: { x: number; y: number; z: number }, lookAt: { x: number; y: number; z: number }): void {
    this.focusPos = new THREE.Vector3(pos.x, pos.y, pos.z);
    this.focusLook = new THREE.Vector3(lookAt.x, lookAt.y, lookAt.z);
    this.setMode('focus-frame');
  }

  public clearCameraFocus(): void {
    this.focusPos = null;
    this.focusLook = null;
    if (this.mode === 'focus-frame' || this.mode === 'modal') {
      this.setMode('playing');
    }
  }

  public spawnDiscoveryBurst(pos: { x: number; y: number; z: number }, rare = false): void {
    this.bursts.spawn(new THREE.Vector3(pos.x, pos.y, pos.z), rare);
  }

  public loadWorld(
    id: WorldId,
    data: {
      memories: MemoryItem[];
      allMemories: MemoryItem[];
      notes: NoteItem[];
      treasures: TreasureItem[];
      discoveredTreasures: string[];
      crystalCollected: boolean;
      minigameCompleted: boolean;
      nextWorldUnlocked: boolean;
    },
  ): void {
    if (this.currentWorld) {
      this.scene.remove(this.currentWorld.group);
      this.currentWorld.group.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
      });
      this.currentWorld = null;
    }

    const built = buildWorldById(id, {
      scene: this.scene,
      memories: data.memories,
      allMemories: data.allMemories,
      notes: data.notes,
      treasures: data.treasures,
      discoveredTreasures: data.discoveredTreasures,
      crystalCollected: data.crystalCollected,
      minigameCompleted: data.minigameCompleted,
      nextWorldUnlocked: data.nextWorldUnlocked,
      quality: this.settings.quality,
      callbacks: this.callbacks,
    });

    this.currentWorld = built;
    this.scene.add(built.group);

    this.playerPos.set(built.spawn.x, built.spawn.y, built.spawn.z);
    this.playerYaw = built.spawn.yaw;
    this.nainaPos.set(built.spawn.x + 1.05, built.spawn.y, built.spawn.z + 0.15);
    this.nainaYaw = built.spawn.yaw;
    this.camYaw = 0;
    this.camPitch = 0.26;
    this.vy = 0;
    this.grounded = true;
    this.focusPos = null;
    this.focusLook = null;
    this.activeCompanionPose = this.holdingHands ? 'hold-hands' : 'follow';
    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.naina.root.position.copy(this.nainaPos);
    this.naina.root.rotation.y = this.nainaYaw;
    this.companionOrb.group.position.set(built.spawn.x - 1, built.spawn.y + 2.4, built.spawn.z - 1);
  }

  public refreshCurrentWorld(opts: {
    crystalCollected: boolean;
    minigameCompleted: boolean;
    nextWorldUnlocked: boolean;
    discoveredTreasures?: string[];
  }): void {
    this.currentWorld?.refreshState?.(opts);
  }

  public triggerWorldEvent(evt: string): void {
    this.currentWorld?.onWorldEvent?.(evt);
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  public triggerJump(): void {
    if (this.mode !== 'playing') return;
    if (this.grounded || this.coyoteTimer > 0) {
      this.vy = 7.4;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.onJump();
    }
  }

  public triggerInteract(): void {
    if (this.mode !== 'playing' || !this.closestInteractable) return;
    this.invokeInteractable(this.closestInteractable);
  }

  private invokeInteractable(item: Interactable): void {
    if (item.kind === 'memory' && item.cameraTarget && item.cameraLookAt) {
      this.focusCameraOn(item.cameraTarget, item.cameraLookAt);
    }
    item.onInteract();
  }

  private handleResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
  };

  private bindInputs(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      this.keys.add(e.code);
      if (e.code === 'Space' && this.mode === 'playing') {
        e.preventDefault();
        this.triggerJump();
      } else if (e.code === 'KeyE' && this.mode === 'playing') {
        this.triggerInteract();
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));

    this.canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.downPtrX = e.clientX;
      this.downPtrY = e.clientY;
      this.lastPtrX = e.clientX;
      this.lastPtrY = e.clientY;
    });
    window.addEventListener('pointerup', (e) => {
      if (this.dragging && this.mode === 'playing') {
        const moved = Math.hypot(e.clientX - this.downPtrX, e.clientY - this.downPtrY);
        if (moved < 6) this.tryRaycastClick(e.clientX, e.clientY);
      }
      this.dragging = false;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging || this.mode !== 'playing') return;
      const dx = e.clientX - this.lastPtrX;
      const dy = e.clientY - this.lastPtrY;
      this.lastPtrX = e.clientX;
      this.lastPtrY = e.clientY;
      const sens = 0.0052 * this.settings.sensitivity;
      this.camYaw -= dx * sens;
      const ySign = this.settings.invertY ? -1 : 1;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens * ySign, 0.08, 0.85);
    });
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.mode !== 'playing') return;
        this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.004, 4.2, 12.5);
      },
      { passive: true },
    );
  }

  private tryRaycastClick(clientX: number, clientY: number): void {
    if (!this.currentWorld || this.currentWorld.raycastTargets.length === 0) return;
    const rect = this.canvas.getBoundingClientRect();
    this.ptrNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ptrNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ptrNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.currentWorld.raycastTargets, true);
    if (hits.length === 0) return;
    let obj: THREE.Object3D | null = hits[0].object;
    while (obj) {
      const id = obj.userData?.interactId as string | undefined;
      if (id) {
        const item = this.currentWorld.interactables.find((it) => it.id === id && it.active !== false);
        if (item) {
          this.invokeInteractable(item);
          return;
        }
      }
      obj = obj.parent;
    }
  }

  private updateMovement(dt: number): void {
    if (!this.currentWorld) return;

    let forward = 0;
    let right = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;
    right += this.touchMove.x;
    forward -= this.touchMove.y;

    const len = Math.hypot(forward, right);
    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const maxSpeed = this.holdingHands ? 4.4 : sprinting ? 8.2 : 5.6;
    let speed = 0;

    if (len > 0.06) {
      const nf = forward / Math.max(1, len);
      const nr = right / Math.max(1, len);
      const camForwardX = -Math.sin(this.camYaw);
      const camForwardZ = -Math.cos(this.camYaw);
      const camRightX = Math.cos(this.camYaw);
      const camRightZ = -Math.sin(this.camYaw);

      const moveX = camForwardX * nf + camRightX * nr;
      const moveZ = camForwardZ * nf + camRightZ * nr;
      const mLen = Math.hypot(moveX, moveZ) || 1;
      const dx = (moveX / mLen) * maxSpeed * Math.min(len, 1);
      const dz = (moveZ / mLen) * maxSpeed * Math.min(len, 1);

      this.playerPos.x += dx * dt;
      this.playerPos.z += dz * dt;
      speed = Math.hypot(dx, dz);

      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 11);

      if (this.grounded) {
        this.stepTimer -= dt * (sprinting ? 1.45 : 1);
        if (this.stepTimer <= 0) {
          this.stepTimer = 0.38;
          this.onStep();
        }
      }
    }

    const playerR = 0.48;
    for (const c of this.currentWorld.colliders) {
      const dx = this.playerPos.x - c.x;
      const dz = this.playerPos.z - c.z;
      const d = Math.hypot(dx, dz);
      const minD = c.r + playerR;
      if (d < minD && d > 0.0001) {
        const push = minD - d;
        this.playerPos.x += (dx / d) * push;
        this.playerPos.z += (dz / d) * push;
      }
    }

    const distOrigin = Math.hypot(this.playerPos.x, this.playerPos.z);
    if (distOrigin > this.currentWorld.boundsRadius) {
      const s = this.currentWorld.boundsRadius / distOrigin;
      this.playerPos.x *= s;
      this.playerPos.z *= s;
    }

    const groundY = Math.max(-0.18, this.currentWorld.getGroundHeight(this.playerPos.x, this.playerPos.z));
    if (this.grounded) {
      this.coyoteTimer = 0.14;
      this.playerPos.y = THREE.MathUtils.lerp(this.playerPos.y, groundY, Math.min(1, dt * 18));
      this.vy = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      this.vy -= 19.5 * dt;
      this.playerPos.y += this.vy * dt;
      if (this.playerPos.y <= groundY) {
        this.playerPos.y = groundY;
        this.vy = 0;
        this.grounded = true;
      }
    }

    const boyPose: CharacterPose = this.holdingHands ? 'hold-hands-r' : 'none';
    const girlPose: CharacterPose = this.holdingHands ? 'hold-hands-l' : 'none';

    this.player.root.position.copy(this.playerPos);
    this.player.root.rotation.y = this.playerYaw;
    this.player.update(dt, this.time, speed, this.grounded, this.vy, boyPose);

    // Naina walks warmly beside Our Little ODYSSEY!
    const sideOffset = this.holdingHands ? 0.72 : 1.18;
    const backOffset = this.holdingHands ? 0.0 : 0.45;
    const targetNX = this.playerPos.x + Math.cos(this.playerYaw) * sideOffset - Math.sin(this.playerYaw) * backOffset;
    const targetNZ = this.playerPos.z - Math.sin(this.playerYaw) * sideOffset - Math.cos(this.playerYaw) * backOffset;
    const ndx = targetNX - this.nainaPos.x;
    const ndz = targetNZ - this.nainaPos.z;
    const nDist = Math.hypot(ndx, ndz);
    let nSpeed = 0;
    if (nDist > 0.08) {
      const followRate = this.holdingHands ? 10 : 4.2;
      this.nainaPos.x += ndx * Math.min(1, dt * followRate);
      this.nainaPos.z += ndz * Math.min(1, dt * followRate);
      nSpeed = Math.min(5.5, nDist * followRate);
      const nyawTarget = this.holdingHands ? this.playerYaw : Math.atan2(ndx, ndz);
      let nd = nyawTarget - this.nainaYaw;
      while (nd > Math.PI) nd -= Math.PI * 2;
      while (nd < -Math.PI) nd += Math.PI * 2;
      this.nainaYaw += nd * Math.min(1, dt * 8);
    } else {
      let nd = this.playerYaw - this.nainaYaw;
      while (nd > Math.PI) nd -= Math.PI * 2;
      while (nd < -Math.PI) nd += Math.PI * 2;
      this.nainaYaw += nd * Math.min(1, dt * 3);
    }
    const nGroundY = Math.max(-0.18, this.currentWorld.getGroundHeight(this.nainaPos.x, this.nainaPos.z));
    this.nainaPos.y = THREE.MathUtils.lerp(this.nainaPos.y, nGroundY, Math.min(1, dt * 14));
    this.naina.root.position.copy(this.nainaPos);
    this.naina.root.rotation.y = this.nainaYaw;
    this.naina.update(dt, this.time + 0.4, nSpeed, true, 0, girlPose);

    // Closest active interactable
    let best: Interactable | null = null;
    let bestDist = Infinity;
    for (const item of this.currentWorld.interactables) {
      if (item.active === false) continue;
      const d = Math.hypot(this.playerPos.x - item.position.x, this.playerPos.z - item.position.z);
      if (d <= item.radius && d < bestDist) {
        best = item;
        bestDist = d;
      }
    }
    if (best?.id !== this.closestInteractable?.id) {
      this.closestInteractable = best;
      this.onInteractableChange(best);
    }
  }

  private updateCamera(dt: number): void {
    if (this.mode === 'menu') {
      const a = Math.sin(this.time * 0.12) * 0.52;
      this.camera.position.set(Math.sin(a) * 16.5, 5.8 + Math.sin(this.time * 0.25) * 0.5, 13.5 - Math.cos(a) * 3.5);
      this.camera.lookAt(0, 2.2, -12);
      return;
    }

    if (this.mode === 'intro-pan') {
      this.introTimer += dt;
      const t = Math.min(1, this.introTimer / 2.2);
      const ease = 1 - Math.pow(1 - t, 3);
      const startPos = new THREE.Vector3(6.5, 6.2, 22);
      const endPos = new THREE.Vector3(
        this.playerPos.x + Math.sin(this.camYaw) * this.camDist,
        this.playerPos.y + 3.1,
        this.playerPos.z + Math.cos(this.camYaw) * this.camDist,
      );
      this.camera.position.lerpVectors(startPos, endPos, ease);
      this.camera.lookAt(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z);
      if (t >= 1) this.setMode('playing');
      return;
    }

    if (this.mode === 'focus-frame' && this.focusPos && this.focusLook) {
      this.camera.position.lerp(this.focusPos, Math.min(1, dt * 4.5));
      this.camera.lookAt(this.focusLook);
      return;
    }

    if (this.mode === 'companion-moment' && this.momentAnchor) {
      this.momentTimer -= dt;
      const ax = this.momentAnchor.x;
      const ay = this.momentAnchor.y;
      const az = this.momentAnchor.z;
      const p = this.activeCompanionPose;

      if (p === 'sit') {
        this.player.root.position.set(ax - 0.44, ay + 0.14, az);
        this.player.root.rotation.y = this.momentAnchor.yaw;
        this.naina.root.position.set(ax + 0.44, ay + 0.14, az);
        this.naina.root.rotation.y = this.momentAnchor.yaw;
        this.player.update(dt, this.time, 0, true, 0, 'sit');
        this.naina.update(dt, this.time + 0.3, 0, true, 0, 'sit');
      } else if (p === 'hug' || p === 'first-kiss') {
        const sep = p === 'first-kiss' ? 0.24 : 0.28;
        this.player.root.position.set(ax - sep, ay, az);
        this.player.root.rotation.y = Math.PI * 0.5;
        this.naina.root.position.set(ax + sep, ay, az);
        this.naina.root.rotation.y = -Math.PI * 0.5;
        const cPose: CharacterPose = p === 'first-kiss' ? 'kiss' : 'hug';
        this.player.update(dt, this.time, 0, true, 0, cPose);
        this.naina.update(dt, this.time + 0.3, 0, true, 0, cPose);
      }

      const ang = this.time * 0.35;
      this.camera.position.set(ax + Math.sin(ang) * 4.6, ay + 2.25, az + Math.cos(ang) * 4.6);
      this.camera.lookAt(ax, ay + 1.45, az);

      if (this.momentTimer <= 0) {
        this.activeCompanionPose = this.holdingHands ? 'hold-hands' : 'follow';
        this.player.root.position.copy(this.playerPos);
        this.naina.root.position.copy(this.nainaPos);
        this.setMode('playing');
      }
      return;
    }

    if (this.mode === 'finale-walk') {
      this.finaleWalkT = Math.min(1, this.finaleWalkT + dt * 0.13);
      const z = THREE.MathUtils.lerp(12.2, -8.5, this.finaleWalkT);
      const x = THREE.MathUtils.lerp(0, -0.58, Math.max(0, (this.finaleWalkT - 0.7) / 0.3));
      const y = z < -5 ? 0.28 : 0;
      this.playerPos.set(x, y, z);
      this.player.root.position.copy(this.playerPos);
      this.player.root.rotation.y = Math.PI;
      this.player.update(dt, this.time, this.finaleWalkT < 0.99 ? 3.2 : 0, true, 0, 'none');
      this.naina.update(dt, this.time + 0.3, 0, true, 0, 'none');

      const camDesired = new THREE.Vector3(2.8, 2.8 + y, z + 6.2);
      this.camera.position.lerp(camDesired, Math.min(1, dt * 4));
      this.camera.lookAt(0, 2.6, z - 5.0);
      return;
    }

    if (this.mode === 'finale-meet') {
      const a = this.time * 0.34;
      this.camera.position.set(Math.sin(a) * 6.8, 2.8 + Math.sin(this.time * 0.5) * 0.4, -9.1 + Math.cos(a) * 6.8);
      this.camera.lookAt(0, 2.2, -9.5);
      this.player.update(dt, this.time, 0, true, 0, 'hold-hands-r');
      this.naina.update(dt, this.time + 0.3, 0, true, 0, 'hold-hands-l');
      return;
    }

    if (this.mode === 'proposal-cine') {
      this.proposalTimer += dt;
      const t = this.proposalTimer;
      const cz = -9.1;
      const cy = 0.28;

      // Boy moves toward Naina, kneels with glowing ring, Naina reacts joyfully, then warm hug!
      let bX = -0.95;
      let nX = 0.85;
      let bPose: CharacterPose = 'none';
      let nPose: CharacterPose = 'none';
      let bYaw = Math.PI * 0.5;
      let nYaw = -Math.PI * 0.5;

      if (t < 3.6) {
        // Scene 1: Final Arrival — standing close together
        bX = -0.68;
        nX = 0.68;
        bPose = 'hold-hands-r';
        nPose = 'hold-hands-l';
        bYaw = Math.PI;
        nYaw = Math.PI;
      } else if (t < 24.5) {
        // Scene 2: Proposal — kneeling with glowing ring + Naina happy surprise!
        bX = THREE.MathUtils.lerp(-0.68, -0.58, Math.min(1, (t - 3.6) * 0.9));
        nX = 0.62;
        bPose = 'kneel-propose';
        nPose = t > 6.5 ? 'happy-surprise' : 'none';
        bYaw = Math.PI * 0.5;
        nYaw = -Math.PI * 0.5;
      } else {
        // Scene 3: Boy stands up, both move closer into a warm romantic hug!
        const hp = Math.min(1, (t - 24.5) / 1.8);
        bX = THREE.MathUtils.lerp(-0.58, -0.24, hp);
        nX = THREE.MathUtils.lerp(0.62, 0.24, hp);
        bPose = 'hug';
        nPose = 'hug';
        bYaw = Math.PI * 0.5;
        nYaw = -Math.PI * 0.5;
      }

      this.player.root.position.set(bX, cy, cz);
      this.player.root.rotation.y = bYaw;
      this.naina.root.position.set(nX, cy, cz);
      this.naina.root.rotation.y = nYaw;
      this.player.update(dt, this.time, 0, true, 0, bPose);
      this.naina.update(dt, this.time + 0.3, 0, true, 0, nPose);

      // Smooth 6-Angle Romantic Movie Camera Sequence!
      const camPos = new THREE.Vector3();
      const lookAt = new THREE.Vector3(0, cy + 1.45, cz);

      if (t < 7.8) {
        // Angle 1 — Front Cinematic Shot (slow zoom in on complete kneeling proposal)
        const p = t / 7.8;
        camPos.set(0, cy + THREE.MathUtils.lerp(2.7, 2.0, p), cz + THREE.MathUtils.lerp(8.4, 4.9, p));
      } else if (t < 11.8) {
        // Angle 2 — Side Emotional Shot
        const p = (t - 7.8) / 4.0;
        camPos.set(THREE.MathUtils.lerp(0.2, 4.4, p), cy + 1.95, cz + THREE.MathUtils.lerp(4.9, 1.4, p));
      } else if (t < 15.6) {
        // Angle 3 — Close-Up Shot (ring + Naina's happy reaction!)
        const p = (t - 11.8) / 3.8;
        camPos.set(THREE.MathUtils.lerp(4.4, 1.85, p), cy + THREE.MathUtils.lerp(1.95, 1.65, p), cz + THREE.MathUtils.lerp(1.4, 2.35, p));
        lookAt.set(0.15, cy + 1.25, cz);
      } else if (t < 22.8) {
        // Angle 4 — Smooth 360° Circular Orbit keeping couple centered!
        const p = (t - 15.6) / 7.2;
        const ang = Math.PI * 0.22 + p * Math.PI * 2;
        camPos.set(Math.sin(ang) * 5.2, cy + 2.3, cz + Math.cos(ang) * 5.2);
      } else if (t < 26.2) {
        // Angle 5 — Romantic Wide Shot (floating hearts, starry sky, glowing heart!)
        const p = (t - 22.8) / 3.4;
        camPos.set(Math.sin(p * 0.6) * 4.2, cy + THREE.MathUtils.lerp(2.6, 5.4, p), cz + THREE.MathUtils.lerp(5.8, 13.5, p));
        lookAt.set(0, cy + 3.0, cz - 1.5);
      } else {
        // Angle 6 — Final Cinematic Hug (slow pullback into starry sky!)
        const p = Math.min(1, (t - 26.2) / 6.5);
        camPos.set(0, cy + THREE.MathUtils.lerp(2.1, 4.4, p), cz + THREE.MathUtils.lerp(3.8, 11.8, p));
        lookAt.set(0, cy + 1.55, cz);
      }

      this.camera.position.lerp(camPos, Math.min(1, dt * 3.8));
      this.camera.lookAt(lookAt);
      return;
    }

    if (this.mode === 'ending') {
      const a = this.time * 0.22;
      this.camera.position.set(Math.sin(a) * 16.5, 6.0 + Math.sin(this.time * 0.3) * 0.9, -7.8 + Math.cos(a) * 15.2);
      this.camera.lookAt(0, 4.9, -11.5);
      this.player.update(dt, this.time, 0, true, 0, 'hold-hands-r');
      this.naina.update(dt, this.time + 0.3, 0, true, 0, 'hold-hands-l');
      return;
    }

    const distH = Math.cos(this.camPitch) * this.camDist;
    const distV = Math.sin(this.camPitch) * this.camDist;
    const desired = new THREE.Vector3(
      this.playerPos.x + Math.sin(this.camYaw) * distH,
      this.playerPos.y + 1.7 + distV,
      this.playerPos.z + Math.cos(this.camYaw) * distH,
    );
    this.camera.position.lerp(desired, Math.min(1, dt * 10));
    this.camera.lookAt(this.playerPos.x, this.playerPos.y + 1.55, this.playerPos.z);
  }

  private loop = (ts: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    this.time += dt;

    if (this.mode === 'playing') {
      this.updateMovement(dt);
    } else if (this.mode === 'menu' || this.mode === 'intro-pan' || this.mode === 'modal' || this.mode === 'focus-frame') {
      this.player.update(dt, this.time, 0, true, 0, 'none');
      this.naina.update(dt, this.time + 0.4, 0, true, 0, 'none');
    }

    if (this.currentWorld) {
      this.currentWorld.update(dt, this.time, this.playerPos);
      const guide = this.currentWorld.guideTarget?.();
      this.companionOrb.update(dt, this.time, this.playerPos, guide);
    }

    this.bursts.update(dt);
    updateWaterMaterials(this.time);
    this.updateCamera(dt);
    this.composer.render();
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
  }
}
