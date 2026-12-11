/* ===== MODO BATALLA = JUEGO DE UN SOLO SOLDADO =====
   En el Modo Batalla (el de un solo combate, sin controlar el país) el jugador ya no manda regimientos ni elige tácticas: se mete en la piel de un
   soldado raso. Un solo botón, «Tomar el control y combatir», empieza la batalla y pone al jugador en primera persona en un soldado de la primera
   línea. Si cae, pasa al instante a otro soldado de su bando. Las tropas de ambos ejércitos las dirigen sus jefes (jefe_ia.js).
   Este módulo también arregla el ritmo del campo en este modo: la velocidad visible de cada bloque se limita a velocidades humanas y la
   animación (paso, trote, galope, carga) se elige por la velocidad real con la que se mueve, no por la velocidad interna de la simulación; y la
   caballería enemiga recibe los disparos del jugador (cae el jinete y el caballo). */
const MSOL = {cavDown: null, arm: 'inf', id: 0};                          // arma elegida (inf | cav | art) y regimiento concreto (0 = automático)
const MS_ARMS = {inf: ['🪖', 'Infantería'], cav: ['🐎', 'Caballería'], art: ['💣', 'Artillería']};
const msList = (V, arm) => soldBlocks(V).filter(k => k.tag === G.player && k.type === (arm || MSOL.arm) && !k.garr && k.mode !== 'rout' && soldSlots(k).length);
const msInf = V => msList(V, MSOL.arm);
function msLabel(V, k, i) { const nm = (MS_ARMS[k.type] || ['', ''])[1], pos = k.y < BV_H * 0.36 ? 'ala norte' : k.y > BV_H * 0.64 ? 'ala sur' : 'centro'; return `${nm} ${i + 1} · ${k.a ? k.a.name : ''} · ${pos}`; }
function msPick(V, near) {
  const l = msInf(V); if (!l.length) return null;
  if (near) { l.sort((a, b) => Math.hypot(a.x - near.x, a.y - near.z) - Math.hypot(b.x - near.x, b.y - near.z)); return l[0]; }
  l.sort((a, b) => b3V3Dist(V, a) - b3V3Dist(V, b)); return l[Math.floor(Math.random() * Math.min(3, l.length))];
}
// ---- un solo botón: empieza la batalla y entra en un soldado ----
function msPlay() {
  const V = R.bviz, b = G.battles.find(x => x.id === UI.battle); if (!b || !V) return;
  if (!B3.active || !B3.S) { toast('🧊', 'Espera un momento: el campo 3D se está preparando.'); return; }
  if (b.prep) ACT.tacstart();
  G.paused = false; R.bvPrevPause = false; UI.speed = Math.max(UI.speed || 1, 2);
  let blk = MSOL.id && msInf(V).find(k => k.id === MSOL.id); if (!blk) { MSOL.id = 0; blk = msPick(V); } if (!blk) { toast('⚠️', 'No queda ningún soldado de ese tipo en tu bando.'); return; }
  V.sel = blk; if (!SOLD.on) soldStart(); soldSet(blk);
  setTimeout(() => { if (SOLD.on && !SOLD.ctrl) ctrlStart(); }, 80);
  try { if (!document.fullscreenElement && ACT.bvfs) ACT.bvfs(); } catch (e) { }
  try { renderBattlePanel(); } catch (e) { }
}
ACT.bmplay = msPlay;
// ---- al morir: otro soldado, sin esperas y sin soltar el ratón ----
const _ctrlExitMSOL = ctrlExit;
ctrlExit = function (why) {
  if (why !== 'dead' || !G.bmode) return _ctrlExitMSOL(why);
  const lock = document.exitPointerLock; document.exitPointerLock = function () { };
  const c = SOLD.ctrl, last = c ? {x: c.x, z: c.z} : null;
  try { _ctrlExitMSOL(why); } finally { document.exitPointerLock = lock; }
  const V = R.bviz; if (!V) return;
  let blk = soldBlock(V); if (!blk || blk.type !== MSOL.arm || blk.tag !== G.player || !soldSlots(blk).length || blk.mode === 'rout') { blk = msPick(V, last) || (MSOL.arm !== 'inf' && (MSOL.arm = 'inf', MSOL.id = 0, msPick(V, last))); if (blk) soldSet(blk); }
  if (!blk) { try { soldStop(); } catch (e) { } toast('🏳️', 'Ya no queda ningún soldado de tu bando en pie.'); return; }
  setTimeout(() => { if (SOLD.on && !SOLD.ctrl) ctrlStart(); }, 60);
};
// ---- panel limpio: solo lo útil ----
const msBar = (b) => {
  const hint = b.prep ? '<div class="ms-hint">Elige arma y regimiento; serás un <b>soldado raso</b> (o jinete / artillero) de él. Tu teniente dirige al pelotón y cada soldado lucha por su cuenta; tú decides cómo. Si caes, pasas al siguiente soldado.</div>' : '';
  if (b.prep) { const V = R.bviz, arms = ['inf', 'cav', 'art'].map(a => [a, V ? msList(V, a) : []]).filter(q => q[1].length), cur = arms.find(q => q[0] === MSOL.arm) || arms[0]; if (cur) { MSOL.arm = cur[0]; if (MSOL.id && !cur[1].some(k => k.id === MSOL.id)) MSOL.id = 0; }
    const pick = cur ? `<div class="ms-pick"><div class="ms-arms">${arms.map(q => `<button data-msarm="${q[0]}" class="${q[0] === MSOL.arm ? 'on' : ''}">${MS_ARMS[q[0]][0]} ${MS_ARMS[q[0]][1]} <small>(${q[1].length})</small></button>`).join('')}</div><select data-msunit><option value="0">${MS_ARMS[MSOL.arm][1]} · primera línea (automático)</option>${cur[1].map((k, i) => `<option value="${k.id}"${k.id === MSOL.id ? ' selected' : ''}>${msLabel(V, k, i)}</option>`).join('')}</select></div>` : '';
    return `${pick}<button class="primary ms-go" data-act="bmplay">⚔️ Tomar el control y combatir</button>${hint}<div class="ms-side"><button data-act="bmmanual">📖 Manual</button><button data-act="bmquit">🏠 Salir</button></div>`; }
  return `${SOLD.on && !SOLD.ctrl ? '<button class="primary" data-act="bmplay">🎮 Volver al combate</button>' : ''}<button data-act="bvfs">⛶ Pantalla completa</button><button data-act="bvdens" data-tip="<b>Densidad de soldados</b><br>Limita cuántos soldados se dibujan para ir fluido y que el campo se lea. Auto se adapta al número de regimientos.">👥 ${RDP.label()}</button><button data-act="bvpause">${G.paused ? '▶ Continuar' : '⏸ Pausa'}</button><button data-act="bmmanual">📖 Manual</button><button data-act="bmquit">🏠 Salir</button>`;
};
const _rbpMSOL = renderBattlePanel;
renderBattlePanel = function () {
  const r = _rbpMSOL.apply(this, arguments);
  try { const b = G.battles.find(x => x.id === UI.battle), bar = document.getElementById('bt-cam'); if (G.bmode && b && b.modo && bar) { const h = msBar(b); if (bar._ms !== h || bar.innerHTML !== bar._msIn) { bar._ms = h; bar.innerHTML = h; bar._msIn = bar.innerHTML; } } } catch (e) { }
  return r;
};
document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('[data-msarm]'); if (!t) return; MSOL.arm = t.dataset.msarm; MSOL.id = 0; try { renderBattlePanel(); } catch (er) { } });
document.addEventListener('change', e => { const t = e.target; if (t && t.matches && t.matches('[data-msunit]')) { MSOL.id = +t.value || 0; try { const V = R.bviz, k = MSOL.id && msList(V).find(q => q.id === MSOL.id); if (k) { V.sel = k; if (B3.cam) { B3.cam.tx = k.x; B3.cam.tz = k.y; } } renderBattlePanel(); } catch (er) { } } });
(function () {
  const st = document.createElement('style');
  st.textContent = `body.bmode #battlepanel{left:0!important;top:0!important;transform:none!important;width:100vw!important;height:100vh!important;max-height:100vh!important;border-radius:0!important;display:flex;flex-direction:column;overflow:hidden!important;z-index:40}
body.bmode #battlepanel.open{display:flex!important}
body.bmode #battlepanel .bright,body.bmode #bt-terr,body.bmode #bt-sum,body.bmode .bt-fact,body.bmode #battlepanel .card,body.bmode #bt-orders,body.bmode #bt-strat,body.bmode #bt-log,body.bmode #battlepanel .bhint,body.bmode #battlepanel .bhead .bvplay,body.bmode #battlepanel .bhead .x{display:none!important}
body.bmode .ms-pick{display:flex;flex-direction:column;gap:6px;margin-bottom:8px}body.bmode .ms-arms{display:flex;gap:6px}body.bmode .ms-arms button{flex:1}body.bmode .ms-arms button.on{outline:2px solid #e0b040;background:#4a3a1c}body.bmode .ms-pick select{width:100%;padding:6px;background:#1c1a14;color:#f2e6bf;border:1px solid #6b5a38;border-radius:6px}
body.bmode .ms-side{display:flex;flex-direction:column;gap:8px}
body.bmode #battlepanel .bhead{flex:0 0 auto;padding:6px 14px}
body.bmode #battlepanel .bgrid{display:flex!important;flex:1 1 auto;min-height:0;padding:8px 12px 10px;gap:8px}
body.bmode #battlepanel .bleft{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:8px}
body.bmode #bmap{width:auto!important;height:auto!important;max-width:100%!important;max-height:calc(100vh - 170px)!important;margin:0 auto!important}
body.bmode #bt-cam{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center}
body.bmode #bt-cam button{padding:8px 16px;font-size:14px}
body.bmode #bt-cam .ms-go{padding:14px 34px;font-size:20px;letter-spacing:.06em}
body.bmode #bt-cam .ms-hint{flex:1 0 100%;text-align:center;color:var(--tx-2,#cdbd96);font-size:14px;max-width:720px;margin:0 auto}`;
  document.head.appendChild(st);
})();
/* ---- ritmo humano: velocidad visible y animación coherentes ----
   La simulación del campo mueve los bloques con velocidades internas que, vistas a pie de soldado, resultaban de atletas (hasta 50 u/s = 30 m/s)
   y alternaban a tirones entre «parado» y «galope», de modo que las figuras parecían deslizarse sin animación. Aquí se mide cuántos segundos de
   simulación pasan por segundo real, se limita la velocidad visible (1 u ≈ 0,6 m) a lo que un soldado o un caballo pueden hacer, y la animación
   se escoge por esa velocidad visible suavizada. */
