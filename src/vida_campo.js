/* ===== vida_campo.js — todas las animaciones de Claude Design puestas en el campo de batalla =====
   · Infantería (infanteria3d): descargas por filas, cuerpo a cuerpo emparejado, carga a la bayoneta, duelo de sable del oficial, voz de mando, catalejo y despacho,
     tambor/corneta/gaita en marcha y en parada, escaramuza apoyada, titubeo, encogerse y tambaleo con la moral baja, campamento (sentarse, beber, fumar, escribir)
     mientras no hay enemigo cerca, cautivos escoltados y escoltas tras la batalla.
   · Caballería (caballeria3d): rampa al frenar, giros, persecución del vencido, golpes de jinete contra jinete, cojera, ataque de lanza o sable.
   · Artillería (artilleria3d): enganchar y desenganchar con sus dos servidores de contera, servidores muertos junto a la rueda.
   · Apoyo (apoyo3d): en la retaguardia de cada bando un puesto de socorro (mesa de operaciones, cirujano, camillas, ambulancia, bandera de hospital), carros de
     suministro con mulas, pagaduría, herrador con su caballo y perros; camilleros que acuden a los heridos y columnas de prisioneros al acabar. */
const VC = {on: true, apoyo: true};
const vcOk = (kind, clip) => { try { return !!Troops3D.clipInfo(kind, clip); } catch (e) { return false; } };
function b3V3VidaClip(blk, f, j, era, h1, h2, emp, kind) {
  if (!VC.on || f.flee > 0 || blk.type !== 'inf') return null;
  const V = R.bviz, m = blk.mode, sp = blk.sp || 0, mm = blk.mm === undefined ? 0.8 : blk.mm, row = (j / 4) | 0, arm = era === 'A' ? '_A' : era === 'B' ? '_B' : '_D', H = k => hash2(blk.id * 31 + f.i, j, 200 + k);
  const first = (...ns) => ns.find(n => n && vcOk('fusilero', n)) || null, mus = kind === 'inf_tambor' ? 'tambor' : kind === 'inf_corneta' ? 'corneta' : kind === 'inf_gaitero' ? 'gaita' : null;
  if (V && V.over) { if (V.over.loser === blk.side) return H(2) < 0.4 ? first('capturado_escoltado') : null; return H(2) < 0.3 ? first('escoltar_prisionero') : null; }
  if (mus) return sp > 8 ? first(mus + '_marcha', 'corneta_reposo') : first(mus + '_tocar', mus + '_marcha');
  if (emp === 'Teniente') { if (m === 'charge' || m === 'gallop') return first('alzar_espada_cargar'); if (m === 'melee') return H(4) < 0.5 ? first('duelo_sable_a') : first('voz_mando'); if (sp < 8) { const q = Math.floor(((V && V.t) || 0) / 14 + H(5) * 3) % 3; return q === 0 ? first('senalar_catalejo') : q === 1 ? first('voz_mando') : first('leer_despacho'); } return null; }
  if (m === 'melee') return first(['cc_estocada_a', 'cc_culatazo_a', 'cc_empujon_a', 'cc_estocada_d', 'cc_parada_d', 'cc_parada_a'][Math.floor(H(6) * 6)], 'cc_estocada_a');
  if ((m === 'charge' || m === 'gallop') && sp > 8) return first(['carga_bayoneta_trote', 'carga_bayoneta_galope', 'carga_bayoneta_grito'][Math.floor(H(7) * 3)]);
  if (blk.brk > 0 || m === 'recoil') return first(['tambaleo', 'retroceder', 'dudar'][Math.floor(H(8) * 3)]);
  if (mm < 0.4 && (m === 'fire' || m === 'hold') && H(9) < 0.3) return first(['dudar', 'encogerse'][Math.floor(H(10) * 2)]);
  if (m === 'fire' && sp < 8) { const n = row === 0 ? 'descarga_fila1' : 'descarga_fila2'; return first(n + arm, n + '_D', n + '_A'); }
  if (m === 'skirmish' && sp < 8 && H(11) < 0.5) return first(['apuntar_apoyado_arbol', 'apuntar_apoyado_roca', 'escaramuza_salto_tumbarse'][Math.floor(H(12) * 3)]);
  if ((m === 'hold' || m === 'reserve' || m === 'deploy' || m === 'victory') && sp < 8) { const fd = blk.foe ? Math.hypot(blk.foe.x - blk.x, blk.foe.y - blk.y) : 1e9; if (fd > 300 && H(13) < 0.4) return first(['descansar_sentado', 'beber_sentado', 'fumar_pipa', 'escribir_carta'][Math.floor(H(14) * 4)]); }
  return null;
}
/* ---------- caballería ---------- */
const _b3ClipVC = b3Clip;
b3Clip = function (blk, f, era, cav) {
  const c = _b3ClipVC(blk, f, era, cav); if (!cav || !VC.on || !window.caballeria3d) return c; const now = performance.now(), sp = blk.sp || 0, V = R.bviz, ok = n => vcOk('cab_husar', n), lanza = c.endsWith('_lanza');
  if (!blk._vcT || now - blk._vcT > 250) { blk._spPrev = blk._spCur === undefined ? sp : blk._spCur; blk._spCur = sp; blk._hdPrev = blk._hdCur === undefined ? blk.hd : blk._hdCur; blk._hdCur = blk.hd; blk._vcT = now; if (blk._spPrev > 40 && sp < 22) blk._rampa = now + 1400; }
  if (f.flee > 0) return c; if (V && V.over && V.over.loser !== blk.side) return ok('cab_persecucion') ? 'cab_persecucion' : c;
  if (blk._rampa && now < blk._rampa && ok('cab_rampa')) return 'cab_rampa';
  if (blk.mode === 'melee' && blk.foe && blk.foe.type === 'cav' && ok('cab_golpe_jinete_a')) return (blk.id + f.i) % 2 ? 'cab_golpe_jinete_a' : 'cab_parada_jinete_a';
  if (sp > 8 && blk.d && blk.d.s < 0.35 && ok('cab_cojera')) return 'cab_cojera';
  const dh = ((blk._hdCur - blk._hdPrev + Math.PI * 3) % (Math.PI * 2)) - Math.PI; if (sp > 8 && sp < 60 && Math.abs(dh) > 0.12) { const g = dh > 0 ? 'cab_giro_der' : 'cab_giro_izq'; if (ok(g)) return g; }
  return c;
};
function b3V3CavRs(clip, tU, h1) { if (clip === 'cab_rampa' || clip === 'cab_sable_ataque' || clip === 'cab_lanza_ataque' || clip === 'cab_golpe_jinete_a' || clip === 'cab_parada_jinete_a' || clip === 'cab_salto') { try { const ci = Troops3D.clipInfo('cab_husar', clip); if (ci && ci.loop === false) _b3o.start = tU - ((tU + h1 * 7) % (ci.dur + 1.0)); } catch (e) { } } }
/* ---------- apoyo en la retaguardia, camilleros y prisioneros ---------- */
function b3V3Apoyo(S, V, era, tU, ca) {
  if (!VC.apoyo || !window.apoyo3d) return; const A = apoyo3d, K = Troops3D.KINDS || {}, M = B3_S;
  const tagOf = side => { for (const k of V.blocks.values()) if (k.side === side) return k.tag; return 'GEN'; };
  const add = (kind, clip, x, z, yaw, ph, tag, esc, st0) => { if (!K[kind]) return; const set = b3Set(S, kind, era, tag, null), y = b3H(S.tf, x, z); _b3o.phase = ph; _b3o.h = 0; _b3o.bright = (ph * 7.3) % 1; _b3o.skin = (ph * 4) | 0; _b3o.horse = (ph * 4) | 0; _b3o.start = st0 === undefined ? null : st0; _b3o.variacion = null; set.add(Math.hypot(x - ca.x, y - ca.y, z - ca.z), x, y, z, yaw, (esc || 1) * M, tag, clip, _b3o); };
  const stat = c => /rodar|tren/.test(c) ? 'art_rodar_parado' : /^cab_.*(paso|trote|galope)|escolta/.test(c) ? 'cab_parado' : /arriero|guiar|pescante|marcha/.test(c) ? 'idle' : c;
  const place = (items, bx, bz, yaw, tag, hs, stopped) => items.forEach((it, i) => { const lx = it.x || 0, lz = it.z || 0, c = Math.cos(yaw), s = Math.sin(yaw); add(it.tipo, stopped ? stat(it.clip) : it.clip, bx + (lx * c + lz * s) * M, bz + (-lx * s + lz * c) * M, yaw, hash2(hs, i, 5), tag, (A.TIPOS && A.TIPOS[it.tipo] && A.TIPOS[it.tipo].escala) || 1); });
  if (!S._vcAp) {                                                                                  // posiciones fijas de la retaguardia, deterministas por batalla
    S._vcAp = {}; ['A', 'B'].forEach(side => { const dir = side === 'A' ? 1 : -1, bx = side === 'A' ? 70 : BV_W - 70, h = k => hash2(S.seed || 1, side === 'A' ? 1 : 2, k); S._vcAp[side] = {dir, bx, socorro: [bx, 90 + h(1) * 100], tren: [bx - dir * 18, BV_H * 0.62 + h(2) * 60], pag: [bx + dir * 24, BV_H * 0.45], herr: [bx - dir * 10, BV_H - 90 - h(3) * 40], perro: [bx + dir * 8, 150 + h(4) * 60]}; });
  }
  ['A', 'B'].forEach(side => { const P = S._vcAp[side], tag = tagOf(side), yaw = side === 'A' ? Math.PI / 2 : -Math.PI / 2, hs = side === 'A' ? 11 : 12;
    try { place(A.formacion('puesto_socorro', 1), P.socorro[0], P.socorro[1], yaw, tag, hs, true); } catch (e) { }
    if (R.lowEnd) return;
    try { place(A.formacion('tren', 2), P.tren[0], P.tren[1], yaw, tag, hs + 2, true); } catch (e) { }
    [['pagaduria', P.pag], ['herrar', P.herr]].forEach(([n, pos], q) => { const sc = A.ESCENAS[n]; if (sc) sc.forEach((it, i) => add(it.tipo, it.clip, pos[0], pos[1], yaw + q, hash2(hs + q, i, 7), tag, 1)); });
    add('apo_perro_terrier', 'perro_sentado', P.perro[0], P.perro[1], yaw, 0.3, tag, 0.62); add('apo_perro_mastin', 'perro_parado', P.perro[0] + P.dir * 4, P.perro[1] + 3, yaw, 0.6, tag, 1.05); });
  // camilleros junto a los heridos que aún están en el suelo
  if (V.klist) { let n = 0; V.klist.forEach(e => { if (n >= 4 || !e.wound || tU - e.t0 < 5 || e.hurt) return; n++; const sc = A.ESCENAS.camilla_recoger; if (sc) sc.forEach((it, i) => add(it.tipo, it.clip, e.x + 1.4, e.z, 0.6, hash2(Math.round(e.x), i, 3), e.tag || tagOf('A'), 1, tU - ((tU % 8)))); }); }
  // columna de prisioneros al terminar la batalla: del campo del vencido a la retaguardia del vencedor
  if (V.over && V.over.t > 2) { const loser = V.over.loser, win = loser === 'A' ? 'B' : 'A', Pw = S._vcAp[win], t = Math.min(60, V.over.t - 2) * 1.9, x0 = BV_W / 2 + (loser === 'A' ? -60 : 60), z0 = BV_H * 0.5, x1 = Pw.bx, dx = x1 - x0, L = Math.abs(dx), k = Math.min(t, L - 30) * Math.sign(dx), yaw = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
    try { place(A.formacion('columna_prisioneros', 6), x0 + k, z0, yaw, tagOf(loser), 21, false); } catch (e) { } }
}
const _b3FigVC = b3Fig;
b3Fig = function (S, V, blk, f, era, tU, cp, ca) { _b3FigVC(S, V, blk, f, era, tU, cp, ca); if (S._vcFr !== tU) { S._vcFr = tU; try { b3V3Apoyo(S, V, era, tU, ca); } catch (e) { if (!VC.err) { VC.err = 1; console.warn('apoyo', e); } } } };
