/* ===== OBJETIVOS POR ESCENARIO (Modo Batalla) =====
   Cada batalla da al jugador (bando A) un objetivo según su papel: el atacante CAPTURA un punto o QUEBRANTA al enemigo; el defensor MANTIENE el punto o RESISTE hasta una hora.
     · capturar: tener ≥ 1,5× las tropas enemigas dentro de la zona (≥ 15 hombres) durante 25 s simulados seguidos; fracasa al agotarse el tiempo (840 s sim.);
     · mantener: que el enemigo no controle la zona 25 s seguidos antes de la hora límite (480 s sim.);
     · resistir: conservar ≥ 50 % de tus hombres al llegar a la hora límite;
     · quebrantar: dejar al enemigo en ≤ 40 % de sus hombres sin caer por debajo del 35 % tú.
   Un objetivo cumplido (o fracasado) termina la batalla en la pantalla de resultado, con la línea «Objetivo». Marcador en el campo 3D (anillo + columna) y rastreador en el HUD.
   Cuenta solo figuras vivas de los bloques (la fuerza real de la batalla), no las divisiones del mapa. */
const OBJ = {T_HOLD: 480, T_CAP: 840, R: 70, KINDS: {capturar: '🚩 Capturar el punto', mantener: '🛡️ Mantener el punto', resistir: '⏳ Resistir', quebrantar: '💥 Quebrantar al enemigo'}};
function objKind(b) { const cfg = (b.modo && b.modo.cfg) || {}, att = b.att === 'A', odd = ((b.modo && b.modo.seed) || b.id) % 2; if (cfg.obj && cfg.obj !== 'auto') return cfg.obj; return att ? (odd ? 'quebrantar' : 'capturar') : (odd ? 'resistir' : 'mantener'); }
function objText(kind, T) { return {capturar: 'Captura el punto marcado: mantén 1,5× tropas enemigas dentro del círculo durante 25 s.', mantener: `Mantén el punto marcado ${Math.round(T / 60)} min: que el enemigo no lo controle 25 s seguidos.`, resistir: `Resiste ${Math.round(T / 60)} min conservando al menos la mitad de tus hombres.`, quebrantar: 'Quebranta al enemigo: déjalo en el 40 % de sus hombres sin caer por debajo del 35 % tú.'}[kind]; }
function objCount(V, side, zone) { let n = 0; V.blocks.forEach(k => { if (k.side !== side || !k.figs) return; k.figs.forEach(f => { if (f.alive && f.dying <= 0 && (!zone || Math.hypot(f.x - zone.x, f.y - zone.y) < zone.r)) n++; }); }); return n; }
function objInit(V, b) {
  const kind = objKind(b), me = 'A', foe = 'B', def = b.att === 'A' ? 'B' : 'A'; let sx = 0, sy = 0, n = 0; V.blocks.forEach(k => { if (k.side === def && k.type !== 'art') { sx += k.x; sy += k.y; n++; } });
  let zx = n ? sx / n : BV_W / 2, zy = n ? sy / n : BV_H / 2; const tf = V.tf || {}, cand = (tf.villages || []).concat(tf.town ? [tf.town] : []); let best = null, bd = 320; cand.forEach(v => { const d = Math.hypot(v.x - zx, v.y - zy); if (d < bd) { bd = d; best = v; } }); if (best) { zx = best.x; zy = best.y; }
  else { zx += (BV_W / 2 - zx) * 0.25; }
  const O = {kind, zone: {x: zx, y: zy, r: OBJ.R}, T: kind === 'capturar' ? OBJ.T_CAP : OBJ.T_HOLD, own0: Math.max(1, objCount(V, me)), foe0: Math.max(1, objCount(V, foe)), acc: 0, last: V.t, st: 'activo', pct: 0, txt: objText(kind, OBJ.T_HOLD), t0: V.t};
  return (b.obj = O);
}
function objStep(V, b) {
  if (!b.modo || b.objEnd || b.bmDone || V.replay) return; const O = b.obj || (V.t > 2 ? objInit(V, b) : null); if (!O) return; const dt = Math.min(2, Math.max(0, V.t - O.last)); O.last = V.t; if (dt <= 0) return;
  const own = objCount(V, 'A'), foe = objCount(V, 'B'), zA = objCount(V, 'A', O.zone), zB = objCount(V, 'B', O.zone), el = V.t - O.t0; let res = null;
  if (O.kind === 'capturar') { O.acc = (zA >= 15 && zA >= 1.5 * zB) ? O.acc + dt : Math.max(0, O.acc - dt * 0.5); O.pct = O.acc / 25; if (O.acc >= 25) res = [true, 'Punto capturado']; else if (el > O.T) res = [false, 'Se agotó el tiempo sin tomar el punto']; }
  else if (O.kind === 'mantener') { O.acc = (zB >= 15 && zB >= 1.5 * zA) ? O.acc + dt : Math.max(0, O.acc - dt * 0.5); O.pct = el / O.T; if (O.acc >= 25) res = [false, 'El enemigo tomó el punto']; else if (el >= O.T) res = [true, 'Punto mantenido']; }
  else if (O.kind === 'resistir') { O.pct = el / O.T; if (own < 0.5 * O.own0) res = [false, 'Perdiste la mitad de tus hombres']; else if (el >= O.T) res = [true, 'Posición resistida']; }
  else { O.pct = clamp((1 - foe / O.foe0) / 0.6, 0, 1); if (foe <= 0.4 * O.foe0) res = [true, 'Enemigo quebrantado']; else if (own <= 0.35 * O.own0) res = [false, 'Tu ejército quedó quebrantado']; }
  O.own = own; O.foe = foe; O.zA = zA; O.zB = zB;
  if (res) { O.st = res[0] ? 'ok' : 'fail'; O.res = res[1]; b.objEnd = true; b.objOk = res[0]; if (typeof toast === 'function') toast(res[0] ? '🎯' : '❌', 'Objetivo: ' + res[1]); setTimeout(() => { try { endBattle(b, res[0] ? 'A' : 'B'); } catch (e) { console.warn('obj fin', e); } }, 1500); }
}
const _objGround = bvGround;
bvGround = function (V, b, all, dt) { _objGround(V, b, all, dt); try { objStep(V, b); } catch (e) { if (!OBJ.err) { OBJ.err = 1; console.warn('objetivos', e); } } };
function objHud(g, V, b) {
  const O = b && b.obj; if (!O || !b.modo || V.replay) return; const txt = `🎯 ${OBJ.KINDS[O.kind]}${O.st === 'activo' ? '' : O.st === 'ok' ? ' · ✔ ' + O.res : ' · ✘ ' + O.res}  ·  ${O.kind === 'resistir' || O.kind === 'mantener' ? `${Math.max(0, Math.round(O.T - (V.t - O.t0)))} s` : Math.round(O.pct * 100) + ' %'}`;
  g.save(); g.font = '600 13px sans-serif'; g.textAlign = 'center'; const w = g.measureText(txt).width + 18, x = BV_W / 2; g.fillStyle = 'rgba(8,12,16,.78)'; g.fillRect(x - w / 2, 214, w, 20); g.fillStyle = O.st === 'ok' ? '#9fe0a0' : O.st === 'fail' ? '#ff9a8a' : '#f0dca0'; g.fillText(txt, x, 228);
  g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x - w / 2, 234, w, 3); g.fillStyle = O.st === 'fail' ? '#d66' : '#d4b45a'; g.fillRect(x - w / 2, 234, w * clamp(O.pct, 0, 1), 3); g.restore();
}
function objMarker(S, V, b) {
  const O = b && b.obj; if (!O || !S.scene) return; if (!S._objM) { const gy = b3H(S.tf, O.zone.x, O.zone.y), grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({color: 0xffd060, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, fog: false});
    const ring = new THREE.Mesh(new THREE.RingGeometry(O.zone.r - 1.2, O.zone.r, 48), mat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.6; const col = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 70, 8, 1, true), new THREE.MeshBasicMaterial({color: 0xffd060, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, fog: false})); col.position.y = 35;
    grp.add(ring, col); grp.position.set(O.zone.x, gy, O.zone.y); S.scene.add(grp); S._objM = {grp, mat}; }
  S._objM.mat.color.setHex(O.st === 'ok' ? 0x80e080 : O.st === 'fail' ? 0xff7060 : 0xffd060);
}
const _objFrame = b3Frame;
b3Frame = function (V, b, g, lines, all) { const r = _objFrame(V, b, g, lines, all); try { objHud(g, V, b); const S = B3.S; if (B3.active && S && S.bid === V.id) objMarker(S, V, b); } catch (e) { } return r; };
const _objPost = bvPost;
bvPost = function (g, V, b) { _objPost(g, V, b); try { if (!B3.active) objHud(g, V, b); } catch (e) { } };
const _objIntel = bmIntelHtml;
bmIntelHtml = function () { let h = _objIntel(); try { const c = BM.cfg, bt = {att: c.att === 'B' ? 'B' : 'A', modo: {cfg: c, seed: c.seed || 0}, id: 0}; h += `<br><b>🎯 Objetivo:</b> ${c.att === 'azar' ? 'según quién ataque (capturar/quebrantar o mantener/resistir)' : OBJ.KINDS[objKind(bt)] + ' — ' + objText(objKind(bt), OBJ.T_HOLD)}`; } catch (e) { } return h; };
