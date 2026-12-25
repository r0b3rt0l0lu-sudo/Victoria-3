/* ===== RÍO CON FÍSICA, PUENTES Y ZAPADORES =====
   · El río es ancho (42-58 u), con cauce hundido y agua que corre (malla propia con shader de corriente). El cauce no se pisa: solo se cruza por puentes (y vados históricos).
     Jugador, soldados y bloques lo tratan como obstáculo: covPush empuja a la orilla, bvTerrAt lo marca como agua casi infranqueable y los bloques rodean hasta el paso (tacWaypoint).
   · Los puentes fijos tienen modelo 3D (tablero, barandillas, pilotes); los de pontones los tienden unos zapadores (8 soldados con pala, modelo y animación de cavar/marchar)
     que llegan caminando desde la retaguardia, trabajan en la cabeza del puente mientras avanza y se retiran al acabar. La IA atacante los tiende donde no hay paso cerca de su frente. */
const RIO = {u: {t: {value: 0}}, mesh: null, sid: null, br: new Map(), lv: new Map()};
const rioCr = (tf, z) => tf.river && tf.river.fords.find(f => Math.abs(z - f.y) < f.w / 2);
function rioLevel(tf, z) {                                          // cota del agua: algo por debajo de la orilla más baja
  const k = Math.round(z / 2); let v = RIO.lv.get(tf.river) ; if (!v) RIO.lv.set(tf.river, v = new Map()); let L = v.get(k);
  if (L === undefined) { const r = tf.river, rx = tacRiverX(tf, k * 2), h = r.w / 2 + 9; L = Math.min(bvHeight(tf, rx, k * 2), bvHeight(tf, rx - h, k * 2), bvHeight(tf, rx + h, k * 2)) - 0.9; v.set(k, L); } return L;
}
const _b3HRio = b3H;
b3H = function (tf, x, z) {
  const h = _b3HRio(tf, x, z), r = tf && tf.river; if (!r || !tf.v2) return h; const rx = tacRiverX(tf, z), d = Math.abs(x - rx), half = r.w / 2; if (d > half + 34) return h;
  const cr = rioCr(tf, z); if (cr && !cr.br) return h;                                           // vado: el lecho no se hunde
  const lv = rioLevel(tf, z), fl = lv - 1.4, need = h - fl; let o = h;
  if (need > 0) { const dd = Math.max(0, d - half), bw = Math.max(7, need * 2.2); if (dd < bw) { let k = 1 - dd / bw; k = k * k * (3 - 2 * k); o = h * (1 - k) + fl * k; } }      // orilla en rampa: más suave cuanto más alta es la ribera
  if (cr && cr.br && d < half + 2.5) o = Math.max(o, lv + 0.95);                                    // tablero del puente, a ras de las orillas
  return o;
};
const _covPushRio = covPush;
covPush = function (S, x, z, r) {
  const q = _covPushRio(S, x, z, r), tf = S && S.tf, rv = tf && tf.river; if (!rv || !tf.v2 || !(q[0] >= 0 && q[1] >= 0)) return q;
  const rx = tacRiverX(tf, q[1]), half = rv.w / 2 + (r || 0.5) * 0.6;
  if (Math.abs(q[0] - rx) < half && !rioCr(tf, q[1])) { const nx = rx + (q[0] < rx || (q[0] === rx && x < rx) ? -1 : 1) * (half + 0.3); return [nx, q[1]]; }
  return q;
};
const _bvTerrRio = bvTerrAt;
bvTerrAt = function (tf, x, y, side) {
  const o = _bvTerrRio(tf, x, y, side), r = tf && tf.river; if (!r || !tf.v2 || window.__rioOff) return o;
  if (Math.abs(x - tacRiverX(tf, y)) < r.w / 2 + 1) { const cr = rioCr(tf, y); if (!cr) { o.water = true; o.slow = Math.min(o.slow, 0.06); } else if (cr.br) { o.road = true; o.slow = Math.max(o.slow, 0.95); o.water = false; } }
  return o;
};
// ---- agua: cinta con corriente a lo largo del río ----
function rioWater(S) {
  const tf = S.tf, r = tf.river; if (!r || !tf.v2 || !window.THREE) return; const pos = [], uv = [], idx = [], z0 = -B3_EZ, z1 = BV_H + B3_EZ, st = 6; let n = 0;
  for (let z = z0; z <= z1 + st; z += st) { const rx = tacRiverX(tf, z), hw = r.w / 2 + 5, y = rioLevel(tf, z); pos.push(rx - hw, y, z, rx + hw, y, z); uv.push(0, z, 1, z); if (n) { const a = (n - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } n++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({uniforms: RIO.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float t; varying vec2 vUv; void main(){ float e = abs(vUv.x - 0.5) * 2.0; vec3 deep = vec3(0.08, 0.24, 0.34), sh = vec3(0.20, 0.44, 0.50); vec3 c = mix(deep, sh, smoothstep(0.15, 1.0, e));\n float f = sin(vUv.y * 0.32 - t * 1.6 + sin(vUv.x * 11.0 + t * 0.8) * 1.4) * 0.5 + 0.5; float f2 = sin(vUv.y * 0.77 - t * 2.3 + vUv.x * 17.0) * 0.5 + 0.5; c += smoothstep(0.62, 1.0, f) * 0.10 + smoothstep(0.8, 1.0, f2) * 0.08; c += smoothstep(0.86, 1.0, e) * 0.28;\n gl_FragColor = vec4(c, mix(0.9, 0.55, smoothstep(0.7, 1.0, e))); }'});
  RIO.mesh = new THREE.Mesh(g, m); RIO.mesh.renderOrder = 2; RIO.mesh.frustumCulled = false; S.scene.add(RIO.mesh); RIO.sid = S; RIO.br.forEach(x => { if (x.g && x.g.parent) x.g.parent.remove(x.g); }); RIO.br = new Map(); RIO.lv = new Map();
}
// ---- puentes ----
function rioBridgeMesh(S, tf, f, k) {                                  // tablero de tablones, barandillas y pilotes; k = avance (0..1) del pontón
  const g = new THREE.Group(), r = tf.river, rx = tacRiverX(tf, f.y), lv = rioLevel(tf, f.y), hw = r.w / 2 + 7, len = f.w - 2, wood = new THREE.MeshLambertMaterial({color: f.pont ? 0x8a6a3c : 0x7a5a38}), dark = new THREE.MeshLambertMaterial({color: 0x4a3418});
  const L = hw * 2 * k, deckY = lv + 0.95, x0 = rx - hw;
  if (L > 0.5) { const deck = new THREE.Mesh(new THREE.BoxGeometry(L, 0.28, len), wood); deck.position.set(x0 + L / 2, deckY - 0.14, f.y); g.add(deck);
    [-1, 1].forEach(s => { const rail = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, 0.14), dark); rail.position.set(x0 + L / 2, deckY + 0.95, f.y + s * (len / 2 - 0.1)); g.add(rail); const rail2 = rail.clone(); rail2.position.y = deckY + 0.5; g.add(rail2); });
    for (let x = x0 + 1; x < x0 + L; x += 4) [-1, 1].forEach(s => { const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), dark); post.position.set(x, deckY + 0.5, f.y + s * (len / 2 - 0.1)); g.add(post);
      if (!f.pont) { const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.2, 6), dark); pile.position.set(x, deckY - 1.7, f.y + s * (len / 2 - 0.6)); g.add(pile); } });
    if (f.pont) for (let x = x0 + 3; x < x0 + L; x += 6.5) { const boat = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.7, len - 1.5), new THREE.MeshLambertMaterial({color: 0x4a3c2a})); boat.position.set(x, lv + 0.1, f.y); g.add(boat); } }
  S.scene.add(g); return g;
}
function rioBridges(S, b) {
  const tf = S.tf, r = tf.river; if (!r || !tf.v2) return;
  const items = r.fords.filter(f => f.br).map(f => ({key: 'f' + (f.y | 0), f, k: 1})).concat((b.pont || []).filter(p => !p.ready).map(p => ({key: 'p' + p.id, f: {y: p.y, w: 26, br: true, pont: true}, k: 1 - clamp(p.left / p.total, 0, 1), pend: true})));
  const keep = new Set(); items.forEach(it => { keep.add(it.key); const kq = Math.round(it.k * 12) / 12; let e = RIO.br.get(it.key); if (e && e.kq === kq) return; if (e && e.g) { S.scene.remove(e.g); }
    RIO.br.set(it.key, {kq, g: rioBridgeMesh(S, tf, it.f, kq)}); });
  RIO.br.forEach((e, k) => { if (!keep.has(k)) { if (e.g) S.scene.remove(e.g); RIO.br.delete(k); } });
}
// ---- zapadores ----
function rioSappers(S, V, b) {
  const tf = S.tf, r = tf.river; if (!r || !tf.v2 || !b.pont) return; const era = t3Era(), tU = performance.now() / 1000, cp = S.cam.position;
  b.pont.forEach(p => { const el = p.total - p.left, after = p.ready ? (p.rt || (p.rt = V.t)) : 0, back = p.ready ? V.t - after : 0; if (back > 9) return;
    const tag = p.side === 'A' ? b.A0 : b.B0, sgn = p.side === 'A' ? 1 : -1, rx = tacRiverX(tf, p.y), hw = r.w / 2 + 7, set = b3Set(S, 'zapador', era, tag, null), walkT = Math.min(10, p.total * 0.3);
    const k = p.ready ? 1 : clamp(el / p.total, 0, 1), edge = (rx - sgn * hw) + sgn * hw * 2 * k;                 // cabeza del puente desde la orilla propia
    for (let i = 0; i < 8; i++) { const lz = p.y + (i - 3.5) * 2.4, h1 = hash2(i, p.y | 0, 17); let x, clip = 'marcha', yaw, st = null;
      if (p.ready) { const u = clamp(back / 8, 0, 1); x = (rx - sgn * hw) - sgn * (6 + u * 70) - sgn * i * 0.4; yaw = Math.atan2(-sgn, 0) + Math.PI / 2 * 0; yaw = sgn > 0 ? -Math.PI / 2 : Math.PI / 2; }
      else if (el < walkT) { const u = el / walkT; x = (rx - sgn * hw) - sgn * (70 * (1 - u)) - sgn * i * 0.4; yaw = sgn > 0 ? Math.PI / 2 : -Math.PI / 2; }
      else { x = edge - sgn * (1.2 + (i % 2) * 1.6); clip = 'cavar'; yaw = sgn > 0 ? Math.PI / 2 : -Math.PI / 2; st = tU - h1 * 2; }
      const y = b3H(tf, x, lz); _b3o.phase = h1; _b3o.h = 0; _b3o.bright = (h1 * 7.3) % 1; _b3o.skin = (h1 * 4) | 0; _b3o.horse = 0; _b3o.start = st; _b3o.tread = 0;
      set.add(Math.hypot(x - cp.x, y - cp.y, lz - cp.z), x, y, lz, yaw, B3_S, tag, clip, _b3o); b3Sh(S, x, y, lz, 1.05); }
  });
}
const _b3BuildRio = b3Build;
b3Build = function (V, b) { const S = _b3BuildRio.apply(this, arguments); try { rioWater(S); } catch (e) { console.warn('rio', e); } return S; };
const _b3PartsRio = b3Parts;
b3Parts = function (S, V) {
  try { RIO.u.t.value = performance.now() / 1000 % 10000; const b = G.battles.find(x => x.id === S.bid); if (b) { rioBridges(S, b); rioSappers(S, V, b); } } catch (e) { if (!RIO.err) { RIO.err = 1; console.warn('rio', e); } }
  return _b3PartsRio.apply(this, arguments);
};
// los zapadores tardan más en tender el puente (llegan, trabajan en la cabeza y se retiran)
const _tacPontRio = tacPontoon;
tacPontoon = function (b, side, x, y) { const r = _tacPontRio.apply(this, arguments); try { if (r && r.ok) { const p = b.pont[b.pont.length - 1]; p.total = p.left = Math.max(36, p.total * 1.7); } } catch (e) { } return r; };
