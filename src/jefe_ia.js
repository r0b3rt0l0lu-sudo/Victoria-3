/* ===== EL JEFE: IA de mando de cada regimiento y de cada bando en el Modo Batalla =====
   En el Modo Batalla el jugador es un soldado raso, así que quien dirige son los jefes. Cada pocos segundos de campo, el jefe de cada bando
   evalúa a todos sus regimientos con un sistema de utilidades y les da una orden (un «plan» del campo, el mismo mecanismo que usaba el
   jugador) cuando una opción gana claramente a las demás, con histéresis (cada orden dura un tiempo) para que no cambie de idea a cada rato:
     · RELEVO     un regimiento quebrado (moral u organización bajas) se retira a retaguardia y la reserva ocupa su puesto.
     · ASALTO     con superioridad local, moral alta y el enemigo a menos de ~100 m, o con el enemigo desorganizado, carga a la bayoneta
                  (nunca contra infantería formada en cuadro: ahí manda la artillería o la caballería).
     · POSICIÓN   el que defiende y está en inferioridad local se cambia al mejor terreno cercano de su retaguardia (cobertura y altura).
     · ENVOLVER   el atacante con ventaja lanza al regimiento del extremo contra el flanco enemigo, y solo uno cada vez.
     · APOYO      quien va ganando acude en ayuda del vecino que está siendo desbordado.
     · CABALLERÍA espera en reserva; ataca cuando ve artillería sin protección o infantería desorganizada, y tras cargar se retira a rehacerse.
   Dentro de cada regimiento, el teniente es el jefe visible: marca la orden con gestos (ordenar, voz de mando, alzar la espada), se adelanta
   a la línea cuando se avanza y su pelotón la ejecuta con la IA individual de cada soldado (npc_combate.js): cada uno se mueve, se cubre y
   dispara a su manera, pero todos dentro de lo que ordena el jefe. */
