import {
  CircleGeometry,
  DataTexture,
  SRGBColorSpace,
  RepeatWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
} from 'three';

// The crescent-spring compound. Coordinates in metres, +Z is the front of a bay.
// The outer corner of each roof is shared by two ruled surfaces. Their tile
// courses stop at the hip instead of converging at a single point.
export function pavilion(g, m, obstacles, random) {
  const { at, box, panel, pillar, sheet, turn, tube, oval, flush } = g;
  const pi = Math.PI,
    half = pi * 0.5,
    oct = pi / 4,
    bevel = Math.tan(pi / 8),
    signs = [-1, 1];
  const { cos, sin, abs, max, min, round } = Math;
  const finish = (base, name, color) => {
    const a = base.clone();
    a.name = name;
    a.color.setHex(color);
    return a;
  };
  const faded = finish(m.timber, '风化朱柱', 0x96513a),
    chestnut = finish(m.timber, '栗色板扇', 0x704334),
    ochre = finish(m.timber, '檐下贴金', 0xb79165),
    blue = finish(m.timber, '青绿枋心', 0x5a665d),
    umber = finish(m.frame, '檐口棕漆', 0x50352b),
    pine = finish(m.timber, '褪色栏杆', 0xa06e50),
    tiles = finish(m.tile, '青灰布瓦', 0x686165),
    cover = finish(m.cap, '筒瓦', 0x8e8785),
    ridge = finish(m.cap, '瓦脊灰塑', 0xa39684),
    glaze = finish(m.shade, '窗纸', 0xb39779),
    shade = finish(m.glass, '轩窗', 0x494342),
    wall = finish(m.weathered, '粉壁', 0xebe3cd),
    stone = finish(m.paving[0], '砂岩台明', 0xc7b499),
    mortar = finish(m.paving[3], '青砖缝', 0x8a7969),
    bronze = finish(m.brass, '宝顶', 0xcf9d5f),
    red = finish(m.lacquer, '灯笼', 0xbd4226);
  red.emissive.setHex(0xfa551a);
  red.emissiveIntensity = 0.31;
  glaze.emissive.setHex(0xdd7f34);
  glaze.emissiveIntensity = 0.11;
  const block = (x, z, w, d, h) => obstacles.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, h]);
  const along = (n, width, fn) => {
    for (let i = 0; i < n; i++) fn(((i - (n - 1) / 2) * width) / n, i, width / n);
  };
  const blend = (a, b, t) => a + (b - a) * t;
  const atEight = (fn) => {
    for (let i = 0; i < 8; i++) at(0, 0, 0, oct * i, () => fn(i));
  };
  const skins = new Map();
  // Shared solid caps avoid repeating the centre vertex for each wedge.
  const tileEnd = new CircleGeometry(1, 5, 0, pi);
  const eight = new CircleGeometry(1, 8, pi / 8),
    rosette = new CircleGeometry(1, 24);
  const topCap = eight.clone().rotateX(-half),
    underCap = eight.clone().rotateX(half);

  function plaque(text, x, y, z, w, h) {
    if (!skins.has(text)) skins.set(text, m.lettering(text, 'plaque'));
    box(umber, x, y, z, w + 0.2, h + 0.18, 0.15);
    box(bronze, x, y, z + 0.074, w + 0.072, h + 0.052, 0.028);
    panel(skins.get(text), x, y, z + 0.094, w, h);
    for (const sign of signs)
      for (const end of signs)
        box(
          pine,
          x + sign * (w * 0.5 + 0.047),
          y + end * (h * 0.5 + 0.035),
          z + 0.098,
          0.092,
          0.085,
          0.032,
          oct,
        );
  }
  function lantern(x, y, z, size = 1) {
    at(
      x,
      y,
      z,
      0,
      () => {
        pillar(m.iron, 0, -0.18, 0, 0.014, 0.014, 0.48, 5);
        turn(
          red,
          [
            [0.15, -1.01],
            [0.27, -0.94],
            [0.34, -0.82],
            [0.35, -0.6],
            [0.29, -0.44],
            [0.18, -0.37],
          ],
          12,
        );
        for (let k = 0; k < 8; k++)
          at(0, 0, 0, k * oct, () => {
            tube(
              ochre,
              [
                [0, -1.006, 0.16],
                [0, -0.93, 0.275],
                [0, -0.82, 0.341],
                [0, -0.6, 0.352],
                [0, -0.44, 0.293],
                [0, -0.366, 0.18],
              ],
              0.011,
              4,
            );
          });
        for (const h of [-1, -0.36]) pillar(bronze, 0, h, 0, 0.186, 0.186, 0.089, 12);
        pillar(bronze, 0, -1.093, 0, 0.064, 0.031, 0.115, 7);
        for (let k = 0; k < 9; k++) {
          const a = (k * 2 * pi) / 9;
          tube(
            k % 2 ? ochre : red,
            [
              [0, -1.135, 0],
              [0.076 * sin(a), -1.466 + 0.017 * sin(5 * a), 0.076 * cos(a)],
            ],
            [0.012, 0.022],
            5,
          );
        }
      },
      size,
    );
  }
  function bracket(x, y, z, s, full) {
    at(
      x,
      y,
      z,
      0,
      () => {
        box(umber, 0, 0.08, 0, 0.34, 0.16, 0.44);
        box(pine, 0, 0.215, 0.08, 0.83, 0.13, 0.24);
        box(faded, 0, 0.34, 0.28, 0.22, 0.16, 1.12);
        for (const side of signs) {
          box(chestnut, side * 0.365, 0.36, 0.05, 0.23, 0.14, 0.29);
          box(ochre, side * 0.48, 0.47, 0.06, 0.47, 0.132, 0.27, side * 0.26);
          box(blue, side * 0.51, 0.63, 0.02, 0.27, 0.2, 0.38);
        }
        box(faded, 0, 0.76, 0.04, 1.6, 0.2, 0.4);
        box(pine, 0, 0.52, 0.7, 0.32, 0.18, 0.33);
        box(blue, 0, 0.66, 0.7, 1, 0.18, 0.32);
        if (full) {
          box(ochre, 0, 0.775, 0.72, 1.16, 0.052, 0.29);
          for (const side of signs) box(faded, side * 0.45, 0.86, 0.69, 0.22, 0.15, 0.42);
          tube(
            umber,
            [
              [0, 0.49, 0],
              [0, 0.72, 0.54],
              [0, 0.95, 1.39],
            ],
            0.157,
            4,
          );
          box(pine, 0, 0.998, 1.24, 0.54, 0.15, 0.34);
        }
      },
      s,
    );
  }
  function post(x, y, z, h, r = 0.2) {
    pillar(m.base, x, y + 0.075, z, r * 1.63, r * 1.59, 0.15, 8);
    pillar(stone, x, y + 0.21, z, r * 1.57, r * 1.12, 0.145, 12);
    pillar(faded, x, y + 0.13 + h / 2, z, r, r * 0.92, h - 0.26, 12);
    for (const dy of [0.32, h - 0.11]) pillar(umber, x, y + dy, z, r * 1.047, r * 1.047, 0.116, 12);
    pillar(ochre, x, y + h - 0.22, z, r * 1.018, r * 1.018, 0.046, 12);
  }
  // Four-petal tracery is set over a second layer of pierced woodwork.
  function windowBay(width, h, n, door, ornate = false, quatrefoil = false) {
    box(chestnut, 0, h / 2, 0, width, h, 0.12);
    const high = h - 0.38,
      low = door ? 0.79 : 0.94,
      mid = (high + low) * 0.5;
    const d = high - low;
    along(n, width - 0.134, (x, i, w) => {
      box(door ? shade : glaze, x, mid, 0.064, w - 0.074, d, 0.028);
      box(pine, x - w * 0.5, h / 2, 0.117, 0.064, h, 0.086);
      box(umber, x, low * 0.5, 0.073, w - 0.112, low - 0.23, 0.043);
      box(faded, x, low * 0.5, 0.1, w - 0.168, low - 0.3, 0.035);
      const center = ornate ? min(w * 0.31, d * 0.225) : 0;
      for (const side of signs) {
        box(chestnut, x + side * w * 0.3, mid, 0.097, 0.032, d, 0.054);
        box(chestnut, x, mid + side * d * 0.36, 0.095, w - 0.068, 0.044, 0.054);
        box(chestnut, x, mid + side * d * 0.25, 0.095, w - 0.052, 0.032, 0.048);
      }
      if (quatrefoil) {
        const ring = (r, dy = 0) =>
          Array.from({ length: 17 }, (_, j) => {
            const a = oct * 0.5 * j,
              q = center * r * (1 + 0.23 * dy * cos(a * 4));
            return [x + q * cos(a), mid + q * sin(a), 0.152];
          });
        tube(chestnut, ring(1.016), 0.036, 5);
        tube(ochre, ring(0.809), 0.024, 4);
        tube(faded, ring(0.52, 1), 0.026, 4);
        box(pine, x, mid, 0.163, center * 0.431, center * 0.431, 0.044, oct);
        for (const s of signs)
          for (const a of signs)
            box(faded, x + s * w * 0.157, mid + a * d * 0.281, 0.139, 0.031, d * 0.156, 0.037);
      } else if (ornate) {
        for (const side of signs)
          for (const end of signs)
            box(
              pine,
              x + side * center * 0.48,
              mid + end * center * 0.48,
              0.112,
              center * 1.47,
              0.041,
              0.06,
              -side * end * oct,
            );
        box(ochre, x, mid, 0.122, center * 0.85, center * 0.85, 0.055, oct);
        box(faded, x, mid, 0.158, center * 0.57, center * 0.57, 0.02, oct);
        box(ochre, x, low * 0.5, 0.127, min(0.19, w * 0.25), min(0.19, w * 0.25), 0.03, oct);
      } else {
        box(chestnut, x, mid, 0.103, 0.032, d, 0.058);
        box(chestnut, x, mid, 0.104, w - 0.09, 0.031, 0.05);
      }
      if (door && (i === n / 2 || i === n / 2 - 1))
        oval(
          bronze,
          x + (i === n / 2 ? -1 : 1) * (w / 2 - 0.11),
          1.09,
          0.157,
          0.056,
          0.076,
          0.047,
          0,
          6,
          4,
        );
    });
    for (const dy of [0.11, low, high, h - 0.06]) box(pine, 0, dy, 0.116, width, 0.097, 0.087);
    box(umber, 0, h - 0.22, 0.104, width, 0.205, 0.075);
    along(n * 2, width - 0.11, (x) => box(ochre, x, h - 0.22, 0.15, 0.107, 0.107, 0.03, oct));
  }
  function balcony(y, r, rich) {
    const w = 2 * r * bevel;
    atEight(() => {
      const z = r - 0.13;
      box(faded, 0, y + 0.115, z, w, 0.146, 0.156);
      box(faded, 0, y + 0.766, z, w, 0.095, 0.108);
      box(pine, 0, y + 1.085, z, w, 0.106, 0.136);
      const spans = 4;
      along(spans, w, (x, i, step) => {
        const start = x - step / 2;
        box(chestnut, start, y + 0.637, z, 0.123, 1.29, 0.123);
        box(ochre, start, y + 1.28, z, 0.167, 0.076, 0.167);
        pillar(faded, start, y + 1.374, z, 0.093, 0.027, 0.115, 6);
        if (rich)
          for (const sign of signs)
            for (const end of signs)
              box(
                pine,
                x + 0.205 * sign,
                y + 0.442 + 0.129 * end,
                z,
                0.512,
                0.064,
                0.07,
                -sign * end * 0.577,
              );
        for (const side of signs) {
          box(ochre, x + step * 0.34 * side, y + 0.447, z, 0.05, 0.598, 0.055);
          box(pine, x + step * 0.23 * side, y + 0.918, z, 0.046, 0.3, 0.045);
        }
      });
    });
  }

  // w / wi are half widths at the eave / ridge. Horizontal coordinates
  // do not shrink with the roof. Short tile runs finish at the corner rib.
  function slope(w, wi, r, ri, rise, lift, detail = 1, pitch = 0.25) {
    const thick = detail > 0 ? 0.255 : 0.165,
      delta = w - wi,
      run = r - ri;
    const roofY = (s, t) => rise * (0.225 * t + 0.775 * t * t) + lift * s ** 4 * (1 - t) ** 2;
    const rail = (s, t, h = 0) => [s * (w - delta * t), roofY(s, t) + h, r - run * t];
    const point = (x, t, h = 0) => [x, roofY(x / max(0.001, w - delta * t), t) + h, r - run * t];
    const layers = detail > 0 ? 9 : 5,
      n = max(8, round((2 * w) / pitch)),
      N = detail > 0 ? 24 : 12;
    sheet(tiles, N, layers, (u, t) => rail(2 * u - 1, t), w * 1.3, run * 0.86);
    sheet(umber, N, 4, (u, t) => rail(1 - 2 * u, t, -thick), w, run);
    for (const [a, b, mat] of [
      [0, -0.094, cover],
      [-0.094, -thick + 0.032, chestnut],
      [-thick + 0.032, -thick - 0.012, ochre],
    ]) {
      sheet(mat, N, 1, (u, v) => rail(1 - 2 * u, 0, blend(a, b, v)), w, 0.18);
    }
    along(n, 2 * w, (x, i, step) => {
      const end = delta > 0.00001 ? min(0.998, (w - abs(x)) / delta) : 1;
      const split = max(1, round(end * (detail === 2 ? 7 : detail === 1 ? 4 : 3)));
      const radius = step * 0.276;
      // Only the exposed semicircular portion is meshed.
      sheet(
        cover,
        4,
        split,
        (u, v) => {
          const xyz = point(x, v * end);
          xyz[0] -= radius * cos(pi * u);
          xyz[1] += radius * sin(pi * u);
          xyz[2] += 0.044 * (1 - v);
          return xyz;
        },
        0.27,
        max(0.2, end * run),
      );
      if (detail > 0) {
        const y = roofY(x / w, 0);
        g.add(cover, tileEnd, x, y, r + 0.044, radius, radius);
        if (i % 2 === 1) {
          const t0 = min(end, 1.27 / run),
            z = point(x, 0, -thick - 0.074);
          tube(pine, [point(x, t0, -thick - 0.044), point(x, t0 * 0.5, -thick - 0.066), z], 0.068, 5);
        }
        if (detail === 2) box(tiles, x, y - 0.105, r + 0.057, step * 0.63, 0.105, 0.055);
      }
    });
    if (lift > 0) {
      const edge = Array.from({ length: 8 }, (_, i) => rail(1, i / 7, 0.105));
      const [x, y, z] = edge[0],
        tip = detail === 2 ? 0.34 : 0.225;
      const skew = delta / run;
      edge.unshift(
        [x + tip * skew, y + tip * 1.25, z + tip],
        [x + tip * 0.52 * skew, y + tip * 0.35, z + tip * 0.52],
      );
      oval(
        ridge,
        edge[0][0],
        edge[0][1] + 0.062,
        edge[0][2],
        tip * 0.458,
        tip * 0.694,
        tip * 0.458,
        0,
        8,
        5,
      );
      tube(ridge, edge, detail === 2 ? 0.169 : 0.119, 6);
      tube(
        cover,
        edge.map(([x, y, z]) => [x, y + 0.121, z]),
        detail === 2 ? 0.085 : 0.059,
        6,
      );
      if (detail === 2) {
        tube(
          umber,
          [rail(1, 1.19 / run, -0.364), rail(1, 0.58 / run, -0.355), rail(1, 0, -0.381)],
          0.154,
          5,
        );
        for (let i = 0; i < 3; i++) {
          const [a, b, c] = rail(1, 0.045 + i * 0.056, 0.29);
          pillar(ridge, a, b, c, 0.11, 0.084, 0.18, 6);
          oval(cover, a + 0.02, b + 0.112, c + 0.046, 0.095, 0.078, 0.124, 0, 6, 4);
        }
        at(x - 0.012, y - 0.624, z - 0.016, 0, () => {
          pillar(m.iron, 0, -0.12, 0, 0.016, 0.016, 0.346, 5);
          turn(
            bronze,
            [
              [0.126, -0.52],
              [0.084, -0.452],
              [0.068, -0.326],
              [0.012, -0.279],
            ],
            10,
          );
          pillar(ochre, 0, -0.613, 0, 0.023, 0.021, 0.245, 5);
          oval(bronze, 0, -0.816, 0, 0.044, 0.116, 0.044, 0, 6, 4);
        });
      }
    }
  }

  function roundRoof(y, r, inside, rise, lift) {
    at(0, y, 0, 0, () =>
      atEight(() => slope(r * bevel, inside * bevel, r, inside, rise, lift, 2, 0.229)),
    );
  }
  function hipRoof(y, w, d, rise, lift, detail = 1) {
    // The upper pair of slopes meets at the ridge. Four sets of overhangs
    // leave a hollow air space over the timber building.
    const peak = w - d;
    at(0, y, 0, 0, () => {
      for (let k = 0; k < 4; k++) {
        at(0, 0, 0, half * k, () => {
          if (k % 2) slope(d, 0, w, peak, rise, lift, detail, detail ? 0.254 : 0.294);
          else slope(w, peak, d, 0, rise, lift, detail, detail ? 0.254 : 0.294);
        });
      }
      box(cover, 0, rise + 0.071, 0, 2 * peak + 0.19, 0.229, 0.29);
      box(ridge, 0, rise + 0.239, 0, 2 * peak + 0.22, 0.11, 0.204);
      for (const a of signs) {
        const x = a * peak;
        tube(
          ridge,
          [
            [x - 1.07 * a, rise + 0.253, 0],
            [x - 0.36 * a, rise + 0.31, 0],
            [x, rise + 0.455, 0],
            [x + 0.193 * a, rise + 0.75, 0],
          ],
          [0.067, 0.083, 0.132, 0.076],
          6,
        );
        tube(
          cover,
          [
            [x - 0.65 * a, rise + 0.119, 0],
            [x, rise + 0.273, 0],
            [x + 0.182 * a, rise + 0.692, 0],
          ],
          [0.108, 0.201, 0.048],
          6,
        );
      }
    });
  }
  // A small gable rises through a second, lower hip roof.
  function gable(y, w, d, rise) {
    at(0, y, 0, 0, () => {
      for (const s of signs) {
        at(0, 0, 0, s === 1 ? 0 : pi, () => slope(w, w, d, 0, rise, 0, 1, 0.233));
        at(s * (w - 0.32), 0, 0, s * half, () => {
          const list = [];
          for (let t = 0; t <= 1; t += 0.125)
            list.push([d * (1 - t), rise * (0.225 * t + 0.775 * t * t) - 0.133, 0]);
          for (const end of signs) {
            const p = list.map(([x, v]) => [end * x, v, 0.273]);
            sheet(wall, 8, 1, (u, v, i) => [end * list[i][0], blend(-0.54, list[i][1], v), 0]);
            tube(chestnut, p, 0.153, 5);
            tube(
              ochre,
              p.map(([x, v, z]) => [x, v - 0.091, z + 0.126]),
              0.048,
              4,
            );
            tube(
              umber,
              [
                [end * d * 0.56, -0.35, 0.1],
                [0, rise - 0.34, 0.1],
              ],
              0.103,
              4,
            );
          }
          box(faded, 0, (rise - 0.54) / 2, 0.084, 0.171, rise + 0.16, 0.165);
          box(pine, 0, rise * 0.33, 0.122, d * 0.805, 0.141, 0.186);
          box(chestnut, 0, -0.14, 0.09, d * 2.02, 0.23, 0.177);
        });
      }
      box(cover, 0, rise + 0.091, 0, 2 * w, 0.271, 0.31);
      box(ridge, 0, rise + 0.282, 0, 2 * w + 0.056, 0.138, 0.21);
      for (const s of signs)
        tube(
          ridge,
          [
            [s * (w - 0.87), rise + 0.21, 0],
            [s * (w - 0.212), rise + 0.36, 0],
            [s * w, rise + 0.714, 0],
          ],
          [0.073, 0.158, 0.064],
          6,
        );
    });
  }

  function cornice(r, y, full) {
    atEight(() => {
      const width = r * bevel * 2;
      for (const [dy, h, mat, out] of [
        [-0.47, 0.189, chestnut, 0.02],
        [-0.303, 0.101, ochre, 0.043],
        [-0.09, 0.34, blue, 0.024],
        [0.085, 0.079, pine, 0.05],
      ]) {
        box(mat, 0, y + dy, r + out, width + 0.13, h, 0.224);
      }
      for (const sign of signs)
        box(ochre, sign * width * 0.24, y - 0.09, r + 0.161, 0.175, 0.175, 0.049, oct);
      box(faded, 0, y - 0.092, r + 0.151, width * 0.361, 0.207, 0.044);
      box(ochre, 0, y - 0.092, r + 0.182, width * 0.303, 0.106, 0.047);
      along(full ? 4 : 3, width, (x, i, step) => bracket(x - step / 2, y, r, 0.972, full));
      box(chestnut, 0, y + 0.872, r + 0.78, width + 0.693, 0.182, 0.211);
    });
  }
  function drum(mat, r, bottom, top) {
    const rad = r / cos(pi / 8);
    turn(
      mat,
      [
        [rad, bottom],
        [rad, top],
      ],
      8,
      pi / 8,
    );
    g.add(mat, topCap, 0, top, 0, rad, 1, rad);
    g.add(mat, underCap, 0, bottom, 0, rad, 1, rad);
  }
  function steps(width, r, n, h, depth) {
    for (let k = 0; k < n; k++) {
      const H = (h * (n - k)) / n,
        z = r + depth * (k + 0.5);
      box(stone, 0, H * 0.5, z, width, H, depth + 0.001);
      box(m.paving[k % 3], 0, H - 0.041, z + 0.036, width + 0.08, 0.082, depth + 0.018);
    }
    for (const s of signs) {
      const x = ((width + 0.242) * s) / 2;
      box(m.weathered, x, 0.288, r + n * depth - 0.16, 0.41, 0.576, 0.44);
      box(m.stoneRail, x, 0.574, r + n * depth - 0.16, 0.46, 0.115, 0.46);
      tube(
        stone,
        [
          [x, h + 0.096, r - 0.035],
          [x, 0.331, r + n * depth - 0.14],
        ],
        0.239,
        4,
      );
      sheet(stone, 1, 1, (u, v) => [
        x + s * 0.16,
        v * blend(h, 0.25, u),
        r + u * (n * depth - 0.074),
      ]);
    }
  }
  // Two exposed galleries and a short lantern storey beneath the crown.
  // The tower faces across the spring. Its second entrance is on the east.
  function tower() {
    block(-6, 75, 16.65, 16.65, 52.4);
    block(3.4, 75, 2.3, 5.1, 25.15);
    block(-6, 65.6, 5.1, 2.3, 25.15);
    at(-6, 24, 75, 0, () => {
      drum(m.base, 8.33, -0.05, 0.29);
      drum(stone, 8.027, 0.267, 0.91);
      drum(m.stoneRail, 8.219, 0.903, 1.092);
      drum(m.paving[2], 8.12, 1.08, 1.16);
      atEight((i) => {
        if (i === 2 || i === 4) steps(4.38, 8.14, 6, 1.16, 0.358);
        else {
          box(m.base, 0, 0.579, 8.036, 6.608, 0.466, 0.09);
          along(4, 6.596, (x) => box(stone, x, 0.585, 8.078, 1.618, 0.378, 0.12));
          for (const sign of signs) {
            box(m.edge, sign * 2.77, 1.469, 7.92, 0.391, 0.734, 0.392);
            box(m.stoneRail, sign * 2.77, 1.87, 7.92, 0.44, 0.103, 0.433);
          }
          box(stone, 0, 1.39, 7.92, 5.54, 0.32, 0.381);
          box(m.paving[2], 0, 1.59, 7.92, 5.605, 0.108, 0.446);
        }
      });
      const levels = [
        // floor, eave, outer apothem, column line, panel line, inside, rise, lift
        [1.16, 6.26, 9.68, 7.12, 5.38, 5.46, 1.77, 1.07],
        [8.69, 13.31, 8.82, 6.41, 4.86, 4.86, 1.72, 1.02],
        [15.73, 20.26, 8.08, 5.85, 4.75, 4.89, 1.71, 0.94],
      ];
      levels.forEach(([floor, eave, r, posts, core, inside, rise, lift], k) => {
        const upper = levels[k + 1]?.[0] ?? 22.86;
        const beam = eave - 1.13;
        drum(umber, core - 0.015, floor, upper - 0.105);
        drum(chestnut, inside + 0.03, eave + 0.46, upper + 0.15);
        if (k) {
          const outer = posts + 1.079;
          drum(umber, outer - 0.286, floor - 0.639, floor - 0.211);
          drum(pine, outer, floor - 0.233, floor - 0.13);
          drum(faded, outer - 0.023, floor - 0.13, floor);
          balcony(floor, outer, true);
          atEight(() => {
            const width = 2 * (outer - 0.286) * bevel;
            box(blue, 0, floor - 0.425, outer - 0.263, width, 0.327, 0.081);
            along(7, width, (x, i, step) => {
              box(pine, x, floor - 0.427, outer - 0.214, step * 0.666, 0.157, 0.053);
              box(faded, x, floor - 0.426, outer - 0.174, step * 0.442, 0.111, 0.041);
              box(ochre, x, floor - 0.427, outer - 0.136, 0.122, 0.128, 0.048, oct);
              box(chestnut, x - step / 2, floor - 0.424, outer - 0.244, 0.135, 0.409, 0.238);
            });
          });
        }
        atEight((i) => {
          const h = beam - floor + 0.083,
            w = core * bevel * 2;
          post(-posts * bevel, floor, posts, h, k === 0 ? 0.222 : 0.188);
          post(-core * bevel, floor, core, h, k === 0 ? 0.157 : 0.142);
          at(0, floor, core + 0.021, 0, () =>
            windowBay(w - 0.116, h - 0.298, k === 0 ? 6 : 4, i === 4 || i === 2, true, k > 0),
          );
          box(chestnut, 0, beam - 0.221, core, w, 0.495, 0.189);
          box(pine, 0, beam - 0.429, core + 0.136, w, 0.093, 0.133);
          box(umber, 0, beam + 0.061, core + 0.037, w, 0.174, 0.237);
          for (const s of signs) {
            const x = s * (posts * bevel - 0.53);
            box(faded, x, beam - 0.619, posts, 1.273, 0.116, 0.192, s * -0.57);
          }
          for (const s of signs) {
            // Thickened decorative knee braces at the outermost column.
            const dx = posts * bevel;
            tube(
              chestnut,
              [
                [s * (dx - 0.11), beam - 1.137, posts],
                [s * (dx - 0.387), beam - 0.968, posts],
                [s * (dx - 0.97), beam - 0.484, posts],
              ],
              0.081,
              5,
            );
            tube(
              ochre,
              [
                [s * (dx - 0.218), beam - 0.935, posts + 0.091],
                [s * (dx - 0.443), beam - 0.771, posts + 0.091],
                [s * (dx - 0.701), beam - 0.604, posts + 0.091],
              ],
              0.029,
              4,
            );
          }
          if (k === 0 && i === 2) plaque('阁月鸣', 0, beam - 0.373, posts + 0.303, 3.07, 0.97);
        });
        cornice(posts, beam, true);
        roundRoof(eave, r, inside, rise, lift);
      });
      drum(chestnut, 5.29, 21.78, 23.53);
      atEight(() => {
        const w = 2 * 5.32 * bevel;
        box(umber, 0, 22.29, 5.312, w, 0.89, 0.134);
        along(3, w - 0.25, (x, i, step) => {
          box(glaze, x, 22.29, 5.387, step - 0.128, 0.653, 0.058);
          box(ochre, x, 22.295, 5.435, step - 0.234, 0.533, 0.057);
          box(chestnut, x, 22.299, 5.469, step - 0.312, 0.431, 0.035);
        });
      });
      cornice(5.56, 22.09, false);
      roundRoof(23.235, 7.693, 0.275, 3.756, 0.878);
      turn(
        bronze,
        [
          [0.505, 26.77],
          [0.579, 26.91],
          [0.385, 27.01],
          [0.353, 27.23],
          [0.488, 27.31],
          [0.347, 27.423],
          [0.314, 27.597],
          [0.402, 27.785],
          [0.437, 27.97],
          [0.402, 28.137],
          [0.27, 28.317],
          [0.008, 28.513],
        ],
        24,
      );
      for (const y of [26.924, 27.29, 27.613]) pillar(ochre, 0, y, 0, 0.469, 0.44, 0.081, 20);
      pillar(m.iron, 0, 29.393, 0, 0.022, 0.01, 1.94, 7);
    });
    flush('鸣月阁 · 攒尖重檐与回廊');
  }

  // Carved and painted lotus bosses are built in the +Z plane, then
  // turned down under the entry ceilings. No projected art or photo maps.
  function roundel(x, y, z, r, petals = 8) {
    at(
      x,
      y,
      z,
      0,
      () => {
        const ring = (radius, h, n) =>
          Array.from({ length: n + 1 }, (_, i) => [
            radius * cos((2 * pi * i) / n),
            radius * sin((2 * pi * i) / n),
            h,
          ]);
        g.add(blue, rosette, 0, 0, 0.016);
        tube(ochre, ring(0.962, 0.041, 24), 0.039, 5);
        tube(chestnut, ring(0.859, 0.037, 24), 0.056, 4);
        for (let k = 0; k < petals; k++) {
          const a = (2 * pi * k) / petals;
          oval(pine, 0.526 * cos(a), 0.526 * sin(a), 0.057, 0.324, 0.15, 0.061, a, 8, 4);
          oval(
            k % 2 ? bronze : ochre,
            0.511 * cos(a),
            0.511 * sin(a),
            0.103,
            0.257,
            0.074,
            0.046,
            a,
            6,
            4,
          );
        }
        tube(pine, ring(0.292, 0.092, 16), 0.032, 4);
        oval(ochre, 0, 0, 0.097, 0.231, 0.231, 0.138, 0, 10, 4);
        oval(faded, 0, 0, 0.182, 0.132, 0.132, 0.084, 0, 8, 4);
      },
      r,
    );
  }
  function ceiling() {
    // This coffer is modelled horizontally. Raised fillets step down from
    // the painted ceiling towards the viewer, above the gate's clear span.
    box(blue, 0, 4.778, 0, 7.315, 0.172, 4.18);
    for (const sign of signs) {
      box(pine, 0, 4.572, sign * 1.801, 7.439, 0.227, 0.143);
      box(chestnut, sign * 1.893, 4.622, 0, 0.195, 0.247, 4.238);
      for (let j = -1; j <= 1; j++) box(pine, sign * 2.759, 4.593, j * 1.201, 1.631, 0.186, 0.104);
      for (let i = 0; i < 3; i++) {
        box(umber, sign * 2.762, 4.683, (i - 1) * 1.201, 1.478, 0.097, 1.014);
        box(faded, sign * 2.762, 4.631, (i - 1) * 1.201, 1.337, 0.066, 0.903);
      }
    }
    const ring = (r, h) =>
      Array.from({ length: 9 }, (_, i) => [r * sin((i + 0.5) * oct), h, r * cos((i + 0.5) * oct)]);
    tube(umber, ring(1.821, 4.559), 0.14, 5);
    tube(ochre, ring(1.723, 4.465), 0.05, 5);
    tube(faded, ring(1.526, 4.589), 0.113, 5);
    for (let i = 0; i < 8; i++)
      at(0, 0, 0, oct * i, () => {
        box(ochre, 0, 4.546, 1.401, 0.069, 0.113, 0.327);
        for (const s of signs) box(ochre, s * 0.416, 4.566, 1.388, 0.091, 0.131, 0.319);
      });
    at(0, 4.677, 0, 0, () => {
      // Map the rosette's +Z onto -Y using a second workshop frame.
      const floorFlower = (x, z, r, n) => {
        const ring = (r, h) =>
          Array.from({ length: 25 }, (_, i) => [r * cos((pi * i) / 12), h, r * sin((pi * i) / 12)]);
        at(
          x,
          0,
          z,
          0,
          () => {
            pillar(blue, 0, -0.077, 0, 1, 1, 0.139, 24);
            tube(ochre, ring(0.956, -0.149), 0.042, 5);
            tube(umber, ring(0.852, -0.136), 0.058, 5);
            for (let i = 0; i < n; i++)
              at(0, 0, 0, (2 * pi * i) / n, () => {
                oval(pine, 0, -0.179, 0.529, 0.13, 0.054, 0.334, 0, 8, 4);
                oval(i % 2 ? ochre : bronze, 0, -0.215, 0.519, 0.073, 0.042, 0.271, 0, 6, 4);
              });
            tube(faded, ring(0.296, -0.184), 0.051, 4);
            oval(ochre, 0, -0.178, 0, 0.244, 0.114, 0.244, 0, 10, 4);
            oval(chestnut, 0, -0.236, 0, 0.151, 0.096, 0.151, 0, 8, 4);
          },
          r,
        );
      };
      floorFlower(0, 0, 1.288, 12);
      for (const sign of signs)
        for (let i = -1; i <= 1; i++) floorFlower(sign * 2.759, i * 1.201, 0.397, 8);
    });
    for (const sign of signs) {
      box(chestnut, sign * 3.563, 4.453, 0, 0.361, 0.33, 4.295);
      box(ochre, sign * 3.538, 4.256, 0, 0.329, 0.076, 4.263);
    }
  }

  // Two full-height entrances. Stone cheeks, folded doors, lanterns and
  // brackets all stand outside the central six-metre passage.
  function gate(x, z, angle, name, north = false) {
    const w = north ? 7.78 : 8.48,
      d = north ? 3.57 : 3.96;
    for (const s of signs) {
      if (north) block(x + 4.72 * s, z, 3.02, 4.7, 31.3);
      else block(x, z + 4.72 * s, 4.7, 3.02, 31.3);
    }
    at(x, 24, z, angle, () => {
      const outside = w - 1.88;
      ceiling();
      for (const end of signs) {
        box(m.base, end * 5.12, 0.184, 0, 3.44, 0.362, 4.49);
        box(stone, end * 5.12, 0.421, 0, 3.55, 0.139, 4.62);
        box(umber, end * 5.112, 2.433, 0, 3.108, 4.06, 0.505);
        box(chestnut, end * 3.555, 2.24, -0.136, 0.164, 4.45, 3.87);
        for (let i = 0; i < 7; i++)
          box(faded, end * 3.453, 2.251, i * 0.521 - 1.713, 0.042, 4.28, 0.488);
        for (const h of [0.36, 1.716, 3.863]) {
          box(umber, end * 3.408, h, -0.115, 0.093, 0.16, 3.82);
          for (let j = -3; j <= 3; j++)
            oval(bronze, end * 3.351, h, j * 0.505 - 0.073, 0.04, 0.052, 0.052, 0, 6, 4);
        }
        for (const sign of signs) {
          post(end * 3.64, 0, 2.025 * sign, 4.96, 0.251);
          post(end * outside, 0, 2.025 * sign, 4.96, 0.217);
          box(umber, end * outside, 4.94, 0, 0.426, 0.312, 4.56);
          box(ochre, end * outside, 4.667, 0, 0.328, 0.154, 4.26);
        }
        at(0, 0, 0, end > 0 ? 0 : pi, () => {
          for (const sign of signs) {
            at(sign * 5.09, 0.489, 0.296, 0, () => windowBay(2.47, 3.69, 4, false, true));
            box(blue, sign * 5.089, 4.284, 0.34, 2.47, 0.319, 0.189);
            box(ochre, sign * 5.089, 4.519, 0.34, 2.49, 0.092, 0.21);
            lantern(sign * 4.579, 4.39, 2.37, 0.837);
            box(chestnut, sign * 3.072, 4.298, 2.025, 1.411, 0.201, 0.236, sign * -0.524);
          }
          for (const [y, h, mat] of [
            [4.512, 0.249, umber],
            [4.731, 0.181, blue],
            [4.895, 0.094, pine],
          ]) {
            box(mat, 0, y, 2.061, 2 * outside + 0.728, h, 0.425);
          }
          along(9, 2 * outside + 0.784, (t) => bracket(t, 4.912, 2.045, 0.873, true));
          box(umber, 0, 5.561, 2.587, 2 * w - 1.151, 0.163, 0.224);
          box(pine, 0, 5.684, 2.709, 2 * w - 1.115, 0.075, 0.136);
          if (end === 1) {
            const width = name.length === 3 ? 3.395 : 4.29;
            plaque(name, 0, 4.501, 2.476, width, 1.197);
            box(faded, 0, 4.106, 2.324, width + 0.047, 0.629, 0.234);
            box(pine, 0, 3.815, 2.318, width + 0.137, 0.07, 0.265);
            at(0, 4.11, 2.201, pi, () => {
              box(blue, 0, 0, 0, width - 0.11, 0.439, 0.043);
              along(5, width - 0.189, (x) => roundel(x, 0, 0.032, 0.191, 6));
            });
          } else {
            box(blue, 0, 4.482, 2.304, 6.307, 0.509, 0.074);
            along(7, 6.166, (u, i, step) => {
              box(ochre, u, 4.482, 2.363, step * 0.69, 0.218, 0.057);
              box(faded, u, 4.482, 2.408, step * 0.494, 0.143, 0.043);
            });
          }
        });
      }
      for (const s of signs)
        for (let k = -1; k <= 1; k++)
          at(s * outside, 4.933, k * 1.779, s * half, () => bracket(0, 0, 0, 0.864, true));
      hipRoof(6.015, w, d, 1.88, 0.849);
      gable(6.79, w - 2.38, d * 0.524, 1.847);
    });
  }

  // An octagonal framed light in each solid gable wall.
  function lattice(x, y, z, r) {
    at(
      x,
      y,
      z,
      0,
      () => {
        const poly = (radius, h) =>
          Array.from({ length: 9 }, (_, i) => [
            radius * sin((i + 0.5) * oct),
            radius * cos((i + 0.5) * oct),
            h,
          ]);
        tube(umber, poly(0.996, 0.035), 0.089, 6);
        tube(ochre, poly(0.941, 0.098), 0.041, 5);
        tube(faded, poly(0.82, 0.137), 0.064, 6);
        g.add(shade, eight, 0, 0, 0.065, 0.942, 0.942);
        for (let i = 0; i < 8; i++) {
          const a = (i + 0.5) * oct;
          const pt = (r, v, z) => [r * sin(a) + v * cos(a), r * cos(a) - v * sin(a), z];
          tube(pine, [pt(0.273, 0, 0.125), pt(0.819, 0, 0.125)], 0.031, 4);
          for (const q of signs)
            tube(
              faded,
              [pt(0.291, 0, 0.123), pt(0.508, q * 0.208, 0.123), pt(0.748, 0, 0.123)],
              0.026,
              4,
            );
        }
        tube(ochre, poly(0.284, 0.138), 0.031, 4);
        box(pine, 0, 0, 0.157, 0.247, 0.247, 0.049, oct);
        box(umber, 0, 0, 0.193, 0.145, 0.145, 0.041, oct);
      },
      r,
    );
  }
  function hall(x, z, angle, bays, width, depth, grand = false) {
    const w = width * 0.5,
      d = depth * 0.5;
    const porch = d - 1.82,
      face = porch - 1.616,
      end = w - 1.86;
    const h = grand ? 4.226 : 3.44,
      level = grand ? 0.762 : 0.571;
    const bay = (2 * end) / bays,
      middle = Math.floor(bays / 2);
    const y = level + h;
    const top = 24 + y + (grand ? 5.95 : 4.13);
    const facing = cos(angle);
    block(x, z, width - 2.38, depth - 2.38, top);
    block(x, z + facing * (d - 0.73), bay + 0.81, 1.42, 24 + level);
    at(x, 24, z, angle, () => {
      box(m.base, 0, level * 0.46, 0, width - 2.73, level * 0.96, depth - 2.73);
      box(stone, 0, level - 0.092, 0, width - 2.472, 0.185, depth - 2.472);
      steps(bay - 0.225, d - 1.32, grand ? 4 : 3, level, 0.339);
      box(umber, 0, level + h * 0.5, -0.778, 2 * end, h, face + porch);
      box(wall, 0, y + 0.222, -0.032, 2 * end, 0.947, 2 * porch - 0.167);
      along(bays, bay * bays, (tx, i) => {
        at(tx, level, face + 0.017, 0, () => {
          const door = i === middle;
          windowBay(bay - 0.117, h - 0.519, 4, door, door || grand);
          box(faded, -bay * 0.5, h * 0.5, 0, 0.204, h, 0.255);
          box(chestnut, 0, h - 0.29, 0.07, bay, 0.407, 0.172);
          box(ochre, 0, h - 0.082, 0.164, bay, 0.087, 0.048);
          if (!door) {
            box(stone, 0, 0.383, 0.135, bay - 0.118, 0.724, 0.175);
            box(m.base, 0, 0.802, 0.128, bay - 0.132, 0.132, 0.257);
          }
        });
        at(tx, level, -porch - 0.091, pi, () => {
          box(wall, 0, h * 0.5, 0.057, bay - 0.043, h, 0.121);
          box(umber, 0, h * 0.603, 0.158, bay * 0.641, h * 0.462, 0.147);
          box(shade, 0, h * 0.603, 0.245, bay * 0.564, h * 0.387, 0.078);
          along(8, bay * 0.586, (sx) => box(pine, sx, h * 0.603, 0.302, 0.049, h * 0.399, 0.037));
          for (const a of signs)
            box(umber, 0, h * 0.603 + h * 0.101 * a, 0.308, bay * 0.597, 0.064, 0.038);
          box(faded, -bay * 0.5, h * 0.5, 0.127, 0.175, h, 0.276);
        });
      });
      for (let k = 0; k <= bays; k++) {
        const px = -end + k * bay;
        post(px, level, porch, h, 0.199);
        box(umber, px, y - 0.127, (porch + face) * 0.5, 0.214, 0.317, 1.899);
        if (k === middle || k === middle + 1)
          lantern(px + (k === middle ? -0.519 : 0.519), y - 0.339, porch + 0.233, 0.801);
        if (k !== middle && k < bays) {
          box(faded, px + bay * 0.5, level + 0.328, porch, bay - 0.247, 0.172, 0.267);
          box(pine, px + bay * 0.5, level + 0.473, porch, bay - 0.198, 0.102, 0.362);
          for (const s of signs)
            box(
              chestnut,
              px + bay * 0.5 + s * bay * 0.304,
              level + 0.166,
              porch,
              0.145,
              0.332,
              0.205,
            );
        }
      }
      for (const s of signs) {
        at(0, 0, 0, s > 0 ? 0 : pi, () => {
          box(chestnut, 0, y - 0.141, porch, 2 * end + 0.63, 0.451, 0.355);
          box(ochre, 0, y - 0.335, porch + 0.18, 2 * end + 0.583, 0.087, 0.117);
          box(blue, 0, y - 0.107, porch + 0.207, 2 * end + 0.604, 0.203, 0.085);
          along(bays, bays * bay, (tx) => {
            box(pine, tx, y - 0.116, porch + 0.259, bay * 0.713, 0.103, 0.045);
            box(faded, tx, y - 0.116, porch + 0.291, bay * 0.461, 0.076, 0.043);
          });
          for (let k = 0; k <= 2 * bays; k++)
            bracket(-end + (k * bay) / 2, y + 0.039, porch, 0.844, grand);
          box(umber, 0, y + 0.669, porch + 0.593, 2 * end + 1.486, 0.164, 0.212);
        });
        at(s * end, level, -0.778, s * half, () => {
          const span = face + porch;
          box(wall, 0, h * 0.5, 0.044, span, h, 0.156);
          box(m.base, 0, 0.309, 0.092, span, 0.619, 0.243);
          for (let k = -1; k <= 1; k++)
            box(chestnut, k * span * 0.48, h * 0.5, 0.092, 0.207, h, 0.257);
          for (const v of signs) {
            box(umber, v * span * 0.233, h * 0.86, 0.166, span * 0.508, 0.16, 0.224, -v * 0.351);
            lattice(v * span * 0.238, h * 0.487, 0.175, grand ? 0.847 : 0.674);
            box(stone, v * span * 0.242, 0.718, 0.191, span * 0.431, 0.123, 0.141);
          }
          box(umber, 0, h + 0.014, 0.105, span + 0.131, 0.221, 0.198);
          box(ochre, 0, h + 0.136, 0.125, span + 0.136, 0.065, 0.206);
        });
        at(s * end, y + 0.046, 0, s * half, () =>
          along(4, 2 * porch, (q) => bracket(q, 0, 0, 0.815, false)),
        );
      }
      hipRoof(y + 0.994, w, d, grand ? 3.403 : 2.646, grand ? 0.861 : 0.694);
      if (grand) gable(y + 2.191, w - 2.907, d * 0.467, 2.637);
    });
  }

  // A repeating texture is used for the fine grey brickwork. Its six running
  // bonds repeat at 3.00 m. Larger split-face sandstone courses are modelled.
  function brickwork() {
    const a = finish(m.base, '砌灰砖', 0xd0c5b7);
    const w = 384,
      h = 384,
      data = new Uint8Array(w * h * 4);
    let i = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const row = Math.floor(y / 24),
          s = (x + 32 * (row % 2)) % w,
          col = Math.floor(s / 64);
        const code = sin(71.3 * col + 26.17 * row);
        const gap = min(s % 64, 64 - (s % 64), y % 24, 24 - (y % 24));
        const wear = 9 * sin(x * 0.37 + y * 0.22) + 5 * sin(y * 0.47);
        const ink = gap <= 1 ? 111 + wear : gap <= 2 ? 201 + wear : 169 + code * 16 + wear * 0.47;
        const grey = ink + random() * 26 - 13;
        data[i++] = grey + code * 6;
        data[i++] = grey - 3;
        data[i++] = grey - 6;
        data[i++] = 255;
      }
    const map = new DataTexture(data, w, h);
    map.colorSpace = SRGBColorSpace;
    map.wrapS = map.wrapT = RepeatWrapping;
    map.minFilter = LinearMipmapLinearFilter;
    map.magFilter = LinearFilter;
    map.anisotropy = 4;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    a.map = a.bumpMap = map;
    a.bumpScale = 0.029;
    return a;
  }
  const brick = brickwork();

  function terrace() {
    // Continuous backing is 8 mm below the tread surface. The broad centre
    // walk turns at (10,83), staying flush through both gates.
    box(mortar, -1, 22.134, 79, 107.73, 3.677, 49.73);
    sheet(mortar, 54, 25, (u, v) => [-55 + 108 * u, 23.992, 104 - 50 * v], 88, 41);
    const slab = (mat, x, z, w, d, y = 24) => {
      const r = x + w,
        b = z + d;
      g.quad(mat, [x, y, b], [r, y, b], [r, y, z], [x, y, z], w / 1.2, d / 1.2);
    };
    for (let j = 0; j < 80; j++)
      for (let i = 0; i < 108; i++) {
        const x = i - 55,
          z = 54 + j * 0.625;
        const lane = (x >= 7 && x < 13 && z < 85.875) || (x >= 7 && z >= 80.25 && z < 85.875);
        const trim =
          ((i === 62 || i === 67) && z < 80.25) ||
          (j === 50 && i >= 62) ||
          (j === 41 && i >= 68) ||
          (i === 62 && z >= 80.25 && z < 85.875);
        slab(
          trim ? stone : lane ? m.paving[2] : m.paving[Math.floor(random() * 4)],
          x + 0.008,
          z + 0.008,
          0.984,
          0.609,
        );
      }
    for (let i = 0; i < 4; i++) {
      const width = i % 2 ? 49.32 : 107.96,
        z = i % 2 ? 53.55 : 24.55;
      at(-1, 24, 79, i * half, () => {
        const n = round(width / 1.76);
        for (let j = 0; j < 5; j++) {
          const w = width / n;
          for (let k = 0; k <= (j % 2 ? n : n - 1); k++) {
            const x1 = max(-width / 2, -width / 2 + w * (k - 0.5 * (j % 2)));
            const x2 = min(width / 2, -width / 2 + w * (k + 1 - 0.5 * (j % 2)));
            const mat = random() > 0.42 ? stone : m.paving[1];
            box(
              mat,
              (x1 + x2) / 2,
              -0.516 - j * 0.544,
              z + 0.118 + random() * 0.048,
              x2 - x1 - 0.021,
              0.529,
              0.402,
            );
          }
        }
        along(n, width, (x, k, w) => box(stone, x, -0.133, z + 0.106, w - 0.011, 0.233, 0.667));
      });
    }
    flush('月泉台地 · 青石铺墁');
  }

  function wallRun(x, z, angle, width, h, windows = 0) {
    block(
      x,
      z,
      abs(cos(angle)) * width + abs(sin(angle)) * 0.76,
      abs(sin(angle)) * width + abs(cos(angle)) * 0.76,
      24 + h + 0.51,
    );
    at(x, 24, z, angle, () => {
      box(mortar, 0, h * 0.5 - 0.036, 0, width, h - 0.006, 0.567);
      box(m.base, 0, 0.221, 0, width, 0.438, 0.771);
      box(stone, 0, 0.532, 0, width, 0.185, 0.656);
      box(cover, 0, h - 0.067, 0, width, 0.187, 0.735);
      const count = Math.ceil(width / 5.71);
      for (let k = 0; k <= count; k++) {
        const q = width * (k / count - 0.5);
        box(mortar, q, h * 0.5, 0, 0.493, h, 0.728);
        box(m.base, q, 0.374, 0, 0.663, 0.747, 0.816);
        box(stone, q, h - 0.133, 0, 0.621, 0.222, 0.854);
      }
      for (const dir of signs)
        at(0, 0, 0, dir === 1 ? 0 : pi, () => {
          sheet(
            brick,
            count,
            2,
            (u, v) => [(u - 0.5) * width, 0.558 + (h - 0.646) * v, 0.289],
            width / 3,
            (h - 0.646) / 3,
          );
          if (windows)
            along(count, width, (u, i) => {
              if (i % windows !== 0) return;
              const cy = 0.538 + (h - 0.586) * 0.524;
              at(u, cy, 0.308, oct, () => {
                box(stone, 0, 0, 0, 0.907, 0.907, 0.134);
                box(umber, 0, 0, 0.068, 0.75, 0.75, 0.046);
                for (const s of signs) {
                  box(cover, 0, s * 0.132, 0.114, 0.766, 0.059, 0.076);
                  box(cover, s * 0.132, 0, 0.118, 0.058, 0.756, 0.072);
                }
                box(ochre, 0, 0, 0.16, 0.141, 0.141, 0.055, oct);
              });
            });
          at(0, h, 0, 0, () => slope(width / 2, width / 2, 0.646, 0, 0.345, 0, 0, 0.307));
        });
      box(cover, 0, h + 0.359, 0, width + 0.08, 0.15, 0.21);
    });
  }

  function corridor(x, z, angle, count, len) {
    block(
      x,
      z,
      abs(sin(angle)) * 3.9 + abs(cos(angle)) * len,
      abs(cos(angle)) * 3.9 + abs(sin(angle)) * len,
      29.31,
    );
    at(x, 24, z, angle, () => {
      box(m.base, 0, 0.11, 0, len + 0.49, 0.213, 3.882);
      box(m.paving[1], 0, 0.259, 0, len + 0.593, 0.109, 3.973);
      const bay = len / count;
      for (const s of signs) {
        for (let i = 0; i <= count; i++) {
          const x = i * bay - len / 2;
          post(x, 0.302, 1.612 * s, 2.885, 0.144);
          at(x, 3.11, s * 1.602, s > 0 ? 0 : pi, () => bracket(0, 0, 0, 0.578, false));
          if (i < count && (s === -1 || i % 2 === 0)) {
            box(pine, x + bay * 0.5, 0.792, 1.591 * s, bay, 0.105, 0.38);
            box(chestnut, x + bay * 0.5, 0.692, 1.591 * s, bay, 0.142, 0.225);
            for (const q of signs)
              box(faded, x + bay * (0.5 + 0.31 * q), 0.492, s * 1.61, 0.156, 0.326, 0.189);
          }
        }
        box(chestnut, 0, 2.945, s * 1.61, len + 0.39, 0.348, 0.24);
        box(ochre, 0, 2.997, s * 1.736, len + 0.39, 0.081, 0.063);
        box(blue, 0, 3.133, s * 1.61, len + 0.38, 0.126, 0.26);
        box(umber, 0, 3.524, s * 1.908, len + 0.543, 0.138, 0.161);
      }
      hipRoof(3.835, len * 0.5 + 1.068, 2.69, 1.405, 0.468, 0);
    });
  }

  // Desert gardens. Swept trunks split into individual drooping sprays.
  // All foliage, including the folded leaves, survives a static glTF export.
  const leaves = [
    finish(m.shrub, '绿荫', 0x405238),
    finish(m.shrub, '叶丛', 0x66713d),
    finish(m.moss, '叶尖', 0x8f924d),
    finish(m.moss, '新梢', 0xaaa95e),
  ];
  const flower = finish(m.plaster, '金盏花', 0xe9a240);
  const clay = finish(m.paving[3], '陶缸', 0x7b5444);
  const soil = finish(m.weathered, '覆土', 0x78644b);
  function tuft(x, y, z, r, dense = true) {
    const c = random() < 0.54 ? 0 : 1;
    // The central crown is recessed beneath the outer sprays of leaves.
    sheet(leaves[c], 7, 4, (u, v) => {
      const a = u * 2 * pi,
        b = pi * (v - 0.5),
        k = r * (0.48 + 0.16 * sin(3 * a - b) * sin(5 * a + 4 * b));
      return [x + k * sin(a) * cos(b), y + 0.79 * k * sin(b), z + k * cos(a) * cos(b)];
    });
    const n = dense ? 24 : 14;
    for (let j = 0; j < n; j++) {
      const angle = j * 2.4 + random() * 0.33;
      const ca = cos(angle),
        sa = sin(angle),
        a = ((j + random()) / n) * 2 - 1;
      const R = r * Math.sqrt(1 - a * a) * (0.83 + random() * 0.35);
      const px = x + ca * R,
        pz = z + sa * R,
        py = y + a * r * 0.82;
      const drop = r * (0.2 + random() * 0.399),
        length = r * (0.82 + random() * 0.3);
      sheet(leaves[a < -0.5 ? 0 : random() > 0.75 ? 2 : c], 1, 2, (u, v) => {
        const v2 = v * v;
        const side = (u - 0.5) * (0.022 + 0.167 * (1 - abs(0.5 - v) * 2)) * r;
        return [
          blend(x, px, v) + side * sa,
          blend(y, py + drop * 0.55, v) - drop * 0.55 * v2,
          blend(z, pz, v) - side * ca,
        ];
      });
      for (const s of signs) {
        const dx = -sa * s * length * 0.23 + ca * r * 0.125,
          dz = ca * s * length * 0.23 + sa * r * 0.125;
        const col = leaves[min(3, c + (a > -0.25 ? 1 : 0) + (random() > 0.79 ? 1 : 0))];
        sheet(col, 1, 2, (u, v) => {
          const t = abs(v - 0.5) * 2,
            k = (u - 0.5) * (0.176 - 0.163 * t) * r;
          return [
            px + dx * v + k * ca,
            py + v * (a * 0.165 * r - drop) - (0.12 * t + 0.108 * u) * r + 0.182 * r,
            pz + dz * v + k * sa,
          ];
        });
      }
    }
  }
  function gardenTree(x, z, scale) {
    block(x, z, 2.85 * scale, 2.85 * scale, 24 + 6.15 * scale);
    at(
      x,
      24,
      z,
      random() * pi,
      () => {
        const drumR = 1.297;
        drum(mortar, drumR, -0.05, 0.407);
        drum(m.paving[1], drumR + 0.034, 0.373, 0.496);
        drum(soil, drumR - 0.183, 0.494, 0.508);
        atEight(() => {
          box(stone, 0, 0.515, drumR - 0.035, 1.083, 0.118, 0.179);
          box(brick, 0, 0.223, drumR, 1.046, 0.218, 0.048);
          box(pine, 0, 0.214, drumR + 0.035, 0.156, 0.156, 0.041, oct);
        });
        const h = 6.34;
        const stem = (t) => [0.24 * sin(t * 7.93), t * h, 0.28 * sin(t * 8.41 + 1.4)];
        tube(
          m.pine,
          Array.from({ length: 10 }, (_, i) => stem(i * 0.106)),
          [0.286, 0.221, 0.184, 0.154, 0.127, 0.116, 0.089, 0.061, 0.038, 0.019],
          8,
        );
        for (let i = 0; i < 6; i++) {
          const a = (2 * pi * i) / 6;
          tube(
            m.pine,
            [stem(0.242), stem(0.133), [0.817 * cos(a), 0.472, 0.841 * sin(a)]],
            [0.081, 0.137, 0.022],
            5,
          );
        }
        for (let j = 0; j < 14; j++) {
          const t = 0.31 + j * 0.041,
            a = 2.4 * j + random() * 0.452;
          const [sx, sy, sz] = stem(t),
            reach = (1.72 - 0.86 * t) * (0.87 + random() * 0.376);
          const cx = sx + 0.48 * cos(a) * reach,
            cy = sy + 1.041,
            cz = sz + 0.47 * sin(a) * reach;
          const dx = sx + cos(a) * reach,
            dy = sy + 1.566 + random() * 0.539,
            dz = sz + sin(a) * reach;
          tube(
            m.pineLight,
            [
              [sx, sy, sz],
              [cx, cy, cz],
              [dx, dy, dz],
            ],
            [0.091, 0.057, 0.018],
            6,
          );
          for (let k = 0; k < 3; k++) {
            const angle = a + (k - 1) * 0.764;
            const ax = dx + 0.475 * cos(angle),
              az = dz + 0.475 * sin(angle),
              ay = dy + 0.356 * (random() - 0.4) - 0.42 * abs(k - 1);
            tube(
              m.pineLight,
              [
                [cx, cy, cz],
                [(dx + ax) * 0.5, dy - 0.295, (dz + az) * 0.5],
                [ax, ay, az],
              ],
              [0.026, 0.017, 0.008],
              4,
            );
            tuft(ax, ay, az, 0.594 + random() * 0.234);
          }
          if (j < 9) tuft(cx, cy + 0.229, cz, 0.604 + random() * 0.184);
        }
        for (let i = 0; i < 9; i++) {
          const a = (i * 2 * pi) / 9;
          tuft(0.851 * cos(a), 0.671, 0.851 * sin(a), 0.258 + random() * 0.133, false);
        }
      },
      scale,
    );
  }
  function flowerUrn(x, z, s = 1) {
    block(x, z, s * 0.99, s * 0.99, 24 + 1.317 * s);
    at(
      x,
      24,
      z,
      0,
      () => {
        turn(
          clay,
          [
            [0.24, 0],
            [0.264, 0.069],
            [0.273, 0.142],
            [0.413, 0.322],
            [0.468, 0.572],
            [0.452, 0.697],
            [0.421, 0.716],
            [0.449, 0.749],
            [0.433, 0.781],
            [0.37, 0.781],
            [0.37, 0.677],
          ],
          16,
        );
        for (const h of [0.294, 0.629, 0.687])
          pillar(ochre, 0, h, 0, h > 0.4 ? 0.465 : 0.422, h > 0.4 ? 0.464 : 0.423, 0.031, 16);
        pillar(soil, 0, 0.733, 0, 0.391, 0.394, 0.07, 16);
        for (let i = 0; i < 5; i++) {
          const a = i * 2.4;
          tuft(0.258 * sin(a), 0.881, 0.252 * cos(a), 0.321, false);
        }
        for (let i = 0; i < 16; i++) {
          const a = i * 2.4,
            r = random() * 0.426;
          const u = r * cos(a),
            v = r * sin(a),
            y = 1.321 + random() * 0.315 - r * 0.58;
          tube(
            leaves[0],
            [
              [u * 0.61, 0.772, v * 0.62],
              [u, y, v],
            ],
            0.012,
            4,
          );
          oval(flower, u, y, v, 0.071, 0.078, 0.061, a, 6, 4);
        }
      },
      s,
    );
  }
  function garden() {
    for (const [x, z, s] of [
      [-13.39, 60.16, 1.173],
      [-4.6, 59.846, 0.943],
      [-32.92, 79.365, 1.076],
      [-42.094, 84.029, 0.843],
      [39.074, 76.405, 0.811],
      [16.318, 71.761, 0.891],
      [21.048, 88.316, 0.681],
      [8.812, 94.128, 1.183],
    ])
      gardenTree(x, z, s);
    for (const [x, z, sep] of [
      [31.23, 73.666, 3.211],
      [30.77, 88.876, 3.254],
      [-10.863, 87.443, 3.673],
      [-33.91, 74.539, 3.159],
    ]) {
      for (const s of signs) flowerUrn(x + sep * s, z, 0.896);
    }
    for (const s of signs) {
      flowerUrn(4.551, 75 + 3.621 * s, 0.998);
      flowerUrn(10 + 4.213 * s, 62.381, 0.946);
    }
    flush('月泉小院 · 乔木与陶缸');
  }

  terrace();
  tower();
  gate(48.43, 83, half, '泉牙月');
  gate(10, 58.42, pi, '澈晓泉月', true);
  flush('东山门与临泉门楼');
  hall(31.23, 66.64, 0, 5, 24.43, 13.31, true);
  hall(30.77, 95.31, pi, 5, 26.16, 11.891);
  hall(-33.91, 66.76, 0, 5, 24.998, 14.725, true);
  hall(-10.863, 94.278, pi, 5, 29.478, 13.251);
  hall(-37.664, 95.22, pi, 3, 18.948, 11.839);
  flush('前院与后院 · 歇山厅堂');
  corridor(-50.134, 78.23, half, 8, 31.605);
  corridor(47.568, 65.813, -half, 4, 13.754);
  corridor(-19.909, 81.756, half, 3, 10.284);
  wallRun(-25.189, 55.612, pi, 57.49, 1.804);
  wallRun(33.602, 55.612, pi, 36.122, 2.059);
  wallRun(-1.068, 103.268, 0, 105.56, 2.353, 2);
  wallRun(51.557, 66.417, half, 21.972, 2.378, 1);
  wallRun(51.557, 95.923, half, 14.607, 2.378, 1);
  wallRun(-54.045, 79.398, -half, 47.743, 2.221, 2);
  flush('两庑 · 游廊与院墙');
  garden();
}
