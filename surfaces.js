import * as T from "three";

const requests = [];
export function texturesReady() {
  return Promise.all(requests);
}
const cache = new Map();
export function surface(key, u = 1, v = 1) {
  const id = [key, u, v].join("/");
  if (cache.has(id)) return cache.get(id);
  const loader = new T.TextureLoader();
  const textures = files[key].map((url, i) => {
    let done;
    requests.push(new Promise((r) => (done = r)));
    let t = loader.load(
      url.startsWith("data:")
        ? url
        : new URL("web/" + url, document.baseURI).href,
      () => {
        done();
        window.dispatchEvent(new Event("texture-ready"));
      },
      undefined,
      () => done(),
    );
    if (!i) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(u, v);
    t.anisotropy = 4;
    return t;
  });
  const result = {
    map: textures[0],
    normalMap: textures[1],
    roughnessMap: textures[2],
  };
  cache.set(id, result);
  return result;
}
import t00 from "./pbr/Metal009_Diffuse.jpg";
import t01 from "./pbr/Metal009_nor_gl.jpg";
import t02 from "./pbr/Metal009_Rough.jpg";
import t10 from "./pbr/concrete_tiles_Diffuse.jpg";
import t11 from "./pbr/concrete_tiles_nor_gl.jpg";
import t12 from "./pbr/concrete_tiles_Rough.jpg";
import t20 from "./pbr/asphalt_02_Diffuse.jpg";
import t21 from "./pbr/asphalt_02_nor_gl.jpg";
import t22 from "./pbr/asphalt_02_Rough.jpg";
import t30 from "./pbr/oak_veneer_01_Diffuse.jpg";
import t31 from "./pbr/oak_veneer_01_nor_gl.jpg";
import t32 from "./pbr/oak_veneer_01_Rough.jpg";
import grass from "./pbr/grass_ground_Diffuse.jpg";
import blades from "./pbr/grass_ground_nor_gl.jpg";
import rough from "./pbr/grass_ground_Rough.jpg";
const files = {
  grass_ground: [grass, blades, rough],
  Metal009: [t00, t01, t02],
  concrete_tiles: [t10, t11, t12],
  asphalt_02: [t20, t21, t22],
  oak_veneer_01: [t30, t31, t32],
};
