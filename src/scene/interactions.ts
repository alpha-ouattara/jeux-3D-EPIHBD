import * as THREE from 'three';
import type { CircleCollider } from './environment';

export type InteractionId = 'alpha' | 'chess' | 'alloco' | 'garden' | 'memorial';

export interface InteractionSpot {
  id: InteractionId;
  position: THREE.Vector3;
  radius: number;
  label: string;
  icon: string;
  active: boolean;
  completed: boolean;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
}

export interface InteractionsManager {
  spots: Record<InteractionId, InteractionSpot>;
  setSpotActive: (id: InteractionId, active: boolean) => void;
  setSpotCompleted: (id: InteractionId, completed: boolean) => void;
  findNearestActive: (playerPos: THREE.Vector3) => InteractionSpot | null;
  resolveCollisions: (pos: THREE.Vector3, colliders: CircleCollider[]) => void;
  update: (elapsed: number) => void;
}

/** Limites invisibles propres autour de l'esplanade */
const BOUNDS = {
  minX: -17.5,
  maxX: 17.5,
  minZ: -21.5,
  maxZ: 24.5
};

/**
 * Crée les halos lumineux au sol, les faisceaux doux verticaux,
 * la détection de proximité et la résolution des collisions.
 */
export function createInteractionsManager(
  scene: THREE.Scene,
  positions: Record<InteractionId, THREE.Vector3>,
  labels: Record<InteractionId, { label: string; icon: string }>
): InteractionsManager {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#000');
  g.addColorStop(1, '#fff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 64);
  const fade = new THREE.CanvasTexture(c);

  const createSpot = (id: InteractionId, color: number, radius: number): InteractionSpot => {
    const pos = positions[id].clone();

    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.22, 64), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.06, pos.z);
    ring.visible = false;
    scene.add(ring);

    const beamMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.14,
      alphaMap: fade,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.17, 1.3, 48, 1, true), beamMat);
    beam.position.set(pos.x, 0.68, pos.z);
    beam.visible = false;
    scene.add(beam);

    return {
      id,
      position: pos,
      radius,
      label: labels[id].label,
      icon: labels[id].icon,
      active: false,
      completed: false,
      ring,
      beam
    };
  };

  const spots: Record<InteractionId, InteractionSpot> = {
    alpha: createSpot('alpha', 0xf5c77a, 3.2),
    chess: createSpot('chess', 0x7ef2c8, 3.4),
    alloco: createSpot('alloco', 0xff9f5a, 3.6),
    garden: createSpot('garden', 0xff85a2, 3.5),
    memorial: createSpot('memorial', 0xf5c77a, 4.2)
  };

  const setSpotActive = (id: InteractionId, active: boolean) => {
    const s = spots[id];
    s.active = active;
    s.ring.visible = active;
    s.beam.visible = active;
  };

  const setSpotCompleted = (id: InteractionId, completed: boolean) => {
    const s = spots[id];
    s.completed = completed;
    if (completed) {
      // Teinte douce discrète une fois découvert
      (s.ring.material as THREE.MeshBasicMaterial).color.setHex(0x63d99d);
      (s.beam.material as THREE.MeshBasicMaterial).opacity = 0.05;
    }
  };

  const findNearestActive = (playerPos: THREE.Vector3): InteractionSpot | null => {
    let best: InteractionSpot | null = null;
    let bestDist = Infinity;

    for (const key of Object.keys(spots) as InteractionId[]) {
      const s = spots[key];
      if (!s.active) continue;
      const dx = playerPos.x - s.position.x;
      const dz = playerPos.z - s.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= s.radius && dist < bestDist) {
        best = s;
        bestDist = dist;
      }
    }
    return best;
  };

  const resolveCollisions = (pos: THREE.Vector3, colliders: CircleCollider[]) => {
    const playerRadius = 0.48;

    for (const c of colliders) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const dist = Math.hypot(dx, dz);
      const minDist = c.radius + playerRadius;
      if (dist < minDist) {
        const nx = dist > 0.0001 ? dx / dist : 0;
        const nz = dist > 0.0001 ? dz / dist : 1;
        pos.x = c.x + nx * minDist;
        pos.z = c.z + nz * minDist;
      }
    }

    // Limites invisibles autour de l'esplanade
    pos.x = THREE.MathUtils.clamp(pos.x, BOUNDS.minX, BOUNDS.maxX);
    pos.z = THREE.MathUtils.clamp(pos.z, BOUNDS.minZ, BOUNDS.maxZ);
  };

  const update = (elapsed: number) => {
    for (const key of Object.keys(spots) as InteractionId[]) {
      const s = spots[key];
      if (!s.active) continue;
      const pulse = 1 + Math.sin(elapsed * 2.8 + s.position.x) * 0.07;
      s.ring.scale.setScalar(pulse);
      (s.beam.material as THREE.MeshBasicMaterial).opacity = s.completed
        ? 0.045
        : 0.3 + Math.sin(elapsed * 2.2) * 0.1;
    }
  };

  return {
    spots,
    setSpotActive,
    setSpotCompleted,
    findNearestActive,
    resolveCollisions,
    update
  };
}
