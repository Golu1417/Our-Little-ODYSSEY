import * as THREE from 'three';
import {
  createAmbientParticles,
  createBench,
  createCrystalShrine,
  createGardenLantern,
  createNoteMarker,
  createPortalGate,
  createRainSystem,
} from '../props';
import {
  createFramedPhotoMesh,
  createSkyDomeMaterial,
  createWaterPlane,
  createWoodTexture,
} from '../textures';
import type { BuiltWorld, WorldBuildContext } from '../worldTypes';
import type { CylinderCollider, Interactable } from '../../types';

export function buildWorld4Through(ctx: WorldBuildContext): BuiltWorld {
  const group = new THREE.Group();
  const interactables: Interactable[] = [];
  const colliders: CylinderCollider[] = [];

  // Peaceful poetic rainy indigo-silver sky
  const skyMat = createSkyDomeMaterial(
    '#141a33',
    '#28385c',
    '#5e7396',
    new THREE.Vector3(0, 0.32, -1),
    '#a8c6f0',
    0.18,
  );
  group.add(new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), skyMat));
  ctx.scene.fog = new THREE.FogExp2('#2e3e5e', 0.016);

  const hemi = new THREE.HemisphereLight('#a4beeb', '#1d2436', 0.95);
  group.add(hemi);
  const moon = new THREE.DirectionalLight('#b8d4ff', 1.25);
  moon.position.set(-14, 24, -22);
  group.add(moon);

  const getGroundHeight = (_x: number, _z: number): number => 0;

  // Vast serene dark mirror water
  const lake = createWaterPlane(130, '#22334d', 0.92);
  lake.position.y = -0.18;
  group.add(lake);

  // Subtle distant silhouette islands & glowing lighthouse beacon
  const islandMat = new THREE.MeshStandardMaterial({ color: '#1b2436', roughness: 1 });
  [-28, 30, -14].forEach((ix, idx) => {
    const mound = new THREE.Mesh(new THREE.ConeGeometry(12 + idx * 3, 7 + idx * 2, 7), islandMat);
    mound.position.set(ix, 2.2, -32 - idx * 4);
    group.add(mound);
  });

  // Warm wooden boardwalk sanctuary over the rain-kissed water
  const deckMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#4c3d3c', 5),
    roughness: 0.32,
    metalness: 0.25,
  });
  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.32, 42), deckMat);
  mainDeck.position.set(0, -0.16, -2);
  mainDeck.receiveShadow = true;
  group.add(mainDeck);

  const sideWingL = new THREE.Mesh(new THREE.BoxGeometry(11, 0.32, 6.2), deckMat);
  sideWingL.position.set(-8.2, -0.16, -2.5);
  const sideWingR = new THREE.Mesh(new THREE.BoxGeometry(11, 0.32, 6.2), deckMat);
  sideWingR.position.set(8.2, -0.16, -2.5);
  group.add(sideWingL, sideWingR);

  // Cozy central Glass Conservatory / Shelter Pavilion glowing warmly inside!
  const pavMat = new THREE.MeshStandardMaterial({ color: '#2b2838', metalness: 0.65, roughness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#dce8ff',
    transparent: true,
    opacity: 0.22,
    roughness: 0.12,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const pavFloor = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.0, 0.36, 8), deckMat);
  pavFloor.position.set(0, -0.15, -2.5);
  group.add(pavFloor);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * 5.2;
    const pz = -2.5 + Math.sin(a) * 5.2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.8, 8), pavMat);
    col.position.set(px, 2.4, pz);
    group.add(col);
    colliders.push({ x: px, z: pz, r: 0.28 });
  }
  const pavDome = new THREE.Mesh(new THREE.SphereGeometry(5.4, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), glassMat);
  pavDome.position.set(0, 4.5, -2.5);
  const pavWarm = new THREE.PointLight('#ffc88f', 3.4, 16, 1.4);
  pavWarm.position.set(0, 3.8, -2.5);
  const chandelier = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 1),
    new THREE.MeshBasicMaterial({ color: '#ffe3b5' }),
  );
  chandelier.position.set(0, 3.9, -2.5);
  group.add(pavDome, pavWarm, chandelier);

  // Cozy bench inside the shelter
  group.add(createBench(-2.6, 0, -2.5, Math.PI * 0.5));

  // Subtle clearing rainbow arch high in the misty sky (fades in as lanterns light up!)
  const rainbowGroup = new THREE.Group();
  rainbowGroup.position.set(0, -2, -38);
  const rbColors = ['#ff9ec4', '#ffd0a3', '#fff0a8', '#a8e6cf', '#a8c8ff', '#d0b4ff'];
  const rbMats: THREE.MeshBasicMaterial[] = [];
  rbColors.forEach((c, i) => {
    const m = new THREE.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(24 - i * 0.65, 0.35, 8, 48, Math.PI), m);
    rainbowGroup.add(arc);
    rbMats.push(m);
  });
  group.add(rainbowGroup);

  // 3 Real Photographs sheltered inside the warm pavilion & alcoves
  const memSpots: [number, number, number][] = [
    [-3.1, 1.1, 0.6],
    [3.1, 1.1, -0.6],
    [0, -6.2, 0],
  ];
  ctx.memories.forEach((mem, i) => {
    const [fx, fz, ry] = memSpots[i % memSpots.length];
    const built = createFramedPhotoMesh(mem.photoUrl, mem.aspect, { style: 'floating', frameColor: '#ffd4a8', maxH: 2.15 });
    built.group.position.set(fx, 1.9, fz);
    built.group.rotation.y = ry;
    group.add(built.group);
    interactables.push({
      id: mem.id,
      kind: 'memory',
      label: `Open "${mem.title}"`,
      position: { x: fx, y: 1.8, z: fz },
      radius: 3.0,
      onInteract: () => ctx.callbacks.openMemory(mem),
    });
  });

  // Promise letter & hidden secret lantern
  const noteUpdaters: ((t: number) => void)[] = [];
  const promiseNote = ctx.notes.find((n) => n.id === 'letter-through-1');
  if (promiseNote) {
    const nm = createNoteMarker(-2.2, 1.35, -2.5, 'letter');
    group.add(nm.group);
    noteUpdaters.push(nm.update);
    interactables.push({
      id: promiseNote.id,
      kind: 'note',
      label: 'Read Promise Letter',
      position: { x: -2.2, y: 1.35, z: -2.5 },
      radius: 2.9,
      onInteract: () => ctx.callbacks.openNote(promiseNote),
    });
  }
  const secretNote = ctx.notes.find((n) => n.id === 'secret-through');
  if (secretNote) {
    const nm = createNoteMarker(12.2, 1.25, -2.5, 'secret');
    group.add(nm.group);
    noteUpdaters.push(nm.update);
    interactables.push({
      id: secretNote.id,
      kind: 'note',
      label: 'Discover Water Lantern Secret',
      position: { x: 12.2, y: 1.25, z: -2.5 },
      radius: 3.0,
      onInteract: () => ctx.callbacks.openNote(secretNote),
    });
  }

  // Glowing Lotus Flowers drifting on the water (brighten as lanterns are lit!)
  const lotusGroup = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const rad = 8.5 + (i % 3) * 4.2;
    const lotus = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.22, 6),
      new THREE.MeshStandardMaterial({
        color: '#ffd0e0',
        emissive: '#ff9ec4',
        emissiveIntensity: 0.75,
      }),
    );
    lotus.rotation.x = Math.PI;
    lotus.position.set(Math.cos(ang) * rad, -0.08, -2.5 + Math.sin(ang) * rad);
    lotusGroup.add(lotus);
  }
  group.add(lotusGroup);

  // Mini-game: Light 4 Storm Lanterns to soften the rain & reveal the silver sky!
  const lanternCoords: [number, number][] = [
    [-11.8, -2.5],
    [9.4, -2.5],
    [-2.4, 8.2],
    [2.4, -10.8],
  ];
  let litCount = ctx.minigameCompleted ? lanternCoords.length : 0;
  const rain = createRainSystem(ctx.quality === 'low' ? 450 : ctx.quality === 'medium' ? 850 : 1200);
  rain.setIntensity(ctx.minigameCompleted ? 0.22 : 1.0);
  group.add(rain.rainLines, rain.ripples);

  const lanternRefs: { lit: boolean; pos: THREE.Vector3; api: ReturnType<typeof createGardenLantern> }[] = [];
  const applyMood = () => {
    const p = litCount / lanternCoords.length;
    rain.setIntensity(1 - p * 0.78);
    ctx.callbacks.setRainLevel(0.14 * (1 - p * 0.75));
    rbMats.forEach((m) => (m.opacity = p * 0.22));
    hemi.intensity = 0.95 + p * 0.45;
  };
  applyMood();

  lanternCoords.forEach(([lx, lz], i) => {
    const api = createGardenLantern(lx, 0, lz, '#ffca88', ctx.minigameCompleted);
    group.add(api.group);
    colliders.push({ x: lx, z: lz, r: 0.42 });
    const entry = { lit: ctx.minigameCompleted, pos: new THREE.Vector3(lx, 1.3, lz), api };
    lanternRefs.push(entry);

    interactables.push({
      id: `storm-lantern-${i}`,
      kind: 'lantern',
      label: 'Light Storm Lantern',
      position: { x: lx, y: 1.3, z: lz },
      radius: 3.2,
      active: !ctx.minigameCompleted,
      onInteract: () => {
        if (entry.lit) return;
        entry.lit = true;
        entry.api.setLit(true);
        const inter = interactables.find((it) => it.id === `storm-lantern-${i}`);
        if (inter) inter.active = false;
        litCount++;
        applyMood();
        ctx.callbacks.playChime(440 + litCount * 95);
        ctx.callbacks.onStormLanternLit(litCount, lanternCoords.length);
        if (litCount >= lanternCoords.length) {
          shrine.setState(true, crystalDone);
          crystalInter.active = !crystalDone;
        }
      },
    });
  });

  // Resilience Crystal Shrine
  let crystalDone = ctx.crystalCollected;
  let portalOpen = ctx.nextWorldUnlocked;
  const shrine = createCrystalShrine(0, 0, -14.8, '#9ec8ff');
  shrine.setState(ctx.minigameCompleted, crystalDone);
  group.add(shrine.group);
  colliders.push({ x: 0, z: -14.8, r: 1.0 });

  const crystalInter: Interactable = {
    id: 'crystal-through',
    kind: 'crystal',
    label: 'Claim Resilience Crystal',
    position: { x: 0, y: 1.8, z: -14.8 },
    radius: 3.5,
    active: ctx.minigameCompleted && !crystalDone,
    onInteract: () => {
      if (crystalDone || litCount < lanternCoords.length) return;
      crystalDone = true;
      portalOpen = true;
      crystalInter.active = false;
      shrine.setState(false, true);
      portal.setUnlocked(true);
      portalInter.active = true;
      ctx.callbacks.collectCrystal('through');
    },
  };
  interactables.push(crystalInter);

  // Always-unlocked Return Portal back to Chapter IV — Four Gates of Forever!
  const portal = createPortalGate(0, 0, -21.2, 0, '#9fc4f2');
  portal.setUnlocked(true);
  group.add(portal.group);
  const portalInter: Interactable = {
    id: 'return-to-chapter-4',
    kind: 'portal',
    label: 'Return to Chapter IV — Four Gates of Forever',
    position: { x: 0, y: 1.8, z: -20.5 },
    radius: 3.6,
    active: true,
    onInteract: () => ctx.callbacks.goToWorld('lavasa'),
  };
  interactables.push(portalInter);

  // Soft misty silver-blue floating motes
  const mistMotes = createAmbientParticles(ctx.quality === 'low' ? 40 : 90, 36, 7, 'firefly', '#d0e2ff');
  group.add(mistMotes.points);

  return {
    id: 'through',
    group,
    spawn: { x: 0, y: 0, z: 16.5, yaw: Math.PI },
    boundsRadius: 23,
    interactables,
    colliders,
    raycastTargets: [],
    getGroundHeight,
    guideTarget: () => {
      const next = lanternRefs.find((l) => !l.lit);
      if (next) return next.pos;
      if (!crystalDone) return new THREE.Vector3(0, 2, -14.8);
      return new THREE.Vector3(0, 2, -21.2);
    },
    refreshState: (opts) => {
      crystalDone = opts.crystalCollected;
      portalOpen = opts.nextWorldUnlocked;
      shrine.setState(opts.minigameCompleted || litCount >= lanternCoords.length, crystalDone);
      crystalInter.active = (opts.minigameCompleted || litCount >= lanternCoords.length) && !crystalDone;
      portal.setUnlocked(portalOpen);
      portalInter.active = portalOpen;
    },
    update: (dt, time) => {
      skyMat.uniforms.uTime.value = time;
      rain.update(dt, time);
      lotusGroup.children.forEach((l, i) => {
        l.position.y = -0.08 + Math.sin(time * 1.4 + i) * 0.03;
      });
      noteUpdaters.forEach((fn) => fn(time));
      shrine.update(time);
      portal.update(time);
      mistMotes.update(dt, time);
    },
  };
}
