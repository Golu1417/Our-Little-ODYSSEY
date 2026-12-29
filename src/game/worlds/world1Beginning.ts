import * as THREE from 'three';
import {
  createAmbientParticles,
  createBench,
  createBlossomTree,
  createButterflies,
  createCrystalShrine,
  createFlowerField,
  createLampPost,
  createNoteMarker,
  createPortalGate,
} from '../props';
import {
  createFramedPhotoMesh,
  createGlowSpriteTexture,
  createGrassTexture,
  createSkyDomeMaterial,
  createWaterPlane,
  createWoodTexture,
} from '../textures';
import type { BuiltWorld, WorldBuildContext } from '../worldTypes';
import type { CylinderCollider, Interactable } from '../../types';

export function buildWorld1Beginning(ctx: WorldBuildContext): BuiltWorld {
  const group = new THREE.Group();
  const interactables: Interactable[] = [];
  const colliders: CylinderCollider[] = [];

  // Dreamy peach-rose sunrise sky & atmosphere
  const skyMat = createSkyDomeMaterial(
    '#5e649c',
    '#d98b9d',
    '#ffd3a8',
    new THREE.Vector3(0, 0.24, -1),
    '#fff0cc',
    0.05,
  );
  const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), skyMat);
  group.add(sky);

  ctx.scene.fog = new THREE.FogExp2('#f4bea7', 0.011);

  // Sunrise lighting
  const hemi = new THREE.HemisphereLight('#ffe9dc', '#5f7356', 1.15);
  group.add(hemi);
  const sun = new THREE.DirectionalLight('#ffd7a8', 2.4);
  sun.position.set(16, 20, -34);
  sun.castShadow = ctx.quality !== 'low';
  sun.shadow.mapSize.set(ctx.quality === 'high' ? 2048 : 1024, ctx.quality === 'high' ? 2048 : 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 95;
  const sc = 36;
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  sun.shadow.bias = -0.0005;
  group.add(sun);

  // Terrain height function (gentle sunlit meadow hills with flowing sunrise river valley around z = -6)
  const getGroundHeight = (x: number, z: number): number => {
    const onBridge = Math.abs(x) < 2.25 && z > -10.6 && z < -1.4;
    if (onBridge) {
      const t = (z + 6) / 4.6;
      return Math.max(0, Math.cos(t * Math.PI * 0.5) * 1.18);
    }
    if (Math.hypot(x - 3.1, z + 5.8) < 1.35 || Math.hypot(x - 5.0, z + 5.8) < 1.25 || Math.hypot(x - 6.6, z + 5.8) < 1.7) {
      return 0.02;
    }
    const pathFlat = Math.exp(-(x * x) / 30);
    // Flowing river channel running east-west right underneath the arched wooden bridge!
    const riverDist = Math.abs(z + 6 + Math.sin(x * 0.08) * 0.9);
    const riverDip = Math.max(0, 1 - riverDist / 4.6) * -1.15;
    const pondDist = Math.hypot(x * 0.72, z + 6);
    const pondDip = Math.max(0, 1 - pondDist / 10.5) * -0.95;
    const hill = Math.max(0, (Math.hypot(x, z) - 18) * 0.085) * (1 - pathFlat * 0.6);
    const gentle = Math.sin(x * 0.14) * Math.cos(z * 0.12) * 0.25 * (1 - pathFlat);
    return Math.max(-1.05, Math.min(riverDip, pondDip) + hill + gentle);
  };

  // Grass terrain mesh
  const geo = new THREE.PlaneGeometry(110, 110, 72, 72);
  geo.rotateX(-Math.PI / 2);
  const posAttr = geo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const riverDist = Math.abs(vz + 6 + Math.sin(vx * 0.08) * 0.9);
    const riverDip = Math.max(0, 1 - riverDist / 4.6) * -1.15;
    const pondDist = Math.hypot(vx * 0.72, vz + 6);
    const pondDip = Math.max(0, 1 - pondDist / 10.5) * -0.95;
    const pathFlat = Math.exp(-(vx * vx) / 30);
    const hill = Math.max(0, (Math.hypot(vx, vz) - 18) * 0.085) * (1 - pathFlat * 0.6);
    const gentle = Math.sin(vx * 0.14) * Math.cos(vz * 0.12) * 0.25 * (1 - pathFlat);
    posAttr.setY(i, Math.max(-1.08, Math.min(riverDip, pondDip) + hill + gentle));
  }
  geo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      map: createGrassTexture('#5c8252', '#97b875', 14),
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  terrain.receiveShadow = true;
  group.add(terrain);

  // Flowing animated sunrise river & reflection pool clearly visible beneath the wooden bridge!
  const river = createWaterPlane(86, '#c48f96', 0.82, {
    width: 90,
    depth: 17,
    flowX: 1.0,
    flowZ: 0.06,
    speed: 1.15,
    deepColor: '#4e5d75',
    highlightColor: '#ffdfc0',
  });
  river.position.set(0, -0.18, -6);
  group.add(river);

  // Distant soft rolling sunrise hills silhouette
  const mtnMat = new THREE.MeshStandardMaterial({ color: '#9c788a', roughness: 1, emissive: '#4d3247', emissiveIntensity: 0.18 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = 60 + (i % 3) * 10;
    const h = 11 + (i % 4) * 3.5;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(18 + (i % 3) * 5, 16, 12), mtnMat);
    hill.scale.set(1.4, h / 18, 1.0);
    hill.position.set(Math.cos(a) * r, -1.5, Math.sin(a) * r);
    hill.rotation.y = a;
    group.add(hill);
  }

  // Luminous golden stepping stones pathway from spawn (0, 14) -> shrine (0, -18) -> portal (0, -25)
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#f2dfd0',
    emissive: '#d6976c',
    emissiveIntensity: 0.16,
    roughness: 0.55,
  });
  for (let z = 14; z >= -24; z -= 1.85) {
    if (z < -1.5 && z > -10.5) continue;
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(1.15 + Math.sin(z) * 0.14, 1.25, 0.14, 14), stoneMat);
    stone.position.set(Math.sin(z * 0.18) * 0.35, getGroundHeight(0, z) + 0.04, z);
    stone.receiveShadow = true;
    group.add(stone);
  }

  // Arched romantic wooden footbridge over the sunrise pond
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture('#8a5e44', 3), roughness: 0.72 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#f2e0d4', roughness: 0.5 });
  const bridgeLen = 9.2;
  const planks = 18;
  for (let i = 0; i < planks; i++) {
    const t = i / (planks - 1);
    const z = -1.4 - t * bridgeLen;
    const y = getGroundHeight(0, z);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.48), woodMat);
    plank.position.set(0, y - 0.04, z);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
    if (i % 3 === 0) {
      [-1.95, 1.95].forEach((rx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.1, 8), railMat);
        post.position.set(rx, y + 0.52, z);
        post.castShadow = true;
        group.add(post);
      });
    }
  }
  // Curved bridge handrails
  [-1.95, 1.95].forEach((rx) => {
    const rPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const z = -1.4 - (i / 16) * bridgeLen;
      rPts.push(new THREE.Vector3(rx, getGroundHeight(0, z) + 1.05, z));
    }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rPts), 20, 0.06, 8, false), railMat);
    group.add(tube);
  });

  // Sunlit start pergola archway
  const pergMat = new THREE.MeshStandardMaterial({ color: '#f8ece4', roughness: 0.5 });
  [-2.6, 2.6].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.1, 10), pergMat);
    col.position.set(px, 2.0, 12.2);
    col.castShadow = true;
    group.add(col);
    colliders.push({ x: px, z: 12.2, r: 0.35 });
  });
  for (let i = 0; i < 6; i++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 0.22), pergMat);
    beam.position.set(0, 4.12, 11.4 + i * 0.35);
    group.add(beam);
  }

  // Cherry blossom & golden willow trees framing the sunrise valley
  const treeCoords: [number, number, number, string][] = [
    [-7.5, 10, 1.15, '#ffc4d6'],
    [7.2, 9.2, 1.05, '#ffd4b8'],
    [-11.5, 2.5, 1.3, '#ffb8cf'],
    [10.8, 3.0, 1.2, '#ffe0a8'],
    [-13.5, -9, 1.25, '#ffc7d8'],
    [13.0, -10, 1.18, '#ffd2b2'],
    [-8.8, -16.5, 1.1, '#ffb8cf'],
    [9.2, -16.2, 1.12, '#ffe2b8'],
    [-17, -2, 1.35, '#a8c686'],
    [16.5, -3, 1.3, '#97ba7e'],
    [-5.5, -24, 1.2, '#ffc2d6'],
    [5.8, -24, 1.22, '#ffd8b8'],
  ];
  treeCoords.forEach(([tx, tz, scVal, col]) => {
    group.add(createBlossomTree(tx, getGroundHeight(tx, tz) - 0.1, tz, scVal, col));
    colliders.push({ x: tx, z: tz, r: 0.58 * scVal });
  });

  // Glowing path lamps
  [
    [-3.6, 9.8],
    [3.6, 9.8],
    [-3.4, 0.8],
    [3.4, 0.8],
    [-3.6, -12.2],
    [3.6, -12.2],
    [-3.8, -18.4],
    [3.8, -18.4],
  ].forEach(([lx, lz]) => {
    const lamp = createLampPost(lx, getGroundHeight(lx, lz), lz, '#ffcf96', ctx.quality !== 'low', 3.4);
    group.add(lamp.group);
    colliders.push({ x: lx, z: lz, r: 0.28 });
  });

  // Pastel meadow wildflowers
  group.add(
    createFlowerField(
      ctx.quality === 'high' ? 320 : 160,
      4.2,
      26,
      ['#ffd0dc', '#fff1b8', '#e2c7ff', '#ffc4a3', '#ffffff'],
      (x, z) => {
        if (Math.hypot(x * 0.72, z + 6) < 9.5) return -10;
        return getGroundHeight(x, z);
      },
    ),
  );

  // Secret hidden bench overlooking the pond
  const secretBenchPos = { x: -9.8, z: -4.8 };
  const benchY = getGroundHeight(secretBenchPos.x, secretBenchPos.z);
  group.add(createBench(secretBenchPos.x, benchY, secretBenchPos.z, Math.PI * 0.42));

  // Hidden Secret Note at the pond bench
  const secretNote = ctx.notes.find((n) => n.id === 'secret-beginning');
  const noteUpdaters: ((t: number) => void)[] = [];
  if (secretNote) {
    const nm = createNoteMarker(secretBenchPos.x + 0.85, benchY + 1.15, secretBenchPos.z + 0.3, 'secret');
    group.add(nm.group);
    noteUpdaters.push(nm.update);
    interactables.push({
      id: secretNote.id,
      kind: 'note',
      label: 'Read Hidden Note',
      position: { x: secretBenchPos.x + 0.85, y: benchY + 1.1, z: secretBenchPos.z + 0.3 },
      radius: 2.8,
      onInteract: () => ctx.callbacks.openNote(secretNote),
    });
  }

  // 4 Real Photograph Floating Memory Frames along the sunrise path (clear of lamp posts!)
  const memPlacements: [number, number, number][] = [
    [-5.3, 6.2, 0.42],
    [5.3, 4.4, -0.46],
    [-5.1, -13.6, 0.42],
    [5.2, -14.8, -0.46],
  ];
  const frameItems: { mesh: THREE.Group; baseY: number; phase: number; ring: THREE.Mesh }[] = [];
  ctx.memories.forEach((mem, idx) => {
    const p = memPlacements[idx % memPlacements.length];
    const gy = getGroundHeight(p[0], p[1]);
    const built = createFramedPhotoMesh(mem.photoUrl, mem.aspect, { style: 'floating', frameColor: '#f5cf9a', maxH: 2.35 });
    built.group.position.set(p[0], gy + 1.85, p[1]);
    built.group.rotation.y = p[2];
    group.add(built.group);
    frameItems.push({ mesh: built.group, baseY: gy + 1.85, phase: idx * 1.3, ring: built.glowRing });
    interactables.push({
      id: mem.id,
      kind: 'memory',
      label: `Open "${mem.title}"`,
      position: { x: p[0], y: gy + 1.6, z: p[1] },
      radius: 3.1,
      onInteract: () => ctx.callbacks.openMemory(mem),
    });
  });

  // Mini-game: 3 Glowing Dawn Orbs to awaken the Dawn Crystal!
  const orbPositions: [number, number][] = [
    [0, 5.2],
    [6.6, -5.8],
    [-5.8, -11.4],
  ];
  // Glowing floating lotus dock under Orb #2 over the sunrise reflection pond
  const dockMat = new THREE.MeshStandardMaterial({
    color: '#ffe8d8',
    emissive: '#f5b38a',
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  [
    [3.1, -5.8, 1.3],
    [5.0, -5.8, 1.2],
    [6.6, -5.8, 1.65],
  ].forEach(([dx, dz, dr]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(dr, dr * 1.08, 0.22, 16), dockMat);
    pad.position.set(dx, -0.1, dz);
    pad.receiveShadow = true;
    group.add(pad);
  });
  let orbsCollected = ctx.minigameCompleted ? 3 : 0;
  const orbMeshes: { mesh: THREE.Group; collected: boolean; basePos: THREE.Vector3 }[] = [];
  orbPositions.forEach(([ox, oz], idx) => {
    const oy = getGroundHeight(ox, oz) + 1.55;
    const og = new THREE.Group();
    og.position.set(ox, oy, oz);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#fff6d6' }),
    );
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowSpriteTexture('#fff4cf', 'rgba(255,180,120,0)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.scale.set(1.5, 1.5, 1);
    og.add(core, halo);
    og.visible = !ctx.minigameCompleted;
    group.add(og);
    const entry = { mesh: og, collected: ctx.minigameCompleted, basePos: new THREE.Vector3(ox, oy, oz) };
    orbMeshes.push(entry);

    interactables.push({
      id: `dawn-orb-${idx}`,
      kind: 'orb',
      label: 'Awaken Dawn Orb',
      position: { x: ox, y: oy, z: oz },
      radius: 2.9,
      active: !ctx.minigameCompleted,
      onInteract: () => {
        if (entry.collected) return;
        entry.collected = true;
        entry.mesh.visible = false;
        const inter = interactables.find((i) => i.id === `dawn-orb-${idx}`);
        if (inter) inter.active = false;
        orbsCollected++;
        ctx.callbacks.playChime(523.25 + orbsCollected * 110);
        ctx.callbacks.onDawnOrbCollected(orbsCollected, orbPositions.length);
        if (orbsCollected >= orbPositions.length) {
          shrine.setState(true, crystalDone);
          crystalInter.active = !crystalDone;
        }
      },
    });
  });

  // Dawn Memory Crystal Shrine
  let crystalDone = ctx.crystalCollected;
  let portalOpen = ctx.nextWorldUnlocked;
  const shrineY = getGroundHeight(0, -18.2);
  const shrine = createCrystalShrine(0, shrineY, -18.2, '#ffb5c8');
  shrine.setState(ctx.minigameCompleted, crystalDone);
  group.add(shrine.group);
  colliders.push({ x: 0, z: -18.2, r: 1.0 });

  const crystalInter: Interactable = {
    id: 'crystal-beginning',
    kind: 'crystal',
    label: 'Claim Dawn Crystal',
    position: { x: 0, y: shrineY + 1.8, z: -18.2 },
    radius: 3.4,
    active: ctx.minigameCompleted && !crystalDone,
    onInteract: () => {
      if (crystalDone || orbsCollected < orbPositions.length) return;
      crystalDone = true;
      portalOpen = true;
      crystalInter.active = false;
      shrine.setState(false, true);
      portal.setUnlocked(true);
      portalInter.active = true;
      ctx.callbacks.collectCrystal('beginning');
    },
  };
  interactables.push(crystalInter);

  // Portal Gate to World 2
  const portalY = getGroundHeight(0, -25.2);
  const portal = createPortalGate(0, portalY, -25.2, 0, '#ffbfbe');
  portal.setUnlocked(portalOpen);
  group.add(portal.group);

  const portalInter: Interactable = {
    id: 'portal-to-universe',
    kind: 'portal',
    label: 'Enter World II — Our Little Universe',
    position: { x: 0, y: portalY + 1.8, z: -24.4 },
    radius: 3.4,
    active: portalOpen,
    onInteract: () => ctx.callbacks.goToWorld('universe'),
  };
  interactables.push(portalInter);

  // Particles & Life
  const petals = createAmbientParticles(ctx.quality === 'low' ? 60 : 120, 46, 11, 'petal', '#ffc8da');
  const motes = createAmbientParticles(ctx.quality === 'low' ? 50 : 110, 42, 8, 'mote', '#ffe8be');
  const butterflies = createButterflies(ctx.quality === 'low' ? 6 : 12, 14);
  group.add(petals.points, motes.points, butterflies.group);

  return {
    id: 'beginning',
    group,
    spawn: { x: 0, y: getGroundHeight(0, 14), z: 14, yaw: Math.PI },
    boundsRadius: 29,
    interactables,
    colliders,
    raycastTargets: [],
    getGroundHeight,
    guideTarget: () => {
      const nextOrb = orbMeshes.find((o) => !o.collected);
      if (nextOrb) return nextOrb.basePos;
      if (!crystalDone) return new THREE.Vector3(0, shrineY + 2, -18.2);
      return new THREE.Vector3(0, portalY + 2, -25.2);
    },
    refreshState: (opts) => {
      crystalDone = opts.crystalCollected;
      portalOpen = opts.nextWorldUnlocked;
      shrine.setState(opts.minigameCompleted || orbsCollected >= 3, crystalDone);
      crystalInter.active = (opts.minigameCompleted || orbsCollected >= 3) && !crystalDone;
      portal.setUnlocked(portalOpen);
      portalInter.active = portalOpen;
    },
    update: (dt, time) => {
      skyMat.uniforms.uTime.value = time;
      frameItems.forEach((f) => {
        f.mesh.position.y = f.baseY + Math.sin(time * 1.45 + f.phase) * 0.14;
        (f.ring.material as THREE.MeshBasicMaterial).opacity = 0.09 + Math.sin(time * 2.2 + f.phase) * 0.04;
      });
      orbMeshes.forEach((o, i) => {
        if (!o.collected) {
          o.mesh.position.y = o.basePos.y + Math.sin(time * 2.4 + i) * 0.24;
        }
      });
      noteUpdaters.forEach((fn) => fn(time));
      shrine.update(time);
      portal.update(time);
      petals.update(dt, time);
      motes.update(dt, time);
      butterflies.update(time);
    },
  };
}
