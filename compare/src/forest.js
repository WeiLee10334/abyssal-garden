// The mist forest again, at about the size of one viewpoint of the main scene, in the photo-scanned way: the shapes,
// the placing, the wind and the light are still made by this program; every surface is a scan from Poly Haven (CC0),
// fetched when the page opens. Giant trunks are built here and wrapped in scanned bark, because scanned whole trees
// run to hundreds of megabytes; their foliage is a scanned plant rendered once into a picture and hung on cards.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const Q = new URLSearchParams(location.search), RES = Q.get('res') === '1k' ? '1k' : '2k', DENS = Math.min(2, Math.max(0.25, +Q.get('density') || 1));
const PH = 'https://dl.polyhaven.org/file/ph-assets/', $ = (id) => document.getElementById(id);
const { sin, cos, PI, hypot, floor, min, max, round, exp, pow, abs, atan2, sqrt } = Math;
let seed = 20261130; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + (b - a) * rnd();

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.info.autoReset = false; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const MAXA = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.08, 400);
const FOG = new THREE.Color(0xa9b8a6);
scene.background = FOG; scene.fog = new THREE.FogExp2(FOG, 0.0165);
const SUND = new THREE.Vector3(0.5, 1, -0.42).normalize(), sun = new THREE.DirectionalLight(0xffe6bd, 5.5);
const SHN = renderer.capabilities.maxTextureSize >= 8192 ? 8192 : 4096, SHW = 92;
sun.castShadow = true; sun.shadow.mapSize.set(SHN, SHN); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
{ const c = sun.shadow.camera; c.left = c.bottom = -SHW; c.right = c.top = SHW; c.near = 20; c.far = 280; }
scene.add(sun, sun.target, new THREE.HemisphereLight(0xc4d2c2, 0x2c2a1c, 0.35));

// ---------------------------------------------------------------- the land
const SIZE = 210, TILE = 2.6;
const H = (x, z) => 2.4 * sin(x * 0.031 + 1.3) * cos(z * 0.027 - 0.4) + 1.2 * sin(x * 0.067 + z * 0.051 + 2) + 0.45 * sin(x * 0.19 + 0.7) * sin(z * 0.17) + 0.1 * sin(x * 0.61 + z * 0.47);
// value noise for placing things in patches
const hsh = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
const vn = (x, y, s) => { const xi = floor(x), yi = floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return hsh(xi, yi, s) * (1 - a) * (1 - b) + hsh(xi + 1, yi, s) * a * (1 - b) + hsh(xi, yi + 1, s) * (1 - a) * b + hsh(xi + 1, yi + 1, s) * a * b; };
const patch = (x, z, f, s) => vn(x * f, z * f, s) * 0.65 + vn(x * f * 2.7, z * f * 2.7, s + 5) * 0.35;

