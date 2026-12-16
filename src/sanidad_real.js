/* SANIDAD REAL: camilleros que de verdad recogen heridos del campo (srKillNPC con herida no letal), los llevan en camilla al puesto de socorro
   de su bando y los dejan allí. Máx. 2 equipos por bando; cada equipo: sale del puesto → llega al herido → recoge (3,4 s) → vuelve con la
   camilla → posa (3 s). El herido recuperado reincorpora a su unidad una fracción de hombres (SR2.rescued). */
const SAN = {max: 2, delay: 7, v: 1.25, teams: [], last: 0};
const _srKillNPC_SAN = srKillNPC;
srKillNPC = function (S, V, key, p, fx, fz, lethal, tag) {
  _srKillNPC_SAN(S, V, key, p, fx, fz, lethal, tag);
  const e = V.kmap && V.kmap[key]; if (e && !lethal) { e.hurt = true; e.side = p.side; e.bk = p.blk; }
};
function sanSpawn(S, V, tU) {
  if (!S._vcAp || !V.klist) return;
  ['A', 'B'].forEach(side => {
    if (SAN.teams.filter(t => t.side === side).length >= SAN.max) return;
    const e = V.klist.find(q => q.hurt && !q.taken && q.side === side && tU - q.t0 > SAN.delay); if (!e) return;
    const P = S._vcAp[side]; if (!P) return; e.taken = true;
    const ax = P.socorro[0] - e.x, az = P.socorro[1] - e.z, L = Math.hypot(ax, az) || 1, k = Math.min(1, 150 / L), px = e.x + ax * k, pz = e.z + az * k, k2 = Math.min(1, 70 / L);   // puesto avanzado de socorro a ≤150 u del herido
    SAN.teams.push({side, e, ph: 'go', x: e.x + ax * k2, z: e.z + az * k2, yaw: 0, t0: tU, post: [px, pz], tag: e.tag});
  });
}
function sanStep(S, V, tU, dt) {
  const M = B3_S;
  // reincorporaciones diferidas: el herido tarda en volver a filas
  SAN.back = (SAN.back || []).filter(r => { if (tU < r.t) return true; try { const bk = r.bk; if (bk && bk.d && typeof bk.d.s === 'number') bk.d.s = Math.min(1, bk.d.s + r.amt); } catch (er) { } return false; });
  // los camilleros bajo fuego pueden caer (el fuego enemigo cercano a su equipo): el herido queda en el suelo
  SAN.teams.forEach(t => { if (t.ph === 'drop' || t.dead) return; let danger = 0; V.blocks.forEach(o => { if (o.side !== t.side && (o.mode === 'fire' || o.mode === 'artfire' || o.mode === 'skirmish') && Math.hypot(o.x - t.x, o.y - t.z) < (o.type === 'art' ? 420 : 170)) danger += o.type === 'art' ? 0.6 : 1; });
    if (danger && Math.random() < danger * 0.0035 * Math.min(dt, 0.1) * 60 * Math.min(1, (V._sr || 1) * 2)) { t.dead = true; t.e.taken = false; t.e.lost = (t.e.lost || 0) + 1; t.e.t0 = tU - 3; try { srBark(t.side, 'Soldado', '¡Han matado a los camilleros!', t.x, t.z, tU); fxFlash(t.x, b3H(S.tf, t.x, t.z) + 1.6, t.z, 0.15); } catch (er) { } SR2.bearersLost = (SR2.bearersLost || 0) + 1; } });
  SAN.teams = SAN.teams.filter(t => !t.dead);
  // los heridos que esperan se arrastran de espaldas hacia el puesto de socorro (hasta 9 m) y piden un médico una vez
  if (V.klist && S._vcAp) V.klist.forEach(e => { if (!e.hurt || e.taken || e.wound || tU - e.t0 < 4 || e.crDone) return; const P = S._vcAp[e.side]; if (!P) return;
    if (e.cr0 === undefined) { e.cr0 = 0; e.clip = 'herido_arrastrado'; e.t0 = tU; if (Math.random() < 0.6) try { srBark(e.side, 'Soldado', '¡Médico!'); } catch (er) { } }
    const dx = P.socorro[0] - e.x, dz = P.socorro[1] - e.z, d = Math.hypot(dx, dz) || 1, st = Math.min(0.3 * M * Math.min(dt, 0.1), d);
    if (e.cr0 > 9 * M || d < 4) { e.crDone = true; e.clip = e.dClip === 'muerte_adelante' ? 'muerte_costado_iz' : (e.dClip || e.clip); e.t0 = tU - 5; return; }
    e.x += dx / d * st; e.z += dz / d * st; e.cr0 += st; e.yaw = Math.atan2(dx, dz) + Math.PI; });
  SAN.teams = SAN.teams.filter(t => {
    const e = t.e, tx = t.ph === 'carry' ? t.post[0] : e.x, tz = t.ph === 'carry' ? t.post[1] : e.z, dx = tx - t.x, dz = tz - t.z, d = Math.hypot(dx, dz);
    if (t.ph === 'go' || t.ph === 'carry') {
      if (d > 2.2) { const v = SAN.v * M * (t.ph === 'carry' ? 0.8 : 1.4) * Math.min(dt, 0.1) * (V._sr || 1); t.x += dx / d * Math.min(v, d); t.z += dz / d * Math.min(v, d); t.yaw = Math.atan2(dx, dz); }
      else if (t.ph === 'go') { t.ph = 'pick'; t.t0 = tU; t.yaw = Math.atan2(dx, dz); }
      else { t.ph = 'drop'; t.t0 = tU; }
    } else if (t.ph === 'pick' && tU - t.t0 > 3.4) { t.ph = 'carry'; t.t0 = tU; e.x = t.x; e.z = t.z; }
    else if (t.ph === 'drop' && tU - t.t0 > 3) {
      V.kmap && delete V.kmap[e.key]; const i = V.klist.indexOf(e); if (i >= 0) V.klist.splice(i, 1);
      SR2.rescued = (SR2.rescued || 0) + 1; { const bk = e.bk; if (bk && bk.d && typeof bk.d.s === 'number') (SAN.back = SAN.back || []).push({t: tU + 45, bk, amt: 0.4 * bk.d.s / Math.max(12, bk.figs.length * 6)}); }
      return false;
    }
    if (t.ph === 'carry') { e.x = t.x; e.z = t.z; }
    return true;
  });
}
function sanDraw(S, V, era, tU, ca) {
  const A = window.apoyo3d, K = Troops3D.KINDS || {}, M = B3_S; if (!A || !K.inf_apo_camillero) return;
  const add = (kind, clip, t, st0) => { if (!K[kind]) return; const set = b3Set(S, kind, era, t.tag, null), y = b3H(S.tf, t.x, t.z), ph = hash2(Math.round(t.e.x), 1, 9); _b3o.phase = ph; _b3o.h = 0; _b3o.bright = (ph * 7.3) % 1; _b3o.skin = (ph * 4) | 0; _b3o.horse = 0; _b3o.start = st0; _b3o.variacion = null; set.add(Math.hypot(t.x - ca.x, y - ca.y, t.z - ca.z), t.x, y, t.z, t.yaw, M, t.tag, clip, _b3o); };
  SAN.teams.forEach(t => {
    if (t.ph === 'go') { add('inf_apo_camillero', 'apo_camilla_del_marcha', t, null); add('inf_apo_camillero', 'apo_camilla_tras_marcha', t, null); return; }
    const sc = A.ESCENAS[t.ph === 'pick' ? 'camilla_recoger' : t.ph === 'drop' ? 'camilla_posar' : 'camilla']; if (!sc) return;
    sc.forEach(it => add(it.tipo, it.clip, t, t.ph === 'carry' ? null : t.t0));
  });
}
const _b3FigSAN = b3Fig;
b3Fig = function (S, V, blk, f, era, tU, cp, ca) {
  _b3FigSAN(S, V, blk, f, era, tU, cp, ca);
  if (S._sanFr !== tU) { S._sanFr = tU; try { const dt = Math.min(0.2, tU - (SAN.last || tU)); SAN.last = tU; if (!SAN.V || SAN.V !== V) { SAN.V = V; SAN.teams = []; } sanSpawn(S, V, tU); sanStep(S, V, tU, dt); sanDraw(S, V, era, tU, ca); } catch (e) { if (!SAN.err) { SAN.err = 1; console.warn('sanidad', e); } } }
};
