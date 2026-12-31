export function referenceView(container, controls) {
  const layer = document.createElement("div");
  layer.style.cssText =
    "position:absolute;inset:0;pointer-events:none;z-index:1;display:none";
  const image = new Image();
  image.style.cssText =
    "width:100%;height:100%;object-fit:contain;background:#15171b";
  const line = document.createElement("div");
  line.style.cssText =
    "position:absolute;top:0;bottom:0;width:2px;background:white;box-shadow:0 0 4px #0008";
  layer.append(image, line);
  container.append(layer);
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "image/jpeg,image/png,image/webp";
  file.hidden = true;
  const trigger = document.createElement("button");
  trigger.textContent = "목표 사진";
  const bar = document.createElement("div");
  bar.style.cssText =
    "position:absolute;top:64px;left:50%;transform:translateX(-50%);max-width:94%;width:max-content;align-items:center;gap:6px;padding:5px 10px;background:#191c21e8;color:white;border-radius:10px;z-index:5;font-size:12px;display:none";
  bar.innerHTML =
    '<span>목표</span><input type=range min=0 max=100 value=50 aria-label="목표 비율" style="width:clamp(70px,14vw,210px);margin:0;padding:0"><span>현재</span><button style="color:white;background:#39424b;padding:5px">겹치기</button><button aria-label="비교 닫기" style="color:white;background:#39424b;padding:5px">✕</button>';
  const slider = bar.querySelector("input"),
    [toggle, close] = bar.querySelectorAll("button");
  let blend = false,
    url = "",
    serial = 0;
  function update() {
    layer.style.clipPath = blend
      ? "none"
      : "inset(0 " + (100 - slider.value) + "% 0 0)";
    layer.style.opacity = blend ? slider.value / 100 : 1;
    line.style.left = "calc(" + slider.value + "% - 2px)";
    line.style.display = blend ? "none" : "block";
    toggle.textContent = blend ? "분할" : "겹치기";
  }
  slider.oninput = update;
  toggle.onclick = () => {
    blend = !blend;
    update();
  };
  close.onclick = () => {
    layer.style.display = bar.style.display = "none";
    trigger.textContent = "다시 비교";
  };
  trigger.onclick = () => {
    if (url && layer.style.display === "none") {
      show();
      return;
    }
    file.click();
  };
  function show() {
    layer.style.display = "block";
    bar.style.display = "flex";
    trigger.textContent = "사진 교체";
    update();
  }
  file.onchange = async () => {
    const f = file.files[0];
    if (!f) return;
    file.value = "";
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return;
    const next = URL.createObjectURL(f),
      probe = new Image();
    probe.src = next;
    try {
      await probe.decode();
    } catch {
      URL.revokeObjectURL(next);
      alert("사진을 열 수 없습니다.");
      return;
    }
    if (url) URL.revokeObjectURL(url);
    url = next;
    serial++;
    image.src = url;
    await image.decode();
    show();
  };
  controls.append(trigger, file);
  container.append(bar);
  return {
    image,
    get id() {
      return serial;
    },
    snapshot() {
      if (!url) return null;
      const c = document.createElement("canvas"),
        s = Math.min(
          1,
          1600 / Math.max(image.naturalWidth, image.naturalHeight),
        );
      c.width = Math.max(1, image.naturalWidth * s);
      c.height = Math.max(1, image.naturalHeight * s);
      c.getContext("2d").drawImage(image, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.94);
    },
  };
}
