/* ===== CLIMA Y HORA DEL DÍA EN EL MODO BATALLA =====
   · Menú: «Hora» (auto, alba, mañana, mediodía, tarde, ocaso, noche) y «Clima» (auto, despejado, lluvia, niebla, nieve). Los escenarios históricos traen su hora/clima.
   · El reloj de la batalla arranca a la hora elegida y avanza con el tiempo simulado (1 h cada 90 s simulados), cruzando el ocaso y la noche.
   · Luz: de noche el sol se apaga y queda una luna azulada; alba y ocaso son naranjas; la niebla cierra la visibilidad (cielo gris, niebla a ~650 u); la nieve blanquea el cielo.
   · Jugabilidad: de noche la vista de los bloques baja a ×0,55 y los fogonazos de las descargas iluminan el campo (luz puntual). La lluvia ya moja la pólvora (soldado_extra.js).
   Límite: la nieve no tiene copos 3D; se nota en el cielo, la niebla y el barro. */
const CLH = {hr: [['auto', 'Auto'], [5.5, '🌅 Alba'], [9, '☀️ Mañana'], [12, '🌞 Mediodía'], [15.5, '🌤️ Tarde'], [18.6, '🌇 Ocaso'], [22, '🌙 Noche']], wx: [['auto', 'Auto'], ['clear', '☀️ Despejado'], ['rain', '🌧️ Lluvia'], ['fog', '🌫️ Niebla'], ['snow', '❄️ Nieve']],
  hist: {austerlitz: [7, 'fog'], waterloo: [11.5, 'rain'], borodino: [6, 'clear'], gettysburg: [9, 'clear'], stalingrado: [7, 'snow'], normandia: [5.5, 'clear'], verdun: [7, 'fog'], kursk: [4.5, 'clear'], ardenas: [6, 'snow'],
    alamein: [21.5, 'clear'], caporetto: [2, 'rain'], passchendaele: [8, 'rain'], inkerman: [6, 'fog'], sedan: [5, 'fog'], mukden: [7, 'snow'], plevna: [7, 'fog'], marne: [6, 'clear'], isandlwana: [11, 'clear'], leipzig: [10, 'rain'], fredericksburg: [7, 'fog'], tannenberg: [8, 'clear']}};
const _clhRender = bmRender;
bmRender = function () {
  _clhRender(); const cols = document.querySelector('#bmov .bm-cols'); if (!cols) return; const c = BM.cfg, ch = (k, M, cur) => `<div class="seg">${M.map(([v, n]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-act="bmclh" data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
  cols.insertAdjacentHTML('beforeend', `<div class="bm-f"><small>Hora del día</small>${ch('hr', CLH.hr, c.hr === undefined ? 'auto' : c.hr)}</div><div class="bm-f"><small>Clima</small>${ch('wx', CLH.wx, c.wx || 'auto')}</div>`);
};
ACT.bmclh = d => { BM.cfg[d.k] = d.v === 'auto' ? 'auto' : d.k === 'hr' ? +d.v : d.v; bmRender(); };
const _clhEsc = ACT.bmesc;
ACT.bmesc = function (d) { _clhEsc(d); const h = CLH.hist[d.id]; BM.cfg.hr = h ? h[0] : 'auto'; BM.cfg.wx = h ? h[1] : 'auto'; bmRender(); };
const _clhCreate = bmCreate;
bmCreate = function (cfg) {
  const r = _clhCreate(cfg); if (!r.ok) return r; const b = r.b;
  if (typeof cfg.hr === 'number') b.hr0 = cfg.hr;
  if (cfg.wx && cfg.wx !== 'auto') b.wx = {k: cfg.wx, wind: (Math.random() - 0.5) * 2, frost: false, autumn: false};
  return r;
};
const _clhHour = bvHour;
bvHour = function (V) { const b = V._clhB || (V._clhB = G.battles.find(x => x.id === V.id) || {}); if (typeof b.hr0 !== 'number') return _clhHour(V); return (b.hr0 + (V.t || 0) / 90) % 24; };
const clhSun = h => Math.sin(Math.PI * (h - 6) / 12);          // altura del sol: 1 mediodía, 0 al alba/ocaso, <0 noche
function clhLight(S, V) {
  const h = V.hour || 12, wx = (V._clhB && V._clhB.wx && V._clhB.wx.k) || '', sh = clhSun(h), night = h < 5.6 || h > 19.6 || wx === 'fog' || wx === 'snow'; if (!night) return;
  const dk = clamp((sh + 0.12) / 0.4, 0, 1), nt = 1 - dk, wm = clamp(1 - Math.abs(sh) / 0.3, 0, 1) * dk;               // dk: luz de día; wm: tinte naranja
  const sky = S.sky.setRGB(0.66, 0.75, 0.81).lerp(_b3c.setRGB(0.85, 0.5, 0.32), wm * 0.7).lerp(_b3c.setRGB(0.025, 0.04, 0.09), nt);
  if (wx === 'fog') sky.lerp(_b3c.setRGB(0.6, 0.62, 0.64), 0.7 * dk).multiplyScalar(0.55 + 0.45 * dk); else if (wx === 'snow') sky.lerp(_b3c.setRGB(0.82, 0.85, 0.9), 0.6 * dk);
  S.scene.background.copy(sky); S.scene.fog.color.copy(sky);
  const ang = Math.PI * (h % 12) / 12; S.sun.position.set(-Math.cos(ang) * 700, Math.max(0.15, Math.sin(ang)) * 800 + 120, -350);
  S.sun.color.setRGB(1, 0.94 - 0.35 * wm, 0.85 - 0.6 * wm).lerp(_b3c.setRGB(0.5, 0.62, 1), nt);
  const fogK = wx === 'fog' ? 0.55 : wx === 'snow' ? 0.8 : 1;
  S.sun.intensity = (0.88 * dk + 0.16 * nt) * fogK; S.amb.intensity = 0.62 * (0.32 + 0.68 * dk) * (wx === 'fog' ? 1.05 : 1); S.hemi.intensity = 0.34 * (0.25 + 0.75 * dk);
  if (wx === 'fog') { S.scene.fog.near = 30; S.scene.fog.far = 650; } else if (wx === 'snow') { S.scene.fog.near = 250; S.scene.fog.far = 1500; } else if (nt > 0.3) { S.scene.fog.near = 400; S.scene.fog.far = 1700; }
  if (S.fxFog) { S.fxFog[0] = S.scene.fog.near; S.fxFog[1] = S.scene.fog.far; }
}
function clhFlashes(S, V) {
  const h = V.hour || 12; if (clhSun(h) > 0.05 || !V.parts) return;
  for (const p of V.parts) if (p.k === 'flash' && !p._nf && p.age < 0.1) { p._nf = 1; fxFlash(p.x, b3H(S.tf, p.x, p.y) + 1.8, p.y, p.big ? 0.4 : 0.16); }
}
const _clhFrame = b3Frame;
b3Frame = function (V, b, g, lines, all) { if (!V._clhB) V._clhB = b; const r = _clhFrame(V, b, g, lines, all); try { const S = B3.S; if (B3.active && S && S.bid === V.id && S.sun) clhFlashes(S, V); } catch (e) { if (!CLH.err) { CLH.err = 1; console.warn('clima', e); } } return r; };
const _clhSight = bvSightRange;
bvSightRange = function (V, b) { const h = V.hour || 12; return _clhSight(V, b) * (clhSun(h) < -0.1 ? 0.55 : clhSun(h) < 0.1 ? 0.8 : 1) * (b && b.wx && b.wx.k === 'fog' ? 0.7 : 1); };
