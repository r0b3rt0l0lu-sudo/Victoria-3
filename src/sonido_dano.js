/* ===== SONIDO DEL DAÑO: quejidos por zona, pitido de aturdimiento y muerte según el arma =====
   Todo sintetizado con el motor de musica.js (mOsc/mNoise), sin ficheros de audio.
   · balWound (herida al jugador): quejido distinto por zona; en la cabeza, además, pitido en los oídos.
   · spBlast (explosión) a < 14 u del jugador: pitido y amortiguación del ruido.
   · zdDied: sonido de muerte por causa (bala: golpe seco; bayoneta: ahogo; sable: tajo; metralla: estruendo; sangrado: aliento).
   SFX.shot añade un disparo suelto (pistola del jinete). */
function sdOk() { return typeof MUS !== 'undefined' && MUS.ctx && MUS.on; }
Object.assign(SFX, {
  shot: () => { if (!sdOk() || !sfxOk('shot', 90)) return; const t = MUS.ctx.currentTime; mNoise(MUS.bus, t, 0.12, {type: 'highpass', f: 1500, gain: 0.22}); mTimp(MUS.bus, t, 0.12); },
  pain: zone => { if (!sdOk() || !sfxOk('pain', 350)) return; const t = MUS.ctx.currentTime, P = {head: [330, 190, 0.35], torso: [170, 105, 0.5], arm: [270, 170, 0.3], leg: [240, 140, 0.45]}[zone] || [200, 120, 0.4];
    mOsc(MUS.bus, P[0], t, P[2], {type: 'sawtooth', lp: zone === 'torso' ? 700 : 1400, att: 0.03, rel: 0.12, gain: 0.07, vib: 25}); mOsc(MUS.bus, P[1], t + P[2] * 0.5, P[2] * 0.6, {type: 'sawtooth', lp: 600, att: 0.04, rel: 0.15, gain: 0.05});
    mNoise(MUS.bus, t, 0.25, {type: 'bandpass', f: 600, gain: zone === 'torso' ? 0.12 : 0.05}); },
  ring: (dur = 2.2) => { if (!sdOk() || !sfxOk('ring', 1500)) return; const c = MUS.ctx, t = c.currentTime;
    mOsc(MUS.bus, 5200, t, dur, {type: 'sine', lp: 8000, att: 0.05, rel: Math.min(1.5, dur * 0.7), gain: 0.035});
    if (MUS.master) { MUS.master.gain.cancelScheduledValues(t); MUS.master.gain.setValueAtTime(MUS.master.gain.value, t); MUS.master.gain.linearRampToValueAtTime(MUS.vol * 0.35, t + 0.08); MUS.master.gain.linearRampToValueAtTime(MUS.vol, t + dur + 0.6); } },    // amortigua el mundo y lo devuelve
  death: k => { if (!sdOk()) return; const t = MUS.ctx.currentTime;
    if (k === 'bayoneta') { mNoise(MUS.bus, t, 0.7, {type: 'lowpass', f: 500, gain: 0.16}); mOsc(MUS.bus, 150, t, 0.7, {type: 'sawtooth', lp: 500, att: 0.05, rel: 0.4, gain: 0.07, vib: 40}); }
    else if (k === 'sable') { mNoise(MUS.bus, t, 0.18, {type: 'highpass', f: 3000, gain: 0.14}); mTimp(MUS.bus, t + 0.15, 0.18); }
    else if (k === 'metralla') { mNoise(MUS.bus, t, 0.9, {type: 'lowpass', f: 380, gain: 0.3}); mTimp(MUS.bus, t, 0.3); }
    else if (k === 'sangrado') { mOsc(MUS.bus, 120, t, 1.4, {type: 'sine', lp: 400, att: 0.4, rel: 0.8, gain: 0.05, vib: 20}); }
    else { mTimp(MUS.bus, t, 0.2); mNoise(MUS.bus, t, 0.25, {type: 'lowpass', f: 700, gain: 0.12}); } }
});
const _sdWound = balWound;
balWound = function (c, brg, tU) {
  const r = _sdWound(c, brg, tU); try { SFX.pain(c.hurtZone); if (c.hurtZone === 'head') SFX.ring(1.8); } catch (e) { } return r;
};
const _sdBlast = spBlast;
spBlast = function (S, V, c, x, z, o) {
  _sdBlast(S, V, c, x, z, o); try { const p = SOLD.ctrl; if (p && !p.dead && p !== c && Math.hypot(p.x - x, p.z - z) < 14) SFX.ring(2.6); } catch (e) { }
};
const _sdDied = zdDied;
zdDied = function (S, V, c, tU) { _sdDied(S, V, c, tU); try { SFX.death((c.cause && c.cause.k) || (c.bleed > 0.01 ? 'sangrado' : 'metralla')); } catch (e) { } };
