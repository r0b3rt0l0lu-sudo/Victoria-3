/* ===== TERRENO DESTRUCTIBLE =====
   Los edificios de los pueblos 3D (pueblos3d con `separados`) se dañan con la artillería: cada impacto acumula daño y el edificio se reconstruye con el
   nivel siguiente (1 grietas, 2 tejado hundido y fuego, 3 ruina de muros bajos y escombro). Una ruina ya no tapa del todo: su colisor/cobertura baja a ~1,2 u.
   Entradas: cañones del campo (partículas 'shell' que aterrizan), disparos de artillería controlada (spImpactFx) y, si se quiere, DST.hit(S,V,x,z,r,pow).
   Límite: setos/vallas/muros sueltos no se rompen (solo los edificios). */
const DST = {on: true, th: [25, 55, 90], n: 0};
function dstList(S) {
  if (S._dst) return S._dst; const L = [];
  ((S.vill && S.vill.groups) || []).forEach(P => { if (!P.danarEdificio) return; (P.edificios || []).forEach(e => { if (e.tipo !== 'pozo') L.push({P, e, dmg: (e.danio || 0) * 30, lv: e.danio || 0}); }); });
  return (S._dst = L);
}
function dstHit(S, V, x, z, r, pow) {
  if (!DST.on || !S || !S.vill) return 0; let n = 0;
  dstList(S).forEach(q => {
    const e = q.e, R = Math.hypot(e.ancho, e.fondo) * 0.42 + r, d = Math.hypot(x - e.centro[0], z - e.centro[1]); if (d > R || q.lv >= 3) return;
    q.dmg += pow * (1 - 0.5 * d / R); const lv = q.dmg >= DST.th[2] ? 3 : q.dmg >= DST.th[1] ? 2 : q.dmg >= DST.th[0] ? 1 : 0; if (lv <= q.lv) return;
    q.lv = lv; n++; DST.n++;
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
function dstFrame(S, V) {
  if (!DST.on || !V.parts) return; for (const p of V.parts) if (p.k === 'shell' && p.hit && !p._d) { p._d = 1; dstHit(S, V, p.x2, p.y2, 3, p.sh === 'shell' ? 32 : 14); }
}
const _dstImp = spImpactFx;
spImpactFx = function (V, x, z, big, S, gy, s) { _dstImp(V, x, z, big, S, gy, s); try { dstHit(S, V, x, z, big ? 5 : 1.5, big ? 40 : 10); } catch (e) { } };
const _dstFrame = b3Frame;
b3Frame = function (V, b, g, lines, all) { try { if (B3.active && B3.S && B3.S.bid === V.id) dstFrame(B3.S, V); } catch (e) { } return _dstFrame(V, b, g, lines, all); };
