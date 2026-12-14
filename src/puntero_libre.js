/* ===== PUNTERO LIBRE (PTL) =====
   En el control del soldado la mira sigue al ratón: el cursor del sistema queda libre (sin captura del puntero), la retícula se dibuja donde está el ratón y los disparos salen hacia
   ese punto (rayo de la cámara por el cursor). Cuando el cursor se acerca a los bordes de la pantalla, la cámara gira hacia ese lado (velocidad proporcional). Se desactiva en
   Ajustes (O → «Puntero libre») para volver al modo clásico con ratón capturado. */
const PTL = {EDGE_X: 0.62, EDGE_Y: 0.72, RATE: 1.3, padT: -1e9, lt: 0, v: null};
function ctrlCursorFree() { return !!(typeof PUL !== 'undefined' && PUL.cfg.freeCursor && SOLD.on && SOLD.ctrl && !SOLD.ctrl.dead && performance.now() - PTL.padT > 2500); }
function ptlNdc() {                                      // cursor en coordenadas normalizadas (-1…1) del lienzo; (0,0) si aún no hay ratón
  const el = ctrlLockEl(); if (!el || SOLD.mcx === undefined) return [0, 0]; let r = el.getBoundingClientRect(); if (!r.width || !r.height) return [0, 0];
  if (getComputedStyle(el).objectFit === 'contain') { const asp = BV_W / BV_H; let w = r.width, h = r.height; if (w / h > asp) w = h * asp; else h = w / asp; r = {left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h}; }      // lienzo con bandas negras
  return [clamp((SOLD.mcx - r.left) / r.width * 2 - 1, -1, 1), clamp(1 - (SOLD.mcy - r.top) / r.height * 2, -1, 1)];
}
function ctrlCurPos() { if (!ctrlCursorFree()) return [BV_W / 2, BV_H / 2]; const n = ptlNdc(); return [(n[0] + 1) / 2 * BV_W, (1 - n[1]) / 2 * BV_H]; }
function ctrlAimDir(S, c, def) {                          // dirección del disparo: la del rayo de la cámara por el cursor
  if (!ctrlCursorFree() || !S || !S.cam || c.ads && false) return def; const n = ptlNdc(); if (Math.abs(n[0]) < 0.02 && Math.abs(n[1]) < 0.02) return def;
  try { const cam = S.cam; cam.updateMatrixWorld(); const v = PTL.v || (PTL.v = new THREE.Vector3()); v.set(n[0], n[1], 0.5).unproject(cam).sub(cam.position).normalize(); if (!isFinite(v.x + v.y + v.z)) return def; return {x: v.x, y: v.y, z: v.z}; } catch (e) { return def; }
}
const _ptlFrame = b3Frame;
b3Frame = function (V, b, g, lines, all) {
  const r = _ptlFrame(V, b, g, lines, all);
  try {
    const el = ctrlLockEl(), free = ctrlCursorFree(), now = performance.now(), dt = clamp((now - PTL.lt) / 1000, 0, 0.1); PTL.lt = now;
    if (el) { const want = free && !(SOLD.ctrl && SOLD.ctrl.sp) ? 'none' : ''; if (el.style.cursor !== want) el.style.cursor = want; }
    if (free) {
      if (document.pointerLockElement) document.exitPointerLock();
      const c = SOLD.ctrl, n = ptlNdc();
      if (c.sp === 'art') { const dz = v => Math.abs(v) < 0.06 ? 0 : v - Math.sign(v) * 0.06; c.cyaw += dz(n[0]) * 1.1 * dt; c.pitch = clamp(c.pitch + dz(n[1]) * 0.3 * dt, -0.02, 0.62); return r; }      // cañón: el cursor a un lado gira la pieza, arriba/abajo la eleva
      if (c.sp === 'cav') { const ex0 = Math.max(0, (Math.abs(n[0]) - 0.7) / 0.3); c.cyaw += Math.sign(n[0]) * ex0 * ex0 * 1.3 * dt; return r; }
      const ex = Math.max(0, (Math.abs(n[0]) - PTL.EDGE_X) / (1 - PTL.EDGE_X)), ey = Math.max(0, (Math.abs(n[1]) - PTL.EDGE_Y) / (1 - PTL.EDGE_Y)), k = PTL.RATE * (PUL.cfg.edgeRate || 1) * (c.ads ? 0.5 : 1);
      if (ex > 0) c.cyaw += Math.sign(n[0]) * ex * ex * k * dt * 1.4;
      if (ey > 0) c.pitch = clamp(c.pitch + Math.sign(n[1]) * ey * ey * k * dt, -1.3, 1.3);
    }
  } catch (e) { if (!PTL.err) { PTL.err = 1; console.warn('ptl', e); } }
  return r;
};
