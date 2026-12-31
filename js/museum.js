import * as THREE from 'three';

const CFG = window.MUSEUM_CONFIG;
document.title = CFG.pageTitle || 'Joyeux Anniversaire ❤️';

// ============================================================
// 1. MOTEUR AUDIO (MP3 perso OU piano romantique synthétisé)
// ============================================================
class AudioEngine {
  constructor() {
    this.muted = false;
    this.started = false;
    this.audioEl = null;
    this.ctx = null;
    this.masterGain = null;
    this.synthTimer = null;
    this.usingFile = false;
  }

  async start() {
    if (this.started) return;
    this.started = true;

    const src = CFG.audio?.src;
    const vol = CFG.audio?.volume ?? 0.65;

    if (src) {
      try {
        const audio = new Audio(src);
        audio.loop = true;
        audio.volume = this.muted ? 0 : vol;
        await audio.play();
        this.audioEl = audio;
        this.usingFile = true;
        return;
      } catch (_err) {
        // Fichier audio/music.mp3 absent : on bascule sur le piano doux intégré
      }
    }

    this.startAmbientPiano();
  }

  startAmbientPiano() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.16;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1150;

    filter.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Progression douce : Fmaj7 -> Cmaj7 -> Dm7 -> Am7
    const chords = [
      [174.61, 220.0, 261.63, 329.63],
      [130.81, 196.0, 246.94, 329.63],
      [146.83, 220.0, 261.63, 349.23],
      [110.0, 164.81, 220.0, 261.63]
    ];
    let step = 0;

    const playChord = () => {
      if (!this.ctx || this.ctx.state === 'closed') return;
      const now = this.ctx.currentTime;
      const notes = chords[step % chords.length];
      step++;

      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        env.gain.setValueAtTime(0.0001, now + idx * 0.08);
        env.gain.exponentialRampToValueAtTime(idx === 0 ? 0.28 : 0.16, now + idx * 0.08 + 0.35);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);

        osc.connect(env);
        env.connect(filter);
        osc.start(now + idx * 0.08);
        osc.stop(now + 3.8);
      });
    };

    playChord();
    this.synthTimer = setInterval(playChord, 3400);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.audioEl) {
      this.audioEl.volume = this.muted ? 0 : (CFG.audio?.volume ?? 0.65);
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.16, this.ctx.currentTime, 0.08);
    }
    return this.muted;
  }
}

const audioEngine = new AudioEngine();

// ============================================================
// 2. INITIALISATION THREE.JS
// ============================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x16080d);
scene.fog = new THREE.FogExp2(0x16080d, 0.014);

const camera = new THREE.PerspectiveCamera(
  52,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
camera.position.set(0.0, 2.2, 10.6);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

// ============================================================
// 3. TEXTURES PROCÉDURALES (MARBRE, TAPIS, TABLEAUX)
// ============================================================
function createMarbleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#efe5d8';
  ctx.fillRect(0, 0, 512, 512);

  // Veines douces de travertin/marbre
  for (let i = 0; i < 28; i++) {
    ctx.beginPath();
    ctx.strokeStyle = `rgba(182, 160, 140, ${0.06 + Math.random() * 0.08})`;
    ctx.lineWidth = 1 + Math.random() * 3;
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.moveTo(x, y);
    for (let j = 0; j < 6; j++) {
      x += (Math.random() - 0.5) * 140;
      y += (Math.random() - 0.5) * 140;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Joints de dalles subtils
  ctx.strokeStyle = 'rgba(150, 128, 110, 0.14)';
  ctx.lineWidth = 1.5;
  for (let p = 0; p <= 512; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlaceholderArtworkTexture(memory, index) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');

  const [c1, c2] = memory.placeholderTheme || ['#c97b8e', '#4f1b2d'];
  const grad = ctx.createLinearGradient(0, 0, 768, 960);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 960);

  // Halo lumineux artistique
  const rad = ctx.createRadialGradient(384, 380, 30, 384, 380, 340);
  rad.addColorStop(0, 'rgba(255, 244, 232, 0.34)');
  rad.addColorStop(1, 'rgba(255, 244, 232, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 768, 960);

  // Cadre fin intérieur
  ctx.strokeStyle = 'rgba(255, 245, 235, 0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, 684, 876);

  // Petit cœur central
  ctx.fillStyle = 'rgba(255, 248, 240, 0.9)';
  ctx.font = '600 96px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('♡', 384, 415);

  // Numéro de souvenir
  ctx.fillStyle = 'rgba(255, 238, 210, 0.8)';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(`SOUVENIR N° 0${index + 1}`, 384, 510);

  // Titre du souvenir
  ctx.fillStyle = '#fff9f2';
  ctx.font = 'italic 600 46px Georgia, serif';
  ctx.fillText(memory.title, 384, 585);

  // Indice discret pour l'utilisateur
  ctx.fillStyle = 'rgba(255, 245, 235, 0.55)';
  ctx.font = '400 20px sans-serif';
  ctx.fillText(`Dépose ${memory.image} pour afficher ta photo`, 384, 860);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function loadArtworkTexture(memory, index, material) {
  // Placeholder élégant immédiat
  material.map = createPlaceholderArtworkTexture(memory, index);
  material.needsUpdate = true;

  if (!memory.image) return;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    // Recadrage "cover" propre sans déformation
    const targetW = 768;
    const targetH = 960;
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');

    const imgRatio = img.width / img.height;
    const targetRatio = targetW / targetH;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;

    if (imgRatio > targetRatio) {
      sw = img.height * targetRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / targetRatio;
      sy = (img.height - sh) / 2;
    }

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    material.map = tex;
    material.needsUpdate = true;
  };
  img.src = memory.image;
}

function createScreenPreviewTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fcf7f0';
  ctx.fillRect(0, 0, 1024, 540);

  // Dessin minimaliste de chat
  ctx.strokeStyle = '#2d1c20';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(468, 175);
  ctx.lineTo(482, 130);
  ctx.lineTo(500, 162);
  ctx.lineTo(524, 162);
  ctx.lineTo(542, 130);
  ctx.lineTo(556, 175);
  ctx.quadraticCurveTo(568, 225, 512, 228);
  ctx.quadraticCurveTo(456, 225, 468, 175);
  ctx.stroke();

  // Yeux
  ctx.fillStyle = '#2d1c20';
  ctx.beginPath();
  ctx.arc(496, 192, 5, 0, Math.PI * 2);
  ctx.arc(528, 192, 5, 0, Math.PI * 2);
  ctx.fill();

  // Question
  ctx.fillStyle = '#2a1a1d';
  ctx.font = '600 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(CFG.questionScreen.initialQuestion, 512, 295);

  // Bouton OUI
  ctx.fillStyle = '#2ea67a';
  ctx.fillRect(350, 340, 145, 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px sans-serif';
  ctx.fillText(CFG.questionScreen.yesLabel, 422, 380);

  // Bouton NON
  ctx.fillStyle = '#d94646';
  ctx.fillRect(528, 340, 145, 62);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(CFG.questionScreen.noLabel, 600, 380);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================
// 4. CONSTRUCTION DU MUSÉE 3D & DE LA SALLE AUX BOUGIES
// ============================================================
const galleryGroup = new THREE.Group();
scene.add(galleryGroup);

// Lumières générales
const ambientLight = new THREE.AmbientLight(0xffe9dc, 0.72);
scene.add(ambientLight);

const hemiLight = new THREE.HemisphereLight(0xfff1e0, 0x3b1522, 0.45);
scene.add(hemiLight);

// Matériaux architecture
const marbleMat = new THREE.MeshStandardMaterial({
  map: createMarbleTexture(),
  roughness: 0.28,
  metalness: 0.06
});
const creamWallMat = new THREE.MeshStandardMaterial({
  color: 0xf1e8dc,
  roughness: 0.82
});
const burgundyWallMat = new THREE.MeshStandardMaterial({
  color: 0x4b1525,
  roughness: 0.76
});
const darkWoodMat = new THREE.MeshStandardMaterial({
  color: 0x2d1b16,
  roughness: 0.65
});
const ceilingMat = new THREE.MeshStandardMaterial({
  color: 0x191215,
  roughness: 0.9
});
const goldMat = new THREE.MeshStandardMaterial({
  color: 0xd4af6a,
  roughness: 0.32,
  metalness: 0.72
});

// Sol continu (Galerie + Salle finale)
const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 60), marbleMat);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, 0, -16);
floor.receiveShadow = true;
galleryGroup.add(floor);

// Plafond continu
const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(16, 60), ceilingMat);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.set(0, 6.8, -16);
galleryGroup.add(ceiling);

