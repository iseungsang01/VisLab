import * as T from "three";
import oak from "./pbr/oak.webp";
import ash from "./pbr/ash.webp";
import wide from "./pbr/wide.webp";
import high from "./pbr/high.webp";
import pine from "./pbr/evergreen.webp";
import bush from "./pbr/bush.webp";

// Pre-rendered EZ Tree crowns. Face the observer without tilting the trunks.
export function grove(parent, placements, refresh, partition) {
  const loader = new T.TextureLoader(),
    items = [oak, ash, wide, high, pine, bush];
  const plane = new T.PlaneGeometry(1, 1);
  const ready = [];
  const pivot = new T.Object3D();
  const maps = items.map((src, index) => {
    let complete;
    ready.push(new Promise((done) => (complete = done)));
    const map = loader.load(
      src.startsWith("data:")
        ? src
        : new URL("web/" + src, document.baseURI).href,
      () => {
        complete();
        refresh();
      },
      undefined,
      () => complete(),
    );
    map.colorSpace = T.SRGBColorSpace;
    const group = placements.filter((t) => t[3] === index);
    if (!group.length) return map;
    const material = new T.MeshBasicMaterial({
      map,
      side: T.DoubleSide,
      alphaTest: 0.31,
    });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <project_vertex>",
        `
 vec4 center=modelViewMatrix*instanceMatrix[3];
 vec3 up=normalize(modelViewMatrix[1].xyz);
 vec3 tangent=normalize(cross(up,vec3(0.,0.,1.)));
 vec4 mvPosition=center+vec4(tangent*position.x*instanceMatrix[0].x+up*position.y*instanceMatrix[1].y,0.);
 gl_Position=projectionMatrix*mvPosition;`,
      );
    };
    const mesh = new T.InstancedMesh(plane, material, group.length);
    group.forEach(([x, z, h, k, width = 1, brightness = 1, y = 0], i) => {
      pivot.position.set(x, y + h * 0.495, z);
      pivot.scale.set(h * width, h, 1);
      pivot.updateMatrix();
      mesh.setMatrixAt(i, pivot.matrix);
      mesh.setColorAt(i, new T.Color().setScalar(brightness));
    });
    mesh.castShadow = true;
    if (partition) partition(parent, mesh);
    else parent.add(mesh);
    return map;
  });
  return { bush: maps.at(-1), ready: Promise.all(ready) };
}
