/* ===== SOLDADO: MANTENIMIENTO DEL ARMA, ESCUADRA CON NOMBRE, TUTORIAL Y CONTROLES TÁCTILES =====
   · ARMA: cada disparo ensucia el cañón (la pólvora negra mucho más que la sin humo). Con el arma sucia aumentan los fallos de ignición, la lluvia moja la pólvora
     (era A/B) y, muy sucia, se encasquilla: hay que limpiarla con L (≈3,5 s sin poder disparar ni recargar). La barra «Arma» está en el panel.
   · ESCUADRA: los tres compañeros de fila más cercanos tienen nombre y carácter. Te vendan si estás herido, celebran tus bajas, avisan del peligro y, si caen, lo notas;
     si caes tú, ellos lo gritan.
   · TUTORIAL: la primera vez guía paso a paso (mirar, caminar, correr, apuntar, disparar, recargar, cubrirse). Se puede saltar; no vuelve a salir.
   · TÁCTIL: en pantallas táctiles aparecen palanca (mover), arrastre para mirar y botones (fuego, apuntar, recargar, cubrirse, vendar, limpiar, bayoneta, salir). */
const SX = {squad: [], tut: null, touch: {on: false, el: null}, wetT: 0};
const sxNow = () => performance.now() / 1000;
const sxRain = () => { try { const b = G.battles.find(x => x.id === UI.battle); return !!b && battleWeather(b).k === 'rain'; } catch (e) { return false; } };
// ---------- arma ----------
const _ctrlFireSX = ctrlFire;
ctrlFire = function (S, V, blk, O, D) {
  const c = SOLD.ctrl; if (!c || c.sp) return _ctrlFireSX(S, V, blk, O, D); const tU = sxNow();
  if (c.cleanT > tU) return;
  if (c.jam) { if (tU - (c.jamMsg || 0) > 1.6) { c.jamMsg = tU; toast('🔧', 'El arma está encasquillada: pulsa L para limpiarla y desatascarla.'); } c.cd = 0.3; return; }
  if (c.pt || c.rl || tU < (c.busyUntil || 0)) return _ctrlFireSX(S, V, blk, O, D);
  const era = t3Era(), foul = c.foul || 0, wet = era <= 'B' && sxRain();
  const p = (era === 'A' ? 0.07 : era === 'B' ? 0.025 : 0.006) + foul * 0.22 + (wet ? 0.13 : 0);
  if (Math.random() < p) { c.cd = 0.8; c.fireT = tU - 0.6; fxFlash(O.x + Math.cos(c.cyaw) * 2.4, O.y - 0.4, O.z + Math.sin(c.cyaw) * 2.4, 0.05); toast('💨', wet ? '¡Pólvora mojada: fallo de ignición!' : '¡Fallo de ignición!'); c.foul = Math.min(1, foul + 0.02); if (foul > 0.6 && Math.random() < 0.4) { c.jam = true; toast('🔧', '¡El arma se ha encasquillado! Límpiala con L.'); } return; }
  _ctrlFireSX(S, V, blk, O, D); c.foul = Math.min(1, (c.foul || 0) + (era <= 'B' ? 0.05 : era === 'C' ? 0.028 : 0.011));
};
function sxClean() { const c = SOLD.ctrl; if (!c || c.dead || c.sp) return; const tU = sxNow(); if (c.cleanT > tU) return; c.cleanT = tU + 3.5; c.cleanT0 = tU; c.jam = false; c.foul = 0; c.busyUntil = Math.max(c.busyUntil || 0, tU + 3.5); c.rl = null; toast('🧽', 'Limpias el cañón y la cazoleta…'); }
document.addEventListener('keydown', e => { if (!(SOLD.on && SOLD.ctrl) || e.ctrlKey || e.metaKey || e.altKey || /input|select|textarea/i.test((e.target && e.target.tagName) || '')) return; if (e.key.toLowerCase() === 'l') { sxClean(); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
// ---------- escuadra ----------
const SX_TRAITS = [{k: 'bravo', cheer: ['¡Así se hace!', '¡Dale otra!', '¡Uno menos!'], warn: ['¡Adelante, no se pare!'], mourn: 'Tu compañero {n} ha caído. Venga, a vengarlo.'}, {k: 'cauto', cheer: ['Buen tiro.', 'Tranquilo, apunta.'], warn: ['¡Cuidado, agáchate!', '¡Que vienen!'], mourn: '{n} ya no se levanta…'}, {k: 'bromista', cheer: ['¡Ese era para el cabo!', '¡Menudo ojo!'], warn: ['¡Que nos ven!'], mourn: '{n} ya no contará más chistes.'}];
function sxSquad(c, blk) {
  const V = R.bviz, out = [], fi = SOLD.fi, j = SOLD.j, tryF = [fi - 1, fi + 1, fi - 2, fi + 2, fi + 3, fi - 3];
  tryF.forEach(i => { if (out.length >= 3) return; const f = blk.figs.find(q => q.i === i); if (!f || f.kind === 'gun') return; const r = b3V3Roster(blk, f, j); if (r && !r.dead && r.key !== (c.rec && c.rec.key)) out.push({key: r.key, name: r.name, rank: r.rank, trait: SX_TRAITS[Math.floor(hash2(blk.id, i, 71) * SX_TRAITS.length)], dead: false, say: 0, heal: 0}); });
  return out;
}
const _ctrlStartSX = ctrlStart;
ctrlStart = function () { _ctrlStartSX(); const c = SOLD.ctrl; if (!c) return; SX.squad = []; SX.kills0 = 0; SX.lastWarn = 0; if (!c.sp) { try { SX.squad = sxSquad(c, soldBlock(R.bviz)); } catch (e) { } sxTouchShow(true); sxTutStart(c); } else sxTouchShow(true); };
const _ctrlExitSX = ctrlExit;
ctrlExit = function (why) { const c = SOLD.ctrl; if (c && why === 'dead' && SX.squad.length && !c.sp) { const f = SX.squad.find(q => !q.dead); if (f) { const p = SR2.all.get(f.key); try { srBark(soldBlock(R.bviz) ? soldBlock(R.bviz).side : 'A', f.name, `¡Han abatido a ${c.nombre || 'nuestro compañero'}!`, p ? p.x : c.x, p ? p.z : c.z, sxNow()); } catch (e) { } } }
  _ctrlExitSX(why); if (!SOLD.ctrl) { sxTouchShow(false); sxTutHide(); } };
function sxSquadTick(c, V, tU) {
  if (!SX.squad.length || c.sp || c.dead) return; const blk = soldBlock(V); if (!blk) return;
  SX.squad.forEach(m => { const p = SR2.all.get(m.key), r = V.roster && V.roster.get(m.key), gone = (V.kmap && V.kmap[m.key]) || (r && r.dead);
    if (gone && !m.dead) { m.dead = true; toast('💔', m.trait.mourn.replace('{n}', m.name)); c.kick += 0.03; return; } if (m.dead || !p) return;
    const d = Math.hypot(p.x - c.x, p.z - c.z);
    if (c.kills > SX.kills0 && tU - m.say > 6 && d < 25 && Math.random() < 0.5) { m.say = tU; const l = m.trait.cheer; try { srBark(blk.side, m.name, l[Math.floor(Math.random() * l.length)], p.x, p.z, tU); } catch (e) { } }
    const hurt = c.hp < 0.75 || (c.wz && (c.wz.arm || c.wz.leg)) || c.bleed > 0;
    if (hurt && d < 14 && tU - m.heal > 14) { m.heal = tU; c.hp = Math.min(1, c.hp + 0.12); if (c.wz && Math.random() < 0.5) { if (c.wz.arm > 0) c.wz.arm--; else if (c.wz.leg > 0) c.wz.leg--; } c.bleed = 0; toast('🩹', `${m.name} te venda deprisa.`); try { srBark(blk.side, m.name, '¡Aguanta, te vendo!', p.x, p.z, tU); } catch (e) { } }
    if (tU - m.say > 12 && tU - SX.lastWarn > 9 && m.trait.warn && SOLD.vis.size && [...SOLD.vis.values()].some(q => !q.cav && Math.hypot(q.x - c.x, q.z - c.z) < 90) && Math.random() < 0.02) { m.say = tU; SX.lastWarn = tU; const l = m.trait.warn; try { srBark(blk.side, m.name, l[Math.floor(Math.random() * l.length)], p.x, p.z, tU); } catch (e) { } } });
  SX.kills0 = c.kills;
}
// ---------- paso: limpieza (clip), escuadra, tutorial ----------
const _ctrlStepSX = ctrlStep;
ctrlStep = function (S, V, blk, dt) {
  const r = _ctrlStepSX(S, V, blk, dt), c = SOLD.ctrl; if (!c || c.sp || c.dead) return r; const tU = sxNow();
  if (c.cleanT > tU) { c.clip = 'recargar_pie_' + t3Era(); c.clipT = c.cleanT0; }
  try { sxSquadTick(c, V, tU); sxTutTick(c, tU); } catch (e) { if (!SX.err) { SX.err = 1; console.warn('soldado_extra', e); } } return r;
};
// ---------- tutorial ----------
const SX_STEPS = [
  {t: 'Mira alrededor moviendo el ratón (haz clic en el campo para capturarlo).', ok: (c, T) => Math.abs(((c.cyaw - T.y0 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) > 0.5},
  {t: 'Camina con W A S D.', ok: (c, T) => Math.hypot(c.x - T.x0, c.z - T.z0) > 8},
  {t: 'Corre manteniendo Mayús mientras caminas.', ok: c => c.run},
  {t: 'Apunta con el clic derecho (mira de precisión).', ok: c => c.ads},
  {t: 'Dispara con el clic izquierdo o la barra espaciadora.', ok: (c, T) => c.shots > T.s0},
  {t: 'Recarga con R (el avancarga tarda varios pasos).', ok: (c, T) => !!c.rl || T.rl},
  {t: 'Ponte de rodillas con Z para cubrirte.', ok: c => c.kneel || c.pose === 'rodilla' || c.pose === 'tumbado'}
];
function sxTutBox() { let el = document.getElementById('sxtut'); if (!el) { el = document.createElement('div'); el.id = 'sxtut'; el.style.cssText = 'position:fixed;left:50%;top:92px;transform:translateX(-50%);z-index:9998;background:rgba(10,14,18,.88);color:#f2e6bf;border:1px solid #c8a860;border-radius:6px;padding:8px 14px;font:600 15px sans-serif;max-width:min(560px,92vw);text-align:center;display:none'; el.innerHTML = '<div id="sxtutt"></div><div style="margin-top:6px;font:12px sans-serif;color:#b9ad8c"><span id="sxtutn"></span> · <a href="#" id="sxtuts" style="color:#e8d9a0">Saltar tutorial</a></div>'; document.body.appendChild(el); el.querySelector('#sxtuts').addEventListener('click', ev => { ev.preventDefault(); sxTutEnd(true); }); } return el; }
function sxTutDone() { try { return localStorage.getItem('v3_tut') === '1'; } catch (e) { return false; } }
function sxTutStart(c) { if (sxTutDone() || (typeof G !== 'undefined' && G.bmode === undefined && false)) return; SX.tut = {i: 0, x0: c.x, z0: c.z, y0: c.cyaw, s0: c.shots, rl: false, t0: sxNow()}; sxTutShow(); }
function sxTutShow() { const T = SX.tut, el = sxTutBox(); if (!T) { el.style.display = 'none'; return; } el.style.display = 'block'; el.querySelector('#sxtutt').textContent = '🎓 ' + SX_STEPS[T.i].t; el.querySelector('#sxtutn').textContent = `Paso ${T.i + 1}/${SX_STEPS.length}`; }
function sxTutHide() { const el = document.getElementById('sxtut'); if (el) el.style.display = 'none'; }
function sxTutEnd(skip) { SX.tut = null; sxTutHide(); try { localStorage.setItem('v3_tut', '1'); } catch (e) { } toast('🎓', skip ? 'Tutorial omitido. Puedes ver los controles en O (ajustes).' : '¡Tutorial completado! A por ellos.'); }
function sxTutTick(c, tU) { const T = SX.tut; if (!T || tU - T.t0 < 2.5) return; if (SX_STEPS[T.i].ok(c, T)) { T.i++; T.t0 = tU; T.x0 = c.x; T.z0 = c.z; T.y0 = c.cyaw; T.s0 = c.shots; if (T.i >= SX_STEPS.length) sxTutEnd(false); else sxTutShow(); } }
document.addEventListener('keydown', e => { const T = SX.tut; if (T && e.key.toLowerCase() === 'r') T.rl = true; }, true);
// ---------- controles táctiles ----------
const sxIsTouch = () => SX.touch.force || (window.matchMedia && matchMedia('(pointer:coarse)').matches) || 'ontouchstart' in window;
function sxTouchBuild() {
  if (SX.touch.el) return SX.touch.el; const el = document.createElement('div'); el.id = 'sxtouch'; el.style.cssText = 'position:fixed;inset:0;z-index:9997;pointer-events:none;display:none;user-select:none;-webkit-user-select:none;touch-action:none';
  const btn = (id, txt, css) => `<div data-b="${id}" style="position:absolute;pointer-events:auto;${css};width:58px;height:58px;border-radius:50%;background:rgba(20,26,32,.62);border:2px solid rgba(232,217,160,.7);color:#f2e6bf;font:24px sans-serif;display:flex;align-items:center;justify-content:center;touch-action:none">${txt}</div>`;
  el.innerHTML = `<div id="sxstick" style="position:absolute;left:22px;bottom:34px;width:130px;height:130px;border-radius:50%;background:rgba(20,26,32,.45);border:2px solid rgba(232,217,160,.6);pointer-events:auto;touch-action:none"><div id="sxknob" style="position:absolute;left:41px;top:41px;width:48px;height:48px;border-radius:50%;background:rgba(232,217,160,.65)"></div></div>`
    + btn('fire', '🔥', 'right:26px;bottom:90px;width:76px;height:76px') + btn('ads', '🎯', 'right:112px;bottom:140px') + btn('r', '🔄', 'right:112px;bottom:60px') + btn('z', '🧎', 'right:26px;bottom:182px') + btn('h', '🩹', 'right:190px;bottom:90px') + btn('l', '🧽', 'right:190px;bottom:160px') + btn('b', '🔪', 'right:190px;bottom:230px') + btn('tab', '⏹', 'right:26px;top:80px');
  document.body.appendChild(el); SX.touch.el = el;
  const key = k => document.dispatchEvent(new KeyboardEvent('keydown', {key: k, bubbles: true, cancelable: true})), st = el.querySelector('#sxstick'), kn = el.querySelector('#sxknob');
  const stick = (dx, dy) => { const L = Math.hypot(dx, dy) || 1, k = Math.min(1, L / 50); kn.style.transform = `translate(${dx / L * k * 40}px,${dy / L * k * 40}px)`; CK.w = dy < -18 ? 1 : 0; CK.s = dy > 18 ? 1 : 0; CK.a = dx < -18 ? 1 : 0; CK.d = dx > 18 ? 1 : 0; CK.shift = L > 62 ? 1 : 0; }; SX.touch.stick = stick;
  const sid = {}; st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); sid.o = [e.clientX, e.clientY]; sid.id = e.pointerId; });
  st.addEventListener('pointermove', e => { if (sid.id !== e.pointerId) return; stick(e.clientX - sid.o[0], e.clientY - sid.o[1]); });
  const end = e => { if (sid.id !== e.pointerId) return; sid.id = null; kn.style.transform = ''; CK.w = CK.s = CK.a = CK.d = CK.shift = 0; }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
  el.querySelectorAll('[data-b]').forEach(b => { const id = b.dataset.b; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); if (id === 'fire') CK.fire = 1; else if (id === 'ads') CK.ads = CK.ads ? 0 : 1; else if (id === 'l') sxClean(); else key(id === 'tab' ? 'Tab' : id); });
    b.addEventListener('pointerup', () => { if (id === 'fire') CK.fire = 0; }); b.addEventListener('pointercancel', () => { if (id === 'fire') CK.fire = 0; }); });
  // mirar: arrastrar con un dedo fuera de los controles
  let look = null; document.addEventListener('pointerdown', e => { const c = SOLD.on && SOLD.ctrl; if (!c || !SX.touch.on || e.pointerType === 'mouse' || e.target.closest('#sxtouch [data-b],#sxstick,#sxtut,button,a')) return; look = {id: e.pointerId, x: e.clientX, y: e.clientY}; }, true);
  document.addEventListener('pointermove', e => { const c = SOLD.on && SOLD.ctrl; if (!look || look.id !== e.pointerId || !c) return; c.cyaw += (e.clientX - look.x) * 0.006; c.pitch = clamp(c.pitch - (e.clientY - look.y) * 0.004, -1.3, 1.3); look.x = e.clientX; look.y = e.clientY; }, true);
  const lend = e => { if (look && look.id === e.pointerId) look = null; }; document.addEventListener('pointerup', lend, true); document.addEventListener('pointercancel', lend, true);
  return el;
}
function sxTouchShow(on) { if (!sxIsTouch()) return; const el = sxTouchBuild(); SX.touch.on = on; el.style.display = on ? 'block' : 'none'; if (!on) { CK.w = CK.s = CK.a = CK.d = CK.shift = CK.fire = CK.ads = 0; } }
// ---------- HUD: barra de arma y escuadra ----------
const _b3FrameSX = b3Frame;
b3Frame = function (V, b, g, lines, all) {
  _b3FrameSX(V, b, g, lines, all); const c = SOLD.on && SOLD.ctrl; if (!c || c.dead || c.sp) return; const tU = sxNow();
  g.save(); const X = BV_W - 380; g.textAlign = 'left';
  g.font = '13px sans-serif'; g.fillStyle = 'rgba(8,12,16,.8)'; g.fillRect(X, BV_H - 206, 370, 24); g.fillStyle = '#d9d2bc'; g.fillText(c.jam ? '🔧 ENCASQUILLADA (L)' : c.cleanT > tU ? '🧽 Limpiando…' : 'Arma', X + 8, BV_H - 189);
  const f = c.foul || 0; g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(X + 130, BV_H - 196, 230, 8); g.fillStyle = f < 0.4 ? '#79c35a' : f < 0.7 ? '#d9b55a' : '#d2574a'; g.fillRect(X + 130, BV_H - 196, 230 * f, 8);
  if (SX.squad.length) { g.fillStyle = 'rgba(8,12,16,.7)'; g.fillRect(12, 182, 190, 14 + SX.squad.length * 18); g.font = '600 12px sans-serif'; g.fillStyle = '#f2e6bf'; g.fillText('ESCUADRA', 20, 196); g.font = '12px sans-serif'; SX.squad.forEach((m, i) => { g.fillStyle = m.dead ? '#8a6a66' : '#d9d2bc'; g.fillText(`${m.dead ? '✝' : '•'} ${m.name} (${m.trait.k})`, 20, 213 + i * 18); }); }
  g.restore();
};
