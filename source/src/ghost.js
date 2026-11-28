// ================================================================ the ghost: a samurai of old, standing under the shrine gate
// No model file: armour and limbs are distance shapes joined and meshed like the bear. He is drawn as a dark,
// cold, half-transparent figure whose legs trail off into the ground mist. He turns to face whoever comes, and as
// they come near he comes apart from the feet up and drifts away; he gathers again once they have backed off.
const GHOSTP = [-44, 30], GHOSTYAW = 0.464;   // the gate's position and heading (world.js)
const GHOST = { y: 0, yaw: GHOSTYAW, head: 0, fade: 0, d: 1e9 }, ghostU = new Float32Array(8);

// rest pose: x forward, y up, z to his right; 1 unit = 1 m, 1.78 m to the top of the helmet bowl
function meshGhost() {
  const cap = (x, y, z, ax, ay, az, ra, bx, by, bz, rb) => {
    const ux = bx - ax, uy = by - ay, uz = bz - az, px = x - ax, py = y - ay, pz = z - az;
    const h = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz), 0, 1);
    return hypot(px - ux * h, py - uy * h, pz - uz * h) - mix(ra, rb, h);
  };
  const box = (x, y, z, hx, hy, hz, r) => { const dx = abs(x) - hx, dy = abs(y) - hy, dz = abs(z) - hz; return hypot(max(dx, 0), max(dy, 0), max(dz, 0)) + min(max(dx, dy, dz), 0) - r; };
  const sm = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
  const lame = (y, per) => 0.004 * cos(y * 2 * PI / per);   // rows of lacquered plates laced together
  let crest = 0;
  const sdf = (x, y, z) => {
    const az = abs(z);
    // legs: wide trousers gathered into shin guards with a flare over the knee, feet; he stands with the left foot forward
    let d = 1e9;
    for (let s = -1; s < 2; s += 2) {
      const w = z * s, f = s < 0 ? 0.11 : -0.05;   // how far forward this foot is
      let e = cap(x, y, w, -0.01, 0.96, 0.10, 0.125, f * 0.6 + 0.02, 0.53, 0.155, 0.108);
      e = sm(e, cap(x, y, w, f * 0.6 + 0.02, 0.50, 0.155, 0.086, f - 0.02, 0.10, 0.19, 0.058), 0.03);
      e = sm(e, hypot(x - f * 0.6 - 0.065, y - 0.50, w - 0.155) - 0.066, 0.03);
      e = sm(e, cap(x, y, w, f - 0.05, 0.05, 0.195, 0.05, f + 0.12, 0.042, 0.215, 0.044), 0.02);
      d = min(d, e);
    }
    d = max(d, 0.004 - y);
    // skirt of hanging armour panels, split between the panels toward the hem
    if (y > 0.5 && y < 1.1) {
      const th = atan2(z, x), r = hypot(x / 0.82, z), u = (y - 0.60) / 0.42;
      const R = mix(0.335, 0.20, u) - 0.045 * sstep(0.86, 1, abs(sin(th * 3.5))) * sstep(0.98, 0.72, y) + lame(y, 0.07);
      d = min(d, max((r - R) * 0.8, 0.60 - y, y - 1.02) - 0.008);
    }
    // cuirass, shoulders, neck
    d = sm(d, cap(x, y, z / 1.3, 0, 1.04, 0, 0.152, 0.015, 1.32, 0, 0.18) + lame(y, 0.062), 0.02);
    d = sm(d, cap(x, y, z, 0, 1.42, -0.19, 0.078, 0, 1.42, 0.19, 0.078), 0.04);
    d = sm(d, cap(x, y, z, 0, 1.46, 0, 0.056, 0.01, 1.56, 0, 0.054), 0.02);
    // arms: the right hangs at his side, the left rests on the hilt
    d = sm(d, cap(x, y, z, 0, 1.40, 0.235, 0.064, -0.03, 1.13, 0.285, 0.054), 0.03);
    d = sm(d, cap(x, y, z, -0.03, 1.13, 0.285, 0.054, 0.05, 0.90, 0.275, 0.043), 0.02);
    d = sm(d, hypot(x - 0.065, y - 0.855, z - 0.27) - 0.05, 0.02);
    d = sm(d, cap(x, y, z, 0, 1.40, -0.235, 0.064, -0.05, 1.15, -0.30, 0.054), 0.03);
    d = sm(d, cap(x, y, z, -0.05, 1.15, -0.30, 0.054, 0.17, 1.05, -0.215, 0.045), 0.02);
    d = sm(d, hypot(x - 0.19, y - 1.045, z + 0.205) - 0.052, 0.02);
    // shoulder guards: broad plates hanging from the shoulders, flaring outward
    d = min(d, box(x + 0.01, y - 1.30, az - (0.275 + (1.45 - y) * 0.22), 0.125, 0.15, 0.010, 0.012) + lame(y, 0.05));
    // head and face guard
    d = sm(d, hypot(x - 0.015, y - 1.615, z) - 0.10, 0.02);
    d = sm(d, hypot(x - 0.05, y - 1.57, z * 1.1) - 0.068, 0.03);
    // helmet: bowl, brim, neck guard flaring over the shoulders
    d = min(d, max(hypot(x + 0.005, y - 1.655, z) - 0.13, 1.632 - y));
    d = min(d, box(x - 0.125, y - 1.64 + (x - 0.1) * 0.25, z, 0.04, 0.006, 0.09, 0.008));
    if (y > 1.45 && y < 1.7) {
      const r = hypot(x, z), R = mix(0.24, 0.135, (y - 1.50) / 0.14) + lame(y, 0.047);
      d = min(d, max(abs(r - R) - 0.012, 1.50 - y, y - 1.645, x - 0.05));
    }
    // crest: two horns curving up from the brow
    crest = min(cap(x, y, az, 0.128, 1.665, 0.03, 0.024, 0.14, 1.79, 0.105, 0.02), cap(x, y, az, 0.14, 1.79, 0.105, 0.02, 0.125, 1.915, 0.12, 0.013));
    d = min(d, crest);
    // sword through the sash at his left hip: hilt, guard, scabbard
    d = min(d, cap(x, y, z, 0.31, 1.075, -0.165, 0.02, 0.135, 1.018, -0.198, 0.02));
    const qx = x - 0.125, qy = y - 1.015, qz = z + 0.20, t = qx * 0.936 + qy * 0.305 + qz * 0.176;
    d = min(d, max(abs(t) - 0.007, sqrt(max(qx * qx + qy * qy + qz * qz - t * t, 0)) - 0.045) - 0.006);
    d = min(d, cap(x, y, z, 0.125, 1.015, -0.20, 0.019, -0.50, 0.81, -0.318, 0.016));
    return d;
  };
  const vs = LV > 1 ? 0.024 : 0.016, ox = -0.58, oy = -0.03, oz = -0.40, nx = Math.ceil(0.96 / vs), ny = Math.ceil(2.02 / vs), nz = Math.ceil(0.80 / vs), D = new Float32Array(nx * ny * nz);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) D[x + nx * (y + ny * z)] = -sdf(ox + x * vs, oy + y * vs, oz + z * vs);
  const sn = surfaceNets(D, nx, ny, nz), nv = sn.nv, vb = new ArrayBuffer(nv * 16), f = new Float32Array(vb), s8 = new Int8Array(vb);
  for (let k = 0; k < nv; k++) {
    const x = ox + sn.pos[k * 3] * vs, y = oy + sn.pos[k * 3 + 1] * vs, z = oz + sn.pos[k * 3 + 2] * vs, e = 0.006;
    const ax = sdf(x + e, y, z) - sdf(x - e, y, z), ay = sdf(x, y + e, z) - sdf(x, y - e, z), az = sdf(x, y, z + e) - sdf(x, y, z - e), l = hypot(ax, ay, az) || 1;
    sdf(x, y, z);
    f[k * 4] = x; f[k * 4 + 1] = y; f[k * 4 + 2] = z;
    s8[k * 16 + 12] = round(ax / l * 127); s8[k * 16 + 13] = round(ay / l * 127); s8[k * 16 + 14] = round(az / l * 127); s8[k * 16 + 15] = crest < 0.012 ? 127 : 0;
  }
  return { vb, ib: new Uint32Array(sn.idx), nv };
}

