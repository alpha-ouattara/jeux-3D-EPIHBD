import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { contactShadow, seeded } from './textures';
import { blend, capsule, carve, ellipsoid, sculpt, skinLimb, slab, type Sdf } from './sculpt';
import type { CircleCollider } from './environment';

export interface CharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  rightHand: THREE.Group;
}

export interface CharactersSystem {
  epiphanie: CharacterRig;
  alpha: CharacterRig;
  bouquet: THREE.Group;
  hasBouquet: () => boolean;
  transferBouquetToEpiphanie: () => void;
  setAlphaGuideTarget: (target: THREE.Vector3 | null) => void;
  animateCharacterWalk: (rig: CharacterRig, speedRatio: number, elapsed: number, holdingBouquet: boolean, waving?: boolean) => void;
  update: (dt: number, elapsed: number, playerMoving: boolean) => void;
}

interface PetalParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  life: number;
}

/** Bouquet de roses avec papier kraft et ruban doré */
function createFlowerBouquet(): THREE.Group {
  const bouquet = new THREE.Group();
  const wrap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.025, 0.3, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xd9b98c, roughness: 0.85, side: THREE.DoubleSide })
  );
  wrap.position.y = 0.09;
  wrap.castShadow = true;
  bouquet.add(wrap);

  const ribbon = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.012, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xf5c77a, roughness: 0.3, metalness: 0.6 })
  );
  ribbon.rotation.x = Math.PI / 2;
  ribbon.position.y = 0.06;
  bouquet.add(ribbon);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7a4a, roughness: 0.6 });
  const petalGeo = new THREE.SphereGeometry(0.03, 10, 8);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const leaf = new THREE.Mesh(petalGeo, leafMat);
    leaf.scale.set(0.8, 2.4, 0.2);
    leaf.position.set(Math.cos(a) * 0.12, 0.26, Math.sin(a) * 0.12);
    leaf.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8);
    bouquet.add(leaf);
  }

  const colors = [0xc9184a, 0xff8fa3, 0xfff0e6, 0xd00036, 0xff5c8a];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39996;
    const r = 0.03 * Math.sqrt(i);
    const mat = new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.6 });
    const rose = new THREE.Group();
    rose.position.set(Math.cos(a) * r, 0.31 - r * 0.45, Math.sin(a) * r);
    const heart = new THREE.Mesh(petalGeo, mat);
    rose.add(heart);
    for (let p = 0; p < 2; p++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.021 + p * 0.011, 0.008, 6, 14), mat);
      ring.rotation.x = Math.PI / 2 + p * 0.15;
      ring.position.y = 0.008 - p * 0.01;
      rose.add(ring);
    }
    bouquet.add(rose);
  }
  return bouquet;
}


function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}



/** Longues tresses fines : une seule géométrie pour rester fluide. */
function createBraids(mat: THREE.Material): THREE.Mesh {
  const rnd = seeded(5);
  const geos: THREE.BufferGeometry[] = [];
  const count = 84;
  for (let i = 0; i < count; i++) {
    // du front-côté gauche au front-côté droit en passant par l'arrière
    const a = Math.PI * 0.42 + (i / (count - 1)) * Math.PI * 1.16 + (rnd() - 0.5) * 0.05;
    const ring = i % 3;
    const sx = Math.sin(a);
    const cz = Math.cos(a);
    const top = new THREE.Vector3(sx * (0.04 + ring * 0.025), 0.268 - ring * 0.022, cz * (0.04 + ring * 0.025) - 0.01);
    const side = new THREE.Vector3(sx * 0.128, 0.15 - ring * 0.012, cz * 0.128 - 0.01);
    const behind = Math.min(-0.03, cz * 0.16);
    const neck = new THREE.Vector3(sx * 0.14, -0.04, behind - 0.025);
    const end = new THREE.Vector3(sx * (0.155 + rnd() * 0.04), -0.36 - rnd() * 0.12, behind * 0.55 - 0.09 - rnd() * 0.03);
    const curve = new THREE.CatmullRomCurve3([top, side, neck, end]);
    geos.push(new THREE.TubeGeometry(curve, 18, 0.0092, 5, false));
  }
  const merged = mergeGeometries(geos)!;
  geos.forEach((g) => g.dispose());
  return mesh(merged, mat);
}

