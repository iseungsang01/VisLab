import clock from "./skills/vislab-modeling/assets/clock.json";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { OBJExporter } from "three/addons/exporters/OBJExporter.js";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
const $ = (id) => document.getElementById(id),
  V = $("view"),
  renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
const canvas = renderer.domElement;
V.append(canvas);
const scene = new T.Scene(),
  root = new T.Group(),
  cam = new T.PerspectiveCamera(37, 1, 0.01, 2000);
const orbit = new OrbitControls(cam, canvas),
  gizmo = new TransformControls(cam, canvas),
  helper = gizmo.getHelper();
const grid = new T.GridHelper(32, 64, 0x8d9cac, 0x535e6b),
  sun = new T.DirectionalLight(0xfff1d5, 3.4);
sun.position.set(4, 8, 5);
scene.add(
  root,
  grid,
  sun,
  helper,
  new T.HemisphereLight(0xffffff, 0xaab8cf, 0.65),
);
const pm = new T.PMREMGenerator(renderer),
  room = new RoomEnvironment();
scene.environment = pm.fromScene(room, 0.05).texture;
scene.environmentIntensity = 0.72;
room.dispose();
pm.dispose();
scene.background = new T.Color("#353d47");
renderer.toneMapping = T.ACESFilmicToneMapping;
gizmo.setSize(0.74);
let pending = false,
  sel = -1,
  history = [],
  future = [],
  models = [],
  assets = new Map(),
  wire = false,
  snap = false,
  start,
  drag = false;
function paint() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      renderer.render(scene, cam);
    });
  }
}
function size() {
  const w = V.clientWidth,
    h = V.clientHeight;
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(w, h);
  paint();
}
new ResizeObserver(size).observe(V);
orbit.addEventListener("change", paint);
gizmo.addEventListener("change", paint);
const names = {
  box: "육면체",
  sphere: "구",
  cylinder: "원기둥",
  cone: "원뿔",
  torus: "도넛",
  plane: "평면",
};

const vec = (a, b, c) => new T.Vector3(a, b, c),
  deg = 180 / Math.PI;
const item = (
  type,
  name,
  color,
  pos = [0, 0.5, 0],
  scale = [1, 1, 1],
  rot = [0, 0, 0],
  extra = {},
) => ({
  type,
  name,
  color,
  pos,
  scale,
  rot,
  metal: 0.14,
  rough: 0.35,
  ...extra,
});
const make = ({
  type,
  points,
  vertices,
  normals,
  depth = 0.45,
  segments = 48,
  top = 0.5,
}) => {
  switch (type) {
    case "solid": {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
      return g;
    }
    case "box":
      return new T.BoxGeometry();
    case "plane":
      return new T.PlaneGeometry();
    case "sphere":
      return new T.SphereGeometry(0.5, segments, 32);
    case "cylinder":
      return new T.CylinderGeometry(top, 0.5, 1, segments);
    case "cone":
      return new T.ConeGeometry(0.5, 1, segments);
    case "torus":
      return new T.TorusGeometry(0.39, 0.11, 20, segments);
    case "lathe":
      return new T.LatheGeometry(
        points.map((p) => new T.Vector2(...p)),
        segments,
      ).center();
    case "extrude":
      return new T.ExtrudeGeometry(
        new T.Shape(points.map((p) => new T.Vector2(...p))),
        { depth, bevelEnabled: false },
      ).center();
    default:
      throw Error("지원하지 않는 도형");
  }
};
function applyTransform(o, m) {
  o.name = m.name;
  o.position.fromArray(m.pos);
  o.rotation.set(...m.rot.map((n) => n / deg));
  o.scale.fromArray(m.scale);
}
function material(o, m) {
  o.traverse((n) => {
    if (n.isMesh)
      for (const a of [].concat(n.material)) {
        if (m.color) {
          a.color.set(m.color);
          a.metalness = m.metal;
          a.roughness = m.rough;
        }
        a.wireframe = wire;
      }
  });
}
function create(m) {
  const o = m.asset
    ? assets.get(m.asset).obj.clone()
    : new T.Mesh(make(m), new T.MeshStandardMaterial({ side: T.DoubleSide }));
  if (m.asset)
    o.traverse((n) => {
      if (n.isMesh)
        n.material = Array.isArray(n.material)
          ? n.material.map((a) => a.clone())
          : n.material.clone();
    });
  applyTransform(o, m);
  material(o, m);
  return o;
}
function dispose(o, shared) {
  o.traverse((n) => {
    if (n.isMesh) {
      if (!shared) n.geometry.dispose();
      [].concat(n.material).forEach((m) => m.dispose());
    }
  });
}
function rebuild() {
  const next = models.map(create);
  gizmo.detach();
  root.children.forEach((o) => dispose(o, o.isGroup || o.userData.imported));
  root.clear();
  next.forEach((o, i) => {
    o.userData.imported = !!models[i].asset;
    root.add(o);
  });
  select(sel);
}
const state = () =>
  structuredClone({
    models,
    sel,
    bg: $("bg").value,
    power: $("power").value,
    scheme: $("scheme").selectedIndex,
    exp: $("exp").value,
  });
