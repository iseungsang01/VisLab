import { grounds } from "./grounds.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const params = new URLSearchParams(location.search),
  $ = (id) => document.getElementById(id);
const capture = params.has("capture");
const assets = location.pathname.includes("/offline/")
  ? "../trials/"
  : "trials/";
function grain(seed, spread) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d"),
    img = ctx.createImageData(512, 512);
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const layers = [4, 16, 64, 128, 256, 512].map((n) => [
    n,
    Float32Array.from({ length: n * n }, () => rand() - 0.5),
  ]);
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      let v = 0;
      for (const [n, field] of layers) {
        const u = (x * n) / 512,
          w = (y * n) / 512,
          a = Math.floor(u),
          b = Math.floor(w),
          dx = u - a,
          dy = w - b;
        const row = (j) =>
          field[(j % n) * n + a] * (1 - dx) +
          field[(j % n) * n + ((a + 1) % n)] * dx;
        v += (row(b) * (1 - dy) + row(b + 1) * dy) * (n === 512 ? 1.6 : 0.62);
      }
      const i = 4 * (x + y * 512),
        value = 207 + v * spread;
      img.data.set([value, value, value, 255], i);
    }
  ctx.putImageData(img, 0, 0);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function stonework(add, stage) {
  let seed = 31;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const parts = [];
  const ry = (y) =>
    (stage === 2
      ? 0.165 -
        0.005 * Math.exp(-(((y - 0.6) / 0.087) ** 2)) +
        0.003 * Math.exp(-(((y - 0.4) / 0.087) ** 2))
      : 0.154) +
    ((stage === 2 ? 0.104 : 0.114) *
      (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, (0.77 - y) / 0.73))))) /
      2;
  function block(x, y, z, w, h, d, angle) {
    const g = new RoundedBoxGeometry(w, h, d, 1, 0.002);
    const p = g.attributes.position;
    const c = new T.Color().setHSL(
      0.08 + 0.038 * rand(),
      0.16 + 0.22 * rand(),
      0.48 + 0.31 * rand(),
    );
    const colors = [];
    for (let i = 0; i < p.count; i++) {
      const f = 0.94 + 0.105 * rand();
      colors.push(c.r * f, c.g * f, c.b * f);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.rotateY(angle);
    g.translate(x, y, z);
    parts.push(g);
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.11;
    for (const side of [-1, 1])
      block(
        x * Math.cos(0.41) + side * 0.214 * Math.sin(0.41),
        0.022,
        side * 0.214 * Math.cos(0.41) - x * Math.sin(0.41),
        0.1095,
        0.043,
        0.12,
        0.41,
      );
  }
  for (let j = -1; j <= 1; j++)
    for (const s of [-1, 1]) {
      const x = s * 0.214,
        z = j * 0.102;
      block(
        x * Math.cos(0.41) + z * Math.sin(0.41),
        0.022,
        z * Math.cos(0.41) - x * Math.sin(0.41),
        0.119,
        0.043,
        0.102,
        0.41,
      );
    }
  const dy = 0.86 / 27;
  for (let j = 0; j < 27; j++) {
    const y = 0.043 + j * dy,
      r = ry(y),
      n = Math.round((2 * Math.PI * r) / 0.078);
    const gap =
      j >= (stage === 2 ? 12 : 13) && j <= (stage === 2 ? 14 : 15) ? 0.64 : 0;
    const offset = gap ? (stage === 2 ? 0.8 : 0.92) + gap / 2 : rand() * 0.4;
    const span = (Math.PI * 2 - gap) / n;
    const edges = Array.from(
      { length: n + 1 },
      (_, i) =>
        offset + span * (i + (i === 0 || i === n ? 0 : (rand() - 0.5) * 0.36)),
    );
    for (let k = 0; k < n; k++) {
      const a = edges[k],
        b = edges[k + 1],
        w = r * (b - a),
        h = dy - 0.00065,
        d = 0.063;
      const g = new RoundedBoxGeometry(w - 0.0009, h, d, 1, 0.0018);
      const p = g.attributes.position;
      const c = new T.Color().setHSL(
        0.075 + rand() * 0.046,
        0.15 + rand() * 0.25,
        0.47 + 0.302 * rand(),
      );
      const colors = [],
        dr = (rand() - 0.5) * 0.006;
      for (let i = 0; i < p.count; i++) {
        const theta = (a + b) / 2 + p.getX(i) / r;
        const height = y + dy / 2 + p.getY(i);
        const rad =
          ry(height) +
          p.getZ(i) -
          d / 2 +
          dr +
          0.001 * Math.sin(theta * 162 + height * 126);
        p.setXYZ(i, rad * Math.sin(theta), height, rad * Math.cos(theta));
        const f =
          (0.88 + 0.18 * Math.sin(theta * 65 + height * 110)) *
          (stage === 2 &&
          p.getZ(i) * Math.cos(theta) + p.getX(i) * Math.sin(theta) <
            ry(height) - 0.008
            ? 0.17
            : 1);
        colors.push(c.r * f, c.g * f, c.b * f);
      }
      g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      g.computeVertexNormals();
      parts.push(g);
    }
  }
  for (let layer = 0; layer < 2; layer++)
    for (let s of [-1, 1]) {
      const a = (stage === 2 ? -0.61 : 0.61) + (layer * Math.PI) / 2;
      block(
        s * 0.128 * Math.sin(a),
        0.919 + layer * 0.031,
        s * 0.128 * Math.cos(a),
        0.351,
        0.032,
        0.048,
        a,
      );
      block(
        s * 0.124 * Math.cos(a),
        0.919 + layer * 0.031,
        -s * 0.124 * Math.sin(a),
        0.042,
        0.032,
        0.205,
        a,
      );
    }
  const geo = mergeGeometries(parts);
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
  });
  if (stage === 2) {
    const tex = grain(83, 97);
    material.map = tex;
    material.bumpMap = tex;
    material.bumpScale = 0.0031;
    const pos = geo.attributes.position;
    for (let j = 0; j < pos.count; j++)
      geo.attributes.uv.setXY(
        j,
        3 * (pos.getX(j) + pos.getZ(j) * 0.77),
        pos.getY(j) * 3,
      );
    const dark = new T.MeshStandardMaterial({ color: 0x251d13 });
    const frame = new T.MeshStandardMaterial({
      color: 0xb39967,
      map: tex,
      bumpMap: tex,
      bumpScale: 0.0013,
    });
    const angle = 0.8;
    for (const [u, y, r, w, h, d, m] of [
      [0, 0.474, 0.086, 0.148, 0.122, 0.01, dark],
      [-0.056, 0.474, 0.151, 0.018, 0.105, 0.106, frame],
      [0.056, 0.474, 0.151, 0.018, 0.105, 0.106, frame],
      [0, 0.528, 0.158, 0.138, 0.017, 0.088, frame],
    ]) {
      const x = u * Math.cos(angle) + r * Math.sin(angle),
        z = r * Math.cos(angle) - u * Math.sin(angle);
      add(new T.BoxGeometry(w, h, d), x, y, z, m).rotation.y = angle;
    }
  }
  add(geo, 0, 0, 0, material);
}
function measure(scene, group, floor, camera, renderer) {
  const old = scene.background;
  const mask = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide });
  scene.overrideMaterial = mask;
  scene.background = new T.Color(0);
  floor.visible = false;
  const w = renderer.domElement.width,
    h = renderer.domElement.height;
  renderer.render(scene, camera);
  const gl = renderer.getContext(),
    pixels = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  const rows = [];
  for (let y = 0; y < h; y++) {
    let lo = w,
      hi = -1;
    for (let x = 0; x < w; x++)
      if (pixels[4 * (y * w + x)] > 127) {
        lo = Math.min(lo, x);
        hi = x;
      }
    if (hi >= lo) rows.push([y, hi - lo + 1]);
  }
  const height = rows.at(-1)[0] - rows[0][0] + 1;
  const ratios = [0.4, 0.6, 0.8].map(
    (t) =>
      +(
        rows.find(
          (row) => row[0] >= rows[0][0] + Math.round(t * (height - 1)),
        )[1] / height
      ).toFixed(3),
  );
  scene.overrideMaterial = null;
  scene.background = old;
  floor.visible = true;
  mask.dispose();
  return ratios;
}

