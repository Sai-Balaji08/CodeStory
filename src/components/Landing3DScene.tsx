import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface Landing3DSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion?: boolean;
}

const LANG_BADGES: { label: string; color: string; accent: string }[] = [
  { label: 'JS', color: '#D97706', accent: '#FEF3C7' },
  { label: 'TS', color: '#2563EB', accent: '#DBEAFE' },
  { label: 'PY', color: '#059669', accent: '#D1FAE5' },
  { label: 'JV', color: '#DC2626', accent: '#FEE2E2' },
  { label: 'C++', color: '#4F46E5', accent: '#E0E7FF' },
  { label: 'C', color: '#334155', accent: '#E2E8F0' },
  { label: 'GO', color: '#0284C7', accent: '#E0F2FE' },
  { label: 'RS', color: '#EA580C', accent: '#FFEDD5' },
];

// Reusable math helpers outside render loop (zero GC)
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _tmpColorA = new THREE.Color();
const _tmpColorB = new THREE.Color();
const _dummy = new THREE.Object3D();

// Story sky palettes across scrollProgress 0 -> 1 (daylight -> clear sky -> warm afternoon -> golden dusk -> deep dusk -> twilight)
const SKY_STOPS: { t: number; bg: THREE.Color; fog: number }[] = [
  { t: 0.0, bg: new THREE.Color('#EAF3F9'), fog: 0.028 },
  { t: 0.2, bg: new THREE.Color('#D9ECF8'), fog: 0.028 },
  { t: 0.4, bg: new THREE.Color('#ECE8DF'), fog: 0.028 },
  { t: 0.6, bg: new THREE.Color('#EFE1CF'), fog: 0.029 },
  { t: 0.8, bg: new THREE.Color('#27324A'), fog: 0.039 },
  { t: 1.0, bg: new THREE.Color('#0E1B33'), fog: 0.031 },
];

// Camera choreography waypoints — each beat frames its 3D landmark solo opposite the text column
const CAM_WAYPOINTS = [
  { t: 0.0, pos: [-1.4, 3.1, 11.4], look: [-0.2, 2.35, 0.0] },
  { t: 0.2, pos: [0.4, 3.8, -14.2], look: [-0.3, 2.3, -26.0] },
  { t: 0.4, pos: [-0.8, 3.4, -40.8], look: [-0.1, 2.35, -52.0] },
  { t: 0.6, pos: [0.8, 3.5, -66.6], look: [-0.25, 2.35, -78.0] },
  { t: 0.8, pos: [-0.9, 3.3, -92.6], look: [-0.1, 2.25, -104.0] },
  { t: 1.0, pos: [-1.8, 4.1, -115.8], look: [-0.1, 3.3, -130.0] },
];

function createBadgeTexture(label: string, bg: string, fg: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 220, 220);

    ctx.fillStyle = fg;
    ctx.font = '700 92px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 134);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createClockFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(256, 256, 252, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, 256, 226, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(256, 256);
      ctx.rotate(angle);
      ctx.fillStyle = i % 3 === 0 ? '#FBBF24' : '#94A3B8';
      ctx.fillRect(-5, -206, 10, i % 3 === 0 ? 34 : 20);
      ctx.restore();
    }

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LOGIC', 256, 336);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGearGeometry(outerR: number, innerR: number, teeth: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.72;
    const p0x = Math.cos(a0) * innerR;
    const p0y = Math.sin(a0) * innerR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);
    shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR * 0.44, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
}

