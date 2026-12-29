import * as THREE from 'three';
import {
  createGlowSpriteTexture,
  createHeartSpriteTexture,
  createPetalTexture,
} from './textures';

export interface AnimatedUpdater {
  update: (dt: number, time: number) => void;
}

// Gorgeous stylized cherry blossom / golden tree
export function createBlossomTree(
  x: number,
  y: number,
  z: number,
  scale = 1,
  blossomColor = '#ffc0d4',
  trunkColor = '#4e3531',
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const trunkMat = new THREE.MeshStandardMaterial({ color: trunkColor, roughness: 0.85 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 2.9, 8), trunkMat);
  trunk.position.y = 1.45;
  trunk.rotation.z = (Math.random() - 0.5) * 0.14;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Secondary branches
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 1.5, 6), trunkMat);
    const a = (i / 3) * Math.PI * 2 + Math.random() * 0.5;
    b.position.set(Math.cos(a) * 0.45, 2.7, Math.sin(a) * 0.45);
    b.rotation.z = Math.cos(a) * -0.58;
    b.rotation.x = Math.sin(a) * 0.58;
    b.castShadow = true;
    g.add(b);
  }

  const leafMat = new THREE.MeshStandardMaterial({
    color: blossomColor,
    emissive: blossomColor,
    emissiveIntensity: 0.16,
    roughness: 0.72,
  });

  const puffs = [
    [0, 3.85, 0, 1.38],
    [1.05, 3.45, 0.4, 0.98],
    [-0.95, 3.5, -0.35, 1.02],
    [0.25, 3.65, -1.0, 0.92],
    [-0.35, 3.45, 0.95, 0.88],
    [0.7, 4.2, -0.45, 0.76],
  ];
  puffs.forEach(([px, py, pz, r]) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
    m.position.set(px, py, pz);
    m.scale.set(1.12, 0.82, 1.12);
    m.rotation.set(Math.random(), Math.random(), Math.random());
    m.castShadow = true;
    g.add(m);
  });

  return g;
}

// Cozy park / city tree with soft green-gold foliage
export function createLushTree(x: number, y: number, z: number, scale = 1, tint = '#4f7c54'): THREE.Group {
  return createBlossomTree(x, y, z, scale, tint, '#4a382c');
}

// Romantic wooden & iron bench
export function createBench(x: number, y: number, z: number, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const wood = new THREE.MeshStandardMaterial({ color: '#78503b', roughness: 0.7 });
  const iron = new THREE.MeshStandardMaterial({ color: '#2b2430', roughness: 0.45, metalness: 0.65 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.55), wood);
  seat.position.y = 0.52;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 0.08), wood);
  back.position.set(0, 0.86, -0.24);
  back.rotation.x = -0.15;
  back.castShadow = true;
  g.add(seat, back);

  [-0.78, 0.78].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.48), iron);
    leg.position.set(lx, 0.26, 0);
    leg.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.52), iron);
    arm.position.set(lx, 0.74, -0.02);
    g.add(leg, arm);
  });
  return g;
}

// Glowing lamp post with optional warm point light
export function createLampPost(
  x: number,
  y: number,
  z: number,
  color = '#ffd69a',
  withLight = true,
  height = 4.1,
): { group: THREE.Group; bulb: THREE.Mesh; light?: THREE.PointLight } {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const iron = new THREE.MeshStandardMaterial({ color: '#292232', roughness: 0.4, metalness: 0.72 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.42, 8), iron);
  base.position.y = 0.21;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, height, 8), iron);
  pole.position.y = height / 2 + 0.2;
  pole.castShadow = true;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), iron);
  cap.position.y = height + 0.52;

  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fff6e0',
    emissive: color,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 1), bulbMat);
  bulb.position.y = height + 0.26;
  group.add(base, pole, bulb, cap);

  let light: THREE.PointLight | undefined;
  if (withLight) {
    light = new THREE.PointLight(color, 1.9, 13, 1.6);
    light.position.y = height + 0.18;
    group.add(light);
  }
  return { group, bulb, light };
}

