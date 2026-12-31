import { gateway } from "./gateway.js";
import { grove } from "./vegetation.js";
import { traffic, vehicles, parking } from "./traffic.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import defaults from "./scene-defaults.json";
import { surface } from "./surfaces.js";
import * as T from "three";
export const stops = [
  ["정문 광장", -16, 36, 46, 0, 6, 0],
  ["캠퍼스 조감도", 15, 176, 97, -22, 0, -26],
  ["미술관", -23, 22, 29, -48, 6, -9],
  ["운동장", -6, 56, -34, -48, 0, -80],
];
// Split spatially distant instances so Three can cull a whole cell per camera and shadow pass.
function partition(scene, source) {
  if (source.count < 100) {
    scene.add(source);
    return;
  }
  const cells = new Map(),
    mat = new T.Matrix4(),
    color = new T.Color();
  for (let i = 0; i < source.count; i++) {
    source.getMatrixAt(i, mat);
    const key =
      Math.floor(mat.elements[12] / 36) +
      "," +
      Math.floor(mat.elements[14] / 36);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(i);
  }
  for (const indices of cells.values()) {
    const part = new T.InstancedMesh(
      source.geometry,
      source.material,
      indices.length,
    );
    indices.forEach((idx, i) => {
      source.getMatrixAt(idx, mat);
      part.setMatrixAt(i, mat);
      source.getColorAt(idx, color);
      part.setColorAt(i, color);
    });
    part.castShadow = source.castShadow;
    part.receiveShadow = source.receiveShadow;
    part.computeBoundingSphere();
    scene.add(part);
  }
  source.dispose();
}
export function campus(scene, tuning = defaults) {
  let seed = 49;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cube = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(0.65, 1, 1, 7),
    batches = new Map(),
    o = new T.Object3D();
  function obj(g, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (!batches.has(g)) batches.set(g, []);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(rx, ry, rz);
    o.updateMatrix();
    batches.get(g).push([o.matrix.clone(), new T.Color(c)]);
  }
  const box = (...v) => obj(cube, ...v);
  const stone = 0xe2ded1,
    slate = 0x555658,
    steel = 0xf8f6e9;
  const metal = new RoundedBoxGeometry(1, 1, 1, 1, 0.009);
  function gate() {
    const box = (c, ...v) => obj(metal, c, ...v);
    for (let z of [-1.18, 1.18]) {
      for (let s of [-1, 1]) {
        box(
          steel,
          s * 5.23,
          5.35,
          z,
          14.86,
          1.16,
          1.04,
          0,
          0,
          (-s * Math.PI) / 4,
        );
        for (let i = 0; i < 11; i++)
          box(
            0xa5a59d,
            s * (0.2 + i),
            10.38 - i,
            z,
            0.026,
            1.17,
            1.05,
            0,
            0,
            (-s * Math.PI) / 4,
          );
      }
      box(steel, 10, 9.6, z, tuning.columnWidth, 19.2, 0.79);
      box(steel, 9.12, 19.18, z, 2.94, 1.02, 1.04);
      for (let y of [14.3, 16.45]) box(steel, 11.12, y, z, 1.7, 0.92, 1.04);
      for (let i = 1; i < 19; i++) box(0xb0b1ac, 10, i, z, 0.87, 0.01, 0.8);
    }
    for (let z of [-1.18, 1.18])
      box(steel, 0, 10.55, z, 1.16, 1.16, 1.04, 0, 0, 0.785);
    for (let x of [-10, 0, 10])
      box(0xaaa99f, x, Math.max(0.42, 10.5 - Math.abs(x)), 0, 0.72, 0.68, 2.3);
    for (let y of [14.3, 16.45, 19.18])
      box(0xcbc9bf, 10, y, 0, 0.94, 0.87, 2.5);
    for (let y of [14.3, 16.45]) box(steel, 11.58, y, 0, 0.76, 0.92, 2.6);
    box(steel, 8.17, 19.18, 0, 1.04, 1.02, 2.5);
  }
  gate();
  // The top crosspieces connect the paired columns. Panel breaks wrap the returns.
  for (const z of [-1.18, 1.18]) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const p = 0.63 + i;
        for (let sign of [-1, 1])
          box(
            0x868784,
            side * p,
            10.58 - p,
            z + sign * 0.524,
            0.018,
            1.16,
            0.009,
            0,
            0,
            (-side * Math.PI) / 4,
          );
      }
    }
    for (let level of [14.3, 16.45, 19.18]) {
      box(0xa3a096, 10.32, level - 0.465, z, 1.28, 0.026, 1.053);
    }
  }
  for (const side of [-1, 1]) {
    for (const z of [-2.45, -1.5, 1.5, 2.45]) {
      box(0xd0cec2, 11 * side, 1.183, z, 0.524, 0.061, 0.524);
      box(0x97968d, 11 * side, 0.12, z, 0.586, 0.14, 0.586);
    }
  }
  // Low stone retaining wall along the wooded edge of the plaza.
  for (let j = 0; j < 23; j++) {
    const z = -29 + 1.97 * j;
    for (let k = 0; k < 3; k++)
      box(
        [0xbdb4a1, 0xc8beab, 0xc9c1b4, 0xbab39e][(j + 3 * k) % 4],
        -17.65,
        0.26 + k * 0.436,
        z,
        0.52,
        0.427,
        1.955,
      );
    box(0xe1d9c7, -17.65, 1.385, z, 0.64, 0.095, 1.968);
  }
  for (let j = 0; j < 48; j++) {
    const z = -29 + j * 1.26;
    box(j % 3 === 0 ? 0x92887b : 0xa6a092, 17.68, 0.06, z, 0.39, 0.026, 1.247);
    for (let i = 0; i < 4; i++)
      box(0x514f4a, 17.57 + 0.07 * i, 0.076, z, 0.024, 0.01, 1.19);
  }
  // Worn pink route stripe, broken at the crossing.
  for (let j = 0; j < 49; j++) {
    const z = -29 + j * 0.94;
    box(
      [0xc56e92, 0xbd748b, 0xc68097][j % 3],
      23.45,
      0.034,
      z,
      0.31,
      0.004,
      0.937,
    );
  }

  box(0x656771, 22, 0, 0, 8, 0.045, 63);
  box(0xf4ad3c, 18.67, 0.035, 0, 0.16, 0.02, 62);
  for (let side of [-1, 1])
    for (let z of [-2.45, -1.5, 1.5, 2.45])
      box(0xb6b3a9, side * 11, 0.59, z, 0.5, 1.15, 0.5);
  const turf = new T.Mesh(
    new T.PlaneGeometry(500, 500),
    new T.MeshStandardMaterial({
      ...surface("grass_ground", 140, 140),
      color: 0x95ae81,
    }),
  );
  turf.rotation.x = -Math.PI / 2;
  turf.position.y = -0.06;
  turf.receiveShadow = true;
  scene.add(turf);
  for (let i = -31; i <= 31; i++) {
    box(i % 3 ? 0x9d9a91 : 0xaaa79f, 26, 0.04, i, 0.26, 0.31, 0.989);
    if (i % 8 === 0)
      for (let j = 0; j < 12; j++)
        box(0x353c41, 25.71, 0.037, i + j * 0.05, 0.28, 0.009, 0.032);
  }
  box(0xe5ddd0, 25.41, 0.033, 0, 0.1, 0.005, 62);
  for (let i = -29; i < 31; i += 6)
    box(0xe4e1da, 22, 0.035, i, 0.12, 0.006, 2.55);
  const shade = canvasTexture(128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#070e18e8");
    g.addColorStop(0.53, "#070e18ad");
    g.addColorStop(1, "#070e1800");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const shadeMat = new T.MeshBasicMaterial({
    map: shade,
    transparent: true,
    depthWrite: false,
  });
  const footShade = shadeMat.clone();
  footShade.opacity = 0.54;
  function contact(x, z, w, d) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, d),
      w < 1 ? footShade : shadeMat,
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(
      x,
      x > 26 || x < -20 || (z < -35 && x < 8 && x > -18)
        ? -0.039
        : x > 18
          ? 0.048
          : 0.066,
      z,
    );
    scene.add(m);
  }
  for (const [x, z, color] of vehicles(tuning))
    contact(x, z, color ? 3.1 : 3.82, color ? 6.6 : 13);
  for (const x of [-10, 10]) contact(x, 0, 6, 6);
  box(slate, 9, -0.1, 78, 16, 0.2, 92);

  box(stone, 0, 0.006, 1, 36, 0.08, 62);
  for (let i = -22; i < 24; i++)
    box(
      i % 4 ? 0xbab9b7 : 0x959697,
      0,
      0.052,
      i * 1.3,
      36,
      0.014,
      i % 4 ? 0.035 : 0.1,
    );
  for (let x of [-18, 18]) box(0xf8f3e9, x, 0.12, 1, 0.32, 0.22, 62);
  for (let z of [35])
    for (let i = 0; i < 22; i++)
      box(0xf9f7e8, 1.5 + i * 0.72, 0.07, z, 0.39, 0.02, 4);
  for (let z = 40; z < 110; z += 5)
    if (Math.abs(z) > 38) box(0xfff6ce, 9, 0.04, z, 0.14, 0.03, 3);
  for (let z of [23])
    for (let i = 0; i < 4; i++)
      box(0xfffcef, 3 + i * 4, 0.07, z, 0.24, 0.03, 3);
  function canvasTexture(size, paint) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    paint(c.getContext("2d"));
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  const plaza = new T.Mesh(
    new T.PlaneGeometry(36, 62),
    new T.MeshStandardMaterial({
      ...surface("concrete_tiles", 10, 18),
      color: 0xaaaeb1,
      roughness: 0.87,
    }),
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0.049, 1);
  plaza.receiveShadow = true;
  scene.add(plaza);
  const forest = [];
  function tree(x, z, h, k) {
    const near = Math.abs(x) < 35 && Math.abs(z) < 40;
    forest.push([
      x,
      z,
      h,
      k ?? Math.floor(rand() * 4),
      0.78 + 0.33 * rand(),
      (near ? tuning.treeLight : tuning.farTreeLight) * (1.54 + 0.81 * rand()),
    ]);
  }
  // Keep the view through the gate clear and break up the perimeter into groups.
  for (let i = 0; i < 92; i++) {
    const x = rand() * 200 - 100,
      z = rand() * 170 - 117;
    if ((x > 39 || x < -66) && Math.abs(z + 65) > 8)
      tree(x, z, 6 + rand() * 11, i % 5);
  }
  for (const z of [-30, -21, -14, -8, 3, 12, 20, 31])
    tree(-22 - rand() * 5, z, 7 + rand() * 6);
  for (const z of [-29, -17, -4, 11, 20, 30, 38])
    tree(34 + rand() * 3, z, 6 + rand() * 5);
  for (let i = 0; i < 18; i++)
    tree(-72 - rand() * 12, rand() * 112 - 38, 12 + rand() * 14, i % 5);
  for (let i = 0; i < 32; i++)
    tree(i * 4 - 60, 65 + rand() * 18, 8 + rand() * 13, i % 5);
  for (let i = 0; i < 11; i++)
    tree(-64 + 4 * i, -39 + rand() * 3, 6 + rand() * 5);
  gateway({ scene, box, obj, cyl, tree });
  for (let n = 0; n < 4; n++) {
    const z = -19 + n * 9;
    obj(cyl, 0x7d8080, -13, 0.43, z, 0.14, 0.84, 0.14);
    box(0xd3d2cc, -13, 0.86, z, 0.35, 0.05, 0.35);
  }

  const road = new T.Mesh(
    new T.PlaneGeometry(8, 63),
    new T.MeshStandardMaterial({
      ...surface("asphalt_02", 2, 14),
      color: 0x9f999a,
      roughness: 0.97,
    }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(22, 0.029, 0);
  road.receiveShadow = true;
  scene.add(road);
  for (const [x, z, h] of forest) {
    if (Math.abs(x) < 40 && z > -80) contact(x, z, h * 0.52, h * 0.39);
  }
  const groveData = grove(
    scene,
    forest,
    () => window.dispatchEvent(new Event("texture-ready")),
    partition,
  );
  scene.userData.treesReady = groveData.ready;
  const foliage = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: groveData.bush,
      alphaTest: 0.42,
      side: T.DoubleSide,
    }),
    1600,
  );
  let count = 0;
  function spray(x, y, z, w, h, a) {
    o.position.set(x, y, z);
    o.rotation.set(0.2 * Math.sin(a * 5), a, 0);
    o.scale.set(w, h, 1);
    o.updateMatrix();
    foliage.setMatrixAt(count, o.matrix);
    foliage.setColorAt(
      count++,
      new T.Color().setScalar(0.49 + 0.2 * Math.sin(7 * a)),
    );
  }
  for (let i = 0; i < 240; i += 5) {
    const z = i * 0.28 - 33,
      x = 28.8 + 1.42 * Math.cos(i * 57) + 0.7 * Math.sin(i * 0.18),
      h = 1.4 + 0.7 * Math.cos(i * 0.21) + 0.45 * Math.sin(i * 123);
    for (let j = 0; j < 2; j++)
      spray(x, h * 0.14, z, h * 1.35, h, i * 3.7 + j * 1.57);
  }

  const land = new T.PlaneGeometry(600, 210, 180, 70);
  land.rotateX(-Math.PI / 2);
  let coords = land.attributes.position;
  for (let i = 0; i < coords.count; i++) {
    let x = coords.getX(i),
      z = coords.getZ(i) - 253,
      u = -z - 150;
    coords.setXYZ(
      i,
      x,
      Math.max(0, Math.sin(u * 0.017)) *
        (26 +
          6 * Math.cos(x * 0.043 + z * 0.022) +
          3.3 * Math.sin(x * 0.08 - z * 0.039) +
          4 * Math.cos(z * 0.18 + x * 0.16) +
          rand() * 3) -
        1,
      z,
    );
  }
  land.computeVertexNormals();
  const ridge = new T.Mesh(
    land,
    new T.MeshLambertMaterial({
      color: 0x849f8e,
      map: surface("grass_ground", 47, 15).map,
    }),
  );
  ridge.rotation.y = Math.PI;
  ridge.scale.y = 0.77;
  scene.add(ridge);

  scene.add(
    new T.Mesh(
      land,
      new T.MeshStandardMaterial({
        color: 0x889c89,
        ...surface("grass_ground", 47, 15),
      }),
    ),
  );
  function building(x, z, w, d, h) {
    box(0xd6cbb6, x, h / 2, z, w, h, d);
    box(0xfbf8f0, x, h, z, w + 0.4, 0.5, d + 0.4);
    for (let i = 2; i < h; i += 3)
      box(0x556b75, x, i, z, w + 0.1, 1.4, d + 0.1);
    for (let i = -w / 2; i <= w / 2; i += 3)
      box(0xeae3cf, x + i, h / 2, z, 0.4, h, d + 0.2);
  }
  for (let i = 0; i < 20; i++)
    building(
      -132 + 22 * (i % 5),
      -107 - 18 * Math.floor(i / 5),
      16,
      12,
      6 + rand() * 16,
    );
  building(-13, -123, 20, 12, 12);
  building(46, -115, 18, 14, 10);
  building(-48, -9, 21, 16, 5);
  box(0xa7bec1, -48, 8, -9, 29, 8, 18, 0, 0.32, 0.17);
  for (let i = -12; i <= 12; i++)
    box(
      0xe3e7e2,
      -48 + i * 0.95,
      8 + i * 0.16,
      -9 - i * 0.315,
      0.12,
      8.1,
      18.2,
      0,
      0.32,
      0.17,
    );
  function stadium(w, h, y, c) {
    const s = new T.Shape(),
      d = h - w;
    s.moveTo(w, d);
    s.absarc(0, d, w, 0, Math.PI, false);
    s.lineTo(-w, -d);
    s.absarc(0, -d, w, Math.PI, 2 * Math.PI, false);
    s.closePath();
    const m = new T.Mesh(
      new T.ShapeGeometry(s, 40),
      new T.MeshStandardMaterial({ color: c }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(-48, y, -80);
    m.receiveShadow = true;
    scene.add(m);
  }
  stadium(21, 24, 0.13, 0xc97951);
  for (let n = 0; n < 5; n++) {
    stadium(20.5 - n, 23.5 - n, 0.14 + n * 0.02, 0xffd6ae);
    stadium(20.38 - n, 23.38 - n, 0.15 + n * 0.02, 0xc97951);
  }
  stadium(16, 19, 0.29, 0x54956c);
  for (let x of [-59, -37]) box(0xffffff, x, 0.31, -80, 0.18, 0.02, 28);
  for (let z of [-94, -66, -80]) box(0xffffff, -48, 0.31, z, 22, 0.02, 0.18);
  box(0x707379, -12, -0.03, -89, 17, 0.11, 36);
  for (const z of [-82, -94])
    for (let i = 0; i <= 5; i++)
      box(0xd4cfbb, -19.5 + i * 3, 0.031, z, 0.074, 0.01, 5.54);
  for (const [x, z] of parking) contact(x, z, 3.1, 6.6);
  for (let z of [-26, tuning.lampZ, 6, 23])
    for (let x of [-16, 16]) {
      obj(cyl, slate, x, 3.42, z, 0.09, 6.84, 0.09);
      box(slate, x, 6.84, z, 0.114, 0.088, 1.65);
      obj(cyl, 0x56606a, x, 0.34, z, 0.167, 0.56, 0.167);
      box(0x646865, x, 0.105, z, 0.39, 0.11, 0.39);
      for (const s of [-1, 1]) {
        box(0x464e54, x, 6.939, z + s * 0.624, 0.255, 0.132, 0.439);
        box(0xdddcd5, x, 6.866, z + s * 0.624, 0.252, 0.023, 0.421);
        box(0x515860, x, 6.684, z + s * 0.27, 0.087, 0.55, 0.082, s * 0.81);
      }
      box(0x464d51, x, 6.959, z, 0.09, 0.79, 0.09);
    }
  // All parts share instanced geometry, including tyres, pillars and clothing.
  const tire = new T.CylinderGeometry(1, 1, 1, 36),
    round = new T.SphereGeometry(1, 10, 7);
  const pane = new T.BoxGeometry(),
    paint = new RoundedBoxGeometry(1, 1, 1, 2, 0.038);
  const finishes = traffic({
    scene,
    obj,
    box,
    paint,
    pane,
    round,
    tire,
    tuning,
  });
  for (let j = 0; j < 11; j++)
    box(0xf7f4e8, 19.25 + j * 0.59, 0.048, 21, 0.34, 0.016, 3.1);
  const pine = tuning.pineZ;
  // Horizontal branches with space between the tiers.

  // Planted island in the paving, beside the crosswalk.
  for (const [r, y, color] of [
    [2.91, 0.105, 0xa7a499],
    [2.72, 0.124, 0x648043],
  ]) {
    const disk = new T.Mesh(
      new T.CylinderGeometry(r, r, 0.12, 54),
      new T.MeshStandardMaterial({ color }),
    );
    disk.position.set(12, y, pine - 0.36);
    disk.scale.z = 0.71;
    disk.receiveShadow = true;
    scene.add(disk);
  }
  for (let j = 0; j < 6; j++) {
    const z = 19.1 + j * 1.87;
    obj(cyl, 0x3a4547, 16.99, 0.479, z, 0.081, 0.86, 0.081);
    for (const y of [0.667, 0.78])
      obj(cyl, 0xe8b850, 16.99, y, z, 0.087, 0.052, 0.087);
    contact(16.99, z, 0.45, 0.43);
  }

  obj(cyl, 0x563c32, 12, 2.45, pine, 0.29, 5, 0.29, 0, 0, 0.12);
  for (let k = 0; k < 14; k++) {
    const a = k * 2.4,
      d = 3.05 - k * 0.129,
      h = 4.45 + Math.floor(k / 4) * 1.28 + 0.19 * Math.sin(k * 7);
    const dx = d * Math.cos(a),
      dz = d * Math.sin(a);
    const delta = new T.Vector3(dx, h - 3.3, dz);
    const rot = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        delta.clone().normalize(),
      ),
    );
    obj(
      cyl,
      0x493832,
      11.85 + dx / 2,
      3.3 + (h - 3.3) / 2,
      pine + dz / 2,
      0.112,
      delta.length(),
      0.112,
      rot.x,
      rot.y,
      rot.z,
    );
    for (let q = 0; q < 15; q++) {
      const angle = q * 2.4;
      for (let j = 0; j < 3; j++)
        spray(
          11.85 + dx + Math.cos(angle) * 0.92,
          h + 0.22 * Math.sin(q),
          pine + dz + Math.sin(angle) * 0.83,
          2.46,
          1.03,
          angle + j * 1.047,
        );
    }
  }
  foliage.count = count;
  foliage.castShadow = true;
  partition(scene, foliage);
  const limbShape = new T.CylinderGeometry(0.82, 1, 1, 12);
  function pedestrian(x, z, i) {
    const angle = rand() * Math.PI * 2,
      h = 0.89 + rand() * 0.17,
      stride = rand() * 0.43;
    const shirt = [
      0x40556a, 0xeee6d9, 0x152035, 0x38373b, 0x6b7162, 0xc1afa1, 0x634740,
      0x31486b,
    ][i % 8];
    const leg = [0x2c2d30, 0x374b63, 0x383533][i % 3];
    const skin = 0xc99370;
    const local = (u, y, v) =>
      new T.Vector3(u, y, v)
        .applyAxisAngle(new T.Vector3(0, 1, 0), angle)
        .multiplyScalar(h)
        .add(new T.Vector3(x, 0.058, z));
    function part(color, u, y, v, w, l, d) {
      const center = local(u, y, v);
      obj(round, color, ...center.toArray(), w * h, l * h, d * h, 0, angle);
    }
    // Both ends are transformed in the same local skeleton before aligning each limb.
    function limb(color, a, b, r) {
      const start = local(...a),
        end = local(...b),
        axis = end.clone().sub(start);
      const rot = new T.Euler().setFromQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          axis.clone().normalize(),
        ),
      );
      obj(
        limbShape,
        color,
        ...start.lerp(end, 0.5).toArray(),
        r * h,
        axis.length() + 0.016 * h,
        r * h,
        rot.x,
        rot.y,
        rot.z,
      );
    }
    part(leg, 0, 0.87, 0, 0.186, 0.155, 0.14);
    limb(shirt, [0, 1.335, 0], [0, 0.886, 0], 0.149);
    part(shirt, 0, 1.145, 0, 0.218, 0.314, 0.156);
    part(shirt, 0, 0.947, 0, 0.197, 0.124, 0.162);
    part(skin, 0, 1.427, 0.008, 0.073, 0.109, 0.074);
    part(skin, 0, 1.569, 0.02, 0.112, 0.149, 0.127);
    part(skin, 0, 1.556, 0.141, 0.025, 0.033, 0.026);
    part(0x28221e, 0, 1.64, -0.007, 0.123, 0.106, 0.14);
    part(0x28221e, 0, 1.57, -0.07, 0.113, 0.116, 0.08);
    for (const side of [-1, 1]) {
      const step = side * stride * 0.69,
        u = side * 0.096;
      const hip = [u, 0.864, 0],
        knee = [u, 0.485, step * 0.56 + 0.038],
        ankle = [u, 0.106, step];
      limb(leg, hip, knee, 0.09);
      limb(leg, knee, ankle, 0.072);
      part(leg, ...knee, 0.077, 0.089, 0.077);
      part(0x292932, u, 0.085, step + 0.04, 0.082, 0.078, 0.151);
      part(0x99958a, u, 0.032, step + 0.04, 0.083, 0.03, 0.155);
      const shoulder = [side * 0.18, 1.324, 0],
        elbow = [side * 0.225, 1.072, -step * 0.49 - 0.033],
        wrist = [side * 0.23, 0.84, -step * 0.85 + 0.027];
      limb(shirt, shoulder, elbow, 0.069);
      limb(shirt, elbow, wrist, 0.058);
      part(shirt, ...shoulder, 0.073, 0.077, 0.078);
      part(shirt, ...elbow, 0.061, 0.076, 0.062);
      part(skin, wrist[0], 0.791, wrist[2], 0.045, 0.083, 0.051);
      part(skin, side * 0.11, 1.56, 0, 0.02, 0.037, 0.027);
      if (i % 3 === 0)
        limb(
          0x262629,
          [side * 0.141, 1.38, 0.046],
          [side * 0.147, 1.07, 0.111],
          0.023,
        );
    }
    if (i % 3 === 0) part(0x282930, 0, 1.149, -0.163, 0.182, 0.246, 0.1);
    contact(x, z, 0.73, 0.79);
  }
  seed = 143;
  for (let i = 0; i < tuning.crowd; i++) {
    const x = rand() * 16 - 15,
      z = rand() * 55 - 28;
    if (Math.abs(z) < 3 && x < -8) continue;
    scene.userData.walker ??= [x, z];
    pedestrian(x, z, i);
  }
  for (let [g, arr] of batches) {
    const finish = finishes.get(g) ?? g;
    const m = new T.InstancedMesh(
      g,
      g === metal
        ? new T.MeshStandardMaterial({
            ...surface("Metal009"),
            roughness: tuning.steelRough,
            metalness: tuning.steelMetal,
          })
        : finish === paint || finish === pane
          ? new T.MeshPhysicalMaterial({
              roughness: finish === pane ? 0.12 : 0.36,
              clearcoat: finish === pane ? 0.34 : 0.52,
              envMapIntensity: finish === pane ? 0.42 : 0.9,
            })
          : new T.MeshLambertMaterial(),
      arr.length,
    );
    arr.forEach(([mat, c], i) => {
      m.setMatrixAt(i, mat);
      m.setColorAt(i, c);
    });
    m.castShadow = m.receiveShadow = true;
    partition(scene, m);
  }
}
