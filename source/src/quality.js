// ============================================================================
// quality level, chosen before anything is built
// ============================================================================
// LV: 0 High, 1 Medium, 2 Low. Medium and Low keep every 2nd / 4th leaf, glint and pebble and bake fewer shadows;
// Low also drops anti-aliasing and uses coarser meshes, cheaper filtering and fewer light shaft steps.
// localStorage.abyssal = "level,pixels,detail,samples,ultra" (samples, for testing, sets the anti-aliasing samples). abyssalLoad is set while the world is built: still set on the next
// visit means that load crashed the tab, so this one runs a level lower.
const mob = matchMedia('(pointer:coarse)').matches, mem = navigator.deviceMemory;
const keep = (k, v) => { try { localStorage[k] = v; } catch {} };
let SV = [], LV, bad;
try { SV = (localStorage.abyssal || '').split(','); bad = localStorage.abyssalLoad; } catch {}
LV = SV[0] ? +SV[0] : mob ? (mem > 7 ? 1 : 2) : mem <= 4 ? 2 : 0;
if (bad && LV < 2) { SV = [++LV]; keep('abyssal', LV); }
// UL (High only): 1 Ultra draws every pixel of the display, up to 4K, and never trades pixels for speed; 2 draws four
// times the display's pixels, up to 8K, and scales down (that takes the place of anti-aliasing). Both add detail.
const UL = LV ? 0 : +SV[4] || 0;
const THIN = 1 << LV, SHADOW = LV ? 2048 : 4096, AA = +SV[3] || (LV > 1 || UL > 1 ? 1 : 4), WATER = LV > 1 ? 256 : 512, RAYN = LV > 1 ? 12 : UL ? 56 : 34;