const MS_CAP = {inf: {charge: 9, melee: 2, retreat: 8, rout: 8, advance: 4.4, skirmish: 4.4, flank: 5, def: 3.4}, cav: {gallop: 17, charge: 17, flank: 13, retreat: 13, rout: 15, def: 7.5}, art: {def: 3}, tank: {def: 5}};
function msRate(V) {
  const now = performance.now(); if (V._srT === undefined) { V._srT = now; V._srV = V.t; V._sr = V.ts !== undefined ? V.ts : 1; }
  else if (now - V._srT > 400) { const r = (V.t - V._srV) / ((now - V._srT) / 1000); if (r > 0.01) V._sr = V._sr * 0.5 + r * 0.5; V._srT = now; V._srV = V.t; }
  return Math.max(0.05, V._sr);
}
const _bvStepBlockMS = bvStepBlock;
bvStepBlock = function (V, b, blk, dt) {
  const r = _bvStepBlockMS.apply(this, arguments);
  if ((b.modo || SOLD.on) && !V.replay && dt > 0) try {
    const sr = msRate(V), T = MS_CAP[blk.type] || MS_CAP.inf, cap = (T[blk.mode] !== undefined ? T[blk.mode] : T.def) / sr, sp = Math.hypot(blk.vx, blk.vy);
    if (sp > cap) { const k = cap / sp; blk.vx *= k; blk.vy *= k; blk.sp = cap; }
    const vis = blk.sp * sr; blk._spv = blk._spv === undefined ? vis : blk._spv + (vis - blk._spv) * Math.min(1, dt / sr * 1.6);
  } catch (e) { }
  return r;
};
const _b3ClipMSOL = b3Clip;
b3Clip = function (blk, f, era, cav) {
  const c = _b3ClipMSOL(blk, f, era, cav), v = blk._spv; if (v === undefined || !(G.bmode || SOLD.on) || f.flee > 0 || blk.type === 'tank' || blk.type === 'art') return c;
  const K = (window.Troops3D && Troops3D.CLIPS && (cav ? Troops3D.CLIPS.jinete : Troops3D.CLIPS.soldado)) || {}, has = n => !!K[n], m = blk.mode;
  if (cav) {
    if (!/^cab_(parado|paso|trote|galope)/.test(c)) return c; const lz = /_lanza$/.test(c) ? '_lanza' : '', n = x => has(x + lz) ? x + lz : x;
    return v < 0.5 ? n('cab_parado') : v < 2.8 ? n('cab_paso') : v < 6.5 ? n('cab_trote') : v < 11 ? (has('cab_trote_levantado' + lz) ? 'cab_trote_levantado' + lz : n('cab_trote')) : (m === 'charge' || m === 'gallop') ? n('cab_galope_carga') : n('cab_galope');
  }
  if (!/^(marcha|cargar_bayoneta|carga_bayoneta)/.test(c)) { if (v > 1.3 && /^(idle|disparar)/.test(c) && m !== 'melee') return v < 3.3 ? 'marcha_ordinario_hombro' : 'marcha_carga_hombro'; return c; }
  if (v < 0.6) return (m === 'fire' || m === 'skirmish' || m === 'fixing') ? (era === 'A' ? 'disparar_A' : era === 'B' ? 'disparar_B' : 'disparar_D') : 'idle';
  const g = x => has(x) ? x : c;
  return v < 3.3 ? g('marcha_ordinario_hombro') : v < 5.2 ? g('marcha_carga_hombro') : v < 7.4 ? g('marcha_gimnastico_hombro') : (m === 'charge' ? g('carga_bayoneta_galope') : g('marcha_gimnastico_hombro'));
};
/* ---- caballería: ahora recibe disparos ---- */
function msCavFig(blk, f, j, x, z, yaw, clip, tU) {
  const V = R.bviz, key = blk.id + ':' + f.i + ':' + j, dn = V.cavDown && V.cavDown[key];
  if (dn) return {clip: 'caballo_caido', start: dn.t0};
  const me = SOLD._meT === tU ? SOLD._me : (SOLD._meT = tU, SOLD._me = soldBlock(V)); if (!me || me.side === blk.side) return null;
  const c = SOLD.ctrl; if (!c || c.dead || Math.hypot(c.x - x, c.z - z) > 320) return null;
  SOLD.visNew.set(key, {x, z, yaw, blk, cav: true, side: blk.side}); return null;
}
const _srKillMSOL = srKill;
srKill = function (S, V, c, key, p, hit, opts) {
  if (!p || !p.cav) return _srKillMSOL.apply(this, arguments);
  V.cavDown = V.cavDown || {}; if (V.cavDown[key]) return; const tU = performance.now() / 1000, bk = p.blk;
  V.cavDown[key] = {t0: tU}; c.kills++;
  fxFlash(p.x, b3H(S.tf, p.x, p.z) + 1.8, p.z, 0.2); bvPart(V, {k: 'dust', x: p.x, y: p.z, life: 0.9});
  try { const N = Math.max(8, bk.figs.filter(q => q.alive).length * 2 * 4); bk.d.s = Math.max(0.02, bk.d.s - 0.9 * bk.d.s / N * 3); } catch (e) { }
  try { srBark(p.side || bk.side, 'Soldado', '¡Han abatido a un jinete!', p.x, p.z, tU); } catch (e) { }
  if (typeof SR2 !== 'undefined') SR2.kills++;
};