// Poutres de plafond
for (let z = 10; z >= -42; z -= 4.2) {
  const beam = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.28, 0.32), darkWoodMat);
  beam.position.set(0, 6.66, z);
  galleryGroup.add(beam);
}

// --- GALERIE PRINCIPALE (z = 11 à z = -24, x = ±6.8) ---
const wallLen = 35;
const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.8, wallLen), creamWallMat);
leftWall.position.set(-6.8, 3.4, -6.5);
leftWall.receiveShadow = true;
galleryGroup.add(leftWall);

const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.8, wallLen), creamWallMat);
rightWall.position.set(6.8, 3.4, -6.5);
rightWall.receiveShadow = true;
galleryGroup.add(rightWall);

// Plinthes bois
const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.35, wallLen), darkWoodMat);
leftBase.position.set(-6.78, 0.175, -6.5);
galleryGroup.add(leftBase);

const rightBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.35, wallLen), darkWoodMat);
rightBase.position.set(6.78, 0.175, -6.5);
galleryGroup.add(rightBase);

// Mur d'entrée bordeaux (derrière le couple au début)
const entranceWall = new THREE.Mesh(new THREE.BoxGeometry(14.2, 6.8, 0.5), burgundyWallMat);
entranceWall.position.set(0, 3.4, 11.0);
galleryGroup.add(entranceWall);

// Arche de séparation vers la salle aux bougies (z = -24)
const archLeft = new THREE.Mesh(new THREE.BoxGeometry(4.4, 6.8, 0.7), burgundyWallMat);
archLeft.position.set(-4.7, 3.4, -24.0);
galleryGroup.add(archLeft);

const archRight = new THREE.Mesh(new THREE.BoxGeometry(4.4, 6.8, 0.7), burgundyWallMat);
archRight.position.set(4.7, 3.4, -24.0);
galleryGroup.add(archRight);

const archTop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.8, 0.7), burgundyWallMat);
archTop.position.set(0, 5.9, -24.0);
galleryGroup.add(archTop);

// Moulure dorée de l'arche
const archTrim = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.12, 0.78), goldMat);
archTrim.position.set(0, 5.02, -24.0);
galleryGroup.add(archTrim);

// Lumières de la galerie
for (let z = 6; z >= -20; z -= 6.5) {
  const hallLight = new THREE.PointLight(0xffead2, 16, 18, 1.6);
  hallLight.position.set(0, 5.8, z);
  galleryGroup.add(hallLight);
}

// --- TABLEAUX ENCADRÉS DE LA GALERIE ---
const artworkPositions = [
  { z: 1.5, side: 'left' },
  { z: -3.2, side: 'right' },
  { z: -8.0, side: 'left' },
  { z: -12.8, side: 'right' },
  { z: -17.4, side: 'left' },
  { z: -21.2, side: 'right' }
];

const artworkMeshes = [];
const memories = CFG.memories || [];

