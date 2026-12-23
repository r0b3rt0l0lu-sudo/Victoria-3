/* Cuerpo a cuerpo del jugador más realista:
   · el golpe de bayoneta ya no mata casi siempre: la probabilidad baja con el cansancio, con cada baja reciente (25 s) y si el rival está en guardia; a veces solo hiere o el rival lo para;
   · golpe más lento (0,9 s) y cada golpe gasta aliento;
   · el jugador no atraviesa a los soldados enemigos (separación mínima). */
srMelee = function (S, V, c, tU) {
  c.melT = tU; c.busyUntil = tU + 0.9; const reach = c.bayo ? 3.9 : 3.0, dirx = Math.cos(c.cyaw), dirz = Math.sin(c.cyaw); let best = null, bd = 99;
  SOLD.vis.forEach((p, key) => { if (V.kmap && V.kmap[key]) return; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d > reach || d < 0.05) return; if ((dx * dirx + dz * dirz) / d < 0.5) return; if (d < bd) { bd = d; best = {p, key, dx, dz}; } });
  if (SOLD.vm && SOLD.fp) { SOLD.vm.play(c.bayo ? 'bayoneta_vm' : 'golpe_culata_vm', {next: c.prone ? 'tumbado_idle_vm' : 'idle_vm'}); c.vmBusy = tU + 1.0; }
  c.meleeClip = {t0: tU, clip: c.bayo ? ((c.prone || c.kneel) && npcHas('estocada_baja') ? 'estocada_baja' : npcHas('estocada_alta') ? 'estocada_alta' : 'melee_1') : 'golpe_culata'}; c.kick += 0.05;
  const stam = c.stam === undefined ? 1 : c.stam; c.stam = Math.max(0, stam - 0.07);
  c._mk = (c._mk || []).filter(t => tU - t < 25);
  if (!best) return;
  const facing = Math.cos((best.p.yaw || 0) - Math.atan2(c.x - best.p.x, c.z - best.p.z)) > 0.3;             // el rival te mira: está en guardia
  let pk = (c.bayo ? 0.6 : 0.42) * (0.35 + 0.65 * Math.min(1, stam / 0.5)) * Math.pow(0.78, c._mk.length) * (facing ? 0.8 : 1.15) * (c.hp < 0.55 ? 0.7 : 1);
  pk = Math.min(0.85, Math.max(0.05, pk)); const r = Math.random();
  if (r < pk) { c.hits++; c.hitT = tU; c._mk.push(tU); srKill(S, V, c, best.key, best.p, null, {kill: true, dx: best.dx, dz: best.dz}); }
  else if (r < pk + (1 - pk) * 0.4) { c.hits++; c.hitT = tU; srKill(S, V, c, best.key, best.p, null, {kill: false, dx: best.dx, dz: best.dz}); toast('🗡️', 'Lo hieres, pero sigue en pie.'); }
  else toast('🗡️', stam < 0.25 ? 'Estás agotado: el golpe no tiene fuerza.' : 'Paran tu golpe.');
};
// separación mínima con los soldados enemigos (no se traspasan)
const _ctrlStepMR = ctrlStep;
ctrlStep = function (S, V, blk, dt) {
  const r = _ctrlStepMR.apply(this, arguments), c = SOLD.ctrl; if (!r || !c || c.dead || c.sp || r.dead) return r;
  const M = 1.0; for (let it = 0; it < 2; it++) SOLD.vis.forEach((p, key) => { if (V.kmap && V.kmap[key]) return; const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz); if (d >= M) return; if (d < 0.01) { c.x += M; return; } c.x += dx / d * (M - d); c.z += dz / d * (M - d); });
  r.x = c.x; r.z = c.z; return r;
};
