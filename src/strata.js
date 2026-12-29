import { noise, clamp, smooth } from './math.js';
export const level = 16;
// Signed approximation to the edge of the crescent. Transform an ellipse into
// an arc with a steeper eastern horn. Both the basin and reeds follow it.
export function shore(x, z) {
  if (Math.abs(x) > 176 || Math.abs(z) > 157)
    return Math.max(49, Math.abs(x) - 124, Math.abs(z) - 65);
  const t = (x + 1) / 124,
    a = clamp(t, -1, 1),
    u = a * a;
  const centre = -19 + 22 * a + 52 * u + 10 * u * a + 2.27 * Math.sin(a * 3.8);
  const half = 34.4 + 2.1 * Math.sin(5 * a) - 3.5 * a;
  const v = (z - centre) / half;
  const r = Math.sqrt(t * t + v * v);
  const grad = Math.hypot(
    t / 124 - (v * (22 + 104 * a + 30 * u + 8.6 * Math.cos(a * 3.8))) / 124 / half,
    v / half,
  );
  return Math.max(Math.abs(x + 1) - 124, (r - 1) * clamp(r / Math.max(1e-5, grad), 21, 118));
}
// Smooth crests meet a sharp slip face. The weight decays well before
// the outer edges of the local reconstruction, where GLO-30 takes over.
export function dune(x, z, base, raw) {
  if (x < -3900 || x > 4230 || z > 4830 || z < -1560) return base;
  const blend = 1 - smooth(700, 1450, -z);
  const sand = smooth(27, 126, base) * blend;
  let h = base;
  if (sand > 0) {
    const avg = (raw(x + 57, z) + raw(x - 57, z) + raw(x, z - 57) + raw(x, z + 57)) * 0.25;
    const crest = noise(x / 246 + noise(x / 217, z / 194) * 0.23, z / 340);
    const lip = 1 - Math.abs(crest);
    h +=
      (clamp((base - avg) * 0.53, -5, 5) + 5.4 * (lip ** 3 - 0.47) + 0.73 * noise(x / 83, z / 91)) *
      sand *
      (1 - smooth(2290, 3740, Math.max(Math.abs(x), Math.abs(z))));
  }
  if (x < -420 || x > 318 || z < -598 || z > 218) return h;
  const d = shore(x, z);
  const ridge = -284 + 0.49 * (x - 47) + 0.00374 * (x - 47) ** 2 - 9 * Math.sin(x * 0.018);
  const p = z - ridge;
  const cap = 128 - 0.174 * Math.abs(x - 47) - 0.000326 * (x - 45) ** 2 + 4 * Math.sin(x / 52);
  const crescent = cap - (p > 0 ? 0.472 : -0.617) * p;
  const top = Math.max(22, crescent);
  const w =
    smooth(-378, -115, x) *
    (1 - smooth(174, 289, x)) *
    smooth(-554, -418, z) *
    (1 - smooth(-76, 46, z));
  h += (top - h) * w * 0.977;
  if (d < 0) return level - Math.min(3.3, -0.26 * d);
  const bank =
    level +
    0.155 * Math.min(16, d) +
    Math.max(0, d - 16) * 0.21 +
    0.15 * smooth(1, 5, d) * noise(x * 0.088, z * 0.114);
  const wet = 1 - smooth(10, 45, d);
  h += (bank - h) * wet;
  return Math.max(h, level + Math.min(1.76, d * 0.17));
}
export function mineral(x, z, h, out) {
  const d = shore(x, z);
  const n = noise(0.0061 * x, 0.0061 * z),
    lo = noise(0.016 * x, 0.014 * z),
    hi = noise(0.032 * x, 0.089 * z);
  const farmland =
    smooth(445, 817, -z) * (0.93 + 0.084 * n) +
    0.43 * (1 - smooth(160, 410, Math.abs(x - 440))) * smooth(125, 413, -z);
  const greenery = clamp(
    farmland *
      (0.83 + 0.65 * noise(Math.floor(x / 70) * 0.31, Math.floor(z / 96) * 0.29) + 0.1 * hi) +
      0.85 * (1 - smooth(27, 43, Math.abs(x - 390))) * (1 - smooth(31, 45, Math.abs(z + 63))),
  );
  const land = 1 - 0.48 * smooth(153, 395, h);
  const sand = (0.963 + 0.072 * n + 0.038 * lo + 0.019 * hi) * land;
  const water = 1 - smooth(0.71, 7.81, d),
    wet = 1 - smooth(0, 4.2, d);
  const r = 0.629 + 0.036 * n - 0.106 * water - 0.148 * wet;
  const g = 0.332 + 0.042 * lo - 0.06 * wet;
  const b = 0.128 + 0.022 * n + 0.023 * lo - 0.024 * wet;
  const m = 1 - 0.77 * greenery;
  const reeds =
    d < 32 && d > -0.2
      ? (0.66 + 0.17 * hi) *
        smooth(-0.2, 1.2, d) *
        (1 - smooth(10, 25, d + 4 * lo)) *
        smooth(-0.014, 0.164, shore(x, z + 0.54) - d) *
        (1 - smooth(115, 137, Math.abs(x)))
      : 0;
  return out
    .setRGB(
      (r * m + 0.048 * greenery) * sand,
      (g * m + 0.122 * greenery) * sand,
      (b * m + 0.038 * greenery) * sand,
    )
    .lerp({ r: 0.181, g: 0.235, b: 0.043 }, reeds);
}