/** Écusson scout blanc carré avec emblème coloré (poche gauche). */
function createScoutPatchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f5f4f0';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#c8cad0';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 120, 120);
  // Emblème scout stylisé (fleur de lys / flamme rouge, verte et or)
  ctx.fillStyle = '#c92a2a';
  ctx.beginPath();
  ctx.arc(64, 58, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.moveTo(64, 24);
  ctx.lineTo(78, 66);
  ctx.lineTo(50, 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b8a3e';
  ctx.fillRect(36, 86, 56, 14);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Foulard scout orange vif bordé de blanc, noué sur la poitrine. */
function createScoutNeckerchief(): THREE.Group {
  const g = new THREE.Group();
  const orange = new THREE.MeshStandardMaterial({ color: 0xe85a1c, roughness: 0.72 });
  const white = new THREE.MeshStandardMaterial({ color: 0xfaf8f4, roughness: 0.65 });

  // Tour de cou en V (passe derrière la nuque et redescend vers le nœud)
  const collarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.31, 0.105),
    new THREE.Vector3(0.058, 0.405, 0.072),
    new THREE.Vector3(0.068, 0.468, 0.008),
    new THREE.Vector3(0.0, 0.482, -0.062),
    new THREE.Vector3(-0.068, 0.468, 0.008),
    new THREE.Vector3(-0.058, 0.405, 0.072),
    new THREE.Vector3(0.0, 0.31, 0.105)
  ]);
  g.add(mesh(new THREE.TubeGeometry(collarCurve, 36, 0.0155, 8, false), orange));

  // Liseré blanc extérieur le long du foulard
  const trimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.31, 0.114),
    new THREE.Vector3(0.064, 0.405, 0.078),
    new THREE.Vector3(0.074, 0.468, 0.012),
    new THREE.Vector3(0.0, 0.484, -0.066),
    new THREE.Vector3(-0.074, 0.468, 0.012),
    new THREE.Vector3(-0.064, 0.405, 0.078),
    new THREE.Vector3(0.0, 0.31, 0.114)
  ]);
  g.add(mesh(new THREE.TubeGeometry(trimCurve, 36, 0.0045, 6, false), white));

  // Nœud du foulard sur la poitrine
  g.add(mesh(new THREE.SphereGeometry(0.022, 12, 10), orange, 0, 0.305, 0.108, 1.15, 0.9, 0.8));
  const knotStripe = mesh(new THREE.TorusGeometry(0.019, 0.0038, 6, 16), white, 0, 0.305, 0.112);
  knotStripe.rotation.y = 0.25;
  g.add(knotStripe);

  // Deux pans pendants orange bordés de blanc jusqu'à la ceinture
  [-1, 1].forEach((side) => {
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.006, 0.295, 0.108),
      new THREE.Vector3(side * 0.016, 0.215, 0.104),
      new THREE.Vector3(side * 0.022, 0.13, 0.094)
    ]);
    g.add(mesh(new THREE.TubeGeometry(tailCurve, 12, 0.013, 6, false), orange));

    const tailTrim = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.014, 0.295, 0.114),
      new THREE.Vector3(side * 0.024, 0.215, 0.11),
      new THREE.Vector3(side * 0.029, 0.13, 0.1)
    ]);
    g.add(mesh(new THREE.TubeGeometry(tailTrim, 12, 0.0038, 5, false), white));
  });

  return g;
}

interface Joints {
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  eyes: THREE.Group[];
  phase: number;
  blend: number;
  lastElapsed: number;
}

const joints = new WeakMap<THREE.Group, Joints>();