memories.forEach((mem, idx) => {
  const slot = artworkPositions[idx] || { z: 1.5 - idx * 4.5, side: idx % 2 === 0 ? 'left' : 'right' };
  const side = mem.side || slot.side;
  const isLeft = side === 'left';
  const xWall = isLeft ? -6.54 : 6.54;

  const frameGroup = new THREE.Group();
  frameGroup.position.set(xWall, 2.75, slot.z);
  frameGroup.rotation.y = isLeft ? Math.PI / 2 : -Math.PI / 2;

  // Cadre extérieur doré/bois
  const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(2.68, 3.28, 0.14), goldMat);
  outerFrame.castShadow = true;
  frameGroup.add(outerFrame);

  // Passe-partout crème
  const matBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.42, 3.02, 0.15),
    new THREE.MeshStandardMaterial({ color: 0xfaf5ee, roughness: 0.9 })
  );
  frameGroup.add(matBoard);

  // Toile / Photo
  const artMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.04
  });
  loadArtworkTexture(mem, idx, artMat);

  const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 2.68), artMat);
  artPlane.position.z = 0.085;
  artPlane.userData = { memoryIndex: idx };
  frameGroup.add(artPlane);
  artworkMeshes.push(artPlane);

  // Lampe de musée dorée au-dessus du tableau
  const lampBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.95, 12), goldMat);
  lampBar.rotation.z = Math.PI / 2;
  lampBar.position.set(0, 1.92, 0.42);
  frameGroup.add(lampBar);

  const artLight = new THREE.PointLight(0xffe6c2, 6.5, 6.5, 1.8);
  artLight.position.set(0, 1.75, 0.85);
  frameGroup.add(artLight);

  galleryGroup.add(frameGroup);
});

// --- SALLE FINALE AUX BOUGIES (z = -24 à z = -43) ---
const finaleLeft = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.8, 19.5), burgundyWallMat);
finaleLeft.position.set(-7.2, 3.4, -33.75);
galleryGroup.add(finaleLeft);

const finaleRight = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.8, 19.5), burgundyWallMat);
finaleRight.position.set(7.2, 3.4, -33.75);
galleryGroup.add(finaleRight);

const finaleBack = new THREE.Mesh(new THREE.BoxGeometry(14.8, 6.8, 0.5), burgundyWallMat);
finaleBack.position.set(0, 3.4, -43.2);
galleryGroup.add(finaleBack);

// Tapis rouge royal
const carpet = new THREE.Mesh(
  new THREE.BoxGeometry(4.1, 0.03, 17.5),
  new THREE.MeshStandardMaterial({ color: 0x8f1830, roughness: 0.92 })
);
carpet.position.set(0, 0.015, -31.8);
carpet.receiveShadow = true;
galleryGroup.add(carpet);

// Bordures dorées du tapis rouge
[-2.02, 2.02].forEach((xPos) => {
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 17.5), goldMat);
  trim.position.set(xPos, 0.018, -31.8);
  galleryGroup.add(trim);
});

// Pétales de roses 3D éparpillés sur le tapis
const petalGeo = new THREE.CircleGeometry(0.09, 7);
const petalMat = new THREE.MeshStandardMaterial({
  color: 0xd92647,
  roughness: 0.65,
  side: THREE.DoubleSide
});
const petalCount = 210;
const petalInstanced = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
const dummy = new THREE.Object3D();
for (let i = 0; i < petalCount; i++) {
  dummy.position.set(
    (Math.random() - 0.5) * 4.4,
    0.042 + Math.random() * 0.01,
    -23.8 - Math.random() * 16.2
  );
  dummy.rotation.set(-Math.PI / 2 + (Math.random() - 0.5) * 0.25, Math.random() * Math.PI * 2, 0);
  const s = 0.65 + Math.random() * 0.9;
  dummy.scale.set(s, s * 1.35, s);
  dummy.updateMatrix();
  petalInstanced.setMatrixAt(i, dummy.matrix);
}
galleryGroup.add(petalInstanced);

// Bougies vacillantes de chaque côté du tapis
const candleFlames = [];
const candleLights = [];
const waxMat = new THREE.MeshStandardMaterial({ color: 0xfbf2e3, roughness: 0.55 });
const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc864 });

for (let i = 0; i < 10; i++) {
  const zPos = -25.4 - i * 1.55;
  [-2.55, 2.55].forEach((xBase, sideIdx) => {
    const h = 0.28 + ((i + sideIdx) % 3) * 0.14;
    const xPos = xBase + (sideIdx === 0 ? -1 : 1) * (i % 2 === 0 ? 0 : 0.28);

    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, h, 12), waxMat);
    wax.position.set(xPos, h / 2, zPos);
    galleryGroup.add(wax);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.12, 8), flameMat);
    flame.position.set(xPos, h + 0.075, zPos);
    flame.userData = { baseY: h + 0.075, phase: Math.random() * Math.PI * 2 };
    galleryGroup.add(flame);
    candleFlames.push(flame);

    // On place une vraie lumière dynamique toutes les 2 bougies pour rester à 60 FPS sur mobile
    if (i % 2 === 0) {
      const cLight = new THREE.PointLight(0xffa74d, 4.2, 6.2, 1.9);
      cLight.position.set(xPos, h + 0.25, zPos);
      cLight.userData = { baseIntensity: 4.2, phase: Math.random() * Math.PI * 2 };
      galleryGroup.add(cLight);
      candleLights.push(cLight);
    }
  });
}

// Grand écran sur le mur du fond
const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.65, 0.22), goldMat);
screenFrame.position.set(0, 3.25, -42.85);
galleryGroup.add(screenFrame);

const screenCanvasMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(8.15, 4.3),
  new THREE.MeshBasicMaterial({ map: createScreenPreviewTexture() })
);
screenCanvasMesh.position.set(0, 3.25, -42.72);
galleryGroup.add(screenCanvasMesh);

const screenGlow = new THREE.PointLight(0xfff0df, 10, 14, 1.6);
screenGlow.position.set(0, 3.2, -40.8);
galleryGroup.add(screenGlow);

