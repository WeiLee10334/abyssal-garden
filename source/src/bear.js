// ============================================================================
// the bear: a skeleton, a body grown from capsules on its bones, a coat of fur in shells, and a walk
// ============================================================================
// Bear space: x forward (nose), y up, z to its left, in metres, standing on y = 0.
// It walks a loop around the elder tree (bearXZ in world.js), stops now and then to sniff the ground or to look
// at the visitor, and walks on. Nothing here is recorded motion: the feet are placed along the path by gait
// phase (so they never slide), the legs are solved to reach them, the body rides on the legs.

// joints: 0-3 spine from pelvis to chest, 4 neck base, 5 head base, 6 snout tip, then per leg (left fore, right
// fore, left hind, right hind): shoulder/hip, elbow/knee, wrist/ankle, toe tip
const BJ = [[-0.80, 0.93, 0], [-0.38, 1.02, 0], [0.05, 1.05, 0], [0.50, 1.04, 0], [0.70, 0.99, 0], [0.94, 0.93, 0], [1.33, 0.80, 0]];
for (const L of [[[0.58, 0.82, 0.18], [0.40, 0.50, 0.22], [0.50, 0.13, 0.24], [0.67, 0.03, 0.24]], [[-0.68, 0.82, 0.18], [-0.50, 0.46, 0.23], [-0.74, 0.15, 0.24], [-0.50, 0.03, 0.24]]])
  for (const s of [1, -1]) for (const p of L) BJ.push([p[0], p[1], p[2] * s]);
// bones (joint, joint): 0 pelvis, 1 loin, 2 chest, 3 neck, 4 head, then upper / lower / foot for each leg
const BB = [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6]];
for (let q = 0; q < 4; q++) for (let j = 0; j < 3; j++) BB.push([7 + 4 * q + j, 8 + 4 * q + j]);
const BNB = BB.length; // 17
// the body: tapered capsules [bone, ax, ay, az, radius, bx, by, bz, radius, fur length 0-1.3]
const BCAP = [
  [0, -0.82, 0.84, 0, 0.25, -0.62, 0.88, 0, 0.335, 1], [0, -0.62, 0.88, 0, 0.335, -0.25, 0.88, 0, 0.37, 1],    // rump
  [1, -0.25, 0.88, 0, 0.37, 0.15, 0.88, 0, 0.375, 1], [1, -0.25, 0.74, 0, 0.27, 0.25, 0.72, 0, 0.28, 1],       // barrel, belly
  [2, 0.15, 0.88, 0, 0.375, 0.50, 0.89, 0, 0.37, 1], [2, 0.50, 0.89, 0, 0.37, 0.68, 0.93, 0, 0.31, 1.1],       // chest
  [2, 0.20, 1.10, 0, 0.20, 0.48, 1.165, 0, 0.245, 1.3],                                                        // shoulder hump
  [3, 0.64, 0.97, 0, 0.31, 0.94, 0.93, 0, 0.25, 1.2], [3, 0.70, 0.81, 0, 0.22, 0.95, 0.83, 0, 0.17, 1.1],      // neck, throat
  [4, 0.96, 0.95, 0, 0.21, 1.10, 0.92, 0, 0.19, 0.75],                                                         // skull
  [4, 1.14, 0.955, 0, 0.115, 1.19, 0.93, 0, 0.10, 0.3],                                                        // brow: a steep forehead over the muzzle
  [4, 1.18, 0.86, 0, 0.10, 1.30, 0.825, 0, 0.08, 0.2], [4, 1.12, 0.80, 0, 0.088, 1.27, 0.78, 0, 0.064, 0.2],  // muzzle, jaw
  [4, 1.33, 0.835, 0, 0.05, 1.352, 0.83, 0, 0.042, 0],                                                         // nose
  [0, -0.96, 0.93, 0, 0.06, -1.04, 0.87, 0, 0.04, 0.8],                                                         // tail
];
for (const s of [1, -1]) {
  BCAP.push([4, 1.04, 0.88, s * 0.10, 0.125, 1.12, 0.86, s * 0.09, 0.10, 0.8], [4, 0.985, 1.115, s * 0.185, 0.066, 0.965, 1.18, s * 0.215, 0.058, 0.4]); // cheek, ear
  const f = s > 0 ? 5 : 8, h = s > 0 ? 11 : 14;
  BCAP.push([f, 0.56, 0.86, s * 0.15, 0.19, 0.42, 0.56, s * 0.215, 0.165, 1], [f + 1, 0.42, 0.54, s * 0.225, 0.17, 0.50, 0.17, s * 0.24, 0.135, 0.8], [f + 2, 0.50, 0.11, s * 0.24, 0.125, 0.65, 0.085, s * 0.24, 0.11, 0.35],
    [h, -0.68, 0.84, s * 0.15, 0.235, -0.52, 0.48, s * 0.225, 0.18, 1], [h + 1, -0.52, 0.46, s * 0.235, 0.175, -0.72, 0.18, s * 0.24, 0.13, 0.8], [h + 2, -0.74, 0.10, s * 0.24, 0.11, -0.51, 0.08, s * 0.24, 0.105, 0.35]);
}
// the eyes sit where the head's surface faces this direction from its centre (z mirrored)
const BHEAD = [1.10, 0.92, 0], BEYE = (() => { const v = [0.10, 0.055, 0.075], l = hypot(...v); return v.map((c) => c / l); })();