/** Personnage sculpté : corps continu, genoux et coudes qui plient, visage modelé. */
function createStylizedCharacter(kind: 'epiphanie' | 'alpha'): CharacterRig {
  const isEpi = kind === 'epiphanie';
  const root = new THREE.Group();

  const std = (color: number, roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  // Peau avec léger reflet velouté sur les contours
  const skin = new THREE.MeshPhysicalMaterial({
    color: isEpi ? 0x7a4730 : 0x6b3e28,
    roughness: 0.52,
    sheen: 0.35,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(0xb8694a)
  });
  const lips = std(isEpi ? 0x8a3542 : 0x66342b, 0.3);
  // Chemise scout bleu marine pour Épiphanie, veste bleu nuit pour Alpha
  const main = std(isEpi ? 0x273558 : 0x222f52, 0.76, { side: THREE.DoubleSide });
  const accent = std(isEpi ? 0xcab492 : 0xf4eee4, 0.78);
  const pants = std(0x191d29, 0.8);
  const shoe = std(isEpi ? 0x242836 : 0xe8e8e8, 0.4);
  const sole = std(isEpi ? 0xd6cfc3 : 0xbdb6aa, 0.7);
  const hair = std(0x120d10, 0.58);
  const eyeWhite = std(0xe6ded6, 0.2);
  const iris = std(0x24120a, 0.06);

  const hips = new THREE.Group();
  hips.position.y = 0.86;
  root.add(hips);
  const torso = new THREE.Group();
  torso.position.y = 0.02;
  hips.add(torso);

  // --- Jambes ---
  const legRadius = isEpi ? 1 : 1.04;
  const legShape = (grow: number) =>
    blend(
      0.035,
      capsule([0, -0.015, 0], [0, -0.4, 0.004], 0.078 * legRadius + grow, 0.047 + grow),
      capsule([0, -0.4, 0.004], [0, -0.8, 0], 0.046 + grow, 0.029 + grow),
      ellipsoid([0, -0.53, -0.012], [0.045 + grow, 0.12, 0.05 + grow])
    );
  const legGeo = sculpt(
    slab(legShape(0.009), -0.79, 0.06),
    [-0.11, -0.86, -0.11],
    [0.11, 0.11, 0.11],
    0.01
  );
  const shoeGeo = sculpt(
    slab(
      blend(0.04, ellipsoid([0, -0.82, 0.055], [0.05, 0.04, 0.11]), ellipsoid([0, -0.8, -0.005], [0.043, 0.045, 0.055])),
      -0.848,
      -0.7
    ),
    [-0.08, -0.87, -0.09],
    [0.08, -0.74, 0.19],
    0.007
  );
  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0, 0);
    const knee = new THREE.Group();
    knee.position.y = -0.4;
    leg.add(knee);
    hips.add(leg);
    skinLimb(legGeo.clone(), isEpi ? accent : pants, leg, knee, -0.4);
    knee.add(mesh(shoeGeo, shoe, 0, 0.4, 0));
    knee.add(mesh(new THREE.BoxGeometry(0.084, 0.014, 0.17), sole, 0, -0.451, 0.05));
    return { leg, knee };
  };
  const legL = makeLeg(-0.092);
  const legR = makeLeg(0.092);

  // --- Buste (poitrine, taille, épaules, cou d'un seul tenant) ---
  const w = isEpi ? 1 : 1.2;
  const trunk = (grow: number) =>
    blend(
      0.07,
      ellipsoid([0, 0.0, 0], [0.125 * w + grow, 0.11, 0.09 + grow]),
      ellipsoid([0, 0.16, 0.004], [0.095 * w + grow, 0.14, 0.072 + grow]),
      ellipsoid([0, 0.32, 0], [0.135 * w + grow, 0.13, 0.092 + grow]),
      capsule([-0.125 * w, 0.405, -0.005], [0.125 * w, 0.405, -0.005], 0.05 + grow, 0.05 + grow)
    );
  if (isEpi) {
    // Chemise scout bleu marine rentrée dans le pantalon beige kaki
    torso.add(mesh(sculpt(slab(trunk(0.009), 0.09, 0.455), [-0.22, 0.06, -0.15], [0.22, 0.49, 0.15], 0.01), main));
    torso.add(mesh(sculpt(slab(trunk(0), 0.42, 0.52), [-0.22, 0.4, -0.15], [0.22, 0.54, 0.15], 0.008), skin));

    // Col ouvert de la chemise scout
    [-1, 1].forEach((side) => {
      const col = mesh(new THREE.BoxGeometry(0.052, 0.022, 0.026), main, side * 0.038, 0.452, 0.052);
      col.rotation.set(0.2, side * 0.25, side * 0.42);
      torso.add(col);
    });

    // Deux poches poitrine à rabat + écusson blanc (gauche) + bande violette (droite)
    const pocketMat = std(0x202c4a, 0.8);
    [-0.062, 0.062].forEach((px) => {
      torso.add(mesh(new THREE.BoxGeometry(0.052, 0.058, 0.012), pocketMat, px, 0.305, 0.096));
      torso.add(mesh(new THREE.BoxGeometry(0.054, 0.018, 0.015), main, px, 0.33, 0.097));
    });
    const patchMat = new THREE.MeshStandardMaterial({ map: createScoutPatchTexture(), roughness: 0.65 });
    torso.add(mesh(new THREE.PlaneGeometry(0.044, 0.046), patchMat, 0.062, 0.298, 0.104));
    torso.add(mesh(new THREE.BoxGeometry(0.048, 0.016, 0.008), std(0x6b478a, 0.65), -0.062, 0.355, 0.097));

    // Foulard scout orange vif bordé de blanc
    torso.add(createScoutNeckerchief());

    // Pantalon scout beige kaki (bassin sculpté) + ceinture bleu nuit avec boucle métallique
    torso.add(mesh(sculpt(slab(trunk(0.008), -0.12, 0.11), [-0.22, -0.14, -0.14], [0.22, 0.14, 0.14], 0.01), accent));
    torso.add(mesh(new THREE.CylinderGeometry(0.114, 0.114, 0.036, 40), pants, 0, 0.11, 0, 1.01, 1, 0.84));
    torso.add(mesh(new THREE.BoxGeometry(0.036, 0.034, 0.016), std(0xd0d6de, 0.25, { metalness: 0.85 }), 0, 0.11, 0.096));
  } else {
    torso.add(mesh(sculpt(slab(trunk(0.012), -0.05, 0.47), [-0.27, -0.08, -0.16], [0.27, 0.5, 0.16], 0.01), main));
    torso.add(mesh(sculpt(slab(trunk(0.006), -0.12, -0.02), [-0.22, -0.14, -0.14], [0.22, 0.02, 0.14], 0.01), pants));
    // Chemise en V qui épouse la poitrine, ouverte entre les revers de la veste
    const chestShape = trunk(0.0155);
    const shirt: Sdf = (x, y, z) =>
      Math.max(chestShape(x, y, z), Math.abs(x) - (y - 0.2) * 0.24, 0.2 - y, y - 0.47, 0.02 - z);
    torso.add(mesh(sculpt(shirt, [-0.09, 0.17, 0], [0.09, 0.5, 0.15], 0.006), accent));
    [-1, 1].forEach((side) => {
      const collar = mesh(new THREE.BoxGeometry(0.048, 0.018, 0.022), accent, side * 0.03, 0.465, 0.06);
      collar.rotation.z = side * 0.5;
      torso.add(collar);
    });
    [0.11, 0.17].forEach((y) => torso.add(mesh(new THREE.SphereGeometry(0.009, 10, 8), hair, 0, y, 0.087)));
  }
  torso.add(mesh(sculpt(capsule([0, 0.44, -0.006], [0, 0.55, 0.004], 0.044 * w, 0.04 * w), [-0.08, 0.38, -0.08], [0.08, 0.61, 0.08], 0.008), skin));

  // --- Visage modelé ---
  const head = new THREE.Group();
  head.position.y = 0.478;
  head.scale.setScalar(1.07);
  torso.add(head);

  const jaw = isEpi ? 0.077 : 0.086;
  let face = blend(
    0.05,
    ellipsoid([0, 0.183, -0.004], [0.099, 0.112, 0.108]), // crâne
    ellipsoid([0, 0.12, 0.022], [jaw, 0.072, 0.075]), // mâchoire
    ellipsoid([0, 0.069, 0.066], [isEpi ? 0.026 : 0.034, 0.022, 0.024]) // menton
  );
  face = blend(0.045, face, ellipsoid([-0.038, 0.128, 0.064], [0.034, 0.032, 0.03]), ellipsoid([0.038, 0.128, 0.064], [0.034, 0.032, 0.03]));
  face = carve(face, ellipsoid([-0.038, 0.165, 0.112], [0.027, 0.018, 0.022]), 0.014);
  face = carve(face, ellipsoid([0.038, 0.165, 0.112], [0.027, 0.018, 0.022]), 0.014);
  face = blend(
    0.012,
    face,
    capsule([0, 0.165, 0.093], [0, 0.128, 0.111], 0.0065, 0.01), // arête du nez
    ellipsoid([-0.011, 0.124, 0.102], [0.01, 0.0085, 0.01]),
    ellipsoid([0.011, 0.124, 0.102], [0.01, 0.0085, 0.01])
  );
  head.add(mesh(sculpt(face, [-0.13, 0.03, -0.13], [0.13, 0.31, 0.14], 0.0048), skin));

  const mouth = blend(
    0.004,
    capsule([-0.022, 0.0935, 0.092], [-0.005, 0.097, 0.1015], 0.0025, 0.0055),
    capsule([0.022, 0.0935, 0.092], [0.005, 0.097, 0.1015], 0.0025, 0.0055),
    capsule([-0.013, 0.086, 0.096], [0, 0.0845, 0.1005], 0.0048, 0.0068),
    capsule([0.013, 0.086, 0.096], [0, 0.0845, 0.1005], 0.0048, 0.0068)
  );
  head.add(mesh(sculpt(mouth, [-0.035, 0.07, 0.075], [0.035, 0.11, 0.12], 0.0022), lips, 0, -0.009, 0.0016, 1.36, 1.1, 1));

  const eyes: THREE.Group[] = [];
  const small = new THREE.SphereGeometry(1, 20, 14);
  [-1, 1].forEach((side) => {
    const eye = new THREE.Group();
    eye.position.set(side * 0.037, 0.164, 0.084);
    eye.add(mesh(small, eyeWhite, 0, 0, 0, 0.0158, 0.0098, 0.011));
    eye.add(mesh(small, iris, 0, 0, 0.0092, 0.0072, 0.0074, 0.0026));
    eye.add(mesh(small, eyeWhite, 0.0025, 0.0026, 0.0118, 0.0013, 0.0013, 0.0008));
    head.add(eye);
    eyes.push(eye);
    // paupière supérieure et cils
    const lid = mesh(new THREE.TorusGeometry(0.0162, 0.0026, 6, 24, 2.4), skin, side * 0.037, 0.1615, 0.0935, 1, 0.75, 1);
    lid.rotation.z = 0.37;
    head.add(lid);
    const lash = mesh(new THREE.TorusGeometry(0.0158, 0.0012, 5, 24, 2.3), hair, side * 0.037, 0.1615, 0.096, 1, 0.72, 1);
    lash.rotation.z = 0.42;
    head.add(lash);
    const brow = mesh(new THREE.TorusGeometry(0.03, isEpi ? 0.0024 : 0.0033, 5, 24, 1.35), hair, side * 0.039, 0.1595, 0.1015);
    brow.rotation.z = 0.9 - side * 0.07;
    head.add(brow);
    const ear = mesh(new THREE.TorusGeometry(0.014, 0.0065, 8, 20), skin, side * 0.098, 0.145, 0, 1, 1.45, 1);
    ear.rotation.y = Math.PI / 2 + side * 0.25;
    head.add(ear);
  });

  if (isEpi) {
    const cap = mesh(new THREE.SphereGeometry(0.114, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, 0, 0.18, -0.008, 0.95, 1.06, 1.03);
    cap.rotation.x = -0.55;
    head.add(cap);
    const braids = createBraids(hair);
    braids.scale.set(0.9, 1, 0.94);
    head.add(braids);
    // Petite barrette rose pastel sur le côté gauche des tresses (fidèle à la vidéo)
    const clip = mesh(new THREE.BoxGeometry(0.036, 0.012, 0.009), std(0xf7a8c4, 0.35), 0.096, 0.195, 0.052);
    clip.rotation.set(0.1, -0.45, -0.25);
    head.add(clip);
    const gold = std(0xf5c77a, 0.15, { metalness: 0.95 });
    [-0.104, 0.104].forEach((x) => {
      const hoop = mesh(new THREE.TorusGeometry(0.025, 0.0032, 8, 32), gold, x, 0.101, 0.008);
      hoop.rotation.y = Math.PI / 2;
      head.add(hoop);
    });
  } else {
    const cut = mesh(new THREE.SphereGeometry(0.11, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.45), hair, 0, 0.178, -0.006, 0.95, 1.1, 1.04);
    cut.rotation.x = -0.44;
    head.add(cut);
  }

  // --- Bras et mains à cinq doigts ---
  const armShape = (side: number, grow: number) => {
    const fingers: Sdf[] = [-0.018, -0.006, 0.006, 0.018].map((z, i) =>
      capsule([0, -0.53, z], [-side * 0.008, -0.578 + Math.abs(i - 1.5) * 0.007, z * 1.1], 0.0066, 0.0052)
    );
    return blend(
      0.008,
      blend(
        0.03,
        capsule([0, 0, 0], [0, -0.25, 0], (isEpi ? 0.036 : 0.047) + grow, (isEpi ? 0.026 : 0.034) + grow),
        capsule([0, -0.25, 0], [0, -0.48, 0], (isEpi ? 0.027 : 0.034) + grow, (isEpi ? 0.018 : 0.027) + grow),
        ellipsoid([0, -0.515, 0], [0.014, 0.033, 0.027])
      ),
      ...fingers,
      capsule([0, -0.5, 0.02], [-side * 0.006, -0.545, 0.043], 0.0085, 0.0058)
    );
  };
  const makeArm = (x: number, side: number) => {
    const arm = new THREE.Group();
    arm.position.set(x, isEpi ? 0.4 : 0.41, 0);
    torso.add(arm);
    const elbow = new THREE.Group();
    elbow.position.y = -0.25;
    arm.add(elbow);
    const whole = armShape(side, 0);
    const geo = (shape: Sdf, lo: number, hi: number, cell: number) =>
      sculpt(shape, [-0.085, lo, -0.085], [0.085, hi, 0.085], cell);
    // Manches longues (chemise scout bleu marine pour Épiphanie, veste pour Alpha) + mains sculptées
    skinLimb(geo(slab(armShape(side, isEpi ? 0.005 : 0.006), -0.46, 0.08), -0.5, 0.08, 0.008), main, arm, elbow, -0.25, 0.045);
    elbow.add(mesh(geo(slab(whole, -0.6, -0.445), -0.6, -0.43, 0.0052), skin, 0, 0.25, 0));
    if (isEpi && side > 0) {
      [0xf7f4ef, 0xa82548, 0x1c161b].forEach((col, i) => {
        const b = mesh(new THREE.TorusGeometry(0.0215, 0.0045, 8, 28), std(col, 0.3), 0, -0.19 - i * 0.01, 0);
        b.rotation.x = Math.PI / 2;
        elbow.add(b);
      });
    }
    const hand = new THREE.Group();
    hand.position.set(0, -0.27, 0);
    elbow.add(hand);
    arm.rotation.z = side * 0.07;
    return { arm, elbow, hand };
  };
  const armX = isEpi ? 0.166 : 0.222;
  const left = makeArm(-armX, -1);
  const right = makeArm(armX, 1);

  if (!isEpi) root.scale.setScalar(1.06);

  joints.set(root, {
    leftKnee: legL.knee,
    rightKnee: legR.knee,
    leftElbow: left.elbow,
    rightElbow: right.elbow,
    eyes,
    phase: 0,
    blend: 0,
    lastElapsed: 0
  });

  return {
    root,
    hips,
    torso,
    head,
    leftLeg: legL.leg,
    rightLeg: legR.leg,
    leftArm: left.arm,
    rightArm: right.arm,
    rightHand: right.hand
  };
}

