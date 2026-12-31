import * as THREE from 'three';
import { alleySurface, contactShadow, glowTexture, grainSurface, lightPool, pavingSurface, woodSurface } from './textures';
import { createVegetation } from './vegetation';

export interface CircleCollider {
  x: number;
  z: number;
  radius: number;
}

export interface EnvironmentResult {
  colliders: CircleCollider[];
  zones: {
    chess: THREE.Vector3;
    alloco: THREE.Vector3;
    garden: THREE.Vector3;
    memorial: THREE.Vector3;
  };
  growGardenFlowers: (center?: THREE.Vector3) => void;
  update: (dt: number, elapsed: number) => void;
}

interface BloomingFlower {
  group: THREE.Group;
  age: number;
  targetScale: number;
}

/**
 * Construit toute l'esplanade pavée du Mémorial Thomas Sankara en 100 % procédural low-poly :
 * allée centrale, lampadaires chauds, arbres, bancs, massifs, et les 3 décors souvenirs.
 */
export function createEnvironment(scene: THREE.Scene): EnvironmentResult {
  const colliders: CircleCollider[] = [];
  const bloomingFlowers: BloomingFlower[] = [];

  const vegetation = createVegetation(scene);
  const poolTex = glowTexture();

  // Terre battue latéritique autour de l'esplanade
  const soil = grainSurface('#5a3a2c', 40, 40);
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(300, 300),
    new THREE.MeshStandardMaterial({ ...soil, roughness: 1 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.07;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // Esplanade pavée principale
  const esplanade = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.12, 54),
    new THREE.MeshStandardMaterial({ ...pavingSurface(12, 16), roughness: 0.78 })
  );
  esplanade.position.set(0, -0.06, 2);
  esplanade.receiveShadow = true;
  scene.add(esplanade);

  // Allée centrale en pavés terre cuite
  const centralAlley = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.04, 38),
    new THREE.MeshStandardMaterial({ ...alleySurface(2, 13), roughness: 0.72 })
  );
  centralAlley.position.set(0, 0.01, 6);
  centralAlley.receiveShadow = true;
  scene.add(centralAlley);

  const borderMat = new THREE.MeshStandardMaterial({ ...grainSurface('#d8d2c6', 0.5, 40, 8), roughness: 0.7 });
  [-2.9, 2.9].forEach((x) => {
    const border = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 38), borderMat);
    border.position.set(x, 0.045, 6);
    border.receiveShadow = true;
    border.castShadow = true;
    scene.add(border);
  });

  // --- Lampadaires solaires emblématiques (mâts vert / jaune / rouge du Mémorial) ---
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a2433, roughness: 0.5, metalness: 0.6 });
  const poleGreenMat = new THREE.MeshStandardMaterial({ color: 0x1e824c, roughness: 0.55 });
  const poleYellowMat = new THREE.MeshStandardMaterial({ color: 0xf2c849, roughness: 0.55 });
  const poleRedMat = new THREE.MeshStandardMaterial({ color: 0xc92a35, roughness: 0.55 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe8b0,
    emissive: 0xffc168,
    emissiveIntensity: 3.2
  });

  const lampZPositions = [18, 9, 0, -7.5];
  lampZPositions.forEach((z, idx) => {
    [-4.1, 4.1].forEach((x) => {
      const lamp = new THREE.Group();
      lamp.position.set(x, 0, z);
      lamp.add(contactShadow(0.55, 0.55));

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.4, 14), poleMat);
      base.position.y = 0.2;
      lamp.add(base);

      // Mât tricolore burkinabè (vert en bas, bande jaune, rouge en haut)
      const lowerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.1, 14), poleGreenMat);
      lowerPole.position.y = 1.45;
      lowerPole.castShadow = true;
      lamp.add(lowerPole);

      const midRing = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.26, 14), poleYellowMat);
      midRing.position.y = 2.63;
      lamp.add(midRing);

      const upperPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.9, 14), poleRedMat);
      upperPole.position.y = 3.71;
      upperPole.castShadow = true;
      lamp.add(upperPole);

      // Tête panneau solaire + LED chaude
      const solarHead = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.28), poleMat);
      solarHead.position.set(x < 0 ? 0.14 : -0.14, 4.72, 0);
      solarHead.rotation.z = x < 0 ? -0.15 : 0.15;
      lamp.add(solarHead);

      const headGlow = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.18), bulbMat);
      headGlow.position.set(x < 0 ? 0.14 : -0.14, 4.66, 0);
      lamp.add(headGlow);

      if (idx === 1 || idx === 3) {
        const light = new THREE.PointLight(0xffc77a, 16, 15, 1.7);
        light.position.set(x < 0 ? 0.5 : -0.5, 4.4, 0);
        lamp.add(light);
      }
      scene.add(lightPool(x * 0.86, z, 3.6, 0xffb35c, 0.17, poolTex));

      scene.add(lamp);
      colliders.push({ x, z, radius: 0.45 });
    });
  });

  // --- Arbres (feuillage détaillé, instancié) ---
  const addTree = (x: number, z: number, s: number) => {
    vegetation.addTree(x, z, s);
    const shade = contactShadow(1.1 * s, 1.1 * s, 0.6);
    shade.position.set(x, 0.02, z);
    scene.add(shade);
    colliders.push({ x, z, radius: 0.7 * s });
  };

  const treeCoords: Array<[number, number, number]> = [
    [-15.5, 19, 1.1], [15.5, 19, 1.05],
    [-16.5, 10, 1.2], [16.5, 11, 1.15],
    [-16.2, -1, 1.0], [16.2, -5, 1.2],
    [-15.5, -13, 1.15], [15.5, -13, 1.1],
    [-11.5, -20, 1.0], [11.5, -20, 1.05]
  ];
  treeCoords.forEach(([x, z, s]) => addTree(x, z, s));
  vegetation.build();

  // --- Banc public à lattes ---
  const woodMat = new THREE.MeshStandardMaterial({ ...woodSurface(), roughness: 0.6 });
  function addBench(x: number, z: number, rotY: number): void {
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);
    bench.rotation.y = rotY;
    const slat = (w: number, h: number, d: number, y: number, pz: number, rx = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodMat);
      m.position.set(0, y, pz);
      m.rotation.x = rx;
      m.castShadow = true;
      m.receiveShadow = true;
      bench.add(m);
    };
    for (let i = 0; i < 4; i++) slat(1.9, 0.05, 0.13, 0.5, -0.22 + i * 0.155);
    for (let i = 0; i < 3; i++) slat(1.9, 0.12, 0.04, 0.66 + i * 0.16, -0.29 - i * 0.025, -0.15);
    [-0.8, 0.8].forEach((lx) => {
      const parts: Array<[number, number, number, number, number]> = [
        [0.07, 0.5, 0.07, 0.25, 0.22],
        [0.07, 1.06, 0.07, 0.53, -0.31],
        [0.07, 0.06, 0.6, 0.45, -0.03],
        [0.09, 0.05, 0.52, 0.7, -0.03]
      ];
      parts.forEach(([w, h, d, y, pz]) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), poleMat);
        m.position.set(lx, y, pz);
        m.castShadow = true;
        bench.add(m);
      });
    });
    const shade = contactShadow(1.35, 0.65);
    shade.position.z = -0.05;
    bench.add(shade);
    scene.add(bench);
    colliders.push({ x, z, radius: 0.95 });
  }

  // Bancs décoratifs le long de l'esplanade
  addBench(-5.8, 13.5, Math.PI / 2);
  addBench(5.8, 13.5, -Math.PI / 2);
  addBench(5.8, -4.5, -Math.PI / 2);

  // ============================================================
  // ZONE SOUVENIR 1 : LE BANC D'ÉCHECS (« Objectif Janvier 2027 »)
  // ============================================================
  const chessZonePos = new THREE.Vector3(-9.5, 0, 5.5);
  {
    const g = new THREE.Group();
    g.position.copy(chessZonePos);

    // Table d'échecs
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.76, 7), poleMat);
    leg.position.y = 0.38;
    g.add(leg);

    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 1.35), woodMat);
    tableTop.position.y = 0.78;
    tableTop.castShadow = true;
    g.add(tableTop);

    // Échiquier 8x8 et pièces tournées
    const sqSize = 0.135;
    const whiteSq = new THREE.MeshStandardMaterial({ color: 0xf4e8d4, roughness: 0.4 });
    const darkSq = new THREE.MeshStandardMaterial({ color: 0x4a3024, roughness: 0.4 });
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = new THREE.Mesh(new THREE.BoxGeometry(sqSize, 0.03, sqSize), (r + c) % 2 === 0 ? whiteSq : darkSq);
        sq.position.set((c - 3.5) * sqSize, 0.845, (r - 3.5) * sqSize);
        sq.receiveShadow = true;
        g.add(sq);
      }
    }
    const whitePieceMat = new THREE.MeshStandardMaterial({ color: 0xfff3dd, roughness: 0.25 });
    const blackPieceMat = new THREE.MeshStandardMaterial({ color: 0x1e1614, roughness: 0.25 });
    const profile = (h: number) =>
      [[0, 0], [0.05, 0], [0.05, 0.08], [0.028, 0.2], [0.018, 0.6], [0.036, 0.66], [0.02, 0.72], [0.034, 0.86], [0.02, 0.98], [0, 1]]
        .map(([px, py]) => new THREE.Vector2(px, py * h));
    const piece = (file: number, rank: number, white: boolean, h: number) => {
      const p = new THREE.Mesh(new THREE.LatheGeometry(profile(h), 14), white ? whitePieceMat : blackPieceMat);
      p.position.set((file - 3.5) * sqSize, 0.86, (3.5 - rank) * sqSize);
      p.castShadow = true;
      g.add(p);
    };
    piece(5, 2, true, 0.27);  // Dame blanche en f3
    piece(2, 3, true, 0.2);   // Fou en c4
    piece(4, 0, true, 0.3);
    piece(4, 7, false, 0.3);  // Roi noir
    piece(3, 7, false, 0.26);
    piece(2, 5, false, 0.18);
    for (let f = 0; f < 8; f++) {
      if (f !== 4) piece(f, 1, true, 0.13);
      if (f !== 5) piece(f, 6, false, 0.13);
    }

    scene.add(g);
    colliders.push({ x: chessZonePos.x, z: chessZonePos.z, radius: 0.95 });

    // Deux bancs face à face autour de la table d'échecs
    addBench(chessZonePos.x, chessZonePos.z - 1.55, 0);
    addBench(chessZonePos.x, chessZonePos.z + 1.55, Math.PI);
  }

  // ============================================================
  // ZONE SOUVENIR 2 : KIOSQUE « ALLOCO & PHARMACIE ÉPIPHANITAMOL »
  // ============================================================
  const allocoZonePos = new THREE.Vector3(10.2, 0, 1.5);
  {
    const g = new THREE.Group();
    g.position.set(allocoZonePos.x + 1.2, 0, allocoZonePos.z);
    g.rotation.y = -Math.PI / 2;

    // Comptoir du kiosque
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.15, 1.6),
      new THREE.MeshStandardMaterial({ ...woodSurface(), color: 0xc98f86, roughness: 0.7 })
    );
    counter.position.y = 0.575;
    counter.castShadow = true;
    g.add(counter);

    const counterTop = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.12, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xf0d6b2, roughness: 0.6 })
    );
    counterTop.position.y = 1.18;
    g.add(counterTop);

    // Poteaux du kiosque
    [-1.45, 1.45].forEach((px) => {
      [-0.65, 0.65].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 6), woodMat);
        post.position.set(px, 1.55, pz);
        g.add(post);
      });
    });

    // Auvent rayé chaleureux (corail & crème)
    for (let i = 0; i < 6; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.12, 2.2),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0xe05d68 : 0xfbf1e2,
          roughness: 0.7
        })
      );
      stripe.position.set(-1.45 + i * 0.58, 2.95, 0.05);
      stripe.rotation.x = 0.14;
      stripe.castShadow = true;
      g.add(stripe);
    }

    // Enseigne lumineuse dorée + croix pharmacie verte stylisée
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.5, 0.12),
      new THREE.MeshStandardMaterial({
        color: 0x261830,
        emissive: 0x3b2247,
        emissiveIntensity: 0.6
      })
    );
    signBoard.position.set(0, 3.42, 0.65);
    g.add(signBoard);

    const crossMat = new THREE.MeshStandardMaterial({
      color: 0x58e09b,
      emissive: 0x35c97e,
      emissiveIntensity: 1.2
    });
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.15), crossMat);
    crossH.position.set(-0.72, 3.42, 0.66);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.15), crossMat);
    crossV.position.set(-0.72, 3.42, 0.66);
    g.add(crossH, crossV);

    // Assiette d'allocos dorés sur le comptoir
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.24, 0.06, 28),
      new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.4 })
    );
    plate.position.set(0.35, 1.27, 0.25);
    g.add(plate);

    const allocoMat = new THREE.MeshStandardMaterial({ color: 0xd9871f, roughness: 0.35 });
    for (let i = 0; i < 6; i++) {
      const slice = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), allocoMat);
      slice.position.set(
        0.35 + Math.cos(i * 1.1) * 0.12,
        1.32 + (i % 2) * 0.04,
        0.25 + Math.sin(i * 1.1) * 0.12
      );
      slice.rotation.y = i * 0.7;
      slice.scale.set(1, 0.42, 1.35);
      g.add(slice);
    }

    // Clin d'œil perso : son joli gobelet à couvercle & paille rose (« drink water »)
    const tumblerCup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.085, 0.28, 24),
      new THREE.MeshStandardMaterial({
        color: 0xffeef4,
        transparent: true,
        opacity: 0.78,
        roughness: 0.25
      })
    );
    tumblerCup.position.set(-0.42, 1.38, 0.26);
    g.add(tumblerCup);

    const pinkLidMat = new THREE.MeshStandardMaterial({ color: 0xf7a1c4, roughness: 0.4 });
    const tumblerLid = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 24), pinkLidMat);
    tumblerLid.position.set(-0.42, 1.53, 0.26);
    g.add(tumblerLid);

    const tumblerStraw = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 6), pinkLidMat);
    tumblerStraw.position.set(-0.4, 1.62, 0.26);
    tumblerStraw.rotation.z = -0.18;
    g.add(tumblerStraw);

    const kioskLight = new THREE.PointLight(0xffc987, 9, 10, 1.7);
    kioskLight.position.set(0, 2.55, 0.8);
    g.add(kioskLight);

    scene.add(g);
    colliders.push({ x: allocoZonePos.x + 1.2, z: allocoZonePos.z, radius: 1.75 });
  }

  // ============================================================
  // ZONE SOUVENIR 3 : JARDIN CRÉATIF (« Plantes & WATE CRÉATIONS »)
  // ============================================================
  const gardenZonePos = new THREE.Vector3(-9.5, 0, -6.5);
  {
    const g = new THREE.Group();
    g.position.copy(gardenZonePos);

    // Parterre circulaire en pierre basse
    const planter = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.45, 0.22, 48),
      new THREE.MeshStandardMaterial({ ...grainSurface('#76665f', 6, 1, 17), roughness: 0.9 })
    );
    planter.position.y = 0.11;
    planter.receiveShadow = true;
    g.add(planter);

    // Pots de plantes colorés
    const potColors = [0xd96b52, 0xe8a855, 0x5ca689, 0xc76d8e];
    const potOffsets: Array<[number, number, number]> = [
      [-1.3, 0.22, -0.7],
      [-0.7, 0.22, -1.4],
      [1.2, 0.22, -0.8],
      [1.4, 0.22, 0.5]
    ];
    potOffsets.forEach(([px, py, pz], idx) => {
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.19, 0.38, 24),
        new THREE.MeshStandardMaterial({ color: potColors[idx % potColors.length], roughness: 0.65, flatShading: true })
      );
      pot.position.set(px, py + 0.19, pz);
      pot.castShadow = true;
      g.add(pot);

      const leafMat = new THREE.MeshStandardMaterial({ color: 0x3da36d, roughness: 0.55 });
      const leafGeo = new THREE.SphereGeometry(0.1, 10, 8);
      for (let l = 0; l < 14; l++) {
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        const a = l * 2.39996;
        const lean = 0.25 + (l / 14) * 0.9;
        leaf.scale.set(0.45, 2.1 - lean, 0.14);
        leaf.position.set(px + Math.cos(a) * lean * 0.16, py + 0.56 - lean * 0.08, pz + Math.sin(a) * lean * 0.16);
        leaf.rotation.set(Math.sin(a) * lean, 0, -Math.cos(a) * lean);
        leaf.castShadow = true;
        g.add(leaf);
      }
    });

    // Chevalet de peinture miniature (WATE CRÉATIONS)
    const easel = new THREE.Group();
    easel.position.set(0.2, 0.22, -0.5);
    easel.rotation.y = 0.45;

    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.65, 6), woodMat);
    legL.position.set(-0.28, 0.8, 0);
    legL.rotation.z = -0.14;
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.65, 6), woodMat);
    legR.position.set(0.28, 0.8, 0);
    legR.rotation.z = 0.14;
    const legBack = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), woodMat);
    legBack.position.set(0, 0.78, -0.35);
    legBack.rotation.x = 0.35;
    easel.add(legL, legR, legBack);

    const canvasBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.92, 0.05),
      new THREE.MeshStandardMaterial({
        color: 0xffd59e,
        emissive: 0x452242,
        emissiveIntensity: 0.45,
        roughness: 0.6
      })
    );
    canvasBoard.position.set(0, 1.15, 0.06);
    canvasBoard.rotation.x = -0.12;
    easel.add(canvasBoard);

    // Petites touches de peinture colorées sur la toile
    const paintColors = [0xff6b8b, 0xf5c77a, 0x6ce5c2];
    paintColors.forEach((col, i) => {
      const dab = new THREE.Mesh(
        new THREE.CircleGeometry(0.14, 24),
        new THREE.MeshBasicMaterial({ color: col })
      );
      dab.position.set(-0.14 + i * 0.15, 1.15 + (i % 2 === 0 ? 0.1 : -0.08), 0.092);
      dab.rotation.x = -0.12;
      easel.add(dab);
    });

    g.add(easel);

    const gardenLight = new THREE.PointLight(0xffb5c8, 7.5, 9, 1.7);
    gardenLight.position.set(0, 2.2, 0);
    g.add(gardenLight);

    scene.add(g);
    colliders.push({ x: gardenZonePos.x, z: gardenZonePos.z - 0.4, radius: 1.2 });
  }

  // --- Fonction "Faire fleurir" : crée des fleurs lumineuses 3D dynamiques ---
  const flowerColors = [0xff758f, 0xf5c77a, 0xff9ec7, 0x7ef2c8, 0xc39bff];
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3eb370, roughness: 0.7 });

  const petalGeo = new THREE.SphereGeometry(0.09, 10, 8);
  const heartMat = new THREE.MeshStandardMaterial({ color: 0xffc83d, emissive: 0x8a5a00 });

  const growGardenFlowers = (center?: THREE.Vector3) => {
    const origin = center ?? gardenZonePos;
    for (let i = 0; i < 14; i++) {
      const fGroup = new THREE.Group();
      const angle = (i / 14) * Math.PI * 2 + Math.random() * 0.35;
      const dist = 1.4 + Math.random() * 2.6;
      fGroup.position.set(
        origin.x + Math.cos(angle) * dist,
        0.02,
        origin.z + Math.sin(angle) * dist
      );

      const stemH = 0.35 + Math.random() * 0.35;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, stemH, 5), stemMat);
      stem.position.y = stemH / 2;
      fGroup.add(stem);

      const petalCol = flowerColors[Math.floor(Math.random() * flowerColors.length)];
      const petalMat = new THREE.MeshStandardMaterial({
        color: petalCol,
        emissive: petalCol,
        emissiveIntensity: 0.35,
        roughness: 0.45
      });
      const bloom = new THREE.Group();
      bloom.position.y = stemH + 0.03;
      for (let p = 0; p < 7; p++) {
        const pivot = new THREE.Group();
        pivot.rotation.y = (p / 7) * Math.PI * 2;
        const petal = new THREE.Mesh(petalGeo, petalMat);
        petal.scale.set(0.55, 0.16, 1);
        petal.position.set(0, 0.025, 0.085);
        petal.rotation.x = -0.45;
        pivot.add(petal);
        bloom.add(pivot);
      }
      const heart = new THREE.Mesh(petalGeo, heartMat);
      heart.scale.setScalar(0.5);
      heart.position.y = 0.02;
      bloom.add(heart);
      fGroup.add(bloom);

      fGroup.scale.setScalar(0.01);
      scene.add(fGroup);
      bloomingFlowers.push({
        group: fGroup,
        age: 0,
        targetScale: 0.85 + Math.random() * 0.55
      });
    }
  };

  // Quelques fleurs initiales dans le jardin créatif
  growGardenFlowers(gardenZonePos);

  [chessZonePos, allocoZonePos, gardenZonePos].forEach((p) => {
    scene.add(lightPool(p.x, p.z, 4.2, 0xffa860, 0.12, poolTex));
  });

  const update = (dt: number, elapsed: number) => {
    vegetation.update(elapsed);
    for (const f of bloomingFlowers) {
      if (f.age < 1) {
        f.age = Math.min(1, f.age + dt * 2.1);
        // Overshoot élastique doux
        const t = f.age;
        const ease = 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI) * 0.14;
        f.group.scale.setScalar(ease * f.targetScale);
      } else {
        f.group.rotation.y = Math.sin(elapsed * 1.4 + f.group.position.x) * 0.15;
      }
    }
  };

  return {
    colliders,
    zones: {
      chess: chessZonePos,
      alloco: allocoZonePos,
      garden: gardenZonePos,
      memorial: new THREE.Vector3(0, 0, -8.5)
    },
    growGardenFlowers,
    update
  };
}
