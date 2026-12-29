import * as THREE from 'three';
import type { TreasureItem, TreasureShape } from '../types';
import { createGlowSpriteTexture, createHeartGeometry, createHeartSpriteTexture } from './textures';

export interface TreasureMeshRef {
  id: string;
  group: THREE.Group;
  hitTarget: THREE.Object3D;
  update: (time: number) => void;
  setCollected: (v: boolean) => void;
}

// Build a distinctive, magical, glowing 3D hidden surprise object!
export function createTreasureObject(item: TreasureItem, discovered: boolean): TreasureMeshRef {
  const group = new THREE.Group();
  group.position.set(item.position.x, item.position.y, item.position.z);
  group.userData = { interactId: item.id, kind: 'treasure' };

  const primaryColor = item.rare ? '#ffd470' : '#ff9ec8';
  const secondaryColor = item.rare ? '#fff2c2' : '#d8b4ff';

  const body = buildShape(item.shape, primaryColor, secondaryColor);
  body.traverse((obj) => {
    obj.userData = { interactId: item.id, kind: 'treasure' };
  });
  group.add(body);

  // Soft magical aura sprite
  const aura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: item.rare ? createHeartSpriteTexture() : createGlowSpriteTexture('#fff8eb', 'rgba(255,165,205,0)'),
      color: primaryColor,
      transparent: true,
      opacity: discovered ? 0.25 : 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  aura.scale.set(item.rare ? 2.1 : 1.65, item.rare ? 2.1 : 1.65, 1);
  aura.position.y = 0.25;
  group.add(aura);

  // Orbiting mini shimmer ring for rare hidden treasures
  let ring: THREE.Mesh | undefined;
  if (item.rare) {
    ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.032, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#ffe18f', transparent: true, opacity: discovered ? 0.15 : 0.72 }),
    );
    ring.position.y = 0.25;
    group.add(ring);
  }

  const light = new THREE.PointLight(primaryColor, discovered ? 0.25 : item.rare ? 2.6 : 1.5, 9, 1.6);
  light.position.y = 0.55;
  group.add(light);

  let isCollected = discovered;
  const setCollected = (v: boolean) => {
    isCollected = v;
    body.scale.setScalar(v ? 0.68 : 1);
    (aura.material as THREE.SpriteMaterial).opacity = v ? 0.18 : 0.85;
    light.intensity = v ? 0.22 : item.rare ? 2.6 : 1.5;
    if (ring) (ring.material as THREE.MeshBasicMaterial).opacity = v ? 0.12 : 0.72;
  };
  setCollected(discovered);

  const phase = item.position.x * 0.7 + item.position.z * 0.5;
  const update = (time: number) => {
    body.position.y = 0.25 + Math.sin(time * 2.2 + phase) * 0.14;
    if (item.shape !== 'secret_door') {
      body.rotation.y = time * (isCollected ? 0.25 : item.rare ? 1.15 : 0.65);
    }
    aura.position.y = body.position.y;
    if (ring) {
      ring.rotation.x = Math.sin(time * 1.1 + phase) * 0.55 + 1.1;
      ring.rotation.y = time * 0.9;
      ring.position.y = body.position.y;
    }
  };

  return { id: item.id, group, hitTarget: group, update, setCollected };
}