function model(stage, refresh) {
  const group = new T.Group();
  const scene = new T.Scene();
  scene.add(group);
  scene.background = new T.Color(0x96bde4);
  const hemi = new T.HemisphereLight(0xfffaff, 0xd4c6aa, 1.63);
  const sun = new T.DirectionalLight(0xfff2d8, 2.56);
  sun.position.set(-5, 7, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -2,
    right: 2,
    top: 2,
    bottom: -2,
    near: 0.5,
    far: 25,
  });
  sun.shadow.normalBias = 0.001;
  sun.shadow.bias = -0.00012;
  scene.add(hemi, sun);
  const mat = new T.MeshStandardMaterial({
    color: 0xbba783,
    roughness: 0.96,
  });
  function add(g, x = 0, y = 0, z = 0, m = mat) {
    const part = new T.Mesh(g, m);
    part.position.set(x, y, z);
    part.castShadow = part.receiveShadow = true;
    group.add(part);
    return part;
  }
  const floor = new T.Mesh(
    new T.PlaneGeometry(80, 80),
    new T.MeshStandardMaterial({ color: 0xbfa98a }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  if (stage === 2) {
    const dirt = grain(170, 98);
    dirt.repeat.set(135, 135);
    floor.material.map = dirt;
    floor.material.bumpMap = dirt;
    floor.material.bumpScale = 0.00086;
  }
  if (stage > 0) stonework(add, stage);
  else {
    add(new T.BoxGeometry(0.535, 0.043, 0.535), 0, 0.0215, 0).rotation.y = 0.41;
    add(new T.CylinderGeometry(0.162, 0.266, 0.86, 48), 0, 0.473);
    add(new T.BoxGeometry(0.328, 0.074, 0.328), 0, 0.94, 0).rotation.y = 0.61;
  }
  const park = stage === 2 ? grounds(scene, floor, sun, hemi, refresh) : null;
  return { scene, group, floor, park, sun, hemi };
}
function setup(holder, stage) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const canvas = renderer.domElement;
  holder.append(canvas);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const { scene, group, floor, park, sun, hemi } = model(stage, draw);
  const camera = new T.PerspectiveCamera(24, 1, 0.01, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = 0.19;
  controls.maxPolarAngle = Math.PI * 0.54;
  controls.target.set(0, 0.53, 0);
  camera.position.set(0, 0.21, 3.04);
  controls.update();
  controls.saveState();
  function draw() {
    const w = holder.clientWidth,
      h = holder.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, 2);
    if (
      canvas.width !== Math.round(w * ratio) ||
      canvas.height !== Math.round(h * ratio)
    )
      renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    camera.aspect = w / h;
    camera.fov = T.MathUtils.radToDeg(
      2 *
        Math.atan(
          Math.tan(T.MathUtils.degToRad(12)) *
            Math.max(1, 0.652 / camera.aspect),
        ),
    );
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  return {
    ready: park?.userData.ready,
    draw,
    controls,
    camera,
    ratios() {
      const fog = scene.fog;
      if (park) park.visible = false;
      scene.fog = null;
      const ratios = measure(scene, group, floor, camera, renderer);
      scene.fog = fog;
      if (park) park.visible = true;
      return ratios;
    },
  };
}
if (capture) {
  document.body.className = "capture";
  document.body.style.height = "100vh";
} else {
  $("photo").src = assets + "tower.jpg";
  if (assets.startsWith("..")) $("back").href = "../skill.html";
}
const active = setup(
  capture ? document.body : $("right"),
  capture ? Number(params.get("stage") ?? 2) : 2,
);
window.__worldTaste = { ready: active.ready };
let first = null;
function sync() {
  if (first && !$("left").hidden) {
    first.camera.position.copy(active.camera.position);
    first.camera.quaternion.copy(active.camera.quaternion);
    first.draw();
  }
  active.draw();
}
active.controls.addEventListener("change", sync);
$("home").onclick = () => {
  active.controls.reset();
  sync();
};
$("other").onclick = () => {
  active.controls.reset();
  active.camera.position.set(3.04, 0.21, 0);
  active.controls.update();
  sync();
};
$("compare").onclick = () => {
  const open = $("left").hidden;
  $("left").hidden = !open;
  $("ref").hidden = open;
  $("compare").setAttribute("aria-pressed", open);
  $("compare").textContent = open ? "참고 사진 보기" : "첫 모델 보기";
  $("caption").textContent = open ? "첫 모델" : "참고 사진";
  if (!first) {
    first = setup($("left"), 0);
    first.controls.enabled = false;
  }
  sync();
};
if (params.has("side")) $("other").click();
sync();
if (capture) {
  window.ratios = active.ratios();
  sync();
}
window.onresize = sync;
