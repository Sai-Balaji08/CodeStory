import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp01, sampleAtmosphere, sampleCameraPose } from '../utils/workspaceTheme3D';
import type { ThemePreset } from '../utils/themes';

interface Workspace3DSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
  isDark: boolean;
  themePreset?: ThemePreset;
  reducedMotion?: boolean;
}

const _dummy = new THREE.Object3D();

interface Disposables {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

function createStreakDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(256, 256, 248, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#2DD4BF';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(256, 256, 220, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 150, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.translate(256, 256);
      ctx.rotate(a);
      ctx.fillStyle = i < 3 ? '#34D399' : '#94A3B8';
      ctx.beginPath();
      ctx.arc(0, -190, i < 3 ? 11 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STREAK', 256, 315);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAstrolabeGroup(): {
  group: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  coreGroup: THREE.Group;
  pearls: THREE.Mesh[];
  disposables: Disposables;
} {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const pearls: THREE.Mesh[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85, metalness: 0.08 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.62, metalness: 0.1 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.24, metalness: 0.86 });
  const tealGlowMat = new THREE.MeshStandardMaterial({
    color: '#2DD4BF',
    emissive: '#0D9488',
    emissiveIntensity: 1.05,
    roughness: 0.22,
    metalness: 0.3,
  });
  const pearlMat = new THREE.MeshStandardMaterial({
    color: '#A78BFA',
    emissive: '#6366F1',
    emissiveIntensity: 0.65,
    roughness: 0.28,
    metalness: 0.45,
  });
  materials.push(stoneMat, marbleMat, brassMat, tealGlowMat, pearlMat);

  const plinth1Geo = new THREE.CylinderGeometry(3.1, 3.6, 0.48, 28);
  const plinth2Geo = new THREE.CylinderGeometry(2.2, 2.55, 0.42, 28);
  const postGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.35, 16);
  const outerGeo = new THREE.TorusGeometry(2.1, 0.12, 16, 48);
  const innerGeo = new THREE.TorusGeometry(1.48, 0.09, 14, 42);
  const meridianGeo = new THREE.TorusGeometry(2.38, 0.075, 12, 48, Math.PI * 1.25);
  const coreGeo = new THREE.OctahedronGeometry(0.56, 0);
  const pearlGeo = new THREE.SphereGeometry(0.18, 14, 14);
  geometries.push(plinth1Geo, plinth2Geo, postGeo, outerGeo, innerGeo, meridianGeo, coreGeo, pearlGeo);

  const p1 = new THREE.Mesh(plinth1Geo, stoneMat);
  p1.position.y = -0.24;
  p1.receiveShadow = true;
  const p2 = new THREE.Mesh(plinth2Geo, marbleMat);
  p2.position.y = 0.21;
  p2.receiveShadow = true;
  const post = new THREE.Mesh(postGeo, brassMat);
  post.position.y = 0.92;

  const meridian = new THREE.Mesh(meridianGeo, brassMat);
  meridian.position.y = 3.1;
  meridian.rotation.z = -Math.PI * 0.12;

  const outerRing = new THREE.Mesh(outerGeo, brassMat);
  outerRing.position.y = 3.1;
  const innerRing = new THREE.Mesh(innerGeo, brassMat);
  innerRing.position.y = 3.1;
  innerRing.rotation.x = Math.PI / 3;

  const coreGroup = new THREE.Group();
  coreGroup.position.y = 3.1;
  const gem = new THREE.Mesh(coreGeo, tealGlowMat);
  gem.scale.set(0.9, 1.28, 0.9);
  coreGroup.add(gem);

  for (let i = 0; i < 4; i += 1) {
    const pearl = new THREE.Mesh(pearlGeo, pearlMat);
    const a = (i / 4) * Math.PI * 2;
    pearl.position.set(Math.cos(a) * 2.75, 3.1 + Math.sin(a * 2) * 0.4, Math.sin(a) * 2.1);
    group.add(pearl);
    pearls.push(pearl);
  }

  group.add(p1, p2, post, meridian, outerRing, innerRing, coreGroup);
  return { group, outerRing, innerRing, coreGroup, pearls, disposables: { geometries, materials, textures } };
}

