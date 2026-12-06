/* ===== CAMPAÑAS DE BATALLA (Modo Batalla) =====
   Cadenas de 3–4 batallas históricas jugadas como un mismo ejército. El progreso se guarda en localStorage ('v3_cpb') y sobrevive a recargar la página.
   Se arrastra entre batallas:
     · VETERANÍA: cada victoria sube la instrucción de tus tropas (+0,07; máx. 0,92);
     · BAJAS: si en la batalla anterior te quedó menos del 55 % de los hombres (según el rastreador de objetivo), el siguiente cuerpo llega diezmado: un tamaño menos y −0,1 de instrucción;
     · DERROTA: se puede repetir la batalla (cuenta como intento) o abandonar; la campaña solo avanza ganando;
     · HISTORIAL: bajas del enemigo causadas por ti (control de artillería) y objetivos cumplidos.
   Los escenarios en los que el jugador lleva el bando B del escenario histórico se invierten (swap) para que siempre seas «A». */
const CPB = {defs: [
  {id: 'napoleon', nom: 'Napoleón · 1805–1815', tag: 'FRA', steps: [{id: 'austerlitz', swap: 1}, {id: 'borodino', swap: 1}, {id: 'leipzig'}, {id: 'waterloo', swap: 1}], txt: 'La Grande Armée de Austerlitz a Waterloo.'},
  {id: 'unif', nom: 'Unificación alemana · 1866–1870', tag: 'PRU', steps: [{id: 'koniggratz', swap: 1}, {id: 'gravelotte', swap: 1}, {id: 'sedan', swap: 1}], txt: 'Prusia contra Austria y Francia.'},
  {id: 'gg', nom: 'Alemania en la Gran Guerra · 1914–1917', tag: 'GER', steps: [{id: 'tannenberg', swap: 1}, {id: 'marne', swap: 1}, {id: 'verdun', swap: 1}, {id: 'somme'}], txt: 'Del este al oeste: Tannenberg, Marne, Verdún y el Somme.'},
  {id: 'aliados', nom: 'Camino aliado · 1942–1944', tag: 'GBR', steps: [{id: 'alamein'}, {id: 'normandia', swap: 1}, {id: 'ardenas'}], txt: 'De El Alamein a las Ardenas.'},
  {id: 'urss', nom: 'Frente oriental · 1942–1943', tag: 'URS', steps: [{id: 'stalingrado'}, {id: 'kursk'}], txt: 'El Ejército Rojo gira la guerra.'}],
  st: null};