function createArchGroup(): {
  group: THREE.Group;
  lanterns: THREE.Group[];
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] };
} {
  const group = new THREE.Group();
  const lanterns: THREE.Group[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.86, metalness: 0.06 });
  const trimStoneMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.72, metalness: 0.1 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.82, metalness: 0.05 });
  const emeraldGlowMat = new THREE.MeshStandardMaterial({
    color: '#10B981',
    emissive: '#059669',
    emissiveIntensity: 1.4,
    roughness: 0.3,
    metalness: 0.0,
  });
  const amberGlowMat = new THREE.MeshStandardMaterial({
    color: '#FBBF24',
    emissive: '#D97706',
    emissiveIntensity: 1.3,
    roughness: 0.3,
    metalness: 0.0,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.28, metalness: 0.85 });
  const islandMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.9, metalness: 0.0 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.92, metalness: 0.05 });
  materials.push(stoneMat, trimStoneMat, woodMat, emeraldGlowMat, amberGlowMat, brassMat, islandMat, soilMat);

  // Grounded stone platform island (sits flush at y=0)
  const islandBaseGeo = new THREE.CylinderGeometry(4.2, 3.6, 0.7, 24);
  const islandTopGeo = new THREE.CylinderGeometry(4.0, 4.2, 0.28, 24);
  const pathGeo = new THREE.BoxGeometry(2.1, 0.06, 7.6);
  geometries.push(islandBaseGeo, islandTopGeo, pathGeo);

  const islandBase = new THREE.Mesh(islandBaseGeo, soilMat);
  islandBase.position.y = -0.35;
  islandBase.receiveShadow = true;
  const islandTop = new THREE.Mesh(islandTopGeo, islandMat);
  islandTop.position.y = 0.02;
  islandTop.receiveShadow = true;
  const walkway = new THREE.Mesh(pathGeo, trimStoneMat);
  walkway.position.set(0, 0.17, 0);
  walkway.receiveShadow = true;
  group.add(islandBase, islandTop, walkway);

  // Extruded stone arch frame
  const archShape = new THREE.Shape();
  archShape.moveTo(-2.7, 0);
  archShape.lineTo(-2.7, 2.4);
  archShape.absarc(0, 2.4, 2.7, Math.PI, 0, true);
  archShape.lineTo(2.7, 0);
  archShape.lineTo(1.72, 0);
  archShape.lineTo(1.72, 2.4);
  archShape.absarc(0, 2.4, 1.72, 0, Math.PI, false);
  archShape.lineTo(-1.72, 0);
  archShape.closePath();

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.85,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  archGeo.translate(0, 0.16, -0.425);
  geometries.push(archGeo);
  const archMesh = new THREE.Mesh(archGeo, stoneMat);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  group.add(archMesh);

  // Pedestal blocks & keystone
  const plinthGeo = new THREE.BoxGeometry(1.25, 0.45, 1.2);
  const keyGeo = new THREE.BoxGeometry(0.7, 0.85, 1.08);
  const beamGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.6, 12);
  geometries.push(plinthGeo, keyGeo, beamGeo);

  const leftPlinth = new THREE.Mesh(plinthGeo, trimStoneMat);
  leftPlinth.position.set(-2.21, 0.36, 0);
  leftPlinth.castShadow = true;
  const rightPlinth = new THREE.Mesh(plinthGeo, trimStoneMat);
  rightPlinth.position.set(2.21, 0.36, 0);
  rightPlinth.castShadow = true;
  const keystone = new THREE.Mesh(keyGeo, trimStoneMat);
  keystone.position.set(0, 4.78, 0);
  keystone.castShadow = true;

  const beam = new THREE.Mesh(beamGeo, woodMat);
  beam.rotation.z = Math.PI / 2;
  beam.position.set(0, 3.48, 0);
  group.add(leftPlinth, rightPlinth, keystone, beam);

  // Hanging 4-part paper lanterns
  const cordGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.48, 8);
  const capGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.1, 14);
  const bodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.16, 0),
      new THREE.Vector2(0.32, 0.14),
      new THREE.Vector2(0.34, 0.34),
      new THREE.Vector2(0.18, 0.48),
    ],
    18,
  );
  const finialGeo = new THREE.ConeGeometry(0.1, 0.18, 12);
  geometries.push(cordGeo, capGeo, bodyGeo, finialGeo);

  const lanternOffsets = [
    { x: -1.0, y: 3.48, mat: emeraldGlowMat },
    { x: 0.0, y: 3.48, mat: amberGlowMat },
    { x: 1.0, y: 3.48, mat: emeraldGlowMat },
  ];
  lanternOffsets.forEach((cfg) => {
    const lGroup = new THREE.Group();
    lGroup.position.set(cfg.x, cfg.y, 0);
    const cord = new THREE.Mesh(cordGeo, brassMat);
    cord.position.y = -0.24;
    const capTop = new THREE.Mesh(capGeo, brassMat);
    capTop.position.y = -0.46;
    const body = new THREE.Mesh(bodyGeo, cfg.mat);
    body.position.y = -0.96;
    const capBot = new THREE.Mesh(capGeo, brassMat);
    capBot.position.y = -1.0;
    const finial = new THREE.Mesh(finialGeo, brassMat);
    finial.rotation.x = Math.PI;
    finial.position.y = -1.12;
    lGroup.add(cord, capTop, body, capBot, finial);
    group.add(lGroup);
    lanterns.push(lGroup);
  });

  // Side miniature pine trees (multi-part)
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 0.9, 10);
  const cone1Geo = new THREE.ConeGeometry(0.75, 1.35, 12);
  const cone2Geo = new THREE.ConeGeometry(0.54, 1.05, 12);
  const pineMat = new THREE.MeshStandardMaterial({ color: '#047857', roughness: 0.88 });
  geometries.push(trunkGeo, cone1Geo, cone2Geo);
  materials.push(pineMat);

  [-3.1, 3.05].forEach((tx, idx) => {
    const tree = new THREE.Group();
    tree.position.set(tx, 0.16, idx === 0 ? -1.4 : -0.9);
    const trunk = new THREE.Mesh(trunkGeo, woodMat);
    trunk.position.y = 0.45;
    trunk.castShadow = true;
    const c1 = new THREE.Mesh(cone1Geo, pineMat);
    c1.position.y = 1.25;
    c1.castShadow = true;
    const c2 = new THREE.Mesh(cone2Geo, pineMat);
    c2.position.y = 2.02;
    c2.castShadow = true;
    tree.add(trunk, c1, c2);
    group.add(tree);
  });

  return { group, lanterns, disposables: { geometries, materials } };
}

