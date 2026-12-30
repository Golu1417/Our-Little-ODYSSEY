import * as THREE from 'three';
import {
  createAmbientParticles,
  createButterflies,
  createCrystalShrine,
  createFairyLightArc,
  createGardenLantern,
  createNoteMarker,
  createPortalGate,
} from '../props';
import {
  createFramedPhotoMesh,
  createSkyDomeMaterial,
  createWaterPlane,
} from '../textures';
import type { BuiltWorld, WorldBuildContext } from '../worldTypes';
import type { CylinderCollider, Interactable } from '../../types';

// WORLD V — A WORLD MADE OF OUR MEMORIES (Dedicated Interactive 3D Photo Gallery Sanctuary!)
export function buildWorld5Memories(ctx: WorldBuildContext): BuiltWorld {
  const group = new THREE.Group();
  const interactables: Interactable[] = [];
  const colliders: CylinderCollider[] = [];
  const raycastTargets: THREE.Object3D[] = [];

  // Dreamy celestial golden-lavender dusk sky
  const skyMat = createSkyDomeMaterial(
    '#1b1538',
    '#66437a',
    '#f2b6a4',
    new THREE.Vector3(0, 0.25, -1),
    '#ffe8d4',
    0.85,
  );
  group.add(new THREE.Mesh(new THREE.SphereGeometry(160, 32, 20), skyMat));
  ctx.scene.fog = new THREE.FogExp2('#4b345c', 0.009);

  group.add(new THREE.HemisphereLight('#ffe8f5', '#2a2040', 1.15));
  const key = new THREE.DirectionalLight('#ffdcc8', 1.75);
  key.position.set(16, 24, 18);
  key.castShadow = ctx.quality !== 'low';
  group.add(key);

  const getGroundHeight = (_x: number, _z: number): number => 0;

  // Vast serene starlight mirror sea beneath the gallery
  const mirrorSea = createWaterPlane(140, '#2a2448', 0.92);
  mirrorSea.position.y = -0.35;
  group.add(mirrorSea);

  // Floating white-and-rose marble circular gallery floor
  const marbleMat = new THREE.MeshStandardMaterial({
    color: '#efe6f2',
    roughness: 0.24,
    metalness: 0.14,
  });
  const mainFloor = new THREE.Mesh(new THREE.CylinderGeometry(20.5, 19.6, 0.52, 48), marbleMat);
  mainFloor.position.y = -0.26;
  mainFloor.receiveShadow = true;
  group.add(mainFloor);

  // Inlaid rose-gold concentric rings on the gallery floor
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f5cfa0',
    emissive: '#d89b5a',
    emissiveIntensity: 0.25,
    metalness: 0.72,
    roughness: 0.25,
  });
  [6.2, 13.0, 19.2].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 8, 64), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.02;
    group.add(ring);
  });

  // Grand arched columns circling the sanctuary with warm fairy-light garlands
  const colTops: THREE.Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    // Leave clean opening at north (portal) and south (spawn)
    if (Math.abs(Math.cos(a)) < 0.25) continue;
    const cx = Math.cos(a) * 18.2;
    const cz = Math.sin(a) * 18.2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 6.2, 12), marbleMat);
    col.position.set(cx, 3.1, cz);
    col.castShadow = true;
    group.add(col);
    colTops.push(new THREE.Vector3(cx, 5.9, cz));
    colliders.push({ x: cx, z: cz, r: 0.45 });
  }
  for (let i = 0; i < colTops.length - 1; i++) {
    if (colTops[i].distanceTo(colTops[i + 1]) < 15) {
      group.add(createFairyLightArc(colTops[i], colTops[i + 1], 9, 0.75, '#ffe6be'));
    }
  }

  // Soft warm glowing lanterns flanking the entrance aisle
  [
    [-3.2, 13.2],
    [3.2, 13.2],
    [-3.2, 6.2],
    [3.2, 6.2],
  ].forEach(([lx, lz]) => {
    group.add(createGardenLantern(lx, 0, lz, '#ffcfda', true).group);
  });

  // Arrange ALL real & custom photographs chronologically across concentric glowing gallery rings!
  const sorted = [...ctx.allMemories].sort((a, b) => a.date.localeCompare(b.date));
  const frameRefs: { mesh: THREE.Group; baseY: number; phase: number; ring: THREE.Mesh }[] = [];
  let viewedIds = new Set<string>();
  let mgDone = ctx.minigameCompleted;
  let crystalDone = ctx.crystalCollected;
  let portalOpen = ctx.nextWorldUnlocked;

  const total = sorted.length;
  const r1Count = total > 26 ? 9 : Math.min(8, Math.ceil(total * 0.4));
  const r2Count = total > 26 ? Math.ceil((total - r1Count) * 0.45) : total - r1Count;
  const r3Count = Math.max(0, total - r1Count - r2Count);

  sorted.forEach((mem, idx) => {
    let ringIdx = idx;
    let ringTotal = r1Count;
    let radius = 8.4;
    let span = Math.PI * 1.62;
    let fy = 2.15;
    let maxH = total > 26 ? 1.95 : 2.45;
    let maxW = total > 26 ? 1.75 : 2.3;
    let style: 'polaroid' | 'floating' = 'polaroid';
    let frameColor = '#ffd9be';

    if (idx >= r1Count && idx < r1Count + r2Count) {
      ringIdx = idx - r1Count;
      ringTotal = Math.max(1, r2Count);
      radius = total > 26 ? 12.6 : 14.8;
      span = Math.PI * 1.72;
      fy = total > 26 ? 2.65 : 2.65;
      maxH = total > 26 ? 2.05 : 2.8;
      maxW = total > 26 ? 1.85 : 2.6;
      style = 'floating';
      frameColor = '#e6c8ff';
    } else if (idx >= r1Count + r2Count) {
      ringIdx = idx - r1Count - r2Count;
      ringTotal = Math.max(1, r3Count);
      radius = 16.6;
      span = Math.PI * 1.78;
      fy = 3.1;
      maxH = 2.15;
      maxW = 1.9;
      style = 'floating';
      frameColor = '#ffd4e6';
    }

    const startAng = Math.PI * 0.5 + (Math.PI * 2 - span) / 2;
    const ang = startAng + (ringIdx / Math.max(1, ringTotal - 1)) * span;
    const fx = Math.cos(ang) * radius;
    const fz = Math.sin(ang) * radius;

    const built = createFramedPhotoMesh(mem.photoUrl, mem.aspect, {
      style,
      frameColor,
      maxH,
      maxW,
    });
    built.group.position.set(fx, fy, fz);
    built.group.lookAt(0, fy, 0);
    built.group.traverse((o) => {
      o.userData = { interactId: `gal-${mem.id}`, kind: 'memory' };
    });
    group.add(built.group);
    raycastTargets.push(built.group);
    frameRefs.push({ mesh: built.group, baseY: fy, phase: idx * 0.75, ring: built.glowRing });

    // Compute cinematic camera zoom spot straight in front of the frame facing it!
    const toCenter = new THREE.Vector3(-fx, 0, -fz).normalize();
    const camPos = new THREE.Vector3(fx, fy, fz).addScaledVector(toCenter, 3.6);

    interactables.push({
      id: `gal-${mem.id}`,
      kind: 'memory',
      label: `Zoom into "${mem.title}"`,
      position: { x: fx, y: fy - 0.3, z: fz },
      radius: 3.3,
      cameraTarget: { x: camPos.x, y: camPos.y, z: camPos.z },
      cameraLookAt: { x: fx, y: fy, z: fz },
      onInteract: () => {
        viewedIds.add(mem.id);
        ctx.callbacks.openMemory(mem, { zoomFromWorld: true, playlist: sorted });
        if (!mgDone && viewedIds.size >= 3) {
          mgDone = true;
          shrine.setState(true, crystalDone);
          crystalInter.active = !crystalDone;
          ctx.callbacks.showNarrator('You revisited three memories — the Memory Crystal is glowing at the shrine ahead.');
        }
      },
    });
  });

  // Central glowing Memory Timeline Keystone Pedestal!
  const keystone = createNoteMarker(0, 1.55, 0, 'letter');
  group.add(keystone.group);
  const keystonePedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.45, 0.75, 16),
    marbleMat,
  );
  keystonePedestal.position.set(0, 0.37, 0);
  group.add(keystonePedestal);
  colliders.push({ x: 0, z: 0, r: 1.3 });

  interactables.push({
    id: 'memory-timeline-keystone',
    kind: 'minigame',
    label: 'Open Memory Timeline & Slideshow',
    position: { x: 0, y: 1.4, z: 0 },
    radius: 3.4,
    active: true,
    onInteract: () => {
      ctx.callbacks.openTimeline();
      if (!mgDone) {
        mgDone = true;
        shrine.setState(true, crystalDone);
        crystalInter.active = !crystalDone;
      }
    },
  });

  // Memory Crystal Shrine on the north dais
  const shrine = createCrystalShrine(0, 0, -11.6, '#ffd4e6');
  shrine.setState(mgDone, crystalDone);
  group.add(shrine.group);
  colliders.push({ x: 0, z: -11.6, r: 1.0 });

  const crystalInter: Interactable = {
    id: 'crystal-memories',
    kind: 'crystal',
    label: 'Claim Memory Crystal',
    position: { x: 0, y: 1.8, z: -11.6 },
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
      ctx.callbacks.collectCrystal('memories_world');
    },
  };
  interactables.push(crystalInter);

  // Always-unlocked Return Portal back to Chapter IV — Four Gates of Forever!
  const portal = createPortalGate(0, 0, -17.6, 0, '#f3c4b2');
  portal.setUnlocked(true);
  group.add(portal.group);
  const portalInter: Interactable = {
    id: 'return-to-chapter-4',
    kind: 'portal',
    label: 'Return to Chapter IV — Four Gates of Forever',
    position: { x: 0, y: 1.8, z: -16.8 },
    radius: 3.6,
    active: true,
    onInteract: () => ctx.callbacks.goToWorld('lavasa'),
  };
  interactables.push(portalInter);

  // Gentle romantic particles
  const hearts = createAmbientParticles(ctx.quality === 'low' ? 16 : 36, 36, 10, 'heart', '#ffb8d4');
  const petals = createAmbientParticles(ctx.quality === 'low' ? 40 : 90, 38, 12, 'petal', '#ffd8e8');
  const fireflies = createAmbientParticles(ctx.quality === 'low' ? 40 : 100, 36, 8, 'firefly', '#ffe8b8');
  const butterflies = createButterflies(ctx.quality === 'low' ? 6 : 12, 13);
  group.add(hearts.points, petals.points, fireflies.points, butterflies.group);

  return {
    id: 'memories_world',
    group,
    spawn: { x: 0, y: 0, z: 16.5, yaw: Math.PI },
    boundsRadius: 19.6,
    interactables,
    colliders,
    raycastTargets,
    getGroundHeight,
    guideTarget: () => {
      if (!mgDone) return new THREE.Vector3(0, 1.5, 0);
      if (!crystalDone) return new THREE.Vector3(0, 2, -11.6);
      return new THREE.Vector3(0, 2, -17.6);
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
        f.mesh.position.y = f.baseY + Math.sin(time * 1.15 + f.phase) * 0.14;
        (f.ring.material as THREE.MeshBasicMaterial).opacity = 0.1 + Math.sin(time * 1.8 + f.phase) * 0.05;
      });
      keystone.update(time);
      shrine.update(time);
      portal.update(time);
      hearts.update(dt, time);
      petals.update(dt, time);
      fireflies.update(dt, time);
      butterflies.update(time);
    },
  };
}
