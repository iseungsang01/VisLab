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
      scene.environmentIntensity = 1.08;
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
fill.position.set(-60, 8, 16);
scene.add(fill);
const sun = new T.DirectionalLight(0xfff5e3, 3.15);
sun.position.set(43, 52, -25);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -44,
  right: 44,
  top: 44,
  bottom: -44,
  far: 170,
});
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.045;
scene.add(sun);

let active = 0,
  dirty = false;
stops.push(["지상 시점", 25.63, 1.93, -11.25, 0, 11.8, -2.77]);
stops.push(["정면", 1, 2.1, -30, 0, 9, 0]);
stops.push(["길 따라 걷기", ...stops[4].slice(1)]);
let tour;
function go(i) {
  tour?.toggle(false);
  $("help").textContent =
    i === 6
      ? "WASD 이동 · Shift 빠르게 · 드래그 시선 · 경로 복귀 버튼"
      : i === 1
        ? "파란 번호를 누르면 길 위로 이동합니다"
        : "드래그로 회전 · 스크롤로 확대";

  cam.fov = i === 4 || i === 6 ? 89.18 : i === 5 ? 46 : 36;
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
  ["정문 주차장", -11, 2, -75],
  ["운동장", -48, 2, -80],
].map(([s, x, y, z]) => {
  let el = document.createElement("span");
  el.textContent = s;
  $("labels").append(el);
  return [el, new T.Vector3(x, y, z)];
});
// Use the very same scene coordinates in the overview and on the ground.
const trail = document.createElementNS("http://www.w3.org/2000/svg", "svg");
trail.id = "trail";
trail.innerHTML =
  '<polyline fill="none" stroke="#1a6ec9" stroke-width="4" stroke-linecap="round"/>';
$("labels").prepend(trail);
const stationPins = Array.from({ length: 4 }, (_, i) => {
  const pin = document.createElement("button");
  pin.textContent = String(i + 1);
  pin.title = "정문 앞길 " + (i + 1) + "번 지점에서 둘러보기";
  pin.setAttribute("aria-label", pin.title);
  pin.onclick = () => {
    go(6);
    tour.station(i);
  };
  $("labels").append(pin);
  return [pin, new T.Vector3(25.63, 1.93, -11.25 + i * tuning.step)];
});
function draw() {
  r.render(scene, cam);
  dirty = false;
  if (active !== 1) {
    $("labels").hidden = true;
    return;
  }
  $("labels").hidden = false;
  const path = [];
  for (const [btn, pos] of stationPins) {
    const p = pos.clone().project(cam);
    const x = (p.x + 1) * 0.5 * $("stage").clientWidth,
      y = (1 - p.y) * 0.5 * $("stage").clientHeight;
    btn.hidden = Math.abs(p.z) > 1;
    if (!btn.hidden) path.push(x + "," + y);
    btn.style.left = x + "px";
    btn.style.top = y + "px";
  }
  trail.firstChild.setAttribute("points", path.join(" "));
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
  cam.updateProjectionMatrix();
  r.domElement.style.cssText = "width:100%;height:100%";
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
$("light").onclick = () => {
  sun.position.x *= -1;
  sun.position.z *= -1;
  r.shadowMap.needsUpdate = true;
  invalidate();
};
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
    tour.station(i);
    quality();
    draw();
  },
  ready: Promise.all([skyReady, texturesReady()]),
  cameras: Object.keys(shots),
  setCamera(name) {
    go(shots[name]);
    quality(false);
    draw();
  },
};
if (Object.hasOwn(shots, params.get("cam"))) go(shots[params.get("cam")]);
if (active === 6) {
  const k = Number(params.get("station"));
  if (Number.isInteger(k) && k >= 1 && k <= 4) tour.station(k - 1);
  if (params.get("view") === "road") tour.faceRoad();
  if (params.get("play") === "1")
    window.__worldTaste.ready.then(() => {
      if (tour.enabled) $("play").click();
    });
}
