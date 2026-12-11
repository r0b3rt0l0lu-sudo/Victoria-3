/* ===== CABALLERÍA ACTIVA (CAI) =====
   Antes la caballería se movía por el campo sin atacar: solo cargaba si el jefe veía artillería o infantería casi rota, con enfriamientos muy largos, y en el modo «fuego» se quedaba
   parada. Ahora cada regimiento de caballería puntúa sus objetivos y carga cuando le compensa:
     · artillería enemiga (más si no tiene infantería cerca que la proteja),
     · infantería desorganizada, con el flanco o la retaguardia al descubierto (ángulo respecto a su frente) o en retirada,
     · caballería enemiga que se acerca (contracarga),
     · nunca contra infantería en cuadro, y en épocas con fusil de repetición/ametralladora (D, E) solo contra artillería o tropa casi rota.
   Tras cargar (≈30 s) se rehace; cada regimiento espera ≥ 36 s entre cargas y cada bando lanza como mucho 3 a la vez.
   Contra el jugador: los jinetes enemigos que cargan o están en melé y pasan a < 4 u le dan sablazos (SOLD.melee); los que están en «fuego» disparan la carabina (SOLD.shotNew). */
const CAI = {on: true, T: 2, n: 0, hits: 0, shots: 0};
function caiScore(V, o, f, era, all) {
  const d = Math.hypot(f.x - o.x, f.y - o.y), org = typeof jfOrg === 'function' ? jfOrg(f) : 1, late = era >= 'D'; let s = -d / 420;
  if (f.type === 'art') { const guard = all.some(q => q.side === f.side && q.type === 'inf' && q.mode !== 'rout' && Math.hypot(q.x - f.x, q.y - f.y) < 55); s += guard ? 0.75 : 1.2; }
  else if (f.type === 'inf') {
    if (f.sq > V.t) return -9;                                                            // cuadro: la caballería no carga contra bayonetas
    const toMe = Math.atan2(o.y - f.y, o.x - f.x), ang = Math.abs(bvAng(f.hd || 0, toMe)), open = ang > 1.1;
    s += 0.2 + (1 - org) * 0.9 + (open ? 0.65 : 0) + (f.mode === 'retreat' || f.mode === 'recoil' ? 0.6 : 0) + (f.mm !== undefined && f.mm < 0.35 ? 0.3 : 0) - (late ? 0.65 : 0) - (f.d.s > 0.7 && !open && org > 0.7 ? 0.45 : 0);
  } else if (f.type === 'cav') { if (d < 230 && (f.mode === 'charge' || f.mode === 'gallop' || f.mode === 'advance')) s += 0.9; else s -= 0.4; }
  else return -9;
  return s;
}
function caiThink(V, b, all, dt) {
  if (!CAI.on || V.over || b.prep || b.ended || V.replay) return; V._caiT = (V._caiT || 0) + dt; if (V._caiT < CAI.T) return; V._caiT = 0; const era = t3Era(), ps = typeof playerSide === 'function' ? playerSide(b) : null;
  ['A', 'B'].forEach(s => {
    const mine = all.filter(o => o.side === s && o.mode !== 'rout' && o.type === 'cav' && !o.garr), foes = all.filter(o => o.side !== s && o.mode !== 'rout' && (o.role !== 'reserve' || o.type === 'art') && (typeof mdSeen !== 'function' || mdSeen(V, b, all, s, o)));
    if (!mine.length || !foes.length) return; let waves = mine.filter(q => q.d.plan && q.d.plan.k === 'target').length;
    mine.sort(() => Math.random() - 0.5).forEach(o => {
      if (waves >= 3 || o.d.plan || (o._caiCd || 0) > V.t || o.brk > 0 || o.enter) return; const org = typeof jfOrg === 'function' ? jfOrg(o) : 1, mm = o.mm !== undefined ? o.mm : 0.8;
      if (org < 0.5 || mm < 0.4 || o.d.s < 0.25) return; let best = null, bv = -9;
      foes.forEach(f => { const d = Math.hypot(f.x - o.x, f.y - o.y); if (d > 400) return; const sc = caiScore(V, o, f, era, all); if (sc > bv) { bv = sc; best = f; } });
      const thr = era >= 'E' ? 0.8 : era >= 'D' ? 0.6 : 0.3; if (!best || bv < thr) return;
      o._caiCd = V.t + 36 + Math.random() * 14; waves++; CAI.n++;
      if (typeof jfOrder === 'function') jfOrder(V, b, o, 'target', {k: 'target', foe: best.d, pts: []}, 30, best.type === 'art' ? 'artillería enemiga' : best.type === 'cav' ? 'contracarga' : 'infantería vulnerable');
      else { o.d.plan = {k: 'target', foe: best.d, pts: [], i: 0}; o.skey = ''; }
      if (!V.banAi || V.t - V.banAi > 6) { V.banAi = V.t; try { bvBanner(V, `🐎 ${G.C[o.tag].name}: carga de caballería`, s, ''); } catch (e) { } }
    });
  });
}
const _caiThink = tacThink;
tacThink = function (V, b, all, dt) { const r = _caiThink.apply(this, arguments); try { caiThink(V, b, all, dt); } catch (e) { if (!CAI.err) { CAI.err = 1; console.warn('cai', e); } } return r; };
// jinetes enemigos contra el soldado del jugador
function caiVsPlayer(S, V, c, tU) {
  const me = soldBlock(V); if (!me) return; const gy = b3H(S.tf, c.x, c.z);
  V.blocks.forEach(q => { if (q.type !== 'cav' || q.side === me.side || q.mode === 'rout' || !q.figs) return; if (Math.hypot(q.x - c.x, q.y - c.z) > 70 + (q.wid || 0) / 2) return;
    const atk = q.mode === 'charge' || q.mode === 'gallop' || q.mode === 'melee', fire = q.mode === 'fire' && t3Era() >= 'B' && q.foe;
    q.figs.forEach(f => { if (!f.alive) return; const dx = f.x - c.x, dz = f.y - c.z, d = Math.hypot(dx, dz);
      if (atk && d < 4.4 && tU - (f._caiT || -9) > 0.9) { f._caiT = tU; CAI.hits++; const a = Math.atan2(dz, dx); SOLD.melee.push({x: c.x + Math.cos(a) * 3, z: c.z + Math.sin(a) * 3, ang: a, k: 'sable'}); }
      else if (fire && d < 95 && d > 6 && tU > (f._cbT || 0)) { f._cbT = tU + 4 + Math.random() * 6; if (Math.random() < 0.35) { CAI.shots++; fxFlash(f.x, gy + 2.7, f.y, 0.1); SOLD.shotNew.push({x: f.x, y: b3H(S.tf, f.x, f.y) + 2.7, z: f.y, dd: d, cover: false, carb: 1}); } } }); });
}
const _caiStep = ctrlStep;
ctrlStep = function (S, V, blk, dt) { try { const c = SOLD.ctrl; if (CAI.on && c && !c.dead && !c.sp && G.bmode) caiVsPlayer(S, V, c, performance.now() / 1000); } catch (e) { if (!CAI.err) { CAI.err = 1; console.warn('cai', e); } } return _caiStep.apply(this, arguments); };