// ---------------------------------------------------------------- shader
// u.p: position and heading; u.k.x: how far he has come apart (0 whole, 1 gone); u.k.y: how far the head is turned
const W_GHOST = S_B + /*wgsl*/`
struct GU { p: vec4f, k: vec4f };
@group(1) @binding(0) var<uniform> u: GU;
struct GI { @location(0) p: vec3f, @location(1) n: vec4f };
struct GO { @builtin(position) @invariant cp: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) rp: vec3f, @location(3) m: f32 };
fn g31(p: vec3f) -> f32 { var q = fract(p * vec3f(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
fn gvn(p: vec3f) -> f32 {
  let i = floor(p); let f = fract(p); let w = f * f * (3. - 2. * f); let e = vec2f(0., 1.);
  return mix(mix(mix(g31(i), g31(i + e.yxx), w.x), mix(g31(i + e.xyx), g31(i + e.yyx), w.x), w.y), mix(mix(g31(i + e.xxy), g31(i + e.yxy), w.x), mix(g31(i + e.xyy), g31(i + e.yyy), w.x), w.y), w.z);
}
fn roty(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(v.x * c + v.z * s, v.y, v.z * c - v.x * s); }
// puff: how far the surface is pushed out, for the glow around him
fn gpos(i: GI, puff: f32) -> GO {
  var o: GO;
  let t = g.cam.w; let d = u.k.x;
  var p = i.p; var n = i.n.xyz;
  // the head turns on the neck
  let hw = ss(1.44, 1.50, p.y);
  p = mix(p, roty(p, u.k.y), hw); n = normalize(mix(n, roty(n, u.k.y), hw));
  o.rp = p;
  p += n * puff;
  // he sways as a standing man does, and breathes
  p.x += sin(t * .5) * .006 * p.y; p.z += sin(t * .37 + 1.) * .008 * p.y;
  p += n * .004 * sin(t * 1.1) * ss(1., 1.25, p.y) * ss(1.5, 1.38, p.y);
  // the mist he is made of drifts: always a little about the legs, and all of him as he comes apart
  let nz = vec3f(gvn(o.rp * 3. + vec3f(0., -t * .3, 0.)), gvn(o.rp * 3. + vec3f(7., t * .2, 0.)), gvn(o.rp * 3. + vec3f(13., -t * .25, 0.))) - .5;
  let low = sat(1. - o.rp.y / 1.9);
  p += nz * .07 * low * low + (nz * vec3f(.5, .3, .5) + vec3f(0., .3, 0.)) * d * d * (.35 + low);
  o.wp = u.p.xyz + roty(p * u.k.z, u.p.w); o.n = roty(n, u.p.w); o.m = i.n.w;
  o.cp = g.vp * vec4f(o.wp, 1.);
  return o;
}
@vertex fn vs(i: GI) -> GO { return gpos(i, 0.); }
@vertex fn vsA(i: GI) -> GO { return gpos(i, .14); }
// x: how much of him is there at this point, y: the glowing edge where he is coming apart
fn there(i: GO) -> vec2f {
  let t = g.cam.w; let d = u.k.x; let y = i.rp.y;
  let n1 = gvn(i.rp * 7. + vec3f(0., -t * .25, 0.)); let n2 = gvn(i.rp * 19. + vec3f(t * .1, -t * .4, 0.));
  let th = (n1 * .7 + n2 * .3) * .55 + sat(y / 1.95) * .45;   // the feet go first
  let k = ss(d * 1.2 - .2, d * 1.2 - .05, th);
  let legs = ss(.12, .8, y + (n1 - .5) * .3);                 // he has no feet: the legs trail off into nothing
  return vec2f(k * legs * (.8 + .2 * n2), k * (1. - k) * 4.);
}
@fragment fn fsZ(i: GO) -> @location(0) vec4f {
  if (there(i).x < .05) { discard; }
  return vec4f(0.);
}
// how bright the place is: his own light is measured against it, so he shows in shade and in sun alike
fn lum(i: GO, N: vec3f, z: f32) -> f32 {
  let vv = vol(i.wp + vec3f(0., .6, 0.));
  return dot(amb(i.wp, N, vv.g, z) + sunE(i.wp.y, z) * .25, vec3f(.3, .5, .2)) + .02;
}
// the glow around him: the same figure swollen, brightest where it is seen face on, added behind the body
@fragment fn fsA(i: GO) -> @location(0) vec4f {
  let te = there(i);
  let N = normalize(i.n); let V = normalize(g.cam.xyz - i.wp); let z = zone(i.wp);
  let a = pow(abs(dot(N, V)), 2.5) * te.x * lum(i, N, z) * .2;
  let d = length(i.wp - g.cam.xyz);
  return vec4f(vec3f(.45, .78, .88) * a * exp(-SIG.g * d), 0.);
}
@fragment fn fs(i: GO) -> @location(0) vec4f {
  let te = there(i);
  if (te.x < .05) { discard; }
  let N = normalize(i.n); let V = normalize(g.cam.xyz - i.wp);
  let fr = pow(1. - abs(dot(N, V)), 2.5);
  let z = zone(i.wp); let vv = vol(i.wp + vec3f(0., .6, 0.));
  let E = sunE(i.wp.y, z) * shadow9(i.wp + N * .1) * sat(dot(N, g.sun.xyz) * .6 + .4);
  let am = amb(i.wp, N, vv.g, z);
  let cold = vec3f(.45, .78, .88);
  // dark iron and cloth, barely lit by the forest; a cold light of his own along every edge, as bright as the place is
  let la = lum(i, N, z);
  var c = vec3f(.028, .04, .048) * (E + am * 1.6) + cold * (.05 + fr * 2. + te.y * 5. + i.m * .5) * la;
  // eyes in the shadow of the helmet
  let eye = ss(.022, .007, length(vec3f(i.rp.x - .108, i.rp.y - 1.622, abs(i.rp.z) - .036)));
  c += vec3f(.6, .95, 1.) * eye * la * 16.;
  let a = sat(te.x * mix(.8, .97, fr) + eye);
  return vec4f(fin(fog(c, i.wp, z)).rgb * a, a);
}
`;

