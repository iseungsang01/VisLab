import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const params = new URLSearchParams(location.search),
  $ = (id) => document.getElementById(id);
const capture = params.has("capture");
let name = params.get("case") === "cone" ? "cone" : "tower",
  views = [];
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
          (0.91 + 0.13 * Math.sin(theta * 65 + height * 110)) *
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
    material.bumpScale = 0.002;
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
function product(add, mat, stage) {
  if (stage === 2) {
    const path = new T.Shape(),
      w = 0.347,
      r = 0.046;
    path.moveTo(-w + r, -w);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      path.absarc(
        Math.sign(Math.cos(a - 0.78)) * (w - r),
        Math.sign(Math.sin(a - 0.78)) * (w - r),
        r,
        a - Math.PI / 2,
        a,
        false,
      );
    }
    path.closePath();
    add(
      new T.ExtrudeGeometry(path, {
        depth: 0.012,
        bevelSize: 0.004,
        bevelThickness: 0.005,
        bevelSegments: 4,
      }),
      0,
      0.017,
      0,
    ).rotation.x = -Math.PI / 2;
    mat.color.setHex(0xff5c06);
  } else add(new RoundedBoxGeometry(0.66, 0.023, 0.66, 5, 0.009), 0, 0.0115, 0);
  const points =
    stage === 2
      ? [
          [0.273, 0.016],
          [0.269, 0.024],
          [0.266, 0.031],
          [0.265, 0.053],
          [0.181, 0.512],
          [0.092, 0.968],
          [0.094, 0.985],
          [0.086, 0.995],
          [0.076, 1],
          [0.06, 1],
          [0.052, 0.996],
          [0.05, 0.985],
          [0.055, 0.953],
          [0.198, 0.047],
        ]
      : [
          [0.254, 0.018],
          [0.248, 0.024],
          [0.241, 0.031],
          [0.235, 0.048],
          [0.094, 0.976],
          [0.091, 0.987],
          [0.086, 0.994],
          [0.079, 0.998],
          [0.059, 1],
          [0.051, 0.997],
          [0.05, 0.985],
          [0.055, 0.953],
          [0.188, 0.047],
        ];
  add(
    new T.LatheGeometry(
      points.map((p) => new T.Vector2(...p)),
      96,
    ),
  );
  mat.side = T.DoubleSide;
  mat.roughness = 0.24;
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