function createBridgeTracksGroup(maxAnisotropy: number): {
  group: THREE.Group;
  orbiters: THREE.Mesh[];
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
} {
  const group = new THREE.Group();
  const orbiters: THREE.Mesh[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const deckMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72, metalness: 0.25 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.25, metalness: 0.82 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.35, metalness: 0.45 });
  materials.push(deckMat, steelMat, accentMat);

  // Curved bridge span
  const deckGeo = new THREE.BoxGeometry(7.8, 0.28, 1.8);
  const railGeo = new THREE.BoxGeometry(7.8, 0.14, 0.12);
  const towerGeo = new THREE.CylinderGeometry(0.18, 0.28, 3.8, 12);
  const capGeo = new THREE.BoxGeometry(0.65, 0.25, 1.9);
  geometries.push(deckGeo, railGeo, towerGeo, capGeo);

  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = 0.6;
  deck.castShadow = true;
  deck.receiveShadow = true;
  const rFront = new THREE.Mesh(railGeo, accentMat);
  rFront.position.set(0, 1.05, 0.82);
  const rBack = new THREE.Mesh(railGeo, accentMat);
  rBack.position.set(0, 1.05, -0.82);
  group.add(deck, rFront, rBack);

  [-2.6, 2.6].forEach((px) => {
    [-0.82, 0.82].forEach((pz) => {
      const pylon = new THREE.Mesh(towerGeo, steelMat);
      pylon.position.set(px, 1.9, pz);
      pylon.castShadow = true;
      group.add(pylon);
    });
    const crossbar = new THREE.Mesh(capGeo, accentMat);
    crossbar.position.set(px, 3.4, 0);
    group.add(crossbar);
  });

  // Suspension cable curve
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.0, 0.85, 0.82),
    new THREE.Vector3(-2.6, 3.4, 0.82),
    new THREE.Vector3(0.0, 1.7, 0.82),
    new THREE.Vector3(2.6, 3.4, 0.82),
    new THREE.Vector3(4.0, 0.85, 0.82),
  ]);
  const cableGeo = new THREE.TubeGeometry(cableCurve, 32, 0.055, 8, false);
  geometries.push(cableGeo);
  const cFront = new THREE.Mesh(cableGeo, steelMat);
  const cBack = new THREE.Mesh(cableGeo, steelMat);
  cBack.position.z = -1.64;
  group.add(cFront, cBack);

  // 8 Orbiting Language Track Cubes (with procedural CanvasTexture decals)
  const cubeGeo = new THREE.BoxGeometry(0.95, 0.95, 0.95);
  geometries.push(cubeGeo);
  LANG_BADGES.forEach((badge, i) => {
    const tex = createBadgeTexture(badge.label, badge.color, badge.accent, maxAnisotropy);
    textures.push(tex);
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.18,
    });
    materials.push(faceMat);
    const mesh = new THREE.Mesh(cubeGeo, faceMat);
    const angle = (i / LANG_BADGES.length) * Math.PI * 2;
    mesh.position.set(Math.cos(angle) * 3.1, 2.3 + Math.sin(angle * 2) * 0.45, Math.sin(angle) * 2.1);
    mesh.castShadow = true;
    group.add(mesh);
    orbiters.push(mesh);
  });

  return { group, orbiters, disposables: { geometries, materials, textures } };
}

function createClockworkGroup(maxAnisotropy: number): {
  group: THREE.Group;
  gears: THREE.Mesh[];
  minuteHand: THREE.Object3D;
  hourHand: THREE.Object3D;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
} {
  const group = new THREE.Group();
  const gears: THREE.Mesh[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const daisMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.78, metalness: 0.15 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.24, metalness: 0.88 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.36, metalness: 0.78 });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.28, metalness: 0.3 });
  const faceTex = createClockFaceTexture(maxAnisotropy);
  textures.push(faceTex);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.42, metalness: 0.2 });
  materials.push(daisMat, brassMat, bronzeMat, emeraldMat, faceMat);

  // Stepped circular base
  const baseGeo = new THREE.CylinderGeometry(3.2, 3.5, 0.5, 28);
  const frameGeo = new THREE.TorusGeometry(2.05, 0.22, 16, 48);
  const dialGeo = new THREE.CircleGeometry(1.92, 48);
  geometries.push(baseGeo, frameGeo, dialGeo);

  const base = new THREE.Mesh(baseGeo, daisMat);
  base.position.y = -0.25;
  base.receiveShadow = true;

  const vaultBody = new THREE.Group();
  vaultBody.position.set(0, 2.35, 0);

  const bezel = new THREE.Mesh(frameGeo, brassMat);
  bezel.castShadow = true;
  const dial = new THREE.Mesh(dialGeo, faceMat);
  dial.position.z = 0.08;
  dial.material.polygonOffset = true;
  dial.material.polygonOffsetFactor = -1;
  dial.material.polygonOffsetUnits = -1;

  // Clock hands pivoted at center
  const hourHand = new THREE.Group();
  hourHand.position.z = 0.14;
  const hGeo = new THREE.BoxGeometry(0.11, 0.95, 0.06);
  hGeo.translate(0, 0.38, 0);
  const minuteHand = new THREE.Group();
  minuteHand.position.z = 0.18;
  const mGeo = new THREE.BoxGeometry(0.08, 1.38, 0.06);
  mGeo.translate(0, 0.58, 0);
  geometries.push(hGeo, mGeo);

  hourHand.add(new THREE.Mesh(hGeo, emeraldMat));
  minuteHand.add(new THREE.Mesh(mGeo, brassMat));

  // Decorative toothed gears surrounding the vault
  const bigGearGeo = createGearGeometry(1.25, 0.96, 12, 0.22);
  const smallGearGeo = createGearGeometry(0.85, 0.62, 9, 0.22);
  geometries.push(bigGearGeo, smallGearGeo);

  const g1 = new THREE.Mesh(bigGearGeo, bronzeMat);
  g1.position.set(-2.35, 0.7, -0.35);
  const g2 = new THREE.Mesh(smallGearGeo, brassMat);
  g2.position.set(2.2, -0.8, -0.28);
  const g3 = new THREE.Mesh(smallGearGeo, bronzeMat);
  g3.position.set(2.1, 1.15, -0.45);
  gears.push(g1, g2, g3);

  vaultBody.add(bezel, dial, hourHand, minuteHand, g1, g2, g3);
  group.add(base, vaultBody);

  return { group, gears, minuteHand, hourHand, disposables: { geometries, materials, textures } };
}

function createCompassDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(256, 256, 250, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, 256, 224, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248,250,252,0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 150, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.save();
      ctx.translate(256, 256);
      ctx.rotate(a);
      ctx.fillStyle = i % 4 === 0 ? '#FBBF24' : '#94A3B8';
      ctx.fillRect(-4, -212, 8, i % 4 === 0 ? 32 : 16);
      ctx.restore();
    }

    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.moveTo(256, 98);
    ctx.lineTo(286, 256);
    ctx.lineTo(256, 228);
    ctx.lineTo(226, 256);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('XP', 256, 336);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCompassTrophyGroup(maxAnisotropy: number): {
  group: THREE.Group;
  crownGroup: THREE.Group;
  medallions: THREE.Mesh[];
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
} {
  const group = new THREE.Group();
  const medallions: THREE.Mesh[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.84, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.65, metalness: 0.14 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.22, metalness: 0.88 });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: '#10B981',
    emissive: '#059669',
    emissiveIntensity: 0.9,
    roughness: 0.28,
    metalness: 0.25,
  });
  const dialTex = createCompassDialTexture(maxAnisotropy);
  textures.push(dialTex);
  const dialMat = new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.38, metalness: 0.2 });
  materials.push(stoneMat, trimMat, goldMat, emeraldMat, dialMat);

  // Stepped circular stone dais
  const step1Geo = new THREE.CylinderGeometry(3.4, 3.8, 0.48, 28);
  const step2Geo = new THREE.CylinderGeometry(2.55, 2.85, 0.42, 28);
  const rimGeo = new THREE.TorusGeometry(2.1, 0.16, 16, 48);
  const dialGeo = new THREE.CircleGeometry(2.02, 48);
  geometries.push(step1Geo, step2Geo, rimGeo, dialGeo);

  const step1 = new THREE.Mesh(step1Geo, stoneMat);
  step1.position.y = -0.2;
  step1.receiveShadow = true;
  const step2 = new THREE.Mesh(step2Geo, trimMat);
  step2.position.y = 0.24;
  step2.receiveShadow = true;
  const compassRim = new THREE.Mesh(rimGeo, goldMat);
  compassRim.rotation.x = Math.PI / 2;
  compassRim.position.y = 0.52;
  const compassDial = new THREE.Mesh(dialGeo, dialMat);
  compassDial.rotation.x = -Math.PI / 2;
  compassDial.position.y = 0.48;
  compassDial.material.polygonOffset = true;
  compassDial.material.polygonOffsetFactor = -1;
  compassDial.material.polygonOffsetUnits = -1;
  group.add(step1, step2, compassRim, compassDial);

  // Central sculpted trophy chalice & floating emerald crown
  const cupBaseGeo = new THREE.CylinderGeometry(0.68, 0.92, 0.35, 18);
  const stemGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.15, 16);
  const bowlGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.75, 0.28),
      new THREE.Vector2(0.95, 0.85),
      new THREE.Vector2(0.84, 1.3),
      new THREE.Vector2(0.96, 1.38),
    ],
    22,
  );
  const handleGeo = new THREE.TorusGeometry(0.34, 0.075, 12, 24, Math.PI * 1.35);
  const crownGeo = new THREE.OctahedronGeometry(0.54, 0);
  const haloGeo = new THREE.TorusGeometry(1.12, 0.045, 10, 40);
  geometries.push(cupBaseGeo, stemGeo, bowlGeo, handleGeo, crownGeo, haloGeo);

  const cupBase = new THREE.Mesh(cupBaseGeo, goldMat);
  cupBase.position.y = 0.65;
  cupBase.castShadow = true;
  const stem = new THREE.Mesh(stemGeo, goldMat);
  stem.position.y = 1.35;
  stem.castShadow = true;
  const bowl = new THREE.Mesh(bowlGeo, goldMat);
  bowl.position.y = 1.85;
  bowl.castShadow = true;

  const leftHandle = new THREE.Mesh(handleGeo, goldMat);
  leftHandle.position.set(-0.84, 2.58, 0);
  leftHandle.rotation.z = Math.PI * 0.34;
  const rightHandle = new THREE.Mesh(handleGeo, goldMat);
  rightHandle.position.set(0.84, 2.58, 0);
  rightHandle.rotation.z = -Math.PI * 0.68;

  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 4.05, 0);
  const gem = new THREE.Mesh(crownGeo, emeraldMat);
  gem.scale.set(0.85, 1.2, 0.85);
  const halo = new THREE.Mesh(haloGeo, goldMat);
  halo.rotation.x = Math.PI / 2.6;
  crownGroup.add(gem, halo);

  group.add(cupBase, stem, bowl, leftHandle, rightHandle, crownGroup);

  // 6 Orbiting Achievement Medallion Discs
  const medGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 20);
  medGeo.rotateX(Math.PI / 2);
  geometries.push(medGeo);
  const medColors = ['#10B981', '#F59E0B', '#3B82F6', '#DC2626', '#6366F1', '#0284C7'];
  medColors.forEach((hex, idx) => {
    const mMat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.3, metalness: 0.65 });
    materials.push(mMat);
    const disc = new THREE.Mesh(medGeo, mMat);
    const angle = (idx / medColors.length) * Math.PI * 2;
    disc.position.set(Math.cos(angle) * 2.55, 2.3 + Math.sin(angle * 2) * 0.4, Math.sin(angle) * 1.9);
    disc.castShadow = true;
    group.add(disc);
    medallions.push(disc);
  });

  return { group, crownGroup, medallions, disposables: { geometries, materials, textures } };
}

