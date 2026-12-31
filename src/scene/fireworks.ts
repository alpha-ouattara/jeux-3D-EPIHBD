import * as THREE from 'three';
import { glowTexture } from './textures';
import type { SoundEngine } from '../audio/soundEngine';

interface FireworkBurst {
  points: THREE.Points;
  trails: THREE.LineSegments;
  velocities: Float32Array;
  age: number;
  maxAge: number;
}

interface FireworkRocket {
  mesh: THREE.Mesh;
  velY: number;
  targetY: number;
  color: number;
}

export interface FireworksSystem {
  launchSalvo: (count?: number) => void;
  update: (dt: number) => void;
}

/**
 * Système de feux d'artifice 3D léger et fluide :
 * fusées montantes + éclats sphériques scintillants dans le ciel du Mémorial.
 */
export function createFireworksSystem(scene: THREE.Scene, sound: SoundEngine): FireworksSystem {
  const rockets: FireworkRocket[] = [];
  const bursts: FireworkBurst[] = [];
  const palette = [0xf5c77a, 0xff4d73, 0x5ef2b8, 0xb08bff, 0xff8a3d, 0xfff0b3];
  const spark = glowTexture(0.25);
  const rocketGeo = new THREE.SphereGeometry(0.1, 8, 8);

  // Un seul éclair lumineux, toujours présent, pour éclairer le mémorial à chaque explosion
  const flash = new THREE.PointLight(0xffffff, 0, 90, 1.3);
  scene.add(flash);

  const launchSingle = () => {
    const color = palette[Math.floor(Math.random() * palette.length)];
    const mesh = new THREE.Mesh(rocketGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(3) }));
    mesh.position.set((Math.random() - 0.5) * 30, 1.5, -26 - Math.random() * 14);
    scene.add(mesh);
    rockets.push({ mesh, velY: 14 + Math.random() * 5, targetY: 13 + Math.random() * 9, color });
  };

  const spawnBurst = (origin: THREE.Vector3, baseColor: number) => {
    const count = 220;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const speed = 7 + Math.random() * 3;
    for (let i = 0; i < count; i++) {
      origin.toArray(positions, i * 3);
      const theta = 2 * Math.PI * Math.random();
      const phi = Math.acos(2 * Math.random() - 1);
      const v = speed * (i % 4 === 0 ? 0.55 : 0.88 + Math.random() * 0.2);
      velocities.set(
        [v * Math.sin(phi) * Math.cos(theta), v * Math.cos(phi), v * Math.sin(phi) * Math.sin(theta)],
        i * 3
      );
    }
    const color = new THREE.Color(baseColor).multiplyScalar(2.2);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ map: spark, color, size: 0.5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    );
    // Traînées lumineuses
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 6), 3));
    const trails = new THREE.LineSegments(
      trailGeo,
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    );
    points.frustumCulled = trails.frustumCulled = false;
    scene.add(points, trails);
    bursts.push({ points, trails, velocities, age: 0, maxAge: 2.2 + Math.random() * 0.6 });

    flash.position.copy(origin);
    flash.color.setHex(baseColor);
    flash.intensity = 220;
    sound.playFireworkBurst();
  };

  const launchSalvo = (count = 8) => {
    for (let i = 0; i < count; i++) {
      window.setTimeout(launchSingle, i * 360 + Math.random() * 180);
    }
  };

  const update = (dt: number) => {
    flash.intensity *= Math.exp(-4 * dt);

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.mesh.position.y += r.velY * dt;
      if (r.mesh.position.y >= r.targetY) {
        spawnBurst(r.mesh.position.clone(), r.color);
        scene.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        rockets.splice(i, 1);
      }
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.age += dt;
      if (b.age >= b.maxAge) {
        for (const o of [b.points, b.trails]) {
          scene.remove(o);
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
        bursts.splice(i, 1);
        continue;
      }
      const posAttr = b.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const trailAttr = b.trails.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const tail = trailAttr.array as Float32Array;
      const drag = Math.pow(0.955, dt * 60);
      for (let j = 0; j < arr.length; j += 3) {
        b.velocities[j] *= drag;
        b.velocities[j + 1] = b.velocities[j + 1] * drag - 2.4 * dt;
        b.velocities[j + 2] *= drag;
        for (let k = 0; k < 3; k++) {
          arr[j + k] += b.velocities[j + k] * dt;
          tail[j * 2 + k] = arr[j + k];
          tail[j * 2 + 3 + k] = arr[j + k] - b.velocities[j + k] * 0.16;
        }
      }
      posAttr.needsUpdate = true;
      trailAttr.needsUpdate = true;

      const progress = b.age / b.maxAge;
      const fade = Math.max(0, 1 - progress * progress);
      const mat = b.points.material as THREE.PointsMaterial;
      // Scintillement en fin de combustion
      mat.opacity = fade * (progress > 0.65 ? 0.5 + Math.random() * 0.5 : 1);
      mat.size = 0.5 * (1 - progress * 0.45);
      (b.trails.material as THREE.LineBasicMaterial).opacity = fade * 0.5;
    }
  };

  return { launchSalvo, update };
}
