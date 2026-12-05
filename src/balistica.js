/* ===== BALÍSTICA, HERIDAS POR ZONA, HUMO Y ESTRUENDO =====
   · BALA CON TRAYECTORIA: el disparo del jugador ya no es un rayo instantáneo. Cada bala sale con la velocidad de boca de su época
     (mosquete liso ≈ 450 m/s, fusil rayado ≈ 500, retrocarga ≈ 700, fusil moderno ≈ 800), pierde velocidad por el aire, cae por la gravedad
     y tarda en llegar (a 150 m, ≈ 0,4 s). La mira está a cero a unos 40 m: más lejos hay que apuntar algo más alto. Se mueve en pasos
     cortos y en cada uno se comprueba el terreno, las coberturas y los soldados (infantería y jinetes).
   · HERIDAS POR ZONA: al impactar en un enemigo se distingue cabeza, torso, brazo y pierna; la cabeza y el torso casi siempre matan, brazo y
     pierna suelen dejar al soldado herido en el suelo (y los camilleros lo recogen). Lo mismo te ocurre a ti: un brazo herido empeora la
     puntería y alarga la recarga; una pierna herida te hace cojear y te impide correr; el torso hace que sangres; un roce en la cabeza te aturde.
   · HUMO: la pólvora negra forma nubes que tapan la vista del jugador (velo gris según el humo que tienes delante) y la de los fusileros.
   · ESTRUENDO: el cañón cercano sacude la cámara; a menos de 35 m ensordece (el sonido se apaga y queda un pitido) unos segundos. */
