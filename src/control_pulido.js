/* ===== CONTROL PULIDO DEL SOLDADO (estilo juego de acción en tercera persona) =====
   · Movimiento con aceleración/frenado cortos (soldado_real.js), velocidades más vivas y combate a ritmo 0,3× (antes 0,1×).
   · Cámara en tercera persona sobre el hombro (por defecto; V = primera persona): sigue con un muelle suave, esquiva obstáculos, se aleja al correr,
     se acerca y estrecha el campo al apuntar; U cambia de hombro. El punto de mira es el centro de la pantalla.
   · Esprint: mantener Mayús o alternar (ajuste); el esprint se corta al disparar, apuntar o pararse. Doble toque de W = esprint automático.
   · Mira: retícula dinámica (se abre al moverse y correr, se cierra al apuntar), marcador de impacto y de baja con sonido, avisos de baja.
   · Ajustes (tecla O): sensibilidad, sensibilidad al apuntar, invertir eje Y, campo de visión, esprint por alternancia, hombro, cámara con vaivén. Se guardan.
   · Mando (Gamepad API): palanca izquierda mueve, derecha mira, RT dispara, LT apunta, LB/B agacharse, A recargar, Y granada, X bayoneta, RB esprint. */
const PUL = {cfg: {sens: 0.0022, sensAds: 0.6, invY: false, fov: 62, sprintToggle: false, hombro: 1, bob: true, fp: false, autoSprint: true, fovFp: 64, bobFp: 0.8, crossFp: true, roll: true, freeCursor: true, edgeRate: 1}, st: {hit: 0, kill: 0, lastHits: 0, lastKills: 0, msgs: [], shDown: false, spr: false, wT: -9, open: false}};
try { Object.assign(PUL.cfg, JSON.parse(localStorage.getItem('victoria-ctrl') || '{}')); } catch (e) { }
const pulSave = () => { try { localStorage.setItem('victoria-ctrl', JSON.stringify(PUL.cfg)); } catch (e) { } };
/* ---------- sonido ---------- */
let _pulAC = null;
function pulBeep(f, d, v, type) { try { _pulAC = _pulAC || new (window.AudioContext || window.webkitAudioContext)(); const o = _pulAC.createOscillator(), g = _pulAC.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.value = v || 0.05; g.gain.exponentialRampToValueAtTime(0.0001, _pulAC.currentTime + d); o.connect(g); g.connect(_pulAC.destination); o.start(); o.stop(_pulAC.currentTime + d); } catch (e) { } }
/* ---------- vista por defecto y alternancia ---------- */
const _ctrlStartPUL = ctrlStart;
ctrlStart = function () { _ctrlStartPUL(); const c = SOLD.ctrl; if (!c) return; SOLD.fp = !!PUL.cfg.fp; c.vx = c.vz = 0; PUL.st.lastHits = c.hits; PUL.st.lastKills = c.kills; PUL.st.msgs = []; toast('🎮', 'Tercera persona: WASD mueve · ratón apunta · clic dispara · dcho. apuntar · Mayús esprint · V vista · U hombro · O ajustes · Q órdenes'); };
document.addEventListener('keydown', e => {
  if (!(SOLD.on && SOLD.ctrl) || e.ctrlKey || e.metaKey || e.altKey || /input|select|textarea/i.test((e.target && e.target.tagName) || '')) return; const k = e.key.toLowerCase();
  if (k === 'shift') PUL.st.shDown = true;
  if (k === 'v') { setTimeout(() => { PUL.cfg.fp = !!SOLD.fp; pulSave(); }, 0); }
  else if (k === 'u') { PUL.cfg.hombro *= -1; pulSave(); toast('🎥', PUL.cfg.hombro > 0 ? 'Cámara sobre el hombro derecho.' : 'Cámara sobre el hombro izquierdo.'); }
  else if (k === 'o') { pulPanel(); e.preventDefault(); e.stopImmediatePropagation(); }
  else if ((k === 'w' || k === 'arrowup') && !e.repeat && PUL.cfg.autoSprint) { const t = performance.now() / 1000; if (t - PUL.st.wT < 0.28) { PUL.st.spr = true; } PUL.st.wT = t; }
}, true);
document.addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'shift') PUL.st.shDown = false; }, true);
/* ---------- paso de control: esprint, mando y marcadores ---------- */
const _ctrlStepPUL = ctrlStep;
ctrlStep = function (S, V, blk, dt) {
  const c = SOLD.ctrl; if (c && !c.dead) {
    pulPad(c); const st = PUL.st, moving = CK.w || CK.s || CK.a || CK.d;
    if (PUL.cfg.sprintToggle) { if (st.shDown && !st.shPrev) st.spr = !st.spr; st.shPrev = st.shDown; CK.shift = st.spr ? 1 : 0; }
    else { if (!moving) st.spr = false; CK.shift = (st.shDown || st.spr) ? 1 : 0; st.shPrev = st.shDown; }
    if (!moving || CK.fire || CK.ads || c.kneel || c.prone) { if (!PUL.cfg.sprintToggle || !moving) st.spr = false; if (CK.fire || CK.ads) CK.shift = 0; }
    if (c.hits > st.lastHits) { st.hit = performance.now(); pulBeep(1500, 0.07, 0.04, 'square'); }
    if (c.kills > st.lastKills) { st.kill = performance.now(); st.msgs.push({t: performance.now(), x: '¡Baja confirmada!'}); pulBeep(700, 0.18, 0.06, 'triangle'); if (st.msgs.length > 4) st.msgs.shift(); }
    st.lastHits = c.hits; st.lastKills = c.kills;
  }
  return _ctrlStepPUL(S, V, blk, dt);
};
/* ---------- mando ---------- */
function pulPad(c) {
  const gp = (navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null); if (!gp) return; const dz = v => Math.abs(v) < 0.14 ? 0 : v, B = i => !!(gp.buttons[i] && gp.buttons[i].pressed), st = PUL.st;
  const lx = dz(gp.axes[0]), ly = dz(gp.axes[1]), rx = dz(gp.axes[2]), ry = dz(gp.axes[3]);
  CK.w = ly < -0.3 ? 1 : (CK.w && !st.padW ? CK.w : 0); st.padW = ly < -0.3; CK.s = ly > 0.3 ? 1 : (CK.s && !st.padS ? CK.s : 0); st.padS = ly > 0.3; CK.a = lx < -0.3 ? 1 : (CK.a && !st.padA ? CK.a : 0); st.padA = lx < -0.3; CK.d = lx > 0.3 ? 1 : (CK.d && !st.padD ? CK.d : 0); st.padD = lx > 0.3;
  if (Math.abs(rx) + Math.abs(ry) > 0) PTL.padT = performance.now();     // con mando, el puntero libre cede
  const k = 0.045 * (c.ads ? PUL.cfg.sensAds : 1) * (1 + Math.hypot(rx, ry) * 0.6); c.cyaw += rx * Math.abs(rx) * k; c.pitch = clamp(c.pitch - ry * Math.abs(ry) * k * (PUL.cfg.invY ? -1 : 1), -1.3, 1.3);
  if (B(7) || B(5) && false) CK.fire = 1; else if (st.padFire) CK.fire = 0; st.padFire = B(7); if (B(6)) CK.ads = 1; else if (st.padAds) CK.ads = 0; st.padAds = B(6); if (B(5) || B(10)) st.shDown = true; else if (st.padSh) st.shDown = false; st.padSh = B(5) || B(10);
  const edge = (i, fn) => { const key = 'pb' + i, on = B(i); if (on && !st[key]) fn(); st[key] = on; }; edge(0, () => { SR_K.reload = 1; }); edge(3, () => { SR_K.gren = 1; }); edge(2, () => { c.bayo = !c.bayo; }); edge(1, () => { srSetPose(c, c.pose === 'rodilla' ? 'pie' : 'rodilla', performance.now() / 1000); }); edge(4, () => { srSetPose(c, c.pose === 'tumbado' ? 'pie' : 'tumbado', performance.now() / 1000); });
}
/* ---------- cámara de tercera persona ---------- */
const _ctrlCamPUL = ctrlCam;
ctrlCam = function (S, ov) {
  _ctrlCamPUL(S, ov); const c = SOLD.ctrl; if (!c || ov.dead) return; const cam = S.cam, now = performance.now(), dt = Math.min(0.1, (now - (c._camT || now)) / 1000); c._camT = now;
  const spd = c.vsp || 0, sprint = c.run ? 1 : 0, ads = c.ads ? 1 : 0;
  c._sp = (c._sp || 0) + (sprint - (c._sp || 0)) * Math.min(1, dt * 7); c._ad = (c._ad || 0) + (ads - (c._ad || 0)) * Math.min(1, dt * 11);
  const baseFov = PUL.cfg.fov, fov = baseFov + 7 * c._sp - (baseFov * 0.42) * c._ad;
  if (SOLD.fp) {
    // primera persona: campo de visión propio, ligero abanico al esprintar, balanceo lateral al desplazarse y retroceso suave
    const vm = SOLD.vm, co = vm && vm.camOut, fp = PUL.cfg.fovFp + 6 * c._sp; cam.fov = co ? fp * co.fov : fp * (1 - 0.38 * c._ad);
    if (PUL.cfg.roll) { const lat = (c.vx || 0) * -Math.sin(c.cyaw) + (c.vz || 0) * Math.cos(c.cyaw); c._roll = (c._roll || 0) + ((-lat * 0.0042) - (c._roll || 0)) * Math.min(1, dt * 9); cam.rotateZ(c._roll); }
    cam.near = 0.12; cam.updateProjectionMatrix(); return; }
  const gy = b3H(S.tf, ov.x, ov.z), yaw = c.cyaw, pit = clamp(c.pitch + c.kick, -1.3, 1.3), cp = Math.cos(pit), fx = Math.cos(yaw) * cp, fy = Math.sin(pit), fz = Math.sin(yaw) * cp;
  const rx = -Math.sin(yaw), rz = Math.cos(yaw), d = (c.prone ? 3.4 : 4.6) + 1.2 * c._sp - 1.2 * c._ad, sh = PUL.cfg.hombro * (1.15 + 0.55 * c._ad), h = (c.prone ? 1.3 : c.kneel ? 2.0 : 2.7) + 0.2 * c._sp - 0.35 * c._ad;
  const hx = ov.x + rx * sh * 0.4, hz = ov.z + rz * sh * 0.4, hy = gy + h;                                        // punto de anclaje: sobre el hombro del soldado
  let tx = hx - fx * d + rx * sh * 0.6, ty = hy - fy * d + 0.5, tz = hz - fz * d + rz * sh * 0.6;
  // colisión: acorta la distancia si hay un obstáculo o el terreno entre el soldado y la cámara
  try { let kmin = 1; for (let k = 0.15; k <= 1.0001; k += 0.17) { const px = hx + (tx - hx) * k, py = hy + (ty - hy) * k, pz = hz + (tz - hz) * k; if (py < b3H(S.tf, px, pz) + 0.7 || (S.cov && covBlock(S, hx, hy, hz, px, py, pz))) { kmin = Math.max(0.12, k - 0.17); break; } } tx = hx + (tx - hx) * kmin; ty = hy + (ty - hy) * kmin; tz = hz + (tz - hz) * kmin; } catch (e) { }
  ty = Math.max(ty, b3H(S.tf, tx, tz) + 0.9);
  // muelle suave de seguimiento (más rígido al apuntar para que la mira no «nade»)
  if (!c._cp || c._cpReset) { c._cp = {x: tx, y: ty, z: tz}; c._cpReset = false; } const kf = Math.min(1, dt * (c.ads ? 30 : 16)); c._cp.x += (tx - c._cp.x) * kf; c._cp.y += (ty - c._cp.y) * kf; c._cp.z += (tz - c._cp.z) * kf;
  cam.position.set(c._cp.x, c._cp.y, c._cp.z); cam.lookAt(c._cp.x + fx * 60, c._cp.y + fy * 60, c._cp.z + fz * 60);
  if (PUL.cfg.bob && c.mv && !c.ads) { const b = Math.sin(c.t * (c.run ? 12 : 8)) * (c.run ? 0.035 : 0.018); cam.rotateZ(b * 0.35); cam.translateY(b); }
  cam.fov = fov; cam.near = 0.3; cam.updateProjectionMatrix();
};
/* ---------- interfaz: retícula, marcadores y avisos ---------- */
const _b3FramePUL = b3Frame;
b3Frame = function (V, b, g, lines, all) {
  _b3FramePUL(V, b, g, lines, all); const c = SOLD.on && SOLD.ctrl; if (!c || c.dead || c.sp) return; const st = PUL.st, now = performance.now(), cx = ctrlCurPos()[0], cy = ctrlCurPos()[1];
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  // retícula dinámica (fina, nítida): se abre con el movimiento y el esprint, se cierra al apuntar o agacharse
  const open = (c.ads ? 4 : 11) + Math.min(22, (c.vsp || 0) * 1.6) + (CK.fire ? 6 : 0) + Math.max(0, c.kick * 160) + (c.run ? 8 : 0) - (c.kneel ? 3 : 0) - (c.prone ? 5 : 0), hitK = clamp(1 - (now - st.hit) / 220, 0, 1), killK = clamp(1 - (now - st.kill) / 480, 0, 1);
  if (!SOLD.fp || !SOLD.vm || (PUL.cfg.crossFp && !c.ads)) { g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 4; g.beginPath(); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => { g.moveTo(cx + dx * open, cy + dy * open); g.lineTo(cx + dx * (open + 9), cy + dy * (open + 9)); }); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2; g.beginPath(); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => { g.moveTo(cx + dx * open, cy + dy * open); g.lineTo(cx + dx * (open + 9), cy + dy * (open + 9)); }); g.stroke(); g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(cx - 1.2, cy - 1.2, 2.4, 2.4); }
  // marcador de impacto (X) y de baja (X roja más grande)
  if (hitK > 0) { const r = 10 + (1 - hitK) * 6; g.strokeStyle = `rgba(255,255,255,${hitK})`; g.lineWidth = 3; g.beginPath(); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => { g.moveTo(cx + dx * r * 0.55, cy + dy * r * 0.55); g.lineTo(cx + dx * r, cy + dy * r); }); g.stroke(); }
  if (killK > 0) { const r = 18 + (1 - killK) * 8; g.strokeStyle = `rgba(255,70,50,${killK})`; g.lineWidth = 4; g.beginPath(); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => { g.moveTo(cx + dx * r * 0.5, cy + dy * r * 0.5); g.lineTo(cx + dx * r, cy + dy * r); }); g.stroke(); }
  // avisos de baja
  st.msgs = st.msgs.filter(m => now - m.t < 2200); st.msgs.forEach((m, i) => { const k = clamp(1 - (now - m.t) / 2200, 0, 1); g.globalAlpha = Math.min(1, k * 2); g.fillStyle = '#ffd7a0'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 4; g.textAlign = 'center'; g.font = '700 22px serif'; g.strokeText(m.x, cx, cy + 92 + i * 26); g.fillText(m.x, cx, cy + 92 + i * 26); }); g.globalAlpha = 1;
  // aviso de esprint y de postura
  if (c.run) { g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '600 15px sans-serif'; g.textAlign = 'center'; g.fillText('ESPRINT', cx, BV_H - 118); }
  g.restore();
};
/* ---------- panel de ajustes (tecla O) ---------- */
function pulPanel() {
  let el = document.getElementById('pulcfg'); if (el) { el.remove(); try { if (SOLD.ctrl && !document.pointerLockElement && !ctrlCursorFree()) ctrlLockEl().requestPointerLock(); } catch (e) { } return; }
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { }
  el = document.createElement('div'); el.id = 'pulcfg'; el.className = 'bm-ov'; el.style.zIndex = 9800;
  const C = PUL.cfg, row = (id, nom, min, max, step, val, fmt) => `<label class="bm-f"><small>${nom}: <b id="v_${id}">${fmt(val)}</b></small><input type="range" data-pul="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
  const chk = (id, nom, v) => `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-pul="${id}" ${v ? 'checked' : ''}> ${nom}</label>`;
  el.innerHTML = `<div class="bm-box" style="max-width:560px"><h2>🎮 Ajustes del control</h2><div class="bm-cols">
   ${row('edgeRate', 'Giro en los bordes (puntero libre)', 0.3, 2.5, 0.1, C.edgeRate, v => Math.round(v * 100) + '%')}${row('sens', 'Sensibilidad del ratón', 0.0008, 0.006, 0.0001, C.sens, v => (v * 1000).toFixed(1))}${row('sensAds', 'Sensibilidad al apuntar', 0.2, 1, 0.05, C.sensAds, v => Math.round(v * 100) + '%')}${row('fov', 'Campo de visión (tercera persona)', 50, 90, 1, C.fov, v => v + '°')}${row('fovFp', 'Campo de visión (primera persona)', 50, 90, 1, C.fovFp, v => v + '°')}${row('bobFp', 'Balanceo al andar (primera persona)', 0, 1.5, 0.1, C.bobFp, v => Math.round(v * 100) + '%')}
   <div class="bm-f">${chk('freeCursor', 'Puntero libre: la mira sigue al ratón (los bordes giran la cámara)', C.freeCursor)}${chk('invY', 'Invertir eje Y', C.invY)}${chk('sprintToggle', 'Esprint por alternancia (pulsar Mayús)', C.sprintToggle)}${chk('autoSprint', 'Doble toque de W = esprint', C.autoSprint)}${chk('bob', 'Vaivén de la cámara', C.bob)}${chk('fp', 'Primera persona por defecto', C.fp)}${chk('crossFp', 'Retícula en primera persona', C.crossFp)}${chk('roll', 'Inclinación al desplazarse de lado', C.roll)}</div></div>
   <p class="bm-sub">Hombro (U) · Vista (V) · Q órdenes · Mando conectado: se detecta solo.</p><div class="bm-btns"><button class="primary" id="pulok">Listo (O)</button></div></div>`;
  document.body.appendChild(el);
  el.querySelectorAll('[data-pul]').forEach(i => i.addEventListener('input', () => { const k = i.dataset.pul; PUL.cfg[k] = i.type === 'checkbox' ? i.checked : +i.value; const sp = document.getElementById('v_' + k); if (sp) sp.textContent = k === 'sens' ? (PUL.cfg[k] * 1000).toFixed(1) : (k === 'sensAds' || k === 'edgeRate' || k === 'bobFp') ? Math.round(PUL.cfg[k] * 100) + '%' : PUL.cfg[k] + '°'; pulSave(); if (k === 'fp' && SOLD.ctrl) SOLD.fp = !!PUL.cfg.fp; }));
  document.getElementById('pulok').onclick = () => pulPanel();
}
