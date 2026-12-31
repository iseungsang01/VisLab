import { grove } from "./vegetation.js";
import * as T from "three";
import grassUrl from "./pbr/grass_ground_Diffuse.jpg";

// Distances are normalized to the tower height. Landscape beyond the photographed sector is illustrative.
export function grounds(scene, floor, sun, hemi, refresh) {
  const park = new T.Group();
  scene.add(park);
  let seed = 5237;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function mesh(g, m, x = 0, y = 0, z = 0) {
    const part = new T.Mesh(g, m);
    part.position.set(x, y, z);
    park.add(part);
    return part;
  }
  const fog = new T.FogExp2(0xc4d6e1, 0.045);
  scene.fog = fog;
  const sky = mesh(
    new T.SphereGeometry(32, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `
 varying vec3 v;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
 void main(){
 vec3 d=normalize(v);
 vec2 p=d.xz/(.22+max(d.y,0.))*3.;
 float n=0.,w=.51;
 for(int i=0;i<6;i++){n+=w*noise(p);p=p*2.04+2.7;w*=.5;}
 vec3 col=mix(vec3(.72,.835,.93),vec3(.11,.365,.73),smoothstep(-.04,.42,d.y));
 col=mix(col,vec3(.99,.98,.94),.65*smoothstep(.46,.81,n));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  sky.renderOrder = -1;
  // Overlapping ridges soften toward the horizon.
  for (let layer = 0; layer < 3; layer++) {
    const geom = new T.PlaneGeometry(1, 1, 512, 8),
      p = geom.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = (p.getX(i) + 0.5) * 2 * Math.PI,
        t = p.getY(i) + 0.5;
      const h =
        0.62 +
        layer * 0.25 +
        0.125 * Math.cos(9 * a + layer) +
        0.115 * Math.sin(23 * a + layer * 6) +
        0.044 * Math.cos(77 * a) +
        0.081 * rand();
      const r = 8 + layer * 3 + 2.4 * t + 0.17 * rand();
      p.setXYZ(i, r * Math.sin(a), t * h - 0.06, r * Math.cos(a));
    }
    geom.computeVertexNormals();
    mesh(
      geom,
      new T.MeshLambertMaterial({
        side: T.DoubleSide,
        map: floor.material.map,
        color: [0x374f47, 0x415e5a, 0x476787][layer],
      }),
    );
  }
  const tex = new T.TextureLoader().load(
    grassUrl.startsWith("data:")
      ? grassUrl
      : new URL("web/" + grassUrl, document.baseURI).href,
    refresh,
  );
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(68, 68);
  tex.anisotropy = 8;
  const lawn = mesh(
    new T.RingGeometry(1.18, 22, 180, 26),
    new T.MeshStandardMaterial({ color: 0x9ac667, map: tex, roughness: 1 }),
    0,
    0.0004,
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.receiveShadow = true;
  const path = mesh(
    new T.RingGeometry(1.65, 1.92, 150),
    new T.MeshStandardMaterial({ color: 0xd2b992, map: floor.material.map }),
    0,
    0.001,
  );
  path.rotation.x = -Math.PI / 2;
  path.receiveShadow = true;
  // Contact darkening under the plinth and transition from dusty earth to lawn.
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d");
  for (let i = 0; i < 23; i++) {
    ctx.fillStyle = "rgba(39,26,14,.065)";
    ctx.fillRect(123 - i, 123 - i, 266 + 2 * i, 266 + 2 * i);
  }
  const shade = new T.CanvasTexture(c);
  const ao = mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: shade,
      transparent: true,
      depthWrite: false,
    }),
    0,
    0.00025,
  );
  ao.rotation.set(-Math.PI / 2, 0.41, 0, "YXZ");
  const boxes = [];
  const temp = new T.Object3D();
  function place(list, x, y, z, w, h, d, color, angle = 0) {
    temp.position.set(x, y, z);
    temp.rotation.set(0, angle, 0);
    temp.scale.set(w, h, d);
    temp.updateMatrix();
    list.push([temp.matrix.clone(), new T.Color(color)]);
  }
  const woody = 0x533c28;
  for (let i = 0; i < 134; i++) {
    const a = (i * 2 * Math.PI) / 134;
    if (Math.cos(a) > 0.82) continue;
    const x = 1.62 * Math.sin(a),
      z = 1.62 * Math.cos(a);
    place(boxes, x, 0.036, z, 0.014, 0.076, 0.014, woody, a);
    for (const y of [0.025, 0.057])
      place(boxes, x, y, z, 0.077, 0.006, 0.008, 0x735539, a);
  }
  const trees = [
    [-0.91, -2.65, 0.91, 2, 1.12, 1.5],
    [-1.39, -2.96, 0.73, 0, 0.98, 1.67],
    [-0.61, -2.82, 0.57, 3, 0.86, 1.12],
  ];
  for (let i = 0; i < 69; i++) {
    const a = i * 2.4,
      r = 5.3 + rand() * 3.3;
    trees.push([
      r * Math.sin(a),
      r * Math.cos(a),
      0.28 + rand() * 0.58,
      i % 5,
      0.76 + rand() * 0.39,
      1.03 + rand() * 0.73,
    ]);
  }
  for (let i = 0; i < 190; i++) {
    const a = i * 2.4,
      r = 2.68 + rand() * 0.26;
    trees.push([
      r * Math.sin(a),
      r * Math.cos(a),
      0.069 + rand() * 0.1,
      5,
      1.54,
      1.16 + rand() * 0.55,
    ]);
  }
  park.userData.ready = grove(park, trees, refresh).ready;
  function batch(g, m, items, cast) {
    const b = new T.InstancedMesh(g, m, items.length);
    items.forEach(([matrix, color], i) => {
      b.setMatrixAt(i, matrix);
      b.setColorAt(i, color);
    });
    b.castShadow = cast;
    b.receiveShadow = cast;
    park.add(b);
    return b;
  }
  batch(new T.BoxGeometry(), new T.MeshLambertMaterial(), boxes, true);
  floor.material.color.setHex(0xe4cfb2);
  floor.material.map.repeat.set(110, 110);
  sun.position.set(-6.3, 7, 4.7);
  sun.intensity = 3.56;
  hemi.intensity = 1.02;
  return park;
}