function mark() {
  history.push(state());
  if (history.length > 50) history.shift();
  future = [];
  buttons();
}
function buttons() {
  $("undo").disabled = !history.length;
  $("redo").disabled = !future.length;
}
function restore(s) {
  models = s.models;
  sel = s.sel;
  $("bg").value = s.bg;
  $("power").value = s.power;
  $("scheme").selectedIndex = s.scheme ?? 0;
  $("exp").value = s.exp ?? 1;
  lighting();
  grade();
  rebuild();
}
function move(a, b) {
  if (a.length) {
    b.push(state());
    restore(a.pop());
    buttons();
  }
}
$("undo").onclick = () => move(history, future);
$("redo").onclick = () => move(future, history);
function lighting() {
  scene.background.set($("bg").value);
  sun.intensity = +$("power").value;
  paint();
}
for (const key of ["power", "bg"]) {
  $(key).onpointerdown = mark;
  $(key).oninput = lighting;
}
function fit(object = root) {
  const bounds = new T.Box3().setFromObject(object, true);
  const target = bounds.isEmpty() ? vec(0, 0.5, 0) : bounds.getCenter(vec());
  const radius = bounds.isEmpty()
    ? 2
    : Math.max(0.02, bounds.getSize(vec()).length() / 2);
  const d =
    (radius * 1.12) / Math.sin(cam.fov / deg / 2) / Math.min(1, cam.aspect);
  const v = [vec(5, 3.1, 7), vec(0, 0, 1), vec(1, 0, 0), vec(0, 1, 0.00001)][
    $("views").selectedIndex
  ];
  orbit.target.copy(target);
  cam.position.copy(target).addScaledVector(v.normalize(), d);
  cam.near = d / 1500;
  cam.far = Math.max(1000, d * 100);
  cam.updateProjectionMatrix();
  orbit.update();
  paint();
}
$("fit").onclick = $("views").onchange = () => fit();
$("focusBtn").onclick = () => fit(root.children[sel] || root);
function select(i) {
  sel = i;
  gizmo.detach();
  if (root.children[i]) gizmo.attach(root.children[i]);
  $("objects").replaceChildren();
  $("count").textContent = models.length;
  models.forEach((m, j) => {
    const btn = document.createElement("button"),
      chip = document.createElement("i");
    chip.style.background = m.color || "#aaa";
    btn.append(chip, m.name);
    btn.classList.toggle("on", j === i);
    btn.onclick = () => select(j);
    $("objects").append(btn);
  });
  const info = $("props"),
    m = models[i];
  info.innerHTML = "";
  if (!m) info.textContent = "도형을 추가하거나 화면에서 선택하세요.";
  else {
    info.innerHTML =
      '<input id="name" class=full aria-label="이름"><div id="numbers"></div><label>재질 색상</label><div class=row><input type=color id="color"><span id="hex"></span></div><label>금속성</label><input type=range id="metal" min=0 max=1 step=.01><label>거칠기</label><input type=range id="rough" min=.02 max=1 step=.01><div class=grid><button id="copy">복제</button><button id="remove">삭제</button></div>';
    $("name").value = m.name;
    $("name").onchange = (e) => {
      mark();
      m.name = e.target.value;
      root.children[i].name = m.name;
      select(i);
    };
    for (let [key, label] of [
      ["pos", "위치"],
      ["rot", "회전 °"],
      ["scale", "크기 배율"],
    ]) {
      const l = document.createElement("label");
      l.textContent = label + " · X  Y  Z";
      const fields = document.createElement("div");
      fields.className = "xyz";
      $("numbers").append(l, fields);
      m[key].forEach((v, j) => {
        let input = document.createElement("input");
        input.type = "number";
        input.step = key === "rot" ? 1 : 0.1;
        input.value = +v.toFixed(4);
        input.setAttribute("aria-label", label + "XYZ"[j]);
        input.onchange = () => {
          mark();
          const val = +input.value;
          m[key][j] = key === "scale" ? Math.max(0.001, val) : val;
          input.value = m[key][j];
          applyTransform(root.children[i], m);
          shadows();
          paint();
        };
        fields.append(input);
      });
    }
    for (let [key, label, min, max, step] of [
      ["depth", "돌출 깊이", 0.01, 100, 0.1],
      ["segments", "분할 수", 3, 160, 1],
      ["top", "상단 반지름", 0, 4, 0.05],
    ]) {
      if (
        key === "depth"
          ? m.type !== "extrude"
          : key === "top"
            ? m.type !== "cylinder"
            : !["sphere", "cone", "cylinder", "torus", "lathe"].includes(m.type)
      )
        continue;
      const l = document.createElement("label");
      l.textContent = label;
      const f = document.createElement("input");
      Object.assign(f, {
        type: "number",
        min,
        max,
        step,
        value: m[key] ?? (key === "segments" ? 48 : key === "top" ? 0.5 : 0.45),
        className: "full",
      });
      f.onchange = () => {
        mark();
        m[key] = Math.max(
          min,
          Math.min(max, key === "segments" ? Math.round(+f.value) : +f.value),
        );
        rebuild();
      };
      $("numbers").append(l, f);
    }
    for (const key of ["color", "metal", "rough"]) {
      let e = $(key);
      e.value = m[key] ?? "#cccccc";
      let edited = false;
      e.oninput = () => {
        if (!edited) {
          mark();
          edited = true;
        }
        m[key] = key === "color" ? e.value : +e.value;
        m.color ??= $("color").value;
        material(root.children[i], m);
        $("hex").textContent = m.color;
        $("objects").children[i].firstChild.style.background = m.color;
        paint();
      };
      e.onchange = () => (edited = false);
    }
    $("hex").textContent = m.color || "가져온 재질";
    $("copy").onclick = duplicate;
    $("remove").onclick = remove;
    booleanPanel(info, m);
  }
  let tris = 0;
  root.traverse((n) => {
    if (n.isMesh)
      tris += (n.geometry.index || n.geometry.attributes.position).count / 3;
  });
  $("status").textContent =
    models.length +
    " objects  /  " +
    Math.round(tris).toLocaleString() +
    " triangles";
  buttons();
  shadows();
  paint();
}
function add(m) {
  mark();
  models.push(m);
  sel = models.length - 1;
  rebuild();
}
function duplicate() {
  if (sel < 0) return;
  const m = structuredClone(models[sel]);
  m.name += " 복사";
  m.pos[0] += 0.6;
  add(m);
}
function remove() {
  if (sel < 0) return;
  mark();
  models.splice(sel, 1);
  sel = -1;
  rebuild();
}
for (let [key, name] of Object.entries(names)) {
  let b = document.createElement("button");
  b.textContent = "＋ " + name;
  b.onclick = () =>
    add(
      item(
        key,
        name + " " + (models.length + 1),
        "#94bcd1",
        orbit.target.toArray(),
      ),
    );
  $("add").append(b);
}
function mode(m) {
  gizmo.setMode(m);
  document
    .querySelectorAll("[data-mode]")
    .forEach((b) => b.classList.toggle("on", b.dataset.mode === m));
}
document
  .querySelectorAll("[data-mode]")
  .forEach((b) => (b.onclick = () => mode(b.dataset.mode)));