// Small decorative stone/paper lantern (used in World 2, 4, 5)
export function createGardenLantern(
  x: number,
  y: number,
  z: number,
  color = '#ffc98b',
  lit = true,
): { group: THREE.Group; core: THREE.Mesh; light: THREE.PointLight; setLit: (v: boolean) => void } {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const stone = new THREE.MeshStandardMaterial({ color: '#6b6572', roughness: 0.85 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.45, 6), stone);
  base.position.y = 0.225;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.72, 6), stone);
  post.position.y = 0.75;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.28, 6), stone);
  roof.position.y = 1.56;

  const coreMat = new THREE.MeshStandardMaterial({
    color: lit ? '#fff5dc' : '#3a3544',
    emissive: color,
    emissiveIntensity: lit ? 2.4 : 0.0,
    roughness: 0.25,
  });
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 0.26), coreMat);
  core.position.y = 1.24;

  const light = new THREE.PointLight(color, lit ? 2.2 : 0, 12, 1.5);
  light.position.y = 1.28;

  group.add(base, post, core, roof, light);

  const setLit = (v: boolean) => {
    coreMat.color.set(v ? '#fff6de' : '#3a3544');
    coreMat.emissiveIntensity = v ? 2.8 : 0;
    light.intensity = v ? 2.8 : 0;
  };
  return { group, core, light, setLit };
}

// String fairy lights between two 3D points
export function createFairyLightArc(
  start: THREE.Vector3,
  end: THREE.Vector3,
  bulbs = 10,
  sag = 0.75,
  color = '#ffdca8',
): THREE.Group {
  const g = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= bulbs; i++) {
    const t = i / bulbs;
    const p = new THREE.Vector3().lerpVectors(start, end, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    pts.push(p);
  }
  const wire = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: '#3b323d', transparent: true, opacity: 0.65 }),
  );
  g.add(wire);

  const bulbGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color });
  pts.slice(1, -1).forEach((p) => {
    const m = new THREE.Mesh(bulbGeo, bulbMat);
    m.position.copy(p);
    g.add(m);
  });
  return g;
}

// Instanced pastel wildflower meadow patch
export function createFlowerField(
  count: number,
  radiusMin: number,
  radiusMax: number,
  colors: string[],
  groundYFn: (x: number, z: number) => number,
): THREE.Group {
  const g = new THREE.Group();
  const headGeo = new THREE.DodecahedronGeometry(0.09, 0);
  const stemGeo = new THREE.CylinderGeometry(0.014, 0.018, 0.24, 5);
  const stemMat = new THREE.MeshStandardMaterial({ color: '#4c7a49', roughness: 0.9 });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.55,
    emissive: '#ffffff',
    emissiveIntensity: 0.14,
  });

  const stems = new THREE.InstancedMesh(stemGeo, stemMat, count);
  const heads = new THREE.InstancedMesh(headGeo, headMat, count);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = radiusMin + Math.random() * (radiusMax - radiusMin);
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = groundYFn(x, z);
    const s = 0.7 + Math.random() * 0.9;

    dummy.position.set(x, y + 0.1 * s, z);
    dummy.scale.setScalar(s);
    dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI, (Math.random() - 0.5) * 0.25);
    dummy.updateMatrix();
    stems.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 0.24 * s, z);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
    c.set(colors[Math.floor(Math.random() * colors.length)]);
    heads.setColorAt(i, c);
  }
  heads.instanceColor!.needsUpdate = true;
  g.add(stems, heads);
  return g;
}

// Archway Portal Gate to the next world
export function createPortalGate(
  x: number,
  y: number,
  z: number,
  rotY = 0,
  color = '#ffc2a0',
): { group: THREE.Group; innerDisc: THREE.Mesh; setUnlocked: (u: boolean) => void; update: (t: number) => void } {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#efe2d8',
    roughness: 0.45,
    metalness: 0.12,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f2cb85',
    roughness: 0.25,
    metalness: 0.72,
    emissive: color,
    emissiveIntensity: 0.35,
  });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.26, 14, 40, Math.PI), stoneMat);
  arch.position.y = 2.45;
  arch.castShadow = true;
  const trim = new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.08, 10, 36, Math.PI), goldMat);
  trim.position.y = 2.45;

  const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 2.55, 12), stoneMat);
  pillarL.position.set(-2.35, 1.28, 0);
  pillarL.castShadow = true;
  const pillarR = pillarL.clone();
  pillarR.position.x = 2.35;

  const step = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.24, 1.9), stoneMat);
  step.position.y = 0.12;
  step.receiveShadow = true;

  const portalMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerDisc = new THREE.Mesh(new THREE.CircleGeometry(2.02, 32), portalMat);
  innerDisc.position.y = 2.4;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.055, 8, 36),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2 }),
  );
  ring.position.y = 2.4;

  const light = new THREE.PointLight(color, 0.5, 14, 1.4);
  light.position.set(0, 2.5, 0.8);

  group.add(arch, trim, pillarL, pillarR, step, innerDisc, ring, light);

  let unlocked = false;
  const setUnlocked = (u: boolean) => {
    unlocked = u;
    portalMat.opacity = u ? 0.52 : 0.1;
    (ring.material as THREE.MeshBasicMaterial).opacity = u ? 0.9 : 0.18;
    light.intensity = u ? 3.5 : 0.4;
  };
  const update = (t: number) => {
    if (unlocked) {
      portalMat.opacity = 0.42 + Math.sin(t * 2.8) * 0.12;
      ring.rotation.z = t * 0.5;
      ring.scale.setScalar(1 + Math.sin(t * 2.2) * 0.04);
    }
  };

  return { group, innerDisc, setUnlocked, update };
}

