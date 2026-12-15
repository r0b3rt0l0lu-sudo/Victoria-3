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