mode("translate");
$("snap").onclick = () => {
  snap = !snap;
  gizmo.setTranslationSnap(snap ? 0.25 : null);
  gizmo.setRotationSnap(snap ? Math.PI / 12 : null);
  gizmo.setScaleSnap(snap ? 0.1 : null);
  $("snap").classList.toggle("on", snap);
};
$("grid").onclick = () => {
  grid.visible = !grid.visible;
  $("grid").classList.toggle("on", grid.visible);
  paint();
};
$("wire").onclick = () => {
  wire = !wire;
  root.children.forEach((o, i) => material(o, models[i]));
  $("wire").classList.toggle("on", wire);
  paint();
};
gizmo.addEventListener("dragging-changed", (e) => {
  orbit.enabled = !e.value;
  if (e.value) {
    drag = true;
    mark();
  } else if (sel >= 0) {
    let o = root.children[sel],
      m = models[sel];
    m.pos = o.position.toArray();
    m.rot = o.rotation
      .toArray()
      .slice(0, 3)
      .map((n) => n * deg);
    m.scale = o.scale.toArray().map((n) => Math.max(0.001, n));
    applyTransform(o, m);
    select(sel);
  }
});
canvas.addEventListener(
  "pointerdown",
  (e) => {
    start = [e.clientX, e.clientY];
    drag = false;
  },
  true,
);
canvas.addEventListener("pointerup", (e) => {
  if (
    drag ||
    !start ||
    e.button ||
    Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 4
  )
    return;
  const rc = canvas.getBoundingClientRect(),
    ray = new T.Raycaster();
  ray.setFromCamera(
    new T.Vector2(
      ((e.clientX - rc.left) * 2) / rc.width - 1,
      1 - ((e.clientY - rc.top) * 2) / rc.height,
    ),
    cam,
  );
  let o = ray.intersectObject(root, true)[0]?.object;
  while (o && o.parent !== root) o = o.parent;
  select(root.children.indexOf(o));
});
window.addEventListener("keydown", (e) => {
  if (
    $("editor").open ||
    ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)
  )
    return;
  let k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (["z", "d", "y"].includes(k)) {
      e.preventDefault();
      if (k === "d") duplicate();
      else $(k === "y" || e.shiftKey ? "redo" : "undo").click();
    }
    return;
  }
  if (k === "delete") remove();
  if (k === "f") $("focusBtn").click();
  if (k === "escape") select(-1);
  if (["w", "e", "r"].includes(k))
    mode({ w: "translate", e: "rotate", r: "scale" }[k]);
});

