// ================================================================ the ghost: a samurai of old, standing under the shrine gate
// No model file: armour and limbs are distance shapes joined and meshed like the bear, on a fine grid. He is drawn
// softly: a smoke-dark, half-transparent figure whose outline feathers away, with faint threads of light along the
// rows of his armour, and no feet. He turns to face whoever comes, and as they come near he comes apart from the
// legs up into motes of light that drift off; he gathers again once they have backed away.
const GHOSTP = [-44, 30], GHOSTYAW = 0.464;   // the gate's position and heading (world.js)
const GHOST = { y: 0, yaw: GHOSTYAW, head: 0, fade: 0, d: 1e9 }, ghostU = new Float32Array(8);

// rest pose: x forward, y up, z to his right; 1 unit = 1 m, 1.78 m to the top of the helmet bowl.
// Each vertex carries the part it belongs to: 0 cloth, 1 skirt, 2 cuirass, 3 shoulder guards, 4 neck guard (their rows
// of plates get threads of light), 5 helmet, 6 plain iron, 7 crest
function meshGhost() {
  const cap = (x, y, z, ax, ay, az, ra, bx, by, bz, rb) => {
    const ux = bx - ax, uy = by - ay, uz = bz - az, px = x - ax, py = y - ay, pz = z - az;
    const h = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz), 0, 1);
    return hypot(px - ux * h, py - uy * h, pz - uz * h) - mix(ra, rb, h);
  };
  const box = (x, y, z, hx, hy, hz, r) => { const dx = abs(x) - hx, dy = abs(y) - hy, dz = abs(z) - hz; return hypot(max(dx, 0), max(dy, 0), max(dz, 0)) + min(max(dx, dy, dz), 0) - r; };
  const sm = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
  const lame = (y, per) => 0.0035 * cos(y * 2 * PI / per);   // rows of lacquered plates laced together
  let part = 0;
  const sdf = (x, y, z) => {
    const az = abs(z);
    let d = 1e9, e;
    // legs: wide trousers gathered into shin guards with a cap over the knee; he stands with the left foot forward
    for (let s = -1; s < 2; s += 2) {
      const w = z * s, f = s < 0 ? 0.11 : -0.05;
      e = cap(x, y, w, -0.01, 0.95, 0.095, 0.112, f * 0.6 + 0.02, 0.52, 0.145, 0.10);
      e = sm(e, cap(x, y, w, f * 0.6 + 0.02, 0.50, 0.145, 0.08, f - 0.02, 0.10, 0.18, 0.056), 0.03);
      e = sm(e, hypot(x - f * 0.6 - 0.06, y - 0.50, w - 0.145) - 0.062, 0.03);
      e = sm(e, cap(x, y, w, f - 0.05, 0.05, 0.185, 0.048, f + 0.12, 0.042, 0.205, 0.042), 0.02);
      d = min(d, e);
    }
    d = max(d, 0.004 - y); part = 0;
    // shoulders, neck, arms: the right hangs at his side, the left rests on the hilt
    d = sm(d, cap(x, y, z, 0, 1.41, -0.16, 0.07, 0, 1.41, 0.16, 0.07), 0.04);
    d = sm(d, cap(x, y, z, 0, 1.46, 0, 0.05, 0.008, 1.56, 0, 0.05), 0.02);
    d = sm(d, cap(x, y, z, 0, 1.40, 0.20, 0.058, -0.03, 1.13, 0.245, 0.05), 0.03);
    d = sm(d, cap(x, y, z, -0.03, 1.13, 0.245, 0.052, 0.04, 0.90, 0.24, 0.04), 0.02);
    d = sm(d, cap(x, y, z, 0.045, 0.875, 0.24, 0.036, 0.062, 0.81, 0.236, 0.028), 0.02);
    d = sm(d, cap(x, y, z, 0, 1.40, -0.20, 0.058, -0.05, 1.15, -0.265, 0.05), 0.03);
    d = sm(d, cap(x, y, z, -0.05, 1.15, -0.265, 0.052, 0.165, 1.05, -0.19, 0.042), 0.02);
    d = sm(d, hypot(x - 0.185, y - 1.045, z + 0.185) - 0.045, 0.02);
    // sash round the waist
    e = (hypot(x / 0.158, z / 0.182) - 1) * 0.158; e = max(e, abs(y - 1.045) - 0.032) - 0.008; d = sm(d, e, 0.01);
    // head; the face guard with its nose and chin; hollow eyes
    d = sm(d, hypot(x - 0.012, y - 1.612, z) - 0.094, 0.02);
    e = sm(hypot(x - 0.04, y - 1.572, z * 0.92) - 0.07, cap(x, y, z, 0.10, 1.615, 0, 0.014, 0.122, 1.588, 0, 0.012), 0.012);
    d = sm(d, e, 0.02);
    // throat guard: a bib of plates hanging from the chin
    if (y > 1.4 && y < 1.6 && x > -0.02) { const r = hypot(x, z * 0.9), R = mix(0.118, 0.07, (y - 1.47) / 0.08) + lame(y, 0.027) * 0.6; e = max(abs(r - R) - 0.007, 1.47 - y, y - 1.55, -x - 0.01); d = min(d, e); }
    d = max(d, 0.019 - hypot(x - 0.108, y - 1.624, az - 0.036));
    // skirt of hanging armour panels, split between the panels toward the hem
    if (y > 0.5 && y < 1.1) {
      const th = atan2(z, x), r = hypot(x / 0.82, z), u = (y - 0.60) / 0.42;
      const R = mix(0.285, 0.185, u) - 0.04 * sstep(0.86, 1, abs(sin(th * 3.5))) * sstep(0.98, 0.72, y) + lame(y, 0.07);
      e = max((r - R) * 0.8, 0.60 - y, y - 1.02) - 0.006; if (e < d) { d = e; part = 1; }
    }
    // cuirass with a ridge down the front
    e = cap(x, y, z / 1.15, 0, 1.05, 0, 0.15, 0.012, 1.33, 0, 0.172) + lame(y, 0.062) - (x > 0 ? 0.004 * exp(-z * z / 1.5e-4) : 0);
    if (e < d) { d = e; part = 2; }
    // shoulder guards: broad plates hanging from the shoulders, flaring outward
    e = box(x + 0.01, y - 1.30, az - (0.238 + (1.45 - y) * 0.2), 0.115, 0.15, 0.008, 0.01) + lame(y, 0.05); if (e < d) { d = e; part = 3; }
    // helmet: ribbed bowl with a knob at the crown, brim; neck guard flaring over the shoulders
    e = max(hypot(x + 0.005, y - 1.655, z) - 0.127 - 0.0022 * cos(18 * atan2(z, x + 0.005)), 1.632 - y);
    e = min(e, hypot(x + 0.005, y - 1.785, z) - 0.016, box(x - 0.125, y - 1.64 + (x - 0.1) * 0.25, z, 0.04, 0.005, 0.088, 0.007));
    if (e < d) { d = e; part = 5; }
    if (y > 1.45 && y < 1.7) {
      const r = hypot(x, z), R = mix(0.24, 0.135, (y - 1.50) / 0.14) + lame(y, 0.047);
      e = max(abs(r - R) - 0.009, 1.50 - y, y - 1.645, x - 0.05); if (e < d) { d = e; part = 4; }
    }
    // crest: two flat horns curving up from the brow, a disc between them
    const hx = (x - 0.134) * 2.4;
    e = min(cap(hx, y, az, 0, 1.665, 0.028, 0.024, 0, 1.80, 0.10, 0.02), cap(hx, y, az, 0, 1.80, 0.10, 0.02, 0, 1.93, 0.118, 0.01)) / 2.4;
    e = min(e, max(abs(x - 0.138) - 0.004, hypot(y - 1.70, z) - 0.034));
    if (e < d) { d = e; part = 7; }
    // the long sword through the sash at his left hip: hilt, guard, scabbard; the short sword beside it
    e = cap(x, y, z, 0.31, 1.075, -0.15, 0.019, 0.135, 1.018, -0.183, 0.019);
    const qx = x - 0.125, qy = y - 1.015, qz = z + 0.185, t = qx * 0.936 + qy * 0.305 + qz * 0.176;
    e = min(e, max(abs(t) - 0.005, sqrt(max(qx * qx + qy * qy + qz * qz - t * t, 0)) - 0.042) - 0.005, cap(x, y, z, 0.125, 1.015, -0.185, 0.018, -0.50, 0.81, -0.303, 0.014));
    e = min(e, cap(x, y, z, 0.27, 1.04, -0.12, 0.016, 0.15, 1.003, -0.145, 0.016), cap(x, y, z, 0.15, 1.003, -0.145, 0.015, -0.22, 0.888, -0.222, 0.012));
    if (e < d) { d = e; part = 6; }
    return d;
  };
  // the grid is evaluated in blocks: one sample decides whether a block is anywhere near the surface
  const vs = LV > 1 ? 0.024 : LV ? 0.012 : 0.008, B = 4, ox = -0.58, oy = -0.03, oz = -0.40;
  const nx = Math.ceil(0.96 / vs / B) * B, ny = Math.ceil(2.02 / vs / B) * B, nz = Math.ceil(0.80 / vs / B) * B, D = new Float32Array(nx * ny * nz), far = vs * B * 1.4 + 0.02;
  for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B) {
    const c = sdf(ox + (bx + 1.5) * vs, oy + (by + 1.5) * vs, oz + (bz + 1.5) * vs), skip = abs(c) > far;
    for (let z = bz; z < bz + B; z++) for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) D[x + nx * (y + ny * z)] = skip ? -c : -sdf(ox + x * vs, oy + y * vs, oz + z * vs);
  }
  const sn = surfaceNets(D, nx, ny, nz), nv = sn.nv, vb = new ArrayBuffer(nv * 16), f = new Float32Array(vb), s8 = new Int8Array(vb);
  for (let k = 0; k < nv; k++) {
    const x = ox + sn.pos[k * 3] * vs, y = oy + sn.pos[k * 3 + 1] * vs, z = oz + sn.pos[k * 3 + 2] * vs, e = 0.004;
    const ax = sdf(x + e, y, z) - sdf(x - e, y, z), ay = sdf(x, y + e, z) - sdf(x, y - e, z), az = sdf(x, y, z + e) - sdf(x, y, z - e), l = hypot(ax, ay, az) || 1;
    sdf(x, y, z);
    f[k * 4] = x; f[k * 4 + 1] = y; f[k * 4 + 2] = z;
    s8[k * 16 + 12] = round(ax / l * 127); s8[k * 16 + 13] = round(ay / l * 127); s8[k * 16 + 14] = round(az / l * 127); s8[k * 16 + 15] = part;
  }
  // motes: points on his surface that lift off as he comes apart (x, y, z, a random number)
  const nm = LV > 1 ? 1500 : LV ? 4000 : UL ? 14000 : 8000, motes = new Float32Array(nm * 4);
  let seed = 12345; const rn = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let k = 0; k < nm; k++) { const v = rn() * nv | 0; motes[k * 4] = f[v * 4]; motes[k * 4 + 1] = f[v * 4 + 1]; motes[k * 4 + 2] = f[v * 4 + 2]; motes[k * 4 + 3] = rn(); }
  return { vb, ib: new Uint32Array(sn.idx), nv, motes };
}