function model(kind, stage) {
  const tower = kind === "tower",
    group = new T.Group();
  const scene = new T.Scene();
  scene.add(group);
  scene.background = new T.Color(tower ? 0x96bde4 : 0x96928c);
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
    color: tower ? 0xbba783 : 0xff5309,
    roughness: tower ? 0.96 : 0.38,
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
    new T.MeshStandardMaterial({ color: tower ? 0xbfa98a : 0x807e7a }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  if (stage === 2) {
    const dirt = grain(170, 61);
    dirt.repeat.set(135, 135);
    floor.material.map = dirt;
    floor.material.bumpMap = dirt;
    floor.material.bumpScale = 0.00086;
    if (!tower) {
      sun.position.set(-5, 8, 6);
      sun.intensity = 3.43;
      hemi.intensity = 1.17;
    }
  }
  if (stage > 0) {
    if (tower) stonework(add, stage);
    else product(add, mat, stage);
  } else if (tower) {
    add(new T.BoxGeometry(0.535, 0.043, 0.535), 0, 0.0215, 0).rotation.y = 0.41;
    add(new T.CylinderGeometry(0.162, 0.266, 0.86, 48), 0, 0.473);
    add(new T.BoxGeometry(0.328, 0.074, 0.328), 0, 0.94, 0).rotation.y = 0.61;
  } else {
    add(new T.BoxGeometry(0.63, 0.028, 0.63), 0, 0.014, 0);
    add(new T.CylinderGeometry(0.048, 0.264, 0.972, 48), 0, 0.514);
  }
  return { scene, group, floor };
}
function setup(holder, kind, stage) {
  const tower = kind === "tower",
    renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
  const canvas = renderer.domElement;
  holder.append(canvas);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const { scene, group, floor } = model(kind, stage);
  const camera = new T.PerspectiveCamera(tower ? 24 : 28, 1, 0.01, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = Math.PI * 0.53;
  controls.target.set(0, tower ? 0.53 : 0.36, 0);
  camera.position.set(0, tower ? 0.21 : 2.15, tower ? 3.04 : 3.16);
  controls.update();
  controls.saveState();
  function draw() {
    const w = holder.clientWidth,
      h = holder.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio, 2);
    renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
    camera.aspect = w / h;
    camera.fov = T.MathUtils.radToDeg(
      2 *
        Math.atan(
          Math.tan(T.MathUtils.degToRad((tower ? 24 : 28) / 2)) *
            Math.max(1, (tower ? 0.652 : 1.333) / camera.aspect),
        ),
    );
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const dispose = () => {
    controls.dispose();
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
  return {
    draw,
    controls,
    camera,
    dispose,
    ratios: () => measure(scene, group, floor, camera, renderer),
  };
}
function show(kind) {
  if (views.length && name === kind) return;
  views.forEach((v) => v.dispose());
  name = kind;
  if (capture) {
    document.body.className = "capture";
    views = [setup(document.body, name, Number(params.get("stage") || 0))];
  } else {
    $("photo").src = assets + name + ".jpg";
    for (const id of ["tower", "cone"])
      $(id).setAttribute("aria-pressed", id === name);
    views = [setup($("left"), name, 0), setup($("right"), name, 2)];
  }
  if (!capture) {
    const tower = name === "tower";
    $("photo").alt = tower ? "경주 첨성대 사진" : "주황색 30cm 안전콘 사진";
    $("metric").textContent =
      "세 지점의 평균 너비 비율 오차　" +
      (tower ? "2.37 → 0.33%p" : "3.90 → 0.40%p");
    $("notes").innerHTML = tower
      ? "<b>돌을 쌓고 창을 열어도, 창 안이 밝으면 벽처럼 보입니다.</b><p>처음에는 원뿔대 하나로 몸통을 만들었습니다. 돌을 단별로 쌓고 가운데 단의 일부를 비웠지만 안쪽 돌이 햇빛을 받아 창이 잘 보이지 않았습니다. 안쪽 면을 어둡게 하고 창틀을 맞춘 뒤 옆면에서 깊이를 확인했습니다.</p>"
      : "<b>끝이 뾰족한 원뿔에서 속이 빈 제품으로</b><p>사진 속 안전콘은 윗면에 구멍이 있고 몸통 아래가 받침으로 부드럽게 이어집니다. 단면을 회전해 입구 안쪽까지 만들고, 아래 폭을 넓힌 뒤 받침 모서리를 둥글게 다듬었습니다.</p>";
    $("notes").innerHTML +=
      "<details><summary>측정 방법과 한계</summary>물체 아래에서 높이의 40%, 60%, 80%에 해당하는 세 줄의 너비를 전체 물체 높이로 나눴습니다. 사진과 모델의 비율 차이를 절댓값으로 평균했습니다. 사진은 " +
      (tower ? "외곽을 눈으로 읽은 근삿값" : "주황색 영역을 추출한 값") +
      '입니다. 모델은 1440 × 900 고정 시점에서 그림자를 제외하고 측정했습니다. 이 세 지점은 모델 수정에도 사용했습니다. 수치는 재질·배경·뒷면의 정확도를 나타내지 않습니다. 사진에서 보이지 않는 구조는 추정했습니다. <a href="https://github.com/iseungsang01/VisLab/blob/v2.5.0/TRIALS.md">측정 기록 ↗</a></details>';
    $("credits").innerHTML = tower
      ? '<a href="https://commons.wikimedia.org/wiki/File:Cheomseongdae_첨성대.jpg">Cheomseongdae 첨성대</a> · Mosbatho / Wikimedia Commons · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · 960px 축소본 · 모형은 사진을 참고한 독립 제작물입니다.'
      : '<a href="https://commons.wikimedia.org/wiki/File:Small-Traffic-Cone-Raw.jpg">Small Traffic Cone Raw</a> · Michael Malak / Wikimedia Commons · Public domain · 960px 축소본';
  }
  const active = views.at(-1);
  function sync() {
    for (const v of views) {
      if (v !== active) {
        v.camera.position.copy(active.camera.position);
        v.camera.quaternion.copy(active.camera.quaternion);
      }
      v.draw();
    }
  }
  active.controls.addEventListener("change", sync);
  if (views.length > 1) views[0].controls.enabled = false;
  $("home").onclick = () => {
    active.controls.reset();
    sync();
  };
  $("other").onclick = () => {
    const p = active.camera.position;
    active.controls.reset();
    const z = p.z;
    p.set(z, p.y, 0);
    active.controls.update();
    sync();
  };
  if (params.has("side")) $("other").click();
  sync();
  if (capture) {
    window.ratios = active.ratios();
    sync();
  }
}
$("cone").onclick = () => show("cone");
$("tower").onclick = () => show("tower");
if (capture) {
  document.body.style.height = "100vh";
}
if (assets.startsWith("..")) $("back").href = "../skill.html";
show(name);
window.onresize = () => views.forEach((v) => v.draw());