// Pupitre avec la lettre à droite
const podiumGroup = new THREE.Group();
podiumGroup.position.set(4.55, 0, -39.3);
podiumGroup.rotation.y = -0.35;

const podiumBody = new THREE.Mesh(
  new THREE.BoxGeometry(1.75, 1.05, 0.9),
  new THREE.MeshStandardMaterial({ color: 0xf3eadf, roughness: 0.6 })
);
podiumBody.position.y = 0.525;
podiumGroup.add(podiumBody);

const podiumTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.02), darkWoodMat);
podiumTop.position.y = 1.08;
podiumGroup.add(podiumTop);

// Enveloppe + sceau de cire rouge sur le pupitre
const envelope = new THREE.Mesh(
  new THREE.BoxGeometry(0.54, 0.03, 0.38),
  new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.7 })
);
envelope.position.set(0, 1.14, 0.02);
envelope.rotation.y = 0.14;
podiumGroup.add(envelope);

const waxSeal = new THREE.Mesh(
  new THREE.CylinderGeometry(0.055, 0.055, 0.015, 16),
  new THREE.MeshStandardMaterial({ color: 0xc2203e, roughness: 0.35 })
);
waxSeal.position.set(0, 1.16, 0.02);
podiumGroup.add(waxSeal);

const podiumLight = new THREE.PointLight(0xffe1b5, 5, 5, 1.8);
podiumLight.position.set(0, 2.2, 0.4);
podiumGroup.add(podiumLight);

galleryGroup.add(podiumGroup);

// ============================================================
// 5. AVATARS 3D STYLISÉS (LUI & ELLE) + BOUQUET DE ROSES
// ============================================================
function createRoseBouquet() {
  const bouquet = new THREE.Group();

  // Cône en papier crème
  const wrap = new THREE.Mesh(
    new THREE.ConeGeometry(0.15, 0.36, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xf7efe4, roughness: 0.85, side: THREE.DoubleSide })
  );
  wrap.rotation.x = Math.PI;
  wrap.position.y = 0.12;
  bouquet.add(wrap);

  // Ruban bordeaux
  const ribbon = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.014, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xb81d3a, roughness: 0.4 })
  );
  ribbon.rotation.x = Math.PI / 2;
  ribbon.position.y = 0.06;
  bouquet.add(ribbon);

  // Feuillage vert
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6b3e, roughness: 0.7 });
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), leafMat);
    leaf.scale.set(1.2, 0.4, 0.8);
    leaf.position.set(Math.cos(angle) * 0.09, 0.28, Math.sin(angle) * 0.09);
    bouquet.add(leaf);
  }

  // 7 roses rouges
  const roseMat = new THREE.MeshStandardMaterial({ color: 0xd91c3e, roughness: 0.45 });
  const offsets = [
    [0, 0.34, 0],
    [0.075, 0.31, 0.04],
    [-0.075, 0.31, 0.04],
    [0.045, 0.31, -0.07],
    [-0.045, 0.31, -0.07],
    [0, 0.30, 0.085],
    [0.085, 0.29, -0.02]
  ];
  offsets.forEach(([x, y, z]) => {
    const rose = new THREE.Mesh(new THREE.DodecahedronGeometry(0.046, 0), roseMat);
    rose.position.set(x, y, z);
    bouquet.add(rose);
  });

  return bouquet;
}

function createAvatar(style) {
  const isBoy = style === 'boy';
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0c7a8, roughness: 0.65 });
  const topMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f2, roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isBoy ? 0x1c1c20 : 0x455873,
    roughness: 0.8
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isBoy ? 0x181517 : 0xb5535c,
    roughness: 0.68
  });

  // Hanches (pivot principal pour s'agenouiller)
  const hips = new THREE.Group();
  hips.position.y = 0.88;
  root.add(hips);

  // Jambes
  function makeLeg(xOff) {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(xOff, 0, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.34, 6, 10), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    hipJoint.add(thigh);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.y = -0.44;
    hipJoint.add(kneeJoint);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 6, 10), pantsMat);
    shin.position.y = -0.2;
    shin.castShadow = true;
    kneeJoint.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.25), shoeMat);
    shoe.position.set(0, -0.4, 0.045);
    shoe.castShadow = true;
    kneeJoint.add(shoe);

    return { hipJoint, kneeJoint };
  }

  const leftLeg = makeLeg(-0.115);
  const rightLeg = makeLeg(0.115);
  hips.add(leftLeg.hipJoint, rightLeg.hipJoint);

  // Torse
  const torso = new THREE.Group();
  torso.position.y = 0.04;
  hips.add(torso);

  const chest = new THREE.Mesh(
    new THREE.CapsuleGeometry(isBoy ? 0.175 : 0.145, isBoy ? 0.36 : 0.32, 8, 12),
    topMat
  );
  chest.position.y = 0.28;
  chest.scale.set(1.12, 1, 0.78);
  chest.castShadow = true;
  torso.add(chest);

  // Sacoche bandoulière pour lui
  if (isBoy) {
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.018, 6, 20),
      new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.7 })
    );
    strap.position.set(0, 0.28, 0);
    strap.rotation.set(0.35, 0.65, 0.55);
    torso.add(strap);
  }

  // Cou & Tête
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.58;
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.1, 10), skinMat);
  neck.position.y = 0.03;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 16), skinMat);
  head.position.y = 0.19;
  head.scale.set(0.95, 1.05, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  // Cheveux
  if (isBoy) {
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.164, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairTop.position.set(0, 0.205, -0.012);
    headGroup.add(hairTop);
  } else {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairCap.position.set(0, 0.205, -0.01);
    headGroup.add(hairCap);

    // Longs cheveux ondulés dans le dos
    const hairBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.42, 8, 12), hairMat);
    hairBack.position.set(0, -0.02, -0.105);
    hairBack.scale.set(1.15, 1, 0.62);
    headGroup.add(hairBack);
  }

  // Bras
  function makeArm(xOff) {
    const shoulder = new THREE.Group();
    shoulder.position.set(xOff, 0.48, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.26, 6, 8), topMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    shoulder.add(upper);

    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.24, 6, 8), skinMat);
    fore.position.y = -0.39;
    shoulder.add(fore);

    const hand = new THREE.Group();
    hand.position.set(0, -0.53, 0);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    hand.add(palm);
    shoulder.add(hand);

    return { shoulder, hand };
  }

  const armOffset = isBoy ? 0.23 : 0.195;
  const leftArm = makeArm(-armOffset);
  const rightArm = makeArm(armOffset);
  torso.add(leftArm.shoulder, rightArm.shoulder);

  if (!isBoy) {
    root.scale.set(0.93, 0.93, 0.93);
  }

  return {
    root,
    hips,
    torso,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm
  };
}

