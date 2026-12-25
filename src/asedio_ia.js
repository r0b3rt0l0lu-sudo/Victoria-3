/* ===== IA ATACANTE CONTRA FUERTES (SIA) =====
   Antes la IA atacante ignoraba la guarnición oculta del fuerte y se desangraba contra el resto de la línea: nadie asaltaba. Ahora, cada SIA.T s, el bando que NO controla el jugador y tiene
   enfrente un fuerte/reducto con guarnición, pasada la preparación de artillería (V.t > 45 s), lanza a la guarnición oleadas de infantería con buena moral y organización
   (hasta 2 oleadas a la vez; hasta 4 si la obra tiene brecha o < 70 % de solidez) con un plan 'target' sobre un regimiento de la guarnición. Al llegar a los muros entra en juego tacAssaultStep
   (escalas, zapadores, rendición). Los que están ya en plan, rotos o recién entrados no se tocan. */
const SIA = {on: true, T: 12, n: 0};
function siaThink(V, b, all, dt) {
  if (!SIA.on || V.over || b.prep || b.ended || V.replay || !(b.forts || []).length) return; V._siaT = (V._siaT || 0) + dt; if (V._siaT < SIA.T) return; V._siaT = 0; if (V.t < 45) return;
  const ps = typeof playerSide === 'function' ? playerSide(b) : null;
  ['A', 'B'].forEach(s => {
    if (s === ps) return;
    const forts = (b.forts || []).filter(f => f.hp > 0 && f.side !== s && f.kind !== 'trench'); if (!forts.length) return;
    const mine = all.filter(o => o.side === s && o.mode !== 'rout' && o.type === 'inf' && !(o.d.cust && o.d.cust.fort)); if (!mine.length) return;
    let waves = mine.filter(o => o.d.plan && o.d.plan.k === 'target').length;
    const brecha = forts.some(f => (f._gaps || []).length || f.hp / f.hpMax < 0.7), cap = brecha ? 4 : 2; if (waves >= cap) return;
    mine.sort(() => Math.random() - 0.5).forEach(o => {
      if (waves >= cap || o.d.plan || o.brk > 0 || o.enter) return; const org = typeof jfOrg === 'function' ? jfOrg(o) : 1, mm = o.mm !== undefined ? o.mm : 0.8; if (org < 0.45 || mm < 0.45 || o.d.s < 0.3) return;
      let best = null, bd = 1e9; forts.forEach(f => all.forEach(g => { if (g.side !== f.side || !(g.d.cust && g.d.cust.fort === f.id) || g.mode === 'rout') return; const d = Math.hypot(g.x - o.x, g.y - o.y); if (d < bd) { bd = d; best = g; } }));
      if (!best || bd > 900) return; waves++; SIA.n++;
      if (typeof jfOrder === 'function') jfOrder(V, b, o, 'target', {k: 'target', foe: best.d, pts: []}, 40, 'asalto al fuerte'); else { o.d.plan = {k: 'target', foe: best.d, pts: [], i: 0}; o.skey = ''; }
      if (!V.banSia || V.t - V.banSia > 15) { V.banSia = V.t; try { bvBanner(V, `🏯 ${G.C[o.tag].name}: asalto al fuerte`, s, ''); } catch (e) { } }
    });
  });
}
// artillería atacante: la mitad (al menos una pieza) se desplaza a batir la puerta y el puente del fuerte a ~230 u; el resto sigue en el frente. Se reparte por el id de cada batería.
function siaArt(V, b, all, dt) {
  if (V.over || b.prep || b.ended || V.replay || V.t < 30 || (V._siaA = (V._siaA || 0) + dt) < 6) return; V._siaA = 0; const ps = typeof playerSide === 'function' ? playerSide(b) : null;
  ['A', 'B'].forEach(s => { if (s === ps) return; const f = (b.forts || []).find(q => q.hp > 0 && q.side !== s && q.kind === 'fort'); if (!f) return;
    const arts = all.filter(o => o.side === s && o.type === 'art' && o.mode !== 'rout' && !o.d.cust), dir = f.side === 'A' ? 1 : -1, gx = f.x + dir * f.w / 2, gz = f.y;
    arts.forEach((o, i) => { const siege = i % 2 === 0 || arts.length === 1; o._siege = siege; if (!siege || o.d.plan) return;
      const d = Math.hypot(o.x - gx, o.y - gz); if (d > 300) { const px = gx + dir * 230, pz = gz + (i - arts.length / 2) * 14; o.d.plan = {k: 'attack', pts: [[px, pz]], i: 0, siege: 1}; o.skey = ''; }
      else { const g = all.find(q => q.side === f.side && q.d.cust && q.d.cust.fort === f.id && q.mode !== 'rout'); if (g) { o.d.plan = {k: 'target', foe: g.d, pts: [], i: 0, siege: 1}; o.skey = ''; } } }); });
}
const _siaThink = tacThink;
tacThink = function (V, b, all, dt) { const r = _siaThink.apply(this, arguments); try { siaThink(V, b, all, dt); siaArt(V, b, all, dt); } catch (e) { if (!SIA.err) { SIA.err = 1; console.warn('sia', e); } } return r; };
