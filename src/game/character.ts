import * as THREE from 'three';
import { createGlowSpriteTexture } from './textures';

export type CharacterPose =
  | 'none'
  | 'hold-hands-l'
  | 'hold-hands-r'
  | 'hug'
  | 'sit'
  | 'kiss'
  | 'kneel-propose'
  | 'happy-surprise';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  haloLight: THREE.PointLight;
  update: (
    dt: number,
    time: number,
    speed: number,
    grounded: boolean,
    vy: number,
    pose?: CharacterPose,
  ) => void;
}

// Personalized NAINA 3D character (elegant warm blush-ivory dress, expressive eyes, natural hair sway & affectionate poses!)
export function createHeroine(): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#ecc2aa', roughness: 0.52 });
  const dressMat = new THREE.MeshStandardMaterial({
    color: '#f5dbe0',
    emissive: '#4d2b35',
    emissiveIntensity: 0.16,
    roughness: 0.5,
  });
  const bodiceMat = new THREE.MeshStandardMaterial({
    color: '#e6a8b7',
    emissive: '#3d1d29',
    emissiveIntensity: 0.14,
    roughness: 0.44,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f0ca86',
    emissive: '#b57b30',
    emissiveIntensity: 0.28,
    roughness: 0.28,
    metalness: 0.7,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#241820', roughness: 0.54 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#d8b7aa', roughness: 0.45 });

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 24),
    new THREE.MeshBasicMaterial({ color: '#100818', transparent: true, opacity: 0.3, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const makeLeg = (xOff: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(xOff, 0.72, 0);
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.055, 0.64, 10), skinMat);
    calf.position.y = -0.32;
    calf.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), shoeMat);
    shoe.scale.set(0.9, 0.55, 1.4);
    shoe.position.set(0, -0.66, 0.04);
    g.add(calf, shoe);
    return g;
  };
  const legL = makeLeg(-0.11);
  const legR = makeLeg(0.11);
  body.add(legL, legR);

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.52, 0.82, 20), dressMat);
  skirt.position.y = 0.84;
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  body.add(skirt);

  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 8, 24), goldMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 1.24;
  body.add(sash);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.44, 14), bodiceMat);
  torso.position.y = 1.44;
  torso.castShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 20), dressMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.63;
  body.add(torso, collar);

  const makeArm = (xOff: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(xOff, 1.58, 0);
    const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), dressMat);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.48, 10), skinMat);
    arm.position.y = -0.25;
    arm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), skinMat);
    hand.position.y = -0.5;
    g.add(sleeve, arm, hand);
    return g;
  };
  const armL = makeArm(-0.24);
  const armR = makeArm(0.24);
  body.add(armL, armR);

  const head = new THREE.Group();
  head.position.set(0, 1.88, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.14, 10), skinMat);
  neck.position.y = -0.17;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 18), skinMat);
  skull.castShadow = true;
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.228, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairCap.position.set(0, 0.02, -0.02);
  hairCap.rotation.x = -0.2;
  const bangL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), hairMat);
  bangL.scale.set(1.1, 0.5, 0.65);
  bangL.position.set(-0.08, 0.12, 0.15);
  const bangR = bangL.clone();
  bangR.position.x = 0.08;
  const hairBack = new THREE.Group();
  hairBack.position.set(0, 0.02, -0.17);
  const mane = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.62, 12), hairMat);
  mane.scale.set(1.15, 1, 0.52);
  mane.position.y = -0.28;
  hairBack.add(mane);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), goldMat);
  pin.position.set(0.17, 0.1, 0.09);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#21131b' });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 8), eyeMat);
  eyeL.position.set(-0.068, -0.01, 0.188);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.068;
  head.add(neck, skull, hairCap, bangL, bangR, hairBack, pin, eyeL, eyeR);
  body.add(head);

  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.54, 0.02),
    new THREE.MeshStandardMaterial({ color: '#f2b8c6', emissive: '#8c4b5c', emissiveIntensity: 0.25 }),
  );
  ribbon.position.set(0, 1.0, -0.26);
  body.add(ribbon);

  const haloLight = new THREE.PointLight('#ffd8c4', 1.4, 8, 1.6);
  haloLight.position.set(0, 2.0, 0.3);
  root.add(haloLight);

  let walkPhase = 0;

  const update = (dt: number, time: number, speed: number, grounded: boolean, vy: number, pose: CharacterPose = 'none') => {
    const moving = Math.min(speed / 5.5, 1.4);
    walkPhase += dt * (2.6 + moving * 7.8);

    // Default reset targets
    let bodyY = 0;
    let bodyRotX = 0;
    let headRotX = 0;
    let legLX = 0;
    let legRX = 0;
    let armLX = 0;
    let armRX = 0;
    let armLZ = -0.06;
    let armRZ = 0.06;

    if (pose === 'sit') {
      bodyY = -0.34;
      legLX = -1.35;
      legRX = -1.35;
      armLX = -0.35;
      armRX = -0.35;
      skirt.rotation.x = -0.2;
    } else if (pose === 'hug') {
      bodyRotX = 0.12;
      armLX = -1.25;
      armRX = -1.25;
      armLZ = 0.35;
      armRZ = -0.35;
      headRotX = 0.08;
      skirt.rotation.x = 0;
    } else if (pose === 'kiss') {
      bodyRotX = 0.16;
      headRotX = -0.14;
      armLX = -0.95;
      armRX = -0.95;
      armLZ = 0.22;
      armRZ = -0.22;
      skirt.rotation.x = 0;
    } else if (pose === 'happy-surprise') {
      bodyY = Math.abs(Math.sin(time * 5.2)) * 0.045;
      armLX = -1.45;
      armRX = -1.45;
      armLZ = 0.42;
      armRZ = -0.42;
      headRotX = -0.08;
      skirt.rotation.x = 0;
    } else if (pose === 'hold-hands-r') {
      armRX = -0.28;
      armRZ = 0.56;
      armLX = moving > 0.05 ? -Math.sin(walkPhase) * 0.45 : 0;
      skirt.rotation.x = 0;
    } else if (pose === 'hold-hands-l') {
      armLX = -0.28;
      armLZ = -0.56;
      armRX = moving > 0.05 ? Math.sin(walkPhase) * 0.45 : 0;
      skirt.rotation.x = 0;
    } else {
      skirt.rotation.x = 0;
    }

    if (pose !== 'sit' && moving > 0.05 && grounded) {
      const swing = Math.sin(walkPhase) * 0.55 * Math.min(moving, 1);
      legLX = swing;
      legRX = -swing;
      if (pose === 'none') {
        armLX = -swing * 0.62;
        armRX = swing * 0.62;
      }
      bodyY += Math.abs(Math.sin(walkPhase)) * 0.05 * Math.min(moving, 1);
      skirt.rotation.z = Math.sin(walkPhase) * 0.04 * moving;
      hairBack.rotation.x = 0.18 + moving * 0.25 + Math.sin(walkPhase * 2) * 0.05;
      ribbon.rotation.x = 0.26 + moving * 0.4 + Math.sin(walkPhase * 2) * 0.08;
    } else if (!grounded && pose === 'none') {
      legLX = 0.22;
      legRX = -0.22;
      armLZ = -0.35;
      armRZ = 0.35;
      hairBack.rotation.x = Math.max(0.1, -vy * 0.06 + 0.3);
      ribbon.rotation.x = Math.max(0.15, -vy * 0.08 + 0.36);
    } else {
      const breath = Math.sin(time * 2.1);
      bodyY += breath * 0.015;
      skirt.rotation.z = Math.sin(time * 1.3) * 0.014;
      hairBack.rotation.x = 0.1 + Math.sin(time * 1.8) * 0.04;
      ribbon.rotation.x = 0.15 + Math.sin(time * 2.1) * 0.06;
    }

    const lerp = Math.min(1, dt * 8);
    body.position.y = THREE.MathUtils.lerp(body.position.y, bodyY, lerp);
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, bodyRotX, lerp);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, headRotX, lerp);
    legL.rotation.x = THREE.MathUtils.lerp(legL.rotation.x, legLX, lerp);
    legR.rotation.x = THREE.MathUtils.lerp(legR.rotation.x, legRX, lerp);
    armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, armLX, lerp);
    armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, armRX, lerp);
    armL.rotation.z = THREE.MathUtils.lerp(armL.rotation.z, armLZ, lerp);
    armR.rotation.z = THREE.MathUtils.lerp(armR.rotation.z, armRZ, lerp);
    head.rotation.y = Math.sin(time * 0.85) * 0.05;
  };

  return { root, body, head, armL, armR, legL, legR, haloLight, update };
}