// ---------------------------------------------------------------- behaviour
function ghostStep(dt, cx, cy, cz) {
  const G = GHOST, dx = cx - GHOSTP[0], dz = cz - GHOSTP[1], d = hypot(dx, cy - G.y - 1.9, dz), wrap = (a) => a - 2 * PI * round(a / (2 * PI));
  G.d = d;
  // he fades as the visitor comes near, quicker than he gathers again
  const tg = 1 - sstep(3.5, 9.5, d);
  G.fade += (tg - G.fade) * (1 - exp(-dt / (tg > G.fade ? 0.8 : 2.5)));
  if (d < 45) {
    // he faces whoever comes: the body round slowly, the head sooner
    const a = atan2(-dz, dx);
    G.yaw += clamp(wrap(a - G.yaw), -1, 1) * min(dt * 0.25, 1);
    G.head += (clamp(wrap(a - G.yaw), -1.15, 1.15) - G.head) * (1 - exp(-dt / 0.7));
  } else { G.yaw += wrap(GHOSTYAW - G.yaw) * min(dt * 0.2, 1); G.head *= exp(-dt); }
  ghostU[0] = GHOSTP[0]; ghostU[1] = G.y + 0.4; ghostU[2] = GHOSTP[1]; ghostU[3] = G.yaw; ghostU[4] = G.fade; ghostU[5] = G.head; ghostU[6] = 1.35;   // a little larger than life
}