// ---------------------------------------------------------------- shader
// u.p: position and heading; u.k: x how far he has come apart (0 whole, 1 gone), y how far the head is turned, z size
const W_GHOST = S_B + /*wgsl*/`
struct GU { p: vec4f, k: vec4f };
@group(1) @binding(0) var<uniform> u: GU;
struct GI { @location(0) p: vec3f, @location(1) n: vec4f };
struct GO { @builtin(position) @invariant cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) rp: vec3f, @location(3) @interpolate(flat) m: f32 };
const SILVER = vec3f(.62, .80, .86);
fn g31(p: vec3f) -> f32 { var q = fract(p * vec3f(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
fn gvn(p: vec3f) -> f32 {
  let i = floor(p); let f = fract(p); let w = f * f * (3. - 2. * f); let e = vec2f(0., 1.);
  return mix(mix(mix(g31(i), g31(i + e.yxx), w.x), mix(g31(i + e.xyx), g31(i + e.yyx), w.x), w.y), mix(mix(g31(i + e.xxy), g31(i + e.yxy), w.x), mix(g31(i + e.xyy), g31(i + e.yyy), w.x), w.y), w.z);
}
fn roty(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(v.x * c + v.z * s, v.y, v.z * c - v.x * s); }
// the order in which he comes apart: fine grained, the legs first (0 goes first, 1 last)
fn order(rp: vec3f) -> f32 { return (gvn(rp * 11.) * .34 + gvn(rp * 29.) * .33 + gvn(rp * 73.) * .33) * .36 + sat(rp.y / 1.95) * .64; }
@vertex fn vs(i: GI) -> GO {
  var o: GO;
  let t = g.cam.w; let d = u.k.x;
  var p = i.p; var n = i.n.xyz;
  // the head turns on the neck
  let hw = ss(1.44, 1.50, p.y);
  p = mix(p, roty(p, u.k.y), hw); n = normalize(mix(n, roty(n, u.k.y), hw));
  o.rp = i.p;
  // he sways as a standing man does, and breathes
  p.x += sin(t * .5) * .006 * p.y; p.z += sin(t * .37 + 1.) * .008 * p.y;
  p += n * .003 * sin(t * 1.1) * ss(1., 1.25, p.y) * ss(1.5, 1.38, p.y);
  // what he is made of drifts: always a little about the legs, and all of him as he comes apart
  let nz = vec3f(gvn(i.p * 2.5 + vec3f(0., -t * .22, 0.)), gvn(i.p * 2.5 + vec3f(7., t * .15, 0.)), gvn(i.p * 2.5 + vec3f(13., -t * .18, 0.))) - .5;
  let low = sat(1. - i.p.y / 1.9);
  p += nz * .05 * low * low + (nz * vec3f(.3, .2, .3) + vec3f(0., .18, 0.)) * d * d * (.3 + low);
  o.wp = u.p.xyz + roty(p * u.k.z, u.p.w); o.n = roty(n, u.p.w); o.m = i.n.w * 127.;
  o.cp = g.vp * vec4f(o.wp, 1.);
  return o;
}
// x: how much of him is there at this point, y: the soft edge where he is coming apart
fn there(i: GO) -> vec2f {
  let k = ss(u.k.x * 1.25 - .25, u.k.x * 1.25, order(i.rp));
  let legs = ss(.1, .85, i.rp.y + (gvn(i.rp * 5. + vec3f(0., -g.cam.w * .2, 0.)) - .5) * .25);   // no feet: the legs trail off into nothing
  return vec2f(k * legs, k * (1. - k) * 4.);
}
@fragment fn fsZ(i: GO) -> @location(0) vec4f {
  if (there(i).x < .04) { discard; }
  return vec4f(0.);
}
@fragment fn fs(i: GO) -> @location(0) vec4f {
  let te = there(i);
  if (te.x < .04) { discard; }
  let N = normalize(i.n); let V = normalize(g.cam.xyz - i.wp);
  let ndv = abs(dot(N, V));
  // the outline feathers away; just inside it lies a soft band of his own light
  let edge = ss(0., .45, ndv);
  let rim = pow(1. - ndv, 2.2) * edge;
  let z = zone(i.wp); let vv = vol(i.wp + vec3f(0., .6, 0.));
  let E = sunE(i.wp.y, z) * shadow9(i.wp + N * .1) * sat(dot(N, g.sun.xyz) * .6 + .4);
  let am = amb(i.wp, N, vv.g, z);
  // how bright the place is: his light is measured against it, so he shows in shade and in sun alike
  let la = dot(am + sunE(i.wp.y, z) * .25, vec3f(.3, .5, .2)) + .02;
  // threads of light along the rows of plates, and down the ribs of the helmet
  let id = i32(i.m + .5);
  let per = select(select(select(select(0., .047, id == 4), .05, id == 3), .062, id == 2), .07, id == 1);
  let qa = i.rp.y / max(per, .01); let wa = fwidth(qa) * 1.2 + .028;
  let qb = atan2(i.rp.z, i.rp.x + .005) * 18. / 6.2832; let wb = min(fwidth(qb), .5) * 1.2 + .05;
  var line = 0.;
  if (per > 0.) { line = 1. - ss(wa * .5, wa, abs(fract(qa) - .5)); }
  if (id == 5) { line = (1. - ss(wb * .5, wb, abs(fract(qb) - .5))) * ss(1.64, 1.67, i.rp.y) * .6; }
  // the threads are not even: they brighten and dim along each row, slowly
  line *= .3 + 1.2 * gvn(vec3f(i.rp.x * 26., floor(qa) * 3.7 + g.cam.w * .1, i.rp.z * 26.));
  let crest = f32(id == 7);
  // smoke-dark iron and cloth, barely lit by the forest
  var c = vec3f(.03, .04, .046) * (E + am * 1.6) + SILVER * (.04 + rim * 1.5 + line * edge * .24 + crest * .3 + te.y * .7) * la;
  // eyes: a quiet light far back in the hollows
  let eye = ss(.02, .004, length(vec3f(i.rp.x - .104, i.rp.y - 1.624, abs(i.rp.z) - .036)));
  c += SILVER * eye * la * 7.;
  let a = sat(te.x * edge * mix(.74, .92, rim) + eye * .6);
  return vec4f(fin(fog(c, i.wp, z)).rgb * a, a);
}
// motes of light: they sit unseen on his surface, lift off where he is coming apart, rise, wander and go out
struct MO { @builtin(position) cp: vec4f, @location(0) uv: vec2f, @location(1) a: f32 };
@vertex fn vsM(@location(0) m: vec4f, @builtin(vertex_index) vi: u32) -> MO {
  var o: MO;
  let t = g.cam.w; let s = m.w; let rp = m.xyz;
  let gone = u.k.x * 1.25 - order(rp);                           // below 0 still part of him; grows as the edge passes
  let idle = step(s, .05) * (1. - u.k.x);                        // a few drift off him all the time
  let life = fract(t * (.06 + .08 * fract(s * 7.13)) + s * 13.7);
  let amt = max(ss(-.05, .1, gone) * (1. - ss(.3, .75, gone)), idle * .6);
  let w = vec3f(gvn(rp * 3. + vec3f(s * 9., t * .13, 0.)), gvn(rp * 3. + vec3f(5., t * .1, s * 3.)), gvn(rp * 3. + vec3f(9., t * .11, s * 5.))) - .5;
  let p = rp + (vec3f(0., .7, 0.) * life * life + w * .5 * life) * mix(.5, 1., fract(s * 3.3));
  let wp = u.p.xyz + roty(p * u.k.z, u.p.w);
  let q = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2. - 1.;
  let d = length(wp - g.cam.xyz);
  let size = max(.004 + .007 * fract(s * 5.7), d * 1.3 / g.res.y);   // never thinner than a pixel or so
  o.cp = g.vp * vec4f(wp + (g.right.xyz * q.x + g.up.xyz * q.y) * size, 1.);
  o.uv = q; o.a = amt * sin(life * 3.1416) * ss(.3, 1.5, d) * exp(-SIG.g * d) * ss(.08, .5, rp.y + life);
  return o;
}
@fragment fn fsM(i: MO) -> @location(0) vec4f {
  let f = sat(1. - length(i.uv));
  return vec4f(SILVER * f * f * i.a * .5, 0.);
}
`;