function createAuroraPrismsGroup(): {
  group: THREE.Group;
  prisms: THREE.Mesh[];
  ring: THREE.Mesh;
  disposables: Disposables;
} {
  const group = new THREE.Group();
  const prisms: THREE.Mesh[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const baseMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.82, metalness: 0.16 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.32, metalness: 0.72 });
  materials.push(baseMat, rimMat);

  const daisGeo = new THREE.CylinderGeometry(3.4, 3.8, 0.45, 6);
  const ringGeo = new THREE.TorusGeometry(2.65, 0.08, 12, 48);
  const prismGeo = new THREE.CylinderGeometry(0.42, 0.56, 3.2, 6);
  geometries.push(daisGeo, ringGeo, prismGeo);

  const dais = new THREE.Mesh(daisGeo, baseMat);
  dais.position.y = -0.2;
  dais.receiveShadow = true;

  const ring = new THREE.Mesh(ringGeo, rimMat);
  ring.rotation.x = Math.PI / 2.25;
  ring.position.y = 2.4;

  const prismColors = ['#14B8A6', '#6366F1', '#38BDF8', '#10B981', '#8B5CF6', '#F59E0B'];
  prismColors.forEach((hex, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.28,
      roughness: 0.25,
      metalness: 0.4,
    });
    materials.push(mat);
    const mesh = new THREE.Mesh(prismGeo, mat);
    const angle = (idx / prismColors.length) * Math.PI * 2;
    const hScale = 0.65 + (idx % 3) * 0.26;
    mesh.scale.set(1, hScale, 1);
    mesh.position.set(Math.cos(angle) * 2.05, 1.55 * hScale, Math.sin(angle) * 1.55);
    mesh.rotation.z = Math.cos(angle) * 0.14;
    mesh.castShadow = true;
    group.add(mesh);
    prisms.push(mesh);
  });

  group.add(dais, ring);
  return { group, prisms, ring, disposables: { geometries, materials, textures } };
}

function createSundialGroup(maxAnisotropy: number): {
  group: THREE.Group;
  dayOrbs: THREE.Mesh[];
  gnomon: THREE.Mesh;
  disposables: Disposables;
} {
  const group = new THREE.Group();
  const dayOrbs: THREE.Mesh[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const dialTex = createStreakDialTexture(maxAnisotropy);
  textures.push(dialTex);

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.84, metalness: 0.08 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.24, metalness: 0.85 });
  const dialMat = new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.4, metalness: 0.18 });
  const gnomonMat = new THREE.MeshStandardMaterial({
    color: '#34D399',
    emissive: '#059669',
    emissiveIntensity: 0.85,
    roughness: 0.22,
    metalness: 0.55,
  });
  materials.push(stoneMat, bezelMat, dialMat, gnomonMat);

  const baseGeo = new THREE.CylinderGeometry(3.3, 3.6, 0.52, 28);
  const rimGeo = new THREE.TorusGeometry(2.35, 0.15, 16, 48);
  const faceGeo = new THREE.CircleGeometry(2.28, 48);
  const gnomonGeo = new THREE.ConeGeometry(0.28, 2.8, 4);
  const orbGeo = new THREE.SphereGeometry(0.26, 16, 16);
  geometries.push(baseGeo, rimGeo, faceGeo, gnomonGeo, orbGeo);

  const base = new THREE.Mesh(baseGeo, stoneMat);
  base.position.y = -0.22;
  base.receiveShadow = true;

  const bezel = new THREE.Mesh(rimGeo, bezelMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.y = 0.08;

  const face = new THREE.Mesh(faceGeo, dialMat);
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.06;
  face.material.polygonOffset = true;
  face.material.polygonOffsetFactor = -1;
  face.material.polygonOffsetUnits = -1;

  const gnomon = new THREE.Mesh(gnomonGeo, gnomonMat);
  gnomon.position.set(0, 1.35, -0.2);
  gnomon.rotation.x = 0.36;

  for (let i = 0; i < 7; i += 1) {
    const active = i < 3;
    const oMat = new THREE.MeshStandardMaterial({
      color: active ? '#10B981' : '#94A3B8',
      emissive: active ? '#059669' : '#334155',
      emissiveIntensity: active ? 0.9 : 0.15,
      roughness: 0.28,
      metalness: 0.5,
    });
    materials.push(oMat);
    const orb = new THREE.Mesh(orbGeo, oMat);
    const angle = (i / 7) * Math.PI * 2;
    orb.position.set(Math.cos(angle) * 2.85, 2.0 + Math.sin(angle * 2) * 0.35, Math.sin(angle) * 2.2);
    group.add(orb);
    dayOrbs.push(orb);
  }

  group.add(base, bezel, face, gnomon);
  return { group, dayOrbs, gnomon, disposables: { geometries, materials, textures } };
}

