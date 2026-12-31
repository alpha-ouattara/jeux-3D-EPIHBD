import * as THREE from 'three';

/**
 * Mini « sculpteur » : on assemble des formes douces (distances signées) qui fusionnent
 * entre elles, puis on en extrait une surface continue (sans raccords visibles).
 */

export type Sdf = (x: number, y: number, z: number) => number;
type V3 = [number, number, number];

/** Capsule fuselée entre deux points. */
export function capsule(a: V3, b: V3, ra: number, rb: number): Sdf {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len2 = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / len2));
    return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - (ra + (rb - ra) * t);
  };
}

export function ellipsoid(c: V3, r: V3): Sdf {
  return (x, y, z) => {
    const px = x - c[0], py = y - c[1], pz = z - c[2];
    const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
    const k1 = Math.hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
    return k1 === 0 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
  };
}

/** Union lissée : les formes se fondent sur une largeur k. */
export function blend(k: number, ...parts: Sdf[]): Sdf {
  return (x, y, z) => {
    let d = parts[0](x, y, z);
    for (let i = 1; i < parts.length; i++) {
      const e = parts[i](x, y, z);
      const h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - h * h * k * 0.25;
    }
    return d;
  };
}

/** Creuse `hole` dans `base` avec un bord adouci. */
export function carve(base: Sdf, hole: Sdf, k: number): Sdf {
  return (x, y, z) => {
    const a = base(x, y, z);
    const b = -hole(x, y, z);
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.max(a, b) + h * h * k * 0.25;
  };
}

/** Ne garde que la tranche de hauteur [min, max] (bord net pour les vêtements). */
export function slab(shape: Sdf, min: number, max: number): Sdf {
  return (x, y, z) => Math.max(shape(x, y, z), min - y, y - max);
}

/** Extraction de la surface (« surface nets ») à la précision `cell`. */
export function sculpt(shape: Sdf, min: V3, max: V3, cell: number): THREE.BufferGeometry {
  const nx = Math.ceil((max[0] - min[0]) / cell) + 1;
  const ny = Math.ceil((max[1] - min[1]) / cell) + 1;
  const nz = Math.ceil((max[2] - min[2]) / cell) + 1;
  const field = new Float32Array(nx * ny * nz);
  for (let k = 0, i = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let l = 0; l < nx; ) {
        const d = shape(min[0] + l * cell, min[1] + j * cell, min[2] + k * cell);
        field[i++] = d;
        l++;
        // Loin de la surface, on saute les points voisins (bien plus rapide sur téléphone)
        for (let skip = Math.floor((Math.abs(d) / cell) * 0.5) - 1; skip > 0 && l < nx; skip--, l++) field[i++] = d;
      }

  const step = [1, nx, nx * ny];
  const cellVertex = new Int32Array(nx * ny * nz).fill(-1);
  const positions: number[] = [];
  const normals: number[] = [];
  const corners = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const e = cell * 0.5;

  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let l = 0; l < nx - 1; l++) {
        const i = l + j * nx + k * nx * ny;
        let x = 0, y = 0, z = 0, n = 0;
        for (const [a, b] of edges) {
          const va = field[i + corners[a]];
          const vb = field[i + corners[b]];
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          x += (a & 1) + ((b & 1) - (a & 1)) * t;
          y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
          n++;
        }
        if (!n) continue;
        const px = min[0] + (l + x / n) * cell;
        const py = min[1] + (j + y / n) * cell;
        const pz = min[2] + (k + z / n) * cell;
        cellVertex[i] = positions.length / 3;
        positions.push(px, py, pz);
        const gx = shape(px + e, py, pz) - shape(px - e, py, pz);
        const gy = shape(px, py + e, pz) - shape(px, py - e, pz);
        const gz = shape(px, py, pz + e) - shape(px, py, pz - e);
        const g = Math.hypot(gx, gy, gz) || 1;
        normals.push(gx / g, gy / g, gz / g);
      }

  const index: number[] = [];
  const size = [nx, ny, nz];
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let l = 0; l < nx; l++) {
        const at = [l, j, k];
        const i = l + j * nx + k * nx * ny;
        for (let axis = 0; axis < 3; axis++) {
          const u = (axis + 1) % 3;
          const v = (axis + 2) % 3;
          if (at[axis] >= size[axis] - 1 || at[u] < 1 || at[v] < 1 || at[u] >= size[u] - 1 || at[v] >= size[v] - 1) continue;
          const inside = field[i] < 0;
          if (inside === field[i + step[axis]] < 0) continue;
          const a = cellVertex[i - step[u] - step[v]];
          const b = cellVertex[i - step[v]];
          const c = cellVertex[i];
          const d = cellVertex[i - step[u]];
          if (inside) index.push(a, b, c, a, c, d);
          else index.push(a, c, b, a, d, c);
        }
      }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(index);
  return geo;
}

/**
 * Peau déformable d'un membre à deux os : le pli (coude, genou) est réparti
 * progressivement autour de la hauteur `jointY`.
 */
export function skinLimb(
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  upper: THREE.Object3D,
  lower: THREE.Object3D,
  jointY: number,
  soft = 0.055
): THREE.SkinnedMesh {
  const p = geo.getAttribute('position') as THREE.BufferAttribute;
  const indices = new Uint16Array(p.count * 4);
  const weights = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const w = THREE.MathUtils.smoothstep(p.getY(i), jointY - soft, jointY + soft);
    indices.set([0, 1, 0, 0], i * 4);
    weights.set([w, 1 - w, 0, 0], i * 4);
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(indices, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  upper.add(mesh);
  upper.updateWorldMatrix(true, true);
  mesh.bind(new THREE.Skeleton([upper as THREE.Bone, lower as THREE.Bone]), mesh.matrixWorld);
  return mesh;
}
