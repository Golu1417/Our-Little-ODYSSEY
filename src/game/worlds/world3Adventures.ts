import * as THREE from 'three';
import {
  createAmbientParticles,
  createBench,
  createCrystalShrine,
  createFairyLightArc,
  createLampPost,
  createLushTree,
  createNoteMarker,
  createPortalGate,
} from '../props';
import {
  createCobbleTexture,
  createFramedPhotoMesh,
  createGlowSpriteTexture,
  createGrassTexture,
  createSkyDomeMaterial,
  createWaterPlane,
  createWoodTexture,
} from '../textures';
import type { BuiltWorld, WorldBuildContext } from '../worldTypes';
import type { CylinderCollider, Interactable } from '../../types';

export function buildWorld3Adventures(ctx: WorldBuildContext): BuiltWorld {
  const group = new THREE.Group();
  const interactables: Interactable[] = [];
  const colliders: CylinderCollider[] = [];

  // Warm romantic twilight sky
  const skyMat = createSkyDomeMaterial(
    '#201f44',
    '#7a4d78',
    '#f2a67a',
    new THREE.Vector3(0.45, 0.14, -1),
    '#ffd4a3',
    0.55,
  );
  group.add(new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), skyMat));
  ctx.scene.fog = new THREE.FogExp2('#4b395c', 0.011);

  group.add(new THREE.HemisphereLight('#ffd8be', '#2f293e', 0.92));
  const sun = new THREE.DirectionalLight('#ffbe8f', 1.65);
  sun.position.set(22, 16, -32);
  sun.castShadow = ctx.quality !== 'low';
  sun.shadow.mapSize.set(ctx.quality === 'high' ? 2048 : 1024, ctx.quality === 'high' ? 2048 : 1024);
  const sc = 36;
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  group.add(sun);

  // Height function (flat cobblestone plaza + raised arched canal bridge centered at z = -4)
  const getGroundHeight = (x: number, z: number): number => {
    const onBridge = Math.abs(x) < 2.6 && z > -8.2 && z < 0.2;
    if (onBridge) {
      const t = (z + 4) / 4.2;
      return Math.max(0, Math.cos(t * Math.PI * 0.5) * 1.12);
    }
    return 0;
  };

  // South Plaza & North Park ground split by shimmering romantic canal (z = -7.5 to -0.5)
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: createCobbleTexture(true, 10),
    roughness: 0.42,
    metalness: 0.22,
  });
  const southPlaza = new THREE.Mesh(new THREE.BoxGeometry(58, 0.4, 24), cobbleMat);
  southPlaza.position.set(0, -0.2, 11.5);
  southPlaza.receiveShadow = true;
  group.add(southPlaza);

  const northPlaza = new THREE.Mesh(new THREE.BoxGeometry(58, 0.4, 22), cobbleMat);
  northPlaza.position.set(0, -0.2, -18.5);
  northPlaza.receiveShadow = true;
  group.add(northPlaza);

  // Park lawn patch on the northeast side
  const parkLawn = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.08, 12),
    new THREE.MeshStandardMaterial({ map: createGrassTexture('#3c6648', '#5e8f61', 5), roughness: 0.92 }),
  );
  parkLawn.position.set(11.5, 0.04, -15.5);
  parkLawn.receiveShadow = true;
  group.add(parkLawn);

  // Flowing canal river running west-to-east visibly beneath the arched bridge!
  const canal = createWaterPlane(92, '#345a80', 0.88, {
    width: 96,
    depth: 10.5,
    flowX: 1.0,
    flowZ: 0.0,
    speed: 1.4,
    deepColor: '#1a2c48',
    highlightColor: '#ffdaab',
  });
  canal.position.set(0, -0.45, -4);
  group.add(canal);

  // Stone canal railings along plaza edge (with gap for the bridge!)
  const curbMat = new THREE.MeshStandardMaterial({ color: '#8f848f', roughness: 0.72 });
  [-1, 1].forEach((side) => {
    const zEdge = side > 0 ? -0.4 : -7.6;
    [-15, 15].forEach((xCenter) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(24, 0.95, 0.42), curbMat);
      wall.position.set(xCenter, 0.48, zEdge);
      wall.castShadow = true;
      group.add(wall);
    });
    for (let cx = -24; cx <= 24; cx += 1.6) {
      if (Math.abs(cx) < 2.9) continue;
      colliders.push({ x: cx, z: zEdge, r: 0.55 });
    }
  });

  // Arched Canal Bridge
  const bridgeMat = new THREE.MeshStandardMaterial({ map: createWoodTexture('#7c5642', 3), roughness: 0.68 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#2b2433', metalness: 0.6, roughness: 0.4 });
  for (let i = 0; i < 16; i++) {
    const z = 0.2 - (i / 15) * 8.4;
    const y = getGroundHeight(0, z);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.16, 0.52), bridgeMat);
    plank.position.set(0, y - 0.04, z);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  }
  [-2.35, 2.35].forEach((rx) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const z = 0.2 - (i / 14) * 8.4;
      pts.push(new THREE.Vector3(rx, getGroundHeight(0, z) + 1.0, z));
    }
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.065, 8, false), railMat));
  });

  // Glowing paper boats gently drifting on the canal!
  const boats: { mesh: THREE.Group; baseX: number; speed: number; z: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const bg = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.72, 4),
      new THREE.MeshStandardMaterial({ color: '#fff3e6', emissive: '#ffcf99', emissiveIntensity: 0.45 }),
    );
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(0.8, 1.3, 0.5);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#ffe5a8' }),
    );
    glow.position.y = 0.18;
    bg.add(hull, glow);
    const bx = -18 + i * 7;
    const bz = -2.3 - (i % 2) * 3.4;
    bg.position.set(bx, -0.32, bz);
    group.add(bg);
    boats.push({ mesh: bg, baseX: bx, speed: 0.4 + (i % 3) * 0.18, z: bz });
  }

  // Helper to build charming European-style glowing city buildings
  const addBuilding = (x: number, z: number, w: number, h: number, d: number, wallCol: string, awningCol?: string) => {
    const b = new THREE.Group();
    b.position.set(x, 0, z);
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: wallCol, roughness: 0.8 }),
    );
    wall.position.y = h / 2;
    wall.castShadow = true;
    wall.receiveShadow = true;
    b.add(wall);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.5, 0.5, d + 0.5),
      new THREE.MeshStandardMaterial({ color: '#3b2d3b', roughness: 0.75 }),
    );
    roof.position.y = h + 0.25;
    b.add(roof);

    // Warm lit windows on front face
    const winMat = new THREE.MeshStandardMaterial({
      color: '#fff1d0',
      emissive: '#ffbe73',
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const cols = Math.max(2, Math.floor(w / 2.6));
    const rows = Math.max(1, Math.floor((h - 2) / 3.0));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.45), winMat);
        win.position.set(-w / 2 + (c + 0.5) * (w / cols), 2.4 + r * 2.9, d / 2 + 0.03);
        b.add(win);
      }
    }
    if (awningCol) {
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.6, 0.16, 2.2),
        new THREE.MeshStandardMaterial({ color: awningCol, roughness: 0.7 }),
      );
      awning.position.set(0, 3.1, d / 2 + 0.9);
      awning.rotation.x = 0.26;
      b.add(awning);
    }
    group.add(b);
    colliders.push({ x, z, r: Math.max(w, d) * 0.48 });
  };

  // Cozy Corner Café (West South Plaza)
  addBuilding(-12.5, 10.5, 9, 9.5, 7, '#d9b8a8', '#b85068');
  const cafeLight = new THREE.PointLight('#ffcc88', 2.8, 16, 1.5);
  cafeLight.position.set(-9.5, 3.8, 15.2);
  group.add(cafeLight);

  // Outdoor Café bistro tables with tiny candle lights
  [
    [-7.2, 8.2],
    [-7.2, 12.2],
    [-5.0, 10.4],
  ].forEach(([tx, tz]) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 16), new THREE.MeshStandardMaterial({ color: '#f5eae2' }));
    top.position.y = 0.85;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.85, 8), railMat);
    ped.position.y = 0.42;
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), new THREE.MeshBasicMaterial({ color: '#ffe5a3' }));
    candle.position.y = 0.95;
    tGroup.add(top, ped, candle);
    group.add(tGroup);
    colliders.push({ x: tx, z: tz, r: 0.72 });
  });

  // Charming Bookshop & Flower Stall (East South Plaza)
  addBuilding(13.0, 10.5, 8.5, 10.2, 6.8, '#b5a8c9', '#5a788c');
  // Distant twilight skyline buildings + romantic Ferris wheel silhouette!
  addBuilding(-18, -22, 7.5, 14, 6, '#574a6b');
  addBuilding(-10.5, -24.5, 6.2, 11.5, 5.5, '#6a5275');
  addBuilding(18.5, -23.5, 7, 13, 6, '#584b6e');

  // Distant Glowing Ferris Wheel on the horizon
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(22, 13, -38);
  const wheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(9.5, 0.25, 10, 40),
    new THREE.MeshBasicMaterial({ color: '#ffd0e0' }),
  );
  wheelGroup.add(wheelRim);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 9.5, 6),
      new THREE.MeshBasicMaterial({ color: '#e6b8d8' }),
    );
    spoke.position.set(Math.cos(a) * 4.75, Math.sin(a) * 4.75, 0);
    spoke.rotation.z = a + Math.PI / 2;
    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.85, 0.85),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ffe1a8' : '#ffb8d4' }),
    );
    cab.position.set(Math.cos(a) * 9.5, Math.sin(a) * 9.5, 0);
    wheelGroup.add(spoke, cab);
  }
  group.add(wheelGroup);

  // Warm streetlamps & fairy-light garlands over the plaza
  const lampPositions: [number, number][] = [
    [-5.2, 3.2],
    [5.2, 3.2],
    [-11.5, 3.2],
    [11.5, 3.2],
    [-5.5, -10.5],
    [5.5, -10.5],
    [15.2, -11.5],
    [15.2, -18.5],
  ];
  const lampTops: THREE.Vector3[] = [];
  lampPositions.forEach(([lx, lz]) => {
    const l = createLampPost(lx, 0, lz, '#ffd194', ctx.quality !== 'low', 4.3);
    group.add(l.group);
    lampTops.push(new THREE.Vector3(lx, 4.4, lz));
    colliders.push({ x: lx, z: lz, r: 0.28 });
  });
  group.add(createFairyLightArc(lampTops[0], lampTops[1], 10, 0.75, '#ffe1b5'));
  group.add(createFairyLightArc(lampTops[4], lampTops[5], 10, 0.75, '#ffd8c4'));
  group.add(createFairyLightArc(new THREE.Vector3(-8, 4.2, 10), new THREE.Vector3(8.5, 4.2, 10), 12, 1.1, '#ffd9a8'));

  // City Park Trees & Benches
  const parkTrees: [number, number, number, string][] = [
    [8.2, -13.2, 1.05, '#59805b'],
    [16.2, -14.2, 1.15, '#4b7350'],
    [12.0, -19.2, 1.2, '#e6b8c4'],
    [-13.2, -14.0, 1.12, '#628761'],
  ];
  parkTrees.forEach(([tx, tz, s, c]) => {
    group.add(createLushTree(tx, 0, tz, s, c));
    colliders.push({ x: tx, z: tz, r: 0.55 });
  });
  group.add(createBench(11.5, 0.08, -14.5, Math.PI));
  group.add(createBench(-10.2, 0, 2.2, 0));

  // 5 Real Photographs displayed on Café Gallery Easels & Park Stands!
  const memSpots: [number, number, number][] = [
    [-7.6, 5.2, 0.65],
    [7.8, 6.2, -0.55],
    [8.2, 13.8, -0.8],
    [-8.8, -12.6, 0.45],
    [9.8, -12.0, -0.45],
  ];
  const frameItems: { mesh: THREE.Group; baseY: number; phase: number }[] = [];
  ctx.memories.forEach((mem, i) => {
    const [fx, fz, ry] = memSpots[i % memSpots.length];
    const built = createFramedPhotoMesh(mem.photoUrl, mem.aspect, { style: 'easel', frameColor: '#e8c499', maxH: 2.1 });
    built.group.position.set(fx, 1.65, fz);
    built.group.rotation.y = ry;
    group.add(built.group);
    frameItems.push({ mesh: built.group, baseY: 1.65, phase: i * 1.1 });
    interactables.push({
      id: mem.id,
      kind: 'memory',
      label: `Open "${mem.title}"`,
      position: { x: fx, y: 1.6, z: fz },
      radius: 3.0,
      onInteract: () => ctx.callbacks.openMemory(mem),
    });
  });

  // Date Wishlist Note & Secret Bridge Note
  const noteUpdaters: ((t: number) => void)[] = [];
  const wishNote = ctx.notes.find((n) => n.id === 'letter-adventures-1');
  if (wishNote) {
    const nm = createNoteMarker(11.5, 1.25, -15.4, 'letter');
    group.add(nm.group);
    noteUpdaters.push(nm.update);
    interactables.push({
      id: wishNote.id,
      kind: 'note',
      label: 'Read Date Wishlist',
      position: { x: 11.5, y: 1.25, z: -15.4 },
      radius: 2.9,
      onInteract: () => ctx.callbacks.openNote(wishNote),
    });
  }
  const secretNote = ctx.notes.find((n) => n.id === 'secret-adventures');
  if (secretNote) {
    const nm = createNoteMarker(-14.2, 1.25, -1.6, 'secret');
    group.add(nm.group);
    noteUpdaters.push(nm.update);
    interactables.push({
      id: secretNote.id,
      kind: 'note',
      label: 'Read Secret Canal Note',
      position: { x: -14.2, y: 1.25, z: -1.6 },
      radius: 2.9,
      onInteract: () => ctx.callbacks.openNote(secretNote),
    });
  }

  // Mini-game: Gather 5 drifting Adventure Sparks across café, bookshop, bridge & park!
  const sparkCoords: [number, number][] = [
    [-6.2, 9.8],
    [6.5, 9.6],
    [0, -4.0],
    [-9.5, -11.5],
    [13.4, -15.0],
  ];
  let sparksCaught = ctx.minigameCompleted ? sparkCoords.length : 0;
  const sparks: { mesh: THREE.Group; caught: boolean; basePos: THREE.Vector3 }[] = [];
  sparkCoords.forEach(([sx, sz], i) => {
    const sy = getGroundHeight(sx, sz) + 1.5;
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color: '#ffeaad' }),
    );
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowSpriteTexture('#fff4cf', 'rgba(255,155,180,0)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.scale.set(2.0, 2.0, 1);
    sg.add(core, sprite);
    sg.visible = !ctx.minigameCompleted;
    group.add(sg);
    const entry = { mesh: sg, caught: ctx.minigameCompleted, basePos: new THREE.Vector3(sx, sy, sz) };
    sparks.push(entry);

    interactables.push({
      id: `adv-spark-${i}`,
      kind: 'spark',
      label: 'Catch Adventure Spark',
      position: { x: sx, y: sy, z: sz },
      radius: 2.9,
      active: !ctx.minigameCompleted,
      onInteract: () => {
        if (entry.caught) return;
        entry.caught = true;
        entry.mesh.visible = false;
        const inter = interactables.find((it) => it.id === `adv-spark-${i}`);
        if (inter) inter.active = false;
        sparksCaught++;
        ctx.callbacks.playChime(493.88 + sparksCaught * 90);
        ctx.callbacks.onAdventureSparkCollected(sparksCaught, sparkCoords.length);
        if (sparksCaught >= sparkCoords.length) {
          shrine.setState(true, crystalDone);
          crystalInter.active = !crystalDone;
        }
      },
    });
  });

  // Adventure Crystal Shrine
  let crystalDone = ctx.crystalCollected;
  let portalOpen = ctx.nextWorldUnlocked;
  const shrine = createCrystalShrine(0, 0, -16.5, '#ffca88');
  shrine.setState(ctx.minigameCompleted, crystalDone);
  group.add(shrine.group);
  colliders.push({ x: 0, z: -16.5, r: 1.0 });

  const crystalInter: Interactable = {
    id: 'crystal-adventures',
    kind: 'crystal',
    label: 'Claim Adventure Crystal',
    position: { x: 0, y: 1.8, z: -16.5 },
    radius: 3.5,
    active: ctx.minigameCompleted && !crystalDone,
    onInteract: () => {
      if (crystalDone || sparksCaught < sparkCoords.length) return;
      crystalDone = true;
      portalOpen = true;
      crystalInter.active = false;
      shrine.setState(false, true);
      portal.setUnlocked(true);
      portalInter.active = true;
      ctx.callbacks.collectCrystal('adventures');
    },
  };
  interactables.push(crystalInter);

  // Always-unlocked Return Portal back to Chapter IV — Four Gates of Forever!
  const portal = createPortalGate(0, 0, -23.5, 0, '#f2c185');
  portal.setUnlocked(true);
  group.add(portal.group);
  const portalInter: Interactable = {
    id: 'return-to-chapter-4',
    kind: 'portal',
    label: 'Return to Chapter IV — Four Gates of Forever',
    position: { x: 0, y: 1.8, z: -22.7 },
    radius: 3.6,
    active: true,
    onInteract: () => ctx.callbacks.goToWorld('lavasa'),
  };
  interactables.push(portalInter);

  // Warm city fireflies / bokeh embers
  const fireflies = createAmbientParticles(ctx.quality === 'low' ? 50 : 120, 44, 7.5, 'firefly', '#ffd89c');
  group.add(fireflies.points);

  return {
    id: 'adventures',
    group,
    spawn: { x: 0, y: 0, z: 16.5, yaw: Math.PI },
    boundsRadius: 24,
    interactables,
    colliders,
    raycastTargets: [],
    getGroundHeight,
    guideTarget: () => {
      const next = sparks.find((s) => !s.caught);
      if (next) return next.basePos;
      if (!crystalDone) return new THREE.Vector3(0, 2, -16.5);
      return new THREE.Vector3(0, 2, -23.5);
    },
    refreshState: (opts) => {
      crystalDone = opts.crystalCollected;
      portalOpen = opts.nextWorldUnlocked;
      shrine.setState(opts.minigameCompleted || sparksCaught >= sparkCoords.length, crystalDone);
      crystalInter.active = (opts.minigameCompleted || sparksCaught >= sparkCoords.length) && !crystalDone;
      portal.setUnlocked(portalOpen);
      portalInter.active = portalOpen;
    },
    update: (dt, time) => {
      skyMat.uniforms.uTime.value = time;
      wheelGroup.rotation.z = time * 0.08;
      boats.forEach((b) => {
        b.mesh.position.x = ((b.baseX + time * b.speed + 24) % 48) - 24;
        b.mesh.position.y = -0.32 + Math.sin(time * 2.1 + b.baseX) * 0.04;
      });
      sparks.forEach((s, i) => {
        if (!s.caught) {
          s.mesh.position.y = s.basePos.y + Math.sin(time * 2.6 + i) * 0.25;
          s.mesh.rotation.y = time * 1.5;
        }
      });
      frameItems.forEach((f) => {
        f.mesh.rotation.z = Math.sin(time * 0.8 + f.phase) * 0.01;
      });
      noteUpdaters.forEach((fn) => fn(time));
      shrine.update(time);
      portal.update(time);
      fireflies.update(dt, time);
    },
  };
}