function createStarlightObeliskGroup(): {
  group: THREE.Group;
  haloA: THREE.Mesh;
  haloB: THREE.Mesh;
  crystal: THREE.Mesh;
  disposables: Disposables;
} {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const slateMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.78, metalness: 0.22 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.26, metalness: 0.85 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: '#FDE68A',
    emissive: '#F59E0B',
    emissiveIntensity: 1.5,
    roughness: 0.18,
    metalness: 0.2,
  });
  const auroraMat = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: '#0284C7',
    emissiveIntensity: 0.8,
    roughness: 0.22,
    metalness: 0.4,
  });
  materials.push(slateMat, trimMat, crystalMat, auroraMat);

  const baseGeo = new THREE.CylinderGeometry(3.2, 3.6, 0.55, 8);
  const tier1Geo = new THREE.CylinderGeometry(1.05, 1.35, 2.2, 8);
  const tier2Geo = new THREE.CylinderGeometry(0.72, 1.0, 2.0, 8);
  const capGeo = new THREE.ConeGeometry(0.78, 1.25, 8);
  const crystalGeo = new THREE.OctahedronGeometry(0.68, 0);
  const haloGeo = new THREE.TorusGeometry(1.95, 0.06, 12, 48);
  geometries.push(baseGeo, tier1Geo, tier2Geo, capGeo, crystalGeo, haloGeo);

  const base = new THREE.Mesh(baseGeo, slateMat);
  base.position.y = -0.22;
  const t1 = new THREE.Mesh(tier1Geo, slateMat);
  t1.position.y = 1.15;
  t1.castShadow = true;
  const t2 = new THREE.Mesh(tier2Geo, slateMat);
  t2.position.y = 3.2;
  t2.castShadow = true;
  const cap = new THREE.Mesh(capGeo, trimMat);
  cap.position.y = 4.78;

  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.y = 5.95;
  crystal.scale.set(0.78, 1.3, 0.78);

  const haloA = new THREE.Mesh(haloGeo, auroraMat);
  haloA.position.y = 4.4;
  haloA.rotation.x = Math.PI / 2.8;
  const haloB = new THREE.Mesh(haloGeo, trimMat);
  haloB.position.y = 4.4;
  haloB.scale.setScalar(0.76);
  haloB.rotation.x = -Math.PI / 3.1;

  group.add(base, t1, t2, cap, crystal, haloA, haloB);
  return { group, haloA, haloB, crystal, disposables: { geometries, materials, textures } };
}

interface AuroraRibbonEntry {
  mesh: THREE.Mesh;
  baseY: Float32Array;
  baseZ: Float32Array;
  speed: number;
  amp: number;
  phase: number;
}

function createAuroraAlphaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, '#000000');
    grad.addColorStop(0.28, '#555555');
    grad.addColorStop(0.58, '#ffffff');
    grad.addColorStop(0.84, '#666666');
    grad.addColorStop(1.0, '#000000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createAuroraRibbons(): {
  group: THREE.Group;
  ribbons: AuroraRibbonEntry[];
  materials: THREE.MeshBasicMaterial[];
  disposables: Disposables;
} {
  const group = new THREE.Group();
  const ribbons: AuroraRibbonEntry[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.MeshBasicMaterial[] = [];
  const alphaTex = createAuroraAlphaTexture();

  const configs = [
    { color: '#2DD4BF', x: 0, y: 6.8, z: -18, width: 38, height: 6.2, speed: 0.9, amp: 0.85, phase: 0.0, rotY: 0.08, opacity: 0.42 },
    { color: '#818CF8', x: -2, y: 7.4, z: -46, width: 42, height: 6.8, speed: 0.72, amp: 1.0, phase: 1.7, rotY: -0.1, opacity: 0.38 },
    { color: '#38BDF8', x: 2, y: 6.6, z: -74, width: 40, height: 6.4, speed: 0.82, amp: 0.9, phase: 3.1, rotY: 0.06, opacity: 0.4 },
    { color: '#F472B6', x: 0, y: 8.2, z: -96, width: 44, height: 7.0, speed: 0.65, amp: 1.1, phase: 4.4, rotY: -0.05, opacity: 0.34 },
  ];

  for (const cfg of configs) {
    const geo = new THREE.PlaneGeometry(cfg.width, cfg.height, 36, 1);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const baseY = new Float32Array(pos.count);
    const baseZ = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i += 1) {
      const px = pos.getX(i);
      const arch = Math.sin((px / cfg.width + 0.5) * Math.PI) * 1.4;
      const waveZ = Math.sin(px * 0.24 + cfg.phase) * 2.2;
      pos.setY(i, pos.getY(i) + arch);
      pos.setZ(i, waveZ);
      baseY[i] = pos.getY(i);
      baseZ[i] = pos.getZ(i);
    }
    pos.needsUpdate = true;

    const mat = new THREE.MeshBasicMaterial({
      color: cfg.color,
      alphaMap: alphaTex,
      transparent: true,
      opacity: cfg.opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cfg.x, cfg.y, cfg.z);
    mesh.rotation.y = cfg.rotY;
    group.add(mesh);

    geometries.push(geo);
    materials.push(mat);
    ribbons.push({ mesh, baseY, baseZ, speed: cfg.speed, amp: cfg.amp, phase: cfg.phase });
  }

  return { group, ribbons, materials, disposables: { geometries, materials, textures: [alphaTex] } };
}

function createCelestialArch(colorHex: string, accentHex: string): {
  group: THREE.Group;
  outer: THREE.Mesh;
  inner: THREE.Mesh;
  disposables: Disposables;
} {
  const group = new THREE.Group();
  const outerGeo = new THREE.TorusGeometry(6.8, 0.14, 14, 72);
  const innerGeo = new THREE.TorusGeometry(5.6, 0.06, 12, 64);
  const outerMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.72,
    roughness: 0.25,
    metalness: 0.55,
    transparent: true,
    opacity: 0.72,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.65,
    transparent: true,
    opacity: 0.58,
  });
  const outer = new THREE.Mesh(outerGeo, outerMat);
  outer.position.y = 3.0;
  const inner = new THREE.Mesh(innerGeo, innerMat);
  inner.position.y = 3.0;
  group.add(outer, inner);
  return {
    group,
    outer,
    inner,
    disposables: { geometries: [outerGeo, innerGeo], materials: [outerMat, innerMat], textures: [] },
  };
}

