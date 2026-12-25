/* ===== FUERTE V2 (FV2): fortaleza grande con adarve, escaleras, habitaciones y guarnición real =====
   Sustituye al fuerte antiguo (4 muros macizos). Medidas: 150 × 110 u (≈ 90 × 66 m) sobre una plataforma plana.
   · MUROS DE CORTINA de 4 u de grosor con ADARVE (camino de ronda a +5 u) caminable, parapeto exterior con merlones y 4 torres de esquina. Las escaleras (8 tramos de
     piedra) son la única forma de subir; el adarve se rompe donde el muro cae. La puerta es un portón de madera con arco de piedra.
   · PATIO: cuartel mayor de 4 habitaciones con puertas, ventanas y tabiques; 2 cuartuchos de guardia junto a la puerta con ventanas sobre el pasillo de entrada; 2 barracones;
     polvorín de muros gruesos; cobertizos; pozo; cajas y barriles. Las paredes interiores paran las balas: dentro se pelea en espacios cerrados (puertas, esquinas, ventanas).
   · EXPLOSIVOS: cualquier tramo de muro, la puerta o un tabique interior se puede volar con un petardo/carga de zapador (jugador: P junto al muro; IA: los zapadores del atacante
     colocan la carga en la puerta tras unos segundos de asalto). Los tramos volados dejan escombros y brecha.
   · GUARNICIÓN: cada soldado del bloque que defiende el fuerte recibe un PUESTO: en el adarve (sube por la escalera y dispara tras el parapeto, agachándose a cubierto entre
     disparos), en una ventana interior (dispara desde el interior), de centinela en la puerta o de ronda en el patio. Si entra el enemigo en el patio, los de abajo contraatacan a la
     bayoneta mientras los del adarve siguen disparando desde arriba. */
const FV = {on: true, WALK: 5.0, TH: 4, PAR: 1.6, RH: 4.6, n: 0};
FORT_KINDS.fort.w = 150; FORT_KINDS.fort.h = 110; FORT_KINDS.fort.desc = 'Fortaleza permanente: muros con adarve y escaleras, patio con cuartel, barracones y polvorín; gran defensa y cañones.';
// ---- terreno: el fuerte se asienta sobre una plataforma plana ----
const _tacAddFortFV = tacAddFort;
tacAddFort = function (b, side, kind, x, y, rot) { const f = _tacAddFortFV.apply(this, arguments); if (f && f.kind === 'fort') { try { fvFlat(b, f); } catch (e) { console.warn('fv', e); } } return f; };
function fvFlat(b, f) { const tf = battleTerrain(b); if (!tf || f._gy !== undefined) return; [tf.forests, tf.orchards].forEach(L => { if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const q = L[i], dx = Math.max(0, Math.abs(q.x - f.x) - f.w / 2), dz = Math.max(0, Math.abs(q.y - f.y) - f.h / 2); if (Math.hypot(dx, dz) < (q.r || 20) * 0.5) L.splice(i, 1); } });
  f._gy = b3PlatAdd(tf, f.x, f.y, f.w + 14, f.h + 14, 0, 16); if (!tf.fz) tf.fz = []; if (!tf.fz.includes(f)) tf.fz.push(f); }
