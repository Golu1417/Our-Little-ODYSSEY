import * as THREE from 'three';

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

// Soft radial glow sprite for fireflies, sun motes, orbs, sparks
export function createGlowSpriteTexture(innerColor = '#fff6e8', outerColor = 'rgba(255,190,170,0)'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.28, 'rgba(255, 224, 210, 0.8)');
  g.addColorStop(0.6, 'rgba(246, 164, 189, 0.25)');
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// Soft heart particle sprite
export function createHeartSpriteTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.save();
  ctx.translate(64, 68);
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.bezierCurveTo(-46, 2, -52, -38, -22, -46);
  ctx.bezierCurveTo(-8, -50, 0, -34, 0, -26);
  ctx.bezierCurveTo(0, -34, 8, -50, 22, -46);
  ctx.bezierCurveTo(52, -38, 46, 2, 0, 34);
  ctx.closePath();
  const g = ctx.createRadialGradient(0, -10, 4, 0, -4, 52);
  g.addColorStop(0, '#fff0f5');
  g.addColorStop(0.45, '#ffa6c4');
  g.addColorStop(1, 'rgba(255, 130, 180, 0)');
  ctx.fillStyle = g;
  ctx.shadowColor = '#ff85b3';
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

// Cherry blossom petal texture
export function createPetalTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.save();
  ctx.translate(32, 32);
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.bezierCurveTo(18, -16, 22, 10, 0, 24);
  ctx.bezierCurveTo(-22, 10, -18, -16, 0, -24);
  const g = ctx.createLinearGradient(0, -24, 0, 24);
  g.addColorStop(0, '#fff0f4');
  g.addColorStop(0.6, '#ffc2d6');
  g.addColorStop(1, '#f48fb1');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  return new THREE.CanvasTexture(c);
}

// Lush stylized meadow grass texture
export function createGrassTexture(baseHex = '#567c4f', tipHex = '#7da565', repeat = 10): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 4 + Math.random() * 14;
    ctx.fillStyle = Math.random() > 0.5 ? `${tipHex}28` : 'rgba(25,42,24,0.12)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.strokeStyle = Math.random() > 0.4 ? `${tipHex}55` : 'rgba(255,245,210,0.08)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y - 4 - Math.random() * 6);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Cobblestone / plaza texture
