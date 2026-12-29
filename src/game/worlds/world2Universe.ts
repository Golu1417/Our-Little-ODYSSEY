import * as THREE from 'three';
import {
  createAmbientParticles,
  createBench,
  createBlossomTree,
  createButterflies,
  createCrystalShrine,
  createFairyLightArc,
  createFlowerField,
  createGardenLantern,
  createNoteMarker,
  createPortalGate,
} from '../props';
import {
  createFramedPhotoMesh,
  createGrassTexture,
  createSkyDomeMaterial,
  createWaterPlane,
} from '../textures';
import type { BuiltWorld, WorldBuildContext } from '../worldTypes';
import type { CylinderCollider, Interactable } from '../../types';

export function buildWorld2Universe(ctx: WorldBuildContext): BuiltWorld {
  const group = new THREE.Group();
  const interactables: Interactable[] = [];
  const colliders: CylinderCollider[] = [];

  // Dreamy rose-lavender sunset sky
  const skyMat = createSkyDomeMaterial(
    '#43316b',
    '#b872a8',
    '#ffbfa3',
    new THREE.Vector3(-0.35, 0.22, -1),
    '#ffe0c7',
    0.25,
  );
  group.add(new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), skyMat));
  ctx.scene.fog = new THREE.FogExp2('#c98ea6', 0.012);

  // Soft sunset garden lighting
  group.add(new THREE.HemisphereLight('#ffdff0', '#4f5e48', 1.05));
  const sun = new THREE.DirectionalLight('#ffc9b8', 2.0);
  sun.position.set(-18, 22, -24);
  sun.castShadow = ctx.quality !== 'low';
  sun.shadow.mapSize.set(ctx.quality === 'high' ? 2048 : 1024, ctx.quality === 'high' ? 2048 : 1024);
  const sc = 32;
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  group.add(sun);

  const getGroundHeight = (_x: number, _z: number): number => 0;

  // Lush garden ground
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(36, 48),
    new THREE.MeshStandardMaterial({
      map: createGrassTexture('#446b4c', '#749e6b', 12),
      roughness: 0.92,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Circular rose marble walkways
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#f2e6eb', roughness: 0.45 });
  const ringWalk = new THREE.Mesh(new THREE.RingGeometry(7.2, 10.6, 48), marbleMat);
  ringWalk.rotation.x = -Math.PI / 2;
  ringWalk.position.y = 0.025;
  ringWalk.receiveShadow = true;
  group.add(ringWalk);

  const crossWalk1 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 42), marbleMat);
  crossWalk1.rotation.x = -Math.PI / 2;
  crossWalk1.position.y = 0.02;
  crossWalk1.receiveShadow = true;
  const crossWalk2 = new THREE.Mesh(new THREE.PlaneGeometry(34, 3.0), marbleMat);
  crossWalk2.rotation.x = -Math.PI / 2;
  crossWalk2.position.y = 0.02;
  crossWalk2.receiveShadow = true;
  group.add(crossWalk1, crossWalk2);

  // Central glowing circular fountain & Memory Pairs Altar
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.34, 12, 36), marbleMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.32;
  group.add(rim);
  const fWater = createWaterPlane(6.1, '#79a4d6', 0.85);
  fWater.position.y = 0.36;
  group.add(fWater);
  colliders.push({ x: 0, z: 0, r: 3.3 });

  const tier = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 1.5, 12), marbleMat);
  tier.position.y = 0.9;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.4, 0.38, 16), marbleMat);
  bowl.position.y = 1.65;
  group.add(tier, bowl);

  // White Wrought-Iron Romantic Gazebo on the west wing
  const gazebo = new THREE.Group();
  gazebo.position.set(-14.5, 0, 0);
  const gBase = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.28, 8), marbleMat);
  gBase.position.y = 0.14;
  gazebo.add(gBase);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.4, 8), marbleMat);
    pillar.position.set(Math.cos(a) * 2.8, 1.85, Math.sin(a) * 2.8);
    gazebo.add(pillar);
  }
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(3.75, 1.9, 8),
    new THREE.MeshStandardMaterial({ color: '#e6c5dc', roughness: 0.4 }),
  );
  roof.position.y = 4.45;
  gazebo.add(roof);
  group.add(gazebo);
  group.add(createBench(-14.5, 0.28, 0, Math.PI * 0.5));

  // Decorative hedges encircling the garden
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#396142', roughness: 0.88 });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) > 0.88 && Math.abs(Math.cos(a)) < 0.32) continue; // leave north/south entrances
    const bush = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.5, 1.3), hedgeMat);
    bush.position.set(Math.cos(a) * 24, 0.75, Math.sin(a) * 24);
    bush.rotation.y = -a + Math.PI / 2;
    bush.castShadow = true;
    group.add(bush);
  }

  // Blossom trees & fairy-light canopy arcs overhead!
  const treeSpots: [number, number, number, string][] = [
    [-12, 12, 1.18, '#ffb8d2'],
    [12, 12, 1.22, '#f0bdff'],
    [-12, -12, 1.24, '#ffd0e0'],
    [12, -12, 1.2, '#e2b8ff'],
    [16, 0, 1.3, '#ffb3cb'],
    [-19, 8, 1.15, '#ffd4e6'],
    [19, -8, 1.15, '#ffc8dc'],
  ];
  treeSpots.forEach(([tx, tz, s, c]) => {
    group.add(createBlossomTree(tx, 0, tz, s, c));
    colliders.push({ x: tx, z: tz, r: 0.6 });
  });

  // Fairy lights crisscrossing between glowing garden poles
  const poleAngles = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i / 8) * Math.PI * 2);
  const poleTops: THREE.Vector3[] = [];
  poleAngles.forEach((a) => {
    const px = Math.cos(a) * 11.4;
    const pz = Math.sin(a) * 11.4;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 4.2, 8),
      new THREE.MeshStandardMaterial({ color: '#3b2e45', metalness: 0.6 }),
    );
    pole.position.set(px, 2.1, pz);
    group.add(pole);
    poleTops.push(new THREE.Vector3(px, 4.1, pz));
    const lan = createGardenLantern(Math.cos(a) * 10.1, 0, Math.sin(a) * 10.1, '#ffd0b0', true);
    group.add(lan.group);
  });
  for (let i = 0; i < poleTops.length; i++) {
    group.add(createFairyLightArc(poleTops[i], poleTops[(i + 1) % poleTops.length], 9, 0.65, '#ffe1b5'));
    if (i < 4) {
      group.add(createFairyLightArc(poleTops[i], poleTops[i + 4], 12, 0.9, '#ffd6e6'));
    }
  }

  // Abundant glowing roses & tulips
  group.add(
    createFlowerField(
      ctx.quality === 'high' ? 380 : 180,
      3.8,
      22,
      ['#ff9eb8', '#ffd4e6', '#d8b4ff', '#ffe6b5', '#ff7ea5'],
      () => 0,
    ),
  );

  // 5 Real Photographs in floating Polaroid-style frames around the rose garden ring!
  const frameItems: { mesh: THREE.Group; baseY: number; phase: number; ring: THREE.Mesh }[] = [];
  ctx.memories.forEach((mem, i) => {
    const a = -Math.PI * 0.8 + (i / Math.max(1, ctx.memories.length - 1)) * Math.PI * 1.6;
    const r = 8.9;
    const fx = Math.cos(a) * r;
    const fz = Math.sin(a) * r;
    const built = createFramedPhotoMesh(mem.photoUrl, mem.aspect, { style: 'polaroid', maxH: 2.35 });
    built.group.position.set(fx, 2.05, fz);
    built.group.lookAt(0, 2.05, 0);
    group.add(built.group);
    frameItems.push({ mesh: built.group, baseY: 2.05, phase: i * 1.1, ring: built.glowRing });
    interactables.push({
      id: mem.id,
      kind: 'memory',
      label: `View "${mem.title}"`,
      position: { x: fx, y: 1.8, z: fz },
      radius: 3.0,
      onInteract: () => ctx.callbacks.openMemory(mem),
    });
  });

  // Inside Joke & Secret Ribbon Notes
  const noteUpdaters: ((t: number) => void)[] = [];
  const jokeNote = ctx.notes.find((n) => n.id === 'joke-universe-1');
  if (jokeNote) {
    const nm = createNoteMarker(12.2, 1.35, 3.2, 'joke');
    group.add(nm.group);
    noteUpdaters.push(nm.update);
    interactables.push({
      id: jokeNote.id,
      kind: 'note',
      label: 'Read Inside Joke',
      position: { x: 12.2, y: 1.35, z: 3.2 },
      radius: 2.9,
      onInteract: () => ctx.callbacks.openNote(jokeNote),
    });
  }
  const secretNote = ctx.notes.find((n) => n.id === 'secret-universe');
  if (secretNote) {
    const nm = createNoteMarker(-14.5, 1.6, 0, 'secret');
    group.add(nm.group);
    noteUpdaters.push(nm.update);
    interactables.push({
      id: secretNote.id,
      kind: 'note',
      label: 'Discover Gazebo Secret',
      position: { x: -14.5, y: 1.5, z: 0 },
      radius: 3.2,
      onInteract: () => ctx.callbacks.openNote(secretNote),
    });
  }

  // Mini-game Trigger right beside the central fountain!
  let mgDone = ctx.minigameCompleted;
  let crystalDone = ctx.crystalCollected;
  let portalOpen = ctx.nextWorldUnlocked;

  const mgMarker = createNoteMarker(0, 1.45, 4.2, 'letter');
  mgMarker.group.visible = !mgDone;
  group.add(mgMarker.group);

  const mgInter: Interactable = {
    id: 'minigame-universe',
    kind: 'minigame',
    label: 'Play Memory Echo Pairs',
    position: { x: 0, y: 1.3, z: 4.2 },
    radius: 3.4,
    active: !mgDone,
    onInteract: () => ctx.callbacks.startMinigame('universe'),
  };
  interactables.push(mgInter);

  // Universe Crystal Shrine on the north lawn
  const shrine = createCrystalShrine(0, 0, -14.5, '#d8b4ff');
  shrine.setState(mgDone, crystalDone);
  group.add(shrine.group);
  colliders.push({ x: 0, z: -14.5, r: 1.0 });

  const crystalInter: Interactable = {
    id: 'crystal-universe',
    kind: 'crystal',
    label: 'Claim Universe Crystal',
    position: { x: 0, y: 1.8, z: -14.5 },
    radius: 3.5,
    active: mgDone && !crystalDone,
    onInteract: () => {
      if (crystalDone || !mgDone) return;
      crystalDone = true;
      portalOpen = true;
      crystalInter.active = false;
      shrine.setState(false, true);
      portal.setUnlocked(true);
      portalInter.active = true;
      ctx.callbacks.collectCrystal('universe');
    },
  };
  interactables.push(crystalInter);

  // Portal Gate to Chapter 3 — 14 July — Sunset Love Point!
  const portal = createPortalGate(0, 0, -21.5, 0, '#f4a46a');
  portal.setUnlocked(portalOpen);
  group.add(portal.group);
  const portalInter: Interactable = {
    id: 'portal-to-sunset',
    kind: 'portal',
    label: 'Enter Chapter 3 — 14 July (Sunset Love Point)',
    position: { x: 0, y: 1.8, z: -20.8 },
    radius: 3.4,
    active: portalOpen,
    onInteract: () => ctx.callbacks.goToWorld('sunset_point'),
  };
  interactables.push(portalInter);

  // Romantic life: fireflies, cherry petals, floating hearts, butterflies
  const fireflies = createAmbientParticles(ctx.quality === 'low' ? 60 : 140, 38, 6.5, 'firefly', '#ffe9a8');
  const petals = createAmbientParticles(ctx.quality === 'low' ? 50 : 100, 36, 10, 'petal', '#ffc4dc');
  const hearts = createAmbientParticles(ctx.quality === 'low' ? 16 : 30, 26, 7, 'heart', '#ff9ec4');
  const butterflies = createButterflies(ctx.quality === 'low' ? 8 : 14, 13);
  group.add(fireflies.points, petals.points, hearts.points, butterflies.group);

  return {
    id: 'universe',
    group,
    spawn: { x: 0, y: 0, z: 16.5, yaw: Math.PI },
    boundsRadius: 23,
    interactables,
    colliders,
    raycastTargets: [],
    getGroundHeight,
    guideTarget: () => {
      if (!mgDone) return new THREE.Vector3(0, 1.5, 4.2);
      if (!crystalDone) return new THREE.Vector3(0, 2.0, -14.5);
      return new THREE.Vector3(0, 2.0, -21.5);
    },
    refreshState: (opts) => {
      mgDone = opts.minigameCompleted;
      crystalDone = opts.crystalCollected;
      portalOpen = opts.nextWorldUnlocked;
      mgMarker.group.visible = !mgDone;
      mgInter.active = !mgDone;
      shrine.setState(mgDone, crystalDone);
      crystalInter.active = mgDone && !crystalDone;
      portal.setUnlocked(portalOpen);
      portalInter.active = portalOpen;
    },
    update: (dt, time) => {
      skyMat.uniforms.uTime.value = time;
      frameItems.forEach((f) => {
        f.mesh.position.y = f.baseY + Math.sin(time * 1.5 + f.phase) * 0.14;
      });
      mgMarker.update(time);
      noteUpdaters.forEach((fn) => fn(time));
      shrine.update(time);
      portal.update(time);
      fireflies.update(dt, time);
      petals.update(dt, time);
      hearts.update(dt, time);
      butterflies.update(time);
    },
  };
}
