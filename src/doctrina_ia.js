/* ===== DOCTRINA TÁCTICA DE LA IA (DOC) =====
   Cada bloque de infantería elige su TÉCNICA DE COMBATE según la situación (sistema de utilidades con histéresis, como en la IA de Total War: puntuar varias opciones y quedarse
   con la mejor, sin cambiar de idea a cada rato). La técnica (blk.tech) la lee la IA individual de cada soldado (npc_combate.js). Se reevalúa cada ~4 s (mín. 14 s por técnica).
     linea       salvas disciplinadas de pie, sin buscar cobertura (avancarga a corta/media distancia, moral alta, terreno abierto).
     escaramuza  tiradores sueltos que aprovechan cobertura y disparan a voluntad (rifle/retrocarga, mucho terreno, enemigo con artillería, tropa ligera).
     saltos      fuego y movimiento: media sección avanza a saltos mientras la otra cubre (atacante, superioridad, distancia > 60 u).
     flanqueo    un grupo se abre por el costado y avanza mientras el resto fija; solo si el enemigo muestra el flanco o está fijado por un vecino.
     supresion   fuego rápido e impreciso para clavar al enemigo mientras un vecino maniobra (o cuando se está en inferioridad con buena munición).
     defensa     tras cobertura o en el fuerte; aguanta el puesto (defensor, terreno con parapetos, fortificación cerca).
     retirada    repliegue combatiente: unos retroceden a pie, de cara al enemigo, mientras otros disparan (moral baja pero sin romper, inferioridad clara).
   El jefe (jefe_ia.js) sigue decidiendo asalto, relevo y envolvimiento a nivel de regimiento; aquí se decide cómo combate cada pelotón. */