// ---------------------------------------------------------------- body mesh: capsule SDF -> surface nets -> skin weights
// vertex (20 bytes): rest position, normal + fur length / 1.3, two bones + the weight of the first
function meshBear() {
  const NC = BCAP.length, E = new Float64Array(NC);
  // distance to every capsule (E), smooth union (returned)
  const sdf = (x, y, z) => {
    let d = 1e9;
    for (let i = 0; i < NC; i++) {
      // trunk, neck and head are deeper than they are wide: their capsules are flattened sideways
      const c = BCAP[i], bax = c[5] - c[1], bay = c[6] - c[2], baz = c[7] - c[3], pax = x - c[1], pay = y - c[2], paz = (c[0] < 5 ? z * 1.2 : z) - c[3];
      const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
      const ex = pax - bax * h, ey = pay - bay * h, ez = paz - baz * h, e = sqrt(ex * ex + ey * ey + ez * ez) - mix(c[4], c[8], h);
      E[i] = e;
      const k = 0.08, hh = max(k - abs(d - e), 0) / k;
      d = min(d, e) - hh * hh * k * 0.25;
    }
    return max(d, 0.004 - y); // flat soles
  };
  const vs = LV > 1 ? 0.03 : 0.02, ox = -1.27, oy = -0.06, oz = -0.64, nx = Math.ceil(2.86 / vs), ny = Math.ceil(1.54 / vs), nz = Math.ceil(1.28 / vs), D = new Float32Array(nx * ny * nz);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) D[x + nx * (y + ny * z)] = -sdf(ox + x * vs, oy + y * vs, oz + z * vs);
  const sn = surfaceNets(D, nx, ny, nz), nv = sn.nv, vb = new ArrayBuffer(nv * 20), f = new Float32Array(vb), s8 = new Int8Array(vb), u8 = new Uint8Array(vb), be = new Float64Array(BNB);
  for (let k = 0; k < nv; k++) {
    const x = ox + sn.pos[k * 3] * vs, y = oy + sn.pos[k * 3 + 1] * vs, z = oz + sn.pos[k * 3 + 2] * vs, e = 0.012;
    let ax = sdf(x + e, y, z) - sdf(x - e, y, z), ay = sdf(x, y + e, z) - sdf(x, y - e, z), az = sdf(x, y, z + e) - sdf(x, y, z - e);
    const l = hypot(ax, ay, az) || 1;
    sdf(x, y, z);
    // the two nearest bones share the vertex; fur length is that of the capsules around it
    be.fill(1e9); let em = 1e9, fw = 0, fs = 0;
    for (let i = 0; i < NC; i++) { const b = BCAP[i][0]; if (E[i] < be[b]) be[b] = E[i]; if (E[i] < em) em = E[i]; }
    for (let i = 0; i < NC; i++) { const w = exp(-(E[i] - em) / 0.03); fw += w; fs += w * BCAP[i][9]; }
    let b0 = 0, b1 = 0;
    for (let b = 1; b < BNB; b++) if (be[b] < be[b0]) b0 = b;
    b1 = b0 ? 0 : 1;
    for (let b = 0; b < BNB; b++) if (b !== b0 && be[b] < be[b1]) b1 = b;
    const w1 = exp(-(be[b1] - be[b0]) / 0.05);
    let fur = fs / fw;
    if (y < 0.04) fur *= sstep(0.012, 0.04, y);               // soles
    const hx = x - BHEAD[0], hy = y - BHEAD[1], hl = hypot(hx, hy, z) || 1;
    fur *= mix(0.1, 1, sstep(0.02, 0.06, hypot(hx / hl - BEYE[0], hy / hl - BEYE[1], abs(z) / hl - BEYE[2]) * hl)); // short around the eyes
    f[k * 5] = x; f[k * 5 + 1] = y; f[k * 5 + 2] = z;
    s8[k * 20 + 12] = round(ax / l * 127); s8[k * 20 + 13] = round(ay / l * 127); s8[k * 20 + 14] = round(az / l * 127); s8[k * 20 + 15] = round(fur / 1.3 * 127);
    u8[k * 20 + 16] = b0; u8[k * 20 + 17] = b1; u8[k * 20 + 18] = round(255 / (1 + w1));
  }
  return { vb, ib: new Uint32Array(sn.idx), nv };
}

