import { Vector3, MathUtils } from "three";

// Station coordinates share one local frame. Distances are illustrative.

export function streetTour({ camera, controls, canvas, refresh, stepSize }) {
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
  function draw() {
    camera.position.set(25.63, 1.93, position);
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
    el("pin").setAttribute(
      "transform",
      "translate(88 " +
        (33 + ((position - a) * 84) / (b - a)) +
        ") rotate(" +
        (-theta * 180) / Math.PI +
        ")",
    );
    const label = Math.round((100 * (position - a)) / (b - a)) + "%";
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
    yaw = Math.atan2(-position, 25.63) - heading;
    pitch = Math.atan2(6, Math.hypot(25.63, position)) - elevation;
    draw();
  };
  el("mapStrip").onclick = (e) => {
    const rect = el("mapStrip").getBoundingClientRect();
    stop();
    seek(
      a + ((((e.clientY - rect.top) / rect.height) * 150 - 33) * (b - a)) / 84,
    );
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
      if (enabled) {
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
      enabled = on;
      panel.hidden = !on;
      controls.enabled = !on;
      drag = null;
      if (on) {
        yaw = pitch = 0;
        seek(a);
      }
    },
    station(i) {
      stop();
      yaw = pitch = 0;
      seek(stations[i]);
    },
  };
}