function createBookCoverTexture(title: string, bg: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, 476, 220);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createArchivePavilionGroup(maxAnisotropy: number): {
  group: THREE.Group;
  notes: THREE.Mesh[];
  lampCore: THREE.Mesh;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
} {
  const group = new THREE.Group();
  const notes: THREE.Mesh[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const terraceMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.85, metalness: 0.14 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.68, metalness: 0.25 });
  const pagesMat = new THREE.MeshStandardMaterial({ color: '#FEF3C7', roughness: 0.88, metalness: 0.0 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.25, metalness: 0.85 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#FEF08A',
    emissive: '#F59E0B',
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  const noteMat = new THREE.MeshStandardMaterial({
    color: '#E2E8F0',
    emissive: '#38BDF8',
    emissiveIntensity: 0.45,
    roughness: 0.4,
    side: THREE.DoubleSide,
  });
  materials.push(terraceMat, trimMat, pagesMat, brassMat, lampGlowMat, noteMat);

  // Floating archive terrace
  const baseGeo = new THREE.BoxGeometry(6.2, 0.55, 4.4);
  const plinthGeo = new THREE.CylinderGeometry(3.4, 2.8, 0.45, 8);
  geometries.push(baseGeo, plinthGeo);
  const base = new THREE.Mesh(baseGeo, terraceMat);
  base.position.y = 0.2;
  base.receiveShadow = true;
  const plinth = new THREE.Mesh(plinthGeo, trimMat);
  plinth.position.y = -0.25;
  group.add(base, plinth);

  // 3 Stacked Hardcover Story Codex Volumes
  const bookSpecs = [
    { label: 'STORIES', color: '#065F46', y: 0.82, w: 3.6, h: 0.68, d: 2.5, rot: -0.06 },
    { label: 'SYNTAX', color: '#1E3A8A', y: 1.54, w: 3.2, h: 0.62, d: 2.25, rot: 0.14 },
    { label: 'GUIDES', color: '#9A3412', y: 2.2, w: 2.75, h: 0.56, d: 1.95, rot: -0.18 },
  ];
  bookSpecs.forEach((spec) => {
    const tex = createBookCoverTexture(spec.label, spec.color, maxAnisotropy);
    textures.push(tex);
    const coverMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.55, metalness: 0.15 });
    const spineMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48, metalness: 0.18 });
    materials.push(coverMat, spineMat);

    const bGroup = new THREE.Group();
    bGroup.position.set(-0.35, spec.y, 0.1);
    bGroup.rotation.y = spec.rot;

    const topCoverGeo = new THREE.BoxGeometry(spec.w, 0.1, spec.d);
    const pageGeo = new THREE.BoxGeometry(spec.w - 0.16, spec.h - 0.18, spec.d - 0.14);
    const spineGeo = new THREE.BoxGeometry(spec.w, spec.h, 0.14);
    geometries.push(topCoverGeo, pageGeo, spineGeo);

    const topCover = new THREE.Mesh(topCoverGeo, coverMat);
    topCover.position.y = spec.h / 2 - 0.05;
    topCover.castShadow = true;
    const botCover = new THREE.Mesh(topCoverGeo, coverMat);
    botCover.position.y = -spec.h / 2 + 0.05;
    const pages = new THREE.Mesh(pageGeo, pagesMat);
    const spine = new THREE.Mesh(spineGeo, spineMat);
    spine.position.z = spec.d / 2 - 0.05;
    bGroup.add(topCover, botCover, pages, spine);
    group.add(bGroup);
  });

  // Curved brass reading lamp arching over the codex stack
  const lampCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.25, 0.45, -0.6),
    new THREE.Vector3(2.35, 3.6, -0.55),
    new THREE.Vector3(1.5, 4.65, -0.25),
    new THREE.Vector3(0.45, 4.25, 0.0),
  ]);
  const armGeo = new THREE.TubeGeometry(lampCurve, 28, 0.11, 10, false);
  const shadeGeo = new THREE.ConeGeometry(0.68, 0.65, 20, 1, true);
  const bulbGeo = new THREE.SphereGeometry(0.28, 16, 16);
  const lampFootGeo = new THREE.CylinderGeometry(0.55, 0.68, 0.25, 16);
  geometries.push(armGeo, shadeGeo, bulbGeo, lampFootGeo);

  const lampFoot = new THREE.Mesh(lampFootGeo, brassMat);
  lampFoot.position.set(2.25, 0.52, -0.6);
  const lampArm = new THREE.Mesh(armGeo, brassMat);
  const shade = new THREE.Mesh(shadeGeo, brassMat);
  shade.position.set(0.45, 3.92, 0.0);
  const lampCore = new THREE.Mesh(bulbGeo, lampGlowMat);
  lampCore.position.set(0.45, 3.74, 0.0);
  group.add(lampFoot, lampArm, shade, lampCore);

  // Floating glowing manuscript note cards
  const noteGeo = new THREE.PlaneGeometry(0.62, 0.8);
  geometries.push(noteGeo);
  for (let i = 0; i < 6; i++) {
    const note = new THREE.Mesh(noteGeo, noteMat);
    const angle = (i / 6) * Math.PI * 2;
    note.position.set(Math.cos(angle) * 2.15, 2.7 + (i % 3) * 0.65, Math.sin(angle) * 1.4);
    note.rotation.set(0.15, angle, 0.12 * (i % 2 === 0 ? 1 : -1));
    group.add(note);
    notes.push(note);
  }

  return { group, notes, lampCore, disposables: { geometries, materials, textures } };
}

