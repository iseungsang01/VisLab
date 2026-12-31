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
scene.fog = new T.FogExp2(0xdce8ec, 0.008);
ctl.maxPolarAngle = 2.47;
ctl.maxDistance = 235;
ctl.minDistance = 6;
window.addEventListener("texture-ready", () => invalidate());
r.toneMapping = T.ACESFilmicToneMapping;
r.toneMappingExposure = 1.04;
const skyReady = new Promise((resolve) =>
  new RGBELoader().load(
    skyUrl.startsWith("data:") ? skyUrl : new URL("web/"+skyUrl,document.baseURI).href,
    (t) => {
      t.mapping = T.EquirectangularReflectionMapping;
      scene.background = scene.environment = t;
      scene.backgroundIntensity = 1.42;
      scene.environmentIntensity = 1.08;
      scene.backgroundRotation.y = scene.environmentRotation.y = 1.8;
      invalidate();
      resolve();
    },
    undefined,
    resolve,
  ),
);
campus(scene);
scene.add(new T.HemisphereLight(0xe3eeff, 0xe4dccd, 0.83));
const fill = new T.DirectionalLight(0xfff8ef, 0.54);
fill.position.set(-60, 8, 16);
scene.add(fill);
const sun = new T.DirectionalLight(0xfff5e3, 3.6);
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
function go(i) {
  cam.fov = i === 4 ? 89.18 : i===5?46:36;
  cam.updateProjectionMatrix();

  active = i;
  const [title, x, y, z, a, b, c] = stops[i];
  ctl.target.set(a, b, c);
  cam.position
    .set(x, y, z)
    .sub(ctl.target)
    .multiplyScalar(i === 4 ? 1 : Math.max(1, 1 / cam.aspect))
    .add(ctl.target);
  scene.fog.density = i === 1 ? 0.001 : 0.005;
  ctl.update();
  invalidate();
  document
    .querySelectorAll("nav button")
    .forEach((btn, j) => btn.classList.toggle("on", i === j));
  $("place").textContent = title;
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
  cam.updateProjectionMatrix();
  r.domElement.style.cssText = "width:100%;height:100%";
  quality(false);
  go(active);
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
    "header,footer,aside,#labels{display:none!important}#stage{height:100dvh!important}";
  document.head.append(style);
  size();
}
const shots = { hero: 4, wide: 0, ground: 5, away: 1 };

window.__worldTaste = {
  ready: skyReady,
  cameras: Object.keys(shots),
  setCamera(name) {
    go(shots[name]);
    quality(false);
    draw();
  },
};
if (params.get("cam") in shots) go(shots[params.get("cam")]);
