import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { glowTexture, seeded } from './textures';

export interface SceneSetup {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  updateAtmosphere: (elapsed: number) => void;
  /** Rendu complet (avec halo lumineux) ; `focus` recentre les ombres sur le joueur. */
  render: (focus?: THREE.Vector3) => void;
  dispose: () => void;
}

const skyVertex = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Crépuscule sahélien : horizon ambré, voile de poussière (harmattan) et nuages fins.
const skyFragment = `
  uniform float uTime;
  varying vec3 vDir;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 p){
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.1; a *= 0.5; }
    return v;
  }
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 zenith  = vec3(0.006, 0.010, 0.040);
    vec3 middle  = vec3(0.045, 0.035, 0.120);
    vec3 horizon = vec3(0.330, 0.130, 0.095);
    vec3 col = mix(horizon, middle, smoothstep(-0.02, 0.24, h));
    col = mix(col, zenith, smoothstep(0.2, 0.75, h));
    float sunset = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(-0.45, 0.0, -1.0))), 0.0), 5.0);
    col += vec3(0.55, 0.22, 0.05) * sunset * exp(-max(h, 0.0) * 9.0);
    vec2 uv = d.xz / (abs(h) + 0.16);
    float c = smoothstep(0.52, 0.85, fbm(uv * vec2(0.9, 2.4) + vec2(uTime * 0.006, 0.0)));
    c *= smoothstep(0.02, 0.14, h) * (1.0 - smoothstep(0.35, 0.65, h));
    col = mix(col, vec3(0.19, 0.085, 0.105) + vec3(0.25, 0.09, 0.03) * sunset, c * 0.65);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function moonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const rnd = seeded(99);
  ctx.fillStyle = '#efe8d8';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 240; i++) {
    const r = i < 14 ? 16 + rnd() * 30 : 1 + rnd() * 6;
    ctx.fillStyle = `rgba(120,115,120,${0.08 + rnd() * 0.18})`;
    ctx.beginPath();
    ctx.arc(rnd() * 512, rnd() * 256, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createSceneSetup(container: HTMLElement): SceneSetup {
  const isMobile = window.matchMedia('(pointer: coarse)').matches;
  let pixelRatio = Math.min(window.devicePixelRatio, isMobile ? 1.6 : 2);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x2a1a2c, 0.0115);

  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 260);
  camera.position.set(0, 5.5, 30);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true // Permet la capture photo PNG souvenir nette
  });
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  container.appendChild(renderer.domElement);

  // --- Ciel ---
  const skyUniforms = { uTime: { value: 0 } };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: skyVertex,
    fragmentShader: skyFragment
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), skyMat);
  sky.renderOrder = -1;
  scene.add(sky);

  // Reflets réalistes (bronze, métal, plastique) calculés à partir du ciel
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMat));
  const softbox = new THREE.Mesh(
    new THREE.SphereGeometry(1.6, 16, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 2.2) })
  );
  softbox.position.set(4, 4, 5);
  envScene.add(softbox);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  scene.environmentIntensity = 0.7;
  pmrem.dispose();

  // --- Lune et halo ---
  const moonGroup = new THREE.Group();
  moonGroup.position.set(34, 52, -118);
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(5, 40, 40),
    new THREE.MeshBasicMaterial({ map: moonTexture(), color: new THREE.Color(1.5, 1.42, 1.25), fog: false })
  );
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture(),
      color: 0xf5cf8f,
      opacity: 0.32,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    })
  );
  halo.scale.setScalar(36);
  moonGroup.add(halo, moon);
  scene.add(moonGroup);

  // --- Étoiles rondes, tailles et scintillements variés ---
  const starCount = 1400;
  const starPos = new Float32Array(starCount * 3);
  const starSeed = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const y = 0.06 + Math.pow(Math.random(), 0.8) * 0.94;
    const rr = Math.sqrt(1 - y * y);
    starPos.set([Math.cos(theta) * rr * 170, y * 170, Math.sin(theta) * rr * 170], i * 3);
    starSeed[i] = Math.random();
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('seed', new THREE.BufferAttribute(starSeed, 1));
  const starUniforms = { uTime: { value: 0 }, uScale: { value: pixelRatio } };
  const stars = new THREE.Points(
    starGeo,
    new THREE.ShaderMaterial({
      uniforms: starUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float seed;
        uniform float uTime, uScale;
        varying float vA;
        void main() {
          vec3 d = normalize(position);
          vA = (0.35 + 0.65 * pow(seed, 3.0)) * (0.8 + 0.2 * sin(uTime * (1.0 + seed * 3.0) + seed * 40.0));
          vA *= smoothstep(0.06, 0.35, d.y);
          gl_PointSize = (1.0 + 2.4 * pow(seed, 6.0)) * uScale;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(1.0, 0.95, 0.86, vA * smoothstep(0.5, 0.15, d));
        }
      `
    })
  );
  scene.add(stars);

  // --- Lucioles ---
  const fireflyCount = 70;
  const base = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    // surtout au-dessus des pelouses, pour ne pas gêner l'allée
    const side = Math.random() < 0.5 ? -1 : 1;
    base.set([side * (5 + Math.random() * 17), 0.4 + Math.random() * 2.2, -22 + Math.random() * 48], i * 3);
  }
  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
  const fireflies = new THREE.Points(
    fireflyGeo,
    new THREE.PointsMaterial({
      map: glowTexture(0.2),
      color: 0xffd27a,
      size: 0.24,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  scene.add(fireflies);

  // --- Éclairage ---
  scene.add(new THREE.HemisphereLight(0x8f86c8, 0x3a2420, 0.9));

  const key = new THREE.DirectionalLight(0xffd9b0, 1.7);
  const keyOffset = new THREE.Vector3(12, 22, 11);
  key.position.copy(keyOffset);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(isMobile ? 1024 : 2048);
  const d = 19;
  Object.assign(key.shadow.camera, { left: -d, right: d, top: d, bottom: -d, near: 2, far: 60 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 3;
  scene.add(key, key.target);

  const rim = new THREE.DirectionalLight(0xff8a55, 0.7);
  rim.position.set(-14, 6, -32);
  scene.add(rim);

  // --- Post-traitement : halo lumineux autour des lampes et des feux ---
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: isMobile ? 2 : 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.5, 0.85);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // Étalonnage « cinéma » : contraste doux, vignettage et grain très léger
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.28);
        float lum = dot(c, vec3(0.299, 0.587, 0.114));
        c *= mix(vec3(0.94, 0.98, 1.08), vec3(1.04, 1.0, 0.95), smoothstep(0.1, 0.7, lum));
        c *= 1.0 - 0.34 * smoothstep(0.35, 0.85, distance(vUv, vec2(0.5)));
        float n = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
        gl_FragColor = vec4(c + (n - 0.5) * 0.022, 1.0);
      }
    `
  });
  composer.addPass(grade);

  const resize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    // En mode portrait (téléphone), on élargit le champ de vision
    camera.fov = camera.aspect < 0.8 ? 68 : 56;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(window.innerWidth, window.innerHeight);
    starUniforms.uScale.value = pixelRatio;
  };
  resize();
  window.addEventListener('resize', resize);

  // Qualité adaptative : si le téléphone peine, on allège automatiquement
  let frames = 0;
  let windowStart = performance.now();
  let level = 0;
  const watchPerformance = () => {
    frames++;
    const now = performance.now();
    if (now - windowStart < 4000) return;
    const fps = (frames * 1000) / (now - windowStart);
    frames = 0;
    windowStart = now;
    if (fps > 28 || level >= 2 || document.hidden) return;
    level++;
    if (level === 1) pixelRatio = Math.min(pixelRatio, 1.15);
    else bloom.enabled = false;
    resize();
  };

  const updateAtmosphere = (elapsed: number) => {
    skyUniforms.uTime.value = elapsed;
    grade.uniforms.uTime.value = elapsed;
    starUniforms.uTime.value = elapsed;
    const attr = fireflyGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < fireflyCount; i++) {
      const p = i * 2.39;
      attr.setXYZ(
        i,
        base[i * 3] + Math.sin(elapsed * 0.5 + p) * 0.8,
        base[i * 3 + 1] + Math.sin(elapsed * 0.9 + p * 1.7) * 0.35,
        base[i * 3 + 2] + Math.cos(elapsed * 0.45 + p) * 0.8
      );
    }
    attr.needsUpdate = true;
  };

  const render = (focus?: THREE.Vector3) => {
    if (focus) {
      key.target.position.set(focus.x, 0, focus.z - 3);
      key.position.copy(key.target.position).add(keyOffset);
    }
    composer.render();
    watchPerformance();
  };

  const dispose = () => {
    window.removeEventListener('resize', resize);
    composer.dispose();
    renderer.dispose();
  };

  return { scene, camera, renderer, updateAtmosphere, render, dispose };
}
