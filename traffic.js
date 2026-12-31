// Cross sections in metres: height, half-width, rear and front extents, corner radius, crown.
import * as T from "three";
function shell(rows) {
  const pts = [],
    idx = [],
    n = 64;
  for (const [y, w, rear, front, r, bow = 0] of rows) {
    for (let corner = 0; corner < 4; corner++) {
      const sx = corner < 2 ? 1 : -1,
        sz = corner === 0 || corner === 3 ? 1 : -1;
      for (let j = 0; j < 16; j++) {
        const a = ((corner + j / 15) * Math.PI) / 2;
        const x = sx * (w - r) + r * Math.sin(a);
        pts.push(
          x,
          y,
          (sz > 0 ? front : rear) -
            sz * r +
            r * Math.cos(a) -
            sz * bow * (x / w) ** 2,
        );
      }
    }
  }
  for (let row = 1; row < rows.length; row++)
    for (let i = 0; i < n; i++) {
      const a = (row - 1) * n + i,
        b = (row - 1) * n + ((i + 1) % n);
      idx.push(a, b, a + n, b, b + n, a + n);
    }
  const top = (rows.length - 1) * n;
  for (let j = 1; j < n - 1; j++)
    idx.push(0, j + 1, j, top, top + j, top + j + 1);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function traffic({ scene, obj, box, paint, pane, round, tire, tuning }) {
  const finishes = new Map();
  const body = (material, rows) => {
    const shape = shell(rows);
    finishes.set(shape, material);
    return shape;
  };
  const sedan = body(paint, [
    [0.18, 0.76, -2.17, 2.19, 0.29, 0.07],
    [0.22, 0.87, -2.26, 2.28, 0.33, 0.08],
    [0.34, 0.906, -2.31, 2.32, 0.31, 0.07],
    [0.59, 0.916, -2.32, 2.335, 0.31, 0.075],
    [0.68, 0.91, -2.31, 2.31, 0.33, 0.09],
    [0.729, 0.901, -2.29, 2.25, 0.33, 0.11],
    [0.81, 0.874, -2.25, 1.88, 0.34, 0.1],
    [0.878, 0.857, -2.15, 1.34, 0.36, 0.08],
    [0.938, 0.82, -1.99, 1.12, 0.36, 0.08],
    [0.961, 0.78, -1.91, 1.06, 0.31, 0.064],
  ]);
  const cabin = body(pane, [
    [0.879, 0.839, -2.01, 1.28, 0.35, 0.11],
    [0.953, 0.819, -1.92, 1.16, 0.31, 0.09],
    [1.12, 0.765, -1.524, 0.848, 0.245, 0.088],
    [1.31, 0.687, -1.07, 0.485, 0.206, 0.075],
    [1.38, 0.634, -0.835, 0.342, 0.171, 0.061],
    [1.399, 0.585, -0.7, 0.287, 0.138, 0.056],
  ]);
  const roof = body(paint, [
    [1.35, 0.661, -0.99, 0.423, 0.17, 0.072],
    [1.389, 0.639, -0.854, 0.357, 0.18, 0.055],
    [1.423, 0.577, -0.707, 0.262, 0.185, 0.06],
    [1.438, 0.425, -0.521, 0.16, 0.146, 0.042],
  ]);
  const lower = body(paint, [
    [0.24, 1.025, -4.23, 4.215, 0.29, 0.04],
    [0.32, 1.117, -4.275, 4.268, 0.27, 0.04],
    [0.62, 1.133, -4.29, 4.29, 0.263, 0.035],
    [1.035, 1.144, -4.29, 4.31, 0.27, 0.055],
    [1.292, 1.141, -4.29, 4.32, 0.27, 0.054],
  ]);
  const glass = body(pane, [
    [1.284, 1.141, -4.29, 4.32, 0.27, 0.054],
    [1.39, 1.145, -4.29, 4.325, 0.27, 0.054],
    [2.54, 1.134, -4.278, 4.253, 0.285, 0.045],
    [2.75, 1.121, -4.264, 4.226, 0.3, 0.037],
    [2.793, 1.1, -4.246, 4.21, 0.317, 0.041],
  ]);
  const cap = body(paint, [
    [2.79, 1.106, -4.252, 4.212, 0.32, 0.04],
    [2.864, 1.096, -4.246, 4.207, 0.31, 0.039],
    [3.033, 1.05, -4.18, 4.139, 0.357, 0.04],
    [3.141, 0.965, -4.06, 4.016, 0.364, 0.052],
    [3.194, 0.841, -3.9, 3.894, 0.392, 0.045],
    [3.203, 0.695, -3.808, 3.637, 0.31, 0.04],
  ]);
  const rim = new T.TorusGeometry(0.92, 0.105, 8, 40, Math.PI);
  const amber = 0xf7a536,
    black = 0x131920,
    chrome = 0xabb4b9;
  function wheel(x, z, s, r, bus) {
    const y = r + 0.04;
    function disk(color, offset, radius, width) {
      obj(
        tire,
        color,
        x + s * offset * r,
        y,
        z,
        r * radius,
        r * width,
        r * radius,
        0,
        0,
        Math.PI / 2,
      );
    }
    disk(0x151719, -0.238, 1, 0.54);
    disk(0x303237, 0.041, 0.803, 0.05);
    disk(chrome, 0.071, 0.672, 0.043);
    disk(black, 0.1, 0.562, 0.03);
    disk(chrome, 0.125, bus ? 0.347 : 0.223, 0.05);
    disk(0x555c60, 0.158, 0.118, 0.04);
    obj(
      rim,
      0x252629,
      x + s * 0.01,
      y,
      z,
      r * 1.085,
      r * 1.085,
      r * 0.65,
      0,
      Math.PI / 2,
    );
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        d = r * (bus ? 0.482 : 0.388);
      obj(
        paint,
        chrome,
        x + s * 0.119 * r,
        y + d * Math.cos(a),
        z + d * Math.sin(a),
        r * 0.05,
        r * (bus ? 0.26 : 0.49),
        r * 0.095,
        a,
      );
    }
  }
  function beam(g, c, a, b, w, d = w) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      dir = end.clone().sub(start);
    const rot = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        dir.clone().normalize(),
      ),
    );
    obj(
      g,
      c,
      ...start.lerp(end, 0.5).toArray(),
      w,
      dir.length(),
      d,
      rot.x,
      rot.y,
      rot.z,
    );
  }
  function car(x, z, color) {
    for (const g of [sedan, cabin, roof])
      obj(g, g === cabin ? 0x101c25 : color, x, 0, z, 1, 1, 1);
    for (const s of [-1, 1]) {
      for (const axle of [-1.362, 1.363])
        wheel(x + s * 0.929, z + axle, s, 0.341, false);
      const point = (u, v, w) => [x + s * u, v, z + w];
      beam(
        paint,
        color,
        point(0.795, 0.94, 1.014),
        point(0.624, 1.354, 0.251),
        0.054,
        0.057,
      );
      beam(
        paint,
        color,
        point(0.798, 0.973, -1.627),
        point(0.638, 1.314, -0.796),
        0.096,
        0.084,
      );
      beam(
        pane,
        black,
        point(0.826, 0.932, -0.22),
        point(0.664, 1.363, -0.339),
        0.047,
        0.099,
      );
      beam(
        paint,
        chrome,
        point(0.838, 0.927, 1.001),
        point(0.837, 0.963, -1.538),
        0.019,
      );
      obj(round, color, ...point(0.93, 1.023, 0.772), 0.131, 0.067, 0.097);
      obj(round, black, ...point(0.912, 0.986, 0.773), 0.135, 0.044, 0.083);
      for (const d of [0.017, -0.934]) {
        obj(paint, color, ...point(0.876, 0.821, d), 0.034, 0.034, 0.174);
        beam(
          pane,
          0x42464d,
          point(0.916, 0.34, d - 0.189),
          point(0.919, 0.72, d - 0.178),
          0.008,
          0.009,
        );
      }
      beam(
        pane,
        0x131b24,
        point(0.446, 0.627, 2.321),
        point(0.834, 0.692, 2.101),
        0.087,
        0.076,
      );
      beam(
        paint,
        0xf3fdff,
        point(0.462, 0.66, 2.348),
        point(0.834, 0.721, 2.122),
        0.033,
        0.058,
      );
      beam(
        paint,
        0xb91016,
        point(0.467, 0.743, -2.28),
        point(0.881, 0.803, -2.012),
        0.077,
        0.062,
      );
      beam(
        pane,
        black,
        point(0.483, 0.259, 2.298),
        point(0.799, 0.347, 2.177),
        0.072,
        0.061,
      );
    }
    obj(pane, black, x, 0.456, z + 2.313, 1.148, 0.284, 0.054);
    for (let i = 0; i < 6; i++)
      box(
        0x343c42,
        x,
        0.31 + i * 0.055,
        z + 2.347,
        1.104 - i * 0.032,
        0.012,
        0.01,
      );
    box(0xd8dfdf, x, 0.456, z + 2.36, 0.487, 0.126, 0.028);
    box(0xda2424, x, 0.735, z - 2.291, 1.13, 0.032, 0.039);
    box(0xd4d8da, x, 0.497, z - 2.328, 0.484, 0.12, 0.024);
  }

  function bus(x, z) {
    const green = 0x329229;
    for (const g of [lower, glass, cap])
      obj(g, g === glass ? 0x17252a : green, x, 0, z, 1, 1, 1);
    obj(paint, green, x, 3.2, z - 0.796, 1.87, 0.186, 4.68);
    obj(paint, black, x, 2.976, z + 4.174, 0.74, 0.055, 0.04);
    obj(paint, 0x2a3036, x, 0.433, z + 4.268, 2.06, 0.373, 0.088);
    obj(pane, 0x13191c, x, 2.593, z + 4.255, 1.822, 0.366, 0.06, -0.068);
    obj(paint, amber, x, 0.392, z + 4.327, 0.393, 0.201, 0.031);
    for (let i = 0; i < 5; i++)
      box(0x13181c, x, 0.527 + i * 0.035, z + 4.317, 1.115, 0.021, 0.02);
    for (const side of [-1, 1]) {
      const p = (u, y, v) => [x + side * u, y, z + v];
      wheel(x + side * 1.15, z - 2.48, side, 0.417, true);
      wheel(x + side * 1.15, z + 2.081, side, 0.417, true);
      box(0x285432, ...p(1.145, 1.269, 0), 0.022, 0.066, 7.95);
      box(0x234a34, ...p(1.146, 0.716, -3.548), 0.022, 0.516, 0.632);
      for (let j = 0; j < 11; j++)
        box(
          0x428638,
          ...p(1.163, 0.491 + j * 0.044, -3.548),
          0.019,
          0.018,
          0.63,
        );
      for (let j = -3; j <= 3; j++)
        box(black, ...p(1.143, 2.007, j * 1.091), 0.039, 1.462, 0.069);
      box(0xe2eadd, ...p(1.115, 2.821, 0), 0.028, 0.062, 7.93);
      box(0x394046, ...p(1.14, 0.29, 0), 0.029, 0.104, 7.93);
      for (let j = 0; j < 5; j++)
        box(amber, ...p(1.155, 0.534, -3.748 + j * 1.869), 0.022, 0.061, 0.12);
      for (let j = 0; j < 7; j++)
        box(
          0x20292d,
          ...p(1.145, 2.922, -3.18 + 0.124 * j),
          0.025,
          0.132,
          0.07,
        );
      if (side < 0)
        for (const d of [3.397, -0.65]) {
          obj(pane, black, ...p(1.15, 1.47, d), 0.043, 2.385, 1.17);
          for (const k of [-1, 1])
            obj(
              pane,
              0x32454a,
              ...p(1.177, 1.525, d + k * 0.285),
              0.02,
              2.13,
              0.506,
            );
          box(amber, ...p(1.196, 1.137, d), 0.03, 0.056, 1.125);
        }
      beam(
        paint,
        black,
        p(0.49, 0.655, 4.318),
        p(1.055, 0.95, 4.225),
        0.15,
        0.118,
      );
      beam(
        paint,
        0x343940,
        p(0.665, 0.493, 4.289),
        p(0.999, 0.678, 4.244),
        0.271,
        0.119,
      );
      for (const [u, y, r] of [
        [0.806, 0.593, 0.066],
        [0.927, 0.651, 0.046],
        [0.851, 0.339, 0.043],
      ]) {
        obj(
          tire,
          0x161b1c,
          ...p(u, y, 4.336),
          r * 1.33,
          0.04,
          r * 1.33,
          Math.PI / 2,
        );
        obj(tire, 0xf4f8ed, ...p(u, y, 4.361), r, 0.024, r, Math.PI / 2);
      }
      beam(paint, black, p(0.55, 1.159, 4.349), p(0.31, 1.559, 4.354), 0.034);
      beam(paint, black, p(0.117, 1.761, 4.348), p(0.704, 1.215, 4.343), 0.028);
      beam(paint, black, p(0.948, 2.366, 4.15), p(1.292, 2.388, 4.195), 0.049);
      obj(paint, black, ...p(1.282, 2.124, 4.194), 0.14, 0.54, 0.181);
      obj(paint, 0xab2925, ...p(0.953, 0.877, -4.265), 0.139, 0.642, 0.063);
    }
    // A locally drawn route display keeps reference photographs out of the distribution.
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 112;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#101710";
    ctx.fillRect(0, 0, 512, 112);
    ctx.fillStyle = "#fff59b";
    ctx.font = "bold 108px monospace";
    ctx.textAlign = "center";
    for (let i = 0; i < 4; i++) ctx.fillText("5511"[i], 97 + i * 106, 94);
    function lettering(text, color, size, w, h, x0, y0, z0, angle) {
      const label = document.createElement("canvas");
      label.width = 512;
      label.height = 96;
      const pen = label.getContext("2d");
      pen.font = "bold " + size + "px sans-serif";
      pen.fillStyle = color;
      pen.textAlign = "center";
      pen.fillText(text, 256, 78);
      const texture = new T.CanvasTexture(label);
      texture.colorSpace = T.SRGBColorSpace;
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      m.position.set(x0, y0, z0);
      m.rotation.y = angle;
      scene.add(m);
    }
    lettering(
      "한 남 여 객",
      "#ebf7e3",
      72,
      0.852,
      0.155,
      x,
      0.884,
      z + 4.326,
      0,
    );
    lettering(
      "5511",
      "#e4f8df",
      88,
      2.67,
      0.448,
      x + 1.175,
      0.875,
      z - 0.13,
      Math.PI / 2,
    );
    lettering(
      "서울대학교   ·   중앙대",
      "#effcdb",
      57,
      2.24,
      0.308,
      x + 1.176,
      0.529,
      z - 0.13,
      Math.PI / 2,
    );
    lettering(
      "EV",
      "#fafbff",
      78,
      1.115,
      0.244,
      x + 1.11,
      2.974,
      z + 2.929,
      Math.PI / 2,
    );
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const sign = new T.Mesh(
      new T.PlaneGeometry(1.533, 0.306),
      new T.MeshBasicMaterial({ map, toneMapped: false }),
    );
    sign.position.set(x, 2.596, z + 4.297);
    scene.add(sign);
  }
  for (const [x, z, color] of [...vehicles(tuning), ...parking]) {
    if (color) car(x, z, color);
    else bus(x, z);
  }
  return finishes;
}

// Render, ground contact and walking collisions share these lane centres.
export const parking = [
  [-17.8, -82, 0x536476],
  [-14.7, -82, 0xb3bcc2],
  [-8.7, -82, 0x323839],
  [-15.2, -94, 0x884c46],
  [-9, -94, 0xcacaca],
  [-6, -94, 0x67676c],
];
export function vehicles(tuning) {
  return [
    [20.3, tuning.busZ, null],
    [20, tuning.carZ, 0x47525c],
    [20, -22, 0xc0bdb8],
  ];
}
