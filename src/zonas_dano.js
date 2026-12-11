/* ===== ZONAS DE DAÑO Y MUERTE DEL JUGADOR (ZD) =====
   Heridas con efecto propio según la zona alcanzada y una secuencia de muerte legible:
   · cabeza: sacudida fuerte, aturdimiento (ya existente), salpicadura de sangre; muerte fulminante que tira hacia atrás (de frente) o hacia delante (por la espalda).
   · torso: pierdes aliento (resistencia -25 %), sangrado, caes de rodillas y luego de espaldas.
   · brazo: el arma se tambalea (sacudida), muerte con giro/costado.
   · pierna: tropiezas, se agota la carrera, caes de bruces.
   Muerte: el clip del cuerpo depende de zona y dirección del impacto; la cámara cae y rueda (según zona), destello rojo, viñeta que se cierra, "HAS CAÍDO", causa de la muerte
   (zona, arma y distancia) y cuenta atrás de reaparición (ZD.T s, antes 0,9 s). Muñeco de zonas en la pantalla de muerte (el HUD de balistica.js ya muestra el de la partida).
   Soldados IA: salpicadura de sangre al ser alcanzados (cabeza: chorro alto; cuerpo: bajo). */
const ZD = {on: true, T: 4.6};
const ZD_NAME = {head: 'la cabeza', torso: 'el torso', arm: 'el brazo', leg: 'la pierna'};
function zdAngD(a, b) { let d = a - b; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; return d; }
function zdBlood(V, x, z, h, n, power, dirx, dirz) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, sp = (0.6 + Math.random()) * power; bvPart(V, {k: 'blood', x, y: z, h0: h, vx: Math.cos(a) * sp * 0.6 + (dirx || 0) * 2, vz: Math.sin(a) * sp * 0.6 + (dirz || 0) * 2, vh: 1.5 + Math.random() * 2.5 * power, life: 0.5 + Math.random() * 0.4}); }
}
// --- soldados IA: sangre al caer ---
const _zdKill = srKill;
srKill = function (S, V, c, key, p, hit, opts) {
  const had = V.kmap && V.kmap[key]; _zdKill(S, V, c, key, p, hit, opts);
  try { if (ZD.on && !had && V.kmap && V.kmap[key] && p) { const head = hit && hit.head, e = V.kmap[key]; zdBlood(V, p.x, p.z, head ? 2.3 : 1.3, head ? 9 : e.wound ? 3 : 6, head ? 1.6 : 1, opts && opts.dx, opts && opts.dz); } } catch (er) { if (!ZD.err) { ZD.err = 1; console.warn('zd', er); } }
};
// --- efectos por zona en el jugador ---
const _zdWound = balWound;
balWound = function (c, brg, tU) {
  const txt = _zdWound(c, brg, tU), z = c.hurtZone, V = R.bviz;
  try {
    c.zdHit = {zone: z, t: tU, ang: brg}; c.lastZone = z;
    if (z === 'head') { c.kick += 0.16; c.zdShake = tU + 0.5; }
    else if (z === 'torso') { c.stam = Math.max(0, c.stam - 0.25); c.kick += 0.1; c.zdShake = tU + 0.3; txt && 0; }
    else if (z === 'arm') { c.kick += 0.07; c.zdShake = tU + 0.4; }
    else { c.stam = Math.max(0, c.stam - 0.2); c.kick += 0.08; c.zdShake = tU + 0.3; }
    if (V) zdBlood(V, c.x + Math.cos(brg) * 0.6, c.z + Math.sin(brg) * 0.6, z === 'head' ? 2.3 : z === 'leg' ? 0.7 : 1.4, z === 'head' ? 7 : 4, 1, Math.cos(brg + 3.14), Math.sin(brg + 3.14));
  } catch (e) { }
  return txt;
};
const _zdHurt = srHurt;
srHurt = function (c, dmg, ang, blk) {
  _zdHurt(c, dmg, ang, blk);
  try { const ca = c.cause, tU = performance.now() / 1000; if (ca && ca.k !== 'bala' && tU - ca.t < 0.1 && !blk) { const r = Math.random(); c.hurtZone = r < 0.1 ? 'head' : r < 0.6 ? 'torso' : r < 0.8 ? 'arm' : 'leg'; c.zdHit = {zone: c.hurtZone, t: tU, ang}; c.lastZone = c.hurtZone; c.kick += 0.08; c.zdShake = tU + 0.4; if (R.bviz) zdBlood(R.bviz, c.x, c.z, 1.4, 4, 1); } } catch (e) { }
};
// --- clip de muerte según zona y dirección ---
function zdDeathClip(c) {
  const ca = c.cause || {}, z = c.lastZone || (ca.k === 'bayoneta' ? 'torso' : 'torso'), ang = c.hurt && c.hurt.ang !== undefined ? c.hurt.ang : c.cyaw, front = Math.abs(zdAngD(ang, c.cyaw)) < 1.57, side = zdAngD(ang, c.cyaw) > 0 ? 1 : -1, r = Math.random();
  c.zdFront = front;
  if (z === 'head') return front ? (r < 0.3 ? 'muerte_giro' : 'muerte_atras_pie') : 'muerte_adelante';
  if (z === 'torso') return front ? (r < 0.5 ? 'muerte_rodillas' : 'muerte_atras_rodilla') : 'muerte_rodillas_adelante';
  if (z === 'arm') return r < 0.5 ? (side > 0 ? 'muerte_costado_de' : 'muerte_costado_iz') : 'muerte_giro';
  return 'muerte_rodillas_adelante';
}
function zdDied(S, V, c, tU) {
  const z = c.lastZone || 'torso', ca = c.cause || {k: c.bleed > 0.01 ? 'sangrado' : 'metralla'};
  c.zdDeath = {zone: z, cause: ca.k === 'bala' ? 'Bala' : ca.k === 'bayoneta' ? 'Bayoneta' : ca.k === 'sable' ? 'Sablazo de caballería' : ca.k === 'carabina' ? 'Carabina de caballería' : ca.k === 'metralla' ? 'Metralla' : 'Desangrado', dd: ca.dd || 0, t0: performance.now(), roll: (Math.random() < 0.5 ? -1 : 1) * (z === 'head' ? 0.5 : z === 'arm' ? 0.9 : 0.3), front: c.zdFront !== false};
  try { zdBlood(V, c.x, c.z, 1.4, 12, 1.4); } catch (e) { }
}
// --- cámara de muerte ---
const _zdCam = ctrlCam;
ctrlCam = function (S, ov) {
  const c = SOLD.ctrl, d = c.zdDeath; if (!ZD.on || !ov.dead || !d) return _zdCam(S, ov);
  const cam = S.cam, gy = b3H(S.tf, ov.x, ov.z), t = (performance.now() - d.t0) / 1000, yaw = c.cyaw, ease = u => u * u * (3 - 2 * u);
  const dur = d.zone === 'head' ? 0.55 : d.zone === 'leg' ? 1.1 : 0.9, k = ease(Math.min(1, t / dur));
  const eye = c.head || 2.5, ground = 0.45;
  let y = gy + eye - (eye - ground) * k, back = 0, look = 0.4;
  if (d.zone === 'leg') { const k1 = ease(Math.min(1, t / 0.5)); y = gy + eye - 0.9 * k1 - (eye - 0.9 - ground) * Math.max(0, ease(Math.min(1, (t - 0.45) / 0.65))); }
  if (d.front && d.zone !== 'leg') { back = 1.6 * k; look = 0.4 + 6 * k; }                      // de espaldas: la cámara mira al cielo
  else if (!d.front) { back = -0.8 * k; look = 0.4 - 0.2 * k; }
  const px = ov.x - Math.cos(yaw) * back, pz = ov.z - Math.sin(yaw) * back;
  cam.position.set(px, Math.max(y, b3H(S.tf, px, pz) + 0.3), pz);
  cam.lookAt(px + Math.cos(yaw) * 5, cam.position.y + look * (d.front ? 1 : 1) - (d.front ? 0 : 0.2), pz + Math.sin(yaw) * 5);
  cam.rotateZ(d.roll * k + (t < 0.4 ? Math.sin(t * 40) * 0.03 * (1 - t / 0.4) : 0));
  cam.fov = 40 + 6 * k; cam.near = 0.2; S.scene.onAfterRender = function () { };
};
// --- overlay: HUD de zonas, golpes y pantalla de muerte ---
function zdDoll(g, x, y, s, c, tU) {
  const hz = c.zdHit && tU - c.zdHit.t < 2.5 ? c.zdHit.zone : null, w = c.wz || {}, fill = (zone, hurt) => g.fillStyle = zone === hz ? `rgba(230,40,30,${0.95 - (tU - c.zdHit.t) * 0.25})` : hurt ? 'rgba(220,160,50,.85)' : 'rgba(200,200,190,.35)';
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1;
  fill('head'); g.beginPath(); g.arc(0, 6, 6, 0, 6.3); g.fill(); g.stroke();
  fill('torso', c.bleed > 0.01); g.fillRect(-8, 13, 16, 22); g.strokeRect(-8, 13, 16, 22);
  fill('arm', w.arm); g.fillRect(-14, 13, 5, 22); g.fillRect(9, 13, 5, 22);
  fill('leg', w.leg); g.fillRect(-8, 37, 7, 24); g.fillRect(1, 37, 7, 24);
  g.restore();
}
const _zdFrame = b3Frame;
b3Frame = function (V, b, g, lines, all) {
  const r = _zdFrame(V, b, g, lines, all);
  try {
    if (!ZD.on || !B3.active || !B3.S || B3.S.bid !== V.id || typeof SOLD === 'undefined' || !SOLD.ctrl || !SOLD.on && !SOLD.ctrl.dead) return r;
    const c = SOLD.ctrl, now = performance.now(), tU = now / 1000; if (!c || c.hp === undefined) return r;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const sx = g.canvas.width / BV_W, sy = g.canvas.height / BV_H; g.scale(sx, sy);
    const hurtAge = c.zdHit ? tU - c.zdHit.t : 9;
    if (hurtAge < 0.6 && !c.dead) { const a = 0.4 * (1 - hurtAge / 0.6), gr = g.createRadialGradient(BV_W / 2, BV_H / 2, BV_H * 0.25, BV_W / 2, BV_H / 2, BV_H * 0.85); gr.addColorStop(0, 'rgba(160,0,0,0)'); gr.addColorStop(1, `rgba(160,0,0,${a * 1.6})`); g.fillStyle = gr; g.fillRect(0, 0, BV_W, BV_H); }
    if (!c.dead && c.hp < 0.35) { const pu = 0.5 + 0.5 * Math.sin(tU * (3 + (0.35 - c.hp) * 10)), gr = g.createRadialGradient(BV_W / 2, BV_H / 2, BV_H * 0.4, BV_W / 2, BV_H / 2, BV_H * 0.95); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(120,0,0,${0.25 + 0.2 * pu})`); g.fillStyle = gr; g.fillRect(0, 0, BV_W, BV_H); }
    const d = c.dead && c.zdDeath;
    if (d) {
      const t = (now - d.t0) / 1000, k = Math.min(1, t / 1.6);
      if (t < 0.45) { g.fillStyle = `rgba(200,0,0,${0.6 * (1 - t / 0.45)})`; g.fillRect(0, 0, BV_W, BV_H); }
      const gr = g.createRadialGradient(BV_W / 2, BV_H / 2, BV_H * (0.75 - 0.5 * k), BV_W / 2, BV_H / 2, BV_H * 0.95); gr.addColorStop(0, `rgba(20,0,0,${0.15 * k})`); gr.addColorStop(1, `rgba(10,0,0,${0.9 * k})`); g.fillStyle = gr; g.fillRect(0, 0, BV_W, BV_H);
      g.fillStyle = `rgba(0,0,0,${Math.min(0.55, Math.max(0, (t - 1) * 0.3))})`; g.fillRect(0, 0, BV_W, BV_H);
      const ta = Math.min(1, Math.max(0, (t - 0.5) / 0.6)); if (ta > 0) {
        g.textAlign = 'center'; g.globalAlpha = ta; g.fillStyle = '#c9201a'; g.font = '800 64px serif'; g.fillText('HAS CAÍDO', BV_W / 2, BV_H / 2 - 20);
        g.fillStyle = '#e9ddc0'; g.font = '600 22px sans-serif'; g.fillText(`${d.cause}${d.dd ? ' a ' + Math.round(d.dd) + ' m' : ''} · impacto en ${ZD_NAME[d.zone]}`, BV_W / 2, BV_H / 2 + 22);
        g.fillStyle = '#b9b19a'; g.font = '18px sans-serif'; g.fillText(`Reapareces en ${Math.max(0, Math.ceil(ZD.T - t))} s`, BV_W / 2, BV_H / 2 + 56); g.globalAlpha = 1;
        zdDoll(g, BV_W / 2 - 14, BV_H / 2 + 80, 0.9, Object.assign({}, c, {zdHit: {zone: d.zone, t: tU}, wz: {}, bleed: 0}), tU);
      }
    }
    g.restore();
  } catch (e) { if (!ZD.err) { ZD.err = 1; console.warn('zd frame', e); } try { g.restore(); } catch (e2) { } }
  return r;
};
