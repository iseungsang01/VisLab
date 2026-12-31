import * as T from "three";
const landmarks = [
  ["기둥 왼쪽 발", 10, 0, 1.18],
  ["기둥 오른쪽 발", 10, 0, -1.18],
  ["왼쪽 기둥 꼭대기", 10, 19.65, 1.18],
  ["오른쪽 기둥 꼭대기", 10, 19.65, -1.18],
  ["삼각형 꼭대기 중앙", 0, 11.3, 0],
  ["먼 쪽 발 중앙", -10, 0, 0],
];
export function fitGate(cam, controls, xy) {
  const camera = cam.clone();
  const apply = (c, v) => {
    c.position.set(...v.slice(0, 3));
    c.fov = v[5];
    c.updateProjectionMatrix();
    c.lookAt(0, v[3], v[4]);
    c.updateMatrixWorld();
  };
  const loss = (v) => {
    apply(camera, v);
    return Math.sqrt(
      landmarks.reduce((sum, [_, x, y, z], i) => {
        const q = new T.Vector3(x, y, z).project(camera);
        if (q.z > 1 || q.z < -1) return sum + 100;
        return (
          sum +
          (((q.x + 1) / 2 - xy[i][0]) * cam.aspect) ** 2 +
          ((1 - q.y) / 2 - xy[i][1]) ** 2
        );
      }, 0) / xy.length,
    );
  };
  let best = Infinity,
    sol,
    steps = 0;
  const before = loss([32, 2, -8, 10, 0, 60]);
  for (const side of [1, -1])
    for (const z of [-14, 0, 14])
      for (const f of [46, 70]) {
        let v = [side * 34, 2, z, 10, 0, f],
          score = loss(v),
          delta = [6, 1, 4, 2, 2, 6];
        for (let n = 0; n < 160; n++) {
          let ok = false;
          for (let i = 0; i < 6; i++)
            for (const s of [-1, 1]) {
              const w = v.slice();
              w[i] += s * delta[i];
              if (
                w[1] < 0.8 ||
                w[1] > 6 ||
                w[5] < 24 ||
                w[5] > 99 ||
                Math.abs(w[0]) < 14
              )
                continue;
              const e = loss(w);
              if (e < score) {
                v = w;
                score = e;
                ok = true;
              }
            }
          if (!ok) delta = delta.map((x) => x * 0.66);
          if (delta[0] < 0.0005 || score < 0.004) break;
          steps++;
        }
        if (score < best) {
          best = score;
          sol = v;
        }
      }
  apply(cam, sol);
  controls.target.set(0, sol[3], sol[4]);
  controls.update();
  return { before, best, sol, steps };
}
export function pointPicker(img, cam, controls, done) {
  let i = 0,
    points = [];
  const dialog = document.createElement("dialog");
  dialog.style.cssText =
    "padding:12px;max-width:92vw;background:#192427;color:white;border:0;border-radius:12px";
  const picture = img.cloneNode();
  picture.style.cssText =
    "display:block;max-width:84vw;max-height:67vh;cursor:crosshair";
  const text = document.createElement("p"),
    cancel = document.createElement("button");
  cancel.textContent = "취소";
  cancel.style.color = "white";
  cancel.onclick = () => dialog.close();
  dialog.append(text, picture, cancel);
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  const prompt = () =>
    (text.textContent =
      i +
      1 +
      "/6 · " +
      landmarks[i][0] +
      " 위치를 누르세요 (기둥이 가까운 측면 사진)");
  prompt();
  dialog.showModal();
  picture.onclick = (e) => {
    const r = picture.getBoundingClientRect(),
      a = img.naturalWidth / img.naturalHeight;
    points.push([
      0.5 +
        ((e.clientX - r.left) / r.width - 0.5) * Math.min(1, a / cam.aspect),
      0.5 +
        ((e.clientY - r.top) / r.height - 0.5) * Math.min(1, cam.aspect / a),
    ]);
    if (++i < 6) prompt();
    else {
      dialog.close();
      done(fitGate(cam, controls, points));
    }
  };
}