// ---------------------------------------------------------------- behaviour
function ghostStep(dt, cx, cy, cz) {
  const G = GHOST, dx = cx - GHOSTP[0], dz = cz - GHOSTP[1], d = hypot(dx, cy - G.y - 1.9, dz), wrap = (a) => a - 2 * PI * round(a / (2 * PI));
  G.d = d;
  // he fades as the visitor comes near, quicker than he gathers again
  const tg = 1 - sstep(3.5, 9.5, d);
  G.fade += (tg - G.fade) * (1 - exp(-dt / (tg > G.fade ? 1.1 : 3)));
  if (d < 45) {
    // he faces whoever comes: the body round slowly, the head sooner
    const a = atan2(-dz, dx);
    G.yaw += clamp(wrap(a - G.yaw), -1, 1) * min(dt * 0.25, 1);
    G.head += (clamp(wrap(a - G.yaw), -1.15, 1.15) - G.head) * (1 - exp(-dt / 0.7));
  } else { G.yaw += wrap(GHOSTYAW - G.yaw) * min(dt * 0.2, 1); G.head *= exp(-dt); }
  ghostU[0] = GHOSTP[0]; ghostU[1] = G.y + 0.4; ghostU[2] = GHOSTP[1]; ghostU[3] = G.yaw; ghostU[4] = G.fade; ghostU[5] = G.head; ghostU[6] = 1.35;   // a little larger than life
}
