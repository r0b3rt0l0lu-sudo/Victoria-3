/* ===== ACABADO GRÁFICO DE LA BATALLA 3D =====
   Mapa de tonos cinematográfico (ACES) y viñeta suave mientras se ve la batalla 3D; se restituye al salir. Se puede apagar con GFX3.on = false. */
const GFX3 = {on: true, exp: 1.12, vig: null, applied: false};
function gfx3Apply(on) {
  try { const r = R.renderer; if (!r || GFX3.applied === on) return; GFX3.applied = on; r.toneMapping = on ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping; r.toneMappingExposure = on ? GFX3.exp : 1;
    if (R.scene) R.scene.traverse(o => { if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); } }); } catch (e) { }
}
const _b3FrameG3 = b3Frame;
b3Frame = function () { if (GFX3.on) gfx3Apply(true); return _b3FrameG3.apply(this, arguments); };
setInterval(() => { if ((!B3.active || !GFX3.on) && GFX3.applied) gfx3Apply(false); }, 800);

// resolución dinámica: si los fotogramas tardan, baja la escala de dibujo (la copia del GL al lienzo 2D es lo más caro); sube despacio cuando sobra margen
const B3Q = {s: 1, ema: 16, t: 0, tu: 0, last: 0, auto: true};
const _b3FrameQ = b3Frame;
b3Frame = function () { const n = performance.now(), d = B3Q.last ? n - B3Q.last : 16; B3Q.last = n;
  if (B3.active && d < 400) { B3Q.ema += (d - B3Q.ema) * 0.08;
    if (B3Q.auto) { if (B3Q.ema > 30 && B3Q.s > 0.5 && n - B3Q.t > 1200) { B3Q.s = Math.max(0.5, B3Q.s - 0.1); B3Q.t = n; } else if (B3Q.ema < 19 && B3Q.s < 1 && n - B3Q.t > 4000) { B3Q.s = Math.min(1, B3Q.s + 0.05); B3Q.t = n; } } }
  if (B3.active && B3.S && B3.S.sets) { const q = 0.5 + 0.5 * B3Q.s; for (const k in B3.S.sets) B3.S.sets[k].dist = [32 * q, 140 * q]; }   // los soldados pasan antes a modelos simples si el equipo va justo
  return _b3FrameQ.apply(this, arguments); };
