import * as T from 'three';
import { TAU } from './geometry.js';
import { levelAt } from './terrain.js';
import { noise, seedRandom, smooth, clamp } from './math.js';

const { sin, cos, max, min, hypot, abs } = Math;
const gold = 2.399963229728653;
const rgb = (color) => new T.Color(color);
const move = ([x, y, z], angle, r, h) => [x + sin(angle) * r, y + h, z + cos(angle) * r];

// A periodic field of pointed leaves for the small gaps between shoots.
// Alpha cuts irregular openings in the smaller three-dimensional crowns.
// The identical map goes to WebGL and to the PNG embedded in the GLB.
function leaves(density = 4010) {
  const rand = seedRandom(200405),
    size = 512,
    pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < pixels.length; i += 4) pixels[i] = pixels[i + 1] = pixels[i + 2] = 180;
  for (let j = 0; j < density; j++) {
    const x = rand() * size,
      z = rand() * size,
      a = (rand() - 0.5) * 2.9,
      dx = sin(a),
      dz = cos(a),
      r = 6 + 10 * rand(),
      w = 1.74 + 2.5 * rand(),
      l = 118 + 136 * Math.sqrt(rand());
    for (let u = -r; u <= r; u += 0.72) {
      const b = w * (1 - abs(u / r) ** 1.44);
      for (let v = -b; v <= b; v += 0.74) {
        const p =
          ((Math.round(x + dx * u + dz * v) & 511) + size * (Math.round(z + dz * u - dx * v) & 511)) *
          4;
        const t = min(255, l + (v < 0 ? -16 : 1) + (9 * u) / r);
        pixels[p] = min(255, t + 8);
        pixels[p + 1] = t;
        pixels[p + 2] = Math.round(t * 0.93);
        pixels[p + 3] = 255;
      }
    }
  }
  const tex = new T.DataTexture(pixels, size, size);
  tex.name = '柳叶与叶隙';
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.userData.mimeType = 'image/png';
  tex.needsUpdate = true;
  return tex;
}

function foliage(name, map = null) {
  return new T.MeshStandardMaterial({
    name,
    map,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.91,
    alphaTest: map ? 0.47 : 0,
    emissive: 0x111305,
  });
}

// Curved blades, scalloped crowns and twig fans share a single indexed batch
// per grove. Colour values are in linear space, as in the ground mesh.
function patch(g) {
  let p = [],
    n = [],
    uv = [],
    ids = [],
    tint = [];
  function vertex(x, y, z, nx, ny, nz, c, value = 1, u = 0, v = 0) {
    const i = p.length / 3;
    p.push(x, y, z);
    n.push(nx, ny, nz);
    uv.push(u, v);
    tint.push(
      min(255, Math.round(c.r * value * 255)),
      min(255, Math.round(c.g * value * 255)),
      min(255, Math.round(c.b * value * 255)),
      255,
    );
    return i;
  }
  function tri(a, b, c) {
    ids.push(a, b, c);
  }
  function side(a, b, c, d) {
    ids.push(a, b, c, a, c, d);
  }
  function finish(zone, material) {
    if (ids.length) {
      const shape = new T.BufferGeometry();
      shape.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      shape.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
      shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      shape.setIndex(ids);
      g.add(material, shape);
      shape.dispose();
    }
    g.flush(zone, (geo, mat) => {
      if (mat !== material) return;
      geo.setAttribute('color', new T.Uint8BufferAttribute(tint, 4, true));
      if (!material.map) geo.deleteAttribute('uv');
    });
    p = [];
    n = [];
    uv = [];
    ids = [];
    tint = [];
  }
  return { vertex, side, tri, finish, faces: () => ids.length / 3 };
}

