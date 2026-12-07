/* ===== LOS SOLDADOS, CABALLOS, CAÑONES Y CARROS YA NO ATRAVIESAN OBSTÁCULOS AL DIBUJARSE =====
   Las formaciones (bloques) se colocan por geometría de líneas, sin mirar edificios, muros, fuertes ni barricadas. Aquí, en el punto único por el que pasa todo lo que se dibuja
   (set.add de b3Set), se comprueba una rejilla de ocupación de 3 u (barata: 1 consulta por instancia) y, si la figura cae dentro de un obstáculo sólido, se la empuja fuera
   con covPush (radio según el tipo: infantería 0,5 · caballería 1,3 · carro/cañón 2,2) y se recalcula la altura del suelo. La rejilla se rehace si cambia la lista de obstáculos
   (pueblos al cargar, edificios derribados). */
const AAT = {n: 0, pushed: 0};
function aatGrid(S) {
  const C = S.cov; if (!C) return null; const sig = C.list.length + ':' + (C.vilSync ? 1 : 0) + ':' + (typeof DST !== 'undefined' ? DST.n : 0); if (S._aat && S._aat.sig === sig) return S._aat;
  const cols = Math.ceil(BV_W / 3) + 2, rows = Math.ceil(BV_H / 3) + 2, f = new Uint8Array(cols * rows);
  C.list.forEach(o => { if (o.h < 0.5 || o.kind === 'tronco' || o.kind === 'crater' || o.pass) return; const r = Math.max(o.hw, o.hd) + 2.6; for (let cx = Math.max(0, Math.floor((o.x - r) / 3)); cx <= Math.min(cols - 1, Math.floor((o.x + r) / 3)); cx++) for (let cz = Math.max(0, Math.floor((o.z - r) / 3)); cz <= Math.min(rows - 1, Math.floor((o.z + r) / 3)); cz++) f[cz * cols + cx] = 1; });
  return (S._aat = {sig, cols, rows, f});
}
function aatInside(S, x, z, r) {
  const C = S.cov; for (const i of covCells(S, x, z, x, z, 3)) { const o = C.list[i]; if (o.kind === 'tronco' || o.kind === 'crater' || o.pass || o.dead || o.h < 0.5) continue;
    const dx = x - o.x, dz = z - o.z, lx = dx * o.cs + dz * o.sn, lz = -dx * o.sn + dz * o.cs; if (Math.hypot(Math.max(Math.abs(lx) - o.hw, 0), Math.max(Math.abs(lz) - o.hd, 0)) < r) return true; }
  return false;
}
// punto libre más cercano: primero el empuje normal; si cae dentro de otro obstáculo (muros y terraplenes solapados), búsqueda en anillos crecientes
function aatFree(S, x, z, rad) {
  let q = covPush(S, x, z, rad); q = covPush(S, q[0], q[1], rad); if (!aatInside(S, q[0], q[1], rad * 0.9)) return q;
  for (const R of [1.2, 2.2, 3.5, 5, 7.5, 11]) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + R, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R; if (px > 0 && pz > 0 && !aatInside(S, px, pz, rad * 0.9)) return [px, pz]; }
  return q;
}
const _aatSet = b3Set;
b3Set = function (S, kind, era, tag, role) {
  const set = _aatSet(S, kind, era, tag, role);
  if (!set._aat) { set._aat = 1; const add = set.add, big = /canon|obus|ametralladora|avantren|carro|carreta|tanque|mark1|camion|semioruga|cazacarros|^art_|^cab_tiro/.test(kind), cav = !big && /^(husar|lancero|dragon|coracero|cab_)/.test(kind), rad = big ? 2.2 : cav ? 1.3 : 0.5;
    set.add = function (d, x, y, z) { const tf = S.tf, rv = tf && tf.river; if (rv && x >= 0 && z >= 0) { const rx = tacRiverX(tf, z), half = rv.w / 2 + 2.2; if (Math.abs(x - rx) < half && !rv.fords.some(f => Math.abs(z - f.y) < f.w / 2)) { arguments[1] = x = rx + (x < rx ? -1 : 1) * (half + 0.4); arguments[2] = y = b3H(tf, x, z); AAT.pushed++; } }     // río: fuera de los vados nadie pisa el agua
      const G = aatGrid(S); if (G && x >= 0 && z >= 0) { const ix = (x / 3) | 0, iz = (z / 3) | 0; if (ix < G.cols && iz < G.rows && G.f[iz * G.cols + ix]) { const q = aatFree(S, x, z, rad); if (q[0] !== x || q[1] !== z) { arguments[1] = x = q[0]; arguments[3] = z = q[1]; arguments[2] = y = b3H(S.tf, x, z); AAT.pushed++; } } } if (typeof crtDepth === 'function') { const dp = crtDepth(S, x, z); if (dp > 0) arguments[2] = y - dp; } return add.apply(this, arguments); }; }
  return set;
};