// Boyfriend character — labeled "Our Little ODYSSEY" (full articulated rig matching Naina!)
export function createBoyfriend(): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#e4b89c', roughness: 0.54 });
  const coatMat = new THREE.MeshStandardMaterial({
    color: '#283654',
    emissive: '#182236',
    emissiveIntensity: 0.22,
    roughness: 0.54,
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: '#f7eee6', roughness: 0.5 });
  const pantMat = new THREE.MeshStandardMaterial({ color: '#1b1d28', roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1e161c', roughness: 0.58 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f0ca86', metalness: 0.7, roughness: 0.26 });

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 24),
    new THREE.MeshBasicMaterial({ color: '#0d0714', transparent: true, opacity: 0.34, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const makeLeg = (xOff: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(xOff, 0.82, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.78, 10), pantMat);
    leg.position.y = -0.39;
    leg.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.084, 10, 8), hairMat);
    shoe.scale.set(0.95, 0.55, 1.45);
    shoe.position.set(0, -0.78, 0.05);
    g.add(leg, shoe);
    return g;
  };
  const legL = makeLeg(-0.12);
  const legR = makeLeg(0.12);
  body.add(legL, legR);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.74, 14), coatMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.36), shirtMat);
  shirt.position.set(0, 1.28, 0.07);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.036, 8, 16), goldMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.62;
  body.add(torso, shirt, collar);

  const makeArm = (xOff: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(xOff, 1.56, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.62, 10), coatMat);
    arm.position.y = -0.29;
    arm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), skinMat);
    hand.position.y = -0.6;
    g.add(arm, hand);
    return g;
  };
  const armL = makeArm(-0.29);
  const armR = makeArm(0.29);
  body.add(armL, armR);

  // Glowing 3D proposal ring (gold band + sparkling diamond + soft light) — visible ONLY during proposal!
  const ringGroup = new THREE.Group();
  const ringBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.085, 0.018, 10, 24),
    new THREE.MeshStandardMaterial({ color: '#ffd97a', emissive: '#e0a538', emissiveIntensity: 0.9, metalness: 0.9, roughness: 0.15 }),
  );
  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.055, 0),
    new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff4d8', emissiveIntensity: 2.8, roughness: 0.05 }),
  );
  diamond.position.y = 0.095;
  const ringGlow = new THREE.PointLight('#fff0c2', 2.4, 6, 1.5);
  ringGlow.position.y = 0.12;
  ringGroup.add(ringBand, diamond, ringGlow);
  ringGroup.position.set(0, -0.66, 0.08);
  ringGroup.rotation.x = Math.PI * 0.2;
  ringGroup.visible = false;
  armR.add(ringGroup);

  const head = new THREE.Group();
  head.position.set(0, 1.92, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 18), skinMat);
  skull.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.236, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.set(0, 0.04, -0.02);
  hair.rotation.x = -0.16;
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#1b1117' });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 8), eyeMat);
  eyeL.position.set(-0.07, -0.01, 0.195);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.07;
  head.add(skull, hair, eyeL, eyeR);
  body.add(head);

  const haloLight = new THREE.PointLight('#ffe0be', 1.5, 8.5, 1.5);
  haloLight.position.set(0, 2.1, 0.4);
  root.add(haloLight);

  let walkPhase = 0;

  const update = (dt: number, time: number, speed: number, grounded: boolean, _vy: number, pose: CharacterPose = 'none') => {
    const moving = Math.min(speed / 5.5, 1.4);
    walkPhase += dt * (2.6 + moving * 7.8);

    let bodyY = 0;
    let bodyRotX = 0;
    let headRotX = 0;
    let legLX = 0;
    let legRX = 0;
    let armLX = 0;
    let armRX = 0;
    let armLZ = -0.08;
    let armRZ = 0.08;

    if (pose === 'sit') {
      bodyY = -0.36;
      legLX = -1.35;
      legRX = -1.35;
      armLX = -0.32;
      armRX = -0.32;
    } else if (pose === 'hug') {
      bodyRotX = 0.1;
      armLX = -1.25;
      armRX = -1.25;
      armLZ = 0.34;
      armRZ = -0.34;
    } else if (pose === 'kiss') {
      bodyRotX = 0.14;
      headRotX = 0.1;
      armLX = -0.88;
      armRX = -0.88;
      armLZ = 0.2;
      armRZ = -0.2;
    } else if (pose === 'kneel-propose') {
      // Realistic one-knee proposal pose presenting the glowing ring forward!
      bodyY = -0.34;
      bodyRotX = 0.08;
      headRotX = -0.18;
      legLX = -1.25; // front knee bent supporting upright
      legRX = 0.85;  // back knee lowered gently behind
      armRX = -1.42; // right arm extended forward with ring
      armRZ = -0.14;
      armLX = -0.55;
      armLZ = 0.2;
    } else if (pose === 'hold-hands-r') {
      armRX = -0.28;
      armRZ = 0.56;
    } else if (pose === 'hold-hands-l') {
      armLX = -0.28;
      armLZ = -0.56;
    }

    if (pose !== 'sit' && moving > 0.05 && grounded) {
      const swing = Math.sin(walkPhase) * 0.52 * Math.min(moving, 1);
      legLX = swing;
      legRX = -swing;
      if (pose === 'none') {
        armLX = -swing * 0.56;
        armRX = swing * 0.56;
      }
      bodyY += Math.abs(Math.sin(walkPhase)) * 0.045 * Math.min(moving, 1);
    } else if (!grounded && pose === 'none') {
      legLX = 0.18;
      legRX = -0.18;
      armLZ = -0.28;
      armRZ = 0.28;
    } else {
      bodyY += Math.sin(time * 1.9 + 0.7) * 0.014;
    }

    const lerp = Math.min(1, dt * 8);
    ringGroup.visible = pose === 'kneel-propose';
    if (ringGroup.visible) {
      ringBand.rotation.y = time * 1.4;
      diamond.scale.setScalar(1 + Math.sin(time * 5.2) * 0.18);
    }
    body.position.y = THREE.MathUtils.lerp(body.position.y, bodyY, lerp);
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, bodyRotX, lerp);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, headRotX, lerp);
    legL.rotation.x = THREE.MathUtils.lerp(legL.rotation.x, legLX, lerp);
    legR.rotation.x = THREE.MathUtils.lerp(legR.rotation.x, legRX, lerp);
    armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, armLX, lerp);
    armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, armRX, lerp);
    armL.rotation.z = THREE.MathUtils.lerp(armL.rotation.z, armLZ, lerp);
    armR.rotation.z = THREE.MathUtils.lerp(armR.rotation.z, armRZ, lerp);
  };

  return { root, body, head, armL, armR, legL, legR, haloLight, update };
}