// ---------------------------------------------------------------- shader: skinning, shells of fur
// Each instance is one shell: the skin pushed out along the strands by h = instance / (shells - 1) of the fur
// length. A shell keeps only the pixels that fall inside a strand, which thins toward its tip.
const W_BEAR = S_B + /*wgsl*/`
struct BU { m: array<mat4x4f, ${BNB}>, k: vec4f, back: vec4f };
@group(1) @binding(0) var<uniform> u: BU;
const HC = vec3f(${BHEAD});
const EYE = vec3f(${BEYE});
struct BI { @location(0) p: vec3f, @location(1) n: vec4f, @location(2) b: vec4u };
struct BO { @builtin(position) cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) rp: vec3f, @location(3) rn: vec3f, @location(4) fd: vec3f, @location(5) hf: vec2f };
@vertex fn vs(i: BI, @builtin(instance_index) ii: u32) -> BO {
  var o: BO;
  let w = f32(i.b.z) / 255.;
  let a = u.m[i.b.x]; let b = u.m[i.b.y];
  let sp = (a * vec4f(i.p, 1.)).xyz * w + (b * vec4f(i.p, 1.)).xyz * (1. - w);
  let n = normalize((a * vec4f(i.n.xyz, 0.)).xyz * w + (b * vec4f(i.n.xyz, 0.)).xyz * (1. - w));
  let h = f32(ii) / max(u.k.x - 1., 1.);
  let fl = i.n.w * 1.3;
  // strands lean back along the body and droop under their own weight, more toward the tip
  let fd = normalize(n + (u.back.xyz * .75 + vec3f(0., -.6, 0.)) * (.25 + .75 * h));
  let wp = sp + fd * (u.k.y * fl * h);
  o.cp = g.vp * vec4f(wp, 1.); o.wp = wp; o.n = n; o.rp = i.p; o.rn = i.n.xyz; o.fd = fd; o.hf = vec2f(h, fl);
  return o;
}
fn h21(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }
fn vn2(p: vec2f) -> f32 {
  let i = floor(p); let f = fract(p); let u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2f(1., 0.)), u.x), mix(h21(i + vec2f(0., 1.)), h21(i + vec2f(1., 1.)), u.x), u.y);
}
// strands on a grid of D cells per metre: one per cell, of its own length (longer in a tuft), thinner toward the tip
fn strands(uv: vec2f, D: f32, h: f32, tuft: f32) -> f32 {
  let q = uv * D; let c = floor(q);
  let f = fract(q) - .5 - (vec2f(h21(c), h21(c + 17.3)) - .5) * .5;
  let rad = .64 * pow(max(1. - h / ((.35 + .65 * h21(c + 5.1)) * mix(.5, 1., tuft)), 0.), .6);
  return ss(rad, rad - .18, length(f));
}
@fragment fn fs(i: BO) -> @location(0) vec4f {
  let h = i.hf.x; let fl = i.hf.y;
  let dist = length(i.wp - g.cam.xyz);
  let ca = caus2(i.wp, dist);
  let tx = textureSample(tD, sR, i.rp.xy * .8 + i.rp.z * .37);
  // eyes and nose: painted on the skin where the rest-pose head faces them
  let hv = i.rp - HC; let hl = length(hv);
  let eye = ss(.021, .015, length(vec3f(hv.x, hv.y, abs(hv.z)) / hl - EYE) * hl);
  let nose = ss(1.342, 1.354, i.rp.x) * ss(1., .78, length(vec2f((i.rp.y - .838) / .037, i.rp.z / .036)));
  // pattern coordinates: rest space, seen along the axis the skin faces most
  let an = abs(i.rn);
  var uv = i.rp.xy; if (an.x > an.y && an.x > an.z) { uv = i.rp.zy; } else if (an.y > an.z) { uv = i.rp.xz; }
  // tufts: patches a few centimetres across where the strands are longer and catch more light
  let tuft = vn2(uv * 34.) * .65 + vn2(uv * 11.) * .35;
  var al = 1.;
  if (h > 0.) {
    if (fl < .03 || eye > 0. || nose > 0.) { al = 0.; } else {
      // strands get coarser with distance
      let l = log2(max(dist / 3., 1.)); let l0 = floor(l); let D = 150. / exp2(l0);
      al = mix(strands(uv, D, h, tuft), strands(uv, D * .5, h, tuft), l - l0);
    }
  }
  if (al < ${AA > 1 ? '.03' : '.5'}) { discard; }
  let N = normalize(i.n); let T = normalize(i.fd); let L = g.sun.xyz; let V = normalize(g.cam.xyz - i.wp);
  let z = zone(i.wp); let vv = vol(i.wp + vec3f(0., .6, 0.));
  // coat: dark underfur, brown guard hairs, paler tips over the back, hump and neck; darker legs, tan muzzle
  let leg = ss(.62, .30, i.rp.y);
  let muz = ss(1.12, 1.24, i.rp.x);
  let top = ss(.86, 1.08, i.rp.y) * ss(1.05, .8, i.rp.x);
  var mid = mix(vec3f(.17, .11, .064), vec3f(.08, .051, .032), leg);
  mid = mix(mid, vec3f(.33, .245, .155), muz);
  mid *= 1. - .4 * ss(.04, .02, length(vec3f(hv.x, hv.y, abs(hv.z)) / hl - EYE) * hl);   // dark around the eyes
  // mouth: a dark line where the lips meet, and the cleft from the nose down to it
  let lip = .775 + (1.35 - i.rp.x) * .14;
  mid *= 1. - .7 * max(ss(.008, .003, abs(i.rp.y - lip)) * ss(1.16, 1.2, i.rp.x), ss(.006, .002, abs(i.rp.z)) * ss(1.34, 1.35, i.rp.x) * ss(.80, .795, i.rp.y) * ss(lip - .004, lip, i.rp.y));
  // where the coat is short (muzzle, paws) the skin layer already shows the coat colour, not dark underfur
  let hc = max(h, ss(.5, .1, fl) * .62);
  let tip = mix(mid * 1.35, vec3f(.37, .28, .175), top * .85);
  var alb = mix(mix(vec3f(.045, .03, .02), mid, ss(0., .45, hc)), tip, ss(.5, 1., h)) * (.7 + .6 * tx.a) * mix(.6, 1.15, tuft);
  let occ = mix(.3, 1., pow(hc, .9));
  let E = sunE(i.wp.y, z) * shadow9(i.wp + N * .15) * (.2 + ca * 1.3);
  let TL = dot(T, L); let H = normalize(V + L); let TH = dot(T, H);
  let dif = mix(sat(dot(N, L) * .65 + .35), sqrt(max(1. - TL * TL, 0.)), .45);
  let ndv = sat(dot(N, V));
  let am = amb(i.wp, N, vv.g, z) + side(i.wp, N, sat((vv.r - .5) * 4.), z) * .6;
  var c = alb * occ * (E * dif + am * 1.8)
    + E * pow(sqrt(max(1. - TH * TH, 0.)), 30.) * .10 * ss(.3, 1., h) * vec3f(1., .9, .75)
    + alb * pow(1. - ndv, 3.) * h * (E * (.5 + 1.5 * pow(sat(dot(-V, L)), 2.)) + am) * .9;
  // dark, wet: eye and nose
  c = mix(c, (E + am) * (.006 + pow(sat(dot(N, H)), 60.) * .5 + pow(1. - ndv, 3.) * .04)
    + am * pow(sat(dot(N, normalize(V + vec3f(0., 1.4, 0.)))), 50.) * 1.2, max(eye, nose) * step(h, 0.));
  return vec4f(fin(fog(c, i.wp, z)).rgb, al);
}
`;