// ---- altura del adarve y de las escaleras (suelo caminable por encima de la plataforma) ----
const _b3HFV = b3H;
b3H = function (tf, x, z) {
  const h = _b3HFV(tf, x, z), L = tf.fz; if (!L) return h;
  for (let k = 0; k < L.length; k++) { const f = L[k], v = f._fv; if (!v || f.hp <= 0 || Math.abs(x - f.x) > f.w / 2 + 10 || Math.abs(z - f.y) > f.h / 2 + 10) continue;
    for (const w of v.walks) if (x >= w.x0 && x <= w.x1 && z >= w.z0 && z <= w.z1) return Math.max(h, w.y);
    for (const s of v.stairs) if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) { const t = (s.ax === 'x' ? x : z) - s.p0, u = Math.min(1, Math.max(0, t / (s.p1 - s.p0))); return Math.max(h, s.y0 + (s.y1 - s.y0) * u); } }
  return h;
};
// ---- construcción ----
const _fzBuildFV = fzBuild;
fzBuild = function (S, b, f) { if (!FV.on || f.kind !== 'fort') { if (f._fv) f._fv = null; return _fzBuildFV(S, b, f); } return fvBuild(S, b, f); };
function fvBuild(S, b, f) {
  if (f._gy === undefined) { fvFlat(b, f); try { b3PlatRefresh(S); } catch (e) { } if (f._gy === undefined) f._gy = b3H(S.tf, f.x, f.y); }
  const boxes = [], cyls = [], cones = [], obs = [], dead = f.hp <= 0, r = clamp(f.hp / f.hpMax, 0, 1), dir = f.side === 'A' ? 1 : -1, W = f.w, H = f.h, X = f.x, Z = f.y, g0 = f._gy, WK = FV.WALK, TH = FV.TH, PAR = FV.PAR, RH = FV.RH;
  const era = typeof t3Era === 'function' ? t3Era() : 'C', hashf = k => hash2(f.id * 17 + 3, k, 91);
  const C = {stone: 0x9a8c72, stone2: 0x867a62, stone3: 0xa89c82, earth: 0x7a6342, dirt: 0x8a7752, wood: 0x5a4028, wood2: 0x7a5a38, roof: 0x7a3d2a, roof2: 0x6a3322, dark: 0x2f2820, iron: 0x3a3a3c, rubble: 0x4a4034, plank: 0x6e5636, plaster: 0xbfb49a, hay: 0xa8905a};
  const WX = a => X + dir * a, WZ = c => Z + c, box = (cx, by, cz, sx, sy, sz, col) => { [by, sy] = fzSkirt(S, cx, by, cz, sx, sy, sz); boxes.push({p: [cx, by + sy / 2, cz], s: [sx, sy, sz], c: col}); }, cyl = (cx, by, cz, rad, hh, col, roll, yaw) => cyls.push({p: [cx, by + (roll ? rad : hh / 2), cz], s: [rad, hh, rad], c: col, roll: !!roll, yaw: yaw || 0}), cone = (cx, by, cz, rad, hh, col) => cones.push({p: [cx, by + hh / 2, cz], s: [rad, hh, rad], c: col});
  const bl = (a0, a1, c0, c1, y0, y1, col) => { if (y1 - y0 < 0.01) return; const xa = WX(a0), xb = WX(a1), za = WZ(c0), zb = WZ(c1); box((xa + xb) / 2, y0, (za + zb) / 2, Math.abs(xb - xa), y1 - y0, Math.abs(zb - za), col); };
  const ol = (a0, a1, c0, c1, gy, h, kind, ex) => { const xa = WX(a0), xb = WX(a1), za = WZ(c0), zb = WZ(c1), o = Object.assign({x: (xa + xb) / 2, z: (za + zb) / 2, yaw: 0, hw: Math.abs(xb - xa) / 2, hd: Math.abs(zb - za) / 2, h, kind, fort: f.id, fortRect: {x: X, z: Z, w: W, h: H, gy0: g0}, gy, cs: 1, sn: 0, occ: 0, pass: false, soft: 0, nocov: false}, ex || {}); if (o.kind === 'escalera') o.elev = 1; obs.push(o); return o; };
  const wr = (a0, a1, c0, c1) => { const xa = WX(a0), xb = WX(a1); return {x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0: Math.min(WZ(c0), WZ(c1)), z1: Math.max(WZ(c0), WZ(c1))}; };
  const v = {walks: [], stairs: [], posts: [], seq: [], flights: [], rooms: [], rects: []}; f._gaps = []; f._fp = {x: WX(2), z: WZ(0)};
  const secs = [];                                  // cada tramo de muro / tabique: {id, cat:'cur'|'int', ...}
  // ----- 1. muros de cortina por tramos -----
  const walls = [{k: 'F', ax: 'c', n: 13, a0: W / 2 - TH / 2, a1: W / 2 + TH / 2, t0: -(H / 2 + 2 - 12), t1: H / 2 + 2 - 12, out: 1}, {k: 'B', ax: 'c', n: 13, a0: -W / 2 - TH / 2, a1: -W / 2 + TH / 2, t0: -(H / 2 + 2 - 12), t1: H / 2 + 2 - 12, out: -1},
    {k: 'R', ax: 'a', n: 19, c0: H / 2 - TH / 2, c1: H / 2 + TH / 2, t0: -(W / 2 + 2 - 12), t1: W / 2 + 2 - 12, out: 1}, {k: 'L', ax: 'a', n: 19, c0: -H / 2 - TH / 2, c1: -H / 2 + TH / 2, t0: -(W / 2 + 2 - 12), t1: W / 2 + 2 - 12, out: -1}];
  walls.forEach(w => { const sl = (w.t1 - w.t0) / w.n; for (let i = 0; i < w.n; i++) { const t0 = w.t0 + i * sl, t1 = t0 + sl, s = {id: secs.length, cat: 'cur', k: w.k, ax: w.ax, out: w.out, gate: w.k === 'F' && i === (w.n - 1) / 2, front: w.k === 'F', len: sl, i};
    if (w.ax === 'c') { s.a0 = w.a0; s.a1 = w.a1; s.c0 = t0; s.c1 = t1; } else { s.c0 = w.c0; s.c1 = w.c1; s.a0 = t0; s.a1 = t1; } s.ca = (s.a0 + s.a1) / 2; s.cc = (s.c0 + s.c1) / 2; secs.push(s); } });
  // ----- 2. tabiques y paredes de habitaciones -----
  const roofs = [], ints = [];
  const line = (ax, fixed, t0, t1, th, hh, open, col, kindW) => {         // pared recta con puertas y ventanas; ax 'a': recorre a con c fijo
    const op = open.slice().sort((p, q) => p.t - q.t); let cur = t0; const piece = (p0, p1, type, win) => { const n = Math.max(1, Math.ceil((p1 - p0) / 6.5)), sl = (p1 - p0) / n; for (let i = 0; i < n; i++) { const q0 = p0 + i * sl, q1 = q0 + sl, s = {id: secs.length, cat: 'int', type, hh: type === 'win' ? 1.1 : hh, full: hh, col, ax, len: sl, kindW: kindW || 'sala'};
      if (ax === 'a') { s.a0 = q0; s.a1 = q1; s.c0 = fixed - th / 2; s.c1 = fixed + th / 2; } else { s.c0 = q0; s.c1 = q1; s.a0 = fixed - th / 2; s.a1 = fixed + th / 2; } s.ca = (s.a0 + s.a1) / 2; s.cc = (s.c0 + s.c1) / 2; if (win) s.win = win; secs.push(s); } };
    op.forEach(o => { if (o.t - o.w / 2 > cur + 0.01) piece(cur, o.t - o.w / 2, 'solid'); if (o.type === 'win') piece(o.t - o.w / 2, o.t + o.w / 2, 'win', o); else ints.push({ax, fixed, th, t: o.t, w: o.w, hh}); cur = o.t + o.w / 2; });
    if (t1 > cur + 0.01) piece(cur, t1, 'solid');
  };
  const building = (name, a0, a1, c0, c1, th, hh, opts) => {        // 4 paredes exteriores + roof; opts: {p:[[ax,fixed,openings]...], front:[], back:[], left:[], right:[], roofCol}
    const o = opts || {}, R = {name, a0, a1, c0, c1}; v.rooms.push(R); v.rects.push([a0 - 0.3, a1 + 0.3, c0 - 0.3, c1 + 0.3]);
    line('c', a1 - th / 2, c0, c1, th, hh, o.front || [], C.stone2); line('c', a0 + th / 2, c0, c1, th, hh, o.back || [], C.stone2);
    line('a', c1 - th / 2, a0 + th, a1 - th, th, hh, o.right || [], C.stone2); line('a', c0 + th / 2, a0 + th, a1 - th, th, hh, o.left || [], C.stone2);
    (o.parts || []).forEach(p => line(p[0], p[1], p[2], p[3], 0.8, hh, p[4], C.plaster, 'sala'));
    roofs.push({a0: a0 - 0.7, a1: a1 + 0.7, c0: c0 - 0.7, c1: c1 + 0.7, hh, col: o.roofCol || C.roof}); return R;
  };
  const door = (t, w) => ({t, w: w || 2.6, type: 'door'}), win = (t, w, face) => ({t, w: w || 3, type: 'win', face});
  // cuartel mayor 40 × 32 (a −48…−8, c −16…16): 4 habitaciones
  building('cuartel', -48, -8, -16, 16, 1.2, RH, {front: [door(-8), door(8), win(-13.5), win(13.5)], back: [door(-8), door(8), win(-13.5), win(13.5)], left: [win(-42), win(-33), win(-23), win(-14)], right: [win(-42), win(-33), win(-23), win(-14)],
    parts: [['c', -28, -16, 16, [door(-8), door(8)]], ['a', 0, -48, -8, [door(-38), door(-18), door(-28.0 + 20)]]]});
  // cuartuchos de guardia junto a la puerta (a 52…66): ventanas hacia el pasillo de entrada
  building('guardia_n', 52, 66, 8, 24, 1.0, RH, {back: [door(16)], left: [win(59, 3.2), win(55, 1.4)], right: [win(59, 3)], front: [win(16, 3)]});
  building('guardia_s', 52, 66, -24, -8, 1.0, RH, {back: [door(-16)], right: [win(59, 3.2), win(55, 1.4)], left: [win(59, 3)], front: [win(-16, 3)]});
  // barracones (a 8…38) a ambos lados
  building('barracon_n', 8, 38, 34, 48, 1.0, RH, {left: [door(16), door(30), win(23, 3), win(11.5, 2.4), win(34.5, 2.4)], right: [win(14, 3), win(23, 3), win(32, 3)], parts: [['c', 23, 34, 48, [door(41)]]]});
  building('barracon_s', 8, 38, -48, -34, 1.0, RH, {right: [door(16), door(30), win(23, 3), win(11.5, 2.4), win(34.5, 2.4)], left: [win(14, 3), win(23, 3), win(32, 3)], parts: [['c', 23, -48, -34, [door(-41)]]]});
  // polvorín (a −67…−52, c 26…42): muros gruesos, una puerta, sin ventanas
  building('polvorin', -67, -52, 26, 42, 1.6, 4.2, {front: [door(34)], roofCol: C.roof2});
  // ----- 3. torres, escaleras, adarve -----
  const towers = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([p, q]) => ({a0: p > 0 ? W / 2 + 2 - 12 : -W / 2 - 2, a1: p > 0 ? W / 2 + 2 : -W / 2 - 2 + 12, c0: q > 0 ? H / 2 + 2 - 12 : -H / 2 - 2, c1: q > 0 ? H / 2 + 2 : -H / 2 - 2 + 12, p, q}));
  const FL = [['R', 48, 34.5, 'a'], ['R', -34.5 + 0, -48, 'a'], ['L', 48, 34.5, 'a'], ['L', -34.5, -48, 'a'], ['F', 22, 35.5, 'c'], ['F', -22, -35.5, 'c'], ['B', 22, 35.5, 'c'], ['B', -22, -35.5, 'c']];
  const flights = FL.map(([k, lo, hi, ax]) => { const sg = Math.sign(hi - lo), RUN = 13.5, land = 1.5; let W0, W1, fixed0, fixed1; const wd = 3.2;
    if (ax === 'a') { const c0 = k === 'R' ? H / 2 - TH / 2 - wd : -H / 2 + TH / 2, c1 = c0 + wd; return {k, ax, lo, hi, sg, a0: Math.min(lo, hi), a1: Math.max(lo, hi), c0, c1, ramp: [lo, lo + sg * RUN], land: [lo + sg * RUN, lo + sg * (RUN + land)], face: k === 'R' ? c0 : c1}; }
    const a0 = k === 'F' ? W / 2 - TH / 2 - wd : -W / 2 + TH / 2, a1 = a0 + wd; return {k, ax, lo, hi, sg, c0: Math.min(lo, hi), c1: Math.max(lo, hi), a0, a1, ramp: [lo, lo + sg * RUN], land: [lo + sg * RUN, lo + sg * (RUN + land)], face: k === 'F' ? a0 : a1}; });
  v.flights = flights;
  // ----- 4. escombros / daño: tramos volados -----
  const order = secs.filter(s => s.cat === 'cur').sort((p, q) => ((p.front ? 0 : 0.7) + (p.gate ? -2 : 0) + hashf(p.id) * 1.7) - ((q.front ? 0 : 0.7) + (q.gate ? -2 : 0) + hashf(q.id) * 1.7));
  const nCur = order.length, nRem = dead ? nCur : Math.min(nCur, Math.round((1 - r) * nCur * 0.2 + (r < 0.5 ? 1 : 0)));
  const gone = new Set(order.slice(0, nRem).map(s => s.id)); (f._gone || []).forEach(i => gone.add(i)); if (dead) secs.forEach(s => gone.add(s.id));
  const rub = (cx, cz, n, sp) => { for (let k = 0; k < n; k++) box(cx + (hashf(cx * 7 + k) - 0.5) * sp, g0 - 0.3, cz + (hashf(cz * 3 + k + 9) - 0.5) * sp, 1.2 + hashf(k + 3) * 1.4, 0.5 + hashf(k + 5) * 0.9, 1.1 + hashf(k) * 1.2, C.rubble); };
  // pisos de habitación (visuales)
  v.rooms.forEach(R => bl(R.a0 + 0.1, R.a1 - 0.1, R.c0 + 0.1, R.c1 - 0.1, g0 + 0.015, g0 + 0.05, C.plank));
  v.rooms.forEach(R => v.walks.push(Object.assign(wr(R.a0 + 0.1, R.a1 - 0.1, R.c0 + 0.1, R.c1 - 0.1), {y: g0 + 0.05, sec: -2, k: 'piso'})));
  // patio
  bl(-W / 2 + 2, W / 2 - 2, -H / 2 + 2, H / 2 - 2, g0 - 0.08, g0 - 0.03, C.dirt);
  // ----- 5. dibujo y colliders de los tramos -----
  secs.forEach(s => {
    const gn = gone.has(s.id);
    if (s.cat === 'cur') {
      if (gn) { f._gaps.push({x: WX(s.ca), z: WZ(s.cc), gate: !!s.gate}); rub(WX(s.ca), WZ(s.cc), 4, s.len * 0.8); return; }
      if (s.gate) { const horiz = false; if (f._open) { bl(s.a0 - 2.8, s.a0 + 1.2, s.c0, s.c0 + 0.45, g0, g0 + 4.4, C.wood); bl(s.a0 - 2.8, s.a0 + 1.2, s.c1 - 0.45, s.c1, g0, g0 + 4.4, C.wood); } else bl(s.a0 + 1.2, s.a0 + 1.7, s.c0, s.c1, g0, g0 + 4.4, C.wood); ol(s.a0 + 1.2, s.a0 + 1.7, s.c0, s.c1, g0, 4.2, 'puerta', {secId: s.id, pass: !!f._open}); bl(s.a0, s.a1, s.c0, s.c1, g0 + 4.4, g0 + WK + 1.2, C.stone3);
        ol(s.a0, s.a1, s.c0, s.c1, g0 + 4.4, WK + 1.2 - 4.4, 'muro_fuerte', {pass: true, elev: 1, secId: s.id}); bl(s.a0, s.a1, s.c0 - 0.5, s.c0, g0, g0 + 4.4, C.stone); bl(s.a0, s.a1, s.c1, s.c1 + 0.5, g0, g0 + 4.4, C.stone); return; }
      // cuerpo + parapeto con merlones; el adarve es la cara superior del cuerpo
      const o = s.out, inner = o > 0 ? [s.ax === 'c' ? s.a0 : s.c0] : [s.ax === 'c' ? s.a1 : s.c1];
      bl(s.a0, s.a1, s.c0, s.c1, g0 - 0.5, g0 + WK, s.col || C.stone);
      let pa0 = s.a0, pa1 = s.a1, pc0 = s.c0, pc1 = s.c1;                                                    // franja del parapeto (exterior) y del adarve (interior)
      let wa0 = s.a0, wa1 = s.a1, wc0 = s.c0, wc1 = s.c1;
      if (s.ax === 'c') { if (o > 0) { pa0 = s.a1 - PAR; wa1 = s.a1 - PAR; } else { pa1 = s.a0 + PAR; wa0 = s.a0 + PAR; } } else { if (o > 0) { pc0 = s.c1 - PAR; wc1 = s.c1 - PAR; } else { pc1 = s.c0 + PAR; wc0 = s.c0 + PAR; } }
      bl(pa0, pa1, pc0, pc1, g0 + WK, g0 + WK + 1.3, C.stone);
      const nm = Math.max(2, Math.round(s.len / 2.4)); for (let k = 0; k < nm; k++) { const t = (k + 0.4) / nm, tt = (k + 0.4 + 0.45) / nm; if (s.ax === 'c') bl(pa0, pa1, s.c0 + s.len * t, s.c0 + s.len * tt, g0 + WK + 1.3, g0 + WK + 2.3, C.stone2); else bl(s.a0 + s.len * t, s.a0 + s.len * tt, pc0, pc1, g0 + WK + 1.3, g0 + WK + 2.3, C.stone2); }
      ol(s.a0, s.a1, s.c0, s.c1, g0, WK, 'muro_fuerte', {pass: true, elev: 1, secId: s.id});
      ol(pa0, pa1, pc0, pc1, g0 + WK, 1.5, 'parapeto', {elev: 1, secId: s.id});
      v.walks.push(Object.assign(wr(wa0, wa1, wc0, wc1), {y: g0 + WK, sec: s.id, k: s.k, ax: s.ax}));
      s._par = {a0: pa0, a1: pa1, c0: pc0, c1: pc1}; s._walk = {a0: wa0, a1: wa1, c0: wc0, c1: wc1};
      if (f._hit && f._hit[s.id] >= 0.4 && s.front) { for (let k = 0; k < 3; k++) bl(s.a1, s.a1 + 0.1, s.c0 + s.len * (0.2 + k * 0.3), s.c0 + s.len * (0.4 + k * 0.3), g0 + 1.2 + k * 1.6, g0 + 2.4 + k * 1.6, 0x3a3228); }
    } else {
      if (gn) { rub(WX(s.ca), WZ(s.cc), 2, s.len * 0.6); return; }
      const top = g0 + s.hh;
      bl(s.a0, s.a1, s.c0, s.c1, g0, top, s.col);
      if (s.type === 'win') { bl(s.a0 - 0.02, s.a1 + 0.02, s.c0 - 0.02, s.c1 + 0.02, g0 + 2.7, g0 + s.full, s.col); }
      ol(s.a0, s.a1, s.c0, s.c1, g0, s.hh, s.type === 'win' ? 'ventana' : s.kindW, {interior: 1, secId: s.id});
    }
  });
  // dinteles de puertas interiores (visuales) y marcos
  ints.forEach(d => { if (d.ax === 'a') bl(d.t - d.w / 2, d.t + d.w / 2, d.fixed - d.th / 2, d.fixed + d.th / 2, g0 + 2.9, g0 + d.hh, C.stone2); else bl(d.fixed - d.th / 2, d.fixed + d.th / 2, d.t - d.w / 2, d.t + d.w / 2, g0 + 2.9, g0 + d.hh, C.stone2); });
  // techos
  roofs.forEach(q => { bl(q.a0, q.a1, q.c0, q.c1, g0 + q.hh, g0 + q.hh + 0.45, q.col); bl(q.a0 + 1.5, q.a1 - 1.5, q.c0 + (q.c1 - q.c0) * 0.3, q.c1 - (q.c1 - q.c0) * 0.3, g0 + q.hh + 0.45, g0 + q.hh + 1.4, q.col); });
  // ----- 6. torres -----
  towers.forEach((t, i) => { const dead2 = dead, tcx = WX((t.a0 + t.a1) / 2), tcz = WZ((t.c0 + t.c1) / 2); cyl(tcx, g0 - 0.5, tcz, 6.6, WK + 3.9, C.stone); cyl(tcx, g0 + WK + 3.0, tcz, 7.0, 1.0, C.stone2);        // torres redondas (el colisionador sigue siendo el rectángulo)
    if (!dead2 || hashf(i + 40) < 0.5) cone(WX((t.a0 + t.a1) / 2), g0 + WK + 3.4, WZ((t.c0 + t.c1) / 2), 5.8, 4.4, C.roof);
    ol(t.a0, t.a1, t.c0, t.c1, g0, WK + 3.4, 'torre'); });
  // ----- 7. escaleras (cuerpo en peldaños, barandilla lateral, remate, hueco en el muro) -----
  flights.forEach((fl, fi) => {
    const N = 12, hr = WK / N, run = 13.5 / N, sg = fl.sg;
    for (let k = 0; k < N; k++) { const p0 = fl.lo + sg * run * k, p1 = fl.lo + sg * run * (k + 1), y1 = g0 + hr * (k + 1); if (fl.ax === 'a') bl(Math.min(p0, p1), Math.max(p0, p1), fl.c0, fl.c1, g0 - 0.1, y1, C.stone3); else bl(fl.a0, fl.a1, Math.min(p0, p1), Math.max(p0, p1), g0 - 0.1, y1, C.stone3); }
    const l0 = fl.land[0], l1 = fl.land[1]; if (fl.ax === 'a') bl(Math.min(l0, l1), Math.max(l0, l1), fl.c0, fl.c1, g0 - 0.1, g0 + WK, C.stone3); else bl(fl.a0, fl.a1, Math.min(l0, l1), Math.max(l0, l1), g0 - 0.1, g0 + WK, C.stone3);
    // altura caminable
    const rr = fl.ax === 'a' ? wr(Math.min(fl.ramp[0], fl.ramp[1]), Math.max(fl.ramp[0], fl.ramp[1]), fl.c0, fl.c1) : wr(fl.a0, fl.a1, Math.min(fl.ramp[0], fl.ramp[1]), Math.max(fl.ramp[0], fl.ramp[1]));
    const pw0 = fl.ax === 'a' ? WX(fl.ramp[0]) : WZ(fl.ramp[0]), pw1 = fl.ax === 'a' ? WX(fl.ramp[1]) : WZ(fl.ramp[1]);
    v.stairs.push(Object.assign(rr, {ax: fl.ax === 'a' ? 'x' : 'z', p0: pw0, p1: pw1, y0: g0, y1: g0 + WK, fi}));
    const lr = fl.ax === 'a' ? wr(Math.min(l0, l1), Math.max(l0, l1), fl.c0, fl.c1) : wr(fl.a0, fl.a1, Math.min(l0, l1), Math.max(l0, l1)); v.walks.push(Object.assign(lr, {y: g0 + WK, sec: -1, land: fi}));
    // barandilla en el lado del patio y remate al final de la plataforma
    const farC = fl.ax === 'a' ? (fl.k === 'R' ? fl.c0 : fl.c1) : (fl.k === 'F' ? fl.a0 : fl.a1), end = fl.land[1], p0 = Math.min(fl.lo - sg * 0.3, end + sg * 0.3), p1 = Math.max(fl.lo - sg * 0.3, end + sg * 0.3);
    if (fl.ax === 'a') { ol(p0, p1, farC - 0.2, farC + 0.2, g0, WK, 'escalera', {elev: 0}); ol(end + sg * 0.1 - 0.3, end + sg * 0.1 + 0.3, fl.c0, fl.c1, g0, WK, 'escalera'); } else { ol(farC - 0.2, farC + 0.2, p0, p1, g0, WK, 'escalera'); ol(fl.a0, fl.a1, end + sg * 0.1 - 0.3, end + sg * 0.1 + 0.3, g0, WK, 'escalera'); }
    v.rects.push(fl.ax === 'a' ? [Math.min(fl.lo, fl.land[1]) - 0.5, Math.max(fl.lo, fl.land[1]) + 0.5, fl.c0 - 0.2, fl.c1 + 0.2] : [fl.a0 - 0.2, fl.a1 + 0.2, Math.min(fl.lo, fl.land[1]) - 0.5, Math.max(fl.lo, fl.land[1]) + 0.5]);
    fl.cl = {x: fl.ax === 'a' ? WX(fl.lo - sg * 1.5) : WX((fl.a0 + fl.a1) / 2), z: fl.ax === 'a' ? WZ((fl.c0 + fl.c1) / 2) : WZ(fl.lo - sg * 1.5)}; fl.mid = {x: fl.ax === 'a' ? WX(fl.land[0] + sg * 0.3) : WX((fl.a0 + fl.a1) / 2), z: fl.ax === 'a' ? WZ((fl.c0 + fl.c1) / 2) : WZ(fl.land[0] + sg * 0.3)};
  });
  // cara interior del muro (impide trepar fuera de las escaleras): 1 pieza por tramo menos el hueco de la plataforma de cada escalera
  secs.filter(s => s.cat === 'cur' && !gone.has(s.id) && !s.gate).forEach(s => {
    let a0 = s.a0, a1 = s.a1, c0 = s.c0, c1 = s.c1, gaps = []; flights.forEach(fl => { if (fl.k !== s.k) return; const lo = Math.min(fl.land[0], fl.land[1]) - 0.2, hi = Math.max(fl.land[0], fl.land[1]) + 0.2; gaps.push([lo, hi]); });
    const inner = s.ax === 'c' ? (s.out > 0 ? [s.a0 - 0.15, s.a0 + 0.15] : [s.a1 - 0.15, s.a1 + 0.15]) : (s.out > 0 ? [s.c0 - 0.15, s.c0 + 0.15] : [s.c1 - 0.15, s.c1 + 0.15]);
    const T0 = s.ax === 'c' ? s.c0 : s.a0, T1 = s.ax === 'c' ? s.c1 : s.a1; let cur = T0; const seg = (u0, u1) => { if (u1 - u0 < 0.05) return; if (s.ax === 'c') ol(inner[0], inner[1], u0, u1, g0, WK, 'muro_fuerte', {secId: s.id, inner: 1, elev: 1}); else ol(u0, u1, inner[0], inner[1], g0, WK, 'muro_fuerte', {secId: s.id, inner: 1, elev: 1}); };
    gaps.filter(([lo, hi]) => hi > T0 && lo < T1).sort((p, q) => p[0] - q[0]).forEach(([lo, hi]) => { seg(cur, Math.max(cur, lo)); cur = Math.max(cur, hi); }); seg(cur, T1); });
  // ----- 8. foso, puente, pozo, cobertizos, cajas y barriles -----
  [[0, -H / 2 - 6, W + 14, 5], [0, H / 2 + 6, W + 14, 5], [dir * (W / 2 + 6), 0, 5, H + 14], [-dir * (W / 2 + 6), 0, 5, H + 14]].forEach(([ox, oz, sx, sz]) => box(X + ox, g0 - 0.45, Z + oz, sx, 0.45, sz, 0x4a3c28));
  if (!dead && !gone.has(secs.find(s => s.gate).id)) bl(W / 2 + 3.5, W / 2 + 9, -3.4, 3.4, g0 - 0.05, g0 + 0.25, C.wood2); if (!dead) v.walks.push(Object.assign(wr(W / 2 + 3.5, W / 2 + 9, -3.4, 3.4), {y: g0 + 0.25, sec: -3, k: 'puente'}));
  cyl(WX(20), g0, WZ(0), 1.7, 1.0, C.stone2); cyl(WX(20), g0 + 1.0, WZ(0), 1.2, 0.05, 0x1c2a33); ol(18.3, 21.7, -1.7, 1.7, g0, 1.0, 'pozo');
  for (let k = 0; k < 2; k++) { const c0 = k ? 22 : -46, c1 = k ? 46 : -22; [[-71, c0 + 0.5], [-71, c1 - 0.5], [-59.5, c0 + 0.5], [-59.5, c1 - 0.5]].forEach(([a, c]) => cyl(WX(a), g0, WZ(c), 0.25, 3.2, C.wood)); bl(-72.2, -58.4, c0, c1, g0 + 3.2, g0 + 3.55, C.hay); bl(-71.5, -59, c0 + 2, c0 + 5, g0, g0 + 1.0, C.hay); ol(-71.5, -59, c0 + 2, c0 + 5, g0, 1.0, 'caja', {soft: 0.6}); v.rects.push([-72.2, -58.4, c0, c1]); }
  const free = (a, c, m) => v.rects.every(q => !(a > q[0] - m && a < q[1] + m && c > q[2] - m && c < q[3] + m)) && !(Math.abs(c) < 10 && a > 44) && !(Math.abs(a - 20) < 5 && Math.abs(c) < 5) && !flights.some(fl => (fl.ax === 'a' ? a > Math.min(fl.a0, fl.a1) - 3 && a < Math.max(fl.a0, fl.a1) + 3 && (fl.k === 'R' ? c > 44 : c < -44) : (fl.k === 'F' ? a > 64 : a < -64) && c > Math.min(fl.c0, fl.c1) - 3 && c < Math.max(fl.c0, fl.c1) + 3));
  let placed = 0; for (let t = 0; t < 80 && placed < 16; t++) { const a = -66 + hashf(t * 3) * 132, c = -48 + hashf(t * 3 + 1) * 96; if (!free(a, c, 3)) continue; placed++; if (hashf(t * 3 + 2) < 0.5) { bl(a - 0.7, a + 0.7, c - 0.7, c + 0.7, g0, g0 + 1.3, C.wood2); ol(a - 0.7, a + 0.7, c - 0.7, c + 0.7, g0, 1.3, 'caja'); } else { cyl(WX(a), g0, WZ(c), 0.65, 1.4, C.wood); ol(a - 0.65, a + 0.65, c - 0.65, c + 0.65, g0, 1.4, 'caja'); } v.rects.push([a - 1, a + 1, c - 1, c + 1]); }
  // interior: mesa, catres y barriles de pólvora
  v.rooms.forEach(R => { const w = R.a1 - R.a0, hgt = R.c1 - R.c0; if (R.name === 'polvorin') { for (let k = 0; k < 6; k++) { const a = R.a0 + 2.5 + (k % 3) * 3.6, c = R.c0 + 3 + Math.floor(k / 3) * 5; cyl(WX(a), g0, WZ(c), 0.8, 1.4, 0x4a3320); ol(a - 0.8, a + 0.8, c - 0.8, c + 0.8, g0, 1.4, 'caja'); } return; }
    if (R.name === 'cuartel') { [[-38, -8], [-38, 8], [-18, -8], [-18, 8]].forEach(([a, c]) => { bl(a - 1.4, a + 1.4, c - 0.7, c + 0.7, g0, g0 + 0.8, C.wood2); }); bl(-30.5, -25.5, -2, 2, g0, g0 + 0.9, C.wood2); return; }
    for (let k = 0; k < 3; k++) { const a = R.a0 + 3 + k * (w - 6) / 2; bl(a - 1.2, a + 1.2, R.c0 + 1.2, R.c0 + 2.6, g0, g0 + 0.6, C.wood2); } });
  // ----- 9. puestos de la guarnición -----
  const posts = v.posts, wallsByK = {F: [], R: [], B: [], L: []};
  secs.filter(s => s.cat === 'cur' && !gone.has(s.id) && !s.gate && s._walk).forEach(s => { const wk = s._walk, n = Math.max(1, Math.floor(s.len / 3.4)); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; let a, c, yaw; if (s.ax === 'c') { a = (wk.a0 + wk.a1) / 2; c = s.c0 + s.len * u; yaw = s.out > 0 ? Math.PI / 2 * dir : -Math.PI / 2 * dir; } else { c = (wk.c0 + wk.c1) / 2; a = s.a0 + s.len * u; yaw = s.out > 0 ? 0 : Math.PI; }
    const p = {kind: 'muralla', x: WX(a), z: WZ(c), a, c, yaw: s.ax === 'c' ? (s.out * dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (s.out > 0 ? 0 : Math.PI), sec: s.id, k: s.k, y: g0 + WK, obs: null}; posts.push(p); wallsByK[s.k].push(p); } });
  const wins = []; secs.filter(s => s.cat === 'int' && s.type === 'win' && !gone.has(s.id)).forEach(s => { const R = v.rooms.find(q => s.a0 >= q.a0 - 0.01 && s.a1 <= q.a1 + 0.01 && s.c0 >= q.c0 - 0.01 && s.c1 <= q.c1 + 0.01); if (!R) return; let a = s.ca, c = s.cc, nx = 0, nz = 0; const inA = Math.abs(s.a1 - s.a0) < Math.abs(s.c1 - s.c0);   // ventana en pared a=cte (corre en c) o c=cte (corre en a)
    if (inA) { const out = s.ca > (R.a0 + R.a1) / 2 ? 1 : -1; a = s.ca - out * 1.0; nx = out; } else { const out = s.cc > (R.c0 + R.c1) / 2 ? 1 : -1; c = s.cc - out * 1.0; nz = out; }
    if (R.name === 'polvorin' || (R.name === 'cuartel' && a < -28)) return; wins.push({kind: 'ventana', x: WX(a), z: WZ(c), a, c, yaw: Math.atan2(nx * dir, nz), sec: s.id, y: g0, room: R.name, obs: null}); });
  const gatePosts = [{kind: 'puerta', a: 69, c: -4.8}, {kind: 'puerta', a: 69, c: 4.8}].map(p => Object.assign(p, {x: WX(p.a), z: WZ(p.c), yaw: Math.PI / 2 * dir, y: g0, sec: -1}));
  const patrol = []; for (let t = 0; t < 40 && patrol.length < 14; t++) { const a = -66 + hashf(t * 5 + 7) * 132, c = -48 + hashf(t * 5 + 8) * 96; if (free(a, c, 2.5) && !patrol.some(q => Math.hypot(q.a - a, q.c - c) < 7)) patrol.push({kind: 'patio', a, c, x: WX(a), z: WZ(c), yaw: hashf(t) * 6.28, y: g0, sec: -1}); }
  // orden de reparto: puertas, ventanas y adarve intercalados por muros
  const wl = ['F', 'R', 'B', 'L'].map(k => wallsByK[k]), seqW = []; for (let i = 0; ; i++) { let any = false; wl.forEach(L => { if (i < L.length) { seqW.push(L[i]); any = true; } }); if (!any) break; }
  const seq = []; gatePosts.forEach(p => seq.push(p)); let iw = 0, ii = 0, ip = 0; while (iw < seqW.length || ii < wins.length || ip < patrol.length) { for (let k = 0; k < 4 && iw < seqW.length; k++) seq.push(seqW[iw++]); if (ii < wins.length) seq.push(wins[ii++]); if (ip < patrol.length && (ip + 1) * 9 < seq.length) seq.push(patrol[ip++]); else if (iw >= seqW.length && ip < patrol.length) seq.push(patrol[ip++]); }
  seq.forEach((p, i) => p.idx = i); v.seq = seq; v.gate = secs.find(s => s.gate); v.secs = secs; v.dir = dir; v.g0 = g0; v.intr = 0; v.assign = new Map(); v.used = new Set(); v.towers = towers;
  v.doorA = {x: WX(-5), z: WZ(-8)};
  f._fv = v; (S.tf.fz || (S.tf.fz = [])).includes(f) || S.tf.fz.push(f);
  if (f._open && v.gate && !f._gaps.some(q => q.gate)) f._gaps.push({x: WX(v.gate.ca), z: WZ(v.gate.cc), gate: true, open: true});
  f._guardOpen = f._gaps.length > 0;
  return {boxes, cyls, cones, obs, secs: secs.length, gone: gone.size, dir, X, Z, W, H, r, dead};
}
// ---- explosivos: volar cualquier tramo ----
function fvBlow(S, V, f, x, z, owner, rad) {
  if (!f || f.hp <= 0) return 0; rad = rad || 7.5; f._gone = f._gone || []; let n = 0, g = null;
  (S.fortObs || []).forEach(o => { if (o.fort === f.id && o.secId !== undefined && o.secId >= 0 && Math.hypot(o.x - x, o.z - z) < rad && !f._gone.includes(o.secId)) { f._gone.push(o.secId); n++; } });
  f.hp = Math.max(1, f.hp - f.hpMax * (0.02 + 0.03 * Math.min(n, 4))); FV.n++;
  try { for (let i = 0; i < 14; i++) bvPart(V, {k: 'dust', x: x + (Math.random() - 0.5) * 8, y: z + (Math.random() - 0.5) * 8, life: 1.6}); for (let i = 0; i < 4; i++) bvPart(V, {k: 'smoke', x: x + (Math.random() - 0.5) * 5, y: z + (Math.random() - 0.5) * 5, life: 3.5, r: 6}); fxFlash(x, b3H(S.tf, x, z) + 1.5, z, 0.9); SFX && SFX.boom && SFX.boom(1); } catch (e) { }
  try { SR2.all.forEach((p, k) => { const d = Math.hypot(p.x - x, p.z - z); if (d < 6) srKillNPC(S, V, k, p, x, z, true); else if (d < 11 && Math.random() < 0.4) srKillNPC(S, V, k, p, x, z, false); }); } catch (e) { }
  try { SR2.sup.push({x, z, t: performance.now() / 1000, r: 16, side: owner === f.side ? (f.side === 'A' ? 'B' : 'A') : (f.side === 'A' ? 'B' : 'A')}); } catch (e) { }
  const b = typeof msBattle === 'function' ? G.battles.find(q => q.id === S.bid) : null; if (b) b3SigTouch(b); return n;
}
// jugador: el petardo vale para cualquier muro, la puerta o un tabique interior a menos de 9 u
msPetard = function (c, tU) {
  if (!MS.on || MS.done || !c.petard || MS.petT) return; const f = MS.f, S = B3.S; let best = null, bd = 1e9; (S.fortObs || []).forEach(o => { if (o.fort !== f.id || o.secId === undefined || o.secId < 0 || o.inner) return; const d = Math.hypot(o.x - c.x, o.z - c.z) - Math.max(o.hw, o.hd) * 0.5; if (d < bd) { bd = d; best = o; } });
  if (!best || bd > 8) { toast('💣', 'Acércate a un muro, a la puerta o a un tabique del fuerte (menos de 8 u) para colocar la carga.'); return; }
  c.petard--; MS.pet = {t1: tU + 6, x: best.x, z: best.z, id: best.secId}; MS.petT = tU; toast('💣', 'Carga colocada: la mecha dura 6 s. ¡Aléjate y ponte a cubierto!');
};
msPetardStep = function (S, V, c, tU) {
  const p = MS.pet; if (!p) return; if (tU < p.t1) { if (Math.random() < 0.3) fxFlash(p.x, b3H(S.tf, p.x, p.z) + 1.2, p.z, 0.05); return; }
  MS.pet = null; MS.petT = 0; const n = fvBlow(S, V, MS.f, p.x, p.z, MS.side); try { srExplode(S, V, c, {x: p.x, z: p.z, owner: 'me'}); } catch (e) { } toast('💥', n ? 'La carga abre el muro.' : 'La carga explota sin efecto.');
};
const _ctrlStartFV = ctrlStart;
ctrlStart = function () { _ctrlStartFV(); const c = SOLD.ctrl; if (c && MS.on && MS.f && MS.f.kind === 'fort') { c.petard = Math.max(c.petard || 0, 2); try { toast('💣', 'Llevas 2 cargas de zapador: P junto a cualquier muro, la puerta o un tabique del fuerte.'); } catch (e) { } } };
// IA: los zapadores del atacante vuelan la puerta tras unos segundos de asalto
const _tacAssaultStepFV = tacAssaultStep;
tacAssaultStep = function (V, b, all, step) {
  _tacAssaultStepFV(V, b, all, step);
  (b.forts || []).forEach(f => { if (f.kind !== 'fort' || f.hp <= 0) return;
    if (!f._assault) { f._sapT = 0; f._barT = 0; if (!f._barMan) f._bar = 0; if (f._fuse && !f._fuse.arm) f._fuse = null; return; }
    if (!f._bar && !f._open && (f._barT = (f._barT || 0) + step) > 4) { f._bar = 1; (b.log = b.log || []).push({k: 'flank', d: b.day, t: '🚪 La guarnición atranca la puerta con vigas y barriles: los zapadores tardarán más.'}); }       // puerta atrancada: la IA lo hace sola a los 4 s de asalto
    if (typeof MS !== 'undefined' && MS.on && MS.f === f) return;
    f._sapT = (f._sapT || 0) + step; const dir = f.side === 'A' ? 1 : -1, gx = f.x + dir * f.w / 2, gz = f.y;
    if (!f._fuse && f._sapT > (f._bar ? 34 : 22) && (f._gaps || []).length < 2) { f._fuse = {t: 0, x: gx, z: gz}; (b.log = b.log || []).push({k: 'flank', d: b.day, t: '💣 Los zapadores del atacante colocan una carga en la puerta del fuerte.'}); try { bvBanner(V, '💣 ¡Los zapadores colocan una carga en la puerta!', f.side === 'A' ? 'B' : 'A', ''); } catch (e) { } }
    if (f._fuse) { f._fuse.t += step; const S = B3.S; if (S && S.bid === b.id) { if (Math.random() < step * 3) fxFlash(f._fuse.x, b3H(S.tf, f._fuse.x, f._fuse.z) + 1.2, f._fuse.z, 0.05); }
      if (f._fuse.t > (f._bar ? 9 : 6)) { f._fuse = null; f._sapT = -25; if (S && S.bid === b.id && S.fortObs && S.fortObs.length) fvBlow(S, V, f, gx, gz, f.side === 'A' ? 'B' : 'A'); else { f.hp = Math.max(1, f.hp - f.hpMax * 0.14); f._gone = f._gone || []; } b3SigTouch(b); } } });
};
// ---- guarnición: puestos, ruta por las escaleras, cobertura y contraataque ----
const FVG = {t: 0};
const alertNow = v => v.intr > 0;
function fvFortOf(blk, tU) {
  if (blk._fvT !== undefined && tU - blk._fvT < 1.5) return blk._fvF; blk._fvT = tU; blk._fvF = null;
  const fid = blk.d && blk.d.cust && blk.d.cust.fort, S = B3.S; if (!fid || !S) return null; const f = (S.tf.fz || []).find(q => q.id === fid && q._fv && q.hp > 0 && q.side === blk.side); if (!f) return null;
  if (Math.abs(blk.x - f.x) > f.w / 2 + 40 || Math.abs(blk.y - f.y) > f.h / 2 + 40) return null; return (blk._fvF = f);
}
function fvPostFree(v, p) { return p.kind === 'muralla' ? v.walks.some(w => w.sec === p.sec) : true; }
function fvAssign(f, key, tU, sx, sz) {
  const v = f._fv; let A = v.assign.get(key); if (A) { A.t = tU; if (fvPostFree(v, A.p)) return A; v.used.delete(A.p.idx); v.assign.delete(key); A = null; }
  for (let i = 0; i < v.seq.length; i++) { const p = v.seq[i]; if (v.used.has(p.idx) || !fvPostFree(v, p)) continue; v.used.add(p.idx); A = {p, t: tU, route: fvRoute(f, p, sx, sz), k: 0, at: false, cov: -1}; v.assign.set(key, A); return A; }
  return null;
}
// rejilla de paso del patio (2,5 u): bloqueada por habitaciones, escaleras, cajas y muros
function fvGrid(f) {
  const v = f._fv; if (v.grid) return v.grid; const cs = 2.5, W = f.w, H = f.h, na = Math.ceil(W / cs), nc = Math.ceil(H / cs), occ = new Uint8Array(na * nc);
  for (let i = 0; i < na; i++) for (let j = 0; j < nc; j++) { const a = -W / 2 + (i + 0.5) * cs, c = -H / 2 + (j + 0.5) * cs; occ[j * na + i] = (Math.abs(a) > W / 2 - 3 || Math.abs(c) > H / 2 - 3 || v.rects.some(q => a > q[0] - 0.9 && a < q[1] + 0.9 && c > q[2] - 0.9 && c < q[3] + 0.9)) ? 1 : 0; }
  return (v.grid = {cs, na, nc, occ});
}
function fvLine(G, W, H, a0, c0, a1, c1) { const n = Math.ceil(Math.hypot(a1 - a0, c1 - c0) / 1.0); for (let k = 0; k <= n; k++) { const t = n ? k / n : 0, a = a0 + (a1 - a0) * t, c = c0 + (c1 - c0) * t, i = Math.floor((a + W / 2) / G.cs), j = Math.floor((c + H / 2) / G.cs); if (i < 0 || j < 0 || i >= G.na || j >= G.nc || G.occ[j * G.na + i]) return false; } return true; }
function fvPath(f, ax, cx, bx, cb) {          // A* sobre la rejilla del patio: devuelve puntos locales (a,c) de ax,cx a bx,cb
  const G = fvGrid(f), W = f.w, H = f.h, cs = G.cs, cell = (a, c) => [Math.max(0, Math.min(G.na - 1, Math.floor((a + W / 2) / cs))), Math.max(0, Math.min(G.nc - 1, Math.floor((c + H / 2) / cs)))];
  if (fvLine(G, W, H, ax, cx, bx, cb)) return [[bx, cb]];
  const [si, sj] = cell(ax, cx), [gi, gj] = cell(bx, cb), N = G.na * G.nc, g = new Float32Array(N).fill(1e9), par = new Int32Array(N).fill(-1), done = new Uint8Array(N), open = [si + sj * G.na]; g[open[0]] = 0;
  const hh = (i, j) => Math.hypot(i - gi, j - gj); let found = false, guard = 0;
  while (open.length && guard++ < 6000) { let bi = 0, bf = 1e9; for (let k = 0; k < open.length; k++) { const n = open[k], f2 = g[n] + hh(n % G.na, Math.floor(n / G.na)); if (f2 < bf) { bf = f2; bi = k; } } const n = open.splice(bi, 1)[0]; if (done[n]) continue; done[n] = 1; const i = n % G.na, j = Math.floor(n / G.na); if (i === gi && j === gj) { found = true; break; }
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= G.na || nj >= G.nc) continue; const m = ni + nj * G.na; if (done[m] || (G.occ[m] && !(ni === gi && nj === gj) && !(ni === si && nj === sj))) continue; if (di && dj && (G.occ[i + nj * G.na] || G.occ[ni + j * G.na])) continue; const ng = g[n] + (di && dj ? 1.414 : 1); if (ng < g[m]) { g[m] = ng; par[m] = n; open.push(m); } } }
  if (!found) return [[bx, cb]]; const pts = []; let n = gi + gj * G.na; while (n >= 0 && n !== si + sj * G.na) { pts.push([-W / 2 + (n % G.na + 0.5) * cs, -H / 2 + (Math.floor(n / G.na) + 0.5) * cs]); n = par[n]; } pts.reverse(); pts.push([bx, cb]);
  const out = []; let cur = [ax, cx], k = 0; while (k < pts.length) { let far = k; for (let m = pts.length - 1; m > k; m--) if (fvLine(G, W, H, cur[0], cur[1], pts[m][0], pts[m][1])) { far = m; break; } out.push(pts[far]); cur = pts[far]; k = far + 1; } return out;
}
function fvRoute(f, p, sx, sz) {
  const v = f._fv, dir = v.dir, WX = a => f.x + dir * a, WZ = c => f.y + c, la = (x) => (x - f.x) * dir, lc = (z) => z - f.y, R = []; let ca = la(sx), cc = lc(sz); const go = (a, c) => { fvPath(f, ca, cc, a, c).forEach(q => R.push({x: WX(q[0]), z: WZ(q[1])})); ca = a; cc = c; };
  if (p.kind === 'muralla') { const key = p.k === 'F' || p.k === 'B' ? p.c : p.a; const fl = v.flights.filter(q => q.k === p.k).sort((a, b) => Math.abs(key - (p.k === 'F' || p.k === 'B' ? (a.lo + a.land[0]) / 2 : (a.lo + a.land[0]) / 2)) - Math.abs(key - (p.k === 'F' || p.k === 'B' ? (b.lo + b.land[0]) / 2 : (b.lo + b.land[0]) / 2)))[0];
    if (fl) { go(la(fl.cl.x), lc(fl.cl.z)); R.push({x: fl.mid.x, z: fl.mid.z}); R.push(fl.ax === 'a' ? {x: fl.mid.x, z: p.z} : {x: p.x, z: fl.mid.z}); } }
  else if (p.kind === 'ventana') { const dr = fvRoomDoor(f, p); if (dr) { go(dr.out[0], dr.out[1]); R.push({x: WX(dr.in[0]), z: WZ(dr.in[1])}); } }
  else go(p.a, p.c);
  R.push({x: p.x, z: p.z}); return R;
}
function fvRoomDoor(f, p) {                  // puerta exterior por la que se entra a la habitación de la ventana p
  const rn = p.room, a = p.a, c = p.c, nr = (arr, t) => arr.reduce((b, q) => Math.abs(q - t) < Math.abs(b - t) ? q : b, arr[0]);
  if (rn === 'cuartel') { const sg = c > 0 ? 1 : -1; return {out: [-5, 8 * sg], in: [-11, 8 * sg]}; }
  if (rn === 'guardia_n') return {out: [49, 16], in: [54.5, 16]}; if (rn === 'guardia_s') return {out: [49, -16], in: [54.5, -16]};
  if (rn === 'barracon_n') { const d = nr([16, 30], a); return {out: [d, 31.5], in: [d, 35.5]}; } if (rn === 'barracon_s') { const d = nr([16, 30], a); return {out: [d, -31.5], in: [d, -35.5]}; } return null;
}
const _b3FreeFV = b3Free;
b3Free = function (blk, f, j, x, z, yaw, clip, tU, ca, h1, h2) {
  const o = _b3FreeFV.apply(this, arguments); if (!o || !FV.on) return o;
  const fort = fvFortOf(blk, tU); if (!fort) return o; const v = fort._fv, key = blk.id + ':' + f.i + ':' + j, s = NPC.get(key), S = B3.S; if (!s || !S) return o;
  if (v._it !== tU) { v._it = tU; let n = 0; const dirv = v.dir; SR2.all.forEach(p => { if (p.side !== blk.side && Math.abs(p.x - fort.x) < fort.w / 2 - 4 && Math.abs(p.z - fort.y) < fort.h / 2 - 4) n++; }); v.intr = n; if (v._gc !== tU) { v._gc = tU; if (v.assign.size > 0 && ((FVG.t = (FVG.t + 1) % 120) === 0)) v.assign.forEach((A, k) => { if (tU - A.t > 4) { v.used.delete(A.p.idx); v.assign.delete(k); } }); } }
  if (s.st === 'fallback') { s.st = 'fire'; s.ph = 'aim'; s.phT = tU + 1; }
  const A = fvAssign(fort, key, tU, x + s.ox, z + s.oz); if (!A) return o; const p = A.p; s.fv = A;
  if (A.px === undefined || Math.hypot(A.px - (x + s.ox), A.pz - (z + s.oz)) > 25) { A.px = x + s.ox; A.pz = z + s.oz; }                 // posición propia (la IA libre tira del hueco de la formación)
  if (!A.init) { A.init = 1; const Vb = R.bviz; if (Vb && Vb.t > 45 && !alertNow(v)) { A.px = p.x; A.pz = p.z; A.at = true; A.k = A.route.length; } }            // si la batalla lleva un rato, quien aparece ya estaba en su puesto
  let cx = A.px, cz = A.pz, nxt = A.route[A.k];
  const alert = v.intr > 0 && p.kind !== 'muralla'; s.fvAlert = alert;
  if (!A.at && nxt) { const dx = nxt.x - cx, dz = nxt.z - cz, d = Math.hypot(dx, dz), sp = 5.6 * Math.min(0.1, Math.max(0.001, tU - (A.lt || tU - 0.03))); A.lt = tU;
    if (d < 0.6) { A.k++; if (A.k >= A.route.length) { A.at = true; } } else { cx += dx / d * Math.min(d, sp); cz += dz / d * Math.min(d, sp); o.clip = npcClip(sp > 0.12 ? 'correr_agachado' : 'marcha', 'marcha'); o.start = null; o.yaw = Math.atan2(dx, dz); s.yaw = o.yaw; }
    const q = covPush(S, cx, cz, 0.7); cx = q[0]; cz = q[1]; A.px = cx; A.pz = cz; s.ox = cx - x; s.oz = cz - z; o.x = cx; o.z = cz; if (s.st !== 'idle') { s.st = 'idle'; } return o; }
  A.lt = tU;
  // en su puesto
  cx = p.x + (p.kind === 'patio' ? Math.sin(tU * 0.15 + p.idx) * 2.5 : 0); cz = p.z + (p.kind === 'patio' ? Math.cos(tU * 0.13 + p.idx) * 2.5 : 0);
  if (s.st === 'bound' || s.st === 'shift' || s.st === 'to_cover' || s.st === 'crawl') { s.st = 'fire'; s.ph = 'aim'; s.phT = tU + 0.7 + h1; }
  if ((p.kind === 'muralla' || p.kind === 'ventana') && A.cov < 0) { const L = S.cov && S.cov.list; if (L) { let bi = -1, bd = 1e9; for (let ii = 0; ii < L.length; ii++) { const ob = L[ii]; if (ob.fort !== fort.id || ob.dead) continue; if (p.kind === 'muralla' ? (ob.kind !== 'parapeto' || ob.secId !== p.sec) : (ob.kind !== 'ventana' || ob.secId !== p.sec)) continue; const d = Math.hypot(ob.x - p.x, ob.z - p.z); if (d < bd) { bd = d; bi = ii; } } A.cov = bi; A.co = bi >= 0 ? L[bi] : null; } }
  A.px = cx; A.pz = cz; s.ox = cx - x; s.oz = cz - z; o.x = cx; o.z = cz;
  if (s.st === 'idle') { o.yaw = angLerp(s.yaw, p.yaw, 0.08); s.yaw = o.yaw; if (p.kind === 'puerta' || p.kind === 'muralla') { o.clip = npcClip('vigilar', npcClip('idle_preparado', o.clip)); o.start = null; } }
  return o;
};