const BAL = {list: [], deaf: 0, tone: null, smoke: 0};
const BAL_V0 = {A: 750, B: 820, C: 1150, D: 1300, E: 1400};          // velocidad de boca en u/s (1 u ≈ 0,6 m)
const BAL_G = 16, BAL_DRAG = 0.9;
function balLaunch(S, V, c, O, D, era, tU) {
  const v0 = BAL_V0[era] || 800, d0 = 65, up = 0.5 * BAL_G * d0 / (v0 * v0);          // la mira está a cero a ~40 m
  let dx = D.x, dy = D.y + up, dz = D.z; const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L;
  BAL.list.push({x: O.x + dx * 1.5, y: O.y + dy * 1.5 - 0.15, z: O.z + dz * 1.5, vx: dx * v0, vy: dy * v0, vz: dz * v0, t0: tU, life: 0, c});
  if (BAL.list.length > 40) BAL.list.shift();
  SOLD.suppress = {x: O.x + D.x * 90, z: O.z + D.z * 90, t: tU};
}
function balStep(S, V, c, dt, tU) {
  if (!BAL.list.length) return; dt = Math.min(dt, 0.1);
  for (let i = BAL.list.length - 1; i >= 0; i--) {
    const b = BAL.list[i]; let rem = dt, dead = false;
    while (rem > 1e-4 && !dead) {
      const sp = Math.hypot(b.vx, b.vy, b.vz), h = Math.min(rem, 8 / sp), x0 = b.x, y0 = b.y, z0 = b.z;
      b.vx *= Math.exp(-BAL_DRAG * h * 0.5); b.vz *= Math.exp(-BAL_DRAG * h * 0.5); b.vy = b.vy * Math.exp(-BAL_DRAG * h * 0.5) - BAL_G * h;
      b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.life += h; rem -= h;
      const dx = b.x - x0, dy = b.y - y0, dz = b.z - z0, len = Math.hypot(dx, dy, dz) || 1, D = {x: dx / len, y: dy / len, z: dz / len};
      if (b.life * 3 % 1 < h * 3 || b.life < 0.05) fxFlash(b.x, b.y, b.z, 0.035);                       // estela
      const hit = ctrlRay(S, {x: x0, y: y0, z: z0}, D, len + 0.6);
      if (hit) { balImpact(S, V, c, hit, D, tU); dead = true; break; }
      if (b.y < b3H(S.tf, b.x, b.z) + 0.05) { fxFlash(b.x, b.y + 0.2, b.z, 0.1); bvPart(V, {k: 'dust', x: b.x, y: b.z, life: 0.8}); dead = true; break; }
      if (b.life > 1.6 || b.x < -50 || b.x > BV_W + 50 || b.z < -50 || b.z > BV_H + 50) { dead = true; break; }
    }
    if (dead) BAL.list.splice(i, 1);
  }
}
function balImpact(S, V, c, hit, D, tU) {
  if (hit.blocked) { fxFlash(hit.x, hit.y, hit.z, 0.16); bvPart(V, {k: 'dust', x: hit.x, y: hit.z, life: 0.8}); return; }
  const p = hit.p, zone = hit.head ? 'head' : p.cav ? 'torso' : hit.sS < 0.9 ? 'leg' : Math.abs(hit.lat) > 0.34 ? 'arm' : 'torso';
  const kill = p.cav ? true : Math.random() < ({head: 0.95, torso: 0.75, arm: 0.2, leg: 0.25}[zone]);
  c.hits++; c.hitT = tU; c.hitZone = zone; c.hitKill = kill;
  srKill(S, V, c, hit.key, p, hit, {kill, dx: D.x, dz: D.z});
}
// ---- heridas del jugador ----
const BAL_ZONA = {head: 'la cabeza', torso: 'el torso', arm: 'el brazo', leg: 'la pierna'};
function balWound(c, brg, tU) {
  const z = c.wz = c.wz || {arm: 0, leg: 0}, r = Math.random();
  const zone = c.prone ? (r < 0.22 ? 'head' : r < 0.55 ? 'torso' : r < 0.8 ? 'arm' : 'leg') : c.kneel ? (r < 0.15 ? 'head' : r < 0.5 ? 'torso' : r < 0.72 ? 'arm' : 'leg') : (r < 0.1 ? 'head' : r < 0.45 ? 'torso' : r < 0.65 ? 'arm' : 'leg');
  let dmg, txt;
  if (zone === 'head') { if (Math.random() < 0.45) { dmg = 0.55; c.stun = tU + 2.5; txt = 'Una bala te roza la cabeza: quedas aturdido'; } else { dmg = 1; txt = 'Impacto en la cabeza'; } }
  else if (zone === 'torso') { dmg = 0.3 + Math.random() * 0.2; c.bleed = (c.bleed || 0) + 0.008; txt = 'Impacto en el torso: sangras'; }
  else if (zone === 'arm') { dmg = 0.14; z.arm++; txt = 'Impacto en el brazo: apuntas peor y recargas más despacio'; }
  else { dmg = 0.18; z.leg++; txt = 'Impacto en la pierna: cojeas y no puedes correr'; }
  srHurt(c, dmg, brg, false); c.hurtZone = zone; c.hurtZoneT = tU;
  return txt;
}
// ---- paso: balas, humo y estruendo ----
const _ctrlStepBAL = ctrlStep;
ctrlStep = function (S, V, blk, dt) {
  const r = _ctrlStepBAL.apply(this, arguments), c = SOLD.ctrl; if (!c) return r;
  const tU = performance.now() / 1000, rdt = clamp(tU - (BAL.lt || tU), 0, 0.1); BAL.lt = tU;
  try { balStep(S, V, c, rdt, tU); balSmoke(V, c, tU, rdt); } catch (e) { if (!BAL.err) { BAL.err = 1; console.warn('balística', e); } }
  return r;
};
// densidad de humo delante del jugador (suma de nubes cercanas a lo largo de la visual)
function balSmoke(V, c, tU, rdt) {
  let d = 0; const fx = Math.cos(c.cyaw), fz = Math.sin(c.cyaw);
  V.parts.forEach(p => { if (p.k !== 'smoke') return; const a = 1 - p.age / (p.life || 2); if (a <= 0) return; const R = (p.r || 4) * 1.3;
    for (let u = 0; u <= 30; u += 10) { const dd = Math.hypot(p.x - (c.x + fx * u), p.y - (c.z + fz * u)); if (dd < R) { d += a * (1 - dd / R) * (u === 0 ? 1.4 : 0.8); break; } } });
  BAL.smoke += (Math.min(2.2, d) - BAL.smoke) * Math.min(1, rdt * 2.5);
  if (BAL.deaf > tU && typeof MUS !== 'undefined' && MUS.bus && MUS.bus.gain) { try { MUS.bus.gain.value = (BAL.bus0 || 0.8) * 0.25; } catch (e) { } }
  else if (BAL.deafOn) { BAL.deafOn = false; try { MUS.bus.gain.value = BAL.bus0 || MUS.bus.gain.value; } catch (e) { } }
}
// estruendo del cañón cercano
const _bvPartBAL = bvPart;
bvPart = function (V, p) {
  _bvPartBAL.apply(this, arguments);
  const c = SOLD.ctrl; if (!c || c.dead || !(p.k === 'flash' && p.big)) return;
  const d = Math.hypot(p.x - c.x, p.y - c.z) * 0.6, tU = performance.now() / 1000;                       // en metros
  if (d < 90) { c.kick += 0.03 * (1 - d / 90); if (d < 35) { BAL.deaf = Math.max(BAL.deaf, tU + 2 + 6 * (1 - d / 35)); balTinnitus(tU); } }
};
function balTinnitus(tU) {
  try {
    if (typeof MUS === 'undefined' || !MUS.ctx || !MUS.on) return; if (!BAL.deafOn) { BAL.bus0 = MUS.bus && MUS.bus.gain ? MUS.bus.gain.value : 0.8; BAL.deafOn = true; }
    if (BAL.tone && BAL.toneEnd > MUS.ctx.currentTime) return; const o = MUS.ctx.createOscillator(), g = MUS.ctx.createGain(), t = MUS.ctx.currentTime, T = Math.max(2, BAL.deaf - tU);
    o.type = 'sine'; o.frequency.value = 3600; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.045, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + T); o.connect(g); g.connect(MUS.ctx.destination); o.start(t); o.stop(t + T + 0.1); BAL.tone = o; BAL.toneEnd = t + T;
  } catch (e) { }
}
// ---- HUD: velo de humo, aturdimiento y silueta de heridas ----
const _b3FrameBAL = b3Frame;
b3Frame = function (V, b, g, lines, all) {
  const r = _b3FrameBAL(V, b, g, lines, all); const c = SOLD.on && SOLD.ctrl; if (!c || c.sp) return r; const tU = performance.now() / 1000;
  try {
    if (BAL.smoke > 0.08) { g.save(); g.fillStyle = `rgba(150,146,138,${Math.min(0.62, BAL.smoke * 0.3).toFixed(3)})`; g.fillRect(0, 0, BV_W, BV_H); g.restore(); }
    if (c.stun > tU) { g.save(); const a = Math.min(0.5, (c.stun - tU) * 0.25); g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(0, 0, BV_W, BV_H); g.restore(); }
    const z = c.wz || {arm: 0, leg: 0}, px = BV_W - 452, py = BV_H - 150, hz = tU - (c.hurtZoneT || -9) < 3 ? c.hurtZone : '';
    g.save(); g.fillStyle = 'rgba(8,12,16,.85)'; g.fillRect(px, py - 50, 66, 174);
    const part = (ok, bad, x, y, w, h, hot) => { g.fillStyle = hot ? '#ff5a3c' : bad ? '#d9822b' : '#8aa488'; g.fillRect(px + x, py - 44 + y, w, h); };
    part(0, 0, 25, 0, 16, 16, hz === 'head'); part(0, c.bleed > 0, 20, 20, 26, 44, hz === 'torso'); part(0, z.arm, 6, 20, 12, 40, hz === 'arm'); part(0, z.arm, 48, 20, 12, 40, hz === 'arm'); part(0, z.leg, 20, 68, 12, 52, hz === 'leg'); part(0, z.leg, 34, 68, 12, 52, hz === 'leg');
    if (BAL.deaf > tU) { g.fillStyle = '#f2e6bf'; g.font = '11px sans-serif'; g.textAlign = 'center'; g.fillText('👂 pitido', px + 33, py + 120); }
    g.restore();
  } catch (e) { }
  return r;
};
