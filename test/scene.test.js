import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { createHeight, seedRandom } from '../src/height.js';
import { buildLandmarks } from '../src/landmarks.js';
import { buildTerrain } from '../src/terrain.js';
import { navigation } from '../src/navigation.js';
import { parts } from '../src/route.js';
import { waypoints } from '../src/itinerary.js';
const data = readFileSync(new URL('../public/terrain.bin', import.meta.url));
const { height, raw } = createHeight(
  data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
);
const scene = new T.Scene(),
  season = { value: 0 };
const site = buildLandmarks({ scene, random: seedRandom(100), height, season });

test('Elevation grid, route endpoints, links and view clearance', () => {
  assert.equal(data.length, 1537 ** 2 * 2);
  assert.throws(() => createHeight(new ArrayBuffer(16)));
  assert.ok(site.views.length >= 15 && site.trails.length >= 3);
  assert.equal(new Set(site.views.map((v) => v.id)).size, site.views.length);
  const nav = navigation({ ...site, height });
  for (const v of site.views) {
    assert.ok(
      v.eye[1] >= nav.clearance(v.eye[0], v.eye[2]) - 0.001,
      v.name + ' camera below clearance ' + nav.clearance(v.eye[0], v.eye[2]),
    );
    assert.ok(v.target.every(Number.isFinite));
  }
  for (const p of site.trails) {
    const route = navigation({ ...site, height, walk: p.walk });
    const markers = waypoints(p);
    console.log(p.name, route.length.toFixed(1), 'm', markers.length, 'stops');
    assert.equal(markers[0].t, 0);
    assert.equal(markers.at(-1).t, 1);
    for (let k = 1; k < markers.length; k++) assert.ok(markers[k].t > markers[k - 1].t);
    for (let d = 0; d < route.length; d += 0.05) {
      const { x, y, z } = route.footing(d);
      assert.ok(height(x, z) < y + 0.13, p.name + ' terrain at ' + [x, y, z]);
      assert.ok(y + 1.68 >= route.clearance(x, z), p.name + ' solid at ' + [x, y, z]);
    }
  }
});

test('All mesh attributes and triangle indices are valid', () => {
  const stats = buildTerrain({
    scene,
    height,
    raw,
    stone: new T.Texture(),
    season,
    shade: new T.Texture(),
    lightMask: { value: new T.Vector3(1, 0, 0) },
  });
  assert.ok(stats.triangles >= 500000);
  let total = 0;
  scene.traverse((obj) => {
    if (!obj.isMesh) return;
    const { attributes, index } = obj.geometry;
    for (const item of Object.values(attributes)) {
      if (!item.array.every(Number.isFinite)) assert.fail(obj.name + ' has non-finite geometry');
    }
    if (attributes.color && !attributes.color.normalized) {
      assert.ok(
        attributes.color.array.every((c) => c >= 0 && c <= 1),
        obj.name + ' color exceeds glTF range',
      );
    }
    if (index) {
      const len = attributes.position.count;
      if (!index.array.every((k) => k < len)) assert.fail(obj.name + ' index out of bounds');
    }
    const n = index?.count ?? attributes.position.count;
    assert.equal(n % 3, 0);
    total += (n / 3) * (obj.isInstancedMesh ? obj.count : 1);
  });
  console.info('Terrain and landmarks', total, 'triangles');
  assert.ok(total > stats.triangles);
});

