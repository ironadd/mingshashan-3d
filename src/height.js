import { near, lane, flats, camps } from './route.js';
import { dune, shore } from './strata.js';
export * from './math.js';
import { clamp, smooth, noise } from './math.js';
export function createHeight(buffer) {
  const data = new Int16Array(buffer),
    size = 1537;
  if (data.length !== size * size) throw Error('高程文件不完整');
  function raw(x, z) {
    const a = clamp(x / 24 + 768, 0, 1535.99999),
      b = clamp(z / 24 + 768, 0, 1535.99999);
    const i = a | 0,
      j = b | 0,
      p = j * size + i,
      u = a - i,
      v = b - j;
    return (
      0.25 *
      ((data[p] * (1 - u) + data[p + 1] * u) * (1 - v) +
        (data[p + size] * (1 - u) + data[p + size + 1] * u) * v)
    );
  }
  function height(x, z) {
    let h = dune(x, z, raw(x, z), raw);
    if (x < -236 || x > 1648 || z < -1020 || z > 544) return h;
    const q = near(x, z),
      r = lane(x, z);
    for (const [a, y, b, w, d] of flats) {
      const e = Math.hypot(Math.max(0, Math.abs(x - a) - w), Math.max(0, Math.abs(z - b) - d));
      if (e > (a === -1 ? 28 : 14)) continue;
      h += (y - (a === -1 ? 1.1 : 0.47) - h) * (1 - smooth(0.78, a === -1 ? 28 : 14, e));
    }
    if (r) {
      const w = 1 - smooth(r.width + 2, r.width + 28, r.d);
      h += (r.y - 0.039 - h) * w;
    }
    for (const [cx, cy, cz, a] of camps) {
      const xx = x - cx,
        zz = z - cz;
      if (Math.abs(xx) + Math.abs(zz) > 90) continue;
      const u = Math.abs(xx * Math.sin(a) + zz * Math.cos(a));
      const v = Math.abs(xx * Math.cos(a) - zz * Math.sin(a));
      const w =
        (1 - smooth(0, 25, Math.hypot(Math.max(0, v - 2.8), Math.max(0, u - 15.74)))) *
        (r ? smooth(4.2, 9.4, r.d) : 1);
      h += (cy - h) * w;
    }
    if (q) {
      const bare = q.style === 'court',
        climb = q.style === 'climb';
      const w = 1 - smooth(1.63, climb ? 18 : q.style === 'wood' ? 6 : 11, q.d - q.width);
      h += (q.y - (bare ? 1.1 : climb ? 0.195 : 0.38) - h) * w;
    }
    return h;
  }
  return { height, raw };
}