export function createCobbleTexture(wet = false, repeat = 8): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = wet ? '#252936' : '#4a434c';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 6;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw / 2);
    for (let col = -1; col <= cols; col++) {
      const shade = wet ? 45 + Math.floor(Math.random() * 34) : 82 + Math.floor(Math.random() * 44);
      const warm = wet ? 6 : 14;
      ctx.fillStyle = `rgb(${shade + warm},${shade + (wet ? 10 : 4)},${shade + (wet ? 24 : 8)})`;
      ctx.beginPath();
      ctx.roundRect(col * cw + off + 2, r * rh + 2, cw - 4, rh - 4, 6);
      ctx.fill();
      if (wet && Math.random() > 0.65) {
        ctx.fillStyle = 'rgba(190, 210, 255, 0.14)';
        ctx.fillRect(col * cw + off + 5, r * rh + 4, cw - 12, 5);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Warm wood planks texture
export function createWoodTexture(base = '#7a523c', repeat = 3): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  const planks = 6;
  const ph = 256 / planks;
  for (let i = 0; i < planks; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,190,0.08)' : 'rgba(20,10,5,0.12)';
    ctx.fillRect(0, i * ph + 1, 256, ph - 2);
    ctx.fillStyle = 'rgba(20,10,5,0.35)';
    ctx.fillRect(0, i * ph, 256, 2);
    for (let g = 0; g < 18; g++) {
      ctx.strokeStyle = 'rgba(255,215,180,0.05)';
      ctx.beginPath();
      const y = i * ph + Math.random() * ph;
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + (Math.random() - 0.5) * 4);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Subtle sky dome vertical gradient + optional nebula stars
export function createSkyDomeMaterial(
  topColor: string,
  midColor: string,
  horizonColor: string,
  sunDir: THREE.Vector3,
  sunColor: string,
  stars = 0,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(topColor) },
      uMid: { value: new THREE.Color(midColor) },
      uHorizon: { value: new THREE.Color(horizonColor) },
      uSunDir: { value: sunDir.clone().normalize() },
      uSunColor: { value: new THREE.Color(sunColor) },
      uStars: { value: stars },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uStars;
      uniform float uTime;
      varying vec3 vWorldPos;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.42, 0.68, h));
        col = mix(col, uTop, smoothstep(0.62, 0.98, h));

        // Soft glowing sun/moon halo
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 8.0) * 0.35;
        col += uSunColor * pow(sunAmt, 120.0) * 0.9;

        // Soft aurora glow for night sky
        if (uStars > 0.2 && d.y > 0.08) {
          float wave = sin(d.x * 5.0 + uTime * 0.25) * cos(d.z * 4.0 - uTime * 0.18);
          float band = smoothstep(0.1, 0.45, d.y) * smoothstep(0.85, 0.2, d.y) * max(wave * 0.5 + 0.35, 0.0);
          col += vec3(0.46, 0.28, 0.78) * band * 0.18 * uStars;
          col += vec3(0.95, 0.48, 0.68) * band * 0.11 * uStars * sin(d.x * 3.0 + 1.2 + uTime * 0.15);

          vec3 cell = floor(d * 180.0);
          float n = hash(cell);
          if (n > 0.992) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.2 + n * 400.0);
            col += vec3(1.0, 0.94, 0.98) * twinkle * smoothstep(0.08, 0.35, d.y) * uStars;
          }
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// Create a crisp framed 3D photograph mesh honoring its natural aspect ratio!
export function createFramedPhotoMesh(
  photoUrl: string,
  aspect: number,
  options?: { frameColor?: string; style?: 'floating' | 'easel' | 'polaroid'; maxH?: number; maxW?: number },
): { group: THREE.Group; glowRing: THREE.Mesh; texture: THREE.Texture } {
  const maxH = options?.maxH ?? 2.3;
  const maxW = options?.maxW ?? 2.2;
  let w = maxH * aspect;
  let h = maxH;
  if (w > maxW) {
    w = maxW;
    h = maxW / aspect;
  }

  const group = new THREE.Group();
  const style = options?.style ?? 'floating';
  const pad = style === 'polaroid' ? 0.12 : 0.11;
  const padBottom = style === 'polaroid' ? 0.38 : 0.14;

  // Frame backing
  const frameGeo = new THREE.BoxGeometry(w + pad * 2, h + pad + padBottom, 0.09);
  const frameMat = new THREE.MeshStandardMaterial({
    color: style === 'polaroid' ? '#fbf5ef' : options?.frameColor ?? '#f2cfa0',
    roughness: style === 'polaroid' ? 0.65 : 0.28,
    metalness: style === 'polaroid' ? 0.04 : 0.65,
    emissive: style === 'polaroid' ? '#2c1f24' : '#4a321d',
    emissiveIntensity: 0.18,
  });
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.castShadow = true;
  frame.receiveShadow = true;
  group.add(frame);

  // Subtle decorative glow border behind frame
  const glowGeo = new THREE.PlaneGeometry(w + pad * 2.8, h + pad + padBottom + 0.18);
  const glowMat = new THREE.MeshBasicMaterial({
    color: '#ffd0c4',
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowRing = new THREE.Mesh(glowGeo, glowMat);
  glowRing.position.z = -0.06;
  group.add(glowRing);

  // Photo texture
  const loader = new THREE.TextureLoader();
  const texture = loader.load(photoUrl);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;

  const photoMat = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.55,
    metalness: 0.0,
    emissive: '#ffffff',
    emissiveMap: texture,
    emissiveIntensity: 0.14,
  });
  const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat);
  photoPlane.position.set(0, (padBottom - pad) * 0.45, 0.052);
  group.add(photoPlane);

  // Mirror back photo plane so floating frames look pretty from either angle
  const backPlane = photoPlane.clone();
  backPlane.rotation.y = Math.PI;
  backPlane.position.z = -0.052;
  group.add(backPlane);

  // Small golden heart medallion on top of frame
  const gemGeo = new THREE.OctahedronGeometry(0.11, 0);
  const gemMat = new THREE.MeshStandardMaterial({
    color: '#ffb7cc',
    emissive: '#ff8fb8',
    emissiveIntensity: 1.4,
    roughness: 0.15,
    metalness: 0.2,
  });
  const gem = new THREE.Mesh(gemGeo, gemMat);
  gem.position.set(0, h / 2 + pad + 0.14, 0);
  group.add(gem);

  if (style === 'easel') {
    const legMat = new THREE.MeshStandardMaterial({ color: '#5c3d2e', roughness: 0.72 });
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.2, 8), legMat);
    legL.position.set(-w * 0.35, -h * 0.48, -0.15);
    legL.rotation.z = 0.08;
    const legR = legL.clone();
    legR.position.x = w * 0.35;
    legR.rotation.z = -0.08;
    const legB = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.35, 8), legMat);
    legB.position.set(0, -h * 0.48, -0.62);
    legB.rotation.x = 0.35;
    group.add(legL, legR, legB);
  }

  return { group, glowRing, texture };
}

