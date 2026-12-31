import { pool, posts, lights, pathTrees } from "./gateway.js";
import { vehicles } from "./traffic.js";
import { Vector3, MathUtils } from "three";

// Station coordinates share one local frame. Distances are illustrative.

export function streetTour({
  camera,
  controls,
  canvas,
  refresh,
  stepSize,
  tuning,
}) {
  const stations = [0, 1, 2, 3].map((i) => -11.25 + i * stepSize);
  const panel = document.getElementById("tour"),
    stick = document.getElementById("stick");
  let enabled = false,
    position = 29,
    x = 1,
    yaw = 0,
    pitch = 0,
    drag = null,
    keyFrame = 0,
    lastKey = 0;
  const heading = -Math.PI / 2,
    elevation = 0.24,
    dir = new Vector3();
  let touchX = 0,
    touchY = 0,
    stickId = null;
  const keys = new Set();
  const solids = [
    [pool.x, pool.z, pool.width / 2 + 0.35, pool.length / 2 + 0.35],
    ...[...posts, ...lights, ...pathTrees].map(([x, z]) => [x, z, 0.39, 0.39]),
    [-3, -43, 0.3, 1],
    [-3, -52, 0.3, 1],
    [-12, -89, 8.9, 18.4],
    ...Array.from({ length: 6 }, (_, i) => [5.6, -76 - i * 3.94, 0.55, 0.55]),
    ...vehicles(tuning).map(([x, z, color]) =>
      color ? [x, z, 1.33, 2.55] : [x, z, 1.6, 4.65],
    ),
    [10, 0, 3.15, 2.1],
    [-9.6, 0, 3.05, 2.1],
    [12, tuning.pineZ - 0.36, 2.93, 2.09],
    [-17.65, -7.34, 0.6, 22.75],
  ];
  for (const side of [-1, 1]) {
    for (const z of [-26, tuning.lampZ, 6, 23])
      solids.push([16 * side, z, 0.4, 0.4]);
    for (const z of [-2.45, -1.5, 1.5, 2.45])
      solids.push([11 * side, z, 0.55, 0.55]);
  }
  for (let i = 0; i < 6; i++) solids.push([16.99, 19.1 + i * 1.87, 0.34, 0.34]);
  const blocked = (px, pz) =>
    solids.some(
      ([cx, cz, w, d]) => Math.abs(px - cx) < w && Math.abs(pz - cz) < d,
    );
  function release() {
    touchX = touchY = 0;
    stickId = null;
    drag = null;
    stick.style.transform = "";
    keys.clear();
    cancelAnimationFrame(keyFrame);
    keyFrame = 0;
    lastKey = 0;
  }
  function walk(now) {
    keyFrame = 0;
    if (
      !enabled ||
      (!keys.size && !touchX && !touchY) ||
      document.hidden ||
      document.querySelector("dialog[open]")
    )
      return release();
    const dt = lastKey ? Math.min(0.05, (now - lastKey) / 1000) : 0;
    lastKey = now;
    const forward =
      touchY + Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    const right = touchX + Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
    const length = Math.hypot(forward, right),
      theta = heading + yaw;
    if (length) {
      const stride =
        (dt * (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 6 : 3.2)) /
        Math.max(1, length);
      const nx = MathUtils.clamp(
        x + (-Math.cos(theta) * forward - Math.sin(theta) * right) * stride,
        -17.7,
        26.25,
      );
      const nz = MathUtils.clamp(
        position +
          (Math.sin(theta) * forward - Math.cos(theta) * right) * stride,
        -98,
        30,
      );
      if (!blocked(nx, position)) x = nx;
      if (!blocked(x, nz)) position = nz;
      draw();
    }
    keyFrame = requestAnimationFrame(walk);
  }
  window.addEventListener("keydown", (e) => {
    if (
      !enabled ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      document.querySelector("dialog[open]") ||
      e.target.matches("textarea,[contenteditable],input:not([type=range])")
    )
      return;
    if (
      !["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight"].includes(
        e.code,
      )
    )
      return;
    keys.add(e.code);
    if (e.code.startsWith("Shift")) return;
    e.preventDefault();
    if (e.shiftKey && !keys.has("ShiftRight")) keys.add("ShiftLeft");
    start();
  });
  function start() {
    if (!keyFrame) keyFrame = requestAnimationFrame(walk);
  }
  function idle() {
    if (!touchX && !touchY && ![...keys].some((k) => k.startsWith("Key"))) {
      cancelAnimationFrame(keyFrame);
      lastKey = keyFrame = 0;
    }
  }
  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
    idle();
  });
  window.addEventListener("blur", release);
  document.addEventListener("visibilitychange", release);
  function steer(e) {
    if (e.pointerId !== stickId) return;
    const r = panel.getBoundingClientRect(),
      u = e.clientX - r.left - r.width / 2,
      v = e.clientY - r.top - r.height / 2;
    const length = Math.hypot(u, v);
    touchX = length < 5 ? 0 : u / Math.max(33, length);
    touchY = length < 5 ? 0 : -v / Math.max(33, length);
    stick.style.transform =
      "translate(" + touchX * 33 + "px," + -touchY * 33 + "px)";
    if (touchX || touchY) start();
    else idle();
  }
  panel.onpointerdown = (e) => {
    if (stickId !== null) return;
    stickId = e.pointerId;
    panel.setPointerCapture(stickId);
    steer(e);
  };
  panel.onpointermove = steer;
  panel.onlostpointercapture = (e) => {
    if (e.pointerId === stickId) {
      touchX = touchY = 0;
      stickId = null;
      stick.style.transform = "";
      idle();
    }
  };
  function draw() {
    camera.position.set(x, 1.66, position);
    const theta = heading + yaw,
      phi = elevation + pitch;
    dir.set(
      -Math.cos(theta) * Math.cos(phi),
      Math.sin(phi),
      Math.sin(theta) * Math.cos(phi),
    );
    camera.lookAt(
      controls.target.copy(camera.position).addScaledVector(dir, 25),
    );
    canvas.dataset.eye = [x, position].map((n) => n.toFixed(3)).join(",");
    refresh();
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!enabled) return;
    drag = [e.clientX, e.clientY, yaw, pitch];
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!enabled || !drag) return;
    yaw = drag[2] - (e.clientX - drag[0]) * 0.005;
    pitch = MathUtils.clamp(
      drag[3] + (e.clientY - drag[1]) * 0.004,
      -1.5,
      1.05,
    );
    draw();
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, () => (drag = null));
  return {
    get enabled() {
      return enabled;
    },
    toggle(on) {
      release();
      enabled = on;
      panel.hidden = !on;
      controls.enabled = !on;
      if (on) {
        x = 1;
        position = 29;
        yaw = pitch = 0;
        draw();
      }
    },
    faceRoad() {
      x = 25.63;
      position = 21;
      yaw = -1.33 - heading;
      pitch = 0.03 - elevation;
      draw();
    },
    // Fixed views for comparing the same photos across revisions.
    station(i) {
      x = 25.63;
      position = i < 4 ? stations[i] : stations[0] - (i - 3) * 8.8;
      yaw = (i < 4 ? 0.32 : 0.13) - heading;
      pitch = 0.35 - elevation;
      draw();
    },
  };
}