// ---------------------------------------------------------------- loading
const manager = new THREE.LoadingManager(), TL = new THREE.TextureLoader(manager);
manager.onProgress = (u, n, t) => { $('load').textContent = `載入掃描素材 ${n} / ${t}`; };
manager.onError = (u) => { $('load').textContent = '有素材載入失敗：' + u.split('/').pop(); };
// the models name their textures by a relative path; Poly Haven keeps them in another folder
manager.setURLModifier((u) => u.replace(/Models\/gltf\/(\w+)\/(\w+)\/textures\//, 'Models/jpg/$1/$2/'));
const tex = (id, map, res, srgb) => { const t = TL.load(`${PH}Textures/jpg/${res}/${id}/${id}_${map}_${res}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXA; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const set = (id, res, diff = 'diff') => ({ diff: tex(id, diff, res, true), nor: tex(id, 'nor_gl', res), arm: tex(id, 'arm', res) });
// mossy ground with twigs; dark wet leaf litter; cedar bark
const MOSS = set('forest_leaves_02', RES, 'diffuse'), EARTH = set('forest_leaves_03', '1k'), BARK = set('japanese_cedar_bark', RES);
new RGBELoader(manager).load(`${PH}HDRIs/hdr/1k/mossy_forest_1k.hdr`, (t) => { t.mapping = THREE.EquirectangularReflectionMapping; scene.environment = t; scene.environmentIntensity = 0.55; });
// every model is a set of separate plants or stones: each is lifted out, stood on the origin, and kept with its size
const ASSET = {}, GL = new GLTFLoader(manager);
for (const id of ['fern_02', 'grass_medium_01', 'moss_01', 'shrub_03', 'shrub_sorrel_01', 'weed_plant_02', 'nettle_plant', 'dead_tree_trunk', 'tree_stump_01', 'rock_moss_set_01', 'rock_moss_set_02', 'dry_branches_medium_01'])
  GL.load(`${PH}Models/gltf/1k/${id}/${id}_1k.gltf`, (g) => {
    const out = ASSET[id] = []; g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone().applyMatrix4(o.matrixWorld); geo.computeBoundingBox();
      if (/dead_tree_trunk/.test(id)) { const q = geo.boundingBox.getSize(new THREE.Vector3()); if (q.y > max(q.x, q.z)) { geo.rotateZ(PI / 2); geo.computeBoundingBox(); } }   // scanned standing: laid down
      const b = geo.boundingBox, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
      geo.translate(-c.x, -b.min.y, -c.z); geo.computeBoundingSphere();
      const m = o.material; if (m.map) m.map.anisotropy = MAXA;
      out.push({ geo, mat: m, tris: (geo.index ? geo.index.count : geo.attributes.position.count) / 3, h: s.y, w: max(s.x, s.z) });
    });
  });

// ---------------------------------------------------------------- shader pieces
const NOISE = `
float gh(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); }
float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gh(i), gh(i + vec2(1., 0.)), f.x), mix(gh(i + vec2(0., 1.)), gh(i + vec2(1., 1.)), f.x), f.y); }
float gfbm(vec2 p) { return gn(p) * .5 + gn(p * 2.03 + 7.) * .3 + gn(p * 4.1 + 13.) * .2; }`;
// wind: every plant leans from its root, more the farther a point is from the root; gusts cross the forest as waves;
// leaves flutter on top. uWind: reach of the plant (m), how far it leans (m), flutter (m)
const uTime = { value: 0 }, uGale = { value: Math.min(3, Math.max(0, Q.has('wind') ? +Q.get('wind') : 1)) };   // uGale: strength of the wind, set with - and =
function windify(mat, reach, lean, flutter) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = uTime; s.uniforms.uGale = uGale; s.uniforms.uWind = { value: new THREE.Vector3(reach, lean, flutter) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uGale; uniform vec3 uWind;').replace('#include <project_vertex>', `
      vec4 mvPosition = vec4(transformed, 1.0); vec3 wRoot = vec3(0.);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition; wRoot = instanceMatrix[3].xyz;
      #endif
      vec4 wp = modelMatrix * mvPosition; wRoot = (modelMatrix * vec4(wRoot, 1.)).xyz;
      float wk = min(length(wp.xyz - wRoot) / uWind.x, 1.5);
      float wg = sin(dot(wRoot.xz, vec2(.045, .028)) - uTime * .55); wg = .25 + .75 * wg * wg;
      wg *= .6 + .4 * sin(dot(wRoot.xz, vec2(-.013, .021)) + uTime * .17);
      float ws = sin(uTime * 1.3 + wRoot.x * .9 + wRoot.z * 1.3) * .6 + sin(uTime * 2.7 + wRoot.z * 1.7 + wRoot.x * .4) * .25;
      float wb = wk * wk * uWind.y * wg * (1. + .6 * ws) * uGale;
      wp.xz += vec2(.92, .39) * wb; wp.y -= wb * wb * .4 / uWind.x;
      wp.xyz += vec3(sin(uTime * 4.7 + wp.x * 7. + wp.y * 5.), sin(uTime * 3.9 + wp.z * 6.) * .5, sin(uTime * 5.3 + wp.z * 7. + wp.x * 3.)) * uWind.z * wk * wg * uGale;
      mvPosition = viewMatrix * wp;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => 'wind';
  return mat;
}
// leaves and blades are cut out of their pictures; shadows are cut the same way, and blow with the plant
function foliage(mat, reach, lean, flutter, alpha = 0.4, shade = 0) {
  mat.transparent = false; mat.depthWrite = true; mat.alphaTest = alpha; mat.alphaToCoverage = true; mat.side = THREE.DoubleSide;
  mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(0.5, 0.56, 0.3); mat.emissiveIntensity = 0.5;   // light through the leaf
  windify(mat, reach, lean, flutter);
  const dm = windify(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: min(alpha + shade, 0.9) }), reach, lean, flutter);
  dm.customProgramCacheKey = () => 'windDepth';
  return dm;
}

