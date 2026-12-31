import * as THREE from 'three';
import { brickSurface, grainSurface } from './textures';

export interface MemorialResult {
  group: THREE.Group;
  position: THREE.Vector3;
  colliders: Array<{ x: number; z: number; radius: number }>;
  update: (elapsed: number) => void;
}

/** Crée la texture procédurale de la plaque blanche avec les 3 bustes en bronze des compagnons */
function createCompanionBustsTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Plaque blanche mate encadrée
  ctx.fillStyle = '#f2eee6';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#c8beae';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 244);

  // 3 bustes en relief bronze
  const xs = [115, 256, 397];
  xs.forEach((x, idx) => {
    const scale = idx === 1 ? 0.9 : 1.0;
    ctx.fillStyle = '#5c4635';

    // Épaules
    ctx.beginPath();
    ctx.ellipse(x, 212, 54 * scale, 34 * scale, 0, Math.PI, 0);
    ctx.fill();

    // Cou
    ctx.fillRect(x - 14 * scale, 152, 28 * scale, 34 * scale);

    // Tête
    ctx.beginPath();
    ctx.ellipse(x, 114, 34 * scale, 44 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Reflet bronze doux
    ctx.fillStyle = 'rgba(218, 178, 120, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x - 8, 104, 14 * scale, 22 * scale, -0.2, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crée le bandeau jaune emblématique « MÉMORIAL THOMAS SANKARA » sur le pavillon en briques */
function createMemorialSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e8c44a';
  ctx.fillRect(0, 0, 1024, 160);

  // Petite étoile rouge/or à gauche façon armoiries
  ctx.fillStyle = '#b8282f';
  ctx.beginPath();
  ctx.arc(88, 80, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5d24c';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 88, 82);

  // Titre officiel
  ctx.fillStyle = '#241712';
  ctx.font = '700 58px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MÉMORIAL THOMAS SANKARA', 575, 86, 840);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crée une texture procédurale du drapeau du Burkina Faso (rouge, vert, étoile jaune) */
export function createBurkinaFlagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 170;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d62828';
  ctx.fillRect(0, 0, 256, 85);
  ctx.fillStyle = '#1b8a4b';
  ctx.fillRect(0, 85, 256, 85);

  // Étoile jaune à 5 branches au centre
  ctx.fillStyle = '#f7cf3d';
  ctx.beginPath();
  const cx = 128;
  const cy = 85;
  const outer = 28;
  const inner = 11;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Fondu vertical pour les faisceaux des projecteurs */
function fadeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#fff');
  g.addColorStop(1, '#000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}

/**
 * Construit le vrai Mémorial Thomas Sankara (Ouagadougou) en low-poly fidèle aux photos :
 * 1. Socle pyramide tronquée jaune-ocre + plaques blanches des compagnons + escaliers latéraux rouges/verts
 * 2. Statue en bronze de Thomas Sankara en uniforme & béret, POING GAUCHE LEVÉ, drapeau burkinabè
 * 3. Pavillon / Mausolée courbe en briques de latérite rouge avec contreforts, auvent blanc et bandeau jaune
 * 4. Portail rouge-vert-étoile en briques sur la droite + faisceaux nocturnes vers le ciel
 */
export function createMemorial(scene: THREE.Scene): MemorialResult {
  const group = new THREE.Group();
  const position = new THREE.Vector3(0, 0, -15.5);
  group.position.copy(position);

  const colliders: Array<{ x: number; z: number; radius: number }> = [
    { x: position.x, z: position.z, radius: 4.5 },         // Socle pyramide jaune + escaliers
    { x: position.x + 8.5, z: position.z - 5.2, radius: 5.4 }, // Mausolée briques rouges
    { x: position.x + 12.2, z: position.z + 3.2, radius: 2.6 } // Portail drapeau rouge/vert
  ];

  // Matériaux fidèles aux photos réelles
  const ochrePedestalMat = new THREE.MeshStandardMaterial({
    ...grainSurface('#e3bd4c', 3, 1.5, 12),
    roughness: 0.75,
    flatShading: true
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    ...grainSurface('#7a5836', 2, 2, 61),
    roughness: 0.34,
    metalness: 0.85
  });
  const lateriteBrickMat = new THREE.MeshStandardMaterial({
    ...brickSurface(9, 2.6),
    roughness: 0.9
  });
  const lateriteDarkMat = new THREE.MeshStandardMaterial({
    ...brickSurface(0.5, 2.6),
    color: 0xb98a80,
    roughness: 0.9
  });
  const railRedMat = new THREE.MeshStandardMaterial({ color: 0xc92a35, roughness: 0.5 });
  const railGreenMat = new THREE.MeshStandardMaterial({ color: 0x1e824c, roughness: 0.5 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.55, metalness: 0.4 });
  const flagTex = createBurkinaFlagTexture();

  // ========================================================================
  // 1. SOCLE PYRAMIDE TRONQUÉE JAUNE-OCRE + PLAQUES COMPAGNONS + ESCALIERS
  // ========================================================================
  // Pyramide tronquée à 4 faces (CylinderGeometry 4 côtés tourné de 45°)
  const pyramid = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 3.45, 3.05, 4),
    ochrePedestalMat
  );
  pyramid.rotation.y = Math.PI / 4;
  pyramid.position.y = 1.525;
  pyramid.castShadow = true;
  pyramid.receiveShadow = true;
  group.add(pyramid);

  // Plateforme supérieure en gradin jaune-ocre
  const topTier = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.38, 3.55), ochrePedestalMat);
  topTier.position.y = 3.24;
  topTier.castShadow = true;
  group.add(topTier);

  // Plaques blanches avec les bustes des compagnons (devant + côtés)
  const plaqueTex = createCompanionBustsTexture();
  const plaqueMat = new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.55 });

  const frontPlaque = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 1.08), plaqueMat);
  frontPlaque.position.set(0, 1.48, 2.08);
  frontPlaque.rotation.x = -0.25; // Suit la pente de la pyramide
  group.add(frontPlaque);

  [-1, 1].forEach((side) => {
    const sidePlaque = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.9), plaqueMat);
    sidePlaque.position.set(side * 2.08, 1.48, 0);
    sidePlaque.rotation.y = side * (Math.PI / 2);
    sidePlaque.rotation.z = 0;
    sidePlaque.rotateX(-0.25);
    group.add(sidePlaque);
  });

  // Garde-corps supérieur rouge & vert + petite étoile jaune centrale
  const railHeight = 0.85;
  const railTopY = 3.43 + railHeight;
  const railMidY = 3.43 + railHeight * 0.5;
  const halfR = 1.72;

  // Barres horizontales autour de la plateforme
  const railSides: Array<[number, number, number, number]> = [
    [0, halfR, 3.48, 0.05],   // Devant
    [0, -halfR, 3.48, 0.05],  // Derrière
    [-halfR, 0, 0.05, 3.48],  // Gauche
    [halfR, 0, 0.05, 3.48]    // Droite
  ];
  railSides.forEach(([rx, rz, w, d]) => {
    const rRed = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, d), railRedMat);
    rRed.position.set(rx, railTopY, rz);
    const rGreen = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, d), railGreenMat);
    rGreen.position.set(rx, railMidY, rz);
    group.add(rRed, rGreen);
  });

  // Poteaux d'angle du garde-corps
  [-halfR, halfR].forEach((px) => {
    [-halfR, halfR].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, railHeight, 0.06), railRedMat);
      post.position.set(px, 3.43 + railHeight / 2, pz);
      group.add(post);
    });
  });

  // Petite étoile jaune sur la rambarde avant
  const railStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshStandardMaterial({ color: 0xf7d24a, emissive: 0xe6b22e, emissiveIntensity: 0.6 })
  );
  railStar.position.set(0, 3.62, halfR + 0.04);
  group.add(railStar);

  // Escaliers métalliques symétriques à gauche et à droite (rambardes rouges & vertes)
  [-1, 1].forEach((side) => {
    const stairGroup = new THREE.Group();
    const numSteps = 10;
    for (let i = 0; i < numSteps; i++) {
      const t = i / (numSteps - 1);
      const sx = side * (1.85 + t * 3.1);
      const sy = 3.25 - t * 3.05;
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 1.15), darkMetalMat);
      step.position.set(sx, sy, 0);
      step.castShadow = true;
      stairGroup.add(step);
    }

    // Rampes inclinées rouge (haut) et verte (milieu)
    const length = 4.45;
    const slopeAngle = side * 0.76;
    [-0.56, 0.56].forEach((zOff) => {
      const redBar = new THREE.Mesh(new THREE.BoxGeometry(length, 0.055, 0.055), railRedMat);
      redBar.position.set(side * 3.4, 2.35, zOff);
      redBar.rotation.z = -slopeAngle;
      stairGroup.add(redBar);

      const greenBar = new THREE.Mesh(new THREE.BoxGeometry(length, 0.05, 0.05), railGreenMat);
      greenBar.position.set(side * 3.4, 1.98, zOff);
      greenBar.rotation.z = -slopeAngle;
      stairGroup.add(greenBar);
    });

    group.add(stairGroup);
  });

  // ========================================================================
  // 2. STATUE EN BRONZE DE THOMAS SANKARA (POING GAUCHE LEVÉ & BÉRET)
  // ========================================================================
  const statue = new THREE.Group();
  statue.position.set(0, 3.43, 0);

  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, bronzeMat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    statue.add(m);
    return m;
  };
  /** Membre fuselé avec articulations arrondies */
  const bone = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number) => {
    const dir = b.clone().sub(a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, dir.length(), 18), bronzeMat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(v(0, 1, 0), dir.normalize());
    statue.add(m);
    add(new THREE.SphereGeometry(r0, 16, 12), a.x, a.y, a.z);
    add(new THREE.SphereGeometry(r1, 16, 12), b.x, b.y, b.z);
  };

  // Jambes (la droite légèrement en avant) et bottes
  bone(v(-0.2, 1.75, 0), v(-0.25, 0.98, 0.14), 0.2, 0.14);
  bone(v(-0.25, 0.98, 0.14), v(-0.27, 0.22, 0.2), 0.15, 0.11);
  bone(v(0.2, 1.75, 0), v(0.24, 0.98, -0.03), 0.2, 0.14);
  bone(v(0.24, 0.98, -0.03), v(0.27, 0.22, -0.08), 0.15, 0.11);
  const boot = new THREE.SphereGeometry(0.16, 18, 12);
  add(boot, -0.27, 0.1, 0.27, 0.85, 0.72, 1.4);
  add(boot, 0.27, 0.1, -0.02, 0.85, 0.72, 1.4);

  // Vareuse, ceinturon, col, poches et étui
  const jacket = new THREE.LatheGeometry(
    [[0, 1.6], [0.4, 1.62], [0.35, 1.9], [0.36, 2.15], [0.46, 2.6], [0.49, 2.95], [0.36, 3.13], [0.15, 3.22], [0, 3.23]]
      .map(([r, y]) => new THREE.Vector2(r, y)),
    32
  );
  add(jacket, 0, 0, 0, 1.08, 1, 0.68);
  add(new THREE.CylinderGeometry(0.37, 0.37, 0.13, 32), 0, 1.88, 0, 1.05, 1, 0.71);
  [-0.2, 0.2].forEach((x) => add(new THREE.BoxGeometry(0.22, 0.2, 0.04), x, 2.68, 0.31));
  [-1, 1].forEach((side) => {
    const lapel = add(new THREE.BoxGeometry(0.1, 0.3, 0.05), side * 0.1, 3.03, 0.27);
    lapel.rotation.z = side * 0.55;
    add(new THREE.SphereGeometry(0.17, 18, 12), side * 0.47, 2.98, 0, 1.1, 0.85, 0.95);
  });
  add(new THREE.BoxGeometry(0.14, 0.34, 0.18), -0.43, 1.7, 0.05);

  // Cou, visage, moustache et béret à étoile
  bone(v(0, 3.15, 0), v(0, 3.34, 0.01), 0.13, 0.12);
  add(new THREE.SphereGeometry(0.25, 28, 22), 0, 3.52, 0.02, 0.9, 1.12, 0.95);
  add(new THREE.SphereGeometry(0.045, 10, 8), 0, 3.49, 0.26, 0.9, 1.3, 1);
  add(new THREE.BoxGeometry(0.15, 0.03, 0.04), 0, 3.42, 0.245);
  [-0.085, 0.085].forEach((x) => add(new THREE.BoxGeometry(0.1, 0.028, 0.05), x, 3.59, 0.225));
  [-0.23, 0.23].forEach((x) => add(new THREE.SphereGeometry(0.055, 10, 8), x, 3.5, 0.01, 0.5, 1, 0.8));
  const beret = add(new THREE.SphereGeometry(0.29, 28, 16), -0.03, 3.72, 0.01, 1.08, 0.46, 1.02);
  beret.rotation.z = 0.2;
  add(new THREE.OctahedronGeometry(0.05), 0.09, 3.72, 0.29);

  // Bras gauche levé, poing serré (côté +X vu de face)
  bone(v(0.48, 2.98, 0), v(1.08, 3.12, 0.06), 0.15, 0.12);
  bone(v(1.08, 3.12, 0.06), v(1.12, 3.88, 0.08), 0.12, 0.09);
  add(new THREE.SphereGeometry(0.14, 18, 14), 1.12, 4.0, 0.09, 0.95, 1.1, 0.95);
  for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.042, 8, 8), 1.035 + i * 0.056, 4.04, 0.2);

  // Bras droit le long du corps
  bone(v(-0.48, 2.98, 0), v(-0.62, 2.35, 0.02), 0.15, 0.12);
  bone(v(-0.62, 2.35, 0.02), v(-0.66, 1.72, 0.1), 0.12, 0.085);
  add(new THREE.SphereGeometry(0.1, 14, 10), -0.665, 1.61, 0.11, 0.8, 1.25, 0.9);

  statue.traverse((obj) => {
    if (obj instanceof THREE.Mesh) obj.castShadow = true;
  });
  group.add(statue);

  // Petit drapeau du Burkina Faso flottant près du socle (à droite de la statue)
  const smallPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 6), darkMetalMat);
  smallPole.position.set(1.55, 4.5, -0.45);
  group.add(smallPole);

  const smallFlag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.72, 20, 8),
    new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.65 })
  );
  smallFlag.position.set(2.08, 5.25, -0.45);
  group.add(smallFlag);

  // ========================================================================
  // 3. PAVILLON / MAUSOLÉE COURBE EN BRIQUES DE LATÉRITE ROUGE (ARCHI KÉRÉ)
  // ========================================================================
  const pavilion = new THREE.Group();
  pavilion.position.set(8.5, 0, -5.2);
  pavilion.rotation.y = -0.42;

  // Corps cylindrique ovale en briques de latérite rouge
  const mainCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(4.8, 4.9, 5.4, 64),
    lateriteBrickMat
  );
  mainCylinder.scale.set(1.25, 1, 0.85);
  mainCylinder.position.y = 2.7;
  mainCylinder.castShadow = true;
  mainCylinder.receiveShadow = true;
  pavilion.add(mainCylinder);

  // Contreforts verticaux monumentaux caractéristiques sur la façade courbe
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.24;
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.25, 1.1), lateriteDarkMat);
    buttress.position.set(Math.sin(a) * 5.8, 2.62, Math.cos(a) * 3.9);
    buttress.rotation.y = a;
    buttress.castShadow = true;
    pavilion.add(buttress);
  }

  // Bandeau jaune « MÉMORIAL THOMAS SANKARA » au sommet du mur de briques
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.95, 0.16),
    new THREE.MeshStandardMaterial({
      map: createMemorialSignTexture(),
      emissive: 0x3b2c0a,
      emissiveIntensity: 0.35,
      roughness: 0.45
    })
  );
  signMesh.position.set(0, 5.75, 4.62);
  pavilion.add(signMesh);

  // Appliques lumineuses blanches (globes) le long de la façade rouge
  const sconceMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e8,
    emissive: 0xffd584,
    emissiveIntensity: 1.4
  });
  [-2.8, -1.0, 1.0, 2.8].forEach((sx) => {
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), sconceMat);
    globe.position.set(sx * 1.02, 3.85, 4.56);
    pavilion.add(globe);
  });

  // Auvent blanc incliné de l'entrée (visible sur les photos 1 et 4)
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.1, 2.6),
    new THREE.MeshStandardMaterial({ color: 0xf4f2ed, roughness: 0.5 })
  );
  canopy.position.set(-2.6, 2.65, 4.8);
  canopy.rotation.set(0.24, 0, -0.14);
  canopy.castShadow = true;
  pavilion.add(canopy);

  // Banc courbe blanc devant le mur de briques
  const curvedBench = new THREE.Mesh(
    new THREE.CylinderGeometry(6.5, 6.5, 0.42, 48, 1, false, -0.75, 1.5),
    new THREE.MeshStandardMaterial({ color: 0xe8e2d5, roughness: 0.8 })
  );
  curvedBench.position.set(0, 0.21, 0.2);
  pavilion.add(curvedBench);

  const pavilionLight = new THREE.PointLight(0xffb86b, 14, 18, 1.6);
  pavilionLight.position.set(0, 4.5, 6.2);
  pavilion.add(pavilionLight);

  group.add(pavilion);

  // ========================================================================
  // 4. PORTAIL ROUGE/VERT EN BRIQUES À DROITE (Photo 4)
  // ========================================================================
  const portal = new THREE.Group();
  portal.position.set(12.2, 0, 3.2);
  portal.rotation.y = -0.65;

  const wallBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.0, 0.55), lateriteBrickMat);
  wallBase.position.y = 1.5;
  wallBase.castShadow = true;
  portal.add(wallBase);

  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.65, 0.65), railRedMat);
  redStripe.position.set(0, 3.25, 0);
  const greenStripe = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.55, 0.65), railGreenMat);
  greenStripe.position.set(0, 2.68, 0);
  portal.add(redStripe, greenStripe);

  const portalStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({ color: 0xf7d24a, emissive: 0xe6b22e, emissiveIntensity: 0.7 })
  );
  portalStar.position.set(0, 2.95, 0.38);
  portal.add(portalStar);

  group.add(portal);

  // ========================================================================
  // 5. PROJECTEURS NOCTURNES VERS LE CIEL + ÉCLAIRAGE DE LA STATUE
  // ========================================================================
  const beams: THREE.Mesh[] = [];
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xf7d08a,
    alphaMap: fadeTexture(),
    transparent: true,
    opacity: 0.11,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const beamCoords: Array<[number, number]> = [
    [-4.2, 2.2],
    [4.2, 2.2],
    [-4.8, -3.4],
    [4.8, -3.4]
  ];
  beamCoords.forEach(([bx, bz]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.7, 26, 32, 1, true), beamMat.clone());
    cone.position.set(bx, 13, bz);
    cone.rotation.x = Math.PI;
    cone.rotation.z = bx < 0 ? -0.08 : 0.08;
    group.add(cone);
    beams.push(cone);
  });

  const statueSpot = new THREE.PointLight(0xffd48a, 28, 22, 1.45);
  statueSpot.position.set(0, 7.6, 3.8);
  group.add(statueSpot);

  const pedestalGlow = new THREE.PointLight(0xffe19c, 12, 12, 1.6);
  pedestalGlow.position.set(0, 2.6, 4.4);
  group.add(pedestalGlow);

  scene.add(group);

  const update = (elapsed: number) => {
    // Ondulation douce du drapeau du Burkina Faso
    const flag = smallFlag.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < flag.count; i++) {
      const u = (flag.getX(i) + 0.55) / 1.1;
      flag.setZ(i, Math.sin(u * 7 - elapsed * 5 + flag.getY(i) * 2) * 0.12 * u);
    }
    flag.needsUpdate = true;
    smallFlag.geometry.computeVertexNormals();
    railStar.rotation.y = elapsed * 0.9;
    portalStar.rotation.y = elapsed * 0.75;

    beams.forEach((b, i) => {
      const m = b.material as THREE.MeshBasicMaterial;
      m.opacity = 0.09 + Math.sin(elapsed * 1.15 + i * 1.4) * 0.025;
    });
  };

  return { group, position, colliders, update };
}