const DOC = {on: true, n: 0, by: {}, T: 4, DWELL: 25};
const DOC_SAY = {
  linea: ['¡Formad la línea! ¡Fuego por salvas!'], escaramuza: ['¡Dispersaos! ¡A cubierto, tiren a voluntad!'], saltos: ['¡Avance por saltos! ¡Una mitad cubre!'], flanqueo: ['¡Un grupo por el flanco!'],
  supresion: ['¡Fuego rápido, mantenedlos clavados!'], defensa: ['¡A cubierto! ¡Mantened el puesto!'], retirada: ['¡Repliegue combatiente! ¡Retroceded disparando!']
};
function docScores(V, S, blk, era, me) {
  const foe = blk.foe; if (!foe || foe.mode === 'rout') return null; const sc = {linea: 0, escaramuza: 0, saltos: 0, flanqueo: 0, supresion: 0, defensa: 0, retirada: 0};
  const d = Math.hypot(foe.x - blk.x, foe.y - blk.y), mm = blk.mm !== undefined ? blk.mm : 0.8, org = blk.d && DIVS[blk.d.t] ? clamp(blk.d.o / DIVS[blk.d.t].org, 0, 1) : 0.8;
  const rf = typeof WEAP_RANGE !== 'undefined' && typeof bvWeap === 'function' ? WEAP_RANGE[bvWeap(blk)] || 1 : 1, plan = blk.d && blk.d.plan ? blk.d.plan.k : '';
  const defending = blk.mode === 'hold' || plan === 'defend', att = plan === 'attack' || plan === 'flank' || blk.mode === 'advance';
  let ours = 0, theirs = 0, flankMate = false; V.blocks.forEach(q => { if (q.mode === 'rout' || q.type === 'art') return; const dd = Math.hypot(q.x - blk.x, q.y - blk.y);
    if (q.side === blk.side) { if (dd < 260) ours += q.d.s; if (q !== blk && dd < 220 && (q.tech === 'flanqueo' || (q.d.plan && q.d.plan.k === 'flank'))) flankMate = true; } else if (dd < 320) theirs += q.d.s; });
  const ratio = ours / Math.max(0.05, theirs);
  let cov = 0; if (S && S.cov) { const R0 = 45; for (const i of covCells(S, blk.x - R0, blk.y - R0, blk.x + R0, blk.y + R0, 0)) { const o = S.cov.list[i]; if (o && !o.pass && o.kind !== 'crater' && o.kind !== 'escalera') cov++; } }
  const covK = clamp(cov / 14, 0, 1), fort = !!(S && S.tf && (S.tf.fz || []).some(f => Math.hypot(f.x - blk.x, f.y - blk.y) < 90)), garr = !!(blk.d && blk.d.cust && blk.d.cust.fort);
  const angF = Math.abs(bvAng(foe.hd || 0, Math.atan2(blk.y - foe.y, blk.x - foe.x))), flankOpen = angF > 1.0 && d < 190;       // el enemigo no mira hacia mí: le veo el flanco
  const mod = era >= 'C', smooth = era <= 'B', skirm = blk.role === 'skirmish' || blk.mode === 'skirmish', foeArt = foe.type === 'art', foeCav = foe.type === 'cav';
  sc.linea = 0.35 + (smooth ? 0.3 : -0.2) + (mm > 0.55 ? 0.1 : -0.1) + (d < 150 * rf ? 0.1 : -0.1) - covK * 0.3 - (foeArt ? 0.3 : 0) + (foeCav ? 0.25 : 0) - (skirm ? 0.5 : 0);
  sc.escaramuza = 0.25 + (mod ? 0.3 : 0) + covK * 0.35 + (foeArt ? 0.35 : 0) + (skirm ? 0.6 : 0) + (rf > 1.15 ? 0.15 : 0) - (smooth && !skirm ? 0.2 : 0) - (foeCav ? 0.3 : 0);
  sc.saltos = 0.1 + (att ? 0.4 : 0) + (d > 60 ? 0.15 : -0.2) + (ratio > 1 ? 0.15 : 0) + (mod ? 0.2 : 0) - (defending ? 0.6 : 0) - (mm < 0.4 ? 0.3 : 0) - (foeCav ? 0.2 : 0);
  sc.flanqueo = (flankOpen ? 0.5 : -0.2) + (flankMate ? 0.3 : 0) + (ratio > 1.1 ? 0.15 : 0) + (d < 150 && d > 40 ? 0.1 : -0.1) + (mod ? 0.1 : 0) - (org < 0.4 ? 0.4 : 0) - (defending ? 0.4 : 0) - (foeCav ? 0.3 : 0);
  sc.supresion = (mod ? 0.15 : 0) + (flankMate ? 0.45 : 0) + (ratio < 0.95 && ratio > 0.5 ? 0.25 : 0) + covK * 0.1 + (blk.ammo !== undefined && blk.ammo > 0.5 ? 0.1 : 0);
  sc.defensa = (defending ? 0.55 : 0.05) + (fort || garr ? 0.4 : 0) + covK * 0.25 + (ratio < 0.8 ? 0.2 : 0) - (att ? 0.4 : 0);
  sc.retirada = (mm < 0.45 ? 0.35 : -0.3) + (ratio < 0.6 ? 0.4 : -0.2) + (org < 0.4 ? 0.2 : 0) + (mm < 0.2 ? -0.5 : 0);
  return sc;
}
function docChoose(V, S, blk, era, tU) {
  const me = typeof soldBlock === 'function' ? soldBlock(V) : null, st = blk._doc || (blk._doc = {t: -99, since: -99, side: Math.random() < 0.5 ? -1 : 1, k: ''});
  if (tU - st.t < DOC.T) return; st.t = tU; const sc = docScores(V, S, blk, era, me); if (!sc) { if (blk.tech) { blk.tech = ''; st.k = ''; } return; }
  let best = '', bv = -9; for (const k in sc) if (sc[k] > bv) { bv = sc[k]; best = k; }
  if (st.k && sc[st.k] !== undefined && (tU - st.since < DOC.DWELL || sc[st.k] >= bv - 0.2)) best = st.k;                                // histéresis
  if (best !== st.k) { st.k = best; st.since = tU; blk.tech = best; DOC.n++; DOC.by[best] = (DOC.by[best] || 0) + 1; st.side = Math.random() < 0.5 ? -1 : 1;
    if (blk.foe) { const fx = blk.foe.x - blk.x; st.side = (fx * (blk.y < BV_H / 2 ? 1 : -1) >= 0) ? 1 : -1; }                  // el flanqueo rodea hacia el lado con más espacio
    const c = SOLD.ctrl; if (c && !c.dead && Math.hypot(c.x - blk.x, c.z - blk.y) < 320 && blk.side === (me ? me.side : '') ) { try { const l = DOC_SAY[best]; srBark(blk.side, 'Teniente', l[0], blk.x, blk.y, tU); } catch (e) { } } }
  blk.tech = st.k;
}
const _docFree = b3Free;
b3Free = function (blk, f, j, x, z, yaw, clip, tU, ca, h1, h2) {
  try { if (DOC.on && blk.type === 'inf' && R.bviz && B3.S && blk._dtU !== tU && (!blk._doc || tU - blk._doc.t >= DOC.T)) { blk._dtU = tU; docChoose(R.bviz, B3.S, blk, t3Era(), tU); } } catch (e) { if (!DOC.err) { DOC.err = 1; console.warn('doc', e); } }
  return _docFree.apply(this, arguments);
};