const floor = new T.Mesh(
  new T.PlaneGeometry(1, 1),
  new T.ShadowMaterial({ opacity: 0.31 }),
);
grid.material.transparent = true;
grid.material.opacity = 0.42;
grid.material.depthWrite = false;
grid.renderOrder = 3;
floor.material.depthWrite = false;
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
floor.position.y = -0.006;
scene.add(floor);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.006;
sun.shadow.bias = -0.00025;
scene.add(sun.target);
function shadows() {
  root.traverse((n) => {
    if (n.isMesh) n.castShadow = n.receiveShadow = true;
  });
  let box = new T.Box3().setFromObject(root),
    c = box.getCenter(vec()),
    r = Math.max(1, box.getSize(vec()).length() * 0.6);
  floor.scale.setScalar(r * 8);
  floor.position.set(c.x, Math.min(0, box.min.y) - 0.003 * r, c.z);
  sun.target.position.copy(c);
  sun.position.copy(c).addScaledVector(lightDir, r * 3);
  Object.assign(sun.shadow.camera, {
    left: -r,
    right: r,
    bottom: -r,
    top: r,
    near: 0.01,
    far: 10 * r,
  });
  sun.shadow.camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate = true;
  paint();
}
const lightDir = vec(4, 8, 5).normalize();
const schemes = [
  ["#353d47", "#fff4dc", 3.4, 1, 4, 8, 5],
  ["#c9c2b8", "#ffdbac", 4.6, 1.13, -7, 5, 3],
  ["#162336", "#a4ccff", 4.2, 0.89, -4, 3, -4],
];
function grade() {
  let p = schemes[$("scheme").selectedIndex];
  sun.color.set(p[1]);
  lightDir.set(...p.slice(4)).normalize();
  renderer.toneMappingExposure = +$("exp").value;
  shadows();
}
$("scheme").onchange = () => {
  mark();
  let p = schemes[$("scheme").selectedIndex];
  $("bg").value = p[0];
  $("power").value = p[2];
  $("exp").value = p[3];
  lighting();
  grade();
};
$("exp").oninput = grade;
$("exp").onpointerdown = mark;
gizmo.addEventListener("objectChange", () => {
  renderer.shadowMap.needsUpdate = true;
  paint();
});
function example(type) {
  const brass = "#c49050",
    black = "#242933",
    enamel = "#d96936";
  const lamp = [
    item("cylinder", "받침", black, [0, 0.105, 0], [2, 0.21, 2], [0, 0, 0], {
      metal: 0.68,
    }),
    item(
      "cylinder",
      "황동 테두리",
      brass,
      [0, 0.199, 0],
      [1.94, 0.04, 1.94],
      [0, 0, 0],
      { metal: 0.83 },
    ),
    item("cylinder", "기둥", black, [-0.45, 1.33, 0], [0.105, 2.3, 0.105]),
    item("cylinder", "소켓", brass, [-0.45, 0.43, 0], [0.24, 0.44, 0.24]),
    item(
      "cylinder",
      "회전축",
      brass,
      [-0.45, 2.43, 0],
      [0.32, 0.38, 0.32],
      [90, 0, 0],
      { metal: 0.77 },
    ),
    item(
      "cylinder",
      "지지대",
      black,
      [0.07, 2.73, 0],
      [0.11, 1.65, 0.11],
      [0, 0, -60],
    ),
    item("lathe", "에나멜 갓", enamel, [0.85, 2.64, 0], [1, 1, 1], [0, 0, 21], {
      points: [
        [0.83, -0.45],
        [0.83, -0.42],
        [0.74, -0.15],
        [0.61, 0.07],
        [0.41, 0.25],
        [0.19, 0.32],
        [0.19, 0.5],
        [0, 0.5],
      ],
      rough: 0.24,
      metal: 0.32,
    }),
    item("sphere", "전구", "#fff3d4", [1, 2.25, 0], [0.47, 0.5, 0.47]),
  ];
  const vase = item(
    "lathe",
    "청자",
    "#6ca6a1",
    [0, 1.5, 0],
    [1, 1, 1],
    [0, 0, 0],
    {
      rough: 0.19,
      points: [
        [0, 0],
        [0.58, 0],
        [0.58, 0.06],
        [0.52, 0.09],
        [0.72, 0.47],
        [0.92, 1],
        [0.97, 1.4],
        [0.94, 1.63],
        [0.84, 1.82],
        [0.38, 2.3],
        [0.31, 2.49],
        [0.31, 2.87],
        [0.44, 3],
        [0.37, 3],
        [0.26, 2.88],
        [0.26, 2.5],
        [0.33, 2.26],
        [0.78, 1.8],
        [0.88, 1.6],
        [0.91, 1.4],
        [0.85, 1],
        [0.44, 0.15],
        [0, 0.15],
      ],
    },
  );
  models =
    type === "clock"
      ? structuredClone(clock.models)
      : type === "empty"
        ? []
        : type === "lamp"
          ? lamp
          : [vase];
  sel = -1;
  rebuild();
  size();
  fit();
}
$("preset").onchange = (e) => {
  if (e.target.value) {
    mark();
    example(e.target.value);
    e.target.value = "";
  }
};
const pad = $("pad"),
  ctx = pad.getContext("2d");
