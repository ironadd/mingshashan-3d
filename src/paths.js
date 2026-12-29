import { parts, near, flats, ride } from './route.js';
import { sides } from './geometry.js';
export function paths(g, m, random) {
  const plank = [0x865f3e, 0x966d48, 0x9e7959, 0xa17a50].map((c, i) => {
    const v = m.timber.clone();
    v.name = '踏板 ' + i;
    v.color.setHex(c);
    return v;
  });
  const adobe = m.paving[2].clone();
  adobe.color.setHex(0xc6a17b);
  adobe.name = '浅砂石';
  const joining = parts.flatMap((p) => [p.walk[0], p.walk.at(-1)]);
  const gravel = m.paving[0].clone();
  gravel.color.setHex(0xc1915d);
  gravel.name = '驼道';
  const shadow = m.base.clone();
  shadow.color.setHex(0x8b623f);
  shadow.name = '蹄印';
  const lane = ride.sections;
  for (const path of parts) {
    if (path.style === 'court') continue;
    const climb = path.style === 'climb',
      stone = path.style === 'pave';
    const pieces = path.sections,
      w = path.width;
    let prevLevel = pieces[0].y,
      prev = [null, null],
      since = 4;
    function joint(a, b) {
      const m = 1 + (a.dx * b.dx + a.dz * b.dz) / (a.run * b.run);
      return [-(a.dz / a.run + b.dz / b.run) / m, (a.dx / a.run + b.dx / b.run) / m];
    }
    for (let k = 0; k < pieces.length; k++) {
      const s = pieces[k],
        a = joint(pieces[k - 1] ?? s, s),
        b = joint(s, pieces[k + 1] ?? s);
      const n = Math.max(s.n, Math.ceil(s.run / (stone ? 1.185 : climb ? 0.452 : 0.34)));
      const run = s.run / n;
      const pt = (i, u, dy) => {
        const t = i / n;
        return [
          s.x + s.dx * t + u * (a[0] * (1 - t) + b[0] * t),
          dy,
          s.z + s.dz * t + u * (a[1] * (1 - t) + b[1] * t),
        ];
      };
      for (let j = 0; j < n; j++) {
        const y0 = s.y + (s.dy * j) / n,
          y1 = s.y + (s.dy * (j + 1)) / n,
          y = 0.5 * (y0 + y1),
          h0 = stone ? y0 : y,
          h1 = stone ? y1 : y;
        const p = pt(j, -w, h0),
          q = pt(j, w, h0),
          r = pt(j + 1, w, h1),
          v = pt(j + 1, -w, h1);
        const low = ([x, h, z], d = stone ? 0.814 : 0.273) => [x, h - d, z];
        const mat = stone ? adobe : plank[Math.floor(random() * plank.length)];
        g.quad(mat, p, q, r, v, stone ? 3 : 1, 1);
        for (const [f, t] of [
          [p, v],
          [r, q],
        ])
          g.quad(stone ? m.base : m.frame, f, t, low(t), low(f));
        if (!stone) {
          g.quad(m.frame, low(p), low(v), low(r), low(q));
          if (k === 0 && j === 0) g.quad(mat, p, low(p), low(q), q);
          if (Math.abs(prevLevel - y) > 0.001)
            g.quad(mat, p, low(p, y - prevLevel), low(q, y - prevLevel), q);
          if (k === pieces.length - 1 && j === n - 1) g.quad(mat, v, r, low(r), low(v));
        }
        const end = Math.min(0.091, 0.013 / run);
        g.quad(
          stone ? gravel : m.frame,
          pt(j, -w, h0 + 0.003),
          pt(j, w, h0 + 0.003),
          pt(j + end, w, h0 + 0.003),
          pt(j + end, -w, h0 + 0.003),
        );
        if (stone) {
          for (const side of sides)
            g.quad(
              m.paving[1],
              pt(j, side * w - 0.134, h0 + 0.015),
              pt(j, side * w + 0.134, h0 + 0.015),
              pt(j + 1, side * w + 0.134, h1 + 0.015),
              pt(j + 1, side * w - 0.134, h1 + 0.015),
            );
        }
        if (since > (climb ? 2.51 : stone ? 8.23 : 2.91)) {
          for (let i = 0; i < 2; i++) {
            const t = pt(j, sides[i] * (w - (stone ? 0.014 : 0.079)), h0);
            const [X, H, Z] = t;
            if (
              joining.some(([x, , z]) => Math.hypot(x - X, z - Z) < 5.7) ||
              flats.some(
                ([x, , z, dx, dz]) => Math.abs(x - X) < dx + 1.1 && Math.abs(z - Z) < dz + 1.1,
              )
            ) {
              prev[i] = null;
              continue;
            }
            g.pillar(
              stone ? m.base : m.timber,
              X,
              H - 0.147,
              Z,
              stone ? 0.162 : 0.079,
              stone ? 0.153 : 0.078,
              stone ? 1.57 : 2.43,
              8,
            );
            if (stone) {
              g.pillar(m.stoneRail, X, H + 0.66, Z, 0.172, 0.16, 0.124, 8);
            } else {
              g.pillar(m.frame, X, H + 1.049, Z, 0.088, 0.081, 0.07, 8);
              const u = prev[i];
              if (u && Math.hypot(X - u[0], Z - u[2]) < 4.75) {
                for (const y of climb ? [0.94, 0.52] : [0.927, 0.471, -0.263]) {
                  const mid = [
                    (X + u[0]) * 0.5,
                    (H + u[1]) * 0.5 + y - (y > 0 ? 0.089 : 0),
                    (Z + u[2]) * 0.5,
                  ];
                  g.tube(
                    y > 0 ? m.cord : m.frame,
                    [[u[0], u[1] + y, u[2]], mid, [X, H + y, Z]],
                    y > 0 ? 0.035 : 0.076,
                    6,
                    y > 0 ? 2 : 1,
                  );
                }
              }
            }
            prev[i] = t;
          }
          since = 0;
        }
        since += run;
        prevLevel = h1;
      }
    }
    g.flush(stone ? '绿洲石道' : climb ? '登沙木梯' : '泉畔栈道');
  }
  for (const [x, y, z, w, d] of flats) {
    if (x === -1 || x === 490 || x === 482 || x === 550) continue;
    g.box(adobe, x, y - 1.12, z, w * 2, 2.021, d * 2);
    for (const side of sides)
      for (const sign of sides)
        g.box(
          m.paving[1],
          x + side * (w - 0.176),
          y - 0.11,
          z + sign * (d * 0.74),
          0.32,
          0.138,
          d * 0.52,
        );
  }
  g.flush('石坪');
  // Broad, wind-softened tracks and paired hoof prints. The same centre
  // line is sampled for the first-person ride and nearby sand grading.
  for (let k = 0; k < lane.length; k++) {
    const s = lane[k],
      n = s.run / Math.ceil(s.run / 0.79);
    for (let j = 0.5; j < s.run; j += n) {
      const f = j / s.run;
      for (const side of sides) {
        const u = side * (0.274 + random() * 0.24),
          t = f + (side * 0.043) / s.run;
        const X = s.x + t * s.dx + (u * s.dz) / s.run,
          Z = s.z + t * s.dz - (u * s.dx) / s.run,
          H = s.y + t * s.dy - 0.043;
        g.oval(random() < 0.37 ? shadow : gravel, X, H, Z, 0.084, 0.012, 0.121, 0.006, 6, 3);
      }
    }
  }
  g.flush('驼道足迹');
}
