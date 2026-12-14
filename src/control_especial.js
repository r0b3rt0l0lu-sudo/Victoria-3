/* ===== CONTROL DIRECTO DE CABALLERÍA Y ARTILLERÍA (modo de soldado, tecla C sobre un regimiento de caballería o una batería) =====
   CABALLERÍA — montas un jinete: W/S suben/bajan el aire (parado · paso · trote · galope), A/D giran con radio de giro (cuanto más rápido, más
     abierto el giro), el ratón mira alrededor. Clic / Espacio: sablazo (≈0,9 s de recuperación, alcance ~4,5 u, arco frontal). Al trote o al galope
     arrollas a la infantería que tienes delante: cada choque mata o derriba, frena al caballo y, contra un cuadro con bayonetas, puede tirarlo.
     Un disparo enemigo puede herirte a ti o al caballo (y desmontarte).
   ARTILLERÍA — sirves una pieza de la batería: el ratón apunta (rumbo y elevación), A/D/W/S afinan, 1/2/3 eligen munición (bala maciza con rebotes ·
     granada explosiva · metralla a corta distancia), clic / Espacio dispara. La dotación hace su ciclo (escobillar, cargar, atacar, cebar, apuntar) y
     la pieza no vuelve a estar lista hasta que acaba. El proyectil vuela de verdad (gravedad, tiempo de vuelo) y hace daño de área a soldados y
     batallones (también a los tuyos si caen cerca); el estampido ensordece (balistica.js). */
const SPC = {shots: [], last: 0};
const SPC_ART = {                                 // munición: velocidad inicial (u/s), radio de daño (u), mortalidad en el centro
  bala: {v: 200, r: 3.2, k: 0.85, name: 'Bala maciza', bounce: true},
  granada: {v: 170, r: 15, k: 0.7, name: 'Granada', bounce: false},
  metralla: {v: 0, r: 0, k: 0, name: 'Metralla', bounce: false}
};
const SPC_RELOAD = {A: 9, B: 7.5, C: 6, D: 4.5, E: 3.5}, SPC_G = 16;
const SPC_GAIT = [{n: 'Parado', v: 0}, {n: 'Paso', v: 4}, {n: 'Trote', v: 9}, {n: 'Galope', v: 19}];
const spcSide = V => { const b = soldBlock(V); return b ? b.side : 'A'; };

