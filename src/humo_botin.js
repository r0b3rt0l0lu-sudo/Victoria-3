/* Humo y botín.
   · El humo de pólvora (salvas, disparos) corta la vista: un soldado enemigo no te ve a través de un banco de humo y, si te pierde dentro de él, solo te recuerda ~2 s.
   · Cartuchera más corta y botín: Y registra al caído más cercano (2,2 s quieto) y te da cartuchos; así hay que moverse a buscarlos. Aviso cuando quedan pocos. */
const HB = {sm: [], smT: -1, lootT: 0, hintT: 0, smokeT: 0};
function hbSmoke(tU) { if (HB.smT === tU) return HB.sm; HB.smT = tU; HB.sm = []; const V = R.bviz; if (V && V.parts) V.parts.forEach(p => { if (p.k === 'smoke' && p.age < p.life * 0.85) HB.sm.push(p); }); return HB.sm; }
function hbSmokeSeg(x1, z1, x2, z2, tU) {
  const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1;
  return hbSmoke(tU).some(p => { const u = Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - z1) * dz) / L2)), r = (p.r || 5) * 0.8; return Math.hypot(x1 + dx * u - p.x, z1 + dz * u - p.y) < r; });
}
const _nspHB = npcSeesPlayer;
npcSeesPlayer = function (S, pc, s, px, pz, dd, tU) {
  if (hbSmokeSeg(px, pz, pc.x, pc.z, tU)) return tU - (s.seenT === undefined ? -99 : s.seenT) < 2;
  return _nspHB.apply(this, arguments);
};
const _csHB = ctrlStart;
ctrlStart = function () { _csHB(); const c = SOLD.ctrl; if (c) { c.pouchMax = c.pouch; c.looted = null; } };
function hbNearBody(V, c) {
  let best = null, bd = 3.4;
  (V.klist || []).forEach(e => { if (e.wound || e.looted) return; const d = Math.hypot(e.x - c.x, e.z - c.z); if (d < bd) { bd = d; best = e; } });
  (V.corpses || []).forEach(e => { if (e.looted) return; const d = Math.hypot(e.x - c.x, e.y - c.z); if (d < bd) { bd = d; best = e; } });
  return best;
}
document.addEventListener('keydown', e => {
  const c = SOLD.on && SOLD.ctrl; if (!c || c.dead || e.key.toLowerCase() !== 'y' || e.ctrlKey || e.metaKey || e.altKey || /input|select|textarea/i.test((e.target && e.target.tagName) || '')) return;
  const V = R.bviz, tU = performance.now() / 1000; if (c.lootBusy || tU < c.busyUntil || c.pt) return; const b = hbNearBody(V, c);
  if (!b) { toast('🎒', 'No hay ningún caído al alcance.'); return; }
  if (c.pouchMax !== undefined && c.pouch >= c.pouchMax) { toast('🎒', 'Llevas la cartuchera llena.'); return; }
  c.lootBusy = {t1: tU + 2.2, b}; c.busyUntil = tU + 2.2; toast('🎒', 'Registras al caído…'); e.preventDefault(); e.stopImmediatePropagation();
}, true);
const _ctrlStepHB = ctrlStep;
ctrlStep = function (S, V, blk, dt) {
  const r = _ctrlStepHB.apply(this, arguments), c = SOLD.ctrl; if (!c || c.dead) return r; const tU = performance.now() / 1000, L = c.lootBusy;
  if (L) { if (c.mv && c.run) { c.lootBusy = null; c.busyUntil = tU; toast('🎒', 'Te has movido: no terminas de registrar.'); }
    else if (tU >= L.t1) { c.lootBusy = null; L.b.looted = true; const n = Math.max(1, Math.min(c.pouchMax - c.pouch, Math.max(3, Math.round(c.pouchMax * (0.25 + Math.random() * 0.3))))); c.pouch += n; toast('🎒', n + ' cartuchos del caído.'); } }
  if (c.pouch + c.mag <= Math.max(4, (c.pouchMax || 0) * 0.25) && tU - HB.hintT > 40) { HB.hintT = tU; toast('⚠️', 'Quedan pocos cartuchos: registra a un caído (Y).'); }
  if (tU - HB.smokeT > 25 && hbSmokeSeg(c.x, c.z, c.x, c.z, tU)) { HB.smokeT = tU; toast('💨', 'El humo te oculta de los enemigos.'); }
  return r;
};