// la guarnición del fuerte nuevo SÍ se ve en la vista 3D (ocupa sus puestos); en el resto de obras sigue oculta dentro
function fvHidden(b, k) { const fid = k.d.cust && k.d.cust.fort; if (!fid) return false; const f = (b.forts || []).find(q => q.id === fid); if (f && f.kind === 'fort' && f._fv && f.hp > 0 && FV.on) return false; return tacHidden(b, k); }

// la guarnición se instala en los claros del patio (no dentro del cuartel): de allí sube al adarve o entra en las habitaciones
const _tacLayoutFV = tacLayoutFort;
tacLayoutFort = function (b, f) {
  _tacLayoutFV(b, f); if (f.kind !== 'fort' || !FV.on) return; const gs = tacGarrisonOf(b, f), dir = f.side === 'A' ? 1 : -1, P = [[12, -24], [12, 24], [36, 0], [36, -26], [36, 26], [-2, -28], [-2, 28]];
  gs.forEach((d, i) => { const q = P[i % P.length]; d.cust = {abs: true, x: f.x + dir * q[0], y: f.y + q[1], fort: f.id}; });
};

// jugador defensor: L junto a la puerta (< 10 u) la atranca o la desatranca (el atacante IA tarda +50 % en volarla)
window.addEventListener('keydown', e => {
  try {
    if ((e.key || '').toLowerCase() !== 'l' || /input|select|textarea/i.test((e.target && e.target.tagName) || '') || !SOLD.on || !SOLD.ctrl || SOLD.ctrl.dead || SOLD.ctrl.sp || !B3.S) return; const c = SOLD.ctrl, me = soldBlock(R.bviz); if (!me) return;
    const f = (B3.S.tf.fz || []).find(q => q._fv && q.hp > 0 && q.side === me.side); if (!f) return; const dir = f.side === 'A' ? 1 : -1, gx = f.x + dir * f.w / 2, gz = f.y;
    if (Math.hypot(c.x - gx, c.z - gz) > 10) { toast('🚪', 'Acércate a la puerta (menos de 10 u) para atrancarla con L.'); return; }
    f._bar = f._bar ? 0 : 1; f._barMan = f._bar; if (f._bar && f._open) { f._open = 0; B3.S.fortSig = null; } toast('🚪', f._bar ? 'Puerta atrancada: los zapadores enemigos tardarán más en volarla.' : 'Puerta desatrancada.');
  } catch (er) { }
}, true);

