/* ===== CRÁTERES DE OBUSES Y MORTEROS (CRT) =====
   Cada impacto de artillería/mortero que explota deja un cráter permanente: un disco oscuro con un anillo de tierra levantada, orientados según la pendiente.
   Es un hueco jugable: los soldados lo buscan como refugio (se meten DENTRO, tumbados y hundidos ~0,5 u), los disparos que llegan de fuera acierten solo ~35 % a quien está dentro,
   y no bloquea el paso (se puede cruzar). Máx. 140 por batalla (los más viejos se reciclan). Entradas: DST (impactos de 'shell') y spImpactFx.
   Para el cobijo: covFind devuelve el interior del cráter (kind 'crater'), covBlock solo protege al que está dentro y el AAT hunde la figura (crtDepth). */
const CRT = {on: true, max: 140, n: 0};
function crtState(S) {
  if (S._crt) return S._crt;
  const N = CRT.max, mk = (geo, col) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({color: col, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}), N); m.count = 0; m.frustumCulled = false; m.name = 'crateres'; S.scene.add(m); return m; };
  const disc = mk(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), 0x3b2d20), ring = mk(new THREE.TorusGeometry(1, 0.17, 5, 16).rotateX(-Math.PI / 2), 0x6b573d);
  const st = (S.cov ? S.cov.list : []).filter(o => o.kind === 'crater' && !o.dyn).map(o => ({x: o.x, z: o.z, r: o.hw * 0.9, o, stat: 1}));
  return (S._crt = {disc, ring, stat: st, list: [], grid: new Map(), k: 0, m4: new THREE.Matrix4(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), nv: new THREE.Vector3()});
}
function crtAdd(S, V, x, z, r) {
  if (!CRT.on || !S || !S.cov || !S.tf) return null; if (x < 4 || z < 4 || x > BV_W - 4 || z > BV_H - 4) return null;
  const tf = S.tf; if (tf.river && Math.abs(x - tacRiverX(tf, z)) < tf.river.w / 2 + r) return null;                // en el río no queda hueco
  for (const L of tf.lakes || []) if (((x - L.x) / (L.rx || 20)) ** 2 + ((z - L.y) / (L.ry || 20)) ** 2 < 1.2) return null;
  const T = crtState(S), C = S.cov;
  for (const c of T.list) if (c && Math.hypot(c.x - x, c.z - z) < Math.max(c.r, r) * 0.7) { if (Date.now() - (c.tm || 0) > 800) { c.r = Math.min(5.5, Math.hypot(c.r, r * 0.5)); c.tm = Date.now(); if (c.o) c.o.hw = c.o.hd = c.r * 0.8; } return c; }   // un impacto sobre otro cráter lo agranda
  const slot = T.k % CRT.max; T.k++;
  const old = T.list[slot]; let o = old && old.o;
  const gy = b3H(tf, x, z), gx = (b3H(tf, x + 1.5, z) - b3H(tf, x - 1.5, z)) / 3, gz = (b3H(tf, x, z + 1.5) - b3H(tf, x, z - 1.5)) / 3;
  if (Math.abs(gx) + Math.abs(gz) > 0.9) return null;                                                                 // en una pared casi vertical no hay cráter
  const c = {x, z, r, slot, gy, o: null, tm: Date.now()};
  if (!o) { o = {x, z, yaw: 0, hw: r * 0.8, hd: r * 0.8, h: 1.0, kind: 'crater', dyn: 1, gy: gy - 0.3, cs: 1, sn: 0, occ: 0, pass: true, soft: 0, nocov: false, users: null, cap: Math.max(1, Math.round(r / 1.1))}; C.list.push(o); }
  else { o.x = x; o.z = z; o.hw = o.hd = r * 0.8; o.gy = gy - 0.3; o.cap = Math.max(1, Math.round(r / 1.1)); o.occ = 0; o.users = null; o.dead = 0; }
  const CS = C.CS, idx = C.list.indexOf(o), ex = o.hw + 1; for (let cx = Math.floor((x - ex) / CS); cx <= Math.floor((x + ex) / CS); cx++) for (let cz = Math.floor((z - ex) / CS); cz <= Math.floor((z + ex) / CS); cz++) { const k = cx * 1000 + cz, a = C.grid.get(k) || C.grid.set(k, []).get(k); if (!a.includes(idx)) a.push(idx); }
  c.o = o; T.list[slot] = c;
  // malla: alineada con la pendiente
  T.nv.set(-gx, 1, -gz).normalize(); T.q.setFromUnitVectors(T.up, T.nv); T.q2.setFromAxisAngle(T.up, Math.random() * 6.28); T.q.multiply(T.q2);
  T.v.set(x, gy + 0.07, z); T.s.set(r, 1, r * (0.85 + Math.random() * 0.3)); T.m4.compose(T.v, T.q, T.s); T.disc.setMatrixAt(slot, T.m4);
  T.v.set(x, gy + 0.12, z); T.s.set(r * 1.08, 1.5, r * 1.08); T.m4.compose(T.v, T.q, T.s); T.ring.setMatrixAt(slot, T.m4);
  T.disc.count = T.ring.count = Math.min(CRT.max, T.k); T.disc.instanceMatrix.needsUpdate = T.ring.instanceMatrix.needsUpdate = true;
  crtGrid(T);
  CRT.n++; return c;
}
function crtGrid(T) {            // rejilla de profundidad (8 u) para hundir las figuras
  T.grid.clear(); T.list.concat(T.stat).forEach(q => { if (!q) return; const R = q.r + 1; for (let cx = Math.floor((q.x - R) / 8); cx <= Math.floor((q.x + R) / 8); cx++) for (let cz = Math.floor((q.z - R) / 8); cz <= Math.floor((q.z + R) / 8); cz++) { const k = cx * 1000 + cz; (T.grid.get(k) || T.grid.set(k, []).get(k)).push(q); } });
}
function crtDepth(S, x, z, minAge) {                      // cuánto se hunde una figura en (x,z) por estar dentro de un cráter
  let T = S._crt; if (!T) { if (!S.cov || !S.cov.list.some(o => o.kind === 'crater')) return 0; T = crtState(S); crtGrid(T); } if (!T.list.length && !T.stat.length) return 0; const a = T.grid.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8)); if (!a) return 0; let d = 0;
  for (const q of a) { if (minAge && q.tm && Date.now() - q.tm < minAge) continue; const dd = Math.hypot(x - q.x, z - q.z); if (dd < q.r) { const k = 1 - (dd / q.r) ** 2; d = Math.max(d, 0.5 * Math.min(1, q.r / 3) * Math.min(1, k * 1.6)); } }
  return d;
}
// cráter por impacto: obuses explosivos grandes, balas redondas pequeñas
function crtImpact(S, V, x, z, big) {
  if (!CRT.on || !S) return; const r = big ? 2.2 + Math.random() * 1.3 : 0.9 + Math.random() * 0.5; crtAdd(S, V, x, z, r);
}
const _crtDst = dstHit;
dstHit = function (S, V, x, z, r, pow) { try { if (pow >= 12) crtImpact(S, V, x, z, pow >= 30); } catch (e) { if (!CRT.err) { CRT.err = 1; console.warn('crt', e); } } return _crtDst(S, V, x, z, r, pow); };
// el hueco es refugio: covFind devuelve un punto DENTRO del cráter, covBlock solo protege a quien está dentro
const _crtFind = covFind;
covFind = function (S, x, z, tx, tz, maxD) {
  const C = S.cov; if (!C) return null; const std = _crtFind(S, x, z, tx, tz, maxD);
  let best = null, bd = 1e9, bi = -1; const ux = tx - x, uz = tz - z, ul = Math.hypot(ux, uz) || 1;
  for (const i of covCells(S, x - maxD, z - maxD, x + maxD, z + maxD, 0)) { const o = C.list[i]; if (o.kind !== 'crater' || o.dead) continue; const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d > maxD || d < 0.3 || o.occ >= (o.cap || Math.max(1, Math.round(o.hw / 1.1)))) continue; if ((dx * ux + dz * uz) / (d * ul) < -0.35 && d > 5) continue; if (d < bd) { bd = d; best = o; bi = i; } }
  if (best && (!std || bd < Math.hypot(C.list[std.i].x - x, C.list[std.i].z - z) + 4)) { const a = (best.occ || 0) * 2.4 + 0.7, rr = Math.min(best.hw * 0.55, 0.9); return {i: bi, x: best.x + Math.cos(a) * rr, z: best.z + Math.sin(a) * rr}; }
  return std;
};
// los cráteres de la lista antigua (obstaculos3d_v2) y los nuevos: protegen solo desde dentro
const _crtBlock = covBlock;
covBlock = function (S, x1, y1, z1, x2, y2, z2) {
  const C = S.cov; if (!C) return null; const r = _crtBlock(S, x1, y1, z1, x2, y2, z2);
  if (r && r.o && r.o.kind === 'crater') {                                                                       // el cráter no es una pared: solo ampara al que está dentro y tumbado
    const o = r.o, inside = Math.hypot(x2 - o.x, z2 - o.z) < o.hw * 0.95, far = Math.hypot(x1 - o.x, z1 - o.z) > o.hw + 1.5;
    if (!(inside && far && y2 < o.gy + 1.4) || Math.random() > 0.65) return _crtBlockSkip(S, x1, y1, z1, x2, y2, z2, o);
    return {o, t: 1, x: x2, z: z2, y: y2};
  }
  return r;
};
function _crtBlockSkip(S, x1, y1, z1, x2, y2, z2, skip) { const h = skip.h; skip.h = 0; try { return covBlock(S, x1, y1, z1, x2, y2, z2); } finally { skip.h = h; } }
