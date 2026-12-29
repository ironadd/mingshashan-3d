import { near } from './route.js';
import { sides } from './geometry.js';
export function approach(g, m, obstacles, rnd) {
  const earth = m.paving.map((a, i) => {
    const b = a.clone();
    b.name = '夯土 ' + i;
    b.color.setHex([0xc1905e, 0xbd8754, 0xd39a63, 0xd9a571][i]);
    return b;
  });
  const paint = m.timber.clone();
  paint.name = '石青';
  paint.color.setHex(0x466665);
  const wood = m.timber.clone();
  wood.name = '榆木';
  wood.color.setHex(0x754120);
  function title(name, x, h, z, a, w, d) {
    g.at(x, h, z, a, () => {
      g.box(m.frame, 0, 0, 0, w + 0.177, d + 0.118, 0.129);
      g.panel(m.lettering(name, 'plaque'), 0, 0, 0.072, w, d);
      for (const sign of sides) g.box(m.brass, 0, sign * d * 0.489, 0.078, w, 0.031, 0.022);
    });
  }
  function roof(w, d, H, rise, hip) {
    const surface = (u, v, s) => {
      const t = 2 * u - 1;
      return [
        (w - hip * (1 - v)) * t,
        H + rise * (1 - v) ** 1.57 + 0.089 * v + 0.49 * Math.pow(t, 6) * v * v,
        d * s * v,
      ];
    };
    const peak = w - hip;
    for (const s of sides) {
      const f = (u, v) => surface(u, v, s);
      g.sheet(m.tile, 36, 12, f, 8, 2);
      const n = Math.ceil(w / 0.119);
      for (let k = 0; k <= n; k++) {
        const r = Array.from({ length: 11 }, (_, i) => f(k / n, i / 10));
        g.tube(m.cap, r, 0.059, 6);
        g.oval(m.tile, ...r.at(-1), 0.089, 0.088, 0.064, 0, 8, 5);
      }
      g.tube(
        wood,
        Array.from({ length: 29 }, (_, i) => {
          const [x, y, z] = f(i / 28, 1);
          return [x, y - 0.085, z];
        }),
        0.118,
        7,
      );
      g.sheet(m.tile, 21, 13, (u, v) => [
        s * (peak + hip * v),
        H + rise * (1 - v) ** 1.57 + 0.089 * v + 0.49 * v * v * (2 * u - 1) ** 4,
        d * (2 * u - 1) * v,
      ]);
      for (let k = 0; k <= 29; k++) {
        const t = (k / 29) * 2 - 1;
        g.tube(
          k === 0 || k === 29 ? m.cap : m.tile,
          Array.from({ length: 11 }, (_, i) => {
            const v = i / 10;
            return [
              s * (peak + hip * v),
              H + rise * (1 - v) ** 1.57 + 0.089 * v + 0.49 * v * v * t ** 4,
              d * t * v,
            ];
          }),
          k === 0 || k === 29 ? 0.139 : 0.062,
          6,
        );
      }
      g.tube(
        m.cap,
        [
          [s * (peak - 0.8), H + rise + 0.11, 0],
          [s * (peak + 0.085), H + rise + 0.174, 0],
          [s * (peak + 0.28), H + rise + 0.589, 0],
          [s * (peak + 0.27), H + rise + 0.843, 0],
        ],
        [0.15, 0.173, 0.127, 0.054],
        8,
        3,
      );
    }
    g.box(m.cap, 0, H + rise + 0.083, 0, peak * 2, 0.29, 0.32);
    g.box(wood, 0, H - 0.188, 0, 2 * w - 1.54, 0.33, 2 * d - 1.62);
  }
  function ram(x, y, z, w, h, d) {
    g.box(earth[1], x, y + h * 0.5 - 1, z, w, h + 1.98, d);
    const n = Math.round(h / 0.44);
    for (let i = 0; i < n; i++) {
      const e = h / n;
      g.box(
        earth[Math.floor(rnd() * 4)],
        x,
        y + (i + 0.5) * e,
        z,
        w + 0.072 * rnd(),
        e - 0.019,
        d + 0.032 + rnd() * 0.074,
      );
    }
    g.box(earth[0], x, y + h - 0.01, z, w + 0.21, 0.22, d + 0.22);
  }
  function posts(x, h, z) {
    g.pillar(m.base, x, 0.25, z, 0.436, 0.374, 0.81);
    g.pillar(wood, x, h * 0.482, z, 0.267, 0.234, h - 0.37);
    g.pillar(m.brass, x, h - 0.745, z, 0.27, 0.272, 0.072);
    for (let k = 0; k < 4; k++) {
      g.box(
        k % 2 ? paint : wood,
        x,
        h - 0.724 + 0.135 * k,
        z,
        k % 2 ? 0.45 : 1.11 + 0.32 * k,
        0.129,
        k % 2 ? 1.37 + 0.219 * k : 0.49,
      );
    }
  }
  g.at(394, 37, -892, 0, () => {
    roof(16.52, 5.98, 6.34, 3.78, 4.38);
    for (const s of sides) {
      for (const X of [-12.69, -8.14, -4.116, 4.116, 8.14, 12.69]) posts(X, 6.14, 4.117 * s);
      g.box(paint, 0, 5.19, s * 4.11, 27.71, 0.935, 0.32);
      g.box(wood, 0, 4.614, s * 4.11, 27.83, 0.21, 0.46);
      for (let k = -36; k <= 36; k++)
        g.box(m.brass, k * 0.359, 5.165, 4.31 * s, 0.149, 0.149, 0.051, Math.PI * 0.25);
      title('鸣沙山月牙泉', 0, 5.271, 4.459 * s, s > 0 ? 0 : Math.PI, 6.17, 1.24);
      ram(s * 28.67, 0, 0, 31, 3.51, 1.88);
      for (let i = 0; i < 3; i++) {
        const a = s * (15 + i * 11.64);
        ram(a, 0, 0, 3.41, 4.3, 3.4);
        g.box(m.tile, a, 4.5, 0, 3.68, 0.25, 3.65);
      }
      for (const k of [6.23, 10.47]) {
        for (let i = -6; i < 7; i++)
          g.box(m.iron, s * k + i * 0.254, 1.13, -2.67, 0.098, 2.68, 0.124);
        for (const h of [0.35, 1.91]) g.box(m.iron, s * k, h, -2.67, 3.54, 0.128, 0.117);
      }
      for (const k of [3.92, 8.13, 12.69]) {
        g.pillar(m.iron, s * k, 5.272, -5, 0.021, 0.021, 1.638, 7);
        g.oval(m.lacquer, s * k, 4.1, -5, 0.364, 0.486, 0.364);
        for (const side of sides)
          g.pillar(m.brass, s * k, 4.1 + side * 0.464, -5, 0.155, 0.155, 0.064, 12);
        for (let u = 0; u < 12; u++) {
          const a = (u * Math.PI) / 6;
          g.tube(
            m.brass,
            Array.from({ length: 13 }, (_, i) => {
              const b = -1.249 + (i * 2.498) / 12;
              return [
                s * k + 0.365 * Math.cos(a) * Math.cos(b),
                4.1 + 0.486 * Math.sin(b),
                -5 + 0.365 * Math.sin(a) * Math.cos(b),
              ];
            }),
            0.007,
            4,
          );
        }
        g.pillar(m.lacquer, s * k, 3.47, -5, 0.053, 0.019, 0.318, 10);
      }
    }
  });
  obstacles.push([379, -897, 389, -887, 46.8], [399, -897, 409, -887, 46.8]);
  g.flush('鸣沙山月牙泉 · 中门');
  // A small fortified folk house. The door is set back behind an arch
  // of individual voussoirs. The sentry room rests on the solid lintel.
  g.at(463, 34, -713, -Math.PI / 2, () => {
    const sand = m.paving[2].clone();
    sand.name = '沙黄抹面';
    sand.color.setHex(0xf5c281);
    const pale = m.paving[0].clone();
    pale.name = '白石雕刻';
    pale.color.setHex(0xe8e0c3);
    const brick = m.paving[0].clone();
    brick.name = '灰青砖';
    brick.color.setHex(0x858784);
    function merlon(x, y, z, w) {
      g.box(sand, x, y + 0.381, z, w, 0.84, 0.62);
      g.box(earth[3], x, y + 0.828, z, w + 0.11, 0.11, 0.704);
    }
    function guard(side) {
      const s = side;
      g.at(s * 3.37, 0, 11.45, -s * 0.15, () => {
        for (const [y, w, h] of [
          [0.024, 1.44, 0.28],
          [0.197, 1.28, 0.1],
          [0.49, 1.19, 0.5],
          [0.78, 1.37, 0.146],
          [0.89, 1.43, 0.08],
        ])
          g.box(pale, 0, y, 0, w, h, w + 0.09);
        for (let k = -3; k <= 3; k++)
          g.box(brick, k * 0.147, 0.49, 0.647, 0.096, 0.096, 0.04, Math.PI / 4);
        const carve = (x, y, z, a, b, c, r = 0) => g.oval(pale, x, y, z, a, b, c, r, 12, 8);
        carve(0, 1.52, -0.07, 0.441, 0.697, 0.43);
        carve(0, 1.844, 0.074, 0.522, 0.403, 0.405);
        carve(0, 2.18, 0.173, 0.531, 0.472, 0.425);
        for (const j of sides) {
          carve(0.328 * j, 1.193, -0.242, 0.251, 0.334, 0.372);
          carve(0.312 * j, 1.369, 0.269, 0.167, 0.474, 0.19, j * 0.14);
          carve(j * 0.408, 2.497, 0.17, 0.168, 0.172, 0.117, -j * 0.384);
          const up = s === j;
          const y = up ? 1.34 : 1.03;
          if (up) carve(0.324 * j, 1.096, 0.447, 0.234, 0.212, 0.22);
          carve(j * 0.32, y, 0.429, 0.201, 0.131, 0.186);
          for (let i = -1; i <= 1; i++)
            carve(j * 0.32 + i * 0.108, y - 0.025, 0.559, 0.063, 0.097, 0.071);
          carve(0.213 * j, 2.29, 0.523, 0.179, 0.087, 0.068, j * 0.414);
          g.oval(m.base, j * 0.181, 2.2, 0.557, 0.078, 0.079, 0.054);
          carve(0.108 * j, 2.046, 0.546, 0.174, 0.108, 0.121);
        }
        for (let j = 0; j < 2; j++) {
          const n = 13 - j;
          for (let i = 0; i < n; i++) {
            const a = (i * 2 * Math.PI) / n + j * 0.19;
            carve(
              Math.cos(a) * (0.474 - j * 0.092),
              2.184 + Math.sin(a) * (0.445 - j * 0.082),
              0.121 - j * 0.176,
              0.119,
              0.113,
              0.126,
            );
          }
        }
        g.oval(m.base, 0, 2.13, 0.644, 0.108, 0.061, 0.074);
        g.oval(m.base, 0, 1.982, 0.551, 0.197, 0.054, 0.075);
        carve(0, 1.927, 0.487, 0.228, 0.082, 0.156);
        g.tube(
          pale,
          [
            [0, 1.08, -0.397],
            [s * 0.34, 1.16, -0.542],
            [s * 0.566, 1.463, -0.383],
            [s * 0.397, 1.57, -0.301],
          ],
          0.086,
          8,
          4,
        );
      });
    }
    for (const s of sides) {
      g.box(sand, s * 10.56, 2.138, 0, 11.72, 6.55, 18.64);
      g.box(earth[3], s * 10.56, 5.453, 0, 11.92, 0.211, 18.94);
      g.box(earth[2], s * 10.56, 5.183, 9.42, 11.89, 0.132, 0.285);
      g.box(brick, s * 10.56, 0.35, 9.331, 11.72, 0.91, 0.227);
      for (let k = 0; k < 7; k++) merlon(s * (5.32 + k * 1.744), 5.53, 9.064, 1.098);
      for (let k = 0; k < 10; k++) merlon(s * 15.971, 5.53, 7.54 - k * 1.822, 1.036);
      for (let k = 0; k < 4; k++) {
        const x = s * (6.22 + 2.708 * k);
        g.box(m.frame, x, 3.893, 9.34, 0.323, 0.841, 0.054);
        g.box(earth[3], x, 3.401, 9.375, 0.55, 0.153, 0.163);
        g.box(earth[3], x, 4.353, 9.375, 0.55, 0.13, 0.163);
      }
      g.box(sand, s * 3.356, 2.715, 5.24, 3.052, 7.98, 9.719);
      g.box(brick, s * 3.356, 0.372, 10.114, 3.044, 0.97, 0.122);
      g.box(earth[3], s * 3.987, 3.092, 10.13, 0.465, 6.45, 0.18);
      for (let i = 0; i < 7; i++) {
        g.box(i % 2 ? m.cap : brick, s * 2.033, 0.169 + i * 0.366, 10.103, 0.44, 0.353, 0.303);
      }
      guard(s);
    }
    g.box(sand, 0, 5.504, 5.24, 3.738, 2.39, 9.718);
    const r = 1.851,
      spring = 2.549;
    for (let k = 0; k < 47; k++) {
      const x = ((k - 23) * 2 * r) / 47;
      const edge = spring + Math.sqrt(r * r - x * x);
      g.box(sand, x, (edge + 4.464) * 0.5, 5.245, (2 * r) / 47 + 0.001, 4.464 - edge, 9.699);
      const rise = edge - 0.04;
      g.box(
        k % 3 === 0 ? wood : m.lacquer,
        x,
        rise * 0.5 - 0.033,
        9.26,
        (2 * r) / 47 - 0.002,
        rise + 0.209,
        0.233,
      );
    }
    g.box(m.frame, 0, 2.15, 9.09, 3.83, 4.441, 0.163);
    for (let k = 0; k < 23; k++) {
      const a = ((k + 0.5) * Math.PI) / 23;
      g.box(
        k === 11 ? pale : k % 2 ? brick : m.cap,
        2.021 * Math.cos(a),
        spring + 2.021 * Math.sin(a),
        10.112,
        k === 11 ? 0.586 : 0.467,
        0.289,
        0.317,
        a,
      );
    }
    for (const s of sides) {
      for (let k = 0; k < 4; k++) {
        g.box(m.frame, s * 0.92, 0.416 + 1.015 * k, 9.422, k === 3 ? 1.29 : 1.829, 0.117, 0.07);
        for (let i = 0; i < 4; i++)
          g.oval(m.brass, s * (0.29 + i * 0.39), 0.416 + 1.015 * k, 9.473, 0.038, 0.041, 0.037);
      }
      g.box(m.iron, s * 0.293, 1.781, 9.393, 0.301, 0.303, 0.065, Math.PI / 4);
      g.tube(
        m.brass,
        Array.from({ length: 17 }, (_, i) => [
          s * 0.293 + 0.117 * Math.cos((i * Math.PI) / 8),
          1.693 + 0.124 * Math.sin((i * Math.PI) / 8),
          9.465,
        ]),
        0.021,
        7,
      );
    }
    g.box(m.base, 0, 0.011, 9.768, 4.33, 0.214, 0.821);
    g.box(earth[3], 0, 6.531, 5.21, 10.283, 0.352, 10.44);
    g.box(m.tile, 0, 6.793, 5.21, 10.403, 0.211, 10.52);
    g.box(earth[2], 0, 6.197, 10.196, 10.023, 0.12, 0.22);
    title('敦煌民俗博物馆', 0, 5.419, 10.296, 0, 6.41, 1.06);
    g.box(m.frame, 0, 8.063, 6.38, 7.27, 2.473, 4.522);
    for (const s of sides) {
      for (const n of [0.42, 1.26, 2.1, 2.94]) {
        const x = n * s;
        g.box(m.glass, x, 8.072, 8.681, 0.764, 1.579, 0.083);
        for (let k = -1; k <= 1; k++) g.box(wood, x + k * 0.207, 8.072, 8.733, 0.032, 1.603, 0.046);
        for (let k = -3; k <= 3; k++) g.box(wood, x, 8.072 + 0.227 * k, 8.744, 0.783, 0.037, 0.046);
      }
      for (const n of [1.77, 3.57]) {
        g.pillar(m.lacquer, s * n, 8.023, 9.21, 0.151, 0.137, 2.497);
        g.pillar(m.base, s * n, 6.993, 9.21, 0.223, 0.214, 0.243);
        for (let i = 0; i < 3; i++)
          g.box(
            i === 1 ? paint : wood,
            s * n,
            9.012 + i * 0.127,
            9.21,
            0.42 + i * 0.37,
            0.135,
            i % 2 ? 1.17 : 0.383,
          );
      }
      g.oval(m.lacquer, 3.021 * s, 8.533, 9.547, 0.235, 0.329, 0.238);
      g.pillar(m.brass, s * 3.021, 8.554, 9.547, 0.06, 0.06, 0.99, 9);
    }
    g.box(paint, 0, 9.071, 9.162, 8.454, 0.386, 0.37);
    g.at(0, 0, 6.41, 0, () => roof(5.756, 4.189, 9.642, 2.269, 2.871));
    for (let k = 0; k < 5; k++) {
      g.box(
        m.paving[k % 4],
        0,
        -0.153 - 0.017 * k,
        10.342 + 0.39 * k,
        5.329 + 0.192 * k,
        0.403,
        0.383,
      );
    }
  });
  obstacles.push([447, -730, 480, -695, 46.8]);
  for (let k = -2; k < 9; k++) {
    g.box(m.paving[(k + 2) % 4], 437.99 + k * 1.111, 33.716, -713, 1.103, 0.46, 6.39);
  }
  for (const z of [-708.54, -717.46]) {
    g.box(earth[3], 450.61, 34.19, z, 4.5, 0.48, 0.73);
    for (let k = 0; k < 4; k++)
      g.oval(m.shrub, 449.3 + k * 0.96, 34.72, z, 0.585, 0.587, 0.445, 0, 9, 6);
  }
  g.flush('敦煌民俗博物馆');
  g.at(351, 27, -144, 0, () => {
    roof(6.302, 5.379, 4.24, 2.26, 4.14);
    for (const a of sides) for (const b of sides) posts(a * 4.34, 4.1, b * 3.41);
    for (const a of sides) g.box(wood, a * 4.276, 0.623, 0, 0.681, 0.283, 7.615);
    title('观景亭', 0, 3.31, 3.497, 0, 2.59, 0.64);
  });
  obstacles.push([345, -150, 357, -138, 34]);
  g.flush('绿洲观景亭');
  for (const [x, y, z, w, d] of [
    [551, 26, -201, 34, 1.79],
    [546, 26, -194, 2.01, 13],
    [565, 26, -192, 2.18, 17],
    [553, 26, -189, 9.61, 1.71],
  ]) {
    const count = Math.ceil(Math.max(w, d) / 0.469);
    for (let j = 0; j < count; j++) {
      const X = x + (w > d ? (j + 0.5) / count - 0.5 : 0) * w,
        Z = z + (d > w ? (j + 0.5) / count - 0.5 : 0) * d;
      ram(
        X,
        y,
        Z,
        w > d ? w / count : 1.52,
        1.86 + Math.sin(j * 0.148) * 0.575 + rnd() * 0.694,
        d > w ? d / count : 1.56,
      );
    }
    obstacles.push([x - w * 0.5, z - d * 0.5, x + w * 0.5, z + d * 0.5, 29.7]);
  }
  for (let k = 0; k < 188; k++) {
    const x = 539 + rnd() * 31,
      z = -211 + rnd() * 28;
    if (near(x, z)?.d < 3.31) continue;
    g.oval(
      earth[k % 4],
      x,
      25.65,
      z,
      0.43 * rnd() + 0.06,
      rnd() * 0.54 + 0.29,
      0.42 * rnd() + 0.09,
      rnd() * 1.62,
      7,
      5,
    );
  }
  g.flush('药王庙遗址');
  for (const [x, y, z, a, w] of [
    [475, 32, -543, -1.55, 8.04],
    [413, 27, 48, 0.45, 8.41],
    [383, 27, 72, 2.04, 5],
    [307, 26.56, 105, -1.61, 7.81],
  ]) {
    g.at(x, y, z, a, () => {
      for (const s of sides)
        for (let i = -2; i <= 2; i++)
          g.pillar(wood, (i * (w - 0.6)) / 2, 1.47, s * 2, 0.128, 0.115, 4.02);
      for (let i = -15; i <= 15; i++) g.box(wood, (i * w) / 15, 3.2, 0, 0.145, 0.14, 5.34);
      for (const s of sides) g.box(wood, 0, 3.16, s * 2, 2 * w, 0.21, 0.217);
      for (let j = 0; j < 43; j++)
        g.box(earth[j % 4], 0, 3.32, (j - 21) * 0.121, w * 2 + 0.19, 0.118, 0.108);
    });
  }
  for (const [x, z, a] of [
    [358, 32, 0.92],
    [357, 66, 0],
    [355, 23, 0.25],
    [379, 53, -0.86],
    [405, 52, 0],
    [390, 81, 0.38],
  ]) {
    g.at(x, 27, z, a, () => {
      for (const s of sides) g.box(m.base, s * 1.09, 0.115, 0, 0.38, 0.727, 0.812);
      for (let i = 0; i < 6; i++) g.box(wood, 0, 0.477, -0.31 + 0.124 * i, 3.225, 0.106, 0.112);
      for (const s of sides) g.box(wood, s * 1.244, 0.743, -0.324, 0.086, 0.83, 0.082);
      for (let i = 0; i < 3; i++) g.box(wood, 0, 0.791 + i * 0.145, -0.35, 3.225, 0.124, 0.061);
    });
  }
  g.flush('小泉湾 · 遮阳长廊');
  // Give both halves of the rest area a shared stone apron. Staggered
  // joints sit below the through-path so the kerbs stay visible from it.
  for (const [x, z, w, d] of [
    [360, 51, 27, 28],
    [414, 62, 25, 23],
    [388, 59, 1, 20],
  ]) {
    if (x === 388) g.box(earth[0], x, 26.36, z, 2.002, 1.05, 40);
    const rows = Math.round(d * 1.26),
      cols = Math.round(w * 0.74);
    const stripe = (2 * d) / rows,
      span = (2 * w) / cols;
    for (let j = 0; j < rows; j++) {
      const shift = (j % 2) * 0.5;
      for (let i = 0; i < cols + shift; i++) {
        const start = Math.max(i - shift, 0),
          end = Math.min(cols, i + 1 - shift);
        const dark = j === 1 || j === rows - 2;
        g.box(
          dark ? m.base : m.paving[(i * 13 + j * 5 + ((i * j) % 3)) % 4],
          x - w + (start + end) * 0.5 * span,
          26.87,
          z - d + (j + 0.5) * stripe,
          span * (end - start) - 0.026,
          0.135,
          stripe - 0.024,
        );
      }
    }
  }
  for (const [x, z, yaw] of [
    [358, 26.8, 0],
    [357, 70, 0],
    [382, 44, 1.57],
    [400, 78, 0],
    [431, 52, 1.57],
    [406, 56, 0],
    [373, 30, 0],
  ]) {
    g.at(x, 26.93, z, yaw, () => {
      g.box(m.base, 0, 0.145, 0, 6.3, 0.352, 1.63);
      g.box(earth[1], 0, 0.286, 0, 6.12, 0.219, 1.455);
      for (const s of sides) {
        for (let i = -3; i <= 3; i++)
          g.box(m.paving[(i + 4) % 4], 0.91 * i, 0.396, s * 0.737, 0.9, 0.196, 0.215);
        g.box(m.paving[2], s * 3.078, 0.397, 0, 0.207, 0.192, 1.23);
      }
      for (let k = -4; k <= 4; k++) {
        const X = 0.618 * k;
        const a = k * 1.29 + x;
        const H = 0.72 + 0.23 * Math.cos(a);
        for (let i = 0; i < 17; i++) {
          const b = 2.4 * i + a,
            r = 0.371 * Math.sqrt(i / 17);
          const t = H + 0.157 * Math.cos(i * 0.91) - 1.29 * r * r;
          g.tube(
            m.sap,
            [
              [X, 0.37, 0],
              [X + r * Math.cos(b), t, r * Math.sin(b)],
            ],
            [0.021, 0.008],
            4,
          );
          g.oval(
            i % 4 === 1 ? m.moss : m.shrub,
            X + r * Math.cos(b),
            t,
            r * Math.sin(b),
            0.176,
            0.201,
            0.169,
            b,
            7,
            4,
          );
        }
      }
    });
  }
  g.flush('小泉湾 · 拼石铺地与花池');
  for (const [x, y, z, a, label] of [
    [479, 32, -509, -1.05, '大漠乘驼处'],
    [479, 28, -282, -1.34, '夫妻柳'],
    [535, 26, -187, -0.65, '药王庙遗址'],
    [358, 27, -67, -1, '芦苇荡'],
    [366, 27, 55, -2, '小泉湾'],
    [82, 24, 119, -1.33, '月泉晓澈'],
    [232, 27, 195, 0.76, '鸣沙山'],
    [-20, 19.56, 34, 0.361, '左公柳'],
    [-116, 19.4, 26, 1.16, '月泉古柳'],
    [477, 131, 379, 1.46, '鸣沙山'],
  ]) {
    g.at(x, y, z, a, () => {
      for (const s of sides) g.box(wood, s * 1.02, 0.22, 0, 0.128, 2.91, 0.142);
      title(label, 0, 1.282, 0, 0, 2.56, 0.659);
      title(label, 0, 1.282, 0, Math.PI, 2.56, 0.659);
      g.box(wood, 0, 1.785, 0, 2.85, 0.129, 0.487);
    });
  }
  g.flush('沙山导览牌');
}
