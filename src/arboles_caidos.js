/* ===== ÁRBOLES QUE CAEN (FEL) =====
   Los obuses y las bombas de mortero derriban los árboles de bosques y huertos: el árbol cae alejándose del impacto (animación ~1,6 s girando sobre su base), queda tumbado
   en el suelo (copa aplastada y tronco con ~0,35 u de altura) y el bosque se va aclarando. Además el impacto lanza polvo y astillas.
   Radio de derribo: obús explosivo (pow ≥ 30) ≈ 4,5–7 u con probabilidad decreciente; bala redonda ≈ 1,6 u. Los tumbados siguen allí si el bosque se quema (se reaplican tras
   b3PlaceTrees). Hasta ~1500 árboles por batalla (los que ya hay instanciados). */
const FEL = {on: true, n: 0, T: 1.6};
function felState(S) { return S._fel || (S._fel = {act: [], done: [], q: new THREE.Quaternion(), q2: new THREE.Quaternion(), m: new THREE.Matrix4(), p: new THREE.Vector3(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), ax: new THREE.Vector3()}); }
function felWrite(S, r, th) {         // escribe las matrices de copa, tronco y sombra del árbol r con el ángulo de caída th (0…π/2)
  const F = felState(S), T = S.trees, t = r.t, y = r.y, sc = t[2], burnt = !!(t[5] >= 0 && S.tf.forests[t[5]] && S.tf.forests[t[5]].burnt);
  F.ax.set(r.dz, 0, -r.dx); F.q.setFromAxisAngle(F.ax, th); const lift = 0.35 * sc * (th / (Math.PI / 2));
  const put = (im, i, sx, sy, sz, yaw) => { F.q2.setFromAxisAngle(F.up, yaw); F.q2.premultiply(F.q); F.p.set(t[0], y + lift, t[1]); F.s.set(sx, sy, sz); F.m.compose(F.p, F.q2, F.s); im.setMatrixAt(i, F.m); im.instanceMatrix.needsUpdate = true; };
  put(r.pine ? T.cone : T.ball, r.i, sc, sc * (burnt ? 0.35 : 0.9 + t[4] * 0.3), sc, t[4] * 6); put(T.trunk, r.ti, sc, burnt ? sc * 0.5 : sc, sc, 0);
  const k = 1 - th / (Math.PI / 2) * 0.55; F.p.set(t[0] + 1, y + 0.12, t[1] + 1); F.s.set((burnt ? 3 : 8.5 * sc) * k, 1, (burnt ? 3 : 8.5 * sc) * k); F.m.compose(F.p, F.q.identity(), F.s); S.tsh.setMatrixAt(r.ti, F.m); S.tsh.instanceMatrix.needsUpdate = true;
}
function felIndex(S) {                // lista de árboles con índices de instancia (una vez)
  const F = felState(S); if (F.idx) return F.idx; const T = S.trees; if (!T) return (F.idx = []);
  const out = []; T.pines.forEach((t, i) => out.push({t, i, ti: i, pine: true})); T.round.forEach((t, j) => out.push({t, i: j, ti: T.pines.length + j, pine: false})); return (F.idx = out);
}
function felHit(S, V, x, z, r, pow) {
  if (!FEL.on || !S || !S.trees) return 0; const L = felIndex(S), F = felState(S), big = pow >= 30, R = big ? 4.5 + r * 0.5 : 1.6; let n = 0, sx = 0, sz = 0;
  for (const q of L) { const t = q.t; if (q.fell) continue; const dx = t[0] - x, dz = t[1] - z, d = Math.hypot(dx, dz); if (d > R + 2.5) continue;
    if (d > R * 0.55 && Math.random() > 1 - (d - R * 0.55) / (R * 0.9 + 1e-6) * 0.9) continue;                          // cerca del centro caen todos; en el borde, algunos
    const ux = d > 0.3 ? dx / d : Math.cos(Math.random() * 6.28), uz = d > 0.3 ? dz / d : Math.sin(Math.random() * 6.28);
    q.fell = {t0: 0, dx: ux, dz: uz, dir: 1}; q.y = b3H(S.tf, t[0], t[1]); q.dx = ux; q.dz = uz; q.age = 0; F.act.push(q); n++; sx += t[0]; sz += t[1];
    if (n <= 5) bvPart(V, {k: 'dust', x: t[0], y: t[1], life: 1.4}); }
  if (n) { FEL.n += n; try { if (S.fx4 && big && n >= 4) S.fx4.fuego.encender([sx / n, b3H(S.tf, sx / n, sz / n) + 1.5, sz / n], {tipo: 'hierba', radio: 2.2}); } catch (e) { } }
  return n;
}
function felFrame(S, dt) {
  const F = S._fel; if (!F || !F.act.length) return; const T = Math.PI / 2;
  for (let k = F.act.length - 1; k >= 0; k--) { const q = F.act[k]; q.age += dt; const u = Math.min(1, q.age / FEL.T), th = T * (u * u * (1.15 - 0.15 * u)); felWrite(S, q, Math.min(T, th));
    if (u >= 1) { felWrite(S, q, T); q.done = true; F.done.push(q); F.act.splice(k, 1); } }
}
const _felPlace = b3PlaceTrees;
b3PlaceTrees = function (S) { _felPlace(S); const F = S._fel; if (F) { F.done.forEach(q => felWrite(S, q, Math.PI / 2)); F.act.forEach(q => felWrite(S, q, Math.PI / 2 * Math.min(1, q.age / FEL.T))); } };
const _felDst = dstHit;
dstHit = function (S, V, x, z, r, pow) { try { if (pow >= 12) felHit(S, V, x, z, r, pow); } catch (e) { if (!FEL.err) { FEL.err = 1; console.warn('fel', e); } } return _felDst(S, V, x, z, r, pow); };
const _felFrame = b3Frame;
b3Frame = function (V, b, g, lines, all) { try { if (B3.active && B3.S && B3.S.bid === V.id) { const F = felState(B3.S), nw = performance.now(); felFrame(B3.S, Math.min(0.1, F.last ? (nw - F.last) / 1000 : 0.016)); F.last = nw; }; } catch (e) { } return _felFrame(V, b, g, lines, all); };