// the ground: moss and bare earth with litter, mixed in patches; each also mixed with itself at another size so that
// the picture does not visibly repeat
function groundMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: MOSS.diff, normalMap: MOSS.nor, roughnessMap: MOSS.arm, aoMap: MOSS.arm, normalScale: new THREE.Vector2(1.3, 1.3) });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { mapB: { value: EARTH.diff }, norB: { value: EARTH.nor }, armB: { value: EARTH.arm } });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D mapB, norB, armB;${NOISE}\nfloat gBlend;`)
      .replace('#include <map_fragment>', `
        float n1 = gfbm(vMapUv * .13), n2 = gfbm(vMapUv * .53 + 9.);
        gBlend = smoothstep(.52, .68, n1 * .7 + n2 * .3);
        vec2 uv2 = vMapUv * .23 + vec2(.37, .61);
        vec3 ca = mix(texture2D(map, vMapUv).rgb, texture2D(map, uv2).rgb, .4);
        vec3 cb = mix(texture2D(mapB, vMapUv * .8).rgb, texture2D(mapB, uv2 * 1.3).rgb, .4);
        diffuseColor.rgb *= mix(ca * vec3(.6, .9, .46), cb * .8, gBlend) * mix(.7, 1.1, n2);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * mix(texture2D(roughnessMap, vRoughnessMapUv).g, texture2D(armB, vRoughnessMapUv * .8).g, gBlend);')
      .replace('#include <normal_fragment_maps>', `
        vec3 mapN = mix(texture2D(normalMap, vNormalMapUv).xyz, texture2D(norB, vNormalMapUv * .8).xyz, gBlend) * 2.0 - 1.0;
        mapN.xy *= normalScale; normal = normalize(tbn * mapN);`);
  };
  return m;
}
// the trunks: bark, with moss creeping up from the roots in patches
function barkMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: BARK.diff, normalMap: BARK.nor, roughnessMap: BARK.arm, aoMap: BARK.arm, normalScale: new THREE.Vector2(1.7, 1.7) });
  m.onBeforeCompile = (s) => {
    s.uniforms.mossMap = { value: MOSS.diff };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 tw = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        tw = instanceMatrix * tw;
      #endif
      vTp = vec3((modelMatrix * tw).xz, position.y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vTp; uniform sampler2D mossMap;${NOISE}`)
      .replace('#include <map_fragment>', `
        vec3 bc = texture2D(map, vMapUv).rgb;
        float mh = smoothstep(9., .2, vTp.z), mn = gfbm(vTp.xy * .9 + vTp.z * .35);
        float moss = smoothstep(.34, .62, mh * .95 + (mn - .5) * .9) * smoothstep(.0, .09, dot(bc, vec3(.33)) + .03);
        diffuseColor.rgb *= mix(bc * mix(.75, 1.05, mn), texture2D(mossMap, vMapUv * 1.9).rgb * vec3(.5, .95, .32) * 1.15, moss * .88);`);
  };
  return m;
}

// ---------------------------------------------------------------- shapes made here
// a giant trunk: buttressed roots flaring into the ground, a slow taper, a slight lean
function trunkGeo(R, Ht) {
  const RS = 64, HS = 48, pos = [], uv = [], idx = [], lobes = 4 + floor(rnd() * 4), ph = rnd() * 6.28, la = rnd() * 6.28, lean = rr(0.5, 2.2), nU = max(2, round(2 * PI * R / 2.3));
  for (let j = 0; j <= HS; j++) {
    const y = -1.5 + pow(j / HS, 2.3) * (Ht + 1.5), yy = max(y, 0), taper = 1 - 0.6 * yy / Ht, flare = 1.5 * exp(-yy / 1.25) + 0.25 * exp(-yy / 5), k = (yy / Ht) ** 2 * lean;
    for (let i = 0; i <= RS; i++) {
      const a = i / RS * 2 * PI, lob = 0.5 + 0.5 * cos(lobes * a + ph + yy * 0.12), r = R * (taper + flare * (0.2 + 0.8 * lob * lob)) * (1 + 0.035 * sin(a * 3 + yy * 0.8 + ph) + 0.02 * sin(a * 7 - yy * 1.7));
      pos.push(cos(la) * k + cos(a) * r, y, sin(la) * k + sin(a) * r); uv.push(i / RS * nU, y / 2.7);
    }
  }
  for (let j = 0; j < HS; j++) for (let i = 0; i < RS; i++) { const a = j * (RS + 1) + i, b = a + 1, c = a + RS + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let j = 0; j <= HS; j++) { const a = j * (RS + 1), b = a + RS, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
// a spray of boughs: five cards leaning out and up from one point, each carrying the picture of a leafy branch
function sprayGeo() {
  const pos = [], uv = [], nor = [], idx = [];
  for (let k = 0; k < 5; k++) {
    const az = k * 1.2566 + rr(-0.3, 0.3), el = rr(0.05, 0.75), d = new THREE.Vector3(cos(az) * cos(el), sin(el), sin(az) * cos(el)), s = new THREE.Vector3(-sin(az), rr(-0.25, 0.25), cos(az)).normalize().multiplyScalar(0.5), n = d.clone().multiplyScalar(0.35).add(new THREE.Vector3(0, 1, 0)).normalize(), o = pos.length / 3;
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { pos.push(d.x * v + s.x * (u * 2 - 1), d.y * v + s.y * (u * 2 - 1), d.z * v + s.z * (u * 2 - 1)); uv.push(u, v); nor.push(n.x, n.y, n.z); }
    idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
// the picture of a leafy branch: scanned plants fanned out from one point, rendered once from the side
function boughTexture() {
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20); cam.position.z = 8;
  const src = [...ASSET.nettle_plant, ...ASSET.shrub_03];
  for (let k = 0; k < 13; k++) {
    const p = src[floor(rnd() * src.length)], m = new THREE.Mesh(p.geo, new THREE.MeshBasicMaterial({ map: p.mat.map, alphaTest: 0.5, side: THREE.DoubleSide }));
    m.rotation.order = 'ZYX'; m.rotation.set(rr(-0.3, 0.3), rnd() * 6.28, (k / 12 - 0.5) * 1.75 + rr(-0.08, 0.08)); m.scale.setScalar(rr(0.75, 1.2) * 1.55 / p.h); m.position.set(0, -0.97, 0); sc.add(m);
  }
  const rt = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.setClearColor(0x243512, 0); renderer.clear(); renderer.render(sc, cam);
  renderer.setRenderTarget(null); renderer.toneMapping = tm; rt.texture.anisotropy = MAXA;
  return rt.texture;
}

// ---------------------------------------------------------------- building the forest
const TREES = [], M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const nearTree = (x, z, pad) => { for (const t of TREES) if (hypot(x - t.x, z - t.z) < t.r * pad + 0.25) return true; return false; };
// instances are kept in squares of 35 m, so that whole squares outside the view are skipped
function scatter(parts, list, depthOf, noShadow) {
  const cells = new Map();
  for (const it of list) { const k = it.v + ':' + floor(it.x / 35) + ':' + floor(it.z / 35); (cells.get(k) || cells.set(k, []).get(k)).push(it); }
  for (const arr of cells.values()) {
    const p = parts[arr[0].v], im = new THREE.InstancedMesh(p.geo, p.mat, arr.length);
    arr.forEach((it, i) => { QT.setFromAxisAngle(UP, it.a); if (it.tilt) QT.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), it.tilt)); M4.compose(new THREE.Vector3(it.x, it.y, it.z), QT, new THREE.Vector3(it.s, it.s * (it.sy || 1), it.s)); im.setMatrixAt(i, M4); });
    im.castShadow = !noShadow; im.receiveShadow = true; if (depthOf) im.customDepthMaterial = depthOf(p); im.computeBoundingSphere(); scene.add(im);
  }
  return list.length;
}
function build() {
  // ground
  const SEG = 336, gg = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-PI / 2), gp = gg.attributes.position, gu = gg.attributes.uv;
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); gp.setY(i, H(x, z)); gu.setXY(i, x / TILE, z / TILE); }
  gg.computeVertexNormals(); const ground = new THREE.Mesh(gg, groundMaterial()); ground.receiveShadow = true; scene.add(ground);

  // trees: none on the clearing where the visitor starts, none on the path through it
  const onPath = (x, z) => { const ax = 70, az = 22, t = min(1, max(0, ((x + 30) * ax + (z + 10) * az) / (ax * ax + az * az))); return hypot(x + 30 - ax * t, z + 10 - az * t) < 3.2; };
  for (let k = 0; k < 6000 && TREES.length < 170; k++) {
    const x = rr(-96, 96), z = rr(-96, 96), r = rr(0.75, 1.9) * (rnd() < 0.2 ? 0.55 : 1);
    if (hypot(x, z) < 7.5 || onPath(x, z) || [[9.5, -5.5], [-6.5, 5], [-3.5, -8.5]].some((q) => hypot(x - q[0], z - q[1]) < 5 + r) || TREES.some((t) => hypot(x - t.x, z - t.z) < 5.5 + (r + t.r) * 1.6)) continue;
    TREES.push({ x, z, r, a: rnd() * 6.28 });
  }
  // five girths of trunk, so that the bark keeps its true size on each
  const bark = barkMaterial(), VAR = [0.5, 0.85, 1.2, 1.55, 1.9].map((R) => ({ R, Ht: rr(38, 46) + R * 9 })).map((v) => ({ ...v, geo: trunkGeo(v.R, v.Ht) }));
  for (const t of TREES) t.v = VAR.reduce((b, v, i) => abs(v.R - t.r) < abs(VAR[b].R - t.r) ? i : b, 0);
  VAR.forEach((v, vi) => {
    const ts = TREES.filter((t) => t.v === vi), im = new THREE.InstancedMesh(v.geo, bark, ts.length);
    ts.forEach((t, i) => { const k = t.r / v.R; t.h = v.Ht * k; t.y = H(t.x, t.z) - 0.25; M4.compose(new THREE.Vector3(t.x, t.y, t.z), QT.setFromAxisAngle(UP, t.a), new THREE.Vector3(k, k, k)); im.setMatrixAt(i, M4); });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  });

  // crowns: branches reaching out of each trunk, a spray of boughs at the end of each
  const bough = boughTexture(), leafM = new THREE.MeshStandardMaterial({ map: bough, alphaTest: 0.38, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.75 });
  const leafD = foliage(leafM, 6, 0.85, 0.08, 0.38, 0.22);   // the crowns are thinner to the sun than to the eye, to let flecks of light through
  const sprays = [], limbs = [];
  for (const t of TREES) {
    const n = round(rr(12, 20) * (0.6 + 0.4 * t.r));
    for (let k = 0; k < n; k++) {
      const f = pow(rnd(), 0.8), y0 = t.y + t.h * (0.34 + 0.6 * f), a = rnd() * 6.28, d = rr(2.5, 9) * (1 - 0.45 * f) * (0.7 + 0.3 * t.r), rise = d * rr(0.05, 0.45);
      const e = new THREE.Vector3(t.x + cos(a) * d, y0 + rise, t.z + sin(a) * d), s0 = new THREE.Vector3(t.x, y0, t.z);
      sprays.push({ p: e, s: rr(4.2, 7.5) * (1 - 0.3 * f), a: rnd() * 6.28, c: rr(0.62, 1) });
      limbs.push({ s0, e, w: rr(0.14, 0.3) * (1 - 0.4 * f) * t.r });
    }
  }
  const sm = new THREE.InstancedMesh(sprayGeo(), leafM, sprays.length), col = new THREE.Color();
  sprays.forEach((s, i) => { M4.compose(s.p, QT.setFromEuler(new THREE.Euler(rr(-0.25, 0.25), s.a, rr(-0.25, 0.25))), new THREE.Vector3(s.s, s.s, s.s)); sm.setMatrixAt(i, M4); sm.setColorAt(i, col.setRGB(0.78 * s.c, 0.95 * s.c, 0.62 * s.c)); });
  sm.castShadow = true; sm.receiveShadow = true; sm.customDepthMaterial = leafD; sm.frustumCulled = false; scene.add(sm);
  const lg = new THREE.CylinderGeometry(0.3, 1, 1, 7, 1, true).translate(0, 0.5, 0), lm = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ map: BARK.diff, normalMap: BARK.nor, roughness: 0.95, color: 0x9a9088 }), limbs.length);
  limbs.forEach((l, i) => { const d = l.e.clone().sub(l.s0), len = d.length(); M4.compose(l.s0, QT.setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(l.w, len, l.w)); lm.setMatrixAt(i, M4); });
  lm.castShadow = true; lm.frustumCulled = false; scene.add(lm);

  // what lies on the ground: fallen trunks, stumps, stones, dead branches
  const place = (id, x, z, a, s, sink) => { const p = ASSET[id][0], m = new THREE.Mesh(p.geo, p.mat); m.position.set(x, H(x, z) - sink * p.h * s, z); m.rotation.y = a; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  place('dead_tree_trunk', 9.5, -5.5, 0.5, 1.7, 0.12); place('tree_stump_01', -6.5, 5, 1.2, 1.3, 0.08); place('dead_tree_trunk', -3.5, -8.5, 2.3, 1.5, 0.12);
  for (let k = 0; k < 22; k++) { const x = rr(-60, 60), z = rr(-60, 60); if (hypot(x, z) < 11 || nearTree(x, z, 2.2)) continue; place(k % 2 ? 'dead_tree_trunk' : 'tree_stump_01', x, z, rnd() * 6.28, rr(1, 1.8), 0.1); }
  const stones = [...ASSET.rock_moss_set_01, ...ASSET.rock_moss_set_02], sl = [];
  for (let k = 0; k < 950 * DENS; k++) { const x = rr(-70, 70), z = rr(-70, 70); if (patch(x, z, 0.045, 3) < 0.6 || nearTree(x, z, 1.4)) continue; if (hypot(x, z) < 6) continue; const v = floor(rnd() * stones.length), s = rr(0.3, 1.1) * (rnd() < 0.06 ? 2.2 : 1); sl.push({ v, x, z, y: H(x, z) - stones[v].h * s * 0.22, a: rnd() * 6.28, s }); }
  let nStone = scatter(stones, sl);
  const twigs = ASSET.dry_branches_medium_01, tl = [];
  for (let k = 0; k < 260 * DENS; k++) { const x = rr(-70, 70), z = rr(-70, 70); if (nearTree(x, z, 1.3)) continue; const v = floor(rnd() * twigs.length); tl.push({ v, x, z, y: H(x, z) - 0.02, a: rnd() * 6.28, s: rr(0.8, 1.6) }); }
  scatter(twigs, tl);

  // what grows on it. Each kind has its own patches; ferns and moss also crowd the feet of the trees
  const grow = (id, n, o) => {
    const parts = ASSET[id].filter((p) => p.tris <= (o.maxTris || 1e9) && p.tris >= (o.minTris || 0)), depth = new Map(), list = [];
    for (const p of parts) if (!depth.has(p.mat)) depth.set(p.mat, foliage(p.mat, o.reach, o.lean, o.flutter, o.alpha));
    for (let k = 0; k < n * DENS * 4 && list.length < n * DENS; k++) {
      let x, z;
      if (rnd() < (o.atTrees || 0)) { const t = TREES[floor(rnd() * TREES.length)], a = rnd() * 6.28, d = t.r * rr(1.5, 3.4) + 0.3; x = t.x + cos(a) * d; z = t.z + sin(a) * d; } else { const a = rnd() * 6.28, d = pow(rnd(), 0.72) * o.far; x = cos(a) * d; z = sin(a) * d; if (patch(x, z, o.f, o.seed) < o.cut) continue; }
      if (nearTree(x, z, 1.25)) continue;
      const v = floor(rnd() * parts.length), s = rr(o.s[0], o.s[1]);
      list.push({ v, x, z, y: H(x, z) - (o.sink || 0.02) * s, a: rnd() * 6.28, s, tilt: rr(-0.12, 0.12) });
    }
    return scatter(parts, list, (p) => depth.get(p.mat), o.noShadow);
  };
  const N = {
    fern: grow('fern_02', 3600, { far: 72, f: 0.05, seed: 11, cut: 0.4, atTrees: 0.4, s: [0.9, 2], reach: 0.9, lean: 0.13, flutter: 0.011 }),
    grass: grow('grass_medium_01', 2600, { far: 60, f: 0.07, seed: 23, cut: 0.42, s: [0.9, 1.6], maxTris: 5000, minTris: 1200, alpha: 0.28, noShadow: 1, reach: 0.5, lean: 0.1, flutter: 0.008 }),
    moss: grow('moss_01', 9000, { far: 58, f: 0.09, seed: 31, cut: 0.36, atTrees: 0.45, s: [1, 2.6], alpha: 0.3, noShadow: 1, reach: 0.3, lean: 0.004, flutter: 0.001 }),
    shrub: grow('shrub_03', 600, { far: 68, f: 0.04, seed: 47, cut: 0.5, s: [0.9, 1.7], reach: 1.2, lean: 0.2, flutter: 0.014 }),
    sorrel: grow('shrub_sorrel_01', 7000, { far: 50, f: 0.11, seed: 59, cut: 0.42, atTrees: 0.2, s: [0.9, 1.8], noShadow: 1, reach: 0.25, lean: 0.045, flutter: 0.006 }),
    weed: grow('weed_plant_02', 420, { far: 60, f: 0.06, seed: 67, cut: 0.52, s: [0.8, 1.4], reach: 1, lean: 0.17, flutter: 0.013 }),
    nettle: grow('nettle_plant', 320, { far: 60, f: 0.05, seed: 79, cut: 0.52, s: [0.8, 1.3], maxTris: 3700, reach: 0.9, lean: 0.17, flutter: 0.013 }),
  };
  $('load').style.display = 'none';
  $('info').textContent = `巨木 ${TREES.length}　枝葉 ${sprays.length}　蕨 ${N.fern}　草 ${N.grass}　苔 ${N.moss}　酢漿草 ${N.sorrel}　灌木與雜草 ${N.shrub + N.weed + N.nettle}　石 ${nStone}`;
  go(1); requestAnimationFrame(frame);
}
manager.onLoad = () => { if (!build.done) { build.done = 1; $('load').textContent = '種樹中…'; setTimeout(build, 30); } };

// ---------------------------------------------------------------- composing the picture
// The forest is drawn into a float picture with its depth. Shafts of light are then found at half size: along each
// line of sight, the share of the mist that the sun reaches (asked of the sun's shadow), and added over the picture.
const RT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
const RS = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
const FSV = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const shaftM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: FSV,
  uniforms: { tDepth: { value: RT.depthTexture }, tShadow: { value: null }, mShadow: { value: new THREE.Matrix4() }, mInv: { value: new THREE.Matrix4() }, cam: { value: new THREE.Vector3() }, sunD: { value: SUND }, uT: { value: 0 } },
  fragmentShader: `
    #include <packing>
    uniform sampler2D tDepth, tShadow; uniform mat4 mShadow, mInv; uniform vec3 cam, sunD; uniform float uT; varying vec2 vUv;
    void main() {
      vec4 w = mInv * vec4(vUv * 2. - 1., texture2D(tDepth, vUv).x * 2. - 1., 1.); w /= w.w;
      vec3 rd = w.xyz - cam; float far = min(length(rd), 85.); rd = normalize(rd);
      float dz = fract(52.9829189 * fract(dot(gl_FragCoord.xy + fract(uT) * 61., vec2(.06711056, .00583715))));
      float acc = 0.;
      for (int i = 0; i < 40; i++) {
        float t = (float(i) + dz) / 40. * far; vec3 p = cam + rd * t;
        vec4 sc = mShadow * vec4(p, 1.);
        float lit = step(sc.z - .0015, unpackRGBAToDepth(texture2D(tShadow, sc.xy)));
        if (sc.x < 0. || sc.x > 1. || sc.y < 0. || sc.y > 1.) { lit = .35; }
        acc += lit * exp(-t * .028) * smoothstep(-2., 6., p.y - 0.) ;
      }
      float mu = max(dot(rd, sunD), 0.);
      gl_FragColor = vec4(acc * far / 40. * (.22 + 1.5 * mu * mu * mu), 0., 0., 1.);
    }` });
const compM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: FSV,
  uniforms: { tColor: { value: RT.texture }, tShaft: { value: RS.texture }, px: { value: new THREE.Vector2() }, sunC: { value: new THREE.Color(1, 0.9, 0.7).multiplyScalar(0.068) } },
  fragmentShader: `
    uniform sampler2D tColor, tShaft; uniform vec2 px; uniform vec3 sunC; varying vec2 vUv;
    void main() {
      float s = 0.; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { s += texture2D(tShaft, vUv + vec2(float(i), float(j)) * px * 1.5).r; }
      gl_FragColor = vec4(texture2D(tColor, vUv).rgb + sunC * s / 9., 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
const fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shaftM), fcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); fsq.frustumCulled = false;
function draw() {
  renderer.setRenderTarget(RT); renderer.render(scene, camera);
  shaftM.uniforms.tShadow.value = sun.shadow.map ? sun.shadow.map.texture : null; shaftM.uniforms.mShadow.value.copy(sun.shadow.matrix);
  shaftM.uniforms.mInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); shaftM.uniforms.cam.value.copy(camera.position); shaftM.uniforms.uT.value = uTime.value;
  fsq.material = shaftM; renderer.setRenderTarget(RS); renderer.render(fsq, fcam);
  fsq.material = compM; renderer.setRenderTarget(null); renderer.render(fsq, fcam);
}

// ---------------------------------------------------------------- walking
const eye = new THREE.Vector3(0, 1.7, 0), look = { yaw: 0, pitch: 0 }, keys = {};
const VIEWS = { 1: [0, 0, 0.28, 0.05], 2: [5.4, -3.2, -1.05, -0.3], 3: [-4.2, 8, 0.67, -0.32], 4: [0, 0, 0.6, 1.05] };
function go(k) { const v = VIEWS[k]; if (!v) return; eye.set(v[0], H(v[0], v[1]) + 1.7, v[1]); look.yaw = v[2]; look.pitch = v[3]; }
addEventListener('keydown', (e) => { keys[e.code] = 1; if (/^Digit[1-4]$/.test(e.code)) go(e.code.slice(5)); if (e.code === 'Minus' || e.code === 'Equal') { uGale.value = min(3, max(0, uGale.value + (e.code === 'Equal' ? 0.25 : -0.25))); $('gale').textContent = uGale.value.toFixed(2); } if (e.code === 'KeyH') $('hud').style.display = $('hud').style.display === 'none' ? '' : 'none'; });
addEventListener('keyup', (e) => { keys[e.code] = 0; });
{
  const el = renderer.domElement, pts = new Map();
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); });
  el.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; look.yaw -= (e.clientX - p[0]) * 0.0035; look.pitch = min(1.45, max(-1.3, look.pitch - (e.clientY - p[1]) * 0.0035)); p[0] = e.clientX; p[1] = e.clientY; keys.touch = pts.size > 1; });
  const up = (e) => { pts.delete(e.pointerId); keys.touch = pts.size > 1; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
let last = 0, fpsT = 0, fpsN = 0;
function frame(now) {
  const dt = min(0.05, (now - last) / 1000 || 0.016); last = now; uTime.value = now / 1000;
  const w = innerWidth, h = innerHeight; if (frame.w !== w || frame.h !== h) { frame.w = w; frame.h = h; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); const d = renderer.getDrawingBufferSize(new THREE.Vector2()); RT.setSize(d.x, d.y); RS.setSize(d.x >> 1, d.y >> 1); compM.uniforms.px.value.set(1 / (d.x >> 1), 1 / (d.y >> 1)); }
  const f = (keys.KeyW || keys.ArrowUp || keys.touch ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), v = (keys.ShiftLeft || keys.ShiftRight ? 9 : 2.6) * dt;
  eye.x += (-sin(look.yaw) * f + cos(look.yaw) * s) * v; eye.z += (-cos(look.yaw) * f - sin(look.yaw) * s) * v;
  eye.x = min(88, max(-88, eye.x)); eye.z = min(88, max(-88, eye.z));
  for (const t of TREES) { const dx = eye.x - t.x, dz = eye.z - t.z, d = hypot(dx, dz), m = t.r * 1.9 + 0.35; if (d < m && d > 1e-3) { eye.x = t.x + dx / d * m; eye.z = t.z + dz / d * m; } }
  eye.y += (H(eye.x, eye.z) + 1.7 - eye.y) * min(1, dt * 8);
  camera.position.copy(eye); camera.rotation.order = 'YXZ'; camera.rotation.set(look.pitch, look.yaw, 0);
  // the sun's shadow follows the visitor, moved in whole steps so that it does not crawl
  const st = 2 * SHW / SHN * 8, tx = round(eye.x / st) * st, tz = round(eye.z / st) * st;
  if (frame.n) { sun.target.position.set(tx, 0, tz); sun.position.set(tx, 0, tz).addScaledVector(SUND, 150); sun.target.updateMatrixWorld(); }
  sun.shadow.autoUpdate = false; if (frame.n = !frame.n) sun.shadow.needsUpdate = true;   // the shadow is redrawn every other frame
  renderer.info.reset(); draw();
  fpsT += dt; fpsN++; if (fpsT > 0.5) { $('fps').textContent = `${round(fpsN / fpsT)} fps　${(renderer.info.render.triangles / 1e6).toFixed(1)}M 三角形　${renderer.info.render.calls} 次繪製　${renderer.domElement.width}×${renderer.domElement.height}`; fpsT = fpsN = 0; }
  requestAnimationFrame(frame);
}
window.__forest = { eye, look, go, renderer, scene, TREES, draw };
