import * as THREE from 'three';
import {
  createAmbientParticles,
  createBench,
  createButterflies,
  createCrystalShrine,
  createFairyLightArc,
  createFlowerField,
  createLampPost,
  createLushTree,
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

// CHAPTER 4 — 2 AUGUST — OUR FIRST TRIP TO LAVASA (Environment C: Lavasa-Inspired Lakeside Town)
export function buildWorldLavasa(ctx: WorldBuildContext): BuiltWorld {
  const group = new THREE.Group();
  const interactables: Interactable[] = [];
  const colliders: CylinderCollider[] = [];
  const raycastTargets: THREE.Object3D[] = [];

  // Bright dreamy golden-afternoon lakeside sky
  const skyMat = createSkyDomeMaterial(
    '#4476ab',
    '#8db4c9',
    '#fce0bd',
    new THREE.Vector3(-0.35, 0.36, -1),
    '#fff4db',
    0.0,
  );
  group.add(new THREE.Mesh(new THREE.SphereGeometry(170, 32, 20), skyMat));
  ctx.scene.fog = new THREE.FogExp2('#c2d3d8', 0.0085);

  group.add(new THREE.HemisphereLight('#fff4e3', '#496649', 1.25));
  const sun = new THREE.DirectionalLight('#ffe6c2', 2.2);
  sun.position.set(-24, 28, -22);
  sun.castShadow = ctx.quality !== 'low';
  sun.shadow.mapSize.set(ctx.quality === 'high' ? 2048 : 1024, ctx.quality === 'high' ? 2048 : 1024);
  const sc = 38;
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  group.add(sun);

  const getGroundHeight = (_x: number, _z: number): number => 0;

  // Vast serene turquoise-emerald Lavasa mountain lake
  const lake = createWaterPlane(185, '#3b8c94', 0.88);
  lake.position.set(0, -0.42, -16);
  group.add(lake);

  // Lush green Sahyadri mountain hills encircling the lake!
  const hillMat = new THREE.MeshStandardMaterial({ color: '#4c7a52', roughness: 0.92 });
  const hillFarMat = new THREE.MeshStandardMaterial({ color: '#5d856f', roughness: 0.95 });
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI * 0.98 + (i / 15) * Math.PI * 0.96;
    const rad = 58 + (i % 3) * 16;
    const h = 14 + (i % 4) * 5.8;
    const m = new THREE.Mesh(new THREE.SphereGeometry(20 + (i % 3) * 4, 14, 12), i % 2 === 0 ? hillMat : hillFarMat);
    m.scale.set(1.45, h / 20, 1.0);
    m.position.set(Math.cos(a) * rad, -2.5, Math.sin(a) * rad - 10);
    group.add(m);
  }

  // Curved lakeside town ground & stone promenade road
  const landMat = new THREE.MeshStandardMaterial({
    map: createGrassTexture('#507d4c', '#7fa865', 10),
    roughness: 0.9,
  });
  const shore = new THREE.Mesh(new THREE.CylinderGeometry(28, 30, 1.1, 40, 1, false, Math.PI * 0.1, Math.PI * 0.8), landMat);
  shore.position.set(0, -0.55, 8);
  shore.receiveShadow = true;
  group.add(shore);

  // Curved cobblestone waterfront road sweeping around the bay!
  const roadMat = new THREE.MeshStandardMaterial({
    map: createCobbleTexture(false, 12),
    roughness: 0.68,
  });
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(44, 0.24, 19), roadMat);
  plaza.position.set(0, -0.1, 7.2);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Scenic wooden lakeside pier jutting out over the turquoise water!
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture('#805842', 4), roughness: 0.68 });
  const pier = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.26, 14.5), woodMat);
  pier.position.set(0, -0.05, -8.8);
  pier.receiveShadow = true;
  group.add(pier);

  const pierRailMat = new THREE.MeshStandardMaterial({ color: '#f0e4d8', roughness: 0.55 });
  [-2.45, 2.45].forEach((rx) => {
    for (let z = -2.2; z >= -15.2; z -= 3.2) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.12, 8), pierRailMat);
      post.position.set(rx, 0.55, z);
      group.add(post);
    }
  });
  group.add(createFairyLightArc(new THREE.Vector3(-2.45, 1.1, -2.2), new THREE.Vector3(-2.45, 1.1, -15.0), 10, 0.25, '#ffe5b5'));
  group.add(createFairyLightArc(new THREE.Vector3(2.45, 1.1, -2.2), new THREE.Vector3(2.45, 1.1, -15.0), 10, 0.25, '#ffe5b5'));

  // Iconic colorful pastel Lavasa waterfront villas & cafés!
  const addVilla = (x: number, z: number, w: number, h: number, d: number, wallHex: string, roofHex: string) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.72 }));
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.2, 4), new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.78 }));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = h + 1.05;
    const winMat = new THREE.MeshStandardMaterial({ color: '#fff3d8', emissive: '#ffbe78', emissiveIntensity: 0.65, roughness: 0.3 });
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.35), winMat);
        win.position.set((c === 0 ? -1 : 1) * (w * 0.24), 2.2 + r * 2.8, -d / 2 - 0.03);
        win.rotation.y = Math.PI;
        g.add(win);
      }
    }
    g.add(body, roof);
    group.add(g);
    colliders.push({ x, z, r: Math.max(w, d) * 0.45 });
  };

  addVilla(-15.5, 13.5, 7.2, 7.4, 5.8, '#e89d82', '#9e4c3e'); // terracotta coral
  addVilla(-7.8, 15.2, 6.4, 6.8, 5.5, '#f2cc8f', '#8c5342');  // sunlit ochre
  addVilla(7.8, 15.2, 6.6, 7.2, 5.5, '#f2e0d4', '#a65e48');   // cream villa
  addVilla(15.8, 13.4, 7.0, 6.6, 5.6, '#d98c7c', '#7d4438');  // dusty salmon

  // Peaceful drifting wooden rowboats on Lavasa Lake
  const boats: { mesh: THREE.Group; baseX: number; speed: number; z: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const bg = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 2.3), woodMat);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffe5a8' }));
    lantern.position.set(0, 0.38, 0.8);
    bg.add(hull, lantern);
    const bx = -18 + i * 11;
    const bz = -18 - (i % 2) * 8;
    bg.position.set(bx, -0.22, bz);
    group.add(bg);
    boats.push({ mesh: bg, baseX: bx, speed: 0.5 + (i % 2) * 0.25, z: bz });
  }

  // Lush promenade trees, benches & warm streetlamps
  const promTrees: [number, number, number, string][] = [
    [-12.2, 3.8, 1.15, '#598c54'],
    [12.2, 3.8, 1.2, '#4f824d'],
    [-18.2, 1.2, 1.3, '#639456'],
    [18.2, 1.2, 1.25, '#56854d'],
  ];
  promTrees.forEach(([tx, tz, s, c]) => {
    group.add(createLushTree(tx, 0, tz, s, c));
    colliders.push({ x: tx, z: tz, r: 0.55 });
  });

  [
    [-5.8, 0.2],
    [5.8, 0.2],
    [-14.5, 0.2],
    [14.5, 0.2],
  ].forEach(([lx, lz]) => {
    group.add(createLampPost(lx, 0, lz, '#ffe0b0', ctx.quality !== 'low', 3.9).group);
    colliders.push({ x: lx, z: lz, r: 0.28 });
  });

  group.add(createBench(-7.5, 0, -0.4, Math.PI));
  group.add(createBench(7.5, 0, -0.4, Math.PI));
  group.add(createBench(0, 0.08, -12.0, Math.PI));

  // Wildflowers framing the roadside
  group.add(createFlowerField(ctx.quality === 'high' ? 240 : 120, 8, 22, ['#ffd4a8', '#fff4cc', '#ffb8b8', '#ffffff'], (x, z) => (z < -1 || (Math.abs(x) < 16 && z > 1) ? -20 : 0)));

  // 5 Real Lavasa Trip Photographs mounted gracefully along the lakeside promenade & pier!
  const memSpots: [number, number, number][] = [
    [-9.2, 3.2, 0.42],
    [9.2, 3.2, -0.42],
    [-3.6, 5.2, 0.3],
    [3.6, 5.2, -0.3],
    [0, -6.2, 0],
  ];
  const frameRefs: { mesh: THREE.Group; baseY: number; phase: number }[] = [];
  ctx.memories.forEach((mem, idx) => {
    const [fx, fz, ry] = memSpots[idx % memSpots.length];
    const built = createFramedPhotoMesh(mem.photoUrl, mem.aspect, { style: 'easel', frameColor: '#f5cfa0', maxH: 2.15 });
    built.group.position.set(fx, 1.75, fz);
    built.group.rotation.y = ry;
    built.group.traverse((o) => {
      o.userData = { interactId: mem.id, kind: 'memory' };
    });
    group.add(built.group);
    raycastTargets.push(built.group);
    frameRefs.push({ mesh: built.group, baseY: 1.75, phase: idx * 1.1 });

    const camPos = new THREE.Vector3(fx + Math.sin(ry) * 3.4, 1.85, fz + Math.cos(ry) * 3.4);
    interactables.push({
      id: mem.id,
      kind: 'memory',
      label: `Open "${mem.title}"`,
      position: { x: fx, y: 1.65, z: fz },
      radius: 3.1,
      cameraTarget: { x: camPos.x, y: camPos.y, z: camPos.z },
      cameraLookAt: { x: fx, y: 1.75, z: fz },
      onInteract: () => ctx.callbacks.openMemory(mem, { zoomFromWorld: true }),
    });
  });

  // 3 Scenic Lavasa Viewpoints to explore & awaken the Adventure Crystal!
  const vpCoords: [number, number, string][] = [
    [-11.8, -0.8, 'West Promenade Viewpoint'],
    [11.8, -0.8, 'East Hillside Viewpoint'],
    [0, -14.8, 'Lakeside Pier Overlook'],
  ];
  let vpVisited = ctx.minigameCompleted ? vpCoords.length : 0;
  const vpMeshes: { mesh: THREE.Group; done: boolean; pos: THREE.Vector3 }[] = [];
  vpCoords.forEach(([vx, vz, label], idx) => {
    const g = new THREE.Group();
    g.position.set(vx, 1.6, vz);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: '#9ef2e6' }));
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowSpriteTexture('#fff9eb', 'rgba(110,220,205,0)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.scale.set(1.8, 1.8, 1);
    g.add(gem, sprite);
    g.visible = !ctx.minigameCompleted;
    group.add(g);
    const entry = { mesh: g, done: ctx.minigameCompleted, pos: new THREE.Vector3(vx, 1.6, vz) };
    vpMeshes.push(entry);

    interactables.push({
      id: `lavasa-vp-${idx}`,
      kind: 'spark',
      label: `Visit ${label}`,
      position: { x: vx, y: 1.5, z: vz },
      radius: 3.1,
      active: !ctx.minigameCompleted,
      onInteract: () => {
        if (entry.done) return;
        entry.done = true;
        entry.mesh.visible = false;
        const it = interactables.find((x) => x.id === `lavasa-vp-${idx}`);
        if (it) it.active = false;
        vpVisited++;
        ctx.callbacks.playChime(523.25 + vpVisited * 95);
        ctx.callbacks.onLavasaViewpointVisited(vpVisited, vpCoords.length);
        if (vpVisited >= vpCoords.length) {
          shrine.setState(true, crystalDone);
          crystalInter.active = !crystalDone;
        }
      },
    });
  });

  // Lavasa Adventure Crystal Shrine
  let crystalDone = ctx.crystalCollected;
  let portalOpen = ctx.nextWorldUnlocked;
  const shrine = createCrystalShrine(-5.6, 0, 9.8, '#7adbd0');
  shrine.setState(ctx.minigameCompleted, crystalDone);
  group.add(shrine.group);
  colliders.push({ x: -5.6, z: 9.8, r: 1.0 });

  const crystalInter: Interactable = {
    id: 'crystal-lavasa',
    kind: 'crystal',
    label: 'Claim 2 August Lavasa Crystal',
    position: { x: -5.6, y: 1.8, z: 9.8 },
    radius: 3.5,
    active: ctx.minigameCompleted && !crystalDone,
    onInteract: () => {
      if (crystalDone || vpVisited < vpCoords.length) return;
      crystalDone = true;
      portalOpen = true;
      crystalInter.active = false;
      shrine.setState(false, true);
      portal.setUnlocked(true);
      portalInter.active = true;
      ctx.callbacks.collectCrystal('lavasa');
    },
  };
  interactables.push(crystalInter);

  // Portal Gate to THE FOUR GATES OF FOREVER (hub for the 3 bonus worlds + locked Gate 4!)
  const portal = createPortalGate(6.2, 0, 9.8, Math.PI, '#e8c4ff');
  portal.setUnlocked(portalOpen);
  group.add(portal.group);
  const portalInter: Interactable = {
    id: 'portal-to-four-gates',
    kind: 'portal',
    label: 'Open The Four Gates of Forever',
    position: { x: 6.2, y: 1.8, z: 9.2 },
    radius: 3.6,
    active: portalOpen,
    onInteract: () => ctx.callbacks.startMinigame('lavasa'), // opens Four Gates Hub modal!
  };
  interactables.push(portalInter);

  const motes = createAmbientParticles(ctx.quality === 'low' ? 35 : 80, 42, 8, 'mote', '#fff0c8');
  const butterflies = createButterflies(ctx.quality === 'low' ? 6 : 12, 13);
  group.add(motes.points, butterflies.group);

  return {
    id: 'lavasa',
    group,
    spawn: { x: 0, y: 0, z: 10.6, yaw: Math.PI },
    boundsRadius: 20,
    interactables,
    colliders,
    raycastTargets,
    getGroundHeight,
    guideTarget: () => {
      const next = vpMeshes.find((v) => !v.done);
      if (next) return next.pos;
      if (!crystalDone) return new THREE.Vector3(-5.6, 1.8, 9.8);
      return new THREE.Vector3(6.2, 1.8, 9.8);
    },
    refreshState: (opts) => {
      crystalDone = opts.crystalCollected;
      portalOpen = opts.nextWorldUnlocked;
      shrine.setState(opts.minigameCompleted || vpVisited >= vpCoords.length, crystalDone);
      crystalInter.active = (opts.minigameCompleted || vpVisited >= vpCoords.length) && !crystalDone;
      portal.setUnlocked(portalOpen);
      portalInter.active = portalOpen;
    },
    update: (dt, time) => {
      skyMat.uniforms.uTime.value = time;
      boats.forEach((b) => {
        b.mesh.position.x = ((b.baseX + time * b.speed + 26) % 52) - 26;
        b.mesh.position.y = -0.22 + Math.sin(time * 1.9 + b.baseX) * 0.04;
      });
      vpMeshes.forEach((v, i) => {
        if (!v.done) {
          v.mesh.position.y = v.pos.y + Math.sin(time * 2.5 + i) * 0.22;
          v.mesh.rotation.y = time * 1.4;
        }
      });
      frameRefs.forEach((f) => {
        f.mesh.rotation.z = Math.sin(time * 0.8 + f.phase) * 0.01;
      });
      shrine.update(time);
      portal.update(time);
      motes.update(dt, time);
      butterflies.update(time);
    },
  };
}
