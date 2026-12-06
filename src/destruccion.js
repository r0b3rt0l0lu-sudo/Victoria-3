/* ===== TERRENO DESTRUCTIBLE =====
   Los edificios de los pueblos 3D (pueblos3d con `separados`) se dañan con la artillería: cada impacto acumula daño y el edificio se reconstruye con el
   nivel siguiente (1 grietas, 2 tejado hundido y fuego, 3 ruina de muros bajos y escombro). Una ruina ya no tapa del todo: su colisor/cobertura baja a ~1,2 u.
   Entradas: cañones del campo (partículas 'shell' que aterrizan), disparos de artillería controlada (spImpactFx) y, si se quiere, DST.hit(S,V,x,z,r,pow).
   También se rompen (con PV acumulados): setos, vallas, muros, alambradas y empalizadas del escenario (la pieza entera desaparece: malla y colisión) y las coberturas sueltas
   (sacos, cajas, barricadas, carretas, muros bajos: se ocultan sus instancias). Los árboles de bosque no caen (solo se queman). */
const DST = {on: true, th: [25, 55, 90], n: 0, hpPz: {seto: 60, muro: 150, alambrada: 45, valla: 50, empalizada: 110, muro_piedra: 150, vallado: 50}, hpCov: {sacos: 50, cajas: 35, barricada: 40, tronco: 70, carreta: 45, muro: 90}};
function dstList(S) {
  if (S._dst) return S._dst; const L = [];
  ((S.vill && S.vill.groups) || []).forEach(P => { if (!P.danarEdificio) return; (P.edificios || []).forEach(e => { if (e.tipo !== 'pozo') L.push({P, e, dmg: (e.danio || 0) * 30, lv: e.danio || 0}); }); });
  return (S._dst = L);
}
function dstHit(S, V, x, z, r, pow) {
  if (!DST.on || !S) return 0; try { dstProps(S, V, x, z, r, pow); } catch (e) { if (!DST.err) { DST.err = 1; console.warn('dstProps', e); } } if (!S.vill) return 0; let n = 0;
  dstList(S).forEach(q => {
    const e = q.e; try { dstCerca(S, V, q, x, z, r, pow); } catch (er) { if (!DST.err2) { DST.err2 = 1; console.warn('dstCerca', er); } }
    const R = Math.hypot(e.ancho, e.fondo) * 0.42 + r, d = Math.hypot(x - e.centro[0], z - e.centro[1]); if (d > R || q.lv >= 3) return;
    q.dmg += pow * (1 - 0.5 * d / R); const lv = q.dmg >= DST.th[2] ? 3 : q.dmg >= DST.th[1] ? 2 : q.dmg >= DST.th[0] ? 1 : 0; if (lv <= q.lv) return;
    q.lv = lv; n++; DST.n++;
    if (lv >= 2) dstCercaKill(S, V, q, false);
    try { q.P.danarEdificio(e.indice, lv); } catch (er) { console.warn('dst', er); return; }
    const cx = e.centro[0], cz = e.centro[1], gy = b3H(S.tf, cx, cz);
    try { if (S.fx4) { S.fx4.explosion([cx, gy + 3, cz], {radio: 6 + lv * 2}); if (lv >= 2) S.fx4.fuego.encender([cx, gy + 2, cz], {tipo: 'edificio', radio: 3 + lv, alto: 2.5, intensidad: 1}); } } catch (er) { }
    for (let i = 0; i < 3 + lv * 2; i++) bvPart(V, {k: 'dust', x: cx + (Math.random() - 0.5) * e.ancho, y: cz + (Math.random() - 0.5) * e.fondo, life: 1.6 + lv * 0.4});
    if (lv >= 2) bvPart(V, {k: 'smoke', x: cx, y: cz, life: 6, r: 9, vx: (V.wind || 0) * 0.6});
    if (lv >= 3 && S.cov) { let bo = null, bd = 4; S.cov.list.forEach(o => { if (!o.vil || o.kind !== 'muro') return; const dd = Math.hypot(o.x - cx, o.z - cz); if (dd < bd) { bd = dd; bo = o; } }); if (bo) bo.h = Math.min(bo.h, 1.2); }
    if (lv === 3 && typeof toast === 'function' && V.t > 5) toast('🏚️ Un edificio se derrumba bajo el fuego de la artillería');
  });
  return n;
}
// vallas, setos y muros de cercado de cada parcela del pueblo: se rompen con acumulación de daño (o al derrumbarse el edificio a nivel 2+)
function dstCercaObs(S, q) {
  if (q._cerca) return q._cerca; const e = q.e, c = Math.cos(e.rot || 0), s = Math.sin(e.rot || 0), hw = e.ancho / 2, hd = e.fondo / 2, out = [];
  (S.vill.obs || []).forEach(o => { if (o.pz != null || o.bridge || !o.vil || o.hd > 1.2 || o.hw < 0.8 || (o.kind !== 'valla' && o.kind !== 'muro')) return; const dx = o.x - e.centro[0], dz = o.z - e.centro[1], lx = dx * c - dz * s, lz = dx * s + dz * c, ex = Math.max(0, Math.abs(lx) - hw), ez = Math.max(0, Math.abs(lz) - hd); if (Math.hypot(ex, ez) < 9) out.push(o); });
  return (q._cerca = out);
}
function dstCerca(S, V, q, x, z, r, pow) {
  if (q.cercaRota || !S.vill) return; const L = dstCercaObs(S, q); if (!L.length) return; let dmin = 1e9; L.forEach(o => { if (!o.dead) dmin = Math.min(dmin, dstBox(o, x, z)); }); if (dmin > r + 2) return;
  q.cercaHp = (q.cercaHp == null ? 70 : q.cercaHp) - pow * (1 - 0.6 * dmin / (r + 2)); bvPart(V, {k: 'dust', x, y: z, life: 1}); if (q.cercaHp <= 0) dstCercaKill(S, V, q, true);
}
function dstCercaKill(S, V, q, rebuild) {
  if (q.cercaRota) return; q.cercaRota = true; const p = q.P.plan && q.P.plan.parcelas[q.e.indice]; if (p) p.cercaRota = true; const L = dstCercaObs(S, q);
  L.forEach(o => { if (o.dead) return; if (o.kind === 'valla' || o.soft) { dstKillObs(S, o); } else { o.h = Math.min(o.h, 0.5); o.pass = true; DST.n++; } });
  for (let k = 0; k < 4; k++) bvPart(V, {k: 'dust', x: q.e.centro[0] + (Math.random() - 0.5) * q.e.ancho, y: q.e.centro[1] + (Math.random() - 0.5) * q.e.fondo, life: 1.6});
  if (rebuild) { try { q.P.danarEdificio(q.e.indice, q.lv); } catch (er) { console.warn('dst cerca', er); } }
}
function dstBox(o, x, z) { const dx = x - o.x, dz = z - o.z, lx = dx * o.cs + dz * o.sn, lz = -dx * o.sn + dz * o.cs; return Math.hypot(Math.max(Math.abs(lx) - o.hw, 0), Math.max(Math.abs(lz) - o.hd, 0)); }
function dstKillObs(S, o) { o.dead = 1; o.h = 0; o.hw = o.hd = 0.01; o.soft = 1; o.pass = true; DST.n++; }
function dstProps(S, V, x, z, r, pow) {
  const C = S.cov; if (!C) return;
  // piezas del escenario (setos, muros, alambradas…): una pieza = todos sus colisores con el mismo pz
  if (S.esc && S.vill) { const hit = new Map(); S.vill.obs.forEach(o => { if (o.pz == null || o.dead) return; const d = dstBox(o, x, z); if (d < r + 2) hit.set(o.pz, Math.min(hit.get(o.pz) == null ? 99 : hit.get(o.pz), d)); });
    hit.forEach((d, id) => { const pz = S.esc.piezas[id]; if (!pz || DST.hpPz[pz.tipo] == null) return; S._dstP = S._dstP || {}; const st = S._dstP[id] || (S._dstP[id] = {hp: DST.hpPz[pz.tipo]}); st.hp -= pow * (1 - 0.6 * d / (r + 2)); if (st.hp > 0) { bvPart(V, {k: 'dust', x, y: z, life: 1}); return; }
      const lod = S.esc.grupo.children.find(c => c.name === pz.tipo + '_' + id); if (lod) { S.esc.grupo.remove(lod); lod.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }
      S.vill.obs.forEach(o => { if (o.pz === id) dstKillObs(S, o); }); const cx = pz.centro[0], cz = pz.centro[1];
      for (let i = 0; i < 4; i++) bvPart(V, {k: 'dust', x: x + (Math.random() - 0.5) * 6, y: z + (Math.random() - 0.5) * 6, life: 1.6}); try { if (S.fx4 && (pz.tipo === 'seto' || pz.tipo === 'valla')) S.fx4.fuego.encender([x, b3H(S.tf, x, z) + 0.5, z], {tipo: 'hierba', radio: 2.5}); } catch (e) { } }); }
  // coberturas sueltas
  C.list.forEach((o, i) => { if (o.dead || o.vil || o.fort || DST.hpCov[o.kind] == null) return; const d = dstBox(o, x, z); if (d > r + 1.5) return; const hpO = o._hp == null ? (o._hp = DST.hpCov[o.kind]) : o._hp; o._hp = hpO - pow * (1 - 0.5 * d / (r + 1.5));
    if (o._hp > 0) return; dstKillObs(S, o); const parts = C.parts && C.parts[i]; if (parts) { const m4 = new THREE.Matrix4(), z4 = new THREE.Matrix4().makeScale(0, 0, 0); parts.forEach(([mesh, k]) => { mesh.getMatrixAt(k, m4); m4.premultiply(z4); mesh.setMatrixAt(k, m4); mesh.instanceMatrix.needsUpdate = true; }); }
    for (let k = 0; k < 3; k++) bvPart(V, {k: 'dust', x: o.x + (Math.random() - 0.5) * 3, y: o.z + (Math.random() - 0.5) * 3, life: 1.3}); });
}
function dstFrame(S, V) {
  if (!DST.on || !V.parts) return; for (const p of V.parts) if (p.k === 'shell' && p.hit && !p._d) { p._d = 1; dstHit(S, V, p.x2, p.y2, 3, p.sh === 'shell' ? 32 : 14); }
}
const _dstImp = spImpactFx;
spImpactFx = function (V, x, z, big, S, gy, s) { _dstImp(V, x, z, big, S, gy, s); try { dstHit(S, V, x, z, big ? 5 : 1.5, big ? 40 : 10); } catch (e) { } };
const _dstFrame = b3Frame;
b3Frame = function (V, b, g, lines, all) { try { if (B3.active && B3.S && B3.S.bid === V.id) dstFrame(B3.S, V); } catch (e) { } return _dstFrame(V, b, g, lines, all); };
