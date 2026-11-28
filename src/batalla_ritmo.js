/* ===== batalla_ritmo.js — el día de batalla no corre hasta que las tropas se ven =====
   Con el visor abierto, el día solo avanza cuando hay contacto (infantería a < 230 u de un enemigo o artillería a < 420 u) o tras 4 intentos
   de espera. Así el desgaste del día no ocurre mientras los ejércitos aún marchan (antes la batalla se resolvía antes de que llegaran). */
const _battleDayRitmo = battleDay;
battleDay = function (b) {
  const V = R.bviz;
  if (V && V.id === b.id && !b.prep && !b.ended && V.goT !== undefined && !b.contacto) {
    let hit = false; V.blocks.forEach(a => { if (hit || a.side !== 'A' || a.mode === 'rout') return; V.blocks.forEach(c => { if (hit || c.side !== 'B' || c.mode === 'rout') return; const d = Math.hypot(a.x - c.x, a.y - c.y), lim = (a.type === 'art' || c.type === 'art') ? 420 : 230; if (d < lim) hit = true; }); });
    b._wait = (b._wait || 0) + 1; if (hit || b._wait > 4) { b.contacto = true; if (typeof bvBanner === 'function') bvBanner(V, '¡Contacto con el enemigo!', 'A', '⚔️'); } else return;      // marcha de aproximación: sin bajas ni días
  }
  return _battleDayRitmo(b);
};