// jugador defensor: K junto a la puerta (< 10 u) la abre o la cierra. Abierta deja pasar a todos (también a los atacantes) y cuenta como brecha; atrancada no se puede abrir.
window.addEventListener('keydown', e => {
  try {
    if ((e.key || '').toLowerCase() !== 'k' || e.ctrlKey || e.metaKey || e.altKey || /input|select|textarea/i.test((e.target && e.target.tagName) || '') || !SOLD.on || !SOLD.ctrl || SOLD.ctrl.dead || SOLD.ctrl.sp || !B3.S) return; const c = SOLD.ctrl, me = soldBlock(R.bviz); if (!me) return;
    const f = (B3.S.tf.fz || []).find(q => q._fv && q.hp > 0 && q.side === me.side); if (!f) return; const dir = f.side === 'A' ? 1 : -1, gx = f.x + dir * f.w / 2, gz = f.y;
    if (Math.hypot(c.x - gx, c.z - gz) > 10) { toast('🚪', 'Acércate a la puerta (menos de 10 u) para abrirla o cerrarla con K.'); return; }
    if (!f._open && f._bar) { toast('🚪', 'La puerta está atrancada: desatrácala primero (L).'); return; }
    f._open = f._open ? 0 : 1; B3.S.fortSig = null; toast('🚪', f._open ? 'Puerta abierta: pueden entrar y salir… también los enemigos.' : 'Puerta cerrada.'); e.preventDefault(); e.stopImmediatePropagation();
  } catch (er) { }
}, true);