// Create a sculpted 3D heart geometry for the finale sanctuary & floating decorations
export function createHeartGeometry(scale = 1, depth = 0.6): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const x = 0;
  const y = 0;
  shape.moveTo(x, y + 0.35);
  shape.bezierCurveTo(x, y + 0.35, x - 0.1, y + 0.6, x - 0.5, y + 0.6);
  shape.bezierCurveTo(x - 1.1, y + 0.6, x - 1.1, y - 0.1, x - 1.1, y - 0.1);
  shape.bezierCurveTo(x - 1.1, y - 0.55, x - 0.6, y - 0.95, x, y - 1.35);
  shape.bezierCurveTo(x + 0.6, y - 0.95, x + 1.1, y - 0.55, x + 1.1, y - 0.1);
  shape.bezierCurveTo(x + 1.1, y - 0.1, x + 1.1, y + 0.6, x + 0.5, y + 0.6);
  shape.bezierCurveTo(x + 0.1, y + 0.6, x, y + 0.35, x, y + 0.35);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 2,
    bevelSize: 0.12,
    bevelThickness: 0.14,
  });
  geo.center();
  geo.scale(scale, scale, scale);
  return geo;
}

// Global registry of animated flowing water shaders updated smoothly every frame
const activeWaterMaterials = new Set<THREE.ShaderMaterial>();

export function updateWaterMaterials(time: number): void {
  activeWaterMaterials.forEach((mat) => {
    if (mat.uniforms?.uTime) mat.uniforms.uTime.value = time;
  });
}

// Animated GLSL flowing water surface (directional flow, layered ripples, shimmer, soft foam & reflections!)
export function createWaterPlane(
  size = 80,
  color = '#2f5f7d',
  opacity = 0.84,
  opts?: { width?: number; depth?: number; flowX?: number; flowZ?: number; speed?: number; deepColor?: string; highlightColor?: string },
): THREE.Mesh {
  const w = opts?.width ?? size;
  const d = opts?.depth ?? size;
  const geo = new THREE.PlaneGeometry(w, d, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const baseCol = new THREE.Color(color);
  const deepCol = opts?.deepColor ? new THREE.Color(opts.deepColor) : baseCol.clone().multiplyScalar(0.58);
  const hiCol = opts?.highlightColor ? new THREE.Color(opts.highlightColor) : baseCol.clone().lerp(new THREE.Color('#fff4e8'), 0.62);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uBase: { value: baseCol },
      uDeep: { value: deepCol },
      uHighlight: { value: hiCol },
      uOpacity: { value: opacity },
      uFlowDir: { value: new THREE.Vector2(opts?.flowX ?? 1.0, opts?.flowZ ?? 0.22) },
      uSpeed: { value: opts?.speed ?? 0.85 },
      uScale: { value: new THREE.Vector2(w / 10, d / 10) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uBase;
      uniform vec3 uDeep;
      uniform vec3 uHighlight;
      uniform float uOpacity;
      uniform vec2 uFlowDir;
      uniform float uSpeed;
      uniform vec2 uScale;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float wave(vec2 p, float t) {
        float w = sin(p.x * 2.1 + t * 1.4) * cos(p.y * 1.8 - t * 1.1);
        w += sin((p.x + p.y) * 3.4 - t * 1.9) * 0.5;
        w += cos((p.x - p.y * 1.3) * 5.2 + t * 2.4) * 0.25;
        return w;
      }

      void main() {
        vec2 uv = vUv * uScale;
        float t = uTime * uSpeed;
        vec2 flow = normalize(uFlowDir) * t * 0.65;

        float n1 = wave(uv - flow, t);
        float n2 = wave(uv * 1.55 - flow * 1.35 + vec2(3.2, 1.7), -t * 0.8);
        float h = (n1 + n2) * 0.28 + 0.5;

        // Soft flowing streaks / surface caustics
        float streak = smoothstep(0.64, 0.92, sin((uv.y * 4.5) + n1 * 0.85 - t * 0.6) * 0.5 + 0.5);
        float glint = pow(clamp(h, 0.0, 1.0), 4.0) * 0.72 + streak * 0.18;

        // Subtle shimmer variation with depth feel
        vec3 col = mix(uDeep, uBase, smoothstep(0.15, 0.82, h));
        col = mix(col, uHighlight, clamp(glint, 0.0, 0.78));

        // Gentle soft bank foam along edges of narrow rivers
        float edgeFade = min(smoothstep(0.0, 0.08, vUv.y), smoothstep(1.0, 0.92, vUv.y));
        float bankFoam = (1.0 - edgeFade) * smoothstep(0.45, 0.8, h) * 0.4;
        col += vec3(0.95, 0.96, 1.0) * bankFoam;

        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });

  activeWaterMaterials.add(mat);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.onBeforeRender = () => {}; // keeps shader alive cleanly
  return mesh;
}
