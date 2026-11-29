// A small room for one question: with the same shapes, the same light and the same camera, what do photo-scanned
// surfaces give that surfaces made by a program do not? Left of the divider everything is generated here; right of
// it the bark, the forest floor, the rock and the fern come from Poly Haven's scans (CC0), fetched when the page opens.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const Q = new URLSearchParams(location.search), RES = ['1k', '2k', '4k'].includes(Q.get('res')) ? Q.get('res') : '2k';
const PH = 'https://dl.polyhaven.org/file/ph-assets/';
const $ = (id) => document.getElementById(id);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 80);
camera.position.set(2.5, 1.25, 3.3);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.15, 0.75, 0.2); controls.enableDamping = true; controls.minDistance = 0.35; controls.maxDistance = 9; controls.maxPolarAngle = 1.52;
const MAXA = renderer.capabilities.getMaxAnisotropy();

// ---------------------------------------------------------------- the light: a low sun through canopy, a pale sky, mist
const env = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#dfe8e2'); g.addColorStop(0.45, '#aebfae'); g.addColorStop(0.55, '#55604a'); g.addColorStop(1, '#2a2f22');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const p = new THREE.PMREMGenerator(renderer), e = p.fromEquirectangular(t).texture; p.dispose(); return e;
})();
function lightScene(scene) {
  scene.background = new THREE.Color(0xb9c6ba); scene.fog = new THREE.FogExp2(0xb9c6ba, 0.045); scene.environment = env; scene.environmentIntensity = 0.55;
  const sun = new THREE.DirectionalLight(0xfff0d2, 3.4); sun.position.set(3.5, 5.5, 2.2); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
  const s = sun.shadow.camera; s.left = -5; s.right = 5; s.top = 5; s.bottom = -5; s.near = 0.5; s.far = 16;
  scene.add(sun, new THREE.HemisphereLight(0xcfdccf, 0x3a3524, 0.9));
}