// Memory Crystal Pedestal (the centerpiece objective of every world!)
export function createCrystalShrine(
  x: number,
  y: number,
  z: number,
  color = '#ffa8c8',
): { group: THREE.Group; crystal: THREE.Mesh; setState: (ready: boolean, collected: boolean) => void; update: (t: number) => void } {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#ece3ee', roughness: 0.38, metalness: 0.1 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.15, 0.36, 16), stoneMat);
  base.position.y = 0.18;
  base.receiveShadow = true;
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 1.25, 8), stoneMat);
  pedestal.position.y = 0.92;
  pedestal.castShadow = true;

  const crystalMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: color,
    emissiveIntensity: 0.6,
    roughness: 0.1,
    metalness: 0.25,
    transparent: true,
    opacity: 0.65,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), crystalMat);
  crystal.scale.set(0.8, 1.45, 0.8);
  crystal.position.y = 2.45;

  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.03, 8, 32),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45 }),
  );
  orbitRing.position.y = 2.45;

  const light = new THREE.PointLight(color, 1.4, 14, 1.5);
  light.position.y = 2.6;

  group.add(base, pedestal, crystal, orbitRing, light);

  let isReady = false;
  let isCollected = false;

  const setState = (ready: boolean, collected: boolean) => {
    isReady = ready;
    isCollected = collected;
    if (collected) {
      crystal.visible = false;
      orbitRing.visible = false;
      light.intensity = 0.6;
    } else if (ready) {
      crystal.visible = true;
      orbitRing.visible = true;
      crystalMat.opacity = 0.96;
      crystalMat.emissiveIntensity = 2.5;
      light.intensity = 3.8;
    } else {
      crystal.visible = true;
      orbitRing.visible = true;
      crystalMat.opacity = 0.48;
      crystalMat.emissiveIntensity = 0.45;
      light.intensity = 1.1;
    }
  };

  const update = (t: number) => {
    if (isCollected) return;
    crystal.position.y = 2.45 + Math.sin(t * 2.0) * 0.2;
    crystal.rotation.y = t * (isReady ? 1.4 : 0.45);
    orbitRing.rotation.x = Math.sin(t * 1.1) * 0.65 + 1.0;
    orbitRing.rotation.y = t * 0.8;
    if (isReady) {
      crystal.scale.set(0.85, 1.5 + Math.sin(t * 3.5) * 0.08, 0.85);
    }
  };

  return { group, crystal, setState, update };
}

// Glowing floating note / secret ribbon marker
export function createNoteMarker(
  x: number,
  y: number,
  z: number,
  kind: 'letter' | 'secret' | 'joke',
): { group: THREE.Group; update: (t: number) => void } {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const col = kind === 'secret' ? '#d4a6ff' : kind === 'joke' ? '#ffce99' : '#ffabc4';
  const env = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.4, 0.06),
    new THREE.MeshStandardMaterial({
      color: '#fff4ec',
      emissive: col,
      emissiveIntensity: 0.75,
      roughness: 0.35,
    }),
  );
  const seal = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 10),
    new THREE.MeshBasicMaterial({ color: kind === 'secret' ? '#d8b4ff' : '#ff7aa8' }),
  );
  seal.position.z = 0.04;
  env.add(seal);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowSpriteTexture('#fff8f0', 'rgba(220,170,255,0)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  sprite.scale.set(1.5, 1.5, 1);

  group.add(env, sprite);
  const update = (t: number) => {
    env.position.y = Math.sin(t * 2.1 + x) * 0.16;
    env.rotation.y = t * 0.9;
    sprite.position.y = env.position.y;
  };
  return { group, update };
}