export function oasis(g, m, random, height, allowed, shore) {
  const { vertex, side, tri, finish, faces } = patch(g);
  const canopy = foliage('柳梢与柏叶', leaves()),
    reed = foliage('苇叶与芦花'),
    tumble = foliage('沙生灌丛'),
    windbreak = foliage('绿洲防护林');
  const bark = m.pine.clone();
  bark.name = '柳干 · 纵裂树皮';
  bark.color.setHex(0xe0ccb3);
  const rng = (a, b) => a + (b - a) * random(),
    pick = (list) => list[Math.floor(random() * list.length)];
  const palette = (...colors) => colors.map(rgb);
  const spring = palette(0x7f9f37, 0x90af46, 0x8ba645, 0xa0ad39, 0x739638, 0x65893c),
    summer = palette(0x749542, 0x638a39, 0x769843, 0x88a343, 0x6e9437, 0x94af51),
    evergreen = palette(0x336039, 0x3b6232, 0x4b713d, 0x527336, 0x557846),
    foliageGreen = palette(0x72853b, 0x6b8939, 0x789446, 0x586f34, 0x728b44, 0x8e9c43),
    young = palette(0x697f26, 0x819834, 0x8e9e32, 0x587535, 0x99ac3c),
    ripe = palette(0xb5ac53, 0xaba143, 0xb6a94e, 0x98a13e, 0xc0a960),
    plumes = palette(0xffe6ac, 0xe7d1a2, 0xc79863, 0xfed39b, 0xd9b787),
    sand = palette(0xb89952, 0xa89756, 0x928648, 0x948c57, 0xb39046, 0x808047),
    barkShade = rgb(0x64513b);

  // A separate random stream keeps each old trunk and main fork stable
  // when adding more of the small, newly grown shoots.
  const fine = seedRandom(701627);
  const jitter = (a, b) => a + (b - a) * fine(),
    choose = (colors) => colors[Math.floor(colors.length * fine())];
  const detail = patch(g);
  const fresh = foliage('柳叶与细枝');
  fresh.emissive.setHex(0x1d220b);
  const bright = palette(0x99ae48, 0x839e31, 0xa4b651, 0x94b044, 0xaeae46, 0x7c9c3e);
  const older = palette(0x446d3b, 0x4e762f, 0x667f30, 0x65953f, 0x799042, 0x65823b);
  const greyGreen = palette(0x73884e, 0x899352, 0x7a9248, 0x697f4a, 0x9b9c5a, 0x839542);
  const litter = palette(0x7b642d, 0xbd9b4b, 0xab9047, 0x967436, 0x8c7941, 0x969646);

  // Individual pointed leaves curl down from their petiole. A twist in
  // each pair of triangles catches a different amount of the skylight.
  function lance([x, y, z], a, reach, rise, width, curl, c, l) {
    const u = sin(a),
      v = cos(a),
      mx = x + 0.42 * u * reach,
      mz = z + 0.42 * v * reach;
    const my = y + 0.46 * rise + curl,
      roll = width * jitter(-0.72, 0.72);
    const nx = -u * rise,
      nz = -v * rise,
      up = max(reach, 0.018);
    const i = detail.vertex(x, y, z, nx, up, nz, c, l * 0.54);
    detail.vertex(
      mx - v * width,
      my - roll,
      mz + u * width,
      nx + v * roll,
      up,
      nz - u * roll,
      c,
      l * 0.83,
    );
    detail.vertex(
      mx + v * width,
      my + roll,
      mz - u * width,
      nx - v * roll,
      up,
      nz + u * roll,
      c,
      l * 1.27,
    );
    detail.vertex(
      x + u * reach,
      y + rise,
      z + v * reach,
      nx + u * curl * 2,
      up,
      nz + v * curl * 2,
      c,
      l * 1.18,
    );
    detail.tri(i, i + 1, i + 2);
    detail.tri(i + 1, i + 3, i + 2);
  }

  // The leafy tips emerge from actual slender woody stems. Position the
  // leaves along the two segments of each arch so that every base touches.
  function twig(p, a, reach, rise, size, c, number, light) {
    const elbow = move(p, a + jitter(-0.19, 0.19), reach * 0.51, rise * 0.57 + size * 0.47);
    const end = move(p, a, reach, rise);
    const width = size * 0.064;
    let previous;
    for (const [j, pt] of [p, elbow, end].entries()) {
      const w = width * (1 - j * 0.384);
      let first;
      for (let k = 0; k < 3; k++) {
        const theta = a + (k * TAU) / 3;
        const x = sin(theta),
          z = cos(theta);
        const i = detail.vertex(
          pt[0] + x * w,
          pt[1] + (x * sin(a) + z * cos(a)) * w,
          pt[2] + z * w,
          x,
          0.42,
          z,
          barkShade,
          0.63 + j * 0.31,
        );
        if (k === 0) first = i;
        const next = k === 2 ? first : i + 1;
        if (j) detail.side(i - 3, next - 3, next, i);
      }
      if (j) {
        for (let k = 0; k < number; k++) {
          const t = (k + jitter(0.35, 0.94)) / number;
          const u = 0.5 * (j - 1 + t);
          const at = [
            previous[0] * (1 - t) + pt[0] * t,
            previous[1] * (1 - t) + pt[1] * t,
            previous[2] * (1 - t) + pt[2] * t,
          ];
          const dir = a + (k % 2 ? 1 : -1) * jitter(0.37, 1.53);
          const length = size * jitter(0.66, 1.3);
          lance(
            at,
            dir,
            length * (1 - 0.28 * u),
            length * jitter(-0.82, 0.07),
            length * jitter(0.105, 0.205),
            length * jitter(0.067, 0.31),
            fine() < 0.29 ? choose(u < 0.47 ? older : bright) : c,
            light * (0.76 + 0.42 * u) * jitter(0.73, 1.26),
          );
        }
      }
      previous = pt;
    }
  }

  function willowFan(origin, tuft, a, r, c, light) {
    const sprigs = 5 + Math.floor(fine() * 5);
    // The terminal twig also ties the lobe to the parent fork.
    const span = hypot(tuft[0] - origin[0], tuft[2] - origin[2]);
    twig(origin, a, span, tuft[1] - origin[1], 0.176, c, 4, 0.92);
    for (let i = 0; i < sprigs; i++) {
      const dir = a + gold * i + jitter(-0.25, 0.25);
      const up = i % 3 === 0;
      const reach = r * jitter(0.32, 0.78);
      const rise = up ? r * jitter(0.21, 0.57) : r * jitter(-0.65, 0.22);
      const col = choose(up ? bright : fine() < 0.59 ? summer : older);
      twig(tuft, dir, reach, rise, r * jitter(0.149, 0.244), col, 5, light * (up ? 1.17 : 0.96));
    }
  }

  // Indexed whorls, with a tapered tip at each end and a different contour
  // for each layer. The same structure gives both columnar cypresses and
  // loose deciduous crowns, in different proportions.
  function clump([x, y, z], r, h, c, segments = 6, rings = 2, light = 1, lean = 0.1) {
    const angle = random() * TAU,
      stretch = rng(0.75, 1.14),
      bend = lean * r;
    const root = vertex(x, y - h, z, 0, -1, 0, c, 0.34 * light, 0, 0);
    let prev;
    for (let t = 0; t < rings; t++) {
      const f = rings === 1 ? 0.49 : 0.255 + (0.49 * t) / (rings - 1);
      const width = r * (1.05 - abs(0.55 - f) * 0.55);
      const base = t === 0 ? root + 1 : prev + segments;
      for (let j = 0; j < segments; j++) {
        const a = angle + ((j + (t % 2) * 0.32) * TAU) / segments,
          u = sin(a),
          v = cos(a),
          rad = width * rng(0.72, 1.25);
        const Y = f + rng(-0.145, 0.125);
        const i = vertex(
          x + u * rad + bend * f,
          y + (2 * Y - 1) * h,
          z + v * rad * stretch,
          u,
          (Y - 0.34) * 1.48,
          v,
          c,
          (0.39 + Y) * light * rng(0.72, 1.27),
          (j * 2.31 * r) / segments,
          Y * h,
        );
        const next = j + 1 === segments ? base : i + 1;
        if (!t) tri(root, next, i);
        else side(i - segments, next - segments, next, i);
      }
      prev = base;
    }
    const top = vertex(x + bend, y + h, z, 0, 1, 0, c, 1.34 * light, 0.12 * r, h);
    for (let j = 0; j < segments; j++) tri(prev + j, prev + ((j + 1) % segments), top);
  }
  // A pointed blade with a folded midrib. The blade has a finite width at
  // its attachment and a slight kink where it rolls over towards the tip.
  function blade([x, y, z], a, r, h, w, bow, c, l = 1) {
    const u = sin(a),
      v = cos(a),
      ex = v * w,
      ez = -u * w,
      nx = -u * h,
      ny = max(r, w),
      nz = -v * h;
    const i = vertex(x + ex * 0.4, y, z + ez * 0.4, nx, ny, nz, c, 0.44 * l, 0, 0);
    vertex(x - ex * 0.4, y, z - ez * 0.4, nx, ny, nz, c, 0.48 * l, 0.03, 0);
    vertex(
      x + 0.48 * r * u - ex,
      y + 0.56 * h + bow,
      z + 0.48 * r * v - ez,
      nx,
      ny * 1.8,
      nz,
      c,
      l,
      0.03,
      0.12,
    );
    vertex(
      x + 0.43 * r * u + ex,
      y + 0.51 * h + bow,
      z + 0.43 * r * v + ez,
      nx,
      ny * 1.4,
      nz,
      c,
      l * 1.16,
      0,
      0.12,
    );
    vertex(x + r * u, y + h, z + r * v, -nx * 0.23, ny, -nz * 0.23, c, l * 1.48, 0.01, 0.2);
    side(i, i + 1, i + 2, i + 3);
    tri(i + 3, i + 2, i + 4);
  }
  // A tapered, triangulated stem retains its profile around the whole lake.
  function stem([x, y, z], [X, Y, Z], w, t, c, l = 1, segments = 3) {
    const a = random() * TAU;
    let start;
    for (let j = 0; j < segments; j++) {
      const q = a + (TAU * j) / segments,
        u = sin(q),
        v = cos(q);
      const i = vertex(x + w * u, y, z + w * v, u, 0.08, v, c, 0.58 * l, 0.07 * j, 0);
      if (!j) start = i;
      vertex(X + t * u, Y, Z + t * v, u, 0.2, v, c, l, 0.07 * j, 0.12);
      const k = j + 1 === segments ? start : i + 2;
      side(i, k, k + 1, i + 1);
    }
  }
  // Branchlets begin inside the crown, arc out past its edge and fall in
  // alternating streams. Adjacent leaves attach along the same curved path.
  function pendant(tip, a, r, length, c, old) {
    const [x, y, z] = tip,
      u = sin(a),
      v = cos(a),
      bend = rng(0.03, 0.18);
    const tipX = x + r * u,
      tipZ = z + r * v,
      knots = old ? 5 : 3,
      w = rng(0.072, 0.126) * min(1, length * 0.77 + 0.16);
    let last = tip,
      prev;
    for (let j = 0; j <= knots; j++) {
      const f = j / knots,
        q = 2 * f - f * f,
        X = tipX + u * r * (q - 1) + length * bend * f * f,
        Y = y - length * f ** 1.54 + 0.13 * r * sin(f * Math.PI),
        Z = tipZ + v * r * (q - 1) + 0.105 * r * sin(f * 5),
        wide = w * (1 - 0.95 * f ** 1.64) * rng(0.74, 1.29);
      for (let k = 0; k < 3; k++) {
        const ang = a + (TAU * k) / 3 + f * 0.73,
          tx = sin(ang),
          tz = cos(ang);
        const i = vertex(
          X + wide * tx,
          Y,
          Z + wide * tz,
          tx,
          0.43,
          tz,
          c,
          rng(0.82, 1.28) * (0.89 + 0.31 * f),
          0.09 * k,
          f * length * 0.55,
        );
        if (!k) prev = i;
        const next = k === 2 ? prev : i + 1;
        if (j) side(i - 3, i, next, next - 3);
      }
      if (j) {
        if (old) {
          for (let k = 0; k < 3; k++) {
            const t = (k + fine()) / 3;
            const bud = [
              last[0] + t * (X - last[0]),
              last[1] + t * (Y - last[1]),
              last[2] + t * (Z - last[2]),
            ];
            const size = jitter(0.082, 0.205) * (1 - 0.24 * f);
            lance(
              bud,
              a + (3 * j + k) * gold,
              size,
              -size * jitter(0.63, 1.36),
              size * 0.147,
              size * 0.25,
              choose(fine() < 0.61 ? summer : bright),
              jitter(0.71, 1.28),
            );
          }
        }
        const count = old ? 2 : 1;
        for (let k = 1; k <= count; k++) {
          const t = k / (count + 1);
          const base = [
            last[0] + t * (X - last[0]),
            last[1] + t * (Y - last[1]),
            last[2] + t * (Z - last[2]),
          ];
          const s = rng(0.078, 0.215) * (1 - f * 0.49);
          blade(
            base,
            a + gold * (j * count + k),
            s,
            -rng(0.115, 0.24),
            rng(0.013, 0.034),
            s * 0.24,
            c,
            rng(0.91, 1.32),
          );
        }
      }
      last = [X, Y, Z];
    }
  }

  // The two Chinese willows at Fuqi Liu have a common root flare. Their
  // trunks separate in the plane of the view, then turn back together.
  function willow(x, z, H, old = false, twin = 0) {
    const y = levelAt(x, z, height),
      twinned = !!twin;
    const angle = twinned ? (twin === 1 ? 0.58 : Math.PI + 0.58) : random() * TAU;
    const shift = twinned ? 0.34 : 0;
    const start = move([x, y, z], angle, shift, 0);
    const lean = twinned ? 0.216 : rng(0.043, 0.13);
    const root = [start[0], y - 0.74, start[2]];
    const p1 = move(start, angle, lean * H * 0.11, H * 0.093);
    const p2 = move(start, angle + 0.14, lean * H * 0.41, H * 0.19);
    const p3 = move(start, angle - 0.17, lean * H * 0.78, H * 0.308);
    const p4 = move(start, angle + 0.1, lean * H * 0.88, H * 0.391);
    const p5 = move(start, angle + 0.2, lean * H, H * 0.508);
    const p6 = move(start, angle - 0.045, lean * H * 1.05, H * 0.62);
    const p7 = move(
      p6,
      twinned ? angle + Math.PI + 0.45 : angle - 0.65,
      H * (twinned ? 0.101 : 0.056),
      H * 0.108,
    );
    const trunk = [root, p1, p2, p3, p4, p5, p6, p7];
    const w = H * (twinned ? 0.053 : old ? 0.064 : 0.032);
    g.tube(
      bark,
      trunk,
      [1.43, 1, 0.87, 0.73, 0.69, 0.57, 0.339, 0.091].map((v) => v * w),
      old ? 15 : 6,
      old ? 3 : 1,
    );
    if (old) {
      for (let k = 0; k < 10; k++) {
        const a = angle + (k * TAU) / 10 + rng(-0.106, 0.106);
        const end = move(start, a, w * rng(2.21, 3.39), 0);
        const mid = move(start, a - 0.16, w * 1.65, 0);
        mid[1] = height(mid[0], mid[2]) + w * rng(-0.067, 0.101);
        end[1] = min(y, height(end[0], end[2])) - 0.25;
        // Every root emerges inside the main bole and returns under the sand.
        g.tube(
          bark,
          [p1, move(start, a, w * 0.98, w * 0.36), mid, end],
          [w * 0.29, w * 0.384, w * 0.21, 0.037],
          7,
          2,
        );
        // Ridges are embedded in the stem all along their length.
        const path = trunk
          .slice(0, 6)
          .map((p, i) => move(p, a + 0.08 * i, w * [1.21, 0.96, 0.843, 0.697, 0.63, 0.41][i], 0));
        g.tube(
          bark,
          path,
          [0.138, 0.127, 0.112, 0.09, 0.084, 0.015].map((k) => k * w),
          5,
          3,
        );
      }
      // A short old break on the shaded side, with living shoots above it.
      const nub = move(p3, angle + 1.32, w * 1.35, w * 0.59);
      g.tube(bark, [p3, nub], [w * 0.39, w * 0.28], 10);
      g.oval(bark, ...nub, w * 0.285, w * 0.247, w * 0.288, 0.25, 10, 5);
    }
    const arms = old ? 8 : 5,
      sprays = old ? 5 : 3;
    for (let i = 0; i < arms; i++) {
      const a = angle + i * gold + rng(-0.23, 0.23),
        f = i / (arms - 1);
      const base = trunk[2 + Math.floor(5 * f)],
        span = H * (0.44 - 0.268 * f) * rng(0.834, 1.23);
      const rise = H * (0.525 + 0.347 * f + rng(-0.042, 0.052)) + y - base[1];
      const b1 = move(base, a + 0.17, span * 0.26, rise * 0.38);
      const b2 = move(base, a - 0.065, span * 0.645, rise * 0.71);
      const end = move(base, a, span, rise);
      g.tube(
        bark,
        [base, b1, b2, end],
        [0.424, 0.29, 0.165, 0.062].map((k) => k * w * (1 - f * 0.49)),
        old ? 8 : 4,
        old ? 2 : 1,
      );
      for (let k = 0; k < sprays; k++) {
        const heading = a + (k % 2 ? 1 : -1) * rng(0.42, 1.51);
        const basePoint = k === 0 ? b1 : k < 3 ? b2 : end;
        const h = rng(0.092, 0.179) * H,
          sideLength = H * rng(0.069, 0.154);
        const elbow = move(basePoint, heading + 0.31, sideLength * 0.55, h * 0.72);
        const tip = move(basePoint, heading, sideLength, h);
        g.tube(bark, [basePoint, elbow, tip], [0.126 * w, 0.077 * w, 0.027 * w], old ? 5 : 3);
        const c = pick(twinned ? summer : spring),
          r = rng(0.081, 0.123) * H;
        clump(
          tip,
          old ? r * 0.491 : r,
          r * rng(0.78, 1.33) * (old ? 0.55 : 1),
          c,
          old ? 9 : 6,
          old ? 3 : 2,
          1.01 + f * 0.16,
        );
        // Allow fresh sprays to break the rim of each old tree's crown.
        // Keep each spray anchored to a woody tip or its parent tuft.
        if (old) {
          for (let k = 0; k < 6; k++) {
            const q = gold * k + a;
            const tuft = move(tip, q, r * rng(0.54, 0.79), r * rng(0.19, 0.68));
            clump(tuft, 0.287 * r, 0.313 * r, pick(summer), 5, 2, 1.03, 0.32);
            willowFan(tip, tuft, q, r, c, 0.95 + f * 0.21);
            for (let j = 0; j < 5; j++) {
              const t = q + gold * j;
              const base = move(tuft, t, 0.128 * r, r * rng(0.03, 0.128));
              for (let l = 0; l < 2; l++) {
                const reach = rng(0.215, 0.53) * r;
                blade(
                  base,
                  t + 0.81 * l,
                  reach,
                  reach * rng(-0.374, 0.679),
                  reach * 0.085,
                  0.087 * r,
                  c,
                  rng(0.91, 1.52),
                );
              }
            }
          }
        }
        const count = old ? 13 : 6;
        for (let j = 0; j < count; j++) {
          const dir = heading + gold * j,
            length = H * rng(0.117, twinned ? 0.235 : 0.365) * (1 - f * 0.24);
          pendant(
            tip,
            dir,
            r * rng(0.81, 1.37),
            max(0.15, min(tip[1] - y - (old ? 3.61 : 1.1), length)),
            pick(twinned ? summer : spring),
            old,
          );
        }
      }
    }
  }
  const elders = [
    [-115, 32.6],
    [-17, 31],
    [486, -293],
  ];
  willow(-115, 32.6, 10.9, true);
  finish('月牙泉古柳', canopy);
  detail.finish('月牙泉古柳', fresh);
  willow(-17, 31, 9.63, true);
  finish('左公柳', canopy);
  detail.finish('左公柳', fresh);
  willow(486, -293, 10.25, true, -1);
  willow(486, -293, 11.81, true, 1);
  finish('夫妻柳 · 同根双干', canopy);
  detail.finish('夫妻柳 · 同根双干', fresh);

  // Low plants and spent willow leaves collect between the root flares.
  // Keep a hand-placed core within the little plot of each landmark. All
  // growth beyond that plot goes through the path and sightline mask.
  function understory(x, z, paired) {
    const radius = paired ? 6.97 : 3.78;
    const angle = paired ? 0.586 : 1.16;
    const amount = paired ? 896 : 411;
    for (let i = 0; i < amount; i++) {
      const q = fine() * TAU,
        r = 0.61 + (radius - 0.61) * fine() ** 1.27;
      const across = sin(q) * r,
        along = cos(q) * r * (paired ? 0.68 : 0.83);
      const X = x + across * sin(angle) - along * cos(angle);
      const Z = z + across * cos(angle) + along * sin(angle);
      if (r > 2.11 && !allowed(X, Z, 0.52)) continue;
      const cover = noise(X * 1.31, Z * 1.48) + 0.53 * noise(X * 2.35, Z * 2.26);
      if (cover < -0.38 || fine() < 0.48 * smooth(0.5, 1, r / radius)) continue;
      const y = levelAt(X, Z, height);
      const origin = [X, y - 0.068, Z],
        a = fine() * TAU;
      const h = jitter(0.122, 0.374) * (1 + 0.31 * cover);
      for (let k = 0; k < 9; k++) {
        const theta = a + k * gold;
        const extent = jitter(0.28, 0.96) * h;
        lance(
          origin,
          theta,
          extent,
          h * jitter(0.54, 1.36),
          jitter(0.012, 0.036),
          h * 0.29,
          choose(k < 4 ? older : fine() < 0.64 ? greyGreen : litter),
          jitter(0.68, 1.31),
        );
      }
      if (cover > 0.24 && fine() < 0.53) {
        for (let k = 0; k < 3; k++) {
          twig(
            origin,
            a + gold * k,
            h * jitter(0.53, 1.12),
            h * jitter(0.72, 1.76),
            h * 0.4,
            choose(greyGreen),
            3,
            0.96,
          );
        }
      }
    }
    for (let i = 0; i < (paired ? 1090 : 392); i++) {
      const a = TAU * fine();
      const [X, , Z] = move([x, 0, z], a, jitter(0.67, radius * 0.86), 0);
      if (hypot(X - x, Z - z) > 2.11 && !allowed(X, Z, 0.162)) continue;
      const y = levelAt(X, Z, height);
      const orientation = a + jitter(-1.24, 1.27);
      const l = jitter(0.072, 0.19),
        [ex, , ez] = move([X, 0, Z], orientation, l, 0);
      lance(
        [X, y - 0.009, Z],
        orientation,
        l,
        levelAt(ex, ez, height) - y + 0.015,
        jitter(0.014, 0.034),
        0.014,
        choose(litter),
        jitter(0.7, 1.34),
      );
    }
  }
  for (const [x, z] of elders) {
    understory(x, z, x === 486);
    detail.finish(x === 486 ? '夫妻柳树下' : '泉畔古柳树下', tumble);
  }

  function cypress(x, z, h) {
    const y = levelAt(x, z, height);
    const w = h * rng(0.123, 0.209);
    stem([x, y - 0.35, z], [x, y + 0.91 * h, z], h * 0.033, 0.035, barkShade, 1, 6);
    clump([x, y + 0.507 * h, z], w * 0.75, 0.51 * h, pick(evergreen), 8, 3);
    for (let k = 0; k < 27; k++) {
      const f = k / 27,
        r = w * (1 - 0.75 * f * f) * rng(0.58, 0.98);
      const pt = move([x, y, z], gold * k, r * 0.675, h * (0.243 + 0.596 * f));
      for (let j = 0; j < 5; j++) {
        lance(
          pt,
          gold * k + jitter(-0.71, 0.71),
          w * jitter(0.22, 0.54),
          h * jitter(0.058, 0.167),
          w * jitter(0.061, 0.121),
          w * 0.12,
          choose(evergreen),
          jitter(0.96, 1.46),
        );
      }
      clump(
        pt,
        w * rng(0.26, 0.53),
        h * rng(0.096, 0.206),
        pick(evergreen),
        5,
        2,
        0.81 + 0.47 * f,
        0.21,
      );
    }
  }
  // Check both normal directions. Only the inward (south-facing) shore
  // carries a continuous belt of trees. The dune side remains open.
  const inner = (x, z) => shore(x, z + 0.53) > shore(x, z - 0.53);
  const planted = elders.map(([x, z]) => [x, z, 6.3]);
  function clear(x, z, r) {
    return (
      planted.every(([a, b, w]) => (a - x) ** 2 + (b - z) ** 2 > (r + w) ** 2) && allowed(x, z, r)
    );
  }
  for (let i = 0; i < 2100 && planted.length < 31; i++) {
    const x = rng(-129, 129),
      z = rng(-35, 67),
      d = shore(x, z);
    if (d < 2.6 || d > 20 || !inner(x, z) || height(x, z) > 28) continue;
    const h = rng(3.86, 8.21),
      r = h * 0.766;
    if (!clear(x, z, r)) continue;
    willow(x, z, h);
    planted.push([x, z, r]);
    if (faces() > 62000) finish('南岸柳丛', canopy);
  }
  finish('南岸柳丛', canopy);
  const target = planted.length + 55;
  for (let i = 0; i < 1700 && planted.length < target; i++) {
    const x = rng(-114, 114),
      z = rng(-24, 64),
      d = shore(x, z);
    if (d < 4.2 || d > 45 || !inner(x, z) || height(x, z) > 24.2) continue;
    // Avoid planting a lone column on the cut bank behind the old willow.
    const slope = hypot(height(x + 2, z) - height(x - 2, z), height(x, z + 2) - height(x, z - 2)) / 4;
    if (slope > 0.263 || (x < -86 && d > 16)) continue;
    // Preserve the open strip immediately behind the historic trees.
    if ((x < -17 && x > -44 && z > 23 && z < 39) || (x < -103 && z > 23)) continue;
    const h = rng(2.78, 7.07),
      r = h * 0.27;
    if (!clear(x, z, r)) continue;
    cypress(x, z, h);
    planted.push([x, z, r]);
  }
  finish('鸣月阁周边', canopy);
  detail.finish('泉岸柏枝', fresh);
  // Runners form patches, with older, straw-coloured stems behind the
  // waterline and new green shoots on the wet edge. Seed heads lean together.
  function rush(x, z, h, dense, tone) {
    const y = levelAt(x, z, height),
      a = random() * TAU;
    const c = pick(random() < tone ? ripe : young);
    const offset = dense ? 0.235 : 0.397;
    const count = dense ? 6 : 4;
    for (let j = 0; j < count; j++) {
      const q = a + gold * j,
        r = offset * rng(0.15, 1);
      const X = x + sin(q) * r,
        Z = z + cos(q) * r;
      const topY = y + h * rng(0.66, 1.08);
      const Y = min(y, levelAt(X, Z, height)) - (dense ? 0.166 : 0.205);
      const top = [X + h * (0.118 + 0.07 * sin(q)), topY, Z + h * 0.097 * cos(q)];
      const p = [X, Y, Z],
        t = pick(random() < tone ? ripe : young);
      stem(p, top, 0.016, 0.0067, t, 1.18);
      const total = dense ? 5 : 4;
      for (let k = 0; k < total; k++) {
        const f = 0.147 + k * 0.14;
        const base = [X + f * (top[0] - X), Y + f * (topY - Y), Z + f * (top[2] - Z)];
        const roll = q + gold * k;
        blade(
          base,
          roll,
          h * rng(0.107, 0.325),
          h * rng(-0.093, 0.25),
          rng(0.026, 0.06),
          h * rng(0.031, 0.143),
          k % 2 ? c : t,
          rng(0.91, 1.24),
        );
      }
      if (j === 0 || random() < (dense ? 0.22 : 0.063)) {
        const L = rng(0.131, 0.262) * h;
        const head = pick(plumes);
        const apex = [top[0] + L * 0.376, topY + L, top[2]];
        stem(top, apex, 0.032, 0.007, head, 1.42);
        const tufts = dense ? 6 : 3;
        for (let k = 0; k < tufts; k++) {
          const f = (k / tufts) * 0.75;
          blade(
            [top[0] + f * L * 0.376, topY + L * f, top[2]],
            1.17 + gold * k,
            L * rng(0.103, 0.239),
            L * rng(0.22, 0.45),
            0.026,
            L * 0.034,
            head,
            rng(0.91, 1.27),
          );
        }
      }
    }
    for (let i = 0; i < (dense ? 9 : 6); i++) {
      blade(
        [x, y - 0.093, z],
        a + i * gold,
        rng(0.24, 0.61),
        h * rng(0.29, 0.82),
        rng(0.036, 0.078),
        h * 0.194,
        c,
        rng(0.69, 1.22),
      );
    }
  }
  // Select evenly across a footprint before drawing to a fixed face budget.
  // A longer shore or an enlarged path will not leave a bare last quadrant.
  function drawPatches(list, budget, zone, mat, draw, bands = 1, axis = 0) {
    // Keep each batch spatially compact for culling and below 65k vertices
    // where possible. Allocate each strip an equal share of the coverage.
    if (bands > 1) list.sort((a, b) => a[axis] - b[axis]);
    const count = list.length;
    let used = 0;
    for (let band = 0; band < bands; band++) {
      const from = Math.floor((count * band) / bands);
      let end = Math.floor((count * (band + 1)) / bands);
      while (end > from && used + faces() < (budget * (band + 1)) / bands) {
        const j = from + Math.floor(random() * (end - from)),
          item = list[j];
        list[j] = list[--end];
        draw(...item);
      }
      used += faces();
      finish(bands > 1 ? zone + ' ' + (band + 1) : zone, mat);
    }
  }
  const fringe = [],
    fen = [],
    banks = [];
  for (let i = -136; i < 136; i += 0.783) {
    for (let j = -78; j < 78; j += 0.783) {
      const x = i + random() * 0.783,
        z = j + random() * 0.783;
      const d = shore(x, z);
      if (d < -0.78 || d > 16) continue;
      const green = inner(x, z);
      const n = noise(x * 0.147, z * 0.117) + 0.39 * noise(x * 0.418, z * 0.37);
      if (d < (green ? 3.51 : 1.65) + n * 0.73 && n > (green ? -0.61 : 0.012)) {
        if (height(x, z) < 15.09 || !allowed(x, z, 0.96)) continue;
        const h = (green ? 1.49 : 0.93) * rng(0.77, 1.17) * (0.93 + 0.22 * n);
        fringe.push([x, z, h, true, clamp(0.21 + 0.065 * d - 0.31 * n, 0.07, 0.86)]);
      } else if (d > 1.25 && green && n > -0.26 && height(x, z) < 24 && allowed(x, z, 1.25)) {
        banks.push([x, z, rng(0.62, 1.54), true]);
      }
    }
  }
  drawPatches(fringe, 276000, '泉畔芦苇', reed, rush, 7);
  for (let i = 360; i < 435; i += 1.02) {
    for (let j = -100; j < -36; j += 1.02) {
      const x = i + random(),
        z = j + random(),
        u = x - 397.5,
        v = z + 68;
      const f = hypot(u / 37.5, (v + 0.116 * u) / 32) + 0.115 * noise(x * 0.14, z * 0.12);
      if (f > 1 || !allowed(x, z, 1.16)) continue;
      const field = noise(x * 0.1, z * 0.123) + 0.34 * noise(x * 0.45, z * 0.41);
      const h = (1.87 + 0.425 * field + rng(-0.215, 0.269)) * (1 - 0.42 * smooth(0.67, 1.11, f));
      fen.push([x, z, h, false, clamp(0.342 + 0.42 * field)]);
    }
  }
  drawPatches(fen, 269000, '芦苇荡', reed, rush, 7);

  // The green bank has Tamarix-like branched shrubs. In the dry fans
  // these give way to scattered tussocks, absent from the dune crests.
  function scrub(x, z, h, wet) {
    const bank = wet && z < 47;
    const y = levelAt(x, z, height),
      a = random() * TAU,
      p = [x, y - 0.17, z];
    if (wet || h > 0.68) {
      const c = pick(wet ? foliageGreen : sand);
      clump(
        [x, y + h * 0.336, z],
        h * (bank ? 0.376 : wet ? 0.683 : 0.524),
        h * (bank ? 0.413 : 0.614),
        c,
        6,
        2,
        0.88,
      );
      for (let i = 0; i < (wet ? 4 : 6); i++) {
        const q = a + i * gold;
        const bud = move([x, y, z], q, h * rng(0.31, 0.59), h * rng(0.28, 0.61));
        stem(p, bud, h * 0.027, 0.01, barkShade);
        clump(
          bud,
          h * (bank ? rng(0.17, 0.286) : wet ? rng(0.32, 0.47) : rng(0.176, 0.359)),
          h * (bank ? rng(0.148, 0.308) : rng(0.213, 0.51)),
          pick(wet ? foliageGreen : sand),
          5,
          1,
          1.14,
          0.28,
        );
        if (bank) {
          const leaf = choose(fine() < 0.68 ? greyGreen : foliageGreen);
          twig(
            bud,
            q + jitter(-0.58, 0.58),
            h * jitter(0.14, 0.39),
            h * jitter(0.09, 0.47),
            h * 0.163,
            leaf,
            3,
            1.11,
          );
          for (let k = 0; k < 4; k++) {
            const reach = h * jitter(0.19, 0.358);
            lance(
              bud,
              q + gold * k,
              reach,
              h * jitter(0.139, 0.47),
              reach * 0.167,
              h * 0.089,
              choose(k % 2 ? older : greyGreen),
              jitter(0.83, 1.38),
            );
          }
        }
        for (let k = 0; k < (wet ? 1 : 2); k++)
          blade(bud, q + 1.38 * k, h * 0.32, h * rng(0.141, 0.465), h * 0.063, 0.03, c, 1.36);
      }
    } else {
      const c = pick(sand);
      for (let i = 0; i < 11; i++) {
        const r = rng(0.26, 1.16);
        blade(
          p,
          a + i * gold,
          r * h,
          h * rng(0.78, 1.68) * (1.28 - r * 0.56),
          rng(0.014, 0.041),
          h * rng(0.146, 0.413),
          i % 3 ? c : pick(sand),
          rng(0.89, 1.29),
        );
      }
    }
  }
  drawPatches(banks, 63600, '泉岸灌木', canopy, scrub);
  detail.finish('泉岸灌木 · 新梢', fresh);
  const dry = [];
  for (let i = 0; i < 1910; i++) {
    const x = rng(-178, 544),
      z = rng(-448, 126);
    if (x < 167 && z < -160 && random() > 0.17) continue;
    if (noise(x / 43, z / 60) < -0.14 || noise(x / 16, z / 19) < -0.29) continue;
    const y = height(x, z);
    if (y < 16.4 || y > 35 || abs(height(x + 4, z) - y) + abs(height(x, z + 4) - y) > 1.75) continue;
    if (abs(x) < 149 && abs(z) < 98 && shore(x, z) < 14) continue;
    const count = 4 + random() * 8;
    for (let j = 0; j < count; j++) {
      const X = x + rng(-5, 5),
        Z = z + rng(-4, 4),
        H = 0.31 + 0.747 * random() ** 4;
      if (allowed(X, Z, H * 1.17)) dry.push([X, Z, H, false]);
    }
  }
  drawPatches(dry, 100000, '沙地草丛', tumble, scrub, 4);
  const foot = [];
  for (let i = 0; i < 270; i++) {
    const x = i % 3 === 0 ? rng(-67, -58) : rng(-60, 48),
      z = i % 3 === 0 ? rng(53, 108) : rng(106.5, 116);
    if (noise(x / 8, z / 10) < -0.38 || !allowed(x, z, 1.12)) continue;
    foot.push([x, z, rng(0.34, 1.18), random() < 0.68]);
  }
  drawPatches(foot, 44000, '南墙梭梭', tumble, scrub, 2);

  function poplar(x, z, h, close) {
    const y = levelAt(x, z, height),
      a = random() * TAU;
    const crown = move([x, y, z], a, h * 0.073, h * 0.624);
    const shade = pick(foliageGreen);
    const w = h * rng(0.178, 0.358);
    stem(
      [x, y - (close ? 0.69 : 1.15), z],
      crown,
      0.031 * h,
      0.011 * h,
      barkShade,
      0.95,
      close ? 5 : 3,
    );
    if (close) {
      clump(crown, w * 0.787, h * 0.337, shade, 7, 3, 0.84);
      for (let j = 0; j < 5; j++) {
        const b = move(crown, a + j * gold, w * 0.74, h * rng(-0.134, 0.167));
        clump(b, w * 0.53, h * rng(0.114, 0.222), pick(foliageGreen), 6, 2, rng(0.93, 1.21));
        const fork = move([x, y, z], a, h * 0.036, h * (0.305 + 0.038 * j));
        stem(fork, b, h * 0.014, h * 0.005, barkShade, 0.91, 4);
        for (let l = 0; l < 6; l++) {
          const bAngle = a + j * gold + gold * l;
          const end = move(b, bAngle, w * jitter(0.297, 0.538), h * jitter(-0.146, 0.209));
          clump(
            end,
            w * jitter(0.191, 0.359),
            h * jitter(0.047, 0.126),
            choose(foliageGreen),
            5,
            1,
            jitter(0.941, 1.41),
            jitter(-0.44, 0.41),
          );
        }
        if (z > -381 || (x > 392 && x < 497 && z < -666) || (z > -618 && z < -459)) {
          for (let k = 0; k < 9; k++) {
            const dir = a + j * gold + gold * k;
            lance(
              b,
              dir,
              w * jitter(0.49, 0.926),
              h * jitter(-0.095, 0.186),
              w * 0.103,
              w * 0.137,
              choose(foliageGreen),
              1.2,
            );
          }
        }
      }
    } else {
      clump(crown, w, h * 0.394, shade, 5, 2);
      const bud = move(crown, a + 1.6, w * 0.64, -h * 0.073);
      clump(bud, w * 0.64, h * 0.227, shade, 4, 1, 0.87);
    }
  }
  const entryLeaves = foliage('入口杨树 · 透光叶簇', leaves(2200));
  entryLeaves.map.name = '杨树疏叶';
  entryLeaves.alphaTest = 0.417;
  const grove = [];
  for (let i = 342; i < 515; i += 5.75) {
    for (let j = -844; j < -330; j += 5.75) {
      const x = i + rng(-2, 2),
        z = j + rng(-2, 2);
      const edge = abs(x - 427 - 7 * sin(z * 0.037)) / 86;
      const field = noise(x / 22, z / 36);
      if (edge > 0.99 + 0.116 * field || field < -0.45 || random() < 0.21) continue;
      const h = rng(5.46, 11.48);
      if (height(x, z) > 47 || !allowed(x, z, h * 0.48)) continue;
      grove.push([x, z, h, true]);
    }
  }
  drawPatches(grove, 563000, '入口林带', entryLeaves, poplar, 5, 1);
  detail.finish('入口林缘', fresh);
  // Sparse rows in the irrigated belt north of the dunes. Leave broad gaps
  // and irregular edges instead of filling the desert behind the pavilion.
  for (let j = 0; j < 3; j++) {
    const stretch = [];
    for (let k = 0; k < 119; k++) {
      const z = -496 - 335 * j - random() * 569;
      const x = rng(-1790, z < -790 ? 1240 : 260),
        a = rng(-0.187, 0.187);
      for (let i = 0; i < 42; i++) {
        const X = x + i * 7.62 + rng(-2, 2),
          Z = z + a * i * 7.62 + rng(-4, 4);
        if (
          X > (Z < -790 ? 1430 : 190) + noise(X / 95, Z / 172) * 184 ||
          Z > -537 + noise(X / 98, Z / 171) * 88 ||
          noise(X / 105, Z / 83) < -0.378
        )
          continue;
        const h = rng(8.2, 16.7),
          y = height(X, Z);
        if (y > 46 || abs(height(X - 6, Z) - y) > 2.17 || abs(height(X, Z + 6) - y) > 2.17) continue;
        if (allowed(X, Z, h * 0.414)) stretch.push([X, Z, h, false]);
      }
    }
    drawPatches(stretch, 59800, '北部绿洲 ' + (j + 1), windbreak, poplar);
  }
}
