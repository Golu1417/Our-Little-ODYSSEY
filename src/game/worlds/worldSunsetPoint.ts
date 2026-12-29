import * as THREE from 'three';
import {
  createAmbientParticles,
  createBench,
  createBlossomTree,
  createButterflies,
  createCrystalShrine,
  createFairyLightArc,
  createFlowerField,
  createLampPost,
  createPortalGate,
} from '../props';
import {
  createFramedPhotoMesh,
  createGrassTexture,
  createSkyDomeMaterial,
  createWaterPlane,
  createWoodTexture,
} from '../textures';
import type { BuiltWorld, WorldBuildContext } from '../worldTypes';
import type { CylinderCollider, Interactable } from '../../types';

// CHAPTER 3 — 14 JULY — OUR FIRST KISS (Environment D: Sunset Love Point)
export function buildWorldSunsetPoint(ctx: WorldBuildContext): BuiltWorld {
  const group = new THREE.Group();
  const interactables: Interactable[] = [];
  const colliders: CylinderCollider[] = [];
  const raycastTargets: THREE.Object3D[] = [];

  // Rich cinematic golden-amber mountain sunset sky
  const skyMat = createSkyDomeMaterial(
    '#2a224d',
    '#c76b6d',
    '#ffbc7a',
    new THREE.Vector3(0, 0.14, -1),
    '#ffe0a6',
    0.25,
  );
  group.add(new THREE.Mesh(new THREE.SphereGeometry(165, 32, 20), skyMat));
  ctx.scene.fog = new THREE.FogExp2('#c9886e', 0.01);

  group.add(new THREE.HemisphereLight('#ffd8b5', '#4b3b42', 1.15));
  const sun = new THREE.DirectionalLight('#ffb873', 2.45);
  sun.position.set(0, 14, -44);
  sun.castShadow = ctx.quality !== 'low';
  sun.shadow.mapSize.set(ctx.quality === 'high' ? 2048 : 1024, ctx.quality === 'high' ? 2048 : 1024);
  const sc = 32;
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  group.add(sun);

  const getGroundHeight = (_x: number, _z: number): number => 0;

  // Vast serene lake deep below the cliff overlook
  const valleyLake = createWaterPlane(180, '#d98f70', 0.88);
  valleyLake.position.set(0, -6.5, -24);
  group.add(valleyLake);

  // Rolling golden-lit mountain ranges behind the sunset lake
  const mtnMat = new THREE.MeshStandardMaterial({
    color: '#6e4c58',
    emissive: '#3d2430',
    emissiveIntensity: 0.25,
    roughness: 0.95,
  });
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI * 0.95 + (i / 15) * Math.PI * 0.9;
    const rad = 64 + (i % 3) * 14;
    const h = 14 + (i % 4) * 5.2;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(20 + (i % 3) * 4, 16, 12), mtnMat);
    hill.scale.set(1.5, h / 20, 1.0);
    hill.position.set(Math.cos(a) * rad, -7.2, Math.sin(a) * rad - 8);
    group.add(hill);
  }

  // Elevated grassy cliff plateau
  const plateau = new THREE.Mesh(
    new THREE.CylinderGeometry(21, 17, 13, 36),
    new THREE.MeshStandardMaterial({
      map: createGrassTexture('#566d48', '#8c9c62', 10),
      roughness: 0.9,
    }),
  );
  plateau.position.y = -6.5;
  plateau.receiveShadow = true;
  group.add(plateau);

  // Warm wooden sunset overlook deck jutting toward the glowing horizon!
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture('#78503c', 4), roughness: 0.68 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.3, 14), woodMat);
  deck.position.set(0, -0.14, -7.5);
  deck.receiveShadow = true;
  group.add(deck);

  // Wooden viewpoint railings along the north cliff edge
  const railMat = new THREE.MeshStandardMaterial({ color: '#4d332c', roughness: 0.65 });
  const railFront = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.12, 0.14), railMat);
  railFront.position.set(0, 1.02, -14.2);
  group.add(railFront);
  [-4.8, -2.4, 0, 2.4, 4.8].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.15, 8), railMat);
    post.position.set(px, 0.54, -14.2);
    group.add(post);
  });

  // Romantic stone arch draped with warm glowing fairy lights framing the sunset bench!
  const archMat = new THREE.MeshStandardMaterial({ color: '#eeddd0', roughness: 0.52 });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.24, 12, 36, Math.PI), archMat);
  arch.position.set(0, 2.6, -11.5);
  group.add(arch);
  [-3.2, 3.2].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 2.6, 10), archMat);
    p.position.set(px, 1.3, -11.5);
    group.add(p);
    colliders.push({ x: px, z: -11.5, r: 0.4 });
  });
  group.add(createFairyLightArc(new THREE.Vector3(-3.2, 2.6, -11.5), new THREE.Vector3(3.2, 2.6, -11.5), 10, -1.65, '#ffe2b0'));

  // Panoramic Sunset Love Bench where BOTH characters sit together for 14 July!
  const benchPos = { x: 0, y: 0, z: -11.4 };
  group.add(createBench(benchPos.x, 0, benchPos.z, Math.PI));

  // Warm flanking lamps & blossom trees along the ridge
  [
    [-4.8, -1.5],
    [4.8, -1.5],
    [-4.8, -10.0],
    [4.8, -10.0],
  ].forEach(([lx, lz]) => {
    const l = createLampPost(lx, 0, lz, '#ffd194', ctx.quality !== 'low', 3.4);
    group.add(l.group);
    colliders.push({ x: lx, z: lz, r: 0.28 });
  });

  const ridgeTrees: [number, number, number, string][] = [
    [-11.2, 4.2, 1.25, '#f0be9a'],
    [11.0, 3.6, 1.18, '#ffc8bd'],
    [-13.5, -5.5, 1.22, '#e8b3a0'],
    [13.2, -5.2, 1.28, '#f5cca6'],
    [-8.5, 12.2, 1.15, '#9ab57e'],
    [8.8, 12.0, 1.15, '#92ab76'],
  ];
  ridgeTrees.forEach(([tx, tz, s, c]) => {
    group.add(createBlossomTree(tx, 0, tz, s, c));
    colliders.push({ x: tx, z: tz, r: 0.58 * s });
  });

  // Meadow wildflowers
  group.add(
    createFlowerField(
      ctx.quality === 'high' ? 280 : 140,
      5.8,
      19.5,
      ['#ffcfab', '#f5b0b8', '#fff0c4', '#ffd8b0'],
      (x, z) => (Math.abs(x) < 5.6 && z < -0.5 ? -20 : 0),
    ),
  );

  // 4 Real Photographs floating gracefully along the golden sunset ridge
  const memSpots: [number, number, number][] = [
    [-5.8, 4.5, 0.48],
    [5.8, 4.5, -0.48],
    [-6.8, -4.2, 0.62],
    [6.8, -4.2, -0.62],
  ];
  const frameRefs: { mesh: THREE.Group; baseY: number; phase: number }[] = [];
  ctx.memories.forEach((mem, idx) => {
    const [fx, fz, ry] = memSpots[idx % memSpots.length];
    const built = createFramedPhotoMesh(mem.photoUrl, mem.aspect, { style: 'floating', frameColor: '#f5cfa0', maxH: 2.3 });
    built.group.position.set(fx, 2.0, fz);
    built.group.rotation.y = ry;
    built.group.traverse((o) => {
      o.userData = { interactId: mem.id, kind: 'memory' };
    });
    group.add(built.group);
    raycastTargets.push(built.group);
    frameRefs.push({ mesh: built.group, baseY: 2.0, phase: idx * 1.2 });

    const toCenter = new THREE.Vector3(-fx * 0.4, 0, 2.5).normalize();
    const camPos = new THREE.Vector3(fx, 2.0, fz).addScaledVector(toCenter, 3.6);
    interactables.push({
      id: mem.id,
      kind: 'memory',
      label: `Open "${mem.title}"`,
      position: { x: fx, y: 1.8, z: fz },
      radius: 3.1,
      cameraTarget: { x: camPos.x, y: camPos.y, z: camPos.z },
      cameraLookAt: { x: fx, y: 2.0, z: fz },
      onInteract: () => ctx.callbacks.openMemory(mem, { zoomFromWorld: true }),
    });
  });

  // Main Milestone Interaction: Sit together at the Sunset Bench for 14 July First Kiss!
  let mgDone = ctx.minigameCompleted;
  let crystalDone = ctx.crystalCollected;
  let portalOpen = ctx.nextWorldUnlocked;

  const benchInter: Interactable = {
    id: 'milestone-sunset-kiss',
    kind: 'milestone',
    label: mgDone ? 'Sit Together & Watch the Sunset' : '14 July — Share Our Sunset Moment',
    position: { x: 0, y: 1.2, z: -10.5 },
    radius: 3.8,
    active: true,
    onInteract: () => {
      ctx.callbacks.triggerCompanionMoment('kiss', { x: 0, y: 0, z: -11.4, yaw: Math.PI });
      if (!mgDone) {
        mgDone = true;
        shrine.setState(true, crystalDone);
        crystalInter.active = !crystalDone;
        ctx.callbacks.showNarrator('14 July. The sunset held its breath with us. Claim the Sunset Crystal beside the deck whenever you are ready.');
      }
    },
  };
  interactables.push(benchInter);

  // Sunset Crystal Shrine
  const shrine = createCrystalShrine(-8.2, 0, 1.5, '#ffb48c');
  shrine.setState(mgDone, crystalDone);
  group.add(shrine.group);
  colliders.push({ x: -8.2, z: 1.5, r: 1.0 });

  const crystalInter: Interactable = {
    id: 'crystal-sunset',
    kind: 'crystal',
    label: 'Claim 14 July Sunset Crystal',
    position: { x: -8.2, y: 1.8, z: 1.5 },
    radius: 3.6,
    active: mgDone && !crystalDone,
    onInteract: () => {
      if (crystalDone || !mgDone) return;
      crystalDone = true;
      portalOpen = true;
      crystalInter.active = false;
      shrine.setState(false, true);
      portal.setUnlocked(true);
      portalInter.active = true;
      ctx.callbacks.collectCrystal('sunset_point');
    },
  };
  interactables.push(crystalInter);

  // Portal Gate to Chapter 4 — 2 August — Lavasa!
  const portal = createPortalGate(8.8, 0, 1.5, -Math.PI * 0.5, '#78c9be');
  portal.setUnlocked(portalOpen);
  group.add(portal.group);
  const portalInter: Interactable = {
    id: 'portal-to-lavasa',
    kind: 'portal',
    label: 'Enter Chapter 4 — 2 August (Lavasa)',
    position: { x: 8.2, y: 1.8, z: 1.5 },
    radius: 3.5,
    active: portalOpen,
    onInteract: () => ctx.callbacks.goToWorld('lavasa'),
  };
  interactables.push(portalInter);

  // Golden floating embers, butterflies & soft hearts
  const motes = createAmbientParticles(ctx.quality === 'low' ? 40 : 100, 36, 9, 'mote', '#ffd9a8');
  const hearts = createAmbientParticles(ctx.quality === 'low' ? 14 : 28, 24, 7, 'heart', '#ffbad0');
  const butterflies = createButterflies(ctx.quality === 'low' ? 6 : 10, 12);
  group.add(motes.points, hearts.points, butterflies.group);

  return {
    id: 'sunset_point',
    group,
    spawn: { x: 0, y: 0, z: 12.2, yaw: Math.PI },
    boundsRadius: 19.5,
    interactables,
    colliders,
    raycastTargets,
    getGroundHeight,
    guideTarget: () => {
      if (!mgDone) return new THREE.Vector3(0, 1.4, -11.4);
      if (!crystalDone) return new THREE.Vector3(-8.2, 1.8, 1.5);
      return new THREE.Vector3(8.8, 1.8, 1.5);
    },
    refreshState: (opts) => {
      mgDone = opts.minigameCompleted || mgDone;
      crystalDone = opts.crystalCollected;
      portalOpen = opts.nextWorldUnlocked;
      shrine.setState(mgDone, crystalDone);
      crystalInter.active = mgDone && !crystalDone;
      portal.setUnlocked(portalOpen);
      portalInter.active = portalOpen;
    },
    update: (dt, time) => {
      skyMat.uniforms.uTime.value = time;
      frameRefs.forEach((f) => {
        f.mesh.position.y = f.baseY + Math.sin(time * 1.4 + f.phase) * 0.14;
      });
      shrine.update(time);
      portal.update(time);
      motes.update(dt, time);
      hearts.update(dt, time);
      butterflies.update(time);
    },
  };
}