// Drifting particles: petals, fireflies, sun motes, floating hearts
export function createAmbientParticles(
  count: number,
  spread: number,
  height: number,
  kind: 'petal' | 'firefly' | 'heart' | 'mote',
  color = '#ffd2c8',
): { points: THREE.Points; update: (dt: number, time: number) => void } {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread;
    pos[i * 3 + 1] = 0.8 + Math.random() * height;
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
    seed[i] = Math.random() * Math.PI * 2;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

  const tex =
    kind === 'petal'
      ? createPetalTexture()
      : kind === 'heart'
        ? createHeartSpriteTexture()
        : createGlowSpriteTexture('#fffaf0');

  const mat = new THREE.PointsMaterial({
    map: tex,
    color,
    size: kind === 'petal' ? 0.36 : kind === 'heart' ? 0.55 : kind === 'firefly' ? 0.38 : 0.28,
    transparent: true,
    opacity: kind === 'firefly' ? 0.9 : 0.78,
    blending: kind === 'petal' ? THREE.NormalBlending : THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);

  const update = (dt: number, time: number) => {
    const arr = geo.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const s = seed[i];
      if (kind === 'petal') {
        arr[i3] += Math.sin(time * 0.7 + s) * dt * 0.8 + dt * 0.35;
        arr[i3 + 1] -= dt * (0.65 + (s % 0.45));
        arr[i3 + 2] += Math.cos(time * 0.6 + s) * dt * 0.6;
        if (arr[i3 + 1] < 0.2) arr[i3 + 1] = height + 1.5;
      } else if (kind === 'heart') {
        arr[i3] += Math.sin(time * 0.8 + s) * dt * 0.3;
        arr[i3 + 1] += dt * (0.45 + (s % 0.35));
        if (arr[i3 + 1] > height + 3) arr[i3 + 1] = 0.6;
      } else {
        arr[i3] += Math.sin(time * 0.55 + s) * dt * 0.45;
        arr[i3 + 1] += Math.cos(time * 0.9 + s * 1.4) * dt * 0.25;
        arr[i3 + 2] += Math.cos(time * 0.48 + s) * dt * 0.45;
      }
      if (arr[i3] > spread / 2) arr[i3] = -spread / 2;
      if (arr[i3] < -spread / 2) arr[i3] = spread / 2;
    }
    geo.attributes.position.needsUpdate = true;
  };

  return { points, update };
}

// Glowing animated butterflies fluttering along paths
export function createButterflies(count: number, radius = 16): { group: THREE.Group; update: (t: number) => void } {
  const group = new THREE.Group();
  const wingGeo = new THREE.PlaneGeometry(0.18, 0.22);
  const colors = ['#ffd0e0', '#ffe4ad', '#d7bdff', '#a8f0ff'];
  const items: { root: THREE.Group; l: THREE.Mesh; r: THREE.Mesh; phase: number; rad: number; h: number; spd: number }[] = [];

  for (let i = 0; i < count; i++) {
    const root = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: colors[i % colors.length],
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const l = new THREE.Mesh(wingGeo, mat);
    l.position.x = -0.09;
    l.rotation.x = Math.PI * 0.3;
    const r = new THREE.Mesh(wingGeo, mat);
    r.position.x = 0.09;
    r.rotation.x = Math.PI * 0.3;
    root.add(l, r);
    group.add(root);
    items.push({
      root,
      l,
      r,
      phase: Math.random() * Math.PI * 2,
      rad: 3 + Math.random() * radius,
      h: 1.4 + Math.random() * 2.6,
      spd: 0.22 + Math.random() * 0.25,
    });
  }

  const update = (t: number) => {
    items.forEach((b) => {
      const a = t * b.spd + b.phase;
      b.root.position.set(
        Math.cos(a) * b.rad + Math.sin(t * 0.9 + b.phase) * 1.4,
        b.h + Math.sin(t * 2.1 + b.phase) * 0.45,
        Math.sin(a * 0.85) * b.rad,
      );
      b.root.rotation.y = -a;
      const flap = Math.sin(t * 14 + b.phase) * 0.95;
      b.l.rotation.y = flap;
      b.r.rotation.y = -flap;
    });
  };

  return { group, update };
}

