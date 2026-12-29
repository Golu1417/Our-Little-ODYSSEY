import * as THREE from 'three';
import {
  createAmbientParticles,
  createButterflies,
  createCrystalShrine,
  createFairyLightArc,
  createFlowerField,
  createGardenLantern,
  createNoteMarker,
  createSkyHeartConstellation,
  FireworksSystem,
} from '../props';
import {
  createFramedPhotoMesh,
  createGrassTexture,
  createHeartGeometry,
  createSkyDomeMaterial,
} from '../textures';
import type { BuiltWorld, WorldBuildContext } from '../worldTypes';
import type { CylinderCollider, Interactable } from '../../types';

export function buildWorld5Forever(ctx: WorldBuildContext): BuiltWorld {
  const group = new THREE.Group();
  const interactables: Interactable[] = [];
  const colliders: CylinderCollider[] = [];

  // Deep velvet-indigo starfield with aurora & giant crescent moon!
  const skyMat = createSkyDomeMaterial(
    '#0b0820',
    '#231747',
    '#5e3b7a',
    new THREE.Vector3(-0.35, 0.42, -1),
    '#f8e6ff',
    1.2,
  );
  group.add(new THREE.Mesh(new THREE.SphereGeometry(165, 32, 20), skyMat));
  ctx.scene.fog = new THREE.FogExp2('#1f153b', 0.0085);

  group.add(new THREE.HemisphereLight('#d8beff', '#2c1f40', 1.0));
  const moonLight = new THREE.DirectionalLight('#f2dcff', 1.5);
  moonLight.position.set(-18, 28, -28);
  moonLight.castShadow = ctx.quality !== 'low';
  group.add(moonLight);

  const getGroundHeight = (_x: number, _z: number): number => 0;

  // Floating Sky Island Base (lush glowing meadow crown + tapering crystal rock underside!)
  const islandTop = new THREE.Mesh(
    new THREE.CylinderGeometry(23.5, 22.8, 1.4, 36),
    new THREE.MeshStandardMaterial({
      map: createGrassTexture('#354b58', '#6870a6', 10),
      roughness: 0.85,
      emissive: '#22153d',
      emissiveIntensity: 0.25,
    }),
  );
  islandTop.position.y = -0.7;
  islandTop.receiveShadow = true;
  group.add(islandTop);

  const underRock = new THREE.Mesh(
    new THREE.ConeGeometry(22.5, 19, 18),
    new THREE.MeshStandardMaterial({
      color: '#2c2240',
      emissive: '#1e1036',
      emissiveIntensity: 0.3,
      roughness: 0.9,
    }),
  );
  underRock.rotation.x = Math.PI;
  underRock.position.y = -10.8;
  group.add(underRock);

  // Orbiting mini floating sky islets with glowing crystals!
  const islets: { mesh: THREE.Group; baseY: number; phase: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const rad = 30 + (i % 2) * 5;
    const ig = new THREE.Group();
    const rock = new THREE.Mesh(
      new THREE.ConeGeometry(2.4 + (i % 2), 4.2, 7),
      new THREE.MeshStandardMaterial({ color: '#392c54', roughness: 0.85 }),
    );
    rock.rotation.x = Math.PI;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5 + (i % 2), 2.3 + (i % 2), 0.5, 8),
      new THREE.MeshStandardMaterial({ color: '#58699c', emissive: '#382c68', emissiveIntensity: 0.25 }),
    );
    cap.position.y = 2.1;
    const cGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: '#ffd4e6', emissive: '#ff9ec8', emissiveIntensity: 1.8 }),
    );
    cGem.position.y = 3.2;
    ig.add(rock, cap, cGem);
    const by = -1.5 + (i % 3) * 3.2;
    ig.position.set(Math.cos(a) * rad, by, Math.sin(a) * rad);
    group.add(ig);
    islets.push({ mesh: ig, baseY: by, phase: i * 1.1 });
  }

  // Luminous Crystal Waterfall cascading off the east cliff into the starry clouds!
  const waterfall = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 22, 0.45),
    new THREE.MeshStandardMaterial({
      color: '#bfe8ff',
      emissive: '#7ac6ff',
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.72,
    }),
  );
  waterfall.position.set(22.2, -10.8, -2);
  waterfall.rotation.y = Math.PI / 2;
  group.add(waterfall);

  // Luminous marble walkway & semicircular colonnade around the GIANT HEART
  const marbleMat = new THREE.MeshStandardMaterial({
    color: '#f2e8f7',
    emissive: '#4d3266',
    emissiveIntensity: 0.16,
    roughness: 0.35,
  });
  const walk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 24), marbleMat);
  walk.position.set(0, 0.06, 4.2);
  walk.receiveShadow = true;
  group.add(walk);

  const altarFloor = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.8, 0.28, 32), marbleMat);
  altarFloor.position.set(0, 0.14, -7.2);
  altarFloor.receiveShadow = true;
  group.add(altarFloor);

  // White Marble Columns + glowing fairy lights arcing around the heart sanctuary
  const colTops: THREE.Vector3[] = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * 0.1 + (i / 5) * Math.PI * 0.8;
    const cx = Math.cos(a) * 10.6;
    const cz = -7.2 - Math.sin(a) * 10.6;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 5.2, 12), marbleMat);
    col.position.set(cx, 2.6, cz);
    col.castShadow = true;
    group.add(col);
    colTops.push(new THREE.Vector3(cx, 5.1, cz));
    colliders.push({ x: cx, z: cz, r: 0.5 });
  }
  for (let i = 0; i < colTops.length - 1; i++) {
    group.add(createFairyLightArc(colTops[i], colTops[i + 1], 8, 0.65, '#ffe1f0'));
  }

  // GIANT SCULPTED 3D GLOWING HEART ARCHITECTURE!
  const giantHeartMat = new THREE.MeshStandardMaterial({
    color: '#ffcce0',
    emissive: '#ff70a6',
    emissiveIntensity: 1.45,
    roughness: 0.18,
    metalness: 0.25,
    transparent: true,
    opacity: 0.92,
  });
  const giantHeart = new THREE.Mesh(createHeartGeometry(3.8, 0.72), giantHeartMat);
  giantHeart.position.set(0, 6.2, -13.2);
  group.add(giantHeart);

  // Glowing golden halo ring framing the giant heart
  const heartHalo = new THREE.Mesh(
    new THREE.TorusGeometry(6.8, 0.11, 12, 64),
    new THREE.MeshBasicMaterial({ color: '#ffd8a8', transparent: true, opacity: 0.7 }),
  );
  heartHalo.position.set(0, 6.2, -13.6);
  group.add(heartHalo);

  const heartLight = new THREE.PointLight('#ff9ec8', 4.6, 28, 1.3);
  heartLight.position.set(0, 6.2, -10.5);
  group.add(heartLight);

  // Giant Heart Star Constellation gleaming in the Velvet Night Sky!
  const skyHeart = createSkyHeartConstellation(new THREE.Vector3(0, 26, -54), 13.5);
  group.add(skyHeart);

  // Glowing moon crescent sphere
  const moonSphere = new THREE.Mesh(
    new THREE.SphereGeometry(5.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: '#fff3f8' }),
  );
  moonSphere.position.set(-28, 36, -68);
  group.add(moonSphere);

  // Luminous pastel starlight flowers blanketing the island (kept clear of marble walkway & altar!)
  group.add(
    createFlowerField(
      ctx.quality === 'high' ? 380 : 180,
      5.2,
      21.5,
      ['#ffb8d4', '#dcc2ff', '#a8e4ff', '#ffe8b8', '#ffffff'],
      (x, z) => {
        if (Math.abs(x) < 2.9 && z > -2) return -20;
        if (Math.hypot(x, z + 7.2) < 9.2) return -20;
        return 0;
      },
    ),
  );

  // Warm lanterns flanking the approach
  [
    [-3.1, 12.2],
    [3.1, 12.2],
    [-3.1, 4.2],
    [3.1, 4.2],
  ].forEach(([lx, lz]) => {
    group.add(createGardenLantern(lx, 0, lz, '#ffd4e6', true).group);
  });

  // 3 Final Real Photographs arranged in a radiant semicircle around the Heart Altar!
  const memSpots: [number, number, number][] = [
    [-6.6, -2.6, 0.55],
    [6.6, -2.6, -0.55],
    [0, 1.6, 0],
  ];
  const frameItems: { mesh: THREE.Group; baseY: number; phase: number }[] = [];
  ctx.memories.forEach((mem, i) => {
    const [fx, fz, ry] = memSpots[i % memSpots.length];
    const built = createFramedPhotoMesh(mem.photoUrl, mem.aspect, { style: 'floating', frameColor: '#ffe0f0', maxH: 2.35 });
    built.group.position.set(fx, 2.05, fz);
    built.group.rotation.y = ry;
    group.add(built.group);
    frameItems.push({ mesh: built.group, baseY: 2.05, phase: i * 1.4 });
    interactables.push({
      id: mem.id,
      kind: 'memory',
      label: `Open "${mem.title}"`,
      position: { x: fx, y: 1.8, z: fz },
      radius: 3.1,
      onInteract: () => ctx.callbacks.openMemory(mem),
    });
  });

  // Secret Wishing Star Note beside the Crystal Waterfall
  const noteUpdaters: ((t: number) => void)[] = [];
  const secretNote = ctx.notes.find((n) => n.id === 'secret-forever');
  if (secretNote) {
    const nm = createNoteMarker(17.8, 1.45, -2, 'secret');
    group.add(nm.group);
    noteUpdaters.push(nm.update);
    interactables.push({
      id: secretNote.id,
      kind: 'note',
      label: 'Read Wishing Star Note',
      position: { x: 17.8, y: 1.45, z: -2 },
      radius: 3.2,
      onInteract: () => ctx.callbacks.openNote(secretNote),
    });
  }

  // Mini-game Trigger: Star Heart Constellation Pedestal!
  let mgDone = ctx.minigameCompleted;
  let crystalDone = ctx.crystalCollected;

  const mgMarker = createNoteMarker(0, 1.55, -2.2, 'letter');
  mgMarker.group.visible = !mgDone;
  group.add(mgMarker.group);

  const mgInter: Interactable = {
    id: 'minigame-forever',
    kind: 'minigame',
    label: 'Trace the Star Heart Constellation',
    position: { x: 0, y: 1.4, z: -2.2 },
    radius: 3.5,
    active: !mgDone,
    onInteract: () => ctx.callbacks.startMinigame('forever'),
  };
  interactables.push(mgInter);

  // Forever Memory Crystal Shrine directly beneath the Giant Heart!
  const shrine = createCrystalShrine(0, 0.28, -7.2, '#ffb8df');
  shrine.setState(mgDone, crystalDone);
  group.add(shrine.group);
  colliders.push({ x: 0, z: -7.2, r: 1.0 });

  const crystalInter: Interactable = {
    id: 'crystal-forever',
    kind: 'crystal',
    label: 'Claim the Forever Crystal',
    position: { x: 0, y: 2.0, z: -7.2 },
    radius: 3.8,
    active: mgDone && !crystalDone,
    onInteract: () => {
      if (crystalDone || !mgDone) return;
      crystalDone = true;
      crystalInter.active = false;
      shrine.setState(false, true);
      fireworksActive = true;
      ctx.callbacks.collectCrystal('forever');
    },
  };
  interactables.push(crystalInter);

  // Romantic life: floating hearts, shimmering fireflies, butterflies, fireworks!
  const hearts = createAmbientParticles(ctx.quality === 'low' ? 24 : 56, 36, 12, 'heart', '#ffaacb');
  const fireflies = createAmbientParticles(ctx.quality === 'low' ? 60 : 140, 42, 10, 'firefly', '#ffe9ff');
  const butterflies = createButterflies(ctx.quality === 'low' ? 8 : 14, 15);
  const fireworks = new FireworksSystem();
  group.add(hearts.points, fireflies.points, butterflies.group, fireworks.group);

  let fireworksActive = crystalDone;
  let fwTimer = 0;

  return {
    id: 'forever',
    group,
    spawn: { x: 0, y: 0, z: 14.5, yaw: Math.PI },
    boundsRadius: 21.2,
    interactables,
    colliders,
    raycastTargets: [],
    getGroundHeight,
    guideTarget: () => {
      if (!mgDone) return new THREE.Vector3(0, 1.5, -2.2);
      if (!crystalDone) return new THREE.Vector3(0, 2.0, -7.2);
      return new THREE.Vector3(0, 5.8, -13.2);
    },
    onWorldEvent: (evt) => {
      if (evt === 'fireworks') {
        fireworksActive = true;
        fwTimer = 0;
      }
    },
    refreshState: (opts) => {
      mgDone = opts.minigameCompleted;
      crystalDone = opts.crystalCollected;
      mgMarker.group.visible = !mgDone;
      mgInter.active = !mgDone;
      shrine.setState(mgDone, crystalDone);
      crystalInter.active = mgDone && !crystalDone;
      if (crystalDone) fireworksActive = true;
    },
    update: (dt, time) => {
      skyMat.uniforms.uTime.value = time;
      giantHeart.scale.setScalar(1 + Math.sin(time * 1.9) * 0.045);
      giantHeart.rotation.y = Math.sin(time * 0.45) * 0.14;
      heartHalo.rotation.z = time * 0.15;
      skyHeart.scale.setScalar(1 + Math.sin(time * 1.4) * 0.03);

      islets.forEach((is) => {
        is.mesh.position.y = is.baseY + Math.sin(time * 0.8 + is.phase) * 0.65;
      });
      frameItems.forEach((f) => {
        f.mesh.position.y = f.baseY + Math.sin(time * 1.4 + f.phase) * 0.15;
      });
      mgMarker.update(time);
      noteUpdaters.forEach((fn) => fn(time));
      shrine.update(time);
      hearts.update(dt, time);
      fireflies.update(dt, time);
      butterflies.update(time);

      if (fireworksActive) {
        fwTimer -= dt;
        if (fwTimer <= 0) {
          fwTimer = 0.85 + Math.random() * 0.9;
          const colors = ['#ffb3d1', '#ffd6a5', '#c8b6ff', '#a0f0ff', '#fff0a8'];
          fireworks.launch(
            new THREE.Vector3((Math.random() - 0.5) * 26, 13 + Math.random() * 10, -14 - Math.random() * 18),
            colors[Math.floor(Math.random() * colors.length)],
          );
        }
      }
      fireworks.update(dt);
    },
  };
}
