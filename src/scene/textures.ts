import * as THREE from 'three';

/** Textures procédurales (couleur + relief) : aucun fichier externe à télécharger. */

export interface Surface {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
}

type Painter = (color: CanvasRenderingContext2D, height: CanvasRenderingContext2D, size: number) => void;

/** Générateur pseudo-aléatoire stable : le décor est identique à chaque partie. */
export function seeded(seed: number): () => number {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function canvas2d(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

function toTexture(c: HTMLCanvasElement, repX: number, repY: number, srgb: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function normalFromHeight(src: CanvasRenderingContext2D, size: number, strength: number): HTMLCanvasElement {
  const h = src.getImageData(0, 0, size, size).data;
  const [c, ctx] = canvas2d(size);
  const out = ctx.createImageData(size, size);
  const at = (x: number, y: number) => h[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const ny = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(nx, ny, 1);
      const i = (y * size + x) * 4;
      out.data[i] = (nx / len) * 127 + 128;
      out.data[i + 1] = (ny / len) * 127 + 128;
      out.data[i + 2] = (1 / len) * 127 + 128;
      out.data[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

function speckle(ctx: CanvasRenderingContext2D, size: number, count: number, rnd: () => number, alpha: number): void {
  for (let i = 0; i < count; i++) {
    const v = rnd() < 0.5 ? 0 : 255;
    ctx.fillStyle = `rgba(${v},${v},${v},${rnd() * alpha})`;
    const r = 1 + rnd() * 2.5;
    ctx.fillRect(rnd() * size, rnd() * size, r, r);
  }
}

function surface(size: number, repX: number, repY: number, strength: number, paint: Painter): Surface {
  const [cc, color] = canvas2d(size);
  const [, height] = canvas2d(size);
  paint(color, height, size);
  return {
    map: toTexture(cc, repX, repY, true),
    normalMap: toTexture(normalFromHeight(height, size, strength), repX, repY, false)
  };
}

/** Appareillage de blocs décalés (pavés ou briques). */
function blocks(
  rows: number,
  cols: number,
  palette: string[],
  joint: string,
  seed: number
): Painter {
  return (c, h, size) => {
    const rnd = seeded(seed);
    c.fillStyle = joint;
    c.fillRect(0, 0, size, size);
    h.fillStyle = '#202020';
    h.fillRect(0, 0, size, size);
    const bh = size / rows;
    const bw = size / cols;
    const gap = Math.max(2, size / 220);
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? bw / 2 : 0;
      for (let k = 0; k < cols; k++) {
        const col = palette[Math.floor(rnd() * palette.length)];
        const lift = 170 + Math.floor(rnd() * 60);
        for (const wrap of [0, -size]) {
          const x = k * bw + off + wrap + gap / 2;
          const y = r * bh + gap / 2;
          c.fillStyle = col;
          c.fillRect(x, y, bw - gap, bh - gap);
          h.fillStyle = `rgb(${lift},${lift},${lift})`;
          h.fillRect(x, y, bw - gap, bh - gap);
        }
      }
    }
    speckle(c, size, size * 14, rnd, 0.11);
    speckle(h, size, size * 8, rnd, 0.22);
  };
}

export const pavingSurface = (repX: number, repY: number) =>
  surface(512, repX, repY, 2.6, blocks(8, 8, ['#6d6670', '#766e76', '#655f6b', '#7d7378', '#6f656c'], '#38323c', 7));

export const alleySurface = (repX: number, repY: number) =>
  surface(512, repX, repY, 2.8, blocks(12, 6, ['#a5603f', '#b06a45', '#9a5537', '#b9744c', '#a05a3c'], '#5a3427', 11));

export const brickSurface = (repX: number, repY: number) =>
  surface(512, repX, repY, 3.2, blocks(14, 7, ['#a8492e', '#b25233', '#963d26', '#bb5d3a', '#a1432a'], '#6d3022', 23));

export const grainSurface = (base: string, repX: number, repY: number, seed = 5) =>
  surface(256, repX, repY, 1.6, (c, h, size) => {
    const rnd = seeded(seed);
    c.fillStyle = base;
    c.fillRect(0, 0, size, size);
    h.fillStyle = '#808080';
    h.fillRect(0, 0, size, size);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * size;
      const y = rnd() * size;
      const r = 8 + rnd() * 34;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const v = rnd() < 0.5 ? 0 : 255;
      g.addColorStop(0, `rgba(${v},${v},${v},0.07)`);
      g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    speckle(c, size, 4200, rnd, 0.14);
    speckle(h, size, 3200, rnd, 0.45);
  });

export const woodSurface = () =>
  surface(256, 1, 1, 2, (c, h, size) => {
    const rnd = seeded(31);
    c.fillStyle = '#8a5435';
    c.fillRect(0, 0, size, size);
    h.fillStyle = '#909090';
    h.fillRect(0, 0, size, size);
    for (let i = 0; i < 130; i++) {
      const y = rnd() * size;
      const w = 0.6 + rnd() * 2.4;
      c.fillStyle = rnd() < 0.6 ? `rgba(45,20,8,${0.15 + rnd() * 0.3})` : `rgba(230,170,110,${rnd() * 0.22})`;
      c.fillRect(0, y, size, w);
      h.fillStyle = `rgba(0,0,0,${rnd() * 0.35})`;
      h.fillRect(0, y, size, w);
    }
  });

/** Dégradé radial (halos, étincelles, flaques de lumière au sol). */
export function glowTexture(inner = 0.0): THREE.CanvasTexture {
  const [c, ctx] = canvas2d(128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(Math.max(0.05, inner), 'rgba(255,255,255,0.85)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Flaque de lumière chaude projetée au sol sous une lampe (très économique). */
export function lightPool(x: number, z: number, radius: number, color: number, opacity: number, tex: THREE.Texture): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: tex,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.09, z);
  return m;
}

let shadowTex: THREE.CanvasTexture | null = null;

/** Ombre de contact (assombrissement doux là où un objet touche le sol). */
export function contactShadow(rx: number, rz: number, opacity = 0.55): THREE.Mesh {
  shadowTex ??= glowTexture(0.2);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({ map: shadowTex, color: 0x000000, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.045;
  m.renderOrder = 1;
  return m;
}