// Peaceful slanted 3D rain streaks + water splash ripples for World 4
export function createRainSystem(count = 1100): {
  rainLines: THREE.LineSegments;
  ripples: THREE.Group;
  setIntensity: (v: number) => void;
  update: (dt: number, time: number) => void;
} {
  const spread = 60;
  const maxH = 26;
  const pos = new Float32Array(count * 6);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * spread;
    const y = Math.random() * maxH;
    const z = (Math.random() - 0.5) * spread;
    speeds[i] = 14 + Math.random() * 7;
    pos[i * 6] = x;
    pos[i * 6 + 1] = y;
    pos[i * 6 + 2] = z;
    pos[i * 6 + 3] = x + 0.14;
    pos[i * 6 + 4] = y - 0.95;
    pos[i * 6 + 5] = z + 0.08;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({
    color: '#bcd8ff',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(geo, mat);

  // Ripples on the reflective water
  const ripples = new THREE.Group();
  const rItems: { mesh: THREE.Mesh; phase: number; spd: number }[] = [];
  for (let i = 0; i < 24; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.24, 24),
      new THREE.MeshBasicMaterial({
        color: '#a8d0ff',
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set((Math.random() - 0.5) * 42, -0.14, (Math.random() - 0.5) * 42);
    ripples.add(ring);
    rItems.push({ mesh: ring, phase: Math.random(), spd: 0.5 + Math.random() * 0.4 });
  }

  let intensity = 1;
  const setIntensity = (v: number) => {
    intensity = v;
    mat.opacity = 0.06 + v * 0.3;
  };

  const update = (dt: number, time: number) => {
    const arr = geo.attributes.position.array as Float32Array;
    const mult = 0.4 + intensity * 0.8;
    for (let i = 0; i < count; i++) {
      const i6 = i * 6;
      const fall = speeds[i] * dt * mult;
      arr[i6 + 1] -= fall;
      arr[i6 + 4] -= fall;
      arr[i6] += dt * 0.9;
      arr[i6 + 3] += dt * 0.9;
      if (arr[i6 + 1] < -0.5) {
        const nx = (Math.random() - 0.5) * spread;
        const nz = (Math.random() - 0.5) * spread;
        arr[i6] = nx;
        arr[i6 + 1] = maxH;
        arr[i6 + 2] = nz;
        arr[i6 + 3] = nx + 0.14;
        arr[i6 + 4] = maxH - 0.95;
        arr[i6 + 5] = nz + 0.08;
      }
    }
    geo.attributes.position.needsUpdate = true;

    rItems.forEach((r) => {
      const p = (time * r.spd + r.phase) % 1;
      const s = 0.4 + p * 3.2;
      r.mesh.scale.set(s, s, 1);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.35 * intensity;
    });
  };

  return { rainLines, ripples, setIntensity, update };
}

// Magical Fireworks System for World 5 & Finale!
export class FireworksSystem {
  public group = new THREE.Group();
  private bursts: { points: THREE.Points; vel: Float32Array; age: number; life: number }[] = [];
  private glowTex = createGlowSpriteTexture('#fffaf2');

  public launch(origin: THREE.Vector3, colorHex: string): void {
    const count = 90;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = origin.x;
      pos[i * 3 + 1] = origin.y;
      pos[i * 3 + 2] = origin.z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 3.5 + Math.random() * 7.5;
      vel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      vel[i * 3 + 1] = Math.cos(phi) * speed;
      vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: this.glowTex,
      color: colorHex,
      size: 0.72,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    this.group.add(points);
    this.bursts.push({ points, vel, age: 0, life: 2.2 + Math.random() * 0.8 });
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
        burst.vel[i] *= 0.985;
        burst.vel[i + 1] = burst.vel[i + 1] * 0.985 - dt * 3.4;
        burst.vel[i + 2] *= 0.985;
      }
      burst.points.geometry.attributes.position.needsUpdate = true;
      (burst.points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - t * t);
    }
  }
}

// Star Heart Constellation drawn right in the night sky of World 5!
export function createSkyHeartConstellation(center: THREE.Vector3, scale = 9): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(center);
  const pts: THREE.Vector3[] = [];
  const starCount = 26;
  for (let i = 0; i < starCount; i++) {
    const t = (i / starCount) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push(new THREE.Vector3((hx / 16) * scale, (hy / 16) * scale, 0));
  }
  const linePts = [...pts, pts[0]];
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(linePts),
    new THREE.LineBasicMaterial({ color: '#ffd4e6', transparent: true, opacity: 0.45 }),
  );
  g.add(line);

  const glowTex = createGlowSpriteTexture('#fff9f0');
  pts.forEach((p, idx) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: idx % 2 === 0 ? '#ffd6e6' : '#ffe8b8',
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sp.position.copy(p);
    sp.scale.set(1.6, 1.6, 1);
    g.add(sp);
  });
  return g;
}