const boy = createAvatar('boy');
const girl = createAvatar('girl');
const bouquet = createRoseBouquet();

const coupleGroup = new THREE.Group();
coupleGroup.add(boy.root, girl.root);
scene.add(coupleGroup);

// Position initiale (Acte 1 : face à face devant le mur d'entrée)
function resetCoupleToBouquetScene() {
  coupleGroup.position.set(0, 0, 6.2);
  boy.root.position.set(-1.05, 0, 0);
  boy.root.rotation.set(0, Math.PI / 2, 0);
  girl.root.position.set(1.05, 0, 0);
  girl.root.rotation.set(0, -Math.PI / 2, 0);

  // Remettre le bouquet dans la main de lui
  bouquet.position.set(0, -0.02, 0.08);
  bouquet.rotation.set(0.35, 0, 0);
  boy.rightArm.hand.add(bouquet);
}
resetCoupleToBouquetScene();

// ============================================================
// 6. ÉLÉMENTS UI & LOGIQUE DES 4 ACTES
// ============================================================
const introOverlay = document.getElementById('intro-overlay');
const startBtn = document.getElementById('start-btn');
const hudTop = document.getElementById('hud-top');
const muteBtn = document.getElementById('mute-btn');
const muteIcon = document.getElementById('mute-icon');
const muteLabel = document.getElementById('mute-label');
const sceneIndicator = document.getElementById('scene-indicator');
const autoplayBtn = document.getElementById('autoplay-btn');
const autoplayLabel = document.getElementById('autoplay-label');

const subtitleBox = document.getElementById('subtitle-box');
const subtitleText = document.getElementById('subtitle-text');
const memoryCard = document.getElementById('memory-card');
const memoryCounter = document.getElementById('memory-counter');
const memoryTitle = document.getElementById('memory-title');
const memoryCaption = document.getElementById('memory-caption');
const navControls = document.getElementById('nav-controls');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');

const podiumBtn = document.getElementById('podium-btn');
const loveScreenOverlay = document.getElementById('love-screen-overlay');
const loveScreenFrame = document.getElementById('love-screen-frame');
const catSvgContainer = document.getElementById('cat-svg-container');
const loveQuestion = document.getElementById('love-question');
const loveSubtext = document.getElementById('love-subtext');
const loveButtons = document.getElementById('love-buttons');
const yesBtn = document.getElementById('yes-btn');
const noBtn = document.getElementById('no-btn');
const continueBtn = document.getElementById('continue-btn');

const letterOverlay = document.getElementById('letter-overlay');
const exploreBtn = document.getElementById('explore-btn');
const replayBtn = document.getElementById('replay-btn');
const heartsLayer = document.getElementById('hearts-layer');

// Injection des textes depuis config.js
document.getElementById('intro-badge').textContent = CFG.intro.badge;
document.getElementById('intro-title').textContent = CFG.intro.title;
document.getElementById('intro-subtitle').textContent = CFG.intro.subtitle;
document.getElementById('start-btn-text').textContent = CFG.intro.buttonText;
document.getElementById('intro-hint').textContent = CFG.intro.hint;
document.getElementById('podium-label').textContent = CFG.questionScreen.podiumLabel;

document.getElementById('letter-archive').textContent = CFG.letter.archiveHeader;
document.getElementById('letter-meta').textContent = CFG.letter.correspondenceMeta;
document.getElementById('letter-eyebrow').textContent = CFG.letter.eyebrow;
document.getElementById('letter-title').textContent = CFG.letter.title;
document.getElementById('letter-signature').textContent = CFG.letter.signature;

const letterBodyEl = document.getElementById('letter-body');
letterBodyEl.innerHTML =
  `<p class="salutation">${CFG.letter.salutation}</p>` +
  CFG.letter.paragraphs.map((p) => `<p>${p}</p>`).join('');

// Mascottes SVG minimalistes pour l'écran "Est-ce que tu m'aimes ?"
function getCatSvg(mood) {
  if (mood === 'celebrate') {
    return `
      <svg viewBox="0 0 120 90" fill="none" stroke="#2a1a1d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M32 68 C22 52 28 24 42 18 L50 32 L70 32 L78 18 C92 24 98 52 88 68 C78 78 42 78 32 68 Z" fill="#fff"/>
        <path d="M44 48 Q49 42 54 48" />
        <path d="M66 48 Q71 42 76 48" />
        <path d="M56 56 Q60 61 64 56" />
        <path d="M60 12 C60 6 50 4 50 11 C50 16 60 22 60 22 C60 22 70 16 70 11 C70 4 60 6 60 12 Z" fill="#d93860" stroke="none"/>
      </svg>`;
  }
  const eyes =
    mood === 'doubt'
      ? `<circle cx="48" cy="48" r="3.5" fill="#2a1a1d"/><line x1="65" y1="45" x2="77" y2="48"/>`
      : mood === 'plead'
      ? `<circle cx="48" cy="48" r="5" fill="#2a1a1d"/><circle cx="72" cy="48" r="5" fill="#2a1a1d"/><circle cx="46.5" cy="46.5" r="1.5" fill="#fff" stroke="none"/><circle cx="70.5" cy="46.5" r="1.5" fill="#fff" stroke="none"/>`
      : `<circle cx="48" cy="48" r="3.5" fill="#2a1a1d"/><circle cx="72" cy="48" r="3.5" fill="#2a1a1d"/>`;

  const mouth =
    mood === 'plead'
      ? `<path d="M55 60 Q60 55 65 60" />`
      : `<path d="M55 56 Q60 60 65 56" />`;

  return `
    <svg viewBox="0 0 120 90" fill="none" stroke="#2a1a1d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M32 68 C22 52 28 24 42 18 L50 32 L70 32 L78 18 C92 24 98 52 88 68 C78 78 42 78 32 68 Z" fill="#fff"/>
      ${eyes}
      ${mouth}
      <line x1="20" y1="50" x2="32" y2="52" stroke-width="2.5"/>
      <line x1="20" y1="58" x2="32" y2="57" stroke-width="2.5"/>
      <line x1="88" y1="52" x2="100" y2="50" stroke-width="2.5"/>
      <line x1="88" y1="57" x2="100" y2="58" stroke-width="2.5"/>
    </svg>`;
}

