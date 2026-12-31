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
    ball = new T.IcosahedronGeometry(1, 1),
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
    steel = 0xf5f4ed;
  const metal = new T.BoxGeometry();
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
  box(0x656771, 22, 0, 0, 8, 0.045, 63);
  box(0xf4ad3c, 18.67, 0.035, 0, 0.16, 0.02, 62);
  for (let side of [-1, 1])
    for (let z of [-2.45, -1.5, 1.5, 2.45])
      box(0xb6b3a9, side * 11, 0.59, z, 0.5, 1.15, 0.5);
  box(0x486040, 0, -0.64, 0, 500, 1, 500);
  box(slate, 9, -0.1, 0, 16, 0.2, 250);
  box(slate, -84, -0.11, -48, 188, 0.2, 10);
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
  for (let z of [-34, 35])
    for (let i = 0; i < 22; i++)
      box(0xf9f7e8, 1.5 + i * 0.72, 0.07, z, 0.39, 0.02, 4);
  for (let z = -110; z < 110; z += 5)
    if (Math.abs(z) > 38) box(0xfff6ce, 9, 0.04, z, 0.14, 0.03, 3);
  for (let z of [-26, 23])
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
      ...surface("concrete_tiles", 6, 10),
      color: 0xbabcc2,
      roughness: 0.87,
    }),
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0.049, 1);
  plaza.receiveShadow = true;
  scene.add(plaza);
  const forest = [];
  function tree(x, z, h) {
    if (Math.abs(x) < 22 && z > -35) h *= 0.73;
    if (!(x > 17 && x < 36 && Math.abs(z) < 32)) forest.push([x, z, h]);
  }
  function plant() {
    const plane = new T.PlaneGeometry(1, 1);
    for (let v = 0; v < 5; v++) {
      const tex = canvasTexture(512, (c) => {
        c.lineCap = "round";
        function branch(x, y, a, l, n) {
          let X = x + Math.cos(a) * l,
            Y = y + Math.sin(a) * l;
          c.strokeStyle = "#493d31";
          c.lineWidth = 1.2 ** n * n * 0.66;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(X, Y);
          c.stroke();
          if (n > 0) {
            for (let i = -1; i <= 1; i++)
              branch(
                X,
                Y,
                a + i * (0.38 + rand() * 0.5) + rand() * 0.38 - 0.19,
                l * (0.55 + rand() * 0.28),
                n - 1,
              );
          } else {
            const base = 8 + rand() * 22 + (420 - Y) * 0.045;
            for (let j = 0; j < 42; j++) {
              let u = rand() * 6.28,
                r = rand() * 28,
                dx = Math.cos(u) * r,
                dy = Math.sin(u) * r;
              c.fillStyle =
                "hsl(" +
                ([92, 79, 74, 106, 98][v] + rand() * 20 - 10) +
                "," +
                (v === 4 ? 25 : 29 + rand() * 27) +
                "%," +
                (base + rand() * 17 - dy * 0.42 + (v === 4 ? 0 : 0)) +
                "%)";
              c.fillRect(X + dx, Y + dy, 2 + rand() * 4, 2 + rand() * 4);
            }
          }
        }
        c.strokeStyle = "#403329";
        c.lineWidth = 12;
        c.beginPath();
        c.moveTo(256, 512);
        c.lineTo(256, 365);
        c.stroke();
        for (let n = -2; n <= 2; n++)
          branch(256, 380 + rand() * 30, -1.57 + n * 0.48, 103, 5);
      });
      const mesh = new T.InstancedMesh(
        plane,
        new T.MeshBasicMaterial({
          map: tex,
          alphaTest: 0.48,
          side: T.DoubleSide,
        }),
        forest.length * 3,
      );
      let k = 0;
      for (let [x, z, h] of forest) {
        const near = Math.abs(x) < 22 && z > -33;
        let kind = near
          ? x < 0 && z < 10
            ? 4
            : 2
          : Math.floor(Math.abs(x * 13 + z * 7)) % 4;
        if (kind !== v) continue;
        for (let j = 0; j < (near ? 3 : 2); j++) {
          o.position.set(x, h * 0.5, z);
          o.scale.set(h * (near ? 0.84 : 1.1), h, 1);
          o.rotation.set(0, j * (near ? 1.047 : 1.57) + 0.25, 0);
          o.updateMatrix();
          mesh.setMatrixAt(k, o.matrix);
          mesh.setColorAt(
            k++,
            new T.Color().setScalar(
              (near ? tuning.treeLight : tuning.farTreeLight) + rand() * 0.25,
            ),
          );
        }
      }
      mesh.count = k;
      mesh.castShadow = true;
      partition(scene, mesh);
    }
  }
  for (let i = 0; i < 410; i++) {
    let x = rand() * 202 - 101,
      z = rand() * 180 - 125;
    if (
      x > 20 ||
      (x < -20 && z > -32 && z < 28 && (x > -29 || x < -65)) ||
      (z < -58 && x < -69)
    )
      tree(x, z, 5 + rand() * 11);
  }
  for (let z = -105; z < 45; z += 6)
    if (Math.abs(z + 48) > 6) tree(19.8, z, 6 + rand() * 6);
  for (let z = -28; z < 30; z += 6) tree(-19.6, z, 6 + rand() * 5);
  for (let i = 0; i < 75; i++) {
    let z = rand() * 66 - 36;
    tree(24 + rand() * 12, z, 9 + rand() * 10);
    if (z > 4 || z < -18) tree(-22 - rand() * 8, z, 6 + rand() * 8);
  }
  for (let i = 0; i < 14; i++)
    tree(-13 - i * 3, -41 + rand() * 2, 5 + rand() * 6);
  for (let x = -9; x <= 0; x += 3) tree(x, -40, 5 + rand() * 2);
  for (let x = -40; x < 0; x += 3) tree(x, -54, 6 + rand() * 4);
  box(0xcfcabc, -6, 0.01, -39, 14, 0.07, 18);
  for (let z = -35; z >= -47; z -= 1)
    box(0x989588, -6, 0.057, z, 14, 0.02, 0.09);
  for (let n = 0; n < 4; n++) {
    const z = -19 + n * 9;
    obj(cyl, 0x7d8080, -13, 0.43, z, 0.14, 0.84, 0.14);
    box(0xd3d2cc, -13, 0.86, z, 0.35, 0.05, 0.35);
  }

  for (let i = 0; i < 48; i++)
    tree(-24 - rand() * 9, rand() * 48 - 29, 8 + rand() * 9);
  for (let i = 0; i < 90; i++)
    tree(-68 - rand() * 25, rand() * 112 - 38, 14 + rand() * 19);
  for (let i = 0; i < 75; i++)
    tree(rand() * 90 - 57, 54 + rand() * 24, 13 + rand() * 14);
  const road = new T.Mesh(
    new T.PlaneGeometry(8, 63),
    new T.MeshStandardMaterial({
      ...surface("asphalt_02", 2, 14),
      roughness: 0.97,
    }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(22, 0.029, 0);
  road.receiveShadow = true;
  scene.add(road);
  plant();
  const land = new T.PlaneGeometry(600, 210, 180, 70);
  land.rotateX(-Math.PI / 2);
  let coords = land.attributes.position;
  for (let i = 0; i < coords.count; i++) {
    let x = coords.getX(i),
      z = coords.getZ(i) - 214,
      u = -z - 110;
    coords.setXYZ(
      i,
      x,
      Math.max(0, Math.sin(u * 0.017)) *
        (37 +
          11 * Math.cos(x * 0.043 + z * 0.022) +
          7 * Math.sin(x * 0.08 - z * 0.039) +
          4 * Math.cos(z * 0.18 + x * 0.16) +
          rand() * 3) -
        1,
      z,
    );
  }
  land.computeVertexNormals();
  scene.add(
    new T.Mesh(
      land,
      new T.MeshStandardMaterial({ color: 0x688773, flatShading: true }),
    ),
  );
  for (let z = -108; z < -58; z += 6) tree(1, z, 7 + rand() * 5);
  for (let x = -64; x < 1; x += 4) tree(x, -55, 5 + rand() * 5);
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
      -110 + 22 * (i % 5),
      -107 - 18 * Math.floor(i / 5),
      16,
      12,
      6 + rand() * 16,
    );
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
  box(0x858b88, -11, 0.01, -75, 19, 0.1, 38);
  for (let i = 0; i < 14; i++)
    box(0xffffff, -11, 0.07, -93 + i * 2.6, 19, 0.02, 0.1);
  for (let i = 0; i < 25; i++) {
    let x = i % 2 ? -17.6 : -4.4,
      z = -92 + Math.floor(i / 2) * 2.6;
    if (i % 5 === 0) continue;
    box([0x40526a, 0xdddddd, 0xf6ebd7][i % 3], x, 0.64, z, 4.1, 1.03, 1.83);
    box(0x445263, x, 1.24, z, 2.5, 0.48, 1.66);
    box(stone, x, 1.53, z, 2, 0.13, 1.62);
  }
  for (let z of [-26, tuning.lampZ, 6, 23])
    for (let x of [-16, 16]) {
      obj(cyl, slate, x, 3.42, z, 0.09, 6.84, 0.09);
      box(slate, x, 6.84, z, 0.23, 0.11, 1.65);
    }
  // All parts share instanced geometry, including tyres, pillars and clothing.
  const tire = new T.CylinderGeometry(1, 1, 1, 18),
    round = new T.SphereGeometry(1, 10, 7);
  const pane = new T.BoxGeometry(),
    paint = new T.BoxGeometry();
  function sedan(x, z, color) {
    const dark = 0x192329;
    const shell = (g, c, y, w, h, l, d = 0, tilt = 0) =>
      obj(g, c, x, y, z + d, w, h, l, tilt);
    shell(paint, color, 0.64, 1.84, 0.55, 4.34);
    shell(paint, color, 0.85, 1.79, 0.18, 4.14);
    shell(pane, dark, 1.105, 1.64, 0.42, 2.02, -0.14);
    shell(paint, color, 1.36, 1.58, 0.09, 1.94, -0.14);
    shell(pane, 0x364955, 1.14, 1.63, 0.055, 0.95, 1.21, 0.52);
    shell(pane, 0x2b3b46, 1.14, 1.62, 0.05, 0.75, -1.4, -0.69);
    shell(paint, color, 0.94, 1.79, 0.09, 0.56, 1.87, 0.08);
    shell(pane, 0x171c20, 0.55, 1.28, 0.22, 0.08, 2.16);
    shell(paint, 0xe0e1da, 0.56, 0.46, 0.11, 0.06, -2.18);
    for (let s of [-1, 1]) {
      box(color, x + s * 0.823, 1.12, z - 0.29, 0.043, 0.48, 0.069);
      box(0xe2eef5, x + s * 0.66, 0.78, z + 2.18, 0.42, 0.1, 0.04);
      box(0x9f211c, x + s * 0.64, 0.79, z - 2.18, 0.51, 0.124, 0.05);
      obj(round, color, x + s * 0.96, 1, z + 0.76, 0.126, 0.072, 0.09);
      for (let t of [-1, 1]) {
        obj(
          tire,
          0x161719,
          x + s * 0.859,
          0.384,
          z + t * 1.39,
          0.336,
          0.217,
          0.336,
          0,
          0,
          Math.PI / 2,
        );
        obj(
          tire,
          0x92989b,
          x + s * 0.973,
          0.384,
          z + t * 1.39,
          0.21,
          0.023,
          0.21,
          0,
          0,
          Math.PI / 2,
        );
      }
    }
  }
  sedan(14.7, -21, 0x2a3438);
  sedan(20, tuning.carZ, 0x69737a);

  function coach(x, z) {
    const body = 0xe4e6e4,
      glass = 0x172833;
    obj(paint, body, x, 1.09, z, 2.38, 1.47, 10.6);
    obj(pane, glass, x, 2.42, z, 2.39, 1.22, 10.52);
    obj(paint, body, x, 3.14, z, 2.38, 0.22, 10.58);
    obj(paint, 0xb8c3c5, x, 3.31, z - 1, 1.78, 0.15, 4.1);
    obj(pane, glass, x, 1.88, z + 5.29, 2.24, 2.09, 0.09);
    for (let s of [-1, 1]) {
      for (let i = -4; i <= 4; i++)
        box(0x384856, x + s * 1.197, 2.4, z + i * 1.11, 0.02, 1.25, 0.048);
      for (let i = -3; i <= 3; i++)
        box(0xb5bfbe, x + s * 1.195, 1, z + i * 1.08, 0.018, 1.17, 0.014);
      for (let i of [-3.16, 3.24]) {
        obj(
          tire,
          0x1c2228,
          x + s * 1.11,
          0.54,
          z + i,
          0.5,
          0.29,
          0.5,
          0,
          0,
          Math.PI / 2,
        );
        obj(
          tire,
          0x889298,
          x + s * 1.267,
          0.54,
          z + i,
          0.31,
          0.02,
          0.31,
          0,
          0,
          Math.PI / 2,
        );
        obj(
          tire,
          0x42494d,
          x + s * 1.285,
          0.54,
          z + i,
          0.13,
          0.025,
          0.13,
          0,
          0,
          Math.PI / 2,
        );
      }
      box(0x266480, x + s * 1.2, 1.4, z, 0.03, 0.09, 10.58);
      box(0xbb3135, x + s * 0.98, 1.05, z - 5.31, 0.21, 0.75, 0.04);
      box(0xe5dfbe, x + s * 0.83, 0.65, z + 5.32, 0.51, 0.14, 0.05);
      box(glass, x + s * 1.34, 2.38, z + 4.95, 0.11, 0.39, 0.28);
      box(glass, x + s * 1.24, 2.61, z + 4.95, 0.32, 0.05, 0.07);
    }
  }
  coach(20.3, tuning.busZ);
  coach(-9, 28);
  for (let j = 0; j < 11; j++)
    box(0xf7f4e8, 19.25 + j * 0.59, 0.048, 21, 0.34, 0.016, 3.1);
  const pine = tuning.pineZ;
  obj(cyl, 0x563c32, 12, 2.45, pine, 0.29, 5, 0.29, 0, 0, 0.12);
  for (let k = 0; k < 14; k++) {
    const a = k * 2.4,
      d = 1 + (1.75 * (k % 5)) / 4,
      h = 4.2 + k * 0.17;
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
      obj(
        ball,
        [0x26452c, 0x395631, 0x526932][q % 3],
        11.85 + dx + Math.cos(angle) * 0.95,
        h + 0.2 * Math.sin(q),
        pine + dz + Math.sin(angle) * 0.86,
        0.92,
        0.37,
        0.81,
      );
    }
  }
  function pedestrian(x, z, i) {
    const angle = rand() * Math.PI * 2,
      h = 0.89 + rand() * 0.17,
      stride = rand() * 0.43;
    const shirt = [
      0x40556a, 0xeee6d9, 0x152035, 0x38373b, 0x6b7162, 0xc1afa1, 0x634740,
      0x31486b,
    ][i % 8];
    const leg = [0x2c2d30, 0x374b63, 0x383533][i % 3];
    function part(color, u, y, v, w, l, d, a = 0) {
      obj(
        round,
        color,
        x + h * (u * Math.cos(angle) + v * Math.sin(angle)),
        0.05 + y * h,
        z + h * (v * Math.cos(angle) - u * Math.sin(angle)),
        w * h,
        l * h,
        d * h,
        a,
        angle,
      );
    }
    for (let s of [-1, 1]) {
      part(
        leg,
        s * 0.102,
        0.455,
        s * stride * 0.36,
        0.094,
        0.455,
        0.099,
        s * stride,
      );
      part(
        0x242428,
        s * 0.102,
        0.064,
        s * stride * 0.74 + 0.035,
        0.096,
        0.064,
        0.165,
      );
      part(
        shirt,
        s * 0.218,
        1.09,
        -s * stride * 0.26,
        0.075,
        0.326,
        0.083,
        -s * stride,
      );
      part(0xb98869, s * 0.219, 0.8, -s * stride * 0.5, 0.054, 0.084, 0.059);
    }
    part(shirt, 0, 1.1, 0, 0.229, 0.382, 0.153);
    part(0xc69b81, 0, 1.567, 0, 0.117, 0.157, 0.129);
    part(0x29201c, 0, 1.633, -0.024, 0.13, 0.13, 0.13);
    if (i % 3 === 0) part(0x242327, 0, 1.113, -0.154, 0.183, 0.267, 0.094);
  }
  for (let i = 0; i < tuning.crowd; i++) {
    const x = rand() * 16 - 15,
      z = rand() * 55 - 28;
    if (Math.abs(z) < 3 && x < -8) continue;
    pedestrian(x, z, i);
  }
  for (let [g, arr] of batches) {
    const m = new T.InstancedMesh(
      g,
      g === metal
        ? new T.MeshStandardMaterial({
            ...surface("Metal009"),
            roughness: tuning.steelRough,
            metalness: tuning.steelMetal,
          })
        : g === paint || g === pane
          ? new T.MeshPhysicalMaterial({ roughness: 0.19, clearcoat: 0.85 })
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