// ---------------------------------------------------------------- the path: samples at equal steps of length
// per sample: x, z, tangent x, tangent z, ground height (smoothed, for the body), ground on the left / right rail
const BN = 768, BW = 0.24, bearP = new Float32Array(BN * 7);
let bearLen = 0;
// (px, pz): the first viewpoint; the bear starts a few steps before it passes in front of it
function bearInit(gy, px0, pz0) {
  // ground height between the voxel columns gy() snaps to
  const gs = (x, z) => {
    const p = (x - OX) / VS, q = (z - OZ) / VS, i = floor(p), j = floor(q), G = (a, b) => gy(OX + a * VS, OZ + b * VS);
    return mix(mix(G(i, j), G(i + 1, j), p - i), mix(G(i, j + 1), G(i + 1, j + 1), p - i), q - j);
  };
  const M = 2048, px = [], pz = [], len = [0], P = bearP;
  for (let k = 0; k <= M; k++) { const p = bearXZ(k / M * TAU); px.push(p[0]); pz.push(p[1]); if (k) len.push(len[k - 1] + hypot(px[k] - px[k - 1], pz[k] - pz[k - 1])); }
  bearLen = len[M];
  for (let k = 0, j = 0; k < BN; k++) { const d = k / BN * bearLen; while (len[j + 1] < d) j++; const u = (d - len[j]) / (len[j + 1] - len[j]); P[k * 7] = mix(px[j], px[j + 1], u); P[k * 7 + 1] = mix(pz[j], pz[j + 1], u); }
  const yc = new Float32Array(BN);
  for (let k = 0; k < BN; k++) {
    const a = (k + BN - 1) % BN * 7, b = (k + 1) % BN * 7, x = P[k * 7], z = P[k * 7 + 1];
    let tx = P[b] - P[a], tz = P[b + 1] - P[a + 1]; const l = hypot(tx, tz); tx /= l; tz /= l;
    P[k * 7 + 2] = tx; P[k * 7 + 3] = tz; yc[k] = gs(x, z);
    P[k * 7 + 5] = gs(x - tz * BW, z + tx * BW); P[k * 7 + 6] = gs(x + tz * BW, z - tx * BW);
  }
  for (let k = 0; k < BN; k++) { let s = 0; for (let d = -5; d <= 5; d++) s += yc[(k + d + BN) % BN]; P[k * 7 + 4] = s / 11; }
  let kn = 0; for (let k = 1; k < BN; k++) if (hypot(P[k * 7] - px0, P[k * 7 + 1] - pz0) < hypot(P[kn * 7] - px0, P[kn * 7 + 1] - pz0)) kn = k;
  BEAR.s = kn / BN * bearLen - 6;
  bearStep(0, 0, 0, 0);
}
// the path at distance s along it -> o[0..6]
function bearAt(s, o) {
  let f = s / bearLen; f = (f - floor(f)) * BN;
  const k = floor(f) % BN, u = f - floor(f), a = k * 7, b = (k + 1) % BN * 7;
  for (let i = 0; i < 7; i++) o[i] = bearP[a + i] + (bearP[b + i] - bearP[a + i]) * u;
}

