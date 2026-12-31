// Local coordinates inferred from the plaza, pool, crossing and campus junction.
export const pool = { x: 9, z: -24, width: 6.6, length: 15 };
export const posts = Array.from({ length: 12 }, (_, i) => [
  16.92,
  -45 - i * 1.07,
]);
export const lights = [
  [15.7, -38],
  [15.7, -55],
  [4, -52],
  [-9, -50],
  [30, -46],
  [30, -82],
  [5, -91],
];
export const pathTrees = [
  [-12, -38, 6.7],
  [-6, -45, 5.8],
  [6.8, -41, 5],
  [7, -49, 5.6],
  [7, -56, 6.2],
  [-12, -54, 6.7],
];

import * as T from "three";
import { surface } from "./surfaces.js";
export function gateway({ scene, box, obj, cyl, tree }) {
  function paving(x, z, w, l, height, color, key, repeat) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, l),
      new T.MeshStandardMaterial({
        ...surface(key, w / repeat, l / repeat),
        color,
        roughness: 0.94,
      }),
    );
    m.position.set(x, height, z);
    m.rotation.x = -Math.PI / 2;
    m.receiveShadow = true;
    scene.add(m);
  }
  const tile = "concrete_tiles",
    asphalt = "asphalt_02";
  // Keep the original road open past the edge of the square.
  paving(22, -85.75, 8, 108.5, 0.029, 0x9f999a, asphalt, 4);
  paving(0, -33.5, 36, 7, 0.049, 0xaaaeb1, tile, 3.5);
  paving(13, -48.5, 10, 23, 0.049, 0xaaaeb1, tile, 3.5);
  paving(2, -47.5, 5, 21, 0.054, 0xa96653, tile, 3.8);
  paving(6.25, -57.75, 13.5, 4.5, 0.056, 0xae7057, tile, 3.8);
  paving(-51, -65, 138, 10, 0.028, 0xa09d96, asphalt, 4);
  paving(-48, -58, 95, 3.96, 0.018, 0xad745b, tile, 3.4);
  paving(13, -105, 10, 70, 0.026, 0x95928e, asphalt, 4);
  paving(0, -105, 6, 70, 0.025, 0xb4b0a9, tile, 3.4);
  paving(30, -105, 8, 70, 0.021, 0x969696, asphalt, 4);
  for (let j = 0; j < 22; j++) {
    const z = -34 - j * 4.75;
    if (Math.abs(z + 65) > 6 && Math.abs(z + 51) > 3)
      box(0xe6e2d9, 22, 0.035, z, 0.13, 0.008, 2.15);
    if (Math.abs(z + 65) > 6) box(0xd79a34, 18.67, 0.036, z, 0.15, 0.007, 4.76);
    if (z < -70) box(0xf4e3d3, 13, 0.034, z, 0.14, 0.008, 2.3);
  }
  for (let i = 0; i < 18; i++)
    box(0xeee6d6, -2 - i * 6, 0.035, -65, 2.5, 0.006, 0.135);
  for (let i = 0; i < 11; i++) {
    box(0xf2eee3, 18.98 + i * 0.603, 0.04, -51, 0.355, 0.012, 3.38);
    box(0xf0ebdf, 12.87, 0.041, -60.83 - i * 0.83, 3.66, 0.014, 0.408);
  }
  box(0xf6f1e3, 22, 0.037, -48.52, 7.45, 0.01, 0.37);
  for (let i = 0; i < 27; i++) {
    const z = -32 - i;
    if (Math.abs(z + 51) > 2.2)
      box(0xb2aea8, 18, 0.105, z, 0.245, 0.152, 0.993);
    box(0x9e9b91, 26, 0.062, z, 0.23, 0.25, 0.989);
  }
  for (const [x, z] of posts) {
    obj(cyl, 0x333e46, x, 0.48, z, 0.085, 0.86, 0.085);
    for (const y of [0.649, 0.757])
      obj(cyl, 0xffbf44, x, y, z, 0.086, 0.049, 0.086);
  }
  for (const [x, z] of lights) {
    obj(cyl, 0x687279, x, 4.01, z, 0.105, 8, 0.105);
    obj(cyl, 0x4a535b, x, 0.321, z, 0.19, 0.59, 0.19);
    box(0x535e64, x, 7.89, z, 0.12, 0.084, 2.1);
    for (const side of [-1, 1]) {
      box(0x435158, x, 7.99, z + side * 0.775, 0.263, 0.135, 0.51);
      box(0xf0ede0, x, 7.91, z + side * 0.775, 0.24, 0.04, 0.48);
    }
  }
  for (let i = 0; i < 24; i++)
    box(0xecba54, 17.45, 0.064, -45.5 - i * 0.46, 0.311, 0.022, 0.448);
  for (let i = 0; i < 6; i++)
    box(0xebbf56, 17.36 - i * 0.48, 0.067, -51, 0.467, 0.016, 0.324);
  const { x, z, width: w, length: l } = pool;
  const water = new T.Mesh(
    new T.PlaneGeometry(w, l),
    new T.MeshStandardMaterial({
      color: 0x193332,
      roughness: 0.19,
      metalness: 0.38,
      envMapIntensity: 0.48,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(x, 0.089, z);
  water.receiveShadow = true;
  scene.add(water);
  for (const side of [-1, 1]) {
    box(0x64635f, x + (side * w) / 2, 0.088, z, 0.196, 0.083, l + 0.19);
    box(0x64635f, x, 0.088, z + (side * l) / 2, w, 0.083, 0.196);
  }
  // A few clusters mark the back of the lawn, not a continuous wall of trees.
  for (const [x, z, h] of pathTrees) tree(x, z, h);
  for (let i = 0; i < 16; i++) {
    const z = -76 - i * 3.94;
    tree(5.6, z, 6 + Math.sin(i * 1.56) * 2, i % 4);
    if (i % 2 === 0) tree(37, z, 8 + Math.sin(i * 1.87) * 3);
  }
  for (let i = 0; i < 11; i++)
    tree(-22 - i * 4, -51, 6 + 3 * Math.cos(i * 2.7));
  // Tree rows stop at the asphalt. The distant return road is screened by planting.
  for (let i = 0; i < 16; i++)
    tree(-32 + i * 5.4, -148 + 3 * Math.sin(i), 9 + 2 * Math.sin(i * 2.7));
  for (let j = 0; j < 7; j++) {
    const z = -76 - j * 9.1;
    for (const x of [7.85, 34.12]) {
      box(0xaca99e, x, 0.023, z, 0.21, 0.185, 9.08);
      if (j % 2 === 0) {
        obj(cyl, 0x5c6264, x, 3.48, z, 0.108, 7, 0.108);
        box(0x5c6264, x, 6.918, z, 0.182, 0.13, 1.42);
      }
    }
  }
  for (let i = 0; i < 14; i++) {
    const z = -75 - i * 4.48;
    box(0xf5e8da, 30, 0.037, z, 0.132, 0.009, 1.89);
    box(0xe5a544, 26, 0.034, z, 0.143, 0.006, 4.49);
  }
  // Dashed turning guides and a rounded grass corner at the junction.
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI) / 18;
    box(
      0xf9f5d9,
      13 + 9 * Math.cos(a),
      0.038,
      -56 - 9 * Math.sin(a),
      0.131,
      0.007,
      0.87,
      a,
    );
  }
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI) / 14;
    box(
      0xeadaa7,
      12 + 6 * Math.cos(a),
      0.035,
      -54 - 6 * Math.sin(a),
      0.165,
      0.007,
      1.35,
      a,
    );
  }
  for (let n = 0; n < 3; n++) {
    const x = -19 + n * 7;
    box(0xabaa9d, x, 0.218, -72, 5.92, 0.31, 0.32);
  }

  for (const z of [-43, -52]) {
    box(0x7c8281, -3, 0.62, z, 0.08, 1.3, 0.08);
    box(0xeceae5, -3, 1.25, z, 0.11, 0.46, 1.53);
    box(0x32604b, -3, 1.448, z, 0.124, 0.07, 1.54);
  }
}