/**
 * Gère Épiphanie (jouable), Alpha (compagnon), le bouquet de fleurs
 * et la pluie de pétales 3D lors de la remise.
 */
export function createCharactersSystem(
  scene: THREE.Scene,
  colliders: CircleCollider[] = []
): CharactersSystem {
  const avoidObstacles = (pos: THREE.Vector3) => {
    for (const c of colliders) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const dist = Math.hypot(dx, dz);
      const min = c.radius + 0.35;
      if (dist > 0.001 && dist < min) {
        // glisse autour de l'obstacle au lieu de le traverser
        pos.x = c.x + (dx / dist) * min - (dz / dist) * 0.02;
        pos.z = c.z + (dz / dist) * min + (dx / dist) * 0.02;
      }
    }
  };
  const epiphanie = createStylizedCharacter('epiphanie');
  const alpha = createStylizedCharacter('alpha');
  const bouquet = createFlowerBouquet();

  // Positions initiales
  epiphanie.root.position.set(0, 0, 21.5);
  epiphanie.root.rotation.y = Math.PI; // Regarde vers Alpha et le Mémorial (-Z)

  alpha.root.position.set(0, 0, 14.0);
  alpha.root.rotation.y = 0; // Regarde vers Épiphanie (+Z)

  // Alpha tient le bouquet au départ
  bouquet.position.set(0, -0.02, 0.03);
  bouquet.rotation.set(1.65, 0, 0);
  alpha.rightHand.add(bouquet);

  // Ombre douce sous les pieds : les personnages sont vraiment posés au sol
  epiphanie.root.add(contactShadow(0.42, 0.42, 0.5));
  alpha.root.add(contactShadow(0.45, 0.45, 0.5));
  scene.add(epiphanie.root, alpha.root);

  let bouquetReceived = false;
  let guideTarget: THREE.Vector3 | null = null;
  const petals: PetalParticle[] = [];

  const setAlphaGuideTarget = (target: THREE.Vector3 | null) => {
    guideTarget = target ? target.clone() : null;
  };

  const spawnPetalBurst = (origin: THREE.Vector3) => {
    const colors = [0xff5c8a, 0xff9eb5, 0xf5c77a, 0xff758f, 0xffffff];
    const geo = new THREE.CircleGeometry(0.06, 16).scale(0.7, 1.25, 1);
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(origin).add(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.9,
          1.1 + Math.random() * 0.8,
          (Math.random() - 0.5) * 0.9
        )
      );
      scene.add(mesh);
      petals.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 2.8,
          1.4 + Math.random() * 2.2,
          (Math.random() - 0.5) * 2.8
        ),
        rotSpeed: new THREE.Vector3(
          Math.random() * 5,
          Math.random() * 5,
          Math.random() * 5
        ),
        life: 2.6 + Math.random() * 1.2
      });
    }
  };

  const transferBouquetToEpiphanie = () => {
    if (bouquetReceived) return;
    bouquetReceived = true;

    // Transfert réel dans le graphe de scène vers la main droite d'Épiphanie
    bouquet.position.set(0, -0.02, 0.03);
    bouquet.rotation.set(1.65, 0.1, 0.05);
    epiphanie.rightHand.add(bouquet);

    const mid = epiphanie.root.position.clone().lerp(alpha.root.position, 0.5);
    spawnPetalBurst(mid);
  };

  const animateCharacterWalk = (
    rig: CharacterRig,
    speedRatio: number,
    elapsed: number,
    holdingBouquet: boolean,
    waving = false
  ) => {
    const j = joints.get(rig.root)!;
    const dt = THREE.MathUtils.clamp(elapsed - j.lastElapsed, 0, 0.05);
    j.lastElapsed = elapsed;
    // Transition progressive arrêt <-> marche, cadence liée à la vitesse
    j.blend += ((speedRatio > 0.05 ? speedRatio : 0) - j.blend) * (1 - Math.exp(-10 * dt));
    j.phase += dt * (5 + 4.5 * j.blend) * (j.blend > 0.02 ? 1 : 0);

    const k = j.blend;
    const s = Math.sin(j.phase);
    const c = Math.cos(j.phase);
    const breath = Math.sin(elapsed * 1.9 + rig.root.id);
    const ease = 1 - Math.exp(-12 * dt);
    const to = (o: THREE.Object3D, axis: 'x' | 'y' | 'z', v: number) => {
      o.rotation[axis] += (v - o.rotation[axis]) * ease;
    };

    rig.leftLeg.rotation.x = -s * 0.5 * k;
    rig.rightLeg.rotation.x = s * 0.5 * k;
    j.leftKnee.rotation.x = Math.max(0, c) * 0.95 * k + 0.02;
    j.rightKnee.rotation.x = Math.max(0, -c) * 0.95 * k + 0.02;

    to(rig.leftArm, 'x', s * 0.42 * k);
    to(j.leftElbow, 'x', -0.15 - 0.3 * k + Math.min(0, s) * 0.25 * k);

    if (holdingBouquet) {
      to(rig.rightArm, 'x', -0.28 + breath * 0.015);
      to(rig.rightArm, 'z', 0.04);
      to(j.rightElbow, 'x', -1.3);
    } else if (waving && k < 0.1) {
      to(rig.rightArm, 'x', -0.25);
      to(rig.rightArm, 'z', 2.0);
      to(j.rightElbow, 'x', -0.2);
      j.rightElbow.rotation.z = 0.75 + Math.sin(elapsed * 7) * 0.4;
    } else {
      to(rig.rightArm, 'x', -s * 0.42 * k);
      to(rig.rightArm, 'z', 0.07);
      to(j.rightElbow, 'x', -0.15 - 0.3 * k - Math.max(0, s) * 0.25 * k);
    }
    if (!(waving && k < 0.1)) to(j.rightElbow, 'z', 0);

    // Balancement du bassin, respiration, regard vivant et clignements
    rig.hips.position.y = 0.86 + Math.abs(c) * 0.035 * k - 0.02 * k;
    rig.torso.rotation.y = s * 0.08 * k;
    rig.torso.rotation.x = 0.04 * k;
    rig.torso.scale.set(1, 1 + breath * 0.006, 1 + breath * 0.012);
    rig.head.rotation.y = -s * 0.06 * k + Math.sin(elapsed * 0.45 + rig.root.id * 3) * 0.22 * (1 - k);
    rig.head.rotation.x = Math.sin(elapsed * 0.7 + rig.root.id) * 0.03;
    const blinking = (elapsed + rig.root.id * 1.3) % 3.7 < 0.13;
    j.eyes.forEach((e) => (e.scale.y = blinking ? 0.12 : 1));
  };

  const update = (dt: number, elapsed: number, _playerMoving: boolean) => {
    // Mise à jour d'Alpha
    if (!bouquetReceived) {
      // Attend Épiphanie en se tournant doucement vers elle
      const dx = epiphanie.root.position.x - alpha.root.position.x;
      const dz = epiphanie.root.position.z - alpha.root.position.z;
      const targetAngle = Math.atan2(dx, dz);
      alpha.root.rotation.y = lerpAngle(alpha.root.rotation.y, targetAngle, dt * 4);
      animateCharacterWalk(alpha, 0, elapsed, true);
    } else if (guideTarget) {
      // Mode GUIDE (« Suis-moi ! ») : Alpha marche vers le stand suivant,
      // s'arrête et fait signe à Épiphanie si elle prend du retard ou une fois arrivé.
      const toTarget = new THREE.Vector3().subVectors(guideTarget, alpha.root.position);
      toTarget.y = 0;
      const distToTarget = toTarget.length();
      const distToEpi = alpha.root.position.distanceTo(epiphanie.root.position);

      let alphaSpeed = 0;
      let shouldWave = false;

      if (distToTarget > 2.3 && distToEpi < 7.2) {
        // Avance vers le prochain stand tout en gardant un rythme agréable
        const dir = toTarget.normalize();
        const step = Math.min(distToTarget - 2.1, 3.2 * dt);
        alpha.root.position.addScaledVector(dir, step);
        avoidObstacles(alpha.root.position);

        const moveAngle = Math.atan2(dir.x, dir.z);
        alpha.root.rotation.y = lerpAngle(alpha.root.rotation.y, moveAngle, dt * 7);
        alphaSpeed = 0.88;
      } else {
        // Se retourne vers Épiphanie et lui fait signe de venir !
        const dx = epiphanie.root.position.x - alpha.root.position.x;
        const dz = epiphanie.root.position.z - alpha.root.position.z;
        const lookAngle = Math.atan2(dx, dz);
        alpha.root.rotation.y = lerpAngle(alpha.root.rotation.y, lookAngle, dt * 5);
        shouldWave = distToEpi > 3.0;
      }

      animateCharacterWalk(alpha, alphaSpeed, elapsed, false, shouldWave);
    } else {
      // Mode balade libre après le final : suit Épiphanie à distance naturelle
      const toAlpha = new THREE.Vector3().subVectors(alpha.root.position, epiphanie.root.position);
      toAlpha.y = 0;
      const dist = toAlpha.length();

      let alphaSpeed = 0;
      if (dist > 2.25) {
        const dir = toAlpha.normalize();
        const targetPos = epiphanie.root.position.clone().addScaledVector(dir, 1.95);
        const moveVec = new THREE.Vector3().subVectors(targetPos, alpha.root.position);
        const step = Math.min(moveVec.length(), 3.8 * dt);
        moveVec.normalize().multiplyScalar(step);
        alpha.root.position.add(moveVec);
        avoidObstacles(alpha.root.position);

        const moveAngle = Math.atan2(moveVec.x, moveVec.z);
        alpha.root.rotation.y = lerpAngle(alpha.root.rotation.y, moveAngle, dt * 7);
        alphaSpeed = Math.min(1, (dist - 1.95) / 1.4);
      } else {
        const dx = epiphanie.root.position.x - alpha.root.position.x;
        const dz = epiphanie.root.position.z - alpha.root.position.z;
        const lookAngle = Math.atan2(dx, dz);
        alpha.root.rotation.y = lerpAngle(alpha.root.rotation.y, lookAngle, dt * 4.5);
      }

      animateCharacterWalk(alpha, alphaSpeed, elapsed, false);
    }

    // Mise à jour de la pluie de pétales 3D
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        petals.splice(i, 1);
        continue;
      }
      p.vel.y -= 2.2 * dt; // Gravité douce
      p.vel.x *= 0.985;
      p.vel.z *= 0.985;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotSpeed.x * dt;
      p.mesh.rotation.y += p.rotSpeed.y * dt;
      p.mesh.rotation.z += p.rotSpeed.z * dt;
      if (p.mesh.position.y < 0.04) {
        p.mesh.position.y = 0.04;
        p.vel.set(0, 0, 0);
      }
      if (p.life < 0.8) {
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = p.life / 0.8;
      }
    }
  };

  return {
    epiphanie,
    alpha,
    bouquet,
    hasBouquet: () => bouquetReceived,
    transferBouquetToEpiphanie,
    setAlphaGuideTarget,
    animateCharacterWalk,
    update
  };
}

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, t);
}