function buildShape(shape: TreasureShape, primary: string, secondary: string): THREE.Group {
  const g = new THREE.Group();
  const matPrimary = new THREE.MeshStandardMaterial({
    color: primary,
    emissive: primary,
    emissiveIntensity: 0.72,
    roughness: 0.25,
    metalness: 0.35,
  });
  const matGold = new THREE.MeshStandardMaterial({
    color: '#ffe099',
    emissive: '#d69938',
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.75,
  });
  const matCream = new THREE.MeshStandardMaterial({
    color: '#fff5ee',
    emissive: secondary,
    emissiveIntensity: 0.5,
    roughness: 0.38,
  });

  switch (shape) {
    case 'heart_box': {
      const h = new THREE.Mesh(createHeartGeometry(0.46, 0.42), matPrimary);
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 24), matGold);
      ribbon.position.y = 0.12;
      g.add(h, ribbon);
      break;
    }
    case 'envelope': {
      const env = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.5, 0.08), matCream);
      const flap = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.34, 4), matCream);
      flap.rotation.y = Math.PI / 4;
      flap.rotation.z = Math.PI;
      flap.scale.set(1.05, 1, 0.2);
      flap.position.set(0, 0.12, 0.05);
      const seal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), matPrimary);
      seal.position.set(0, -0.02, 0.06);
      g.add(env, flap, seal);
      break;
    }
    case 'gift_box': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 0.68), matPrimary);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.76), matCream);
      lid.position.y = 0.31;
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.7, 0.12), matGold);
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.79), matGold);
      const bow = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), matGold);
      bow.position.y = 0.48;
      g.add(box, lid, rib1, rib2, bow);
      break;
    }
    case 'secret_door': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.85, 0.22), matGold);
      const inner = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 1.62, 0.26),
        new THREE.MeshStandardMaterial({
          color: '#2e1f42',
          emissive: primary,
          emissiveIntensity: 0.95,
          roughness: 0.25,
        }),
      );
      inner.position.y = -0.06;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.09, 10, 24, Math.PI), matGold);
      arch.position.y = 0.88;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), matGold);
      knob.position.set(0.32, 0, 0.18);
      g.add(frame, inner, arch, knob);
      break;
    }
    case 'star': {
      const s1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), matGold);
      const s2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), matPrimary);
      s2.rotation.set(Math.PI / 4, Math.PI / 4, 0);
      g.add(s1, s2);
      break;
    }
    case 'flower': {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.05, 0.65, 6),
        new THREE.MeshStandardMaterial({ color: '#6cb37d', emissive: '#386e48', emissiveIntensity: 0.3 }),
      );
      stem.position.y = -0.15;
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), matGold);
      core.position.y = 0.24;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), matPrimary);
        p.scale.set(0.75, 0.35, 1.45);
        p.position.set(Math.cos(a) * 0.28, 0.22, Math.sin(a) * 0.28);
        p.rotation.y = -a;
        g.add(p);
      }
      g.add(stem, core);
      break;
    }
    case 'chest': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.48, 0.62), new THREE.MeshStandardMaterial({ color: '#6b3f36', roughness: 0.6 }));
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.92, 12, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#824b3e', roughness: 0.55 }));
      lid.rotation.z = Math.PI / 2;
      lid.rotation.y = Math.PI / 2;
      lid.position.y = 0.24;
      const band1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.66), matGold);
      band1.position.x = -0.28;
      const band2 = band1.clone();
      band2.position.x = 0.28;
      const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), matPrimary);
      clasp.position.set(0, 0.22, 0.34);
      g.add(base, lid, band1, band2, clasp);
      break;
    }
  }
  return g;
}

// Celebratory 3D Sparkle + Heart Burst spawned whenever Naina unlocks a hidden treasure!
export class DiscoveryBurstSystem {
  public group = new THREE.Group();
  private bursts: { points: THREE.Points; vel: Float32Array; age: number; life: number }[] = [];
  private heartTex = createHeartSpriteTexture();
  private glowTex = createGlowSpriteTexture('#fffaf2');

  public spawn(origin: THREE.Vector3, rare = false): void {
    const count = rare ? 54 : 34;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = origin.x;
      pos[i * 3 + 1] = origin.y + 0.4;
      pos[i * 3 + 2] = origin.z;
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * (rare ? 4.4 : 3.2);
      vel[i * 3] = Math.cos(a) * spd;
      vel[i * 3 + 1] = 2.4 + Math.random() * 4.2;
      vel[i * 3 + 2] = Math.sin(a) * spd;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: rare ? this.heartTex : this.glowTex,
      color: rare ? '#ffd87a' : '#ffbad6',
      size: rare ? 0.65 : 0.48,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    this.group.add(points);
    this.bursts.push({ points, vel, age: 0, life: 1.8 });
  }

  public update(dt: number): void {
    for (let b = this.bursts.length - 1; b >= 0; b--) {
      const burst = this.bursts[b];
      burst.age += dt;
      const t = burst.age / burst.life;
      if (t >= 1) {
        this.group.remove(burst.points);
        burst.points.geometry.dispose();
        (burst.points.material as THREE.Material).dispose();
        this.bursts.splice(b, 1);
        continue;
      }
      const arr = burst.points.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += burst.vel[i] * dt;
        arr[i + 1] += burst.vel[i + 1] * dt;
        arr[i + 2] += burst.vel[i + 2] * dt;
        burst.vel[i + 1] -= dt * 3.8;
      }
      burst.points.geometry.attributes.position.needsUpdate = true;
      (burst.points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - t);
    }
  }
}