export function Workspace3DScene({
  scrollProgressRef,
  isDark,
  themePreset,
  reducedMotion = false,
}: Workspace3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const isDarkRef = useRef(isDark);
  const presetRef = useRef<ThemePreset | undefined>(themePreset);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    presetRef.current = themePreset;
  }, [themePreset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const initialAtmo = sampleAtmosphere(scrollProgressRef.current, isDarkRef.current);

    const scene = new THREE.Scene();
    const bgTarget = new THREE.Color();
    const rimTarget = new THREE.Color();
    scene.background = new THREE.Color().setRGB(
      initialAtmo.rgb[0],
      initialAtmo.rgb[1],
      initialAtmo.rgb[2],
      THREE.SRGBColorSpace,
    );
    scene.fog = new THREE.FogExp2(initialAtmo.hex, initialAtmo.fogDensity);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      44,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      160,
    );

    const hemiLight = new THREE.HemisphereLight('#DBEAFE', '#64748B', initialAtmo.hemiIntensity);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF7ED', initialAtmo.keyIntensity);
    keyLight.position.set(-7, 13, 10);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#2DD4BF', 0.9);
    rimLight.position.set(10, 6, -18);
    scene.add(rimLight);

    // Sweeping animated 3D aurora ribbons across the upper sky corridor
    const aurora = createAuroraRibbons();
    scene.add(aurora.group);

    // Glowing celestial portal rings the camera flies through as the user scrolls
    const arch1 = createCelestialArch('#6366F1', '#2DD4BF');
    arch1.group.position.set(0, 0.2, -14.0);
    scene.add(arch1.group);

    const arch2 = createCelestialArch('#14B8A6', '#38BDF8');
    arch2.group.position.set(0, 0.4, -42.0);
    scene.add(arch2.group);

    const arch3 = createCelestialArch('#A78BFA', '#F59E0B');
    arch3.group.position.set(0, 0.5, -70.0);
    scene.add(arch3.group);

    // 4 Aurora Observatory monuments framed along the journey: Astrolabe right in the open Hero window
    const astrolabe = createAstrolabeGroup();
    astrolabe.group.position.set(3.15, -0.35, -0.5);
    astrolabe.group.scale.setScalar(1.12);
    scene.add(astrolabe.group);

    const prisms = createAuroraPrismsGroup();
    prisms.group.position.set(-5.1, -0.3, -29.0);
    prisms.group.scale.setScalar(1.18);
    scene.add(prisms.group);

    const sundial = createSundialGroup(maxAnisotropy);
    sundial.group.position.set(5.1, -0.3, -57.0);
    sundial.group.scale.setScalar(1.14);
    scene.add(sundial.group);

    const obelisk = createStarlightObeliskGroup();
    obelisk.group.position.set(-4.8, -0.45, -84.0);
    obelisk.group.scale.setScalar(1.12);
    scene.add(obelisk.group);

    // Instanced sparkling aurora stardust diamonds spread through the full view
    const MOTE_COUNT = 120;
    const moteGeo = new THREE.OctahedronGeometry(0.12, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: '#E0F2FE',
      emissive: '#2DD4BF',
      emissiveIntensity: 1.15,
      roughness: 0.2,
    });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT);
    const moteSeeds = Array.from({ length: MOTE_COUNT }, (_, i) => ({
      x: ((i * 73) % 180) / 10 - 9,
      y: 0.2 + ((i * 47) % 82) / 10,
      z: 7 - (i / MOTE_COUNT) * 102,
      phase: i * 0.68,
      scale: 0.65 + ((i * 29) % 9) * 0.1,
    }));
    moteSeeds.forEach((s, i) => {
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      motes.setMatrixAt(i, _dummy.matrix);
    });
    motes.computeBoundingSphere();
    motes.frustumCulled = false;
    scene.add(motes);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleContextLost = (e: Event) => e.preventDefault();
    const handleContextRestored = () => {
      renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Subtle pointer parallax so the 3D observatory responds gently to mouse movement
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    const handlePointerMove = (e: MouseEvent) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      pointerTarget.x = (e.clientX / w - 0.5) * 2;
      pointerTarget.y = (e.clientY / h - 0.5) * 2;
    };
    window.addEventListener('mousemove', handlePointerMove, { passive: true });

    let frameId = 0;
    let disposed = false;
    let smoothProgress = clamp01(scrollProgressRef.current);
    let lastTimeMs = performance.now();
    const startTimeMs = lastTimeMs;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const nowMs = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
      lastTimeMs = nowMs;
      const elapsed = (nowMs - startTimeMs) / 1000;

      const targetProgress = clamp01(scrollProgressRef.current);
      smoothProgress = reducedMotion
        ? targetProgress
        : THREE.MathUtils.damp(smoothProgress, targetProgress, 6.5, dt);

      pointerSmooth.x = reducedMotion ? 0 : THREE.MathUtils.damp(pointerSmooth.x, pointerTarget.x, 4.5, dt);
      pointerSmooth.y = reducedMotion ? 0 : THREE.MathUtils.damp(pointerSmooth.y, pointerTarget.y, 4.5, dt);

      const pose = sampleCameraPose(smoothProgress);
      const isNarrow = (container?.clientWidth || window.innerWidth) < 1024;
      const mobileCenterShift = isNarrow ? 1.55 * (1 - Math.min(1, smoothProgress * 3.5)) : 0;
      camera.position.set(
        pose.pos[0] + pointerSmooth.x * 0.6 + mobileCenterShift,
        pose.pos[1] - pointerSmooth.y * 0.32,
        pose.pos[2] + (isNarrow ? 1.4 : 0),
      );
      camera.lookAt(
        pose.look[0] + pointerSmooth.x * 0.25 + mobileCenterShift * 0.6,
        pose.look[1] - pointerSmooth.y * 0.14,
        pose.look[2],
      );

      const activePreset = presetRef.current;
      const atmo = sampleAtmosphere(smoothProgress, isDarkRef.current, activePreset?.skyStops);
      const bgColor = scene.background as THREE.Color;
      bgTarget.setRGB(atmo.rgb[0], atmo.rgb[1], atmo.rgb[2], THREE.SRGBColorSpace);
      const colorStep = isSoftwareGl ? 1 : Math.min(1, 1 - Math.exp(-12 * dt));
      bgColor.lerp(bgTarget, colorStep);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(bgColor);
        scene.fog.density = isSoftwareGl
          ? atmo.fogDensity
          : THREE.MathUtils.damp(scene.fog.density, atmo.fogDensity, 10, dt);
      }
      keyLight.intensity = isSoftwareGl
        ? atmo.keyIntensity
        : THREE.MathUtils.damp(keyLight.intensity, atmo.keyIntensity, 10, dt);
      hemiLight.intensity = isSoftwareGl
        ? atmo.hemiIntensity
        : THREE.MathUtils.damp(hemiLight.intensity, atmo.hemiIntensity, 10, dt);
      rimTarget.setRGB(atmo.rimRgb[0], atmo.rimRgb[1], atmo.rimRgb[2], THREE.SRGBColorSpace);
      rimLight.color.lerp(rimTarget, colorStep);

      // Adjust aurora curtain color & intensity to active theme preset
      const targetRibbonOpacity = isDarkRef.current ? 0.46 : 0.32;
      for (let r = 0; r < aurora.materials.length; r += 1) {
        const mat = aurora.materials[r];
        mat.blending = isDarkRef.current ? THREE.AdditiveBlending : THREE.NormalBlending;
        mat.opacity = targetRibbonOpacity * (r === 3 ? 0.82 : 1);
        const targetHex = activePreset?.ribbonColors[r];
        if (targetHex) {
          rimTarget.set(targetHex);
          mat.color.lerp(rimTarget, colorStep);
        }
      }

      if (activePreset) {
        rimTarget.set(activePreset.archColors[0]);
        for (const a of [arch1, arch2, arch3]) {
          const oMat = a.outer.material as THREE.MeshStandardMaterial;
          oMat.color.lerp(rimTarget, colorStep);
          oMat.emissive.lerp(rimTarget, colorStep);
        }
        rimTarget.set(activePreset.archColors[1]);
        for (const a of [arch1, arch2, arch3]) {
          const iMat = a.inner.material as THREE.MeshStandardMaterial;
          iMat.color.lerp(rimTarget, colorStep);
          iMat.emissive.lerp(rimTarget, colorStep);
        }
      }

      const motionMul = reducedMotion ? 0 : 1;

      if (!reducedMotion) {
        for (const rib of aurora.ribbons) {
          const posAttr = rib.mesh.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < posAttr.count; i += 1) {
            const px = posAttr.getX(i);
            const wave = Math.sin(elapsed * rib.speed + px * 0.22 + rib.phase) * rib.amp;
            posAttr.setY(i, rib.baseY[i] + wave * 0.55);
            posAttr.setZ(i, rib.baseZ[i] + wave);
          }
          posAttr.needsUpdate = true;
        }
      }

      arch1.outer.rotation.z = elapsed * 0.16 * motionMul + smoothProgress * 1.4;
      arch1.inner.rotation.z = -elapsed * 0.22 * motionMul - smoothProgress * 2.1;
      arch2.outer.rotation.z = -elapsed * 0.14 * motionMul + smoothProgress * 1.8;
      arch2.inner.rotation.z = elapsed * 0.2 * motionMul - smoothProgress * 1.5;
      arch3.outer.rotation.z = elapsed * 0.18 * motionMul + smoothProgress * 2.0;
      arch3.inner.rotation.z = -elapsed * 0.26 * motionMul - smoothProgress * 2.4;

      astrolabe.outerRing.rotation.y = elapsed * 0.48 * motionMul + smoothProgress * Math.PI * 1.8;
      astrolabe.outerRing.rotation.x = 0.22 + Math.sin(elapsed * 0.6) * 0.2 * motionMul;
      astrolabe.innerRing.rotation.z = -elapsed * 0.72 * motionMul - smoothProgress * Math.PI * 2.4;
      astrolabe.coreGroup.rotation.y = elapsed * 1.15 * motionMul;
      astrolabe.coreGroup.position.y = 3.1 + Math.sin(elapsed * 1.8) * 0.2 * motionMul;
      astrolabe.pearls.forEach((p, i) => {
        const a = (i / 4) * Math.PI * 2 + elapsed * 0.62 * motionMul + smoothProgress * 2.4;
        p.position.set(Math.cos(a) * 2.75, 3.1 + Math.sin(a * 2) * 0.48, Math.sin(a) * 2.1);
      });

      prisms.ring.rotation.z = elapsed * 0.45 * motionMul + smoothProgress * 2.4;
      prisms.prisms.forEach((mesh, i) => {
        const baseScale = 0.65 + (i % 3) * 0.26;
        mesh.position.y = 1.55 * baseScale + Math.sin(elapsed * 1.5 + i * 1.1) * 0.26 * motionMul;
        mesh.rotation.y = elapsed * 0.42 * motionMul + smoothProgress * 1.8;
      });

      sundial.dayOrbs.forEach((orb, i) => {
        const a = (i / 7) * Math.PI * 2 + elapsed * 0.42 * motionMul + smoothProgress * 2.2;
        orb.position.set(Math.cos(a) * 2.85, 2.0 + Math.sin(a * 2) * 0.42, Math.sin(a) * 2.2);
      });
      sundial.gnomon.rotation.y = smoothProgress * Math.PI * 1.2 + elapsed * 0.15 * motionMul;

      obelisk.haloA.rotation.z = elapsed * 0.65 * motionMul + smoothProgress * Math.PI * 1.4;
      obelisk.haloB.rotation.z = -elapsed * 0.78 * motionMul - smoothProgress * Math.PI * 1.6;
      obelisk.crystal.rotation.y = elapsed * 1.1 * motionMul;
      obelisk.crystal.position.y = 5.95 + Math.sin(elapsed * 1.9) * 0.22 * motionMul;

      if (!reducedMotion) {
        moteSeeds.forEach((s, i) => {
          _dummy.position.set(
            s.x + Math.sin(elapsed * 0.65 + s.phase) * 0.35,
            s.y + Math.cos(elapsed * 0.85 + s.phase) * 0.28,
            s.z,
          );
          _dummy.rotation.y = elapsed * 1.1 + s.phase;
          _dummy.rotation.x = elapsed * 0.5 + s.phase;
          _dummy.scale.setScalar(s.scale);
          _dummy.updateMatrix();
          motes.setMatrixAt(i, _dummy.matrix);
        });
        motes.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handlePointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      [
        ...aurora.disposables.geometries,
        ...arch1.disposables.geometries,
        ...arch2.disposables.geometries,
        ...arch3.disposables.geometries,
        ...astrolabe.disposables.geometries,
        ...prisms.disposables.geometries,
        ...sundial.disposables.geometries,
        ...obelisk.disposables.geometries,
        moteGeo,
      ].forEach((g) => g.dispose());
      [
        ...aurora.disposables.materials,
        ...arch1.disposables.materials,
        ...arch2.disposables.materials,
        ...arch3.disposables.materials,
        ...astrolabe.disposables.materials,
        ...prisms.disposables.materials,
        ...sundial.disposables.materials,
        ...obelisk.disposables.materials,
        moteMat,
      ].forEach((m) => m.dispose());
      [
        ...aurora.disposables.textures,
        ...arch1.disposables.textures,
        ...arch2.disposables.textures,
        ...arch3.disposables.textures,
        ...astrolabe.disposables.textures,
        ...prisms.disposables.textures,
        ...sundial.disposables.textures,
        ...obelisk.disposables.textures,
      ].forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef, reducedMotion]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
