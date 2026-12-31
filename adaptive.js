// Sample intervals only during real interactive changes. Static scenes don't run a loop.
export function adaptive(renderer, container, draw) {
  const canvas = renderer.domElement;
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  let ratio = 1,
    last = 0,
    elapsed = 0,
    count = 0,
    timer;
  function apply() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(container.clientWidth * dpr * ratio)),
      h = Math.max(1, Math.round(container.clientHeight * dpr * ratio));
    if (canvas.width !== w || canvas.height !== h)
      renderer.setSize(w, h, false);
  }
  function full() {
    clearTimeout(timer);
    ratio = 1;
    last = elapsed = count = 0;
    apply();
  }
  function motion() {
    const now = performance.now(),
      dt = now - last;
    if (dt < 4) return;
    if (last && dt < 200) {
      elapsed += dt;
      count++;
      if (count >= 18) {
        const ms = elapsed / count;
        const next =
          ms > 19.4
            ? Math.max(0.8, ratio - 0.1)
            : ms < 17
              ? Math.min(1, ratio + 0.1)
              : ratio;
        if (next !== ratio) {
          ratio = next;
          apply();
        }
        count = elapsed = 0;
      }
    } else count = elapsed = 0;
    last = now;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const resized = ratio !== 1;
      full();
      if (resized) draw();
    }, 220);
  }
  return { motion, full };
}
export function frameQueue(draw) {
  let pending = false,
    next = 0;
  const period = 1000 / 60;
  function run(now) {
    if (now < next - 0.6) {
      requestAnimationFrame(run);
      return;
    }
    pending = false;
    next = now - next > period ? now + period : next + period;
    draw();
  }
  return () => {
    if (!pending) {
      pending = true;
      requestAnimationFrame(run);
    }
  };
}