// ============================================================
// 7. MACHINE À ÉTATS & RÉALISATION CAMÉRA
// ============================================================
let phase = 'intro'; // 'intro' | 'bouquet' | 'gallery' | 'walkToFinale' | 'finale' | 'letter'
let phaseStartTime = 0;
let currentMemoryIdx = -1;
let autoPlay = true;
let autoTimer = null;
let noClicks = 0;
let yesAccepted = false;

const camTargetPos = new THREE.Vector3(0, 2.2, 10.6);
const camTargetLook = new THREE.Vector3(0, 1.4, 6.2);
const currentLookAt = new THREE.Vector3(0, 1.4, 6.2);
let coupleTargetZ = 6.2;

function clearAutoTimer() {
  if (autoTimer) {
    clearTimeout(autoTimer);
    autoTimer = null;
  }
}

function setSubtitle(text) {
  if (!text) {
    subtitleBox.classList.add('hidden');
    return;
  }
  subtitleText.textContent = text;
  subtitleBox.classList.remove('hidden');
}

function startExperience() {
  audioEngine.start();
  introOverlay.classList.add('hidden');
  hudTop.classList.remove('hidden');
  beginBouquetAct();
}

function beginBouquetAct() {
  clearAutoTimer();
  phase = 'bouquet';
  phaseStartTime = performance.now();
  sceneIndicator.textContent = 'Le Bouquet';
  autoplayBtn.classList.add('hidden');
  memoryCard.classList.add('hidden');
  navControls.classList.add('hidden');
  podiumBtn.classList.add('hidden');
  loveScreenOverlay.classList.add('hidden');
  letterOverlay.classList.add('hidden');

  resetCoupleToBouquetScene();
  coupleTargetZ = 6.2;
  camTargetPos.set(0, 1.95, 10.0);
  camTargetLook.set(0, 1.25, 6.2);

  const subs = CFG.bouquetSubtitles;
  setSubtitle(subs[0] || "J'ai quelque chose pour toi...");

  setTimeout(() => {
    if (phase !== 'bouquet') return;
    setSubtitle(subs[1] || 'Rien que pour toi.');
  }, 2600);

  setTimeout(() => {
    if (phase !== 'bouquet') return;
    // Elle reçoit le bouquet !
    bouquet.position.set(0, 0.04, 0.12);
    bouquet.rotation.set(-0.3, 0, 0.25);
    girl.rightArm.hand.add(bouquet);
    setSubtitle(subs[2] || 'Pour toi, pour toujours. ♡');
  }, 4600);

  setTimeout(() => {
    if (phase !== 'bouquet') return;
    setSubtitle('');
    beginGalleryAct(0);
  }, 7200);
}

function beginGalleryAct(index = 0) {
  clearAutoTimer();
  phase = 'gallery';
  currentMemoryIdx = index;
  autoplayBtn.classList.remove('hidden');
  navControls.classList.remove('hidden');
  podiumBtn.classList.add('hidden');
  loveScreenOverlay.classList.add('hidden');
  letterOverlay.classList.add('hidden');

  // Positionner les avatars côte à côte, main dans la main
  boy.root.position.set(-0.34, 0, 0);
  boy.root.rotation.set(0, Math.PI, 0);
  girl.root.position.set(0.34, 0, 0);
  girl.root.rotation.set(0, Math.PI, 0);

  // S'assurer qu'elle tient le bouquet
  bouquet.position.set(0, 0.04, 0.12);
  bouquet.rotation.set(-0.3, 0, 0.25);
  girl.rightArm.hand.add(bouquet);

  goToMemory(index);
}

function goToMemory(index) {
  clearAutoTimer();

  if (index < 0) {
    index = 0;
  }
  if (index >= memories.length) {
    beginWalkToFinale();
    return;
  }

  currentMemoryIdx = index;
  const mem = memories[index];
  const slot = artworkPositions[index] || { z: 1.5 - index * 4.5, side: 'left' };
  const isLeft = (mem.side || slot.side) === 'left';

  sceneIndicator.textContent = `Galerie · ${index + 1}/${memories.length}`;
  memoryCounter.textContent = `SOUVENIR ${index + 1} / ${memories.length}`;
  memoryTitle.textContent = mem.title;
  memoryCaption.textContent = mem.caption;
  memoryCard.classList.remove('hidden');

  // Avancer le couple jusqu'au niveau du tableau
  coupleTargetZ = slot.z + 1.15;

  // Caméra cinématique qui cadre le couple ET le tableau
  const camX = isLeft ? 2.15 : -2.15;
  camTargetPos.set(camX, 2.25, slot.z + 4.35);
  camTargetLook.set(isLeft ? -3.1 : 3.1, 2.35, slot.z - 0.2);

  prevBtn.disabled = index === 0;
  nextBtn.textContent = index === memories.length - 1 ? 'Salle finale →' : 'Suivant →';

  if (autoPlay) {
    autoTimer = setTimeout(() => {
      if (phase === 'gallery' && autoPlay) {
        goToMemory(currentMemoryIdx + 1);
      }
    }, 5200);
  }
}

