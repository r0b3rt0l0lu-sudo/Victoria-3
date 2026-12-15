/* Equilibrio de batalla: freno suave al bando que va muy por delante (así el ganador no sale casi ileso).
   Una baja del bando perdedor se anula con probabilidad creciente según la ventaja numérica del rival; máx. 40 %. */
const EQ = {k: 0.5, cache: {t: -9, A: 1, B: 1}, skip: 0};
function eqCount(V) {
  const c = EQ.cache, t = Math.floor(V.t || 0); if (c.t === t) return c; c.t = t; c.A = c.B = 1;
  V.blocks.forEach(k => { if (k.type === 'art' || k.garr) return; let n = 0; for (const f of k.figs) if (f.alive) n++; c[k.side] += n; });
  return c;
}
const _srKillNPCEq = srKillNPC;
srKillNPC = function (S, V, key, p, fx, fz, lethal, tag) {
  // dificultad: fácil = tus soldados caen un 25 % menos; difícil = los enemigos aguantan un 25 % más
  const dif = typeof BM !== 'undefined' && BM.cfg && BM.cfg.dif !== undefined ? BM.cfg.dif : 1;
  if (lethal && p && ((dif === 0 && p.side === 'A') || (dif === 2 && p.side === 'B')) && Math.random() < 0.25) return;
  if (lethal && p && V.blocks && !(typeof BM !== 'undefined' && BM.cfg && BM.cfg.eq === 0)) {
    const c = eqCount(V), mine = c[p.side], foe = c[p.side === 'A' ? 'B' : 'A'], r = foe / mine;
    if (r > 1.25 && Math.random() < Math.min(EQ.k, 1 - 1.25 / r)) { EQ.skip++; return; }
  }
  return _srKillNPCEq(S, V, key, p, fx, fz, lethal, tag);
};
// lluvia y nieve: la pólvora húmeda falla más (sobre todo el sílex)
const _npcMisfireEq = npcMisfire;
npcMisfire = function (era, h1, h2) {
  if (_npcMisfireEq(era, h1, h2)) return true;
  const k = (typeof R !== 'undefined' && R.bviz && R.bviz._clhB && R.bviz._clhB.wx && R.bviz._clhB.wx.k) || '';
  return (k === 'rain' || k === 'snow') && Math.random() < (era === 'A' ? 0.25 : era === 'B' ? 0.08 : 0.02);
};
