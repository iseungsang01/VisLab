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
  const el = (id) => document.getElementById(id);
  const panel = el("tour"),
    play = el("play"),
    slider = el("distance");
  const a = stations[0],
    b = stations.at(-1);
  let enabled = false,
    position = a,
    run = false,
    request = 0,
    then = 0,
    yaw = 0,
    pitch = 0,
    drag = null;
  const heading = Math.atan2(8.48, 25.63),
    elevation = Math.atan2(9.87, Math.hypot(25.63, 8.48));
  const dir = new Vector3();
  let x = 25.63,
    free = false,
    keyFrame = 0,
    lastKey = 0;
  const keys = new Set();
  const solids = [
    [20.3, tuning.busZ, 1.6, 5.66],
    [-9, 28, 1.6, 5.66],
    [20, tuning.carZ, 1.33, 2.55],
    [14.7, -21, 1.33, 2.55],
    [10, 0, 3.15, 2.1],
    [-9.6, 0, 3.05, 2.1],
    [12, tuning.pineZ, 0.72, 0.75],
  ];
  for (const side of [-1, 1]) {
    for (const z of [-26, tuning.lampZ, 6, 23])
      solids.push([16 * side, z, 0.4, 0.4]);
    for (const z of [-2.45, -1.5, 1.5, 2.45])
      solids.push([11 * side, z, 0.55, 0.55]);
  }
  const blocked = (px, pz) =>
    solids.some(
      ([cx, cz, w, d]) => Math.abs(px - cx) < w && Math.abs(pz - cz) < d,
    );
  function release() {
    keys.clear();
    cancelAnimationFrame(keyFrame);
    keyFrame = 0;
    lastKey = 0;
  }
  function walk(now) {
    keyFrame = 0;
    if (
      !enabled ||
      !keys.size ||
      document.hidden ||
      document.querySelector("dialog[open]")
    )
      return release();
    const dt = lastKey ? Math.min(0.05, (now - lastKey) / 1000) : 0;
    lastKey = now;
    const forward = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    const right = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
    const length = Math.hypot(forward, right),
      theta = heading + yaw;
    if (length) {
      const stride =
        (dt * (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 6 : 3.2)) /
        length;
      const nx = MathUtils.clamp(
        x + (-Math.cos(theta) * forward - Math.sin(theta) * right) * stride,
        -17.7,
        26.25,
      );
      const nz = MathUtils.clamp(
        position +
          (Math.sin(theta) * forward - Math.cos(theta) * right) * stride,
        -30,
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
    if (!free) {
      stop();
      free = true;
      play.textContent = "경로 복귀";
    }
    if (e.shiftKey && !keys.has("ShiftRight")) keys.add("ShiftLeft");
    if (!keyFrame) keyFrame = requestAnimationFrame(walk);
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
    if (![...keys].some((k) => k.startsWith("Key"))) release();
  });
  window.addEventListener("blur", release);
  document.addEventListener("visibilitychange", release);

  function draw() {
    camera.position.set(x, 1.93, position);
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
    slider.value = position;
    canvas.dataset.eye = [x, position].map((n) => n.toFixed(3)).join(",");

    el("pin").setAttribute(
      "transform",
      "translate(" +
        (88 + (x - 25.63) * 1.67) +
        " " +
        (65 + position * 1.95) +
        ") rotate(" +
        (-theta * 180) / Math.PI +
        ")",
    );
    const label = free
      ? "자유 이동"
      : Math.round((100 * (position - a)) / (b - a)) + "%";
    if (el("distanceText").textContent !== label)
      el("distanceText").textContent = label;
    refresh();
  }
  function stop() {
    run = false;
    cancelAnimationFrame(request);
    play.textContent = position >= b ? "다시 걷기" : "자동 이동";
    then = 0;
  }
  function seek(z) {
    release();
    x = 25.63;
    free = false;
    position = MathUtils.clamp(z, a, b);
    draw();
    if (position >= b) stop();
    else if (!run) play.textContent = "자동 이동";
  }
  function tick(now) {
    if (!run) return;
    if (then)
      seek(
        position + Math.min(now - then, 70) * 0.002 * Number(el("speed").value),
      );
    then = now;
    if (run) request = requestAnimationFrame(tick);
  }
  play.onclick = () => {
    if (free) {
      seek(position);
      return;
    }
    if (run) return stop();
    if (position >= b) seek(a);
    run = true;
    play.textContent = "일시정지";
    request = requestAnimationFrame(tick);
  };
  slider.min = a;
  slider.max = b;
  slider.step = 0.01;
  slider.oninput = () => {
    stop();
    seek(+slider.value);
  };
  function step(sign) {
    stop();
    const next =
      sign > 0
        ? stations.find((z) => z > position + 0.02)
        : stations.findLast((z) => z < position - 0.02);
    seek(next ?? (sign > 0 ? b : a));
  }
  el("prev").onclick = () => step(-1);
  el("next").onclick = () => step(1);
  el("aim").onclick = () => {
    yaw = Math.atan2(-position, x) - heading;
    pitch = Math.atan2(6, Math.hypot(x, position)) - elevation;
    draw();
  };
  el("mapStrip").onclick = (e) => {
    const rect = el("mapStrip").getBoundingClientRect();
    stop();
    seek((((e.clientY - rect.top) / rect.height) * 150 - 65) / 1.95);
  };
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
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (enabled && !free) {
        e.preventDefault();
        stop();
        seek(position - e.deltaY * 0.012);
      }
    },
    { passive: false },
  );
  window.addEventListener("keydown", (e) => {
    if (
      !enabled ||
      document.querySelector("dialog[open]") ||
      e.target.matches("input,select,button")
    )
      return;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      step(e.key === "ArrowUp" ? 1 : -1);
    }
  });
  return {
    get enabled() {
      return enabled;
    },
    toggle(on) {
      stop();
      release();
      enabled = on;
      panel.hidden = !on;
      controls.enabled = !on;
      drag = null;
      if (on) {
        yaw = pitch = 0;
        seek(a);
      }
    },
    faceRoad() {
      yaw = -1.65;
      pitch = -0.32;
      draw();
    },
    station(i) {
      stop();
      yaw = pitch = 0;
      seek(stations[i]);
    },
  };
}