const JF = {lead: new Map(), n: 0};
const jfOrg = o => clamp(o.d.o / DIVS[o.d.t].org, 0, 1), jfPow = o => o.d.s * clamp(jfOrg(o), 0.15, 1) * (o.type === 'art' ? 0.6 : o.type === 'cav' ? 0.8 : 1);
const JF_PO = {charge: 'bayoneta', defend: 'mantener', attack: 'avanzar', flank: 'avanzar', fall: 'cubrirse', target: 'bayoneta'};
const JF_SAY = {
  charge: ['¡Calad bayonetas! ¡Al asalto!', '¡Adelante, con la bayoneta!'], defend: ['¡Mantened la posición!', '¡Firmes en la línea!'], attack: ['¡Avanzad por tiempos!', '¡Adelante, en línea!'],
  flank: ['¡Por el flanco! ¡Rápido!'], fall: ['¡Replegaos a la segunda línea!', '¡Retroceded en orden!'], relief: ['¡Relevad la línea!'], target: ['¡Caballería, a la carga!']
};
function jfOrder(V, b, o, kind, plan, T, why) {
  plan._jf = 1; if (plan.i === undefined && /^(attack|flank|charge)$/.test(plan.k)) plan.i = 0; delete o.d.stay; o.d.plan = plan; o.skey = '';
  const sr = Math.max(0.1, V._sr || V.ts || 0.3), tR = performance.now() / 1000;
  o._jf = {k: kind, t0: V.t, until: V.t + T, why, t0r: tR};
  o._po = {k: JF_PO[kind] || 'avanzar', t0: tR, dur: Math.max(8, T / sr)};
  const c = SOLD.ctrl; if (c && !c.dead && Math.hypot(c.x - o.x, c.z - o.y) < 360) { const l = JF_SAY[kind] || JF_SAY.attack; try { srBark(o.side, 'Teniente', l[Math.floor(Math.random() * l.length)], o.x, o.y, tR); } catch (e) { } }
  JF.n++;
}
function jfSide(V, b, all, s) {
  const dir = s === 'A' ? 1 : -1, att = b.att === s, mine = all.filter(o => o.side === s && o.mode !== 'rout' && !o.garr), foes = all.filter(o => o.side !== s && o.mode !== 'rout' && (typeof mdSeen !== 'function' || mdSeen(V, b, all, s, o)));
  if (!foes.length || !mine.length) return;
  mine.forEach(o => { if (o._jf && o._jf.until <= V.t) { if (o.d.plan && o.d.plan._jf) { delete o.d.plan; o.skey = ''; } o._jf = null; } });
  const reserves = mine.filter(o => o.role === 'reserve' && o.type === 'inf' && !o.d.plan && !o._jf);
  const nearFoe = (o, R) => foes.reduce((m, f) => { const d = Math.hypot(f.x - o.x, f.y - o.y); return d < R && (!m || d < m.d) ? {f, d} : m; }, null);
  const ratio = o => { let a = 0, e = 0; mine.forEach(q => { if (Math.hypot(q.x - o.x, q.y - o.y) < 260) a += jfPow(q); }); foes.forEach(q => { if (Math.hypot(q.x - o.x, q.y - o.y) < 320) e += jfPow(q); }); return a / Math.max(0.04, e); };
  let issued = 0; const tf = V.tf;
  mine.slice().sort(() => Math.random() - 0.5).forEach(o => {
    if (issued >= 3 || (o._jf && o._jf.until > V.t) || o.d.plan || o.type === 'art' || o.type === 'tank' || o.enter) return;
    const org = jfOrg(o), mm = o.mm !== undefined ? o.mm : 0.8, nf = nearFoe(o, o.type === 'cav' ? 340 : 260), r = ratio(o);
    if (o.type === 'cav') {
      if ((o._jfCd || 0) > V.t) return; if (org < 0.45 || mm < 0.4) { o._jfCd = V.t + 70; const bx = clamp(o.x - dir * 170, 30, BV_W - 30); jfOrder(V, b, o, 'defend', {k: 'defend', pts: [[bx, o.y - 30], [bx, o.y + 30]]}, 40, 'rehacerse'); issued++; return; }
      const art = foes.filter(f => f.type === 'art' && Math.hypot(f.x - o.x, f.y - o.y) < 340).sort((p, q) => Math.hypot(p.x - o.x, p.y - o.y) - Math.hypot(q.x - o.x, q.y - o.y))[0];
      const weak = foes.filter(f => f.type === 'inf' && !(f.sq > V.t) && jfOrg(f) < 0.5 && Math.hypot(f.x - o.x, f.y - o.y) < 300).sort((p, q) => jfOrg(p) - jfOrg(q))[0];
      const tg = art || weak, waves = mine.filter(q => q.type === 'cav' && q.d.plan && q.d.plan._jf && q.d.plan.k === 'target').length; if (tg && org > 0.6 && mm > 0.5 && waves < 2 && V.t > (V['jfC' + s] || 0)) { V['jfC' + s] = V.t + 30; o._jfCd = V.t + 70; jfOrder(V, b, o, 'target', {k: 'target', foe: tg.d}, 28, art ? 'artillería sin protección' : 'infantería desorganizada'); issued++; }
      return;
    }
    if (o.role === 'reserve') return;
    if (!nf) {                                                       // sin enemigo cerca: apoyo al vecino en apuros
      const nb = mine.find(q => q !== o && q.type === 'inf' && q.role === 'line' && Math.hypot(q.x - o.x, q.y - o.y) < 200 && nearFoe(q, 220) && ratio(q) < 0.6);
      if (nb && r > 1.2 && mm > 0.55) { jfOrder(V, b, o, 'attack', {k: 'attack', pts: [[nb.x + dir * 24, nb.y + (o.y < nb.y ? -1 : 1) * nb.wid * 0.6]]}, 22, 'apoyar al vecino'); issued++; }
      return;
    }
    const sq = nf.f.sq > V.t;
    if ((mm < 0.25 || org < 0.28) && nf.d < 210) {                   // RELEVO
      const bx = clamp(o.x - dir * 90, 30, BV_W - 30); jfOrder(V, b, o, 'fall', {k: 'defend', pts: [[bx, o.y - o.wid / 2], [bx, o.y + o.wid / 2]]}, 30, 'unidad quebrada'); issued++;
      const rv = reserves.sort((p, q) => Math.hypot(p.x - o.x, p.y - o.y) - Math.hypot(q.x - o.x, q.y - o.y)).shift(); if (rv) { jfOrder(V, b, rv, 'attack', {k: 'attack', pts: [[o.x, o.y]]}, 30, 'relevo'); const c = SOLD.ctrl; if (c && Math.hypot(c.x - rv.x, c.z - rv.y) < 360) try { srBark(rv.side, 'Teniente', JF_SAY.relief[0], rv.x, rv.y, performance.now() / 1000); } catch (e) { } }
      return;
    }
    if (o.type === 'inf' && !sq && nf.d < 150 && mm > 0.5 && ((r > 1.3 && (att || jfOrg(nf.f) < 0.6)) || jfOrg(nf.f) < 0.38) && (o.ammo === undefined || o.ammo > 0.05 || true)) {      // ASALTO
      jfOrder(V, b, o, 'charge', {k: 'charge', pts: [[nf.f.x, nf.f.y]]}, 16, 'ventaja local'); issued++; return;
    }
    if (!att && r < 0.85 && nf.d < 280 && tf && typeof tacTerrScore === 'function') {   // POSICIÓN
      const here = tacTerrScore(tf, o.x, o.y, s); let best = null, bs = here + 0.12;
      for (let k = 50; k <= 140; k += 30) { const px = clamp(o.x - dir * k, 40, BV_W - 40), sc = tacTerrScore(tf, px, o.y, s) - 0.0006 * k; if (sc > bs) { bs = sc; best = px; } }
      if (best !== null) { jfOrder(V, b, o, 'defend', {k: 'defend', pts: [[best, o.y - o.wid / 2], [best, o.y + o.wid / 2]]}, 35, 'mejor terreno'); issued++; return; }
    }
    if (att && r > 0.95 && o.type === 'inf' && V.t > (V['jfF' + s] || 0)) {            // ENVOLVER (uno cada vez)
      const lines = mine.filter(q => q.role === 'line' && q.type === 'inf'), top = lines.reduce((m, q) => !m || q.y < m.y ? q : m, null), bot = lines.reduce((m, q) => !m || q.y > m.y ? q : m, null), edgeTop = o === top, edge = o === top || o === bot;
      const ends = foes.filter(f => f.role === 'line'), end = ends.reduce((m, f) => !m || (edgeTop ? f.y < m.y : f.y > m.y) ? f : m, null);
      if (edge && end && Math.hypot(end.x - o.x, end.y - o.y) < 420 && jfOrg(end) < 0.85) {
        V['jfF' + s] = V.t + 90; const ey = edgeTop ? 26 : BV_H - 24, xm = (o.x + end.x) / 2;
        jfOrder(V, b, o, 'flank', {k: 'flank', pts: [[xm, ey], [end.x + dir * (end.dep / 2 + 6), end.y + (edgeTop ? -1 : 1) * (end.wid / 2 + 2)]]}, 70, 'flanco enemigo al aire'); issued++;
      }
    }
  });
}
const _tacThinkJF = tacThink;
tacThink = function (V, b, all, dt) {
  _tacThinkJF.apply(this, arguments);
  if (!b.modo || V.over || b.prep || b.ended || V.replay || !(dt > 0)) return;
  V._jfT = (V._jfT || 0) + dt; if (V._jfT < 2.5) return; V._jfT = 0;
  try { ['A', 'B'].forEach(s => jfSide(V, b, all, s)); } catch (e) { if (!JF.err) { JF.err = 1; console.warn('jefe', e); } }
};
/* ---- el teniente, jefe visible del pelotón: gestos de mando y puesto de cabeza ---- */
const _b3FreeJF = b3Free;
b3Free = function (blk, f, j, x, z, yaw, clip, tU, ca) {
  const o = _b3FreeJF.apply(this, arguments);
  if (!G.bmode || blk.type !== 'inf' || typeof b3V3Roster !== 'function' || Math.hypot(x - ca.x, z - ca.z) > 260) return o;
  const r = b3V3Roster(blk, f, j); if (!r || r.rank !== 'Teniente' || (typeof b3V3IsBearer === 'function' && b3V3IsBearer(blk, f, j))) return o;
  const key = blk.id + ':' + f.i + ':' + j, mv = blk.mode === 'advance' || blk.mode === 'charge' || blk.mode === 'flank' || blk.mode === 'skirmish', want = mv ? 7 : blk.foe ? 3.5 : 0;
  let L = JF.lead.get(key) || 0; L += (want - L) * 0.02; JF.lead.set(key, L);
  const base = o || {x, z, yaw, clip, start: undefined}, fx = Math.cos(blk.hd), fz = Math.sin(blk.hd), out = {x: base.x + fx * L, z: base.z + fz * L, yaw: base.yaw, clip: base.clip};
  if ('start' in base) out.start = base.start;
  const jf = blk._jf; if (jf && tU - jf.t0r < 2.6 && blk.mode !== 'melee') {
    const n = jf.k === 'charge' || jf.k === 'target' ? 'alzar_espada_cargar' : jf.k === 'defend' ? 'voz_mando' : jf.k === 'fall' ? 'senal' : 'ordenar';
    if (npcHas(n)) { out.clip = n; out.start = jf.t0r; }
  }
  if (JF.lead.size > 400) JF.lead.clear();
  return out;
};