test('Check the riding trail, pavement, stair treads, courtyard and walker clearance', () => {
  const cells = new Map(),
    key = (x, z) => x + 8192 * z;
  const camel = site.trails[1].walk;
  const walk = camel.concat(parts.flatMap((p) => p.walk));
  for (const [x, , z] of walk)
    for (let i = Math.floor(x / 4) - 1; i <= Math.floor(x / 4) + 1; i++)
      for (let j = Math.floor(z / 4) - 1; j <= Math.floor(z / 4) + 1; j++) cells.set(key(i, j), []);
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone(),
    v = a.clone();
  for (const mesh of scene.children) {
    if (mesh.name === '月牙泉水面') continue;
    if (
      !mesh.isMesh ||
      mesh.isInstancedMesh ||
      (mesh.name.startsWith('地形 ') && mesh.userData.spacing > 4)
    )
      continue;
    const geo = mesh.geometry,
      idx = geo.index.array,
      pts = geo.attributes.position;
    for (let k = 0; k < idx.length; k += 3) {
      a.fromBufferAttribute(pts, idx[k]);
      b.fromBufferAttribute(pts, idx[k + 1]);
      c.fromBufferAttribute(pts, idx[k + 2]);

      for (
        let i = Math.floor(Math.min(a.x, b.x, c.x) / 4);
        i <= Math.floor(Math.max(a.x, b.x, c.x) / 4);
        i++
      )
        for (
          let j = Math.floor(Math.min(a.z, b.z, c.z) / 4);
          j <= Math.floor(Math.max(a.z, b.z, c.z) / 4);
          j++
        ) {
          const cell = cells.get(key(i, j));
          if (cell) cell.push({ mesh, k });
        }
    }
  }
  const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0));
  let probes = 0;
  const failures = new Map();
  for (let i = 1; i < walk.length; i++) {
    const [x, y, z] = walk[i - 1],
      [X, Y, Z] = walk[i];
    const d = Math.hypot(X - x, Z - z);
    const vehicle = i < camel.length;
    if (!vehicle && (d > 2.1 || i === camel.length)) continue;
    const count = Math.ceil(d / (vehicle ? 0.36 : 0.18));
    for (let k = 0; k < count; k++)
      for (const side of vehicle ? [-0.84, 0, 0.84] : [-0.74, 0, 0.74]) {
        const f = (k + 0.5) / count;
        const h = y + (Y - y) * f;
        const u = x + (X - x) * f + ((z - Z) * side) / d,
          w = z + (Z - z) * f + ((X - x) * side) / d;
        ray.origin.set(u, h + (vehicle ? 2.85 : 2.07), w);
        let floor = false;
        for (const { mesh, k } of cells.get(key(Math.floor(u / 4), Math.floor(w / 4)))) {
          const geo = mesh.geometry,
            idx = geo.index.array,
            pts = geo.attributes.position;
          a.fromBufferAttribute(pts, idx[k]);
          b.fromBufferAttribute(pts, idx[k + 1]);
          c.fromBufferAttribute(pts, idx[k + 2]);
          if (!ray.intersectTriangle(a, b, c, false, v)) continue;
          if (v.y > h + 0.306)
            failures.set(mesh.name + Math.round(u / 20) + ' ' + Math.round(w / 20), [
              i,
              side,
              u.toFixed(3),
              w.toFixed(3),
              (v.y - h).toFixed(3),
            ]);
          if (Math.abs(v.y - h) < 0.29 && (vehicle ? mesh.userData.terrain : !mesh.userData.terrain))
            floor = true;
        }
        if (!floor)
          failures.set('floor ' + Math.round(u / 7) + ' ' + Math.round(w / 7), [i, side, u, w, h]);
        probes++;
      }
  }
  console.log(probes, 'physical path probes', failures.size, [...failures].slice(0, 34));
  assert.equal(failures.size, 0);
});
import { lane } from '../src/route.js';
test('Camera transfers and static caravan clearance', () => {
  const nav = navigation({ ...site, height });
  const a = new T.Vector3(),
    b = new T.Vector3(),
    p = new T.Vector3();
  let changes = 0;
  for (let team of site.teams)
    for (let item of team) {
      const { x, y, z, heading, scale } = item;
      assert.ok(lane(x, z)?.d > 6, 'Static camel in lane');
      for (const side of [-0.28, 0.28])
        for (const foot of [-0.94, 0.94]) {
          const X = x + scale * (Math.sin(heading) * foot + side * Math.cos(heading)),
            Z = z + scale * (Math.cos(heading) * foot - side * Math.sin(heading));
          const gap = height(X, Z) - y;
          assert.ok(gap >= -0.04 && gap < 0.1, 'Hoof at ' + [X, Z, gap]);
        }
    }
  for (let i = 0; i < site.views.length; i++)
    for (let j = 0; j < site.views.length; j++) {
      if (i === j) continue;
      a.fromArray(site.views[i].eye);
      b.fromArray(site.views[j].eye);
      const move = nav.fly(a, b);
      for (let k = 0; k <= 100; k++) {
        move(k / 100, p);
        assert.ok(p.y >= height(p.x, p.z) + 1.1, 'Terrain on transition ' + [i, j, k]);
      }
      changes++;
    }
  console.log(changes, 'camera transfers and', site.teams.flat().length, 'camels');
});
test('The spring holds water and public views stay on their declared routes', () => {
  assert.ok(height(0, -17) < 15.5);
  assert.ok(height(-136, 3) > 16 && height(31, -73) > 16);
  assert.ok(site.views.every((v) => site.trails[v.route]));
  assert.ok(site.teams.flat().length === 30);
  assert.ok(site.trails[10].stops.length >= 30);
});