function createLighthouseGroup(): {
  group: THREE.Group;
  beaconGroup: THREE.Group;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] };
} {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const rockMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.92, metalness: 0.05 });
  const waterRingMat = new THREE.MeshStandardMaterial({ color: '#0369A1', roughness: 0.25, metalness: 0.35 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.65, metalness: 0.05 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.55, metalness: 0.08 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.4, metalness: 0.65 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: '#FEF08A',
    emissive: '#FBBF24',
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#FDE047',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  materials.push(rockMat, waterRingMat, whiteMat, redMat, railMat, lampMat, beamMat);

  // Sea pedestal + cliff island
  const seaGeo = new THREE.CylinderGeometry(5.2, 5.2, 0.2, 32);
  const cliffGeo = new THREE.DodecahedronGeometry(2.6, 1);
  cliffGeo.scale(1.15, 0.55, 1.15);
  geometries.push(seaGeo, cliffGeo);

  const sea = new THREE.Mesh(seaGeo, waterRingMat);
  sea.position.y = -0.35;
  const cliff = new THREE.Mesh(cliffGeo, rockMat);
  cliff.position.y = 0.2;
  cliff.receiveShadow = true;

  // Tapered striped tower
  const seg1Geo = new THREE.CylinderGeometry(1.02, 1.24, 1.55, 20);
  const seg2Geo = new THREE.CylinderGeometry(0.84, 1.02, 1.45, 20);
  const seg3Geo = new THREE.CylinderGeometry(0.68, 0.84, 1.35, 20);
  const balconyGeo = new THREE.CylinderGeometry(1.05, 0.9, 0.22, 20);
  const glassGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.72, 18);
  const roofGeo = new THREE.ConeGeometry(0.88, 0.95, 20);
  const beamGeo = new THREE.ConeGeometry(1.85, 8.8, 24, 1, true);
  beamGeo.rotateZ(-Math.PI / 2);
  beamGeo.translate(4.4, 0, 0);
  geometries.push(seg1Geo, seg2Geo, seg3Geo, balconyGeo, glassGeo, roofGeo, beamGeo);

  const s1 = new THREE.Mesh(seg1Geo, whiteMat);
  s1.position.y = 1.65;
  s1.castShadow = true;
  const s2 = new THREE.Mesh(seg2Geo, redMat);
  s2.position.y = 3.15;
  s2.castShadow = true;
  const s3 = new THREE.Mesh(seg3Geo, whiteMat);
  s3.position.y = 4.55;
  s3.castShadow = true;
  const balcony = new THREE.Mesh(balconyGeo, railMat);
  balcony.position.y = 5.3;
  const lanternCore = new THREE.Mesh(glassGeo, lampMat);
  lanternCore.position.y = 5.75;
  const roof = new THREE.Mesh(roofGeo, redMat);
  roof.position.y = 6.55;
  roof.castShadow = true;

  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 5.75, 0);
  const beamA = new THREE.Mesh(beamGeo, beamMat);
  const beamB = new THREE.Mesh(beamGeo, beamMat);
  beamB.rotation.y = Math.PI;
  beaconGroup.add(beamA, beamB);

  group.add(sea, cliff, s1, s2, s3, balcony, lanternCore, roof, beaconGroup);

  return { group, beaconGroup, disposables: { geometries, materials } };
}