const spLancer = blk => typeof B3_CAV !== 'undefined' && B3_CAV[blk.id % B3_CAV.length] === 'lancero' && t3Era() < 'D';
function spCraters(S) { return S._craters || (S._craters = []); }
function spCrater(S, x, z, r) {
  const L = spCraters(S); if (L.length >= 40) { const o = L.shift(); S.scene.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); }
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18), new THREE.MeshBasicMaterial({color: 0x2a1f14, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
  m.rotation.x = -Math.PI / 2; m.position.set(x, b3H(S.tf, x, z) + 0.12, z); S.scene.add(m); L.push({x, z, r, m});
}
const _ctrlStartSP = ctrlStart;
ctrlStart = function () {
  const V = R.bviz, blk = SOLD.on && soldBlock(V); if (!blk || !B3.S || SOLD.ctrl || (blk.type !== 'cav' && blk.type !== 'art')) return _ctrlStartSP();
  const f = blk.figs.find(q => q.i === SOLD.fi && q.alive) || blk.figs.find(q => q.alive && (blk.type === 'cav' || q.kind === 'gun')); if (!f) return;
  const w = soldWorld(B3.S, blk, f, SOLD.j), now = performance.now(), art = blk.type === 'art';
  SOLD.ctrl = {sp: blk.type, x: w.x, z: w.z, hd: blk.hd, cyaw: blk.hd, pitch: art ? 0.04 : 0, kick: 0, kneel: false, flag: false, cd: 0, fireT: -99, clip: 'idle', clipT: null, shots: 0, hits: 0, kills: 0, dead: false, deadAt: 0, lt: now, mv: false, run: false, t: 0, hitT: -9, oldTs: V.ts,
    hp: 1, wz: {arm: 0, leg: 0}, gait: 0, v: 0, ammo: 'bala', stock: {bala: 24, granada: 10, metralla: 8}, lance: blk.type === 'cav' && spLancer(blk), head: art ? 3.4 : 3.6, side: blk.side, fi: f.i, swing: -9, kd: {w: 0, s: 0}, cdMax: 1};
  SOLD.fp = false; SOLD.lookDx = SOLD.lookDy = 0; V.ts = (V.ts === undefined || V.ts > 0.3) ? (art ? CTRL_SLOW : 0.22) : V.ts; B3.hide = art ? null : {bid: blk.id, fi: f.i, j: SOLD.j};
  try { renderBattlePanel(); } catch (e) { }
  toast(art ? '💣' : '🐎', art ? 'Sirves una pieza: ratón apunta (rumbo/elevación) · 1 bala · 2 granada · 3 metralla · clic dispara · el ratón apunta (la pieza sigue al cursor; los bordes giran la cámara) · Mayús+WASD empujar la pieza (muy lento) · Tab salir' : 'Montas al jinete: W/S cambian el aire (paso/trote/galope) · A/D giran · Mayús: esprint · S parado: recular · clic: sablazo (o pistola si no hay nadie al alcance) · clic derecho: pistola · al galope arrollas a la infantería · Tab salir');
};
const _ctrlStepSP = ctrlStep;
ctrlStep = function (S, V, blk, dt) {
  const c = SOLD.ctrl; if (!c || !c.sp || c.dead) return _ctrlStepSP(S, V, blk, dt);
  const now = performance.now(), rdt = clamp((now - c.lt) / 1000, 0, 0.1), tU = now / 1000, era = t3Era(); c.lt = now; c.t += rdt; c.cd = Math.max(0, c.cd - rdt); c.kick *= Math.exp(-rdt * 9);
  SOLD.vis = SOLD.visNew; SOLD.visNew = new Map(); SOLD.fp = false; B3.hide = c.sp === 'cav' ? {bid: blk.id, fi: c.fi, j: SOLD.j} : null;
  if (c.sp === 'cav') spCavStep(S, V, blk, c, rdt, tU, era); else spArtStep(S, V, blk, c, rdt, tU, era);
  // disparos enemigos contra ti (o contra tu caballo)
  SOLD.shots = SOLD.shotNew; SOLD.shotNew = []; let dead = false;
  SOLD.shots.forEach(sh => { if (dead) return; const ty = b3H(S.tf, c.x, c.z) + c.head * 0.8, blkd = covBlock(S, sh.x, sh.y, sh.z, c.x, ty, c.z), brg = Math.atan2(sh.z - c.z, sh.x - c.x);
    fxFlash(sh.x, sh.y - 0.2, sh.z, 0.1); if (blkd) { c.hurt = {ang: brg, t: tU, blk: true}; c.coverT = tU; return; } c.hurt = {ang: brg, t: tU, blk: false};
    const pHit = clamp(0.03 - sh.dd / 6000, 0.006, 0.03) * (c.sp === 'cav' ? 1.5 : 0.8) * (c.sp === 'cav' && c.gait >= 3 ? 0.8 : 1);
    if (Math.random() < pHit && !c.god) { const horse = c.sp === 'cav' && Math.random() < 0.55; c.hp -= horse ? 0.7 : 0.5; if (c.sp === 'cav') { c.stumble = tU; c.v *= horse ? 0.3 : 0.7; } toast(horse ? '🐴' : '🩸', horse ? '¡Tu caballo ha sido alcanzado!' : '¡Te han herido!'); if (c.hp <= 0) dead = true; } });
  if (dead) { c.dead = true; c.deadAt = now; c.clip = 'muerte_adelante'; c.clipT = tU; }
  if (c.sp === 'art') { const g = blk.figs.find(q => q.i === c.fi); if (!g || !g.alive) { c.dead = true; c.deadAt = now; } }
  return {x: c.x, z: c.z, aim: c.cyaw};
};
// ---------------- caballería ----------------
function spCavStep(S, V, blk, c, rdt, tU, era) {
  // aire: pulsar W sube un escalón, S lo baja (flanco de subida)
  c.ge = CK.shift && c.gait >= 1 ? 3 : c.gait;                                    // Mayús: esprint al galope
  if (CK.w && !c.kd.w) c.gait = Math.min(3, c.gait + 1); if (CK.s && !c.kd.s) c.gait = Math.max(0, c.gait - 1); c.kd.w = CK.w ? 1 : 0; c.kd.s = CK.s ? 1 : 0;
  const stumble = tU - (c.stumble || -9) < 1.2; let want = SPC_GAIT[c.ge].v * (stumble ? 0.4 : 1) * (c.wz.leg ? 0.85 : 1); if (c.ge === 0 && CK.s) want = -1.6;                       // parado y S: el caballo recula (clip cab_retroceso)
  c.v += clamp(want - c.v, -12 * rdt, 6 * rdt);                                   // el caballo acelera despacio y frena algo más rápido
  const turn = (CK.d ? 1 : 0) - (CK.a ? 1 : 0), Rmin = 2.2 + c.v * 0.55, wmax = c.v > 0.3 ? c.v / Rmin : 1.4;      // radio de giro: crece con la velocidad
  c.hd += turn * Math.min(wmax, 2.4) * rdt; c.cyaw += turn * Math.min(wmax, 2.4) * rdt * 0.6;
  c.x += Math.cos(c.hd) * c.v * rdt; c.z += Math.sin(c.hd) * c.v * rdt; { const q = covPush(S, c.x, c.z, 1.2); c.x = q[0]; c.z = q[1]; } c.x = clamp(c.x, 6, BV_W - 6); c.z = clamp(c.z, 6, BV_H - 6);
  c.mv = c.v > 0.5; c.run = c.gait >= 2;
  spCraters(S).forEach(k => { if (Math.hypot(k.x - c.x, k.z - c.z) < k.r + 1) { c.v *= Math.exp(-rdt * 2.2); if (c.gait >= 2 && Math.random() < rdt * 0.5) { c.stumble = tU; toast('🕳️', 'Tu caballo tropieza en un cráter'); } } });
  // sablazo
  const tapL = performance.now() - (SOLD.tap || -1e9) < 220, tapR = performance.now() - (SOLD.tapR || -1e9) < 220;      // un clic rápido (sin fotograma entre pulsar y soltar) no se pierde
  if ((CK.fire || CK.space || tapL) && c.cd <= 0) { if (spSabreReach(S, V, c)) spSabre(S, V, blk, c, tU); else if ((CK.fire || tapL) && tU > (c.pisT || 0)) { c.pisT = tU + 2.2; spPistol(S, V, c, tU); } }      // clic: sablazo si hay alguien al alcance; si no, pistola
  // pistola/carabina (clic derecho): tiro al enemigo más cercano en el cono frontal; recarga 3 s
  if ((CK.ads || tapR) && tU > (c.pisT || 0)) { c.pisT = tU + 2.2; spPistol(S, V, c, tU); }
  // arrollar: al trote o más rápido, quien tienes justo delante cae
  if (c.ge >= 2 && c.v > 4) { const fx = Math.cos(c.hd), fz = Math.sin(c.hd);
    SOLD.vis.forEach((p, key) => { if (V.kmap && V.kmap[key]) return; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d > (p.cav ? 4.2 : 3) || (dx * fx + dz * fz) / (d || 1) < (p.cav ? 0 : 0.35)) return;
      if (p.cav) { if (p.blk && p.blk.side === blk0(V)) return; if (V.cavDown && V.cavDown[key]) return; if (c.v < 5 || Math.random() > 0.8) return; srKill(S, V, c, key, p, {head: false}, {kill: Math.random() < 0.55, dx: fx, dz: fz}); c.hits++; c.hp -= 0.18; c.v *= 0.72; c.kick += 0.05; c.stumble = tU; toast('🐎', '¡Choque de jinetes!'); if (c.hp <= 0) { c.dead = true; c.deadAt = performance.now(); } return; }
      const sq = p.blk && p.blk.sq > V.t, k = Math.min(0.95, 0.35 + c.v / 25 + (c.lance ? 0.2 : 0) + (p.blk && p.blk.mode === 'rout' ? 0.2 : 0));
      if (c.lance && Math.random() < 0.35) { c.lance = false; toast('🔱', '¡Se te ha quedado la lanza clavada! Sigues con el sable.'); } if (sq && Math.random() < 0.45) { spFall(c, tU, 'El cuadro te clava las bayonetas: ¡tu caballo cae!'); return; }
      srKill(S, V, c, key, p, {head: false}, {kill: Math.random() < k, dx: fx, dz: fz}); c.hits++; c.v *= 0.82; c.kick += 0.02; });
  }
  { const lz = c.lance ? '_lanza' : '', nearFoe = (() => { let n = false; const fx = Math.cos(c.hd), fz = Math.sin(c.hd); SOLD.vis.forEach(p => { if (n || !p.blk || p.blk.side === blk0(V)) return; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1; if (d < 38 && (dx * fx + dz * fz) / d > 0.8) n = true; }); return n; })();
    c.clip = c.ge === 0 ? (c.v < -0.3 ? 'cab_retroceso' : 'cab_parado' + lz) : c.ge === 1 ? 'cab_paso' + lz : c.ge === 2 ? 'cab_trote' + lz : (CK.a ? 'cab_giro_izq' + lz : CK.d ? 'cab_giro_der' + lz : nearFoe ? 'cab_galope_carga' + lz : 'cab_galope' + lz);
    if (tU - c.swing < 0.7) c.clip = c.lance ? 'cab_lanza_ataque' : 'cab_sable_ataque'; }
}
function spSabre(S, V, blk, c, tU) {
  c.cd = 0.9; c.swing = tU; c.shots++; const fx = Math.cos(c.hd), fz = Math.sin(c.hd); let hit = 0;
  SOLD.vis.forEach((p, key) => { if ((V.kmap && V.kmap[key]) || (V.cavDown && V.cavDown[key]) || !p.blk || p.blk.side === blk0(V)) return; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1; if (d > (p.cav ? 5.2 : 4.6) || (dx * fx + dz * fz) / d < 0.45) return;
    const pk = clamp(0.5 + c.gait * 0.12 - (c.wz.arm ? 0.2 : 0) + (p.blk && p.blk.mode === 'rout' ? 0.25 : 0), 0.2, 0.97); srKill(S, V, c, key, p, {head: Math.random() < 0.25}, {kill: Math.random() < pk, dx: fx, dz: fz}); hit++; c.hits++; });
  if (hit) c.hitT = tU; fxFlash(c.x + fx * 3.2, b3H(S.tf, c.x, c.z) + 3.4, c.z + fz * 3.2, 0.08);
}
function spSabreReach(S, V, c) { const fx = Math.cos(c.hd), fz = Math.sin(c.hd); let ok = false; SOLD.vis.forEach((p, key) => { if (ok || (V.kmap && V.kmap[key]) || (V.cavDown && V.cavDown[key]) || !p.blk || p.blk.side === blk0(V)) return; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1; if (d < (p.cav ? 5.2 : 4.6) && (dx * fx + dz * fz) / d > 0.45) ok = true; }); return ok; }
function spPistol(S, V, c, tU) {
  const fx = Math.cos(c.hd), fz = Math.sin(c.hd); let best = null, bd = 45;
  SOLD.vis.forEach((p, key) => { if (V.kmap && V.kmap[key]) return; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1; if (d < bd && d > 1.5 && (dx * fx + dz * fz) / d > 0.6 && (p.blk && p.blk.side !== blk0(V))) { bd = d; best = [key, p]; } });
  fxFlash(c.x + fx * 1.5, b3H(S.tf, c.x, c.z) + 3, c.z + fz * 1.5, 0.1); c.shots++; c.kick += 0.03; if (typeof SFX !== 'undefined') { try { SFX.shot && SFX.shot(); } catch (e) { } }
  if (!best) { toast('🔫', 'Pistola: sin blanco al frente (45 u)'); return; }
  const kill = Math.random() < clamp(0.7 - bd / 80 - c.gait * 0.1, 0.12, 0.7); srKill(S, V, c, best[0], best[1], {head: Math.random() < 0.2}, {kill, dx: fx, dz: fz}); c.hits++; toast('🔫', kill ? 'Pistola: ¡blanco abatido!' : 'Pistola: herido');
}
function blk0(V) { const b = soldBlock(V); return b && b.side; }
function spFall(c, tU, msg) { c.hp -= 0.6; c.v = 0; c.gait = 0; c.stumble = tU; c.cd = 1.5; toast('🐴', msg); if (c.hp <= 0) { c.dead = true; c.deadAt = performance.now(); } }
// ---------------- artillería ----------------
function spArtStep(S, V, blk, c, rdt, tU, era) {
  c.ox = c.ox || 0; c.oz = c.oz || 0;
  if (!c._pl) { c._pl = 1; const g1 = blk.figs.find(q => q.i === c.fi && q.alive); if (g1) { const w1 = soldWorld(S, blk, g1, 0), q1 = covPush(S, w1.x, w1.z, 2.6); c.ox = q1[0] - w1.x; c.oz = q1[1] - w1.z; } }      // si la pieza aparece dentro de una obra o un obstáculo, se aparta
  if (CK.shift && (CK.w || CK.s || CK.a || CK.d)) {            // Mayús + WASD: la dotación empuja la pieza (1,1 u/s hacia delante/atrás, 0,7 de lado), con límite de 150 u del puesto
    const fx = Math.cos(c.cyaw), fz = Math.sin(c.cyaw), f = ((CK.w ? 1 : 0) - (CK.s ? 1 : 0)) * 1.1, sd = ((CK.d ? 1 : 0) - (CK.a ? 1 : 0)) * 0.7;
    let nx = c.ox + (fx * f - fz * sd) * rdt, nz = c.oz + (fz * f + fx * sd) * rdt; const d = Math.hypot(nx, nz); if (d > 150) { nx *= 150 / d; nz *= 150 / d; }
    const g0 = blk.figs.find(q => q.i === c.fi && q.alive), w0 = g0 ? soldWorld(S, blk, g0, 0) : {x: c.x, z: c.z}, q = covPush(S, w0.x + nx, w0.z + nz, 2.2); c.ox = q[0] - w0.x; c.oz = q[1] - w0.z; c.pushT = tU;
  } else if (!ctrlCursorFree()) { c.cyaw += ((CK.d ? 1 : 0) - (CK.a ? 1 : 0)) * 0.18 * rdt; c.pitch = clamp(c.pitch + ((CK.w ? 1 : 0) - (CK.s ? 1 : 0)) * 0.12 * rdt, -0.02, 0.62); }
  const g = blk.figs.find(q => q.i === c.fi && q.alive); if (g) { const w = soldWorld(S, blk, g, 0); c.x = w.x + c.ox; c.z = w.z + c.oz; }
  c.mv = false; const rel = (SPC_RELOAD[era] || 5); if ((CK.fire || CK.space || performance.now() - (SOLD.tap || -1e9) < 220) && c.cd <= 0) spArtFire(S, V, blk, c, tU, rel);
  c.elev = clamp(c.pitch, 0.005, 0.62); c.range = SPC_ART[c.ammo].v ? spRange(SPC_ART[c.ammo].v, c.elev) : 80;
  c.clip = 'idle';
}
function spArtFire(S, V, blk, c, tU, rel) {
  if (!(c.stock[c.ammo] > 0)) { c.cd = 0.6; toast('📦', 'Sin munición de ese tipo: pide otra carreta (1/2/3 para cambiar)'); return; } c.stock[c.ammo]--;
  const A = SPC_ART[c.ammo], gy = b3H(S.tf, c.x, c.z), el = clamp(c.pitch, 0.005, 0.62), ch = Math.cos(el), mx = c.x + Math.cos(c.cyaw) * 5, mz = c.z + Math.sin(c.cyaw) * 5, my = gy + 2.4;
  c.cd = c.cdMax = rel * (0.9 + Math.random() * 0.25); c.fireT = tU; c.shots++; c.kick += 0.05; c.clip = 'idle';
  bvPart(V, {k: 'flash', x: mx, y: mz, life: 0.14, big: 1}); for (let i = 0; i < 3; i++) bvPart(V, {k: 'smoke', x: mx + Math.cos(c.cyaw) * (3 + i * 4), y: mz + Math.sin(c.cyaw) * (3 + i * 4) + (Math.random() - 0.5) * 3, life: 2.4, r: 6 + i, vx: Math.cos(c.cyaw) * 5 + V.wind * 0.6, vy: Math.sin(c.cyaw) * 5});
  fxFlash(mx, my, mz, 0.18); if (typeof SFX !== 'undefined') { try { SFX.cannon && SFX.cannon(); } catch (e) { } }
  if (c.ammo === 'metralla') { spBlast(S, V, c, mx, mz, {cone: true, yaw: c.cyaw, range: 90, half: 0.22, k: 0.5}); return; }
  const v0 = A.v * (0.95 + Math.random() * 0.1), yaw = c.cyaw + (Math.random() - 0.5) * 0.012;
  SPC.shots.push({obs: spObsTarget(V, c, blk), x: mx, y: my, z: mz, vx: Math.cos(yaw) * ch * v0, vy: Math.sin(el + (Math.random() - 0.5) * 0.008) * v0, vz: Math.sin(yaw) * ch * v0, a: c.ammo, side: blk.side, t: 0, b: 0, c, life: 12});
}
// observador: avisa de dónde cae el tiro respecto del blanco más cercano a la línea de puntería
function spObsTarget(V, c, blk) { let best = null, bs = 1e9; V.blocks.forEach(o => { if (o.side === blk.side || !o.figs.some(f => f.alive)) return; const dx = o.x - c.x, dz = o.y - c.z, d = Math.hypot(dx, dz), a = Math.abs(((Math.atan2(dz, dx) - c.cyaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); if (a < 0.12 && d < bs) { bs = d; best = {x: o.x, z: o.y, d}; } }); return best; }
function spObsReport(c, s, x, z) { const T = s.obs; if (!T) return; const fx = Math.cos(c.cyaw), fz = Math.sin(c.cyaw), dd = (x - c.x) * fx + (z - c.z) * fz, lat = -(x - c.x) * fz + (z - c.z) * fx, err = dd - T.d;
  const msg = Math.abs(err) < 12 && Math.abs(lat) < 12 ? '¡Blanco!' : `${Math.abs(err) < 12 ? '' : err < 0 ? 'Corto ' + Math.round(-err) + ' u' : 'Largo ' + Math.round(err) + ' u'}${Math.abs(lat) < 12 ? '' : (Math.abs(err) < 12 ? '' : ' · ') + (lat > 0 ? 'derecha ' : 'izquierda ') + Math.round(Math.abs(lat)) + ' u'}`;
  setTimeout(() => toast('🔭', 'Observador: ' + msg), 700); }
function spBlast(S, V, c, x, z, o) {
  const side = c.side, tU = performance.now() / 1000; let nb = 0;
  const inZone = (px, pz) => { const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz); if (o.cone) { if (d > o.range || d < 1) return 0; const a = Math.abs(((Math.atan2(dz, dx) - o.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); return a > o.half ? 0 : o.k * (1 - d / o.range * 0.7); } return d > o.r ? 0 : o.k * (1 - d / o.r * 0.6); };
  V.blocks.forEach(b => { if (b.type === 'art' && b.side === side) return; let n = 0; b.figs.forEach(f => { if (!f.alive || f.dying > 0) return; const p = inZone(f.x, f.y); if (p && Math.random() < p) { bvKill(V, b, f); n++; } });
    if (n && b.d && typeof b.d.s === 'number') { const tot = Math.max(8, b.figs.length); b.d.s = Math.max(0.02, b.d.s - n / tot * b.d.s * 0.9); b.d.o = Math.max(0, b.d.o - DIVS[b.d.t].org * 0.015 * n); if (b.mm !== undefined) b.mm = Math.max(0, b.mm - 0.01 * n); if (b.side !== side) c.kills += n; nb += n; } });
  SR2.all.forEach((p, key) => { if (V.kmap && V.kmap[key]) return; const pr = inZone(p.x, p.z); if (pr && Math.random() < pr) { srKillNPC(S, V, key, p, x, z, Math.random() < 0.8, p.blk && p.blk.tag); if (p.side !== side) c.hits++; } });
  c.lastBlast = {t: tU, n: nb}; if (nb && c.sp === 'art' && tU - (c.blT || 0) > 1) { c.blT = tU; toast('💥', 'Impacto: ' + nb + ' baja' + (nb > 1 ? 's' : '') + ' enemiga' + (nb > 1 ? 's' : '')); }
}
function spShotStep(S, V, dt) {
  const keep = [];
  SPC.shots.forEach(s => { let alive = true; const sub = Math.ceil(dt / 0.04) || 1, h = dt / sub;
    for (let i = 0; i < sub && alive; i++) {
      s.vy -= SPC_G * h; const drag = Math.exp(-0.05 * h); s.vx *= drag; s.vz *= drag; s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; s.t += h;
      if (s.x < 0 || s.x > BV_W || s.z < 0 || s.z > BV_H) { alive = false; break; }
      const gy = b3H(S.tf, s.x, s.z);
      // la bala maciza mata a quien cruza su trayectoria baja (a ras de suelo, ≤ 3 u de altura)
      if (s.a === 'bala' && s.y - gy < 3.2 && s.y - gy > -0.5 && s.t > 0.3) spBlast(S, V, s.c, s.x, s.z, {r: 2.6, k: 0.9 * Math.pow(0.8, s.b)});
      if (s.y <= gy) {
        if (s.a === 'granada') { spBlast(S, V, s.c, s.x, s.z, {r: SPC_ART.granada.r, k: 0.75}); spImpactFx(V, s.x, s.z, true, S, gy, s); alive = false; }
        else if (s.b < 3 && Math.hypot(s.vx, s.vz) > 40) { if (s.b === 0) { spImpactFx(V, s.x, s.z, true, S, gy, s); spBlast(S, V, s.c, s.x, s.z, {r: 7, k: 0.9}); try { SFX.boom(1); } catch (e) { } } else spBlast(S, V, s.c, s.x, s.z, {r: 3.5, k: 0.55}); s.b++; s.y = gy + 0.2; s.vy = Math.abs(s.vy) * 0.35 + 3; s.vx *= 0.75; s.vz *= 0.75; }                 // rebote: la bala sigue su camino por el suelo
        else { spImpactFx(V, s.x, s.z, false, S, gy, s.rep ? null : s); if (s.a === 'bala') spBlast(S, V, s.c, s.x, s.z, {r: 3.5, k: 0.5}); alive = false; }
      }
    }
    if (alive) { fxFlash(s.x, s.y, s.z, 0.05); if (s.a === 'granada') fxFlash(s.x, s.y + 0.4, s.z, 0.03); }
    if (alive && s.t < s.life) keep.push(s); });
  SPC.shots = keep;
}
function spImpactFx(V, x, z, big, S, gy, s) {
  if (s && !s.rep) { s.rep = true; spObsReport(s.c, s, x, z); } if (big) spCrater(S, x, z, 4.5); else if (Math.random() < 0.5) spCrater(S, x, z, 1.8);
  for (let i = 0; i < (big ? 4 : 2); i++) bvPart(V, {k: 'dust', x: x + (Math.random() - 0.5) * 4, y: z + (Math.random() - 0.5) * 4, life: big ? 1.4 : 0.9});
  if (big) { bvPart(V, {k: 'flash', x: x, y: z, life: 0.2, big: 1}); bvPart(V, {k: 'smoke', x: x, y: z, life: 2.6, r: 8, vx: V.wind * 0.6}); }
  fxFlash(x, gy + 1.2, z, big ? 0.3 : 0.12);
}
// bucle de proyectiles: una vez por fotograma
const _b3FigSPC = b3Fig;
b3Fig = function (S, V, blk, f, era, tU, cp, ca) {
  _b3FigSPC(S, V, blk, f, era, tU, cp, ca);
  if (S._spcFr !== tU) { S._spcFr = tU; try { const dt = Math.min(0.1, tU - (SPC.last || tU)); SPC.last = tU; if (dt > 0 && SPC.shots.length) spShotStep(S, V, dt); spcDrawRider(S, V, era, tU, ca); } catch (e) { if (!SPC.err) { SPC.err = 1; console.warn('control_especial', e); } } }
};
// el jinete controlado: caballo y jinete en el punto del jugador
function spcDrawRider(S, V, era, tU, ca) {
  const c = SOLD.on && SOLD.ctrl; if (!c || c.sp !== 'cav') return; const blk = soldBlock(V); if (!blk) return;
  const E = era === 'E', kind = typeof b3V3CavKind === 'function' ? b3V3CavKind(E ? 'dragon' : B3_CAV[blk.id % B3_CAV.length]) : (E ? 'dragon' : B3_CAV[blk.id % B3_CAV.length]), set = b3Set(S, kind, era, blk.tag, null), y = b3H(S.tf, c.x, c.z);
  _b3o.phase = 0.41; _b3o.h = 0; _b3o.bright = 0.5; _b3o.skin = 1; _b3o.horse = 2; _b3o.start = /_ataque$/.test(c.clip) ? c.swing : null; _b3o.tread = 0;
  const yaw = Math.PI / 2 - c.hd; try { set.add(Math.hypot(c.x - ca.x, y - ca.y, c.z - ca.z), c.x, y, c.z, yaw, B3_S, blk.tag, c.clip, _b3o); } catch (e) { set.add(Math.hypot(c.x - ca.x, y - ca.y, c.z - ca.z), c.x, y, c.z, yaw, B3_S, blk.tag, 'cab_paso', _b3o); }
}
// teclas de munición (1/2/3) y HUD
document.addEventListener('keydown', e => { const c = SOLD.on && SOLD.ctrl; if (!c || c.sp !== 'art' || c.dead) return; const m = {'1': 'bala', '2': 'granada', '3': 'metralla'}[e.key]; if (!m) return; c.ammo = m; toast('💣', 'Munición: ' + SPC_ART[m].name); e.preventDefault(); e.stopPropagation(); }, true);
const _b3FrameSPC = b3Frame;
b3Frame = function (V, b, g, lines, all) {
  _b3FrameSPC(V, b, g, lines, all); const c = SOLD.on && SOLD.ctrl; if (!c || !c.sp) return; const tU = performance.now() / 1000;
  g.save(); g.textAlign = 'left'; g.fillStyle = 'rgba(8,12,16,.78)'; g.fillRect(BV_W - 380, BV_H - 170, 370, 148); g.fillStyle = '#f2e6bf'; g.font = '600 18px sans-serif';
  g.fillText(c.dead ? '💀 Has caído' : c.sp === 'cav' ? '🐎 Caballería: jinete' : '💣 Artillería: pieza', BV_W - 368, BV_H - 146); g.font = '16px sans-serif'; g.fillStyle = '#d9d2bc';
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(BV_W - 368, BV_H - 134, 346, 8); g.fillStyle = c.hp > 0.5 ? '#79c35a' : '#d2574a'; g.fillRect(BV_W - 368, BV_H - 134, 346 * clamp(c.hp, 0, 1), 8); g.fillStyle = '#d9d2bc';
  if (c.sp === 'cav') { g.fillText(`${SPC_GAIT[c.gait].n} · ${(c.v * 0.6 * 3.6).toFixed(0)} km/h · aire ${c.gait}/3`, BV_W - 368, BV_H - 108); g.fillText(`⚔️ bajas ${c.kills} · impactos ${c.hits} · sablazos ${c.shots}${c.lance ? ' · 🔱 lanza' : ''}`, BV_W - 368, BV_H - 84);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(BV_W - 368, BV_H - 70, 346, 10); g.fillStyle = c.cd > 0 ? '#c9a45c' : '#79c35a'; g.fillRect(BV_W - 368, BV_H - 70, 346 * (1 - c.cd / 0.9), 10); g.fillStyle = '#d9d2bc'; g.font = '14px sans-serif';
    g.fillText('W/S aire · A/D giro · clic sablazo · Tab salir', BV_W - 368, BV_H - 40); }
  else { const A = SPC_ART[c.ammo], ph = c.cd > 0 ? 1 - c.cd / (c.cdMax || 1) : 1, names = ['Escobillar', 'Cargar', 'Atacar', 'Cebar', 'Apuntar'], idx = Math.min(4, Math.floor(ph * 5));
    g.fillText(`${A.name} (${c.stock[c.ammo]}) · elevación ${(c.elev * 57.3).toFixed(1)}° · alcance ≈ ${Math.round(c.range)} u`, BV_W - 368, BV_H - 108); g.fillText(c.cd > 0 ? `Dotación: ${names[idx]}…` : '✔ Pieza lista', BV_W - 368, BV_H - 84);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(BV_W - 368, BV_H - 70, 346, 10); g.fillStyle = c.cd > 0 ? '#c9a45c' : '#79c35a'; g.fillRect(BV_W - 368, BV_H - 70, 346 * ph, 10); g.fillStyle = '#d9d2bc'; g.font = '14px sans-serif';
    g.fillText(`🎯 bajas ${c.kills} · disparos ${c.shots} · proyectiles en vuelo ${SPC.shots.length}`, BV_W - 368, BV_H - 50); g.fillText('1 bala · 2 granada · 3 metralla · clic dispara · Tab', BV_W - 368, BV_H - 30); }
  if (c.hurt && tU - c.hurt.t < 1.2 && !c.hurt.blk) { g.fillStyle = `rgba(200,40,30,${0.4 * (1 - (tU - c.hurt.t) / 1.2)})`; g.fillRect(0, 0, BV_W, BV_H); }
  if (!c.dead) { const cx = BV_W / 2, cy = BV_H / 2; g.strokeStyle = tU - c.hitT < 0.25 ? '#ff5a4a' : 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 12, cy); g.lineTo(cx - 4, cy); g.moveTo(cx + 4, cy); g.lineTo(cx + 12, cy); g.moveTo(cx, cy - 12); g.lineTo(cx, cy - 4); g.moveTo(cx, cy + 4); g.lineTo(cx, cy + 12); g.stroke(); }
  g.restore();
};

// la pieza desplazada se dibuja en su nueva posición (se suma el desplazamiento solo mientras b3Fig dibuja esa figura)
const _b3FigPush = b3Fig;
b3Fig = function (S, V, blk, f, era, tU, cp, ca) {
  const c = SOLD.on && SOLD.ctrl; if (!c || c.sp !== 'art' || f.i !== c.fi || blk !== soldBlock(V)) return _b3FigPush(S, V, blk, f, era, tU, cp, ca);
  const x0 = f.x, y0 = f.y, sp0 = blk.sp, as0 = blk._artS, ap0 = blk._artSp, at0 = blk._artS0, push = tU - (c.pushT || -9) < 0.35;
  f.x += c.ox; f.y += c.oz;
  if (push) { blk.sp = 12; blk._artS = 'mv'; blk._artSp = null; }                  // al empujar la pieza: ruedas rodando (art_rodar_paso) y tiro de caballos al paso, sin repetir la maniobra de enganche
  try { return _b3FigPush(S, V, blk, f, era, tU, cp, ca); } finally { f.x = x0; f.y = y0; if (push) { blk.sp = sp0; blk._artS = as0; blk._artSp = ap0; blk._artS0 = at0; } }
};

// alcance real (con la resistencia del aire del integrador de spShotStep) y elevación necesaria para un alcance dado
function spRange(v, el) { let x = 0, y = 2.4, vx = Math.cos(el) * v, vy = Math.sin(el) * v; for (let t = 0; t < 14 && y > 0; t += 0.04) { vy -= SPC_G * 0.04; const k = Math.exp(-0.05 * 0.04); vx *= k; x += vx * 0.04; y += vy * 0.04; } return x; }
function spElevFor(v, d) { let lo = 0.005, hi = 0.62; if (spRange(v, hi) < d) return hi; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (spRange(v, m) < d) lo = m; else hi = m; } return (lo + hi) / 2; }
