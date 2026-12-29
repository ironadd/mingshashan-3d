import * as T from 'three';

const { sin, cos, PI, abs, max, min, sqrt } = Math;
const TAU = PI * 2;
const vec = (a) => new T.Vector3(...a);
const sides = [-1, 1];
const brown = 0xb9824d,
  mane = 0x74421f,
  dark = 0x452716,
  ivory = 0xbd9365;
const leather = 0x562b1d,
  red = 0x9c251a,
  brass = 0xc38d45,
  cord = 0xdebd83;

// Deterministic yarn and coat grain. Axes of the coat UVs follow the longer
// guard hairs at the rump, neck and fetlocks.
function randomStream(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

function finish(cloth) {
  const size = 512;
  const arr = new Uint8Array(size * size * 4);
  const rng = randomStream(107);
  const field = Float32Array.from({ length: 65536 }, () => rng() - 0.5);
  const at = (x, y) => field[(x & 255) + ((y & 255) << 8)];
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j;
    return (
      (1 - b) * ((1 - a) * at(i, j) + a * at(i + 1, j)) +
      b * ((1 - a) * at(i, j + 1) + a * at(i + 1, j + 1))
    );
  }
  function weaving(u, v) {
    const d = min(u, 1 - u, v, 1 - v);
    const gold = 0xe6a44a,
      cream = 0xffdd98,
      umber = 0x6e2717,
      wine = 0xa53215;
    const tile = (x) => abs((x % 1) - 0.5);
    if (d < 0.025) return umber;
    if (d < 0.039) return cream;
    if (d < 0.108) {
      const p = tile((min(u, 1 - u) < min(v, 1 - v) ? v : u) * 14) + abs(d - 0.073) * 13;
      return p < 0.13 ? wine : p < 0.28 ? cream : p < 0.42 ? gold : umber;
    }
    if (d < 0.12) return cream;
    if (d < 0.138) return wine;
    const p = abs(u - 0.5) * 1.13 + abs(v - 0.53);
    if (p < 0.062) return cream;
    if (p < 0.126) return p < 0.092 ? umber : gold;
    if (p < 0.242) return p < 0.204 ? wine : p < 0.226 ? cream : umber;
    return tile(u * 8) + tile(v * 8) < 0.16 ? gold : 0xdc611c;
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size;
      const rgb = cloth ? weaving(u, v) : 0xffffff;
      const s = u + 0.035 * noise(u * 8, v * 4) + 0.006 * sin(TAU * (v * 2 + u * 8));
      const t = cloth
        ? 0.94 + 0.037 * cos(x * PI) * sin(y * PI * 0.5) + 0.11 * (rng() - 0.5)
        : 0.877 +
          0.18 * noise(u * 5, v * 6) +
          0.14 * noise(s * 29, v * 19) +
          0.16 * noise(s * 64, v * 16) +
          0.201 * noise(s * 256, v * 32) +
          0.092 * (rng() - 0.5);
      const k = 4 * (y * size + x);
      arr[k] = min(255, (rgb >> 16) * t);
      arr[k + 1] = min(255, ((rgb >> 8) & 255) * t);
      arr[k + 2] = min(255, (rgb & 255) * t);
      arr[k + 3] = 255;
    }
  const map = new T.DataTexture(arr, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

function sample(profile, t) {
  const n = profile.length - 1,
    k = min(n - 1, Math.floor(t * n)),
    f = t * n - k;
  return profile[k].map((a, i) => {
    const b = profile[k + 1][i],
      da = (b - profile[max(k - 1, 0)][i]) * 0.5,
      db = (profile[min(n, k + 2)][i] - a) * 0.5;
    return a + f * (da + f * (3 * (b - a) - 2 * da - db + f * (2 * (a - b) + da + db)));
  });
}

// A single indexed mesh per finish per gait. Wrapped grids share normals at
// the UV seam so that a change of yaw never exposes a lighting discontinuity.
class Batch {
  p = [];
  rgb = [];
  tex = [];
  idx = [];
  seams = [];
  transform = null;
  colors = new Map();
  point([x, y, z, color, gain = 1, s = 0, t = 0]) {
    if (this.transform) [x, y, z] = this.transform(x, y, z);
    this.p.push(x, y, z);
    if (!this.colors.has(color)) this.colors.set(color, new T.Color(color));
    const c = this.colors.get(color);
    this.rgb.push(min(1, c.r * gain), min(1, c.g * gain), min(1, c.b * gain));
    this.tex.push(s, t);
  }
  grid(cols, rows, fn, wrap = true, reverse = false) {
    const stride = cols + 1,
      base = this.p.length / 3;
    for (let j = 0; j <= rows; j++) {
      const start = base + j * stride;
      for (let i = 0; i <= cols; i++) {
        this.point(fn(i / cols, j / rows));
        if (i === cols || j === rows) continue;
        const a = start + i,
          b = a + 1,
          c = a + stride,
          d = c + 1;
        if (reverse) this.idx.push(a, c, b, b, c, d);
        else this.idx.push(a, b, c, b, d, c);
      }
      if (wrap) this.seams.push([start, start + cols]);
    }
  }
  oval([x, y, z], size, color, cols = 9, rows = 6, gain = 1) {
    this.grid(cols, rows, (u, v) => {
      const a = TAU * u,
        b = (v - 0.5) * (PI - 0.005),
        r = cos(b);
      return [
        x + size[0] * sin(a) * r,
        y + size[1] * sin(b),
        z + size[2] * cos(a) * r,
        color,
        gain,
        u,
        v,
      ];
    });
  }
  tube(path, r, color, n = path.length * 2, m = 5) {
    const arc = new T.CatmullRomCurve3(path.map(vec));
    const pts = arc.getSpacedPoints(n),
      frame = arc.computeFrenetFrames(n, false);
    this.grid(m, n, (u, v) => {
      const i = Math.round(v * n),
        a = u * TAU,
        d = typeof r === 'function' ? r(v) : r;
      const p = pts[i]
        .clone()
        .addScaledVector(frame.normals[i], d * cos(a))
        .addScaledVector(frame.binormals[i], d * sin(a));
      return [p.x, p.y, p.z, color, 1, u, v];
    });
  }
  ring([x, y, z], r, wire, vertical = false, color = brass, n = 12) {
    this.grid(
      5,
      n,
      (u, v) => {
        const d = r + cos(TAU * u) * wire,
          w = sin(TAU * u) * wire;
        const a = d * sin(TAU * v),
          b = d * cos(TAU * v);
        return vertical ? [x + a, y + b, z + w, color] : [x + w, y + a, z + b, color];
      },
      true,
      vertical,
    );
  }
  // Tapered tufts have two faces across the parting and one bend.
  lock(p, end, width, color, value, across = [1, 0, 0]) {
    this.grid(
      2,
      2,
      (u, t) => {
        const f = (u * 2 - 1) * width * (1 - 0.98 * t * t);
        const a = p.slice(0, 3).map((x, i) => x + (end[i] - x) * t + across[i] * f);
        a[2] += (u === 0.5 ? 0.32 : 0) * width * (1 - t) + width * t * (1 - t);
        a[0] += width * sin(32 * p[2]) * t * (1 - t) * 2.1;
        return [...a, color, value * (0.64 + 0.42 * t + 0.12 * sin(u * PI)), u, t];
      },
      false,
    );
  }
  make() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.tex, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const normal = g.attributes.normal,
      p = new T.Vector3(),
      q = p.clone();
    for (const [i, j] of this.seams) {
      p.fromBufferAttribute(normal, i).add(q.fromBufferAttribute(normal, j)).normalize();
      normal.setXYZ(i, p.x, p.y, p.z);
      normal.setXYZ(j, p.x, p.y, p.z);
    }
    for (let i = 0; i < normal.count; i++) {
      if (p.fromBufferAttribute(normal, i).lengthSq() < 0.5) normal.setXYZ(i, 0, 1, 0);
    }
    return g;
  }
}

// Muzzle and crown move together, while the lower neck remains anchored
// between the shoulders. Coordinates are metres with the animal facing +Z.
const gaits = [
  [0.182, 0.12, 0, 0.02],
  [-0.205, -0.147, -0.1, -0.06],
  [0.062, 0.23, 0.14, -0.095],
  [-0.097, -0.216, -0.08, 0.047],
];
function pose(gait) {
  const [front, back, turn, lift] = gaits[gait];
  function head(x, y, z) {
    const dz = z - 1.09;
    return [
      x * cos(turn) + dz * sin(turn),
      y + lift + (z - 1.43) * lift * 0.67,
      1.09 + dz * cos(turn) - x * sin(turn),
    ];
  }
  return { front, back, head };
}

function anatomy(fur, rng, { head, front }) {
  // Profile along the spine. A high power narrows each peak without adding
  // a separate seam at the shoulders or haunches.
  const spine = [
    [-0.948, 1.416, 0.009, 0.02, 0.019, 0],
    [-0.922, 1.425, 0.132, 0.169, 0.146, 0],
    [-0.84, 1.425, 0.223, 0.269, 0.263, 0.055],
    [-0.741, 1.417, 0.282, 0.299, 0.32, 0.163],
    [-0.626, 1.402, 0.317, 0.313, 0.376, 0.302],
    [-0.526, 1.389, 0.337, 0.326, 0.423, 0.422],
    [-0.43, 1.371, 0.362, 0.343, 0.478, 0.489],
    [-0.363, 1.36, 0.38, 0.359, 0.513, 0.462],
    [-0.236, 1.356, 0.407, 0.359, 0.531, 0.282],
    [-0.126, 1.353, 0.42, 0.36, 0.542, 0.143],
    [0.007, 1.354, 0.418, 0.355, 0.539, 0.089],
    [0.132, 1.359, 0.406, 0.349, 0.529, 0.186],
    [0.265, 1.363, 0.385, 0.346, 0.498, 0.39],
    [0.349, 1.37, 0.366, 0.343, 0.461, 0.495],
    [0.427, 1.37, 0.352, 0.334, 0.431, 0.5],
    [0.505, 1.36, 0.336, 0.332, 0.398, 0.43],
    [0.628, 1.346, 0.305, 0.317, 0.367, 0.249],
    [0.758, 1.335, 0.247, 0.281, 0.309, 0.086],
    [0.858, 1.322, 0.188, 0.228, 0.217, 0.012],
    [0.921, 1.316, 0.133, 0.161, 0.15, 0],
    [0.974, 1.313, 0.008, 0.009, 0.009, 0],
  ];
  function rib(u, v) {
    const [z, y, w, up, down, h] = sample(spine, v),
      a = u * TAU,
      c = cos(a),
      s = sin(a),
      peak = h * max(0, c) ** 4.4;
    const x = -w * s + peak * 0.057 * (z < 0 ? 1 : -1);
    const side = sin(z * 43 + 3 * c) * 0.006 * (1 - s * s * 0.24) + 0.004 * cos(z * 73 + 9 * s);
    return [
      x,
      y + c * (c > 0 ? up : down) + peak + side,
      z,
      0xca9259,
      (0.88 + 0.18 * c + 0.08 * sin(21 * s + 6 * z)) * (1 - 0.33 * peak),
      2.7 * (z + 1),
      4 * u,
    ];
  }
  fur.grid(30, 42, rib);
  const neck = [
    [0.574, 1.349, 0.214, 0.284, 0.0],
    [0.78, 1.316, 0.242, 0.256, -0.14],
    [0.963, 1.272, 0.222, 0.225, 0.012],
    [1.087, 1.294, 0.199, 0.231, 0.32],
    [1.209, 1.377, 0.183, 0.227, 0.81],
    [1.299, 1.519, 0.167, 0.204, 1.08],
    [1.359, 1.68, 0.166, 0.184, 1.19],
    [1.41, 1.818, 0.155, 0.171, 1.21],
    [1.442, 1.952, 0.141, 0.157, 1.32],
    [1.44, 2.033, 0.099, 0.105, 1.5],
    [1.442, 2.095, 0.012, 0.009, 1.55],
  ];
  function throat(u, v) {
    const [z, y, w, r, b] = sample(neck, v),
      a = u * TAU;
    const shag = (0.004 * sin(20 * a + 12 * v) + 0.004 * cos(39 * v + 3 * sin(a))) * sin(PI * v);
    const h = (r + shag) * cos(a);
    const p = [-(w + shag) * sin(a), y + h * cos(b), z - h * sin(b)];
    const moved = head(...p);
    const k = T.MathUtils.smoothstep(v, 0.205, 0.827);
    return [
      ...p.map((e, i) => e + (moved[i] - e) * k),
      0xd49c60,
      (0.87 + 0.13 * sin(a * 3 + 6 * v) + 0.093 * cos(a * 9 + 5 * v)) * (cos(a) < -0.72 ? 0.8 : 1),
      3 * u,
      2.8 * v,
    ];
  }
  fur.grid(21, 24, throat);
  // Uneven winter fringe along both humps, mane, throat and chest.
  for (let i = 0; i < 139; i++) {
    const p = rib((rng() - 0.5) * 0.099, (i % 2 === 0 ? 0.246 : 0.685) + rng() * 0.091);
    fur.lock(
      p,
      [p[0] + 0.062 * (rng() - 0.5), p[1] + rng() * 0.052, p[2] - 0.029 - 0.047 * rng()],
      0.006 + rng() * 0.011,
      mane,
      0.76 + rng() * 0.67,
    );
  }
  for (let i = 0; i < 285; i++) {
    const v = 0.089 + 0.699 * rng(),
      back = i % 3 === 0;
    const p = throat((back ? 0 : 0.5) + (rng() - 0.5) * (back ? 0.145 : 0.235), v);
    const length = 0.047 + 0.113 * rng();
    const dz = back ? -0.055 : 0.032;
    fur.lock(
      p,
      [p[0] + 0.054 * (rng() - 0.5), p[1] - length * (back ? 0.5 : 1), p[2] + dz + 0.037 * rng()],
      0.005 + 0.012 * rng(),
      back ? mane : v > 0.65 ? 0x8e5b35 : 0xc08a50,
      0.68 + 0.68 * rng(),
    );
  }
  for (let i = 0; i < 72; i++) {
    const p = rib(0.5 + (rng() - 0.5) * 0.143, 0.272 + rng() * 0.33);
    fur.lock(
      p,
      [p[0] + 0.049 * (rng() - 0.5), p[1] - 0.027 - 0.061 * rng(), p[2] - 0.04 * rng()],
      0.009,
      brown,
      0.61 + rng() * 0.3,
      [0, 0, 1],
    );
  }
  const tail = [
    [0, 1.549, -0.891],
    [0.03, 1.45, -0.966],
    [front * 0.31, 1.29, -1],
    [front * 0.52, 1.119, -1.029],
    [front * 0.61, 0.972, -1.072],
  ];
  fur.tube(tail, (t) => 0.049 - 0.03 * t, brown, 12, 8);
  for (let i = 0; i < 22; i++) {
    const p = [
      front * 0.57 + 0.044 * (rng() - 0.5),
      1.091 + 0.058 * rng(),
      -1.044 + 0.057 * (rng() - 0.5),
    ];
    fur.lock(
      p,
      [front * 0.95 + 0.094 * (rng() - 0.5), 0.707 + 0.183 * rng(), -1.178 + 0.103 * rng()],
      0.012 + 0.027 * rng(),
      dark,
      0.45 + rng(),
    );
  }
  fur.tube(
    [tail[3], tail[4], [front * 0.74, 0.87, -1.083], [front * 0.98, 0.717, -1.128]],
    (t) => 0.005 + 0.04 * sin(PI * t),
    dark,
    8,
    7,
  );
}

function legs(fur, detail, rng, { front, back }) {
  for (const s of sides)
    for (const fore of [true, false]) {
      const gait = s * (fore ? front : back);
      const foot = (fore ? 0.53 : -0.663) + gait;
      // Height, fore-aft station, lateral station, transverse and sagittal
      // half-widths. Fore carpus rolls forward, rear hock breaks backward.
      const profile = [
        [0.035, foot + 0.008, 0.19, 0.045, 0.052],
        [0.119, foot - 0.025, 0.191, 0.07, 0.079],
        [0.178, foot - 0.03, 0.187, 0.05, 0.051],
        ...(fore
          ? [
              [0.334, 0.535 + gait * 0.86, 0.179, 0.044, 0.046],
              [0.443, 0.559 + gait * 0.75, 0.176, 0.054, 0.058],
              [0.493, 0.57 + gait * 0.696, 0.175, 0.071, 0.076],
              [0.567, 0.57 + gait * 0.6, 0.17, 0.067, 0.074],
              [0.657, 0.547 + gait * 0.45, 0.168, 0.064, 0.076],
              [0.786, 0.514 + gait * 0.25, 0.172, 0.088, 0.102],
              [0.937, 0.485 + gait * 0.18, 0.179, 0.116, 0.141],
              [1.04, 0.473 + gait * 0.094, 0.171, 0.145, 0.166],
              [1.223, 0.552, 0.169, 0.175, 0.221],
              [1.425, 0.564, 0.154, 0.154, 0.198],
              [1.588, 0.569, 0.116, 0.056, 0.12],
            ]
          : [
              [0.309, -0.713 + gait * 0.873, 0.179, 0.044, 0.049],
              [0.46, -0.786 + gait * 0.696, 0.174, 0.053, 0.061],
              [0.545, -0.803 + gait * 0.616, 0.178, 0.065, 0.092],
              [0.632, -0.77 + gait * 0.52, 0.177, 0.072, 0.087],
              [0.763, -0.686 + gait * 0.427, 0.174, 0.108, 0.126],
              [0.874, -0.614 + gait * 0.337, 0.17, 0.131, 0.163],
              [1.006, -0.572 + gait * 0.24, 0.183, 0.145, 0.197],
              [1.125, -0.585 + gait * 0.11, 0.179, 0.152, 0.211],
              [1.276, -0.623, 0.161, 0.176, 0.235],
              [1.462, -0.658, 0.13, 0.152, 0.208],
              [1.621, -0.641, 0.104, 0.076, 0.104],
            ]),
      ];
      function limb(u, v) {
        const [y, z, x, w, h] = sample(profile, v),
          a = u * TAU;
        const knee = max(0, 1 - abs(y - 0.525) * 8.4) * max(0, cos(a) * (fore ? 1 : -1));
        return [
          s * x + sin(a) * w,
          y,
          z + cos(a) * h,
          y < 0.4 ? 0xb78453 : y < 1 ? 0x926039 : 0xc99059,
          (0.88 + 0.15 * cos(3 * a)) * (1 - 0.61 * knee),
          1.92 * u,
          2.24 * v,
        ];
      }
      fur.grid(13, 23, limb);
      for (let i = 0; i < 32; i++) {
        const p = limb((fore ? 0 : 0.5) + rng() * 0.36 - 0.18, 0.536 + rng() * 0.214);
        fur.lock(
          p,
          [
            p[0] + (rng() - 0.5) * 0.048,
            p[1] - 0.047 - rng() * 0.097,
            p[2] + (fore ? 0.025 : -0.032),
          ],
          0.01,
          0x9f6c3f,
          0.71 + rng() * 0.51,
        );
      }
      // Wide sole and two free toes with a small keratin nail at each tip.
      detail.oval([s * 0.19, 0.063, foot + 0.014], [0.094, 0.062, 0.123], 0x54341f, 10, 6);
      for (const toe of sides) {
        const x = s * 0.19 + toe * 0.046;
        detail.oval([x, 0.056, foot + 0.077], [0.05, 0.056, 0.098], 0x73462a, 8, 6);
        detail.oval([x + 0.003 * toe, 0.047, foot + 0.148], [0.034, 0.03, 0.035], 0x392519, 7, 4);
      }
    }
}

function face(fur, detail, metal, eyes, rng, { head }) {
  for (const b of [fur, detail, metal, eyes]) b.transform = head;
  // The long upper lip projects over the separate jaw and has a central cleft.
  const skull = [
    [1.266, 2.01, 0.024, 0.038, 0.08],
    [1.307, 2.032, 0.109, 0.088, 0.122],
    [1.396, 2.047, 0.151, 0.116, 0.167],
    [1.479, 2.05, 0.156, 0.109, 0.174],
    [1.541, 2.048, 0.143, 0.093, 0.163],
    [1.612, 2.033, 0.115, 0.074, 0.129],
    [1.685, 2.017, 0.098, 0.061, 0.101],
    [1.756, 2.012, 0.103, 0.058, 0.083],
    [1.809, 2.01, 0.113, 0.063, 0.079],
    [1.864, 2.003, 0.11, 0.052, 0.067],
    [1.91, 1.982, 0.059, 0.04, 0.029],
    [1.918, 1.978, 0.004, 0.005, 0.005],
  ];
  fur.grid(18, 20, (u, v) => {
    const [z, y, w, h, b] = sample(skull, v),
      a = u * TAU,
      c = cos(a);
    return [
      -w * sin(a),
      y + (c > 0 ? h : b) * c,
      z,
      v < 0.49 ? 0xc79662 : v < 0.678 ? 0xe8c599 : 0xa88769,
      0.92 + 0.16 * c,
      1.62 * u,
      1.34 * v,
    ];
  });
  const jaw = [
    [1.44, 1.956, 0.071, 0.054],
    [1.526, 1.943, 0.11, 0.065],
    [1.612, 1.915, 0.095, 0.054],
    [1.709, 1.903, 0.087, 0.045],
    [1.797, 1.9, 0.094, 0.034],
    [1.862, 1.904, 0.082, 0.032],
    [1.895, 1.91, 0.016, 0.01],
  ];
  fur.grid(12, 10, (u, v) => {
    const [z, y, w, h] = sample(jaw, v);
    return [-sin(u * TAU) * w, y + cos(u * TAU) * h, z, v < 0.55 ? 0xc0996b : 0x937157, 0.95, u, v];
  });
  for (const s of sides) {
    // Small, furry, rounded ears set behind the brow.
    const ear = [
      [1.412, 2.089, 0.107, 0.042, 0.037],
      [1.388, 2.14, 0.14, 0.048, 0.047],
      [1.377, 2.184, 0.164, 0.046, 0.048],
      [1.371, 2.222, 0.179, 0.034, 0.032],
      [1.37, 2.24, 0.181, 0.003, 0.004],
    ];
    fur.grid(9, 8, (u, v) => {
      const a = u * TAU,
        [z, y, x, rx, rz] = sample(ear, v);
      const inner = s * sin(a) > 0.36 && cos(a) > -0.31 && v > 0.22 && v < 0.87;
      return [
        x * s + rx * sin(a),
        y,
        z + rz * cos(a),
        inner ? dark : 0xd5a771,
        inner ? 0.64 : 1,
        u,
        v,
      ];
    });
    detail.oval([s * 0.136, 2.05, 1.538], [0.024, 0.045, 0.061], 0x825632, 12, 7);
    eyes.oval([s * 0.153, 2.048, 1.551], [0.016, 0.02, 0.033], 0x22160e, 10, 7);
    eyes.oval([s * 0.169, 2.057, 1.563], [0.003, 0.004, 0.004], 0xf8e7d1, 6, 4);
    detail.tube(
      [
        [s * 0.153, 2.048, 1.506],
        [s * 0.165, 2.07, 1.544],
        [s * 0.161, 2.067, 1.567],
        [s * 0.141, 2.043, 1.591],
      ],
      0.0065,
      0x311e16,
      7,
      5,
    );
    detail.tube(
      [
        [s * 0.151, 2.076, 1.484],
        [s * 0.151, 2.098, 1.53],
        [s * 0.133, 2.092, 1.559],
        [s * 0.12, 2.075, 1.59],
      ],
      (t) => 0.003 + 0.007 * sin(PI * t),
      ivory,
      7,
      5,
    );
    for (let i = 0; i < 8; i++) {
      const q = i / 7;
      detail.lock(
        [s * 0.161, 2.064 + 0.004 * sin(q * PI), 1.519 + 0.051 * q],
        [s * (0.172 + rng() * 0.008), 2.078 + 0.006 * sin(q * PI), 1.509 + 0.056 * q],
        0.0021,
        0x251911,
        1,
        [0, 0, 1],
      );
    }
    fur.oval([s * 0.043, 1.96, 1.869], [0.058, 0.041, 0.056], 0xa47a5b, 12, 7);
    detail.tube(
      [
        [s * 0.108, 2.015, 1.812],
        [s * 0.105, 2.024, 1.847],
        [s * 0.09, 2.018, 1.873],
        [s * 0.079, 1.991, 1.896],
      ],
      (t) => 0.004 + 0.009 * sin(PI * t),
      0x241710,
      6,
      6,
    );
    detail.tube(
      [
        [s * 0.109, 2.028, 1.808],
        [s * 0.098, 2.038, 1.85],
        [s * 0.079, 2.029, 1.88],
        [s * 0.068, 2.006, 1.903],
      ],
      (t) => 0.003 + 0.005 * sin(PI * t),
      0xb39070,
      6,
      5,
    );
    detail.tube(
      [
        [s * 0.094, 1.938, 1.682],
        [s * 0.099, 1.926, 1.781],
        [s * 0.084, 1.922, 1.855],
        [s * 0.031, 1.926, 1.895],
        [0, 1.927, 1.897],
      ],
      0.006,
      0x302119,
      7,
      5,
    );

    // Bridle in red rope, with a cheek ring and woven browband.
    const cheek = [s * 0.166, 1.963, 1.488];
    detail.tube(
      [
        [0, 2.123, 1.306],
        [s * 0.099, 2.111, 1.319],
        [s * 0.156, 2.081, 1.409],
        cheek,
        [s * 0.129, 1.961, 1.582],
        [s * 0.109, 1.977, 1.685],
        [s * 0.102, 1.993, 1.731],
      ],
      0.011,
      red,
      15,
      6,
    );
    detail.tube(
      [
        cheek,
        [s * 0.141, 1.907, 1.49],
        [s * 0.116, 1.856, 1.532],
        [s * 0.066, 1.845, 1.586],
        [0, 1.84, 1.596],
      ],
      0.009,
      leather,
      9,
    );
    metal.ring(cheek, 0.024, 0.005);
    metal.oval([s * 0.122, 1.969, 1.635], [0.009, 0.015, 0.015], brass, 7, 4);
    detail.tube(
      [
        [0, 2.076, 1.725],
        [s * 0.076, 2.057, 1.729],
        [s * 0.106, 2.01, 1.732],
        [s * 0.103, 1.947, 1.738],
        [s * 0.09, 1.889, 1.747],
        [s * 0.047, 1.865, 1.754],
        [0, 1.858, 1.755],
      ],
      0.01,
      red,
      13,
      6,
    );
  }
  metal.ring([0, 1.837, 1.754], 0.023, 0.004, true);
  for (let i = 0; i < 87; i++) {
    const a = rng() - 0.5;
    const p = [0.166 * a, 2.134 - 0.093 * a * a, 1.366 + 0.151 * rng()];
    fur.lock(
      p,
      [p[0] + 0.06 * (rng() - 0.5), p[1] + 0.033 + 0.032 * rng(), p[2] + 0.029 + 0.052 * rng()],
      0.005 + 0.008 * rng(),
      mane,
      0.74 + rng() * 0.66,
    );
  }
  for (const b of [fur, detail, metal, eyes]) b.transform = null;
}

const rearRing = (side) => [side * 0.414, 1.537, -0.509];

function saddle(blanket, detail, metal, animal) {
  const e = animal.front * 0.085;
  const dyed = animal.back > 0.18 ? 0xf59e83 : animal.front < -0.1 ? 0xfed2ac : 0xffffff;
  const drape = [
    [0.426, 1.12],
    [0.43, 1.23],
    [0.443, 1.385],
    [0.431, 1.487],
    [0.388, 1.59],
    [0.296, 1.692],
    [0.221, 1.779],
    [0.119, 1.842],
  ];
  const ties = [0x841519, 0xb42d10, 0xc95b15];
  for (const s of sides) {
    function cloth(u, v) {
      const [x, y] = sample(drape, v),
        edge = (u - 0.5) * 2,
        w = abs(edge);
      const f =
        0.009 * sin(49 * u + v * 2) + 0.007 * sin(27 * u - v * 3) + 0.008 * cos(10 * v + 7 * u);
      const z = edge * (0.436 + 0.061 * (1 - v)) + e * (1 - v);
      return [
        s * (x + 0.023 + f * 0.62 - 0.061 * w * w + 0.176 * w * w * v ** 3.6),
        y + 0.074 * w * w * (1 - v) ** 3 + 0.09 * w * w * v * v + 0.018 * sin(8 * u + 3 * v),
        z,
        dyed,
        0.966 + 5 * f - 0.15 * (1 - v),
        u,
        v,
      ];
    }
    // Padded blanket corners turn up slightly. Dark piping and a lighter
    // welt follow its actual edge rather than a projected rectangle.
    blanket.grid(20, 14, cloth, false, s > 0);
    const path = [];
    for (let i = 8; i >= 1; i--) path.push(cloth(0, i / 8).slice(0, 3));
    for (let i = 0; i <= 12; i++) path.push(cloth(i / 12, 0).slice(0, 3));
    for (let i = 1; i <= 8; i++) path.push(cloth(1, i / 8).slice(0, 3));
    detail.tube(path, 0.019, leather, 36, 6);
    detail.tube(
      path.map(([x, y, z]) => [x + s * 0.017, y, z]),
      0.0064,
      cord,
      32,
    );
    // The girth passes below the belly. Broad leather stirrup straps sit
    // proud of the side panels and taper to the iron at the foot.
    detail.tube(
      [
        [0, 0.796, 0.064],
        [s * 0.179, 0.849, 0.07],
        [s * 0.346, 1.044, 0.07],
        [s * 0.416, 1.18, 0.082],
      ],
      0.03,
      leather,
      8,
      7,
    );
    detail.tube(
      [
        [s * 0.095, 1.901, 0.115],
        [s * 0.303, 1.787, 0.105],
        [s * 0.434, 1.596, 0.034],
        [s * 0.498, 1.388, -0.018],
        [s * 0.463, 1.091, -0.063],
      ],
      0.026,
      leather,
      14,
      7,
    );
    detail.tube(
      [
        [s * 0.464, 1.547, 0.018],
        [s * 0.526, 1.416, -0.011],
        [s * 0.519, 1.282, -0.036],
        [s * 0.485, 1.095, -0.058],
      ],
      0.013,
      0x995727,
      9,
    );
    const x = s * 0.472;
    metal.ring([s * 0.536, 1.31, -0.021], 0.031, 0.006);
    metal.tube(
      [
        [x, 1.106, -0.062],
        [x, 1.05, -0.142],
        [x, 0.94, -0.149],
        [x, 0.921, -0.062],
        [x, 0.94, 0.025],
        [x, 1.05, 0.017],
        [x, 1.106, -0.062],
      ],
      0.013,
      0x705337,
      16,
      6,
    );
    detail.oval([x, 0.923, -0.062], [0.045, 0.017, 0.097], leather, 9, 4);
    const rear = rearRing(s);
    detail.tube(
      [
        [s * 0.293, 1.917, -0.43],
        [s * 0.318, 1.727, -0.481],
        rear,
        [s * 0.347, 1.484, -0.659],
        [s * 0.246, 1.428, -0.855],
        [s * 0.15, 1.391, -0.945],
        [0, 1.398, -0.968],
      ],
      0.018,
      leather,
      14,
    );
    metal.ring(rear, 0.03, 0.006);
    detail.tube(
      [
        [s * 0.327, 1.702, 0.447],
        [s * 0.4, 1.555, 0.494],
        [s * 0.363, 1.393, 0.61],
        [s * 0.291, 1.217, 0.767],
        [s * 0.208, 1.109, 0.837],
        [s * 0.116, 1.019, 0.849],
        [0, 1.014, 0.847],
      ],
      0.025,
      0x903125,
      15,
      6,
    );
    detail.tube(
      [
        [s * 0.264, 1.89, 0.417],
        [s * 0.256, 1.744, 0.546],
        [s * 0.292, 1.713, 0.754],
        [s * 0.28, 1.658, 0.916],
        [s * 0.266, 1.654, 1.084],
        animal.head(s * 0.221, 1.76, 1.31),
        animal.head(s * 0.166, 1.963, 1.488),
      ],
      0.009,
      cord,
      19,
    );
    const knot = [s * 0.426, 1.54, 0.488];
    // Rolled edge on top closes the gap between the pad and the seat.
    detail.grid(
      12,
      3,
      (u, v) => {
        const [x, y, z] = cloth(u, 1);
        return [
          x * (1 - 0.64 * v),
          y - 0.063 * v + 0.023 * sin(v * PI),
          z,
          0x792816,
          0.95 + 0.05 * cos(u * 15),
        ];
      },
      false,
      s > 0,
    );
    metal.oval([s * 0.277, 1.865, 0.438], [0.021, 0.021, 0.021], brass, 7, 5);
    metal.ring(knot, 0.034, 0.007);
    detail.tube([knot, [s * 0.435, 1.498, 0.496], [s * 0.444, 1.449, 0.503]], 0.013, red, 5);
    for (let i = 0; i < 11; i++) {
      const a = (i * TAU) / 11;
      detail.lock(
        [s * 0.444 + 0.012 * cos(a), 1.475, 0.504 + 0.012 * sin(a)],
        [s * 0.469 + 0.047 * cos(a), 1.267 + 0.019 * cos(3 * a), 0.513 + 0.051 * sin(a)],
        0.019,
        ties[i % 3],
        1,
        [sin(a), 0.01, -cos(a)],
      );
    }
    metal.oval([s * 0.444, 1.449, 0.503], [0.026, 0.027, 0.026], brass, 8, 5);
    // Lower tree rail, saddle horn supports and raised wooden handhold.
    detail.tube(
      [
        [s * 0.266, 1.861, -0.41],
        [s * 0.259, 1.801, -0.128],
        [s * 0.266, 1.814, 0.237],
        [s * 0.267, 1.871, 0.429],
      ],
      0.028,
      0x6d3319,
      10,
      7,
    );
    detail.tube(
      [
        [s * 0.178, 1.825, 0.096],
        [s * 0.193, 1.988, 0.148],
        [s * 0.15, 2.07, 0.159],
        [0, 2.083, 0.157],
      ],
      0.019,
      leather,
      9,
      7,
    );
    detail.tube(
      [
        [s * 0.191, 1.858, -0.186],
        [s * 0.168, 1.977, -0.214],
        [0, 2.003, -0.228],
      ],
      0.031,
      leather,
      7,
      6,
    );
  }
  detail.oval([0, 1.861, -0.016], [0.259, 0.074, 0.278], 0x592816, 15, 9);
  detail.oval([0, 1.9, -0.02], [0.239, 0.06, 0.253], 0x9b4624, 14, 8);
  detail.tube(
    [
      [-0.116, 2.079, 0.158],
      [0, 2.084, 0.157],
      [0.116, 2.079, 0.158],
    ],
    0.023,
    0xb17639,
    6,
    8,
  );
  metal.ring([0, 0.979, 0.846], 0.031, 0.006, true);
  metal.grid(12, 6, (u, v) => {
    const r = 0.053 - 0.018 * v - 0.018 * v ** 5;
    return [sin(TAU * u) * r, 0.875 + 0.092 * v, 0.846 + cos(TAU * u) * r, brass];
  });
  metal.oval([0, 0.875, 0.846], [0.015, 0.024, 0.015], 0x604325, 8, 4);
}

function camel(gait) {
  const animal = pose(gait),
    rng = randomStream(15483 + gait);
  const batches = Array.from({ length: 5 }, () => new Batch());
  const [fur, detail, metal, eyes, blanket] = batches;
  anatomy(fur, rng, animal);
  legs(fur, detail, rng, animal);
  face(fur, detail, metal, eyes, rng, animal);
  saddle(blanket, detail, metal, animal);
  return { geometry: batches.map((b) => b.make()), animal };
}

// The first camel may be at either end of a line in the terrain data.
function forward(a, b) {
  return (b.x - a.x) * sin(a.heading) + (b.z - a.z) * cos(a.heading);
}
function world(item, [x, y, z]) {
  const c = cos(item.heading),
    s = sin(item.heading),
    k = item.scale;
  return [item.x + k * (c * x + s * z), item.y + k * y, item.z + k * (c * z - s * x)];
}
function connect(b, ahead, behind, animal) {
  const nose = world(behind, animal.head(0, 1.82, 1.754));
  const dx = nose[0] - ahead.x,
    dz = nose[2] - ahead.z;
  const side = dx * cos(ahead.heading) - dz * sin(ahead.heading) > 0 ? 1 : -1;
  const start = world(ahead, rearRing(side));
  const guide = world(ahead, [0.343 * side, 1.43, -0.89]);
  const span = vec(guide).distanceTo(vec(nose));
  if (span < 0.02) return;
  const mid = nose.map((n, i) => (n + guide[i]) * 0.5);
  mid[1] -= min(0.39, 0.192 * span);
  b.tube([start, guide, mid, nose], 0.009, cord, 16, 5);
}

// All camels in a caravan share one of four sculpted gaits, including the
// tack and face. Reusing plain Mesh resources also preserves GLB mesh sharing.
export function caravans(scene, groups) {
  const root = new T.Group();
  root.name = '鸣沙山 · 双峰驼队';
  if (!groups.some((row) => row.length)) return root;
  const meshes = new Map(),
    line = new Batch();
  function material(name, options = {}) {
    return new T.MeshStandardMaterial({
      name,
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.92,
      ...options,
    });
  }
  const coats = finish(false),
    weave = finish(true);
  const colors = [0xfff2d8, 0xd9c3ae, 0x9a7559, 0xf9dbb4, 0xe5d7c5, 0xae9277];
  const fur = colors.map((color, i) => material('驼绒 ' + (i + 1), { color, map: coats }));
  const tack = [
    material('皮革与缰绳'),
    material('旧铜驼铃与鞍扣', { metalness: 0.54, roughness: 0.48 }),
    material('驼眼', { roughness: 0.23 }),
    material('提花鞍毯', { map: weave }),
  ];
  let n = 0;
  for (const group of groups) {
    const row = group.map((p) => ({ heading: 0, scale: 1, ...p }));
    if (row.length > 1 && forward(row[0], row[1]) > 0) row.reverse();
    for (let i = 0; i < row.length; i++) {
      const item = row[i],
        gait = (n + Math.floor(n / 4)) % 4;
      if (!meshes.has(gait)) meshes.set(gait, camel(gait));
      const { geometry, animal } = meshes.get(gait);
      const mats = [fur[(5 * n + Math.floor(n / 6)) % fur.length], ...tack];
      const body = new T.Group();
      body.name = '双峰驼 ' + (n + 1);
      body.position.set(item.x, item.y, item.z);
      body.rotation.y = item.heading;
      body.scale.setScalar(item.scale);
      geometry.forEach((g, j) => {
        const mesh = new T.Mesh(g, mats[j]);
        mesh.name = mats[j].name;
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.userData.landmark = true;
        body.add(mesh);
      });
      root.add(body);
      if (i > 0) connect(line, row[i - 1], item, animal);
      n++;
    }
  }
  if (line.idx.length) {
    const ropes = new T.Mesh(line.make(), tack[0]);
    ropes.name = '连驼牵绳';
    ropes.castShadow = ropes.receiveShadow = true;
    ropes.userData.landmark = true;
    root.add(ropes);
  }
  scene.add(root);
  return root;
}