function beginWalkToFinale() {
  clearAutoTimer();
  phase = 'walkToFinale';
  sceneIndicator.textContent = 'La Surprise';
  memoryCard.classList.add('hidden');
  navControls.classList.add('hidden');
  autoplayBtn.classList.add('hidden');

  coupleTargetZ = -35.6;
  camTargetPos.set(0, 2.55, -28.2);
  camTargetLook.set(0, 2.7, -42.5);

  setTimeout(() => {
    if (phase !== 'walkToFinale') return;
    beginFinaleAct();
  }, 3600);
}

function beginFinaleAct() {
  phase = 'finale';
  camTargetPos.set(0, 2.95, -33.2);
  camTargetLook.set(0, 3.15, -42.7);

  // Réinitialiser l'écran interactif si pas encore validé
  if (!yesAccepted) {
    noClicks = 0;
    catSvgContainer.innerHTML = getCatSvg('normal');
    loveQuestion.textContent = CFG.questionScreen.initialQuestion;
    loveSubtext.classList.add('hidden');
    loveButtons.classList.remove('hidden');
    continueBtn.classList.add('hidden');
    yesBtn.textContent = CFG.questionScreen.yesLabel;
    noBtn.textContent = CFG.questionScreen.noLabel;
    yesBtn.style.transform = 'scale(1)';
    yesBtn.style.padding = '13px 38px';
    yesBtn.style.fontSize = '16px';
    noBtn.style.transform = 'scale(1)';
    noBtn.style.opacity = '1';
    noBtn.style.display = 'inline-block';
  }

  loveScreenOverlay.classList.remove('hidden');
  podiumBtn.classList.remove('hidden');
}

function openLetterAct() {
  phase = 'letter';
  sceneIndicator.textContent = 'La Lettre';
  loveScreenOverlay.classList.add('hidden');
  podiumBtn.classList.add('hidden');
  letterOverlay.classList.remove('hidden');
}

function spawnCelebrationHearts() {
  const symbols = ['❤️', '♡', '💖', '🌹'];
  for (let i = 0; i < 34; i++) {
    const el = document.createElement('div');
    el.className = 'floating-heart';
    el.textContent = symbols[i % symbols.length];
    el.style.left = `${Math.random() * 100}%`;
    el.style.fontSize = `${16 + Math.random() * 20}px`;
    el.style.animationDuration = `${2.6 + Math.random() * 2.4}s`;
    el.style.animationDelay = `${Math.random() * 0.9}s`;
    heartsLayer.appendChild(el);
    setTimeout(() => el.remove(), 5500);
  }
}

// ============================================================
// 8. ÉVÉNEMENTS INTERACTIFS
// ============================================================
startBtn.addEventListener('click', startExperience);

muteBtn.addEventListener('click', () => {
  const isMuted = audioEngine.toggleMute();
  muteIcon.textContent = isMuted ? '🔇' : '🔊';
  muteLabel.textContent = isMuted ? 'Activer le son' : 'Couper le son';
});

autoplayBtn.addEventListener('click', () => {
  autoPlay = !autoPlay;
  autoplayLabel.textContent = autoPlay ? 'Auto : ON' : 'Auto : OFF';
  if (autoPlay && phase === 'gallery') {
    goToMemory(currentMemoryIdx);
  } else {
    clearAutoTimer();
  }
});

prevBtn.addEventListener('click', () => {
  autoPlay = false;
  autoplayLabel.textContent = 'Auto : OFF';
  goToMemory(currentMemoryIdx - 1);
});

nextBtn.addEventListener('click', () => {
  autoPlay = false;
  autoplayLabel.textContent = 'Auto : OFF';
  goToMemory(currentMemoryIdx + 1);
});

podiumBtn.addEventListener('click', openLetterAct);
continueBtn.addEventListener('click', openLetterAct);

exploreBtn.addEventListener('click', () => {
  autoPlay = false;
  autoplayLabel.textContent = 'Auto : OFF';
  beginGalleryAct(0);
});

replayBtn.addEventListener('click', () => {
  yesAccepted = false;
  autoPlay = true;
  autoplayLabel.textContent = 'Auto : ON';
  beginBouquetAct();
});

// Logique ludique des boutons OUI / NON (fidèle à la vidéo !)
noBtn.addEventListener('click', () => {
  const responses = CFG.questionScreen.noResponses;
  const msg = responses[Math.min(noClicks, responses.length - 1)];
  noClicks++;

  loveQuestion.textContent = msg;
  catSvgContainer.innerHTML = getCatSvg(noClicks >= 3 ? 'plead' : 'doubt');

  // Secousse douce de l'écran
  loveScreenFrame.classList.remove('shake');
  void loveScreenFrame.offsetWidth;
  loveScreenFrame.classList.add('shake');

  // OUI grandit de plus en plus, NON rétrécit
  const yesFont = Math.min(16 + noClicks * 5, 38);
  const yesPadX = Math.min(38 + noClicks * 18, 120);
  const yesPadY = Math.min(13 + noClicks * 5, 34);
  yesBtn.style.fontSize = `${yesFont}px`;
  yesBtn.style.padding = `${yesPadY}px ${yesPadX}px`;

  const noScale = Math.max(0.32, 1 - noClicks * 0.14);
  noBtn.style.transform = `scale(${noScale})`;

  if (noClicks >= responses.length + 1) {
    noBtn.style.opacity = '0';
    setTimeout(() => {
      noBtn.style.display = 'none';
    }, 220);
  }
});