export function createCompanionOrb(): {
  group: THREE.Group;
  update: (dt: number, time: number, targetPos: THREE.Vector3, guideHint?: THREE.Vector3) => void;
} {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 14, 14),
    new THREE.MeshBasicMaterial({ color: '#fff3da' }),
  );
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowSpriteTexture('#fff8eb', 'rgba(255,190,140,0)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.78,
    }),
  );
  sprite.scale.set(1.0, 1.0, 1);
  const light = new THREE.PointLight('#ffe0b5', 1.1, 6, 1.8);
  group.add(core, sprite, light);

  const desired = new THREE.Vector3();
  const update = (dt: number, time: number, targetPos: THREE.Vector3, guideHint?: THREE.Vector3) => {
    desired.set(
      targetPos.x + Math.cos(time * 0.85) * 0.9 - 0.8,
      targetPos.y + 2.35 + Math.sin(time * 2.1) * 0.14,
      targetPos.z + Math.sin(time * 0.85) * 0.65,
    );
    if (guideHint) {
      const dir = new THREE.Vector3().subVectors(guideHint, targetPos);
      if (dir.length() > 3.5) {
        dir.normalize().multiplyScalar(1.4);
        desired.add(dir);
      }
    }
    group.position.lerp(desired, Math.min(1, dt * 3.0));
  };

  return { group, update };
}
