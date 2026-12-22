/* Tropas que se quedan paradas sin motivo:
   · retirada ya completada: tras 6 s y sin aturdimiento el plan se descarta y la unidad vuelve a la IA normal (antes se quedaba «en retirada» para siempre y la IA de caballería la ignoraba)
   · línea defensiva sin enemigo cerca durante 35 s (a partir del minuto de batalla): sale a buscarlo en vez de esperar eternamente */
const _bvPlanStepAP = bvPlanStep;
bvPlanStep = function (V, b, blk, dt, all, home) {
  const pl = blk.d.plan;
  if (pl && !V.over && !b.ended && blk.type !== 'art') {
    if (pl.k === 'retreat' && pl.pts && pl.pts[0] && Math.hypot(pl.pts[0][0] - blk.x, pl.pts[0][1] - blk.y) <= 10) {
      if (pl._arr === undefined) pl._arr = V.t;
      if (V.t - pl._arr > 6 && !(blk.brk > 0)) { delete blk.d.plan; blk.skey = ''; return null; }
    } else if (pl.k === 'defend' && !blk.garr) {
      let nd = 1e9, nf = null; all.forEach(o => { if (o.side === blk.side || o.mode === 'rout' || o.role === 'reserve') return; const d = Math.hypot(o.x - blk.x, o.y - blk.y); if (d < nd) { nd = d; nf = o; } });
      if (nd > 175 && blk.mode === 'hold') { if (pl._idle === undefined) pl._idle = V.t; } else if (nd <= 175) pl._idle = undefined;
      if (!pl.sally && pl._idle !== undefined && V.t - pl._idle > 15 && V.t > 30 && nf) pl.sally = true; if (pl.sally && blk.d.anchorId !== undefined) { blk.d.noStay = 1; delete blk.d.stay; }
      if (pl.sally && nf) { const dir = blk.side === 'A' ? 1 : -1, tx = nf.x - dir * ((blk.dep + nf.dep) / 2 + 7), ty = nf.y; blk.foe = nf;
        if (Math.abs(nf.x - blk.x) < (blk.dep + nf.dep) / 2 + 10 && Math.abs(nf.y - blk.y) < (blk.wid + nf.wid) / 2 * 0.95) return {mode: 'melee', tx: blk.x, ty: blk.y, k: 0, path: null};
        return nd < 150 && blk.type !== 'cav' ? {mode: 'fire', tx: blk.x, ty: blk.y, k: 0.5, path: null} : {mode: 'advance', tx, ty, k: 1.1, path: [[blk.x, blk.y], [tx, ty]]}; }
    }
  }
  return _bvPlanStepAP.apply(this, arguments);
};
// vigilante: cualquier unidad de combate que lleva demasiado quieta, sin enemigo cerca, recibe una orden de «salir a buscarlo» (reutiliza el avance directo de la línea defensiva)
const _tacThinkAP = tacThink;
tacThink = function (V, b, all, dt) {
  const r = _tacThinkAP.apply(this, arguments);
  try {
    V._apT = (V._apT || 0) + dt; if (V._apT < 2 || V.over || b.prep || b.ended || V.t < 30) return r; V._apT = 0;
    all.forEach(o => {
      if (o.type === 'art' || o.garr || o.mode === 'rout' || o.role === 'reserve' || o.mode === 'deploy' || o.brk > 0 || o.enter || o.mode === 'victory') { o._apS = undefined; return; }
      const pl = o.d.plan, moved = o._apP ? Math.hypot(o.x - o._apP[0], o.y - o._apP[1]) : 99;
      if (moved > 4) { o._apP = [o.x, o.y]; o._apS = V.t; return; }
      if (o._apS === undefined) o._apS = V.t;
      // plan de defensa/retirada lejano en el que la unidad está encallada (choca con las de al lado): se descarta y la IA decide de nuevo
      if (pl && (pl.k === 'defend' || pl.k === 'retreat') && !pl.sally && pl.pts && pl.pts[0] && Math.hypot(pl.pts[0][0] - o.x, pl.pts[0][1] - o.y) > 10) { if (V.t - o._apS > 15) { delete o.d.plan; o.skey = ''; o._apS = V.t; } return; }
      // empujada con velocidad pero sin avanzar: atascada contra las de al lado; un pequeño desplazamiento lateral rompe el bloqueo
      if ((o.mode === 'advance' || o.mode === 'flank') && (o.sp || 0) > 1 && V.t - o._apS > 10) { o.y = clamp(o.y + (Math.random() < 0.5 ? -1 : 1) * (o.wid + 6), 40, BV_H - 30); o.x += (o.side === 'A' ? 1 : -1) * 6; o._apS = V.t; o._apP = [o.x, o.y]; return; }
      if (pl && pl.k !== 'target' && pl.k !== 'attack' && pl.k !== 'flank') { o._apS = undefined; return; }
      let nd = 1e9, nf = null; all.forEach(q => { if (q.side === o.side || q.mode === 'rout' || (q.role === 'reserve' && q.type !== 'art')) return; const d = Math.hypot(q.x - o.x, q.y - o.y); if (d < nd) { nd = d; nf = q; } });
      if (!nf || (nd < 110 && !(o.type === 'cav' && o.mode === 'hold')) || o.mode === 'melee' || o.mode === 'charge' || o.mode === 'fire' && nd < 150) { o._apS = V.t; return; }
      if (V.t - o._apS > ((o.mm !== undefined && o.mm < 0.4 && nd > 110) ? 45 : o.type === 'cav' && nd < 110 ? 8 : 15)) { o.d.plan = {k: 'defend', pts: [[o.x, o.y], [o.x + 20, o.y]], i: 0, sally: true, _ap: 1}; o.skey = ''; if (o.d.anchorId !== undefined) { o.d.noStay = 1; delete o.d.stay; } o._apS = V.t; }
    });
  } catch (e) { if (!window._apErr) { window._apErr = 1; console.warn('ap', e); } }
  return r;
};
// las posiciones de ancla (la IA fija dos regimientos por pueblo/fuerte) no pueden retener para siempre a quien ya salió a buscar al enemigo
const _bvAnchorAiAP = bvAnchorAi;
bvAnchorAi = function (V, b, all, s) { _bvAnchorAiAP.apply(this, arguments); all.forEach(o => { if (o.d.noStay && o.d.stay && o.d.anchorId !== undefined) delete o.d.stay; }); };
