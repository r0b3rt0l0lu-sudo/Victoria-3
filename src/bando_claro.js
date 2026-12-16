/* ===== TU BANDO, CLARO DESDE EL PRINCIPIO =====
   Al empezar (y al reaparecer) se muestra un cartel grande con tu país, color y papel (atacas/defiendes) y a la derecha del mapa
   queda una etiqueta fija «TU BANDO». Los enemigos se anuncian con el color de su país en la etiqueta del contrario. */
const BDC = {info: null, t0: 0};
function bdcInfo() {
  const V = R.bviz, me = V && typeof soldBlock === 'function' ? soldBlock(V) : null; if (!me) return null;
  const b = G.battles && G.battles.find(q => B3.S && q.id === B3.S.bid), foeTag = [...V.blocks.values()].find(k => k.side !== me.side); const C = G.C[me.tag] || {name: me.tag, color: '#888'}, F = foeTag && G.C[foeTag.tag] || {name: '?', color: '#888'};
  return {me: C.name, col: me.color || C.color, foe: F.name, fcol: foeTag ? foeTag.color : '#888', role: b ? (b.att === me.side ? 'ATACAS' : 'DEFIENDES') : '', side: me.side};
}
function bdcShow() { const i = bdcInfo(); if (!i) return; BDC.info = i; BDC.t0 = performance.now(); }
// el HUD del soldado se dibuja en el canvas: cartel y etiqueta se pintan ahí (el DOM queda oculto bajo el canvas a pantalla completa)
function bdcDraw(g) {
  const i = BDC.info; if (!i || !SOLD.ctrl) return; const t = (performance.now() - BDC.t0) / 1000, W = BV_W;
  if (typeof GFX3 !== 'undefined' && GFX3.on) { const v = g.createRadialGradient(BV_W / 2, 386, 380, BV_W / 2, 386, 1050); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = v; g.fillRect(0, 0, BV_W, BV_H); }
  g.save(); g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = 8;
  if (t < 6.4) {
    g.globalAlpha = Math.min(1, (6.4 - t) / 1.2, t / 0.3 + 0.01); const y = 235;
    const gr = g.createLinearGradient(W / 2 - 380, 0, W / 2 + 380, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.18, 'rgba(0,0,0,.72)'); gr.addColorStop(.82, 'rgba(0,0,0,.72)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(W / 2 - 380, y, 760, 150); g.fillStyle = i.col; g.fillRect(W / 2 - 300, y, 600, 4); g.fillRect(W / 2 - 300, y + 146, 600, 4);
    g.fillStyle = '#fff'; g.font = '600 20px Georgia,serif'; g.fillText('L U C H A S   P O R', W / 2, y + 36);
    g.fillStyle = i.col; g.font = '700 54px Georgia,serif'; g.fillText(i.me, W / 2, y + 92);
    g.fillStyle = '#fff'; g.font = '22px Georgia,serif'; g.fillText((i.role ? i.role + ' · ' : '') + 'enemigo: ' + i.foe, W / 2, y + 128);
  }
  g.globalAlpha = 1; g.shadowBlur = 0; g.textAlign = 'right'; const tx = 'TU BANDO: ' + i.me.toUpperCase() + (i.role ? ' · ' + i.role : ''); g.font = '700 16px Georgia,serif'; const w = g.measureText(tx).width + 22;
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(W - 14 - w, 314, w, 28); g.fillStyle = i.col; g.fillRect(W - 14 - w, 314, 5, 28); g.fillStyle = "#fff"; g.fillText(tx, W - 24, 334);
  g.restore();
}
const _ctrlStartBD = ctrlStart;
ctrlStart = function () { _ctrlStartBD(); setTimeout(() => { try { if (SOLD.ctrl) bdcShow(); } catch (e) { } }, 400); };
const _ctrlExitBD = ctrlExit;
ctrlExit = function (why) { BDC.info = null; return _ctrlExitBD(why); };
const _b3FrameBD = b3Frame;
b3Frame = function (V, b, g, lines, all) { const r = _b3FrameBD(V, b, g, lines, all); try { bdcDraw(g); } catch (e) { } return r; };
