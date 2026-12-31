import { streetTour } from "./tour.js";
import defaults from "./scene-defaults.json";
import { texturesReady } from "./surfaces.js";
const tuning = { ...defaults };
for (const [key, v] of Object.entries(window.vislabReview || {})) {
  if (Object.hasOwn(defaults, key) && Number.isFinite(v)) tuning[key] = v;
}
import { adaptive, frameQueue } from "./adaptive.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import skyUrl from "./pbr/sky.hdr";
import { referenceView } from "./compare.js";
import { pointPicker } from "./fitGate.js";
import { campus, stops } from "./campus.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const $ = (id) => document.getElementById(id),
  r = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
$("stage").append(r.domElement);
r.shadowMap.autoUpdate = false;
r.shadowMap.needsUpdate = true;
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(36, 1, 0.2, 850),
  ctl = new OrbitControls(cam, r.domElement);
scene.background = new T.Color(0xd9e6eb);
scene.fog = new T.FogExp2(0xb9d3e1, 0.008);
ctl.maxPolarAngle = 2.47;
ctl.maxDistance = 235;
ctl.minDistance = 6;
window.addEventListener("texture-ready", () => invalidate());
r.toneMapping = T.ACESFilmicToneMapping;
r.toneMappingExposure = tuning.exposure;
const skyReady = new Promise((resolve) =>
  new RGBELoader().load(
    skyUrl.startsWith("data:")
      ? skyUrl
      : new URL("web/" + skyUrl, document.baseURI).href,
    (t) => {
      // Grade only the visible sky. Retain the original HDR for lighting and reflections.
      const { data, width, height } = t.image;
      const sky = new T.DataTexture(
        data.slice(),
        width,
        height,
        T.RGBAFormat,
        T.HalfFloatType,
      );
      const pixels = sky.image.data;
      const { fromHalfFloat: unpack, toHalfFloat: pack } = T.DataUtils;
      for (let i = 0; i < pixels.length; i += 4) {
        const red = unpack(data[i]),
          blue = unpack(data[i + 2]);
        const amount = Math.min(
          1,
          Math.max(0, ((blue - red) / (blue + 0.001)) * 2.5),
        );
        pixels[i] = pack(red * (1 - 0.54 * amount));
        pixels[i + 1] = pack(unpack(data[i + 1]) * (1 + 0.04 * amount));
        pixels[i + 2] = pack(blue * (1 + 0.13 * amount));
      }
      sky.flipY = t.flipY;
      sky.minFilter = sky.magFilter = T.LinearFilter;
      sky.mapping = t.mapping = T.EquirectangularReflectionMapping;
      sky.needsUpdate = true;
      scene.background = sky;
      scene.environment = t;
      scene.backgroundIntensity = tuning.sky;
      scene.environmentIntensity = 0.83;
      scene.backgroundRotation.y = scene.environmentRotation.y = 1.25;
      invalidate();
      resolve();
    },
    undefined,
    resolve,
  ),
);
campus(scene, tuning);
scene.add(new T.HemisphereLight(0xfffaf1, 0xe4dccd, 1.04));
const fill = new T.DirectionalLight(0xfff8ef, tuning.fill);
fill.position.set(-32, 22, -56);
scene.add(fill);
const sun = new T.DirectionalLight(0xfff5e3, 3.38);
sun.position.set(41, 58, 25);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -44,
  right: 73,
  top: 68,
  bottom: -44,
  far: 210,
});
sun.shadow.mapSize.set(3072, 3072);
sun.shadow.normalBias = 0.022;
sun.shadow.bias = -0.00008;
scene.add(sun);

scene.userData.treesReady.then(() => {
  r.shadowMap.needsUpdate = true;
  invalidate();
});
let active = 6,
  dirty = false;