export function Landing3DScene({ scrollProgressRef, reducedMotion = false }: Landing3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL from GPU renderer string (never user agent)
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
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EAF3F9');
    scene.fog = new THREE.FogExp2('#EAF3F9', 0.028);

    // Studio PBR environment reflections (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      200,
    );
    camera.position.set(-1.4, 3.1, 11.4);

    // Warm key + cool sky/ground HemisphereLight + rim light
    const hemiLight = new THREE.HemisphereLight('#BFDBFE', '#64748B', 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF7ED', 1.7);
    keyLight.position.set(8, 14, 10);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 48;
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#93C5FD', 0.75);
    rimLight.position.set(-10, 6, -16);
    scene.add(rimLight);

    // 6 Story Diorama Zones widely spaced along -Z axis so each beat is uncluttered
    const arch = createArchGroup();
    arch.group.position.set(2.4, 0, 0);
    arch.group.rotation.y = -0.22;
    scene.add(arch.group);

    const bridge = createBridgeTracksGroup(maxAnisotropy);
    bridge.group.position.set(-3.1, 0.2, -26.0);
    bridge.group.rotation.y = 0.35;
    scene.add(bridge.group);

    const clockwork = createClockworkGroup(maxAnisotropy);
    clockwork.group.position.set(2.7, 0.1, -52.0);
    clockwork.group.rotation.y = -0.24;
    scene.add(clockwork.group);

    const compassTrophy = createCompassTrophyGroup(maxAnisotropy);
    compassTrophy.group.position.set(-3.0, 0.0, -78.0);
    compassTrophy.group.rotation.y = 0.25;
    scene.add(compassTrophy.group);

    const archive = createArchivePavilionGroup(maxAnisotropy);
    archive.group.position.set(2.9, 0.0, -104.0);
    archive.group.rotation.y = -0.28;
    scene.add(archive.group);

    const lighthouse = createLighthouseGroup();
    lighthouse.group.position.set(3.2, -0.4, -130.0);
    scene.add(lighthouse.group);

    // Instanced floating embers/sparkles along the journey corridor
    const SPARK_COUNT = 104;
    const sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
    const sparkMat = new THREE.MeshStandardMaterial({
      color: '#FDE68A',
      emissive: '#10B981',
      emissiveIntensity: 1.1,
      roughness: 0.2,
    });
    const sparks = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
    const sparkSeeds = Array.from({ length: SPARK_COUNT }, (_, i) => ({
      x: ((i * 73) % 120) / 10 - 6,
      y: 0.8 + ((i * 37) % 58) / 10,
      z: 4 - (i / SPARK_COUNT) * 142,
      phase: i * 0.65,
      scale: 0.6 + ((i * 19) % 8) * 0.1,
    }));
    sparkSeeds.forEach((s, i) => {
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      sparks.setMatrixAt(i, _dummy.matrix);
    });
    sparks.computeBoundingSphere();
    sparks.frustumCulled = false;
    scene.add(sparks);

    // Pre-warm shaders on hardware GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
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

    // Animation loop with smooth exponential damping & software-WebGL pacing
    let frameId = 0;
    let disposed = false;
    let smoothProgress = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
    let lastTimeMs = performance.now();
    const startTimeMs = lastTimeMs;

    function sampleWaypoints(p: number) {
      let a = CAM_WAYPOINTS[0];
      let b = CAM_WAYPOINTS[CAM_WAYPOINTS.length - 1];
      for (let i = 0; i < CAM_WAYPOINTS.length - 1; i++) {
        if (p >= CAM_WAYPOINTS[i].t && p <= CAM_WAYPOINTS[i + 1].t) {
          a = CAM_WAYPOINTS[i];
          b = CAM_WAYPOINTS[i + 1];
          break;
        }
      }
      const span = Math.max(0.0001, b.t - a.t);
      const localT = THREE.MathUtils.clamp((p - a.t) / span, 0, 1);
      const eased = localT * localT * (3 - 2 * localT);
      _camPos.set(
        THREE.MathUtils.lerp(a.pos[0], b.pos[0], eased),
        THREE.MathUtils.lerp(a.pos[1], b.pos[1], eased),
        THREE.MathUtils.lerp(a.pos[2], b.pos[2], eased),
      );
      _camTarget.set(
        THREE.MathUtils.lerp(a.look[0], b.look[0], eased),
        THREE.MathUtils.lerp(a.look[1], b.look[1], eased),
        THREE.MathUtils.lerp(a.look[2], b.look[2], eased),
      );
    }

    function updateAtmosphere(p: number) {
      let sA = SKY_STOPS[0];
      let sB = SKY_STOPS[SKY_STOPS.length - 1];
      for (let i = 0; i < SKY_STOPS.length - 1; i++) {
        if (p >= SKY_STOPS[i].t && p <= SKY_STOPS[i + 1].t) {
          sA = SKY_STOPS[i];
          sB = SKY_STOPS[i + 1];
          break;
        }
      }
      const span = Math.max(0.0001, sB.t - sA.t);
      const t = THREE.MathUtils.clamp((p - sA.t) / span, 0, 1);
      _tmpColorA.copy(sA.bg).lerp(sB.bg, t);
      (scene.background as THREE.Color).copy(_tmpColorA);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_tmpColorA);
        scene.fog.density = THREE.MathUtils.lerp(sA.fog, sB.fog, t);
      }
      // Dim warm key slightly into twilight so lighthouse beacon pops cleanly
      keyLight.intensity = THREE.MathUtils.lerp(1.75, 0.8, Math.pow(p, 1.5));
      hemiLight.intensity = THREE.MathUtils.lerp(0.95, 0.45, Math.pow(p, 1.5));
      _tmpColorB.set('#93C5FD').lerp(new THREE.Color('#38BDF8'), p);
      rimLight.color.copy(_tmpColorB);
    }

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

      const targetProgress = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
      smoothProgress = reducedMotion
        ? targetProgress
        : THREE.MathUtils.damp(smoothProgress, targetProgress, 7.5, dt);

      sampleWaypoints(smoothProgress);
      camera.position.copy(_camPos);
      camera.lookAt(_camTarget);
      updateAtmosphere(smoothProgress);

      const motionMul = reducedMotion ? 0 : 1;

      // Subtle living animations on composite 3D landmarks
      arch.lanterns.forEach((l, i) => {
        l.rotation.z = Math.sin(elapsed * 1.4 + i * 1.2) * 0.08 * motionMul;
      });
      arch.group.rotation.y = -0.22 + Math.sin(elapsed * 0.35) * 0.05 * motionMul;

      bridge.orbiters.forEach((mesh, i) => {
        const angle = (i / bridge.orbiters.length) * Math.PI * 2 + elapsed * 0.28 * motionMul + smoothProgress * 1.6;
        mesh.position.set(
          Math.cos(angle) * 3.15,
          2.25 + Math.sin(angle * 2) * 0.45,
          Math.sin(angle) * 2.05,
        );
        mesh.rotation.y = angle + elapsed * 0.4 * motionMul;
        mesh.rotation.x = Math.sin(elapsed * 0.6 + i) * 0.2 * motionMul;
      });

      clockwork.gears[0].rotation.z = elapsed * 0.45 * motionMul + smoothProgress * 4;
      clockwork.gears[1].rotation.z = -elapsed * 0.68 * motionMul - smoothProgress * 6;
      clockwork.gears[2].rotation.z = elapsed * 0.68 * motionMul + smoothProgress * 5;
      clockwork.minuteHand.rotation.z = -elapsed * 0.32 * motionMul - smoothProgress * Math.PI * 2;
      clockwork.hourHand.rotation.z = -elapsed * 0.06 * motionMul - smoothProgress * Math.PI * 0.5;

      compassTrophy.crownGroup.rotation.y = elapsed * 0.85 * motionMul + smoothProgress * Math.PI * 2;
      compassTrophy.crownGroup.position.y = 4.05 + Math.sin(elapsed * 1.6) * 0.14 * motionMul;
      compassTrophy.medallions.forEach((disc, i) => {
        const angle = (i / compassTrophy.medallions.length) * Math.PI * 2 + elapsed * 0.32 * motionMul + smoothProgress * 2.2;
        disc.position.set(
          Math.cos(angle) * 2.55,
          2.25 + Math.sin(angle * 2) * 0.38,
          Math.sin(angle) * 1.9,
        );
        disc.rotation.y = -angle + elapsed * 0.5 * motionMul;
      });

      archive.notes.forEach((note, i) => {
        const angle = (i / archive.notes.length) * Math.PI * 2 + elapsed * 0.18 * motionMul + smoothProgress * 1.2;
        note.position.set(
          Math.cos(angle) * 2.2,
          2.65 + Math.sin(elapsed * 1.1 + i * 1.3) * 0.25 * motionMul + (i % 3) * 0.45,
          Math.sin(angle) * 1.45,
        );
        note.rotation.y = -angle * 0.6 + elapsed * 0.25 * motionMul;
      });

      lighthouse.beaconGroup.rotation.y = elapsed * 0.65 * motionMul + smoothProgress * Math.PI;

      if (!reducedMotion) {
        sparkSeeds.forEach((s, i) => {
          _dummy.position.set(
            s.x + Math.sin(elapsed * 0.6 + s.phase) * 0.25,
            s.y + Math.cos(elapsed * 0.8 + s.phase) * 0.22,
            s.z,
          );
          _dummy.rotation.y = elapsed * 0.9 + s.phase;
          _dummy.scale.setScalar(s.scale);
          _dummy.updateMatrix();
          sparks.setMatrixAt(i, _dummy.matrix);
        });
        sparks.instanceMatrix.needsUpdate = true;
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
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      [
        ...arch.disposables.geometries,
        ...bridge.disposables.geometries,
        ...clockwork.disposables.geometries,
        ...compassTrophy.disposables.geometries,
        ...archive.disposables.geometries,
        ...lighthouse.disposables.geometries,
        sparkGeo,
      ].forEach((g) => g.dispose());
      [
        ...arch.disposables.materials,
        ...bridge.disposables.materials,
        ...clockwork.disposables.materials,
        ...compassTrophy.disposables.materials,
        ...archive.disposables.materials,
        ...lighthouse.disposables.materials,
        sparkMat,
      ].forEach((m) => m.dispose());
      [
        ...bridge.disposables.textures,
        ...clockwork.disposables.textures,
        ...compassTrophy.disposables.textures,
        ...archive.disposables.textures,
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
      className="fixed inset-0 w-full h-full z-0 pointer-events-none"
    />
  );
}
