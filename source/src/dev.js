// ============================================================================
// development tools: only in dev.html (npm run build:dev), never in index.html
// ============================================================================
//   F    fly the camera along the scripted path (FLY in main.js), one minute through the whole world
//   B    the same flight as a benchmark: the resolution stays fixed, every frame is timed, the result is shown at the end
//   F, B or 1-6 during a flight stop it
{
  const LOGN = 1 << 16, logFrame = new Float32Array(LOGN), logGpu = new Float32Array(LOGN);
  let flying = false, bench = false, last = 0, nFrame = 0, nGpu = 0;
  const stop = () => { flying = bench = false; dynT = 0; };
  const report = () => {
    const st = (a, n) => { const s = Array.from(a.subarray(0, n)).sort((x, y) => x - y); let sum = 0; for (const v of s) sum += v; return { n, avg: sum / n, p99: s[min(n - 1, floor(n * 0.99))], max: s[n - 1] }; };
    const fm = (o) => `avg ${o.avg.toFixed(2)}  p99 ${o.p99.toFixed(2)}  max ${o.max.toFixed(2)} ms`;
    const f = st(logFrame, nFrame);
    info.textContent = `Fly-through ${W}x${H}, ${f.n} frames\nframe  ${fm(f)}\nGPU    ${nGpu ? fm(st(logGpu, nGpu)) : 'timestamp-query unavailable'}`;
  };
  // frame() moves the free camera and then calls render(): step in between and put the camera on the path instead
  const draw = render;
  render = () => {
    if (flying) {
      const dtr = F[LAST] - last; last = F[LAST];
      F[FLT] += min(dtr / 1000, 0.1); flyAt();
      if (bench) { if (nFrame < LOGN) logFrame[nFrame++] = dtr; if (F[GPU] > 0 && nGpu < LOGN) logGpu[nGpu++] = F[GPU]; }
      if (F[FLT] >= FLYT) { if (bench) report(); stop(); }
    }
    draw();
  };
  // dev.html#x,y,z,tx,ty,tz puts the camera at x,y,z looking at tx,ty,tz
  const hash = () => { const h = location.hash.slice(1).split(',').map(Number); if (h.length === 6 && !h.some(isNaN)) lookAt(...h); };
  addEventListener('hashchange', hash); hash();
  // dev.html#b<metres>,<state> puts the bear that far along its path: state 0 walking, 1 sniffing, 2 looking, 3 standing;
  // a third number draws that many shells of fur (1: the bare skin)
  const bhash = () => { const h = location.hash.slice(2).split(',').map(Number); if (location.hash[1] !== 'b' || isNaN(h[0])) return; const b = BEAR, s = h[1] | 0; b.s = h[0]; b.mode = +(s > 0); b.kind = +(s === 2); b.v = s ? 0 : 1; b.sniff = +(s === 1); b.look = +(s === 2); b.t = 1e9; b.sh = h[2] | 0; };
  addEventListener('hashchange', bhash); bhash();
  // dev.html#g<metres>,<angle>,<height> puts the camera that far in front of the ghost (angle in radians off his front), looking at him
  const ghash = () => { const h = location.hash.slice(2).split(',').map(Number); if (location.hash[1] !== 'g' || isNaN(h[0])) return; const a = GHOSTYAW + (h[1] || 0); lookAt(GHOSTP[0] + cos(a) * h[0], GHOST.y + (h[2] || 1.5), GHOSTP[1] - sin(a) * h[0], GHOSTP[0], GHOST.y + 1.15, GHOSTP[1]); };
  addEventListener('hashchange', ghash); ghash(); window.GHOST = GHOST;
  console.log('leaves', Wd.big.n, 'far', Wd.bigF.n, 'small', Wd.small.n, 'trees', Wd.trees.map((t) => t.n).join('+'), 'glints', nGl, 'terrain tris', T.start[256] * 2, 'props', Wd.props.map((t) => t.n).join('+'));
  addEventListener('keydown', (e) => {
    if (menu || e.repeat) return;
    if (e.code === 'KeyF' || e.code === 'KeyB') {
      if (flying) stop();
      else {
        flying = true; bench = e.code === 'KeyB'; F[FLT] = 0; last = F[LAST]; nFrame = nGpu = 0;
        // a benchmark hides the stats line and holds the resolution: dynT at -Infinity keeps frame() from tuning it
        if (bench) { hud = false; info.textContent = ''; dynT = -Infinity; }
      }
    } else if (/Digit[1-6]/.test(e.code)) stop();
  });
}