yesBtn.addEventListener('click', () => {
  yesAccepted = true;
  catSvgContainer.innerHTML = getCatSvg('celebrate');
  loveQuestion.textContent = CFG.questionScreen.yesTitle;
  loveSubtext.textContent = CFG.questionScreen.yesSubtitle;
  loveSubtext.classList.remove('hidden');
  loveButtons.classList.add('hidden');
  continueBtn.textContent = CFG.questionScreen.continueLabel;
  continueBtn.classList.remove('hidden');
  spawnCelebrationHearts();
});

// Navigation clavier
window.addEventListener('keydown', (e) => {
  if (phase === 'gallery') {
    if (e.key === 'ArrowRight' || e.key === ' ') {
      autoPlay = false;
      autoplayLabel.textContent = 'Auto : OFF';
      goToMemory(currentMemoryIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      autoPlay = false;
      autoplayLabel.textContent = 'Auto : OFF';
      goToMemory(currentMemoryIdx - 1);
    }
  }
});

// Redimensionnement propre
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ============================================================
// 9. BOUCLE D'ANIMATION 60 FPS (AVATARS, BOUGIES, CAMÉRA)
// ============================================================
const clock = new THREE.Clock();

function animateAvatars(elapsed, isWalking) {
  if (phase === 'bouquet') {
    const t = (performance.now() - phaseStartTime) / 1000;
    // Il s'agenouille entre t=0.6s et t=4.8s, puis se relève
    let kneel = 0;
    if (t < 1.5) {
      kneel = THREE.MathUtils.clamp((t - 0.5) / 1.0, 0, 1);
    } else if (t < 4.8) {
      kneel = 1;
    } else {
      kneel = 1 - THREE.MathUtils.clamp((t - 4.8) / 1.0, 0, 1);
    }

    // Smoothstep
    const k = kneel * kneel * (3 - 2 * kneel);

    boy.hips.position.y = 0.88 - k * 0.34;
    boy.torso.rotation.x = k * 0.14;
    boy.leftLeg.hipJoint.rotation.x = -k * 1.1;
    boy.leftLeg.kneeJoint.rotation.x = k * 1.35;
    boy.rightLeg.hipJoint.rotation.x = k * 0.45;
    boy.rightLeg.kneeJoint.rotation.x = k * 1.35;

    // Il tend le bouquet vers elle
    boy.rightArm.shoulder.rotation.x = -k * 1.15;
    boy.leftArm.shoulder.rotation.x = -k * 0.55;

    // Elle réagit doucement et tend les bras pour le prendre
    const reach = t > 3.6 ? THREE.MathUtils.clamp((t - 3.6) / 0.8, 0, 1) : 0;
    girl.rightArm.shoulder.rotation.x = -reach * 0.85;
    girl.leftArm.shoulder.rotation.x = -reach * 0.35;
    girl.hips.position.y = 0.88 + Math.sin(elapsed * 2.5) * 0.012;
    return;
  }

  // Posture debout / marche main dans la main
  boy.hips.position.y = 0.88 + (isWalking ? Math.abs(Math.sin(elapsed * 6.5)) * 0.035 : 0);
  girl.hips.position.y = 0.88 + (isWalking ? Math.abs(Math.sin(elapsed * 6.5 + 0.4)) * 0.035 : 0);
  boy.torso.rotation.x = 0;
  girl.torso.rotation.x = 0;

  const swing = isWalking ? Math.sin(elapsed * 6.5) * 0.48 : 0;
  boy.leftLeg.hipJoint.rotation.x = swing;
  boy.rightLeg.hipJoint.rotation.x = -swing;
  boy.leftLeg.kneeJoint.rotation.x = isWalking ? Math.max(0, -swing * 0.6) : 0;
  boy.rightLeg.kneeJoint.rotation.x = isWalking ? Math.max(0, swing * 0.6) : 0;

  girl.leftLeg.hipJoint.rotation.x = -swing;
  girl.rightLeg.hipJoint.rotation.x = swing;
  girl.leftLeg.kneeJoint.rotation.x = isWalking ? Math.max(0, swing * 0.6) : 0;
  girl.rightLeg.kneeJoint.rotation.x = isWalking ? Math.max(0, -swing * 0.6) : 0;

  // Mains jointes au centre (bras droit de lui + bras gauche d'elle)
  boy.rightArm.shoulder.rotation.set(0, 0, -0.26);
  girl.leftArm.shoulder.rotation.set(0, 0, 0.26);

  // Bras extérieur de lui balance, bras droit d'elle porte le bouquet
  boy.leftArm.shoulder.rotation.set(-swing * 0.45, 0, 0.05);
  girl.rightArm.shoulder.rotation.set(-0.78, 0, -0.15);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Déplacement fluide du couple vers coupleTargetZ
  const dz = coupleTargetZ - coupleGroup.position.z;
  const isWalking = Math.abs(dz) > 0.08 && (phase === 'gallery' || phase === 'walkToFinale');
  if (isWalking) {
    const speed = phase === 'walkToFinale' ? 4.4 : 3.2;
    coupleGroup.position.z += Math.sign(dz) * Math.min(Math.abs(dz), speed * dt);
  }

  animateAvatars(elapsed, isWalking);

  // Vacillement organique des bougies
  for (const flame of candleFlames) {
    const p = flame.userData.phase;
    const flick = 1 + Math.sin(elapsed * 11 + p) * 0.14 + Math.sin(elapsed * 19 + p) * 0.08;
    flame.scale.set(0.95, flick, 0.95);
  }
  for (const light of candleLights) {
    const p = light.userData.phase;
    light.intensity = light.userData.baseIntensity + Math.sin(elapsed * 9 + p) * 0.65;
  }

  // Glissement cinématique de la caméra
  const lerpFactor = 1 - Math.exp(-2.4 * dt);
  camera.position.lerp(camTargetPos, lerpFactor);
  currentLookAt.lerp(camTargetLook, lerpFactor);
  camera.lookAt(currentLookAt);

  renderer.render(scene, camera);
}

animate();