// ---------------------------------------------------------------- behaviour, gait, pose
const STRIDE = 1.0, DUTY = 0.68, BHALF = STRIDE * DUTY / 2;
// s: distance walked; v: 0 standing .. 1 walking; mode: 0 walk, 1 pause (kind 0 sniff, 1 look); x, y, z, hd: where
// it stands and which way it faces (for the shadow under it and for key 7)
const BEAR = { s: 0, v: 1, mode: 0, kind: 0, t: 16, tm: 0, sniff: 0, look: 0, yaw: 0, pit: 0, seed: 12345, x: 0, y: 0, z: 0, hd: 0, fx: 1, fz: 0 };
const bearU = new Float32Array(BNB * 16 + 8), WJ = new Float64Array(BJ.length * 3), Qa = new Float64Array(7), Qb = new Float64Array(7), Qc = new Float64Array(7);
// rest frame of each bone (x along it, z to the left) and its length
const BR = BB.map(([a, b]) => {
  const d = [BJ[b][0] - BJ[a][0], BJ[b][1] - BJ[a][1], BJ[b][2] - BJ[a][2]], l = hypot(...d), x = d.map((c) => c / l);
  let z = [-x[0] * x[2], -x[1] * x[2], 1 - x[2] * x[2]]; const lz = hypot(...z); z = z.map((c) => c / lz);
  return { x, z, y: [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], l };
});
// the slope of the neck and of the head at rest
const BNECK = atan2(BJ[5][1] - BJ[4][1], BJ[5][0] - BJ[4][0]), BHEADA = atan2(BJ[6][1] - BJ[5][1], BJ[6][0] - BJ[5][0]);
const bearRnd = () => { BEAR.seed = (Math.imul(BEAR.seed, 1664525) + 1013904223) | 0; return (BEAR.seed >>> 8) / 16777216; };
// bone k from joint a to joint b with `left` (lx, ly, lz) as its sideways reference -> matrix in bearU
function bearBone(k, lx, ly, lz) {
  const a = BB[k][0] * 3, b = BB[k][1] * 3, r = BR[k], o = k * 16, m = bearU, j = BJ[BB[k][0]];
  let xx = WJ[b] - WJ[a], xy = WJ[b + 1] - WJ[a + 1], xz = WJ[b + 2] - WJ[a + 2], l = sqrt(xx * xx + xy * xy + xz * xz) || 1; xx /= l; xy /= l; xz /= l;
  const d = lx * xx + ly * xy + lz * xz; let zx = lx - xx * d, zy = ly - xy * d, zz = lz - xz * d; l = sqrt(zx * zx + zy * zy + zz * zz) || 1; zx /= l; zy /= l; zz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  for (let c = 0; c < 3; c++) { m[o + c * 4] = xx * r.x[c] + yx * r.y[c] + zx * r.z[c]; m[o + c * 4 + 1] = xy * r.x[c] + yy * r.y[c] + zy * r.z[c]; m[o + c * 4 + 2] = xz * r.x[c] + yz * r.y[c] + zz * r.z[c]; }
  for (let c = 0; c < 3; c++) m[o + 12 + c] = WJ[a + c] - (m[o + c] * j[0] + m[o + 4 + c] * j[1] + m[o + 8 + c] * j[2]);
  m[o + 15] = 1;
}
const LEGOFF = [0.25, 0.75, 0, 0.5]; // footfalls in the order left hind, left fore, right hind, right fore
// advance by dt seconds and pose the skeleton; (cx, cy, cz) is the visitor it may look at
function bearStep(dt, cx, cy, cz) {
  const B = BEAR;
  // --- what it is doing: walk for a while, slow to a stop, sniff or look around, walk on
  if ((B.t -= dt) < 0) { B.mode ^= 1; if (B.mode) { B.kind ^= 1; B.t = 7 + 4 * bearRnd(); } else B.t = 20 + 14 * bearRnd(); }
  B.tm += dt;
  B.v += ((B.mode ? 0 : 1) - B.v) * min(1, dt * 1.3);
  B.s += B.v * 0.85 * dt;
  const still = B.mode && B.v < 0.2;
  B.sniff += ((still && !B.kind ? 1 : 0) - B.sniff) * min(1, dt * 1.6);
  B.look += ((still && B.kind ? 1 : 0) - B.look) * min(1, dt * 2);
  const ph = B.s / STRIDE, kw = sstep(0.02, 0.3, B.v), c1 = TAU * ph;

  // --- hips and shoulders ride the path 1.26 m apart; the body frame (bx forward, by up, bz left) spans them
  bearAt(B.s - 0.68, Qa); bearAt(B.s + 0.58, Qb);
  const sw = 0.03 * sin(c1 - 0.3) * kw, sw2 = 0.02 * sin(c1 - 1.9) * kw;
  const hx = Qa[0] - Qa[3] * sw, hz = Qa[1] + Qa[2] * sw, hy = Qa[4] + 0.82 - 0.012 * cos(2 * c1) * kw;
  const sx = Qb[0] - Qb[3] * sw2, sz = Qb[1] + Qb[2] * sw2, sy = Qb[4] + 0.82 - 0.01 * cos(2 * c1 + 1.2) * kw - 0.11 * B.sniff;
  let bxx = sx - hx, bxy = sy - hy, bxz = sz - hz, l = sqrt(bxx * bxx + bxy * bxy + bxz * bxz); bxx /= l; bxy /= l; bxz /= l;
  let bzx = -(Qa[3] + Qb[3]) / 2, bzy = 0, bzz = (Qa[2] + Qb[2]) / 2; const dd = bzx * bxx + bzz * bxz; bzx -= bxx * dd; bzy -= bxy * dd; bzz -= bxz * dd;
  l = sqrt(bzx * bzx + bzy * bzy + bzz * bzz); bzx /= l; bzy /= l; bzz /= l;
  const byx = bzy * bxz - bzz * bxy, byy = bzz * bxx - bzx * bxz, byz = bzx * bxy - bzy * bxx;
  B.x = (hx + sx) / 2; B.z = (hz + sz) / 2; B.y = (Qa[4] + Qb[4]) / 2; B.hd = atan2(bxz, bxx); B.fx = bxx; B.fz = bxz;
  // spine and neck base: fixed in the body frame, the back bending a little from side to side
  for (let k = 0; k < 5; k++) {
    const dx = BJ[k][0] + 0.68, dy = BJ[k][1] - 0.82, dz = (k === 1 ? 0.018 : k === 2 ? -0.015 : 0) * sin(c1 + 0.6) * kw;
    WJ[k * 3] = hx + bxx * dx + byx * dy + bzx * dz; WJ[k * 3 + 1] = hy + bxy * dx + byy * dy + bzy * dz; WJ[k * 3 + 2] = hz + bxz * dx + byz * dy + bzz * dz;
  }

  // --- legs: foot on the path by gait phase, then shoulder/hip -> elbow/knee -> wrist/ankle solved to reach it
  for (let q = 0; q < 4; q++) {
    const front = q < 2, sd = q & 1 ? -1 : 1, j0 = 7 + 4 * q;
    let f = ph + LEGOFF[q]; f -= floor(f);
    let xr, lift = 0, pit, st = 0;
    if (f < DUTY) { const u = f / DUTY; xr = BHALF - STRIDE * f; pit = sstep(0.72, 1, u) * 0.55; st = sin(PI * u); } // planted; the heel rises before it leaves
    else { const v = (f - DUTY) / (1 - DUTY); xr = -BHALF + 2 * BHALF * v * v * (3 - 2 * v); lift = sin(PI * pow(v, 0.85)) * (front ? 0.10 : 0.06); pit = (0.55 + 0.45 * sstep(0, 0.3, v)) * (1 - sstep(0.5, 0.95, v)); } // swinging forward, paw hanging
    pit *= (front ? 0.85 : 0.45) * kw; lift *= kw;
    bearAt(B.s + (front ? 0.56 : -0.61) + xr, Qc);
    const tx = Qc[2], tz = Qc[3], cp = cos(pit), sp = sin(pit), ex = front ? -0.17 : -0.24, ey = front ? 0.10 : 0.12;
    // toe tip, then the wrist/ankle turned up about it by `pit`
    let px = Qc[0] - tz * sd * BW + tx * 0.11, py = (sd > 0 ? Qc[5] : Qc[6]) + lift + 0.03, pz = Qc[1] + tx * sd * BW + tz * 0.11;
    const ax = ex * cp + ey * sp, ay = -ex * sp + ey * cp;
    let wx = px + tx * ax, wy = py + ay, wz = pz + tz * ax;
    // shoulder/hip: in the body frame; the shoulder blade slides with the stride and lifts while it carries weight
    const dx = BJ[j0][0] + 0.68 + (front ? 0.45 : 0.15) * xr, dy = BJ[j0][1] - 0.82 + (front ? 0.04 * st * kw - 0.05 * abs(xr) / BHALF : 0), dz = BJ[j0][2];
    const rx = hx + bxx * dx + byx * dy + bzx * dz, ry = hy + bxy * dx + byy * dy + bzy * dz, rz = hz + bxz * dx + byz * dy + bzz * dz;
    const l1 = BR[5 + 3 * q].l, l2 = BR[6 + 3 * q].l;
    let vx = wx - rx, vy = wy - ry, vz = wz - rz, d = sqrt(vx * vx + vy * vy + vz * vz);
    const dm = (l1 + l2) * 0.998;
    if (d > dm) { const k = dm / d; px += vx * (k - 1); py += vy * (k - 1); pz += vz * (k - 1); vx *= k; vy *= k; vz *= k; wx = rx + vx; wy = ry + vy; wz = rz + vz; d = dm; } // out of reach: the foot comes with it
    vx /= d; vy /= d; vz /= d;
    // elbows bend back, knees forward, both a little outward
    let ox = (front ? -bxx : bxx) + bzx * sd * 0.15, oy = (front ? -bxy : bxy) + bzy * sd * 0.15, oz = (front ? -bxz : bxz) + bzz * sd * 0.15;
    const od = ox * vx + oy * vy + oz * vz; ox -= vx * od; oy -= vy * od; oz -= vz * od; l = sqrt(ox * ox + oy * oy + oz * oz); ox /= l; oy /= l; oz /= l;
    const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = sqrt(1 - ca * ca), o = j0 * 3;
    WJ[o] = rx; WJ[o + 1] = ry; WJ[o + 2] = rz;
    WJ[o + 3] = rx + (vx * ca + ox * sa) * l1; WJ[o + 4] = ry + (vy * ca + oy * sa) * l1; WJ[o + 5] = rz + (vz * ca + oz * sa) * l1;
    WJ[o + 6] = wx; WJ[o + 7] = wy; WJ[o + 8] = wz; WJ[o + 9] = px; WJ[o + 10] = py; WJ[o + 11] = pz;
  }

  // --- neck and head: low and swinging on the walk, down to the ground to sniff, round to the visitor to look
  const n0 = 12, vx = cx - WJ[n0], vy = cy - WJ[n0 + 1], vz = cz - WJ[n0 + 2];
  const lx = vx * bxx + vy * bxy + vz * bxz, ly = vx * byx + vy * byy + vz * byz, lz = vx * bzx + vy * bzy + vz * bzz, far = lx * lx + ly * ly + lz * lz > 1600;
  const yc = far ? 0.8 * sin(B.tm * 0.5) : clamp(atan2(lz, lx), -1.15, 1.15), pc = far ? 0.15 : clamp(atan2(ly, sqrt(lx * lx + lz * lz)), -0.3, 0.45) + 0.2;
  B.yaw += (B.look * yc + B.sniff * 0.3 * sin(B.tm * 0.7) + kw * 0.05 * sin(c1 + 0.5) - B.yaw) * min(1, dt * 3);
  B.pit += (B.look * pc - B.sniff * (1.15 + 0.04 * sin(B.tm * 9) * sin(B.tm * 1.3)) + kw * (0.03 * sin(2 * c1) - 0.2) - 0.1 - B.pit) * min(1, dt * 3);
  let ang = B.pit * 0.6 + BNECK, yw = B.yaw * 0.45, o = 12;
  for (let k = 0; k < 2; k++) {
    const ln = BR[3 + k].l, x = cos(ang) * cos(yw) * ln, y = sin(ang) * ln, z = cos(ang) * sin(yw) * ln;
    WJ[o + 3] = WJ[o] + bxx * x + byx * y + bzx * z; WJ[o + 4] = WJ[o + 1] + bxy * x + byy * y + bzy * z; WJ[o + 5] = WJ[o + 2] + bxz * x + byz * y + bzz * z;
    // sideways reference turned with the yaw
    const sx2 = -sin(yw), cz2 = cos(yw);
    bearBone(3 + k, bxx * sx2 + bzx * cz2, bxy * sx2 + bzy * cz2, bxz * sx2 + bzz * cz2);
    ang = B.pit + BHEADA; yw = B.yaw; o = 15;
  }
  // --- matrices: hips roll toward the swinging leg, the chest the other way
  const r0 = 0.05 * sin(c1 + 0.6) * kw, r2 = -0.04 * sin(c1 - 0.9) * kw;
  bearBone(0, bzx * cos(r0) + byx * sin(r0), bzy * cos(r0) + byy * sin(r0), bzz * cos(r0) + byz * sin(r0));
  bearBone(1, bzx, bzy, bzz);
  bearBone(2, bzx * cos(r2) + byx * sin(r2), bzy * cos(r2) + byy * sin(r2), bzz * cos(r2) + byz * sin(r2));
  for (let k = 5; k < BNB; k++) bearBone(k, bzx, bzy, bzz);
  bearU[BNB * 16 + 4] = -bxx; bearU[BNB * 16 + 5] = -bxy; bearU[BNB * 16 + 6] = -bxz;
}
