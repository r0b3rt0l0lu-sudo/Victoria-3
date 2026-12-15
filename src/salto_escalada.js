/* ===== SALTO Y ESCALADA del soldado (tecla J) =====
   · J en el suelo: salto (≈1,1 u de altura) con la animación «saltar». Se puede saltar también desde lo alto de un obstáculo.
   · J mirando a un obstáculo a ≤ 2 u: bajo (≤ 1,25 u) → salto encima; hasta 2,8 u → trepar muro (animación «trepar_muro»);
     hasta 9 u (muro de fuerte, caja grande, ruina) → trepar pared (animación «trepar_pared» en bucle) y quedas de pie encima.
   · Desde lo alto basta caminar hasta el borde para caer. La altura sale de b3H (el suelo caminable) más un desplazamiento vertical c.jy. */
const JM = {on: true, lt: 0, vy: 0, jy: 0, top: null, cl: null, air: false, t0: 0, hint: false};
const JM_G = 16, JM_VY = 6.2, JM_MAXH = 9;
function jmRect(o, x, z, m) { const dx = x - o.x, dz = z - o.z, lx = dx * o.cs + dz * o.sn, lz = -dx * o.sn + dz * o.cs; return Math.abs(lx) <= o.hw + m && Math.abs(lz) <= o.hd + m; }
function jmBase(S, o) { return o.gy !== undefined ? o.gy : b3H(S.tf, o.x, o.z); }
const _b3HJM = b3H;
b3H = function (tf, x, z) {
  let h = _b3HJM(tf, x, z); const c = JM.on && SOLD.ctrl; if (!c || (!JM.jy && !JM.top) || Math.abs(x - c.x) > 0.02 || Math.abs(z - c.z) > 0.02) return h;
  if (JM.top) h = Math.max(h, JM.topY); return h + JM.jy;
};
const _covPushJM = covPush;
covPush = function (S, x, z, r) {
  const q = _covPushJM(S, x, z, r); if (!JM.top || (q[0] === x && q[1] === z)) return q;
  return jmRect(JM.top, x, z, r + 0.05) ? [x, z] : q;               // encima de un obstáculo no te expulsa
};
function jmFind(S, c, yaw) {
  const C = S.cov; if (!C) return null; const dx = Math.cos(yaw), dz = Math.sin(yaw); let best = null, bd = 9;
  for (const i of covCells(S, c.x, c.z, c.x + dx * 2.6, c.z + dz * 2.6, 3)) { const o = C.list[i]; if (!o || o.dead || o.kind === 'tronco' || o.kind === 'escalera' || o.pass || !(o.h > 0.4) || o === JM.top) continue;
    for (let s = 0.7; s <= 2.2; s += 0.3) if (jmRect(o, c.x + dx * s, c.z + dz * s, 0.45)) { if (s < bd) { bd = s; best = o; } break; } }
  return best;
}
function jmReset() { JM.vy = JM.jy = 0; JM.top = null; JM.cl = null; JM.air = false; }
function jmPress(S, c, tU) {
  if (JM.cl || JM.air && !JM.top && JM.jy > 0.3) return;
  const yaw = c.cyaw, o = jmFind(S, c, yaw);
  if (o) {
    const dx = Math.cos(yaw), dz = Math.sin(yaw), base = jmBase(S, o), top = base + o.h, here = b3H(S.tf, c.x, c.z) - JM.jy, rise = top - here;
    if (rise > JM_MAXH) { toast('🧗', 'Demasiado alto para trepar.'); return; }
    if (rise > 0.25) {
      let s0 = 0.5; while (s0 < 4 && !jmRect(o, c.x + dx * s0, c.z + dz * s0, 0)) s0 += 0.2;
      let tx = c.x + dx * (s0 + 0.75), tz = c.z + dz * (s0 + 0.75), lx = (tx - o.x) * o.cs + (tz - o.z) * o.sn, lz = -(tx - o.x) * o.sn + (tz - o.z) * o.cs;
      lx = clamp(lx, -Math.max(0, o.hw - 0.4), Math.max(0, o.hw - 0.4)); lz = clamp(lz, -Math.max(0, o.hd - 0.4), Math.max(0, o.hd - 0.4)); tx = o.x + lx * o.cs - lz * o.sn; tz = o.z + lx * o.sn + lz * o.cs;
      const low = rise <= 1.25, mid = rise <= 2.8;
      JM.cl = {o, t0: tU, dur: low ? 0.9 : mid ? 2.0 : 1.2 + rise * 0.45, x0: c.x, z0: c.z, x1: tx, z1: tz, rise, top, yaw, kind: low ? 'saltar' : mid ? 'trepar_muro' : 'trepar_pared', jy0: JM.jy}; c.hd = c.face = yaw; return;
    }
  }
  if (!JM.air || JM.jy <= 0.05) { JM.vy = JM_VY; JM.air = true; JM.t0 = tU; }
}
const _ctrlStepJM = ctrlStep;
ctrlStep = function (S, V, blk, dt) {
  const c = SOLD.ctrl; if (!c || c.dead || c.sp) { if (JM.jy || JM.top || JM.cl) jmReset(); return _ctrlStepJM(S, V, blk, dt); }
  const tU = performance.now() / 1000, x0 = c.x, z0 = c.z, cl = JM.cl;
  if (c._jmReq) { c._jmReq = false; jmPress(S, c, tU); }
  const r = _ctrlStepJM(S, V, blk, dt), dtu = clamp((performance.now() - (JM.lt || performance.now() - 16)) / 1000, 0.001, 0.1); JM.lt = performance.now();
  if (JM.cl) {                                                    // vallar / trepar: la trayectoria la manda el movimiento guiado
    const k = JM.cl, u = clamp((tU - k.t0) / k.dur, 0, 1);
    if (k.kind === 'trepar_pared') { const up = clamp(u / 0.8, 0, 1), fw = clamp((u - 0.8) / 0.2, 0, 1); c.x = k.x0 + (k.x1 - k.x0) * fw; c.z = k.z0 + (k.z1 - k.z0) * fw; JM.jy = k.jy0 + (k.rise - k.jy0) * (up * up * (3 - 2 * up)); }
    else { const e = u * u * (3 - 2 * u); c.x = k.x0 + (k.x1 - k.x0) * e; c.z = k.z0 + (k.z1 - k.z0) * e; JM.jy = k.rise * e + Math.sin(Math.PI * u) * (k.kind === 'saltar' ? 0.7 : 0.9); }
    c.hd = c.face = k.yaw; c.clip = k.kind; c.clipT = k.kind === 'trepar_pared' ? null : k.t0;
    if (u >= 1) { JM.top = k.o; JM.topY = k.top; JM.jy = 0; JM.vy = 0; JM.air = false; JM.cl = null; c.x = k.x1; c.z = k.z1; c.clip = 'idle'; c.clipT = null; }
    return r;
  }
  if (JM.top && !jmRect(JM.top, c.x, c.z, 0.55)) {                // sales por el borde: caes
    const g = _b3HJM(S.tf, c.x, c.z); JM.jy = Math.max(0, JM.topY - g); JM.top = null; JM.vy = 0; JM.air = JM.jy > 0.05;
  }
  if (JM.air || JM.jy > 0) {                                      // física del salto / caída
    JM.vy -= JM_G * dtu; JM.jy += JM.vy * dtu;
    if (JM.jy <= 0) { JM.jy = 0; JM.vy = 0; JM.air = false; c.landT = tU; }
    else { c.clip = 'saltar'; c.clipT = JM.t0 || tU - 0.3; if (JM.vy < -9) c.clipT = tU - 0.5; }
  }
  return r;
};
document.addEventListener('keydown', e => {
  if (e.repeat || e.key.toLowerCase() !== 'j' || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
  const c = SOLD.on && SOLD.ctrl; if (!c || c.dead || c.sp) return; c._jmReq = true;
}, true);
const _ctrlStartJM = ctrlStart;
ctrlStart = function () { _ctrlStartJM(); jmReset(); const c = SOLD.ctrl; if (c && !c.sp && !JM.hint) { JM.hint = true; setTimeout(() => { try { toast('🦘', 'J: saltar · J frente a un muro o caja: trepar'); } catch (e) { } }, 6000); } };
const _ctrlExitJM = ctrlExit;
ctrlExit = function (why) { jmReset(); return _ctrlExitJM(why); };