let points = [];
function sketch() {
  const lathe = $("shape").value === "lathe";
  $("guide").textContent = lathe
    ? "왼쪽 축을 기준으로 아래에서 위로 외곽선을 찍으세요. 한 칸은 0.25입니다."
    : "세 점 이상으로 겹치지 않는 윤곽을 그리세요. 마지막 점은 자동으로 닫힙니다.";
  ctx.clearRect(0, 0, 420, 300);
  ctx.strokeStyle = "#434b58";
  for (let i = 0; i <= 420; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 300);
    ctx.moveTo(0, i);
    ctx.lineTo(420, i);
    ctx.stroke();
  }
  ctx.strokeStyle = "#bbf387";
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  if (!lathe) ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = "#bbf387";
  points.forEach(([x, y]) => ctx.fillRect(x - 3, y - 3, 6, 6));
  $("apply").disabled = points.length < (lathe ? 2 : 3);
}
$("sketch").onclick = () => {
  points = [];
  sketch();
  $("editor").showModal();
};
pad.onclick = (e) => {
  const b = pad.getBoundingClientRect();
  points.push([
    Math.round(((e.clientX - b.left) * 21) / b.width) * 20,
    Math.round(((e.clientY - b.top) * 15) / b.height) * 20,
  ]);
  sketch();
};
$("cancel").onclick = () => $("editor").close();
$("back").onclick = () => {
  points.pop();
  sketch();
};
$("shape").onchange = sketch;
$("apply").onclick = () => {
  let type = $("shape").value;
  let pts = points.map(([x, y]) => [x / 80, (300 - y) / 80]);
  add(
    item(
      type,
      type === "lathe" ? "회전체" : "돌출",
      "#76a89e",
      orbit.target.toArray(),
      [1, 1, 1],
      [0, 0, 0],
      { points: pts },
    ),
  );
  $("editor").close();
  fit();
};
let timeout;
function notify(s) {
  clearTimeout(timeout);
  $("toast").textContent = s;
  timeout = setTimeout(() => ($("toast").textContent = ""), 5500);
}
function download(blob, ext) {
  let a = document.createElement("a");
  a.download = "VisLab." + ext;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 6000);
}
function encode(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 16384)
    s += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return btoa(s);
}
$("save").onclick = () => {
  const used = [...new Set(models.map((m) => m.asset).filter(Boolean))];
  const files = used.map((id) => ({
    id,
    ext: assets.get(id).ext,
    data: assets.get(id).data,
  }));
  download(
    new Blob([JSON.stringify({ vislab: 2, ...state(), files })]),
    "json",
  );
};
async function parse(ext, buf) {
  if (ext === "obj")
    return new OBJLoader().parse(new TextDecoder().decode(buf));
  if (ext === "stl") {
    const g = new STLLoader().parse(buf);
    g.computeVertexNormals();
    return new T.Mesh(g, new T.MeshStandardMaterial());
  }
  if (ext === "glb") {
    const manager = new T.LoadingManager();
    manager.setURLModifier((url) => {
      if (!/^(blob:|data:)/.test(url)) throw Error("external");
      return url;
    });
    return (await new GLTFLoader(manager).parseAsync(buf, "")).scene;
  }
  throw Error("format");
}
$("open").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  e.target.value = "";
  let ext = f.name.split(".").pop().toLowerCase();
  try {
    if (ext === "json") {
      const project = JSON.parse(await f.text());
      if (
        project.vislab !== 2 ||
        !Array.isArray(project.models) ||
        !Array.isArray(project.files) ||
        ![0, 1, 2].includes(project.scheme ?? 0)
      )
        throw Error();
      if (
        !/^#[a-f0-9]{6}$/i.test(project.bg) ||
        !Number.isFinite(+project.power) ||
        !Number.isFinite(+(project.exp ?? 1))
      )
        throw Error();
      let ids = new Map();
      for (const file of project.files) {
        const id = crypto.randomUUID(),
          obj = await parse(
            file.ext,
            Uint8Array.from(atob(file.data), (x) => x.charCodeAt(0)).buffer,
          );
        ids.set(file.id, id);
        assets.set(id, { ...file, obj });
      }
      for (let m of project.models) {
        if (m.asset) {
          if (!ids.has(m.asset)) throw Error();
          m.asset = ids.get(m.asset);
        }
        for (let key of ["pos", "rot", "scale"])
          if (
            !Array.isArray(m[key]) ||
            m[key].length !== 3 ||
            !m[key].every(Number.isFinite)
          )
            throw Error();
        if (
          m.segments !== undefined &&
          (!Number.isInteger(m.segments) || m.segments < 3 || m.segments > 160)
        )
          throw Error();
        if (m.scale.some((n) => n <= 0) || typeof m.name !== "string")
          throw Error();
        if (
          ["lathe", "extrude"].includes(m.type) &&
          (!Array.isArray(m.points) ||
            m.points.length < (m.type === "lathe" ? 2 : 3) ||
            !m.points.every(
              (p) =>
                Array.isArray(p) && p.length === 2 && p.every(Number.isFinite),
            ))
        )
          throw Error();
        if (
          m.type === "solid" &&
          (!Array.isArray(m.vertices) ||
            !Array.isArray(m.normals) ||
            m.vertices.length % 9 ||
            m.vertices.length !== m.normals.length ||
            !m.vertices.every(Number.isFinite) ||
            !m.normals.every(Number.isFinite))
        )
          throw Error();
        const test = create(m);
        dispose(test, !!m.asset);
      }
      mark();
      restore({ ...project, sel: -1 });
    } else {
      const buf = await f.arrayBuffer(),
        obj = await parse(ext, buf),
        id = crypto.randomUUID(),
        box = new T.Box3().setFromObject(obj);
      if (box.isEmpty()) throw Error();
      const center = box.getCenter(vec()),
        pos = obj.position.clone().sub(center);
      pos.y += box.getSize(vec()).y / 2;
      assets.set(id, { obj, ext, data: encode(new Uint8Array(buf)) });
      add(
        item(
          "import",
          f.name,
          null,
          pos.toArray(),
          obj.scale.toArray(),
          obj.rotation
            .toArray()
            .slice(0, 3)
            .map((x) => x * deg),
          { asset: id },
        ),
      );
    }
    fit();
    notify("불러오기 완료");
  } catch (err) {
    console.error(err);
    notify("불러오기 실패 · 단일 GLB, OBJ, STL, VisLab JSON을 확인하세요.");
  }
};
$("out").onclick = async () => {
  const ext = $("format").value.toLowerCase();
  if (!models.length) return notify("도형을 먼저 추가하세요.");
  try {
    root.updateMatrixWorld(true);
    if (ext === "png") {
      helper.visible = grid.visible = false;
      renderer.render(scene, cam);
      canvas.toBlob((blob) => download(blob, "png"));
      helper.visible = !!gizmo.object;
      grid.visible = $("grid").classList.contains("on");
      paint();
      return;
    }
    const data =
      ext === "glb"
        ? await new GLTFExporter().parseAsync(root, { binary: true })
        : ext === "obj"
          ? new OBJExporter().parse(root)
          : new STLExporter().parse(root, { binary: true });
    download(new Blob([data]), ext);
  } catch (err) {
    console.error(err);
    notify("내보내기 실패 · 모델 형식을 확인하세요.");
  }
};
example("lamp");