stops.push(["지상 시점", 25.63, 1.93, -11.25, 0, 11.8, -2.77]);
stops.push(["정면", 1, 2.1, 30, 1, 9, 0]);
stops.push(["자유 이동", ...stops[4].slice(1)]);
let tour;
function go(i) {
  tour?.toggle(false);
  $("help").textContent =
    i === 6
      ? "WASD 이동 · Shift 빠르게 · 드래그 시선"
      : i === 1
        ? "드래그로 회전 · 스크롤로 확대"
        : "드래그로 회전 · 스크롤로 확대";

  cam.fov =
    i === 6
      ? Math.max(57, (2 * Math.atan(0.45 / cam.aspect) * 180) / Math.PI)
      : i === 4
        ? 89.18
        : i === 5
          ? 46
          : 36;
  cam.updateProjectionMatrix();

  active = i;
  const [title, x, y, z, a, b, c] = stops[i];
  ctl.target.set(a, b, c);
  cam.position
    .set(x, y, z)
    .sub(ctl.target)
    .multiplyScalar(i === 4 ? 1 : Math.max(1, 1 / cam.aspect))
    .add(ctl.target);
  scene.fog.density = i === 1 ? 0.001 : 0.0036;
  ctl.update();
  invalidate();
  document
    .querySelectorAll("nav button")
    .forEach((btn, j) => btn.classList.toggle("on", i === j));
  $("place").textContent = title;
  if (i === 6) tour.toggle(true);
}
stops.forEach(([s], i) => {
  let b = document.createElement("button");
  b.textContent = s;
  b.onclick = () => go(i);
  $("nav").append(b);
});
const labels = [
  ["정문", 0, 12, 0],
  ["미술관", -48, 15, -9],
  ["정문 주차장", -12, 2, -89],
  ["운동장", -48, 2, -80],
].map(([s, x, y, z]) => {
  let el = document.createElement("span");
  el.textContent = s;
  $("labels").append(el);
  return [el, new T.Vector3(x, y, z)];
});
function draw() {
  r.render(scene, cam);
  dirty = false;
  if (active !== 1) {
    $("labels").hidden = true;
    return;
  }
  $("labels").hidden = false;
  for (let [el, pos] of labels) {
    let p = pos.clone().project(cam);
    el.style.display = active === 1 && p.z < 1 ? "block" : "none";
    el.style.left = (p.x + 1) * 50 + "%";
    el.style.top = (1 - p.y) * 50 + "%";
  }
  dirty = false;
}
function size() {
  let w = $("stage").clientWidth,
    h = $("stage").clientHeight;
  cam.aspect = w / h;
  if (active === 6)
    cam.fov = Math.max(57, (2 * Math.atan(0.45 / cam.aspect) * 180) / Math.PI);
  cam.updateProjectionMatrix();
  r.domElement.style.cssText = "width:100%;height:100%;touch-action:none";
  quality(false);
  if (!tour?.enabled) go(active);
  else invalidate();
}
const requestDraw = frameQueue(() => {
  if (dirty) draw();
});
const resolution = adaptive(r, $("stage"), invalidate);
function quality() {
  resolution.full();
  invalidate();
}
ctl.addEventListener("change", () => {
  resolution.motion();
  invalidate();
});
window.addEventListener("keydown", (e) => {
  if (
    !tour?.enabled &&
    ["KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code) &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !document.querySelector("dialog[open]") &&
    !e.target.matches("input,textarea,select,[contenteditable]")
  )
    go(6);
});
tour = streetTour({
  stepSize: tuning.step,
  tuning,
  camera: cam,
  controls: ctl,
  canvas: r.domElement,
  refresh: () => {
    resolution.motion();
    invalidate();
  },
});
window.onresize = size;
size();
draw();
function invalidate() {
  if (dirty) return;
  dirty = true;
  requestDraw();
}
$("reset").onclick = () => go(active);
$("photo").onclick = () => {
  quality(false);
  draw();
  let a = document.createElement("a");
  a.download = "VisLab-" + stops[active][0] + ".png";
  a.href = r.domElement.toDataURL();
  a.click();
};

const ref = referenceView($("stage"), document.querySelector("aside"));
const fitButton = document.createElement("button");
fitButton.textContent = "6점 맞춤";
document.querySelector("aside").append(fitButton);
fitButton.onclick = () => {
  if (!ref.id) return alert("목표 사진에서 정문 측면 사진을 먼저 여세요.");
  go(4);
  pointPicker(ref.image, cam, ctl, ({ best }) => {
    $("place").textContent =
      "6점 평균제곱근 오차 " + (best * 100).toFixed(2) + "% · 화면 높이 기준";
    invalidate();
  });
};

const params = new URLSearchParams(location.search);
if (params.get("hud") === "0") {
  const style = document.createElement("style");
  style.textContent =
    "header,footer,aside,#labels,#tour{display:none!important}#stage{height:100dvh!important}";
  document.head.append(style);
  size();
}
const shots = { hero: 4, wide: 0, ground: 5, away: 1, walk: 6 };

window.__worldTaste = {
  station(i) {
    go(6);
    cam.fov = 89.18;
    cam.updateProjectionMatrix();
    tour.station(i);
    quality();
    draw();
  },
  ready: Promise.all([skyReady, texturesReady(), scene.userData.treesReady]),
  cameras: Object.keys(shots),
  setCamera(name) {
    go(shots[name]);
    quality(false);
    draw();
  },
};
if (Object.hasOwn(shots, params.get("cam"))) go(shots[params.get("cam")]);
if (active === 6) {
  if (params.get("view") === "road") tour.faceRoad();
}

if (params.get("hud") === "0" && params.has("inspect")) {
  const [u, v] = scene.userData.walker || [0, 0];
  const views = {
    doors: [14.8, 1.72, tuning.busZ + 10, 19.7, 1.58, tuning.busZ + 1.3, 37],
    bus: [25.8, 1.72, tuning.busZ + 10, 20.9, 1.58, tuning.busZ + 1.3, 37],
    car: [23.7, 1.45, tuning.carZ + 4.5, 20, 0.76, tuning.carZ, 34],
    side: [24.5, 1.26, tuning.carZ, 20, 0.8, tuning.carZ, 41],
    person: [u + 1.4, 1.26, v + 1.9, u, 0.95, v, 55],
  };
  const view = views[params.get("inspect")];
  if (view) {
    const [x, y, z, a, b, c, fov] = view;
    cam.position.set(x, y, z);
    cam.lookAt(a, b, c);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    invalidate();
  }
}
