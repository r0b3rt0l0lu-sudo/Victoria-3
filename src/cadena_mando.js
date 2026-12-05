/* ===== CADENA DE CDM E INFORMACIÓN =====
   · NIEBLA DE GUERRA PARA LA IA: el jefe de cada bando solo conoce a los regimientos enemigos que sus propias unidades ven (misma regla que la del jugador:
     alcance según el tiempo, cota alta, LOS y humo; la caballería ve más lejos) o que vio hace menos de 25 s de campo. Lo que no ve, no lo ataca ni lo evita.
   · MENSAJEROS: las órdenes del jefe ya no llegan al instante. Sale un jinete del cuartel general (≈100 u por detrás de la línea), cabalga hasta el regimiento y solo
     entonces el regimiento ejecuta la orden. Si hay enemigos cerca de su camino puede ser interceptado: la orden se pierde y el jefe debe repetirla.
   · ESTANDARTES: si cae el abanderado, el regimiento pierde moral al instante y otro recoge el estandarte pasados unos segundos (recupera algo). */
const CDM = {on: true, msgs: [], seen: {A: new Map(), B: new Map()}, upd: {A: -99, B: -99}, lost: 0, sent: 0, arrived: 0, fl: [], lastT: 0, V: null};
function mdSeen(V, b, all, s, e) {
  if (!CDM.on) return true;
  if (V.t - CDM.upd[s] > 1.5 || CDM.V !== V) { if (CDM.V !== V) { CDM.V = V; CDM.msgs = []; CDM.seen = {A: new Map(), B: new Map()}; CDM.upd = {A: -99, B: -99}; }
    CDM.upd[s] = V.t; const tf = V.tf, R0 = (typeof bvSightRange === 'function' ? bvSightRange(V, b) : 280), mine = all.filter(k => k.side === s && k.mode !== 'rout'), now = performance.now(), mem = CDM.seen[s];
    all.forEach(o => { if (o.side === s) return; let vis = (now - (o.fireAt || -1e9)) < 2500 || o.mode === 'melee';
      if (!vis) for (let i = 0; i < mine.length && !vis; i++) { const m = mine[i], d = Math.hypot(m.x - o.x, m.y - o.y), hi = tf && tf.hills && tf.hills.some(h => inEll(m.x, m.y, h)), r = R0 * (m.type === 'cav' ? 1.35 : 1) * (hi ? 1.3 : 1); if (d < r && (d < 110 || (typeof bvLosCached !== 'function' || bvLosCached(V, b, m, o)) && !(typeof bvSmokeBlock === 'function' && bvSmokeBlock(V, m, o)))) vis = true; }
      if (vis) mem.set(o.id, V.t); }); }
  const t = CDM.seen[s].get(e.id); return t !== undefined && V.t - t < 25;
}
const mdHQ = (V, s) => { const dir = s === 'A' ? 1 : -1, L = [...V.blocks.values()].filter(k => k.side === s && k.mode !== 'rout' && k.type !== 'art'); if (!L.length) return {x: s === 'A' ? 80 : BV_W - 80, y: BV_H / 2}; const cx = L.reduce((n, k) => n + k.x, 0) / L.length, cy = L.reduce((n, k) => n + k.y, 0) / L.length; return {x: clamp(cx - dir * 100, 30, BV_W - 30), y: cy}; };
const _jfOrderMD = jfOrder;
jfOrder = function (V, b, o, kind, plan, T, why) {
  if (!CDM.on) return _jfOrderMD(V, b, o, kind, plan, T, why);
  const hq = mdHQ(V, o.side), d = Math.hypot(o.x - hq.x, o.y - hq.y); if (d < 80 || o._msg) { if (o._msg) return; return _jfOrderMD(V, b, o, kind, plan, T, why); }
  o._msg = true; o._jf = {k: 'msg', t0: V.t, until: V.t + 90, why: 'mensajero en camino', t0r: performance.now() / 1000}; CDM.sent++;
  CDM.msgs.push({side: o.side, to: o, x: hq.x, y: hq.y, hd: 0, args: [V, b, o, kind, plan, T, why], t0: V.t});
};
function mdStep(V, b, all, dt) {
  if (!CDM.on || V.over || b.prep) return; if (CDM.V !== V) { CDM.V = V; CDM.msgs = []; CDM.seen = {A: new Map(), B: new Map()}; CDM.upd = {A: -99, B: -99}; }
  CDM.msgs = CDM.msgs.filter(m => {
    const o = m.to; if (!V.blocks.has(o.d) && !all.includes(o)) { o._msg = false; return false; }
    if (o.mode === 'rout') { o._msg = false; o._jf = null; return false; }
    const dx = o.x - m.x, dy = o.y - m.y, d = Math.hypot(dx, dy); m.hd = Math.atan2(dy, dx);
    if (d < 14) { o._msg = false; o._jf = null; CDM.arrived++; _jfOrderMD.apply(null, m.args); try { const c = SOLD.ctrl; if (c && Math.hypot(c.x - o.x, c.z - o.y) < 360) srBark(o.side, 'Mensajero', '¡Orden del general!', o.x, o.y, performance.now() / 1000); } catch (e) { } return false; }
    const step = Math.min(d, 32 * dt); m.x += dx / d * step; m.y += dy / d * step;
    let danger = 0; all.forEach(e => { if (e.side === m.side || e.mode === 'rout' || e.type === 'art') return; const r = Math.hypot(e.x - m.x, e.y - m.y); if (r < (e.type === 'cav' ? 110 : e.mode === 'skirmish' ? 90 : 55)) danger += e.type === 'cav' ? 1.6 : 1; });
    if (danger && Math.random() < Math.min(0.6, 0.1 * danger * dt)) { o._msg = false; o._jf = null; CDM.lost++; try { bvBanner(V, '✉️ Interceptado un mensajero: la orden no llegó', m.side, ''); } catch (e) { } return false; }
    return true; });
  // estandartes
  if (V.roster) V.roster.forEach(r => { if (r.rank === 'Abanderado' && r.dead && !r._fl) { r._fl = 1; const k = all.find(q => q.id === r.bk); if (!k || k.mode === 'rout') return; k.mm = Math.max(0, (k.mm !== undefined ? k.mm : 0.8) - 0.1); CDM.fl.push({t: V.t + 10, k}); try { bvBanner(V, `🏴 Cae el estandarte de ${G.C[k.tag].name}`, k.side, ''); } catch (e) { } } });
  CDM.fl = CDM.fl.filter(f => { if (V.t < f.t) return true; if (f.k.mode !== 'rout') { f.k.mm = Math.min(1, (f.k.mm !== undefined ? f.k.mm : 0.7) + 0.06); try { bvBanner(V, `🚩 Otro soldado recoge el estandarte de ${G.C[f.k.tag].name}`, f.k.side, ''); } catch (e) { } } return false; });
}
const _tacThinkMD = tacThink;
tacThink = function (V, b, all, dt) { _tacThinkMD(V, b, all, dt); try { mdStep(V, b, all, dt); } catch (e) { if (!CDM.err) { CDM.err = 1; console.warn('mando', e); } } };
// dibujo 3D de los mensajeros a caballo
const _b3FigMD = b3Fig;
b3Fig = function (S, V, blk, f, era, tU, cp, ca) {
  _b3FigMD(S, V, blk, f, era, tU, cp, ca);
  if (S._mdFr !== tU && CDM.msgs.length) { S._mdFr = tU; try { const kind = typeof b3V3CavKind === 'function' ? b3V3CavKind('husar') : 'husar'; CDM.msgs.forEach(m => { const set = b3Set(S, kind, era, m.args[2].tag, null), y = b3H(S.tf, m.x, m.y); _b3o.phase = 0.7; _b3o.h = 0; _b3o.bright = 0.5; _b3o.skin = 2; _b3o.horse = 1; _b3o.start = null; _b3o.tread = 0; try { set.add(Math.hypot(m.x - ca.x, y - ca.y, m.y - ca.z), m.x, y, m.y, Math.PI / 2 - m.hd, B3_S, m.args[2].tag, 'cab_galope', _b3o); } catch (e) { } }); } catch (e) { } }
};
