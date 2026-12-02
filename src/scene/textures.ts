import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three';

/** Small deterministic random generator, so every visit builds the same courtyard. */
export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tileable value noise: a different mix of scales in each channel. */
export function noiseTexture(size = 256): DataTexture {
  const random = seeded(11);
  const data = new Uint8Array(size * size * 4);
  const channels = [
    [8, 24, 96],
    [32, 64, 128],
    [16, 48, 128],
    [4, 8, 16],
  ];
  channels.forEach((octaves, channel) => {
    const sum = new Float32Array(size * size);
    let weightTotal = 0;
    octaves.forEach((cells, octave) => {
      const weight = 1 / (octave + 1);
      weightTotal += weight;
      const lattice = Float32Array.from({ length: cells * cells }, random);
      const at = (x: number, y: number) => lattice[((y % cells) * cells + (x % cells)) | 0]!;
      for (let y = 0; y < size; y++) {
        const fy = (y / size) * cells;
        const y0 = Math.floor(fy);
        const ty = (fy - y0) * (fy - y0) * (3 - 2 * (fy - y0));
        for (let x = 0; x < size; x++) {
          const fx = (x / size) * cells;
          const x0 = Math.floor(fx);
          const tx = (fx - x0) * (fx - x0) * (3 - 2 * (fx - x0));
          const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx;
          const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx;
          sum[y * size + x]! += (top + (bottom - top) * ty) * weight;
        }
      }
    });
    for (let i = 0; i < sum.length; i++) data[i * 4 + channel] = Math.round((sum[i]! / weightTotal) * 255);
  });
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function canvas(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  paint(element.getContext('2d')!);
  return new CanvasTexture(element);
}

/** Alpha maps for soft contact shadows: a round pool and a one-sided fade. */
export const shadowTextures = () => ({
  round: canvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.45, '#999');
    g.addColorStop(1, '#000');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }),
  edge: canvas(4, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.35, '#666');
    g.addColorStop(1, '#000');
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 128);
  }),
});