// ---------------------------------------------------------------- surfaces made by a program
// tileable value noise and its sum over octaves
const hash = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
function vnoise(x, y, px, py, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const mx = (a) => ((a % px) + px) % px, my = (a) => ((a % py) + py) % py;
  const a = hash(mx(xi), my(yi), s), b = hash(mx(xi + 1), my(yi), s), c = hash(mx(xi), my(yi + 1), s), d = hash(mx(xi + 1), my(yi + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(u, v, px, py, s, oct) { let t = 0, a = 0.5, n = 0; for (let i = 0; i < oct; i++) { t += a * vnoise(u * px, v * py, px, py, s + i * 7); n += a; a *= 0.5; px *= 2; py *= 2; } return t / n; }
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// height and colour come from a function of (u, v); the normal and roughness maps are derived from the height
function procMaterial(fn, bump) {
  const N = 1024, H = new Float32Array(N * N), col = new Uint8Array(N * N * 4), nor = new Uint8Array(N * N * 4), rgh = new Uint8Array(N * N * 4), dsp = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = fn(x / N, y / N), o = (y * N + x) * 4; H[y * N + x] = r.h;
    col[o] = r.c[0]; col[o + 1] = r.c[1]; col[o + 2] = r.c[2]; col[o + 3] = 255;
    const q = Math.round(255 * (r.r ?? 0.9)); rgh[o] = 255; rgh[o + 1] = q; rgh[o + 2] = 0; rgh[o + 3] = 255;
    const d = Math.round(255 * r.h); dsp[o] = dsp[o + 1] = dsp[o + 2] = d; dsp[o + 3] = 255;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const l = H[y * N + (x + N - 1) % N], r = H[y * N + (x + 1) % N], dn = H[((y + N - 1) % N) * N + x], up = H[((y + 1) % N) * N + x];
    let nx = (l - r) * bump, ny = (dn - up) * bump, nz = 1; const k = 1 / Math.hypot(nx, ny, nz), o = (y * N + x) * 4;
    nor[o] = 127.5 + 127.5 * nx * k; nor[o + 1] = 127.5 + 127.5 * ny * k; nor[o + 2] = 127.5 + 127.5 * nz * k; nor[o + 3] = 255;
  }
  const tex = (data, srgb) => { const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = MAXA; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map: tex(col, true), normalMap: tex(nor), armMap: tex(rgh), displacementMap: tex(dsp) };
}
const PROC = {
  // bark: long vertical plates split by fissures, finer grain on top
  bark: () => procMaterial((u, v) => {
    const ridge = 1 - Math.abs(2 * fbm(u, v, 12, 3, 11, 4) - 1), h = Math.pow(ridge, 1.6) * 0.72 + fbm(u, v, 48, 16, 31, 3) * 0.28;
    return { h, c: mixc([52, 40, 32], [138, 114, 94], sst(0.2, 0.9, h)), r: 0.92 };
  }, 26),
  // forest floor: soil in two browns, moss in patches, fine speckle
  ground: () => procMaterial((u, v) => {
    const h = fbm(u, v, 6, 6, 5, 5) * 0.6 + fbm(u, v, 40, 40, 17, 3) * 0.4, moss = sst(0.48, 0.62, fbm(u, v, 4, 4, 91, 4));
    const soil = mixc([46, 35, 26], [104, 82, 56], sst(0.25, 0.8, h)), green = mixc([44, 70, 26], [92, 124, 48], h);
    return { h, c: mixc(soil, green, moss), r: 0.95 };
  }, 18),
  // rock: grey stone with pits, moss where a slow noise is high
  rock: () => procMaterial((u, v) => {
    const h = fbm(u, v, 5, 5, 3, 5) * 0.7 + fbm(u, v, 32, 32, 23, 3) * 0.3, moss = sst(0.52, 0.66, fbm(u, v, 3, 3, 77, 4));
    return { h, c: mixc(mixc([78, 78, 76], [156, 153, 144], sst(0.2, 0.85, h)), mixc([48, 76, 30], [98, 128, 54], h), moss), r: 0.85 };
  }, 20),
};

// ---------------------------------------------------------------- surfaces from scans (Poly Haven, CC0)
const manager = new THREE.LoadingManager(), TL = new THREE.TextureLoader(manager);
manager.onProgress = (url, n, total) => { $('load').textContent = `載入掃描素材 ${n} / ${total}`; };
manager.onLoad = () => { $('load').style.display = 'none'; };
// the fern model names its textures by a relative path; Poly Haven keeps them in another folder
manager.setURLModifier((url) => url.replace(/Models\/gltf\/(\w+)\/(\w+)\/textures\//, 'Models/jpg/$1/$2/'));
manager.onError = (url) => { $('load').textContent = '有素材載入失敗：' + url.split('/').pop(); };
function scanMaterial(id) {
  const t = (map, srgb) => { const x = TL.load(`${PH}Textures/jpg/${RES}/${id}/${id}_${map}_${RES}.jpg`); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = MAXA; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x; };
  return { map: t('diff', true), normalMap: t('nor_gl'), armMap: t('arm'), displacementMap: t('disp') };
}
// one material from four maps; the "arm" map carries occlusion, roughness and metalness in its three channels
function material(m, rep, disp) {
  for (const k in m) m[k].repeat.set(rep[0], rep[1]);
  return new THREE.MeshStandardMaterial({ map: m.map, normalMap: m.normalMap, aoMap: m.armMap, roughnessMap: m.armMap, metalnessMap: m.armMap, metalness: 1, roughness: 1, displacementMap: m.displacementMap, displacementScale: disp, displacementBias: -disp * 0.5 });
}

// ---------------------------------------------------------------- the same shapes on both sides
const GEO = {
  ground: new THREE.PlaneGeometry(9, 9, 420, 420).rotateX(-Math.PI / 2),
  trunk: new THREE.CylinderGeometry(0.5, 0.64, 5.2, 256, 300, true),
  // the sphere's poles, where a texture pinches, are turned to face down into the ground and away from the camera
  rock: new THREE.SphereGeometry(0.44, 200, 140).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.4, 0.75, -0.5).normalize())).scale(1.35, 0.8, 1.05),
};
const FERNS = [[-1.25, 0.95, 0.4], [0.95, 1.55, 2.1], [-0.35, 1.95, 4.0], [1.95, -0.35, 5.3]];   // x, z, turn
function room(scene, mats) {
  lightScene(scene);
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  add(GEO.ground, material(mats.ground, [4.5, 4.5], 0.07), 0, 0, 0).castShadow = false;
  add(GEO.trunk, material(mats.bark, [2, 2.9], 0.045), 0, 2.55, 0);
  add(GEO.rock, material(mats.rock, [2, 1], 0.03), 1.35, 0.2, 0.55);
}

// a fern made by a program: fronds arching out from a crown, each a stalk with pairs of tapering leaflets
function procFern() {
  const pos = [], nor = [], colr = [], idx = [], g = new THREE.Group();
  const v = (p, n, c) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); colr.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  const dark = new THREE.Color(0x24481c), light = new THREE.Color(0x5c8f34), up = new THREE.Vector3(0, 1, 0);
  for (let f = 0; f < 11; f++) {
    const a = f / 11 * Math.PI * 2 + (f % 2) * 0.3, len = 0.55 + 0.2 * ((f * 7) % 5) / 5, dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), side = new THREE.Vector3().crossVectors(up, dir);
    const at = (t) => dir.clone().multiplyScalar(len * t).add(up.clone().multiplyScalar(0.34 * Math.sin(t * 2.3) - 0.1 * t * t));
    for (let k = 1; k < 30; k++) {
      const t = k / 30, p = at(t), tan = at(t + 0.01).sub(p).normalize(), n = new THREE.Vector3().crossVectors(tan, side).normalize(), w = 0.105 * Math.sin(Math.PI * Math.pow(t, 0.7)) + 0.01, c = dark.clone().lerp(light, t * 0.8 + 0.1);
      for (const s of [-1, 1]) {
        const out = side.clone().multiplyScalar(s).add(tan.clone().multiplyScalar(0.35)).normalize(), b = len / 30 * 0.42;
        const i0 = v(p.clone().add(tan.clone().multiplyScalar(-b)), n, c), i1 = v(p.clone().add(tan.clone().multiplyScalar(b)), n, c), i2 = v(p.clone().add(out.clone().multiplyScalar(w)).add(up.clone().multiplyScalar(-0.012)), n, c.clone().lerp(light, 0.4));
        idx.push(i0, i1, i2);
      }
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 })); m.castShadow = m.receiveShadow = true; g.add(m); return g;
}