const cpbLoad = () => { try { return JSON.parse(localStorage.getItem('v3_cpb') || 'null'); } catch (e) { return null; } };
const cpbSave = s => { try { localStorage.setItem('v3_cpb', JSON.stringify(s)); } catch (e) { } };
const CPB_AUTO = (() => { try { const v = sessionStorage.getItem('bm-camp') === '1'; sessionStorage.removeItem('bm-camp'); return v; } catch (e) { return false; } })();
const cpbDef = id => CPB.defs.find(d => d.id === id);
function cpbApply() {
  const S = cpbLoad(); if (!S) return; const D = cpbDef(S.id), step = D && D.steps[S.step]; if (!step) return; const e = BM.esc.find(x => x.id === step.id); if (!e) return;
  ACT.bmesc({id: step.id}); const c = BM.cfg;
  if (step.swap) { [c.A, c.B] = [c.B, c.A]; c.att = c.att === 'A' ? 'B' : c.att === 'B' ? 'A' : c.att; }
  const dec = S.surv < 0.55 && S.step > 0; c.tr = clamp(0.55 + 0.07 * S.wins - (dec ? 0.1 : 0), 0.4, 0.92); if (dec) { const ks = Object.keys(BM.sizes), i = ks.indexOf(c.size); if (i > 0) c.size = ks[i - 1]; }
  c.camp = {id: S.id, step: S.step}; c.nom = `${D.nom} · batalla ${S.step + 1}/${D.steps.length}: ${e.nom}`;
  c.note = `🎖️ Campaña: victorias ${S.wins} · instrucción ${Math.round(c.tr * 100)} %${dec ? ' · <b>cuerpo diezmado</b> (un tamaño menos)' : ''}${S.kills ? ' · bajas causadas por ti: ' + S.kills : ''}${S.tries ? ' · intentos fallidos: ' + S.tries : ''}`;
  bmRender();
}
const _cpbRender = bmRender;
bmRender = function () {
  _cpbRender(); const box = document.querySelector('#bmov .bm-box'); if (!box) return; const S = cpbLoad(), c = BM.cfg || {}, anchor = box.querySelector('.bm-filt'); if (!anchor) return;
  const row = D => { const on = S && S.id === D.id; return `<button class="bm-card ${on ? 'on' : ''}" data-act="cpbstart" data-id="${D.id}"><b>🎖️ ${D.nom}</b><small class="bm-meta">${D.steps.length} batallas${on ? ` · vas por la ${S.step + 1}.ª` : ''}</small><span>${D.txt}</span></button>`; };
  anchor.insertAdjacentHTML('beforebegin', `<div class="bm-esc" style="max-height:none;margin-bottom:8px">${CPB.defs.map(row).join('')}</div>${S ? `<div class="bm-sub" style="margin:0 0 8px">🎖️ <b>${cpbDef(S.id).nom}</b> — batalla ${S.step + 1}/${cpbDef(S.id).steps.length}${c.camp ? '' : ' · <a href="#" data-act="cpbcont">continuar</a>'} · <a href="#" data-act="cpbreset">abandonar campaña</a></div>` : ''}`);
};
Object.assign(ACT, {
  cpbstart: d => { const S = cpbLoad(); if (S && S.id === d.id) { cpbApply(); return; } cpbSave({id: d.id, step: 0, wins: 0, surv: 1, kills: 0, tries: 0, hist: []}); cpbApply(); },
  cpbcont: () => cpbApply(), cpbreset: () => { try { localStorage.removeItem('v3_cpb'); } catch (e) { } if (BM.cfg) { BM.cfg.camp = null; BM.cfg.note = ''; } bmRender(); },
  cpbnext: () => { try { sessionStorage.setItem('bm-open', '1'); sessionStorage.setItem('bm-camp', '1'); } catch (e) { } location.reload(); }
});
const _cpbIntel = bmIntelHtml;
bmIntelHtml = function () { const c = BM.cfg || {}; return _cpbIntel() + (c.note ? '<br>' + c.note : ''); };
const _cpbResult = bmResult;
bmResult = function (b, winner) {
  _cpbResult(b, winner); const cfg = (b.modo && b.modo.cfg) || {}; if (!cfg.camp) return; const S = cpbLoad(); if (!S || S.id !== cfg.camp.id || S.step !== cfg.camp.step) return; const D = cpbDef(S.id), win = winner === 'A', O = b.obj;
  const surv = O && O.own0 ? clamp((O.own || 0) / O.own0, 0, 1) : 0.8, k = (typeof SOLD !== 'undefined' && SOLD.ctrl && SOLD.ctrl.kills) || 0;
  S.kills += k; S.hist.push({id: D.steps[S.step].id, win, surv: Math.round(surv * 100)});
  if (win) { S.wins++; S.surv = surv; S.step++; } else S.tries++;
  const done = win && S.step >= D.steps.length; cpbSave(S);
  const box = document.querySelector('#bmres .bm-btns'); if (!box) return;
  const msg = done ? `<p class="bm-sub">🏆 <b>¡Campaña «${D.nom}» completada!</b> ${S.wins} victorias · ${S.tries} derrotas · ${S.kills} bajas causadas por ti.</p>` : win ? `<p class="bm-sub">🎖️ Victoria. Conservas el ${Math.round(surv * 100)} % de tus hombres${surv < 0.55 ? ' — el próximo cuerpo llegará diezmado' : ''}. Quedan ${D.steps.length - S.step} batalla(s).</p>` : '<p class="bm-sub">❌ Derrota: la campaña no avanza. Puedes repetir la batalla.</p>';
  box.insertAdjacentHTML('beforebegin', msg);
  if (done) { try { localStorage.removeItem('v3_cpb'); } catch (e) { } } else box.insertAdjacentHTML('afterbegin', `<button class="primary" data-act="cpbnext">${win ? '➡ Siguiente batalla' : '🔁 Repetir batalla'}</button>`);
};
if (CPB_AUTO) { let n = 0; const iv = setInterval(() => { try { if (++n > 400) return clearInterval(iv); if (document.getElementById('bmov') && BM.cfg) { clearInterval(iv); cpbApply(); } } catch (e) { console.warn('campaña', e); clearInterval(iv); } }, 500); }
