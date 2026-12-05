/* ===== RENDIMIENTO Y LEGIBILIDAD DEL CAMPO + AVISOS ORDENADOS =====
   · DENSIDAD: cada figura del campo representa a varios soldados (hasta 12). Con muchos regimientos eso son miles de soldados animados y el campo se vuelve una
     mancha. Ahora hay un presupuesto de soldados dibujados que se reparte entre las figuras de infantería (más regimientos → menos soldados por figura); tu propio
     regimiento siempre se dibuja completo. Botón «👥 Densidad»: Auto · Baja · Alta (se recuerda).
   · AVISOS: en el Modo Batalla no salen avisos de campaña (declaraciones de guerra, Estado Mayor…), se agrupan los repetidos y duran menos, arriba y centrados,
     para no tapar el botón de combatir. */
const RDP = {modes: ['auto', 'low', 'high'], names: {auto: 'Auto', low: 'Baja', high: 'Alta'}, mode: 'auto', last: '', lastT: 0};
try { const m = localStorage.getItem('v3_dens'); if (RDP.modes.includes(m)) RDP.mode = m; } catch (e) { }
RDP.label = () => 'Densidad: ' + RDP.names[RDP.mode];
const B3_JORD = [5, 6, 9, 2, 4, 7, 10, 1, 8, 3, 0, 11];            // orden en que se ocupan los 12 huecos de una figura (repartidos por la formación)
function b3JOrd(blk, k, m) { return R.lowEnd ? k : (m >= 12 ? k : B3_JORD[k]); }
function b3M(blk) {
  if (blk.type === 'tank') return 1; if (blk.type === 'cav') return 2; const V = R.bviz, base = R.lowEnd ? 2 : B3_PER; if (!V) return base;
  if (SOLD.on && blk.id === SOLD.bid) return base;
  const now = performance.now(); if (V._rpM === undefined || now - (V._rpT || 0) > 2500) {
    let figs = 0; V.blocks.forEach(k => { if (k.type === 'inf') k.figs.forEach(f => { if (f.alive) figs++; }); });
    const budget = (R.lowEnd ? 1500 : 4200) * ({auto: 1, low: 0.5, high: 2}[RDP.mode] || 1); V._rpM = clamp(Math.floor(budget / Math.max(1, figs)), 1, base); V._rpT = now; }
  return V._rpM;
}
ACT.bvdens = () => { RDP.mode = RDP.modes[(RDP.modes.indexOf(RDP.mode) + 1) % 3]; try { localStorage.setItem('v3_dens', RDP.mode); } catch (e) { } const V = R.bviz; if (V) V._rpM = undefined; try { renderBattlePanel(); } catch (e) { } toast('👥', `Densidad de soldados: ${RDP.names[RDP.mode]}`); };
// ---- avisos ----
const RP_SKIP = /declara la guerra|Plan del Estado Mayor|Preparación de la batalla|Inteligencia:/;
const _toastRP = toast;
toast = function (icon, text, state) {
  if (G.bmode) { const k = icon + text, now = performance.now(); if (RP_SKIP.test(text) || (k === RDP.last && now - RDP.lastT < 4000)) return; RDP.last = k; RDP.lastT = now; }
  _toastRP(icon, text, state);
  if (G.bmode) { const el = document.getElementById('toasts') && document.getElementById('toasts').lastElementChild; if (el) setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 400); }, 3600); }
};
const _drainRP = drainNotifs;
drainNotifs = function () { if (G.bmode) { G.notifs.length = 0; return; } return _drainRP.apply(this, arguments); };
(function () {
  const st = document.createElement('style');
  st.textContent = `body.bmode #toasts{left:50%!important;right:auto!important;bottom:auto!important;top:76px!important;transform:translateX(-50%)!important;width:min(460px,92vw)!important;min-width:0!important;flex-direction:column!important;z-index:60}
body.bmode #toasts .toast{padding:6px 10px;border-radius:8px;box-shadow:0 3px 10px rgba(0,0,0,.5)}
body.bmode #toasts .toast p{font-size:12.5px}
body.bmode #toasts .toast:nth-last-child(n+3){display:none}
body.bmode #toasts .toast span{font-size:18px}`;
  document.head.appendChild(st);
})();