const A = new THREE.Scene(), B = new THREE.Scene();
room(A, { bark: PROC.bark(), ground: PROC.ground(), rock: PROC.rock() });
room(B, { bark: scanMaterial('japanese_cedar_bark'), ground: scanMaterial('forest_floor'), rock: scanMaterial('mossy_rock') });
for (const [x, z, r] of FERNS) { const f = procFern(); f.position.set(x, 0.03, z); f.rotation.y = r; f.scale.setScalar(1.15); A.add(f); }
// the scanned fern: a model of four plants; each is lifted out, set on the ground at one of the same four places
new GLTFLoader(manager).load(`${PH}Models/gltf/${RES === '4k' ? '4k' : RES}/fern_02/fern_02_${RES}.gltf`, (gltf) => {
  const plants = []; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((o) => { if (o.isMesh) plants.push(o); });
  FERNS.forEach(([x, z, r], i) => {
    const src = plants[i % plants.length], o = src.clone(), box = new THREE.Box3().setFromObject(src), c = box.getCenter(new THREE.Vector3()), g = new THREE.Group();
    o.applyMatrix4(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z)); o.castShadow = o.receiveShadow = true;
    if (o.material.map) { o.material.map.anisotropy = MAXA; o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: o.material.map, alphaTest: 0.5 }); }
    const size = box.getSize(new THREE.Vector3()), k = 1.15 * 1.1 / Math.max(size.x, size.z, 0.01);   // about as wide as the generated fern
    g.add(o); g.position.set(x, 0.03, z); g.rotation.y = r; g.scale.setScalar(k); B.add(g);
  });
});

// ---------------------------------------------------------------- the divider
let split = 0.5;
const place = () => { $('bar').style.left = split * 100 + '%'; $('la').style.opacity = split > 0.12 ? 1 : 0; $('lb').style.opacity = split < 0.88 ? 1 : 0; };
$('bar').addEventListener('pointerdown', (e) => { e.preventDefault(); $('bar').setPointerCapture(e.pointerId); const mv = (ev) => { split = Math.min(1, Math.max(0, ev.clientX / innerWidth)); place(); }; $('bar').addEventListener('pointermove', mv); $('bar').addEventListener('pointerup', () => $('bar').removeEventListener('pointermove', mv), { once: true }); });
addEventListener('keydown', (e) => { if (e.key === '1') split = 1; if (e.key === '2') split = 0; if (e.key === '3') split = 0.5; place(); });
place();
function frame() {
  const w = innerWidth, h = innerHeight, sx = Math.round(w * split);
  if (renderer.domElement.clientWidth !== w || renderer.domElement.clientHeight !== h || !frame.ok) { renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); frame.ok = 1; }
  controls.update(); renderer.setScissorTest(true); renderer.setViewport(0, 0, w, h);
  if (sx > 0) { renderer.setScissor(0, 0, sx, h); renderer.render(A, camera); }
  if (sx < w) { renderer.setScissor(sx, 0, w - sx, h); renderer.render(B, camera); }
  requestAnimationFrame(frame);
}
frame();
