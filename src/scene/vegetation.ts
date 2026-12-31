import * as THREE from 'three';
import { seeded } from './textures';

/** Arbres à feuillage, herbe ondulante, rôniers et ville de Ouagadougou au loin. */

function leafTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const rnd = seeded(41);
  const greens = ['#2f6b3f', '#3d7d47', '#245a37', '#4d8a4a', '#356f3c'];
  for (let i = 0; i < 120; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 104;
    ctx.save();
    ctx.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    ctx.rotate(rnd() * Math.PI * 2);
    ctx.fillStyle = greens[Math.floor(rnd() * greens.length)];
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function windowsTexture(seed: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const rnd = seeded(seed);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 8; y < 56; y += 14) {
    for (let x = 6; x < 58; x += 13) {
      if (rnd() < 0.28) {
        ctx.fillStyle = rnd() < 0.8 ? '#ffc267' : '#cfe6ff';
        ctx.fillRect(x, y, 6, 7);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createVegetation(scene: THREE.Scene) {
  const rnd = seeded(1987);
  const time = { value: 0 };

  /** Ajoute un léger balancement dû au vent dans le shader. */
  const windy = <T extends THREE.Material>(mat: T, amount: number): T => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 wp = instanceMatrix * vec4(position, 1.0);
         transformed.x += sin(uTime * 1.6 + wp.x * 0.7 + wp.z * 0.5) * ${amount.toFixed(3)} * (position.y + 0.3);`
      );
    };
    return mat;
  };

  const bark = new THREE.MeshStandardMaterial({ color: 0x5a4334, roughness: 1 });
  const leafGeo = new THREE.PlaneGeometry(0.8, 0.8);
  const leafMatrices: THREE.Matrix4[] = [];
  const leafColors: THREE.Color[] = [];
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);

  const limb = (from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number) => {
    const dir = to.clone().sub(from);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, dir.length(), 9), bark);
    m.position.copy(from).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(up, dir.normalize());
    m.castShadow = true;
    scene.add(m);
  };

  const addTree = (x: number, z: number, s: number) => {
    const fork = new THREE.Vector3(x, 1.7 * s, z);
    limb(new THREE.Vector3(x, 0, z), fork, 0.3 * s, 0.19 * s);
    const tint = new THREE.Color().setHSL(0.27 + rnd() * 0.07, 0.25, 0.7 + rnd() * 0.2);
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2 + rnd();
      const tip = new THREE.Vector3(x + Math.cos(a) * 1.0 * s, (2.8 + rnd() * 0.7) * s, z + Math.sin(a) * 1.0 * s);
      limb(fork, tip, 0.13 * s, 0.05 * s);
      for (let i = 0; i < 55; i++) {
        const dir = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
        const r = (0.45 + rnd() * 0.6) * s;
        dummy.position.set(tip.x + dir.x * r, tip.y + dir.y * r * 0.75 + 0.2 * s, tip.z + dir.z * r);
        dummy.lookAt(dummy.position.clone().add(dir));
        dummy.rotateZ(rnd() * Math.PI * 2);
        dummy.scale.setScalar(s * (0.75 + rnd() * 0.5));
        dummy.updateMatrix();
        leafMatrices.push(dummy.matrix.clone());
        leafColors.push(tint.clone().multiplyScalar(0.7 + Math.max(0, dir.y) * 0.5));
      }
    }
  };

  /** Rôniers / palmiers en silhouette, derrière le mémorial et sur les côtés. */
  const addPalms = () => {
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x2c5a35, roughness: 0.8, side: THREE.DoubleSide });
    const frondGeo = new THREE.PlaneGeometry(0.55, 3, 1, 10);
    const p = frondGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) + 1.5) / 3;
      const teeth = i % 4 < 2 ? 1 : 0.65;
      p.setXYZ(i, p.getX(i) * Math.sin(Math.PI * Math.min(0.95, t * 0.85 + 0.1)) * teeth, t * 2.8, t * t * 1.5);
    }
    frondGeo.computeVertexNormals();
    const spots: Array<[number, number, number]> = [
      [-23, -24, 7], [-17, -31, 8.5], [-6, -34, 6.5], [21, -33, 8], [27, -12, 6.5], [-27, 6, 7.5], [26, 17, 8], [-24, 28, 6]
    ];
    spots.forEach(([x, z, h]) => {
      limb(new THREE.Vector3(x, 0, z), new THREE.Vector3(x + 0.3, h, z), 0.34, 0.2);
      for (let i = 0; i < 11; i++) {
        const f = new THREE.Mesh(frondGeo, frondMat);
        f.position.set(x + 0.3, h, z);
        f.rotation.order = 'YXZ';
        f.rotation.set(0.25 + rnd() * 0.8, (i / 11) * Math.PI * 2, 0);
        scene.add(f);
      }
    });
  };

  const addGrass = () => {
    const blade = new THREE.PlaneGeometry(0.07, 0.34, 1, 3);
    blade.translate(0, 0.17, 0);
    const p = blade.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / 0.34;
      p.setXYZ(i, p.getX(i) * (1 - t * 0.9), p.getY(i), t * t * 0.09);
    }
    blade.computeVertexNormals();
    const count = window.matchMedia('(pointer: coarse)').matches ? 4500 : 11000;
    const grass = new THREE.InstancedMesh(
      blade,
      windy(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), 0.12),
      count
    );
    const col = new THREE.Color();
    let n = 0;
    while (n < count) {
      // Touffes d'herbe tout autour de l'esplanade
      const cx = (rnd() - 0.5) * 76;
      const cz = -40 + rnd() * 84;
      if (Math.abs(cx) < 20.6 && cz > -25.6 && cz < 29.6) continue;
      for (let k = 0; k < 12 && n < count; k++, n++) {
        dummy.position.set(cx + (rnd() - 0.5), -0.06, cz + (rnd() - 0.5));
        dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
        dummy.scale.setScalar(0.7 + rnd() * 0.9);
        dummy.updateMatrix();
        grass.setMatrixAt(n, dummy.matrix);
        grass.setColorAt(n, col.setHSL(0.17 + rnd() * 0.1, 0.4, 0.2 + rnd() * 0.14));
      }
    }
    scene.add(grass);
  };

  const addCity = () => {
    const walls = [0x6b4434, 0x7a5a45, 0x5b4650, 0x84604a];
    const mats = walls.map(
      (color, i) =>
        new THREE.MeshStandardMaterial({
          color,
          roughness: 1,
          emissive: 0xffffff,
          emissiveMap: windowsTexture(i * 13 + 3),
          emissiveIntensity: 0.9
        })
    );
    const box = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      const r = 62 + rnd() * 30;
      const h = 2.5 + rnd() * rnd() * 9;
      const b = new THREE.Mesh(box, mats[i % mats.length]);
      b.scale.set(3 + rnd() * 6, h, 3 + rnd() * 5);
      b.position.set(Math.sin(a) * r, h / 2 - 0.1, Math.cos(a) * r);
      b.rotation.y = a;
      scene.add(b);
    }
  };

  const build = () => {
    const mat = new THREE.MeshLambertMaterial({
      map: leafTexture(),
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      emissive: 0x0a1a0e
    });
    const foliage = new THREE.InstancedMesh(leafGeo, windy(mat, 0.05), leafMatrices.length);
    leafMatrices.forEach((m, i) => {
      foliage.setMatrixAt(i, m);
      foliage.setColorAt(i, leafColors[i]);
    });
    foliage.castShadow = true;
    foliage.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: mat.map,
      alphaTest: 0.45
    });
    scene.add(foliage);
    addPalms();
    addGrass();
    addCity();
  };

  const update = (elapsed: number) => {
    time.value = elapsed;
  };

  return { addTree, build, update };
}