import {
  Brush,
  Evaluator,
  ADDITION,
  SUBTRACTION,
  INTERSECTION,
} from "three-bvh-csg";
function booleanPanel(info, m) {
  const operands = root.children
    .map((o, i) => [o, i])
    .filter(([o, i]) => i !== sel && o.isMesh && models[i].type !== "plane");
  if (!root.children[sel]?.isMesh || m.type === "plane" || !operands.length)
    return;
  const panel = document.createElement("div");
  panel.innerHTML =
    '<hr><h3>입체 연산</h3><small>두 도형을 결과물 하나로 교체합니다.</small><select class=full id=operand aria-label="상대 도형"></select><div class=row style="margin-top:6px"><button>합치기</button><button>빼기</button><button>교차</button></div>';
  info.append(panel);
  for (const [o, i] of operands) $("operand").add(new Option(o.name, i));
  panel.querySelectorAll("button").forEach(
    (button, k) =>
      (button.onclick = () => {
        const j = +$("operand").value;
        try {
          const ev = new Evaluator();
          ev.useGroups = false;
          ev.attributes = ["position", "normal"];
          const brush = (i) => {
            const src = root.children[i];
            src.updateMatrixWorld(true);
            const geo = src.geometry.clone().applyMatrix4(src.matrixWorld);
            if (!geo.attributes.normal) geo.computeVertexNormals();
            const b = new Brush(geo);
            b.updateMatrixWorld();
            return b;
          };
          const result = ev.evaluate(
            brush(sel),
            brush(j),
            [ADDITION, SUBTRACTION, INTERSECTION][k],
          );
          const g = result.geometry.index
            ? result.geometry.toNonIndexed()
            : result.geometry;
          if (!g.attributes.position.count)
            return notify("결과가 비어 있습니다. 겹치는 영역을 확인하세요.");
          g.computeBoundingBox();
          const center = g.boundingBox.getCenter(vec());
          const position = Array.from(g.center().attributes.position.array);
          if (!position.every(Number.isFinite)) throw Error();
          const merged = item(
            "solid",
            button.textContent + " · " + m.name,
            m.color || "#adbbc9",
            center.toArray(),
            [1, 1, 1],
            [0, 0, 0],
            {
              vertices: position,
              normals: Array.from(g.attributes.normal.array),
              metal: m.metal,
              rough: m.rough,
            },
          );
          mark();
          models = models.filter((_, i) => i !== j && i !== sel);
          models.push(merged);
          sel = models.length - 1;
          rebuild();
        } catch (err) {
          console.error(err);
          notify("연산 실패 · 닫힌 입체 두 개를 선택하세요.");
        }
      }),
  );
}
