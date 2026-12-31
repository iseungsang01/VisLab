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
  const boxes = [],
    twigs = [],
    leaves = [];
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
  function branch(a, b, r) {
    const axis = b.clone().sub(a);
    temp.position.copy(a).lerp(b, 0.5);
    temp.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      axis.clone().normalize(),
    );
    temp.scale.set(r, axis.length(), r);
    temp.updateMatrix();
    twigs.push([temp.matrix.clone(), new T.Color(woody)]);
  }
  function tree(x, z, h, blossom = false) {
    const base = new T.Vector3(x, 0, z),
      fork = base.clone().add(new T.Vector3(0.04 * h, 0.36 * h, 0));
    branch(base, fork, h * 0.027);
    for (let j = 0; j < 10; j++) {
      const a = j * 2.4 + rand(),
        reach = h * (0.09 + rand() * 0.21),
        top = fork
          .clone()
          .add(
            new T.Vector3(
              reach * Math.sin(a),
              h * (0.23 + 0.23 * rand()),
              reach * Math.cos(a),
            ),
          );
      branch(fork, top, h * 0.014);
      for (let k = 0; k < 6; k++) {
        const scale = h * (0.18 + rand() * 0.16);
        const col = new T.Color().setHSL(
          blossom ? 0.965 + rand() * 0.032 : 0.19 + rand() * 0.085,
          blossom ? 0.53 : 0.47 + rand() * 0.25,
          blossom ? 0.61 + rand() * 0.18 : 0.12 + rand() * 0.18,
        );
        place(
          leaves,
          top.x + (rand() - 0.5) * h * 0.21,
          top.y + (rand() - 0.5) * h * 0.22,
          top.z + (rand() - 0.5) * h * 0.21,
          scale,
          scale * 0.88,
          1,
          col,
        );
      }
    }
  }
  tree(-0.86, -2.55, 0.77);
  tree(-1.23, -2.74, 0.67);
  for (let i = 0; i < 122; i++) {
    const a = i * 2.4,
      r = 5.4 + rand() * 2.9;
    tree(r * Math.sin(a), r * Math.cos(a), 0.23 + rand() * 0.44);
  }
  for (let i = 0; i < 22; i++) {
    const a = 0.43 + i * 0.258;
    tree(3.85 * Math.sin(a), 3.85 * Math.cos(a), 0.184 + rand() * 0.125, true);
  }
  for (let i = 0; i < 1500; i++) {
    const a = i * 2.4,
      r = 2.48 + rand() * 0.26,
      h = 0.049 + 0.032 * Math.sin(7 * a) + 0.04 * rand();
    place(
      leaves,
      r * Math.sin(a),
      h * 0.48,
      r * Math.cos(a),
      0.19,
      h,
      1,
      new T.Color().setHSL(0.21 + rand() * 0.056, 0.47, 0.16 + rand() * 0.19),
    );
  }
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
  batch(
    new T.CylinderGeometry(0.48, 1, 1, 6),
    new T.MeshLambertMaterial(),
    twigs,
    false,
  );
  const crown = document.createElement("canvas");
  crown.width = crown.height = 192;
  const brush = crown.getContext("2d");
  for (let i = 0; i < 3800; i++) {
    const a = rand() * 6.28,
      r = rand() ** 0.6 * (80 + 8 * Math.sin(7 * a) + 5 * Math.cos(14 * a)),
      x = 96 + r * Math.sin(a),
      y = 96 + r * Math.cos(a);
    const value = Math.round(68 + (192 - y) * 0.67 + rand() * 60);
    brush.fillStyle = "rgb(" + value + "," + value + "," + value + ")";
    brush.fillRect(x, y, 2 + rand() * 5, 2 + rand() * 4);
  }
  const map = new T.CanvasTexture(crown);
  map.colorSpace = T.SRGBColorSpace;
  const foliage = new T.MeshBasicMaterial({ map, alphaTest: 0.34 });
  foliage.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      `
 vec4 center=modelViewMatrix*instanceMatrix[3];
 center.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
 vec4 mvPosition=center;
 gl_Position=projectionMatrix*center;`,
    );
  };
  const canopies = batch(new T.PlaneGeometry(), foliage, leaves, false);
  canopies.frustumCulled = false;
  floor.material.color.setHex(0xe4cfb2);
  floor.material.map.repeat.set(110, 110);
  sun.position.set(-6.3, 7, 4.7);
  sun.intensity = 3.56;
  hemi.intensity = 1.02;
  return park;
}
