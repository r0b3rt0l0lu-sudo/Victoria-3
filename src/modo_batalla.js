/* ===== MODO BATALLA: combate independiente de la campaña =====
   Pantalla de inicio → «⚔️ Modo Batalla» → constructor (bandos, época, terreno, tamaño, quién ataca, mando) o escenario histórico/aleatorio →
   una sola experiencia continua: despliegue, batalla en 2D/3D con soldados, mando y control de unidades, resultado.
   · Es una partida aparte: el mundo queda congelado (sin economía, diplomacia ni IA de campaña); solo corre el día de batalla.
   · Sin huida: los ejércitos no se retiran por su cuenta ni se puede ordenar la retirada; la batalla acaba cuando un bando queda deshecho
     (organización < 2,5 %), sin divisiones útiles o a la caída de la noche del 6.º día con un bando roto (cerco y persecución ya existentes).
   · Estado Mayor: cada bando genera un plan de batalla (estrategia, ala principal, reserva) según fuerzas, terreno y doctrina; el del enemigo
     se informa en el constructor como inteligencia estimada.
   · Escenarios: Waterloo, Borodinó, Solferino, Gettysburg, Königgrätz, Sedán, Verdún, Stalingrado, Normandía y generador aleatorio. */
const BM = {
  on: false, cfg: null, manual: [],
  sizes: {peq: {n: 1, d: [4, 1, 1], nom: 'Pequeña · 1 cuerpo de 6 divisiones'}, med: {n: 2, d: [6, 2, 2], nom: 'Media · 2 cuerpos de 10 divisiones'}, gra: {n: 4, d: [5, 1, 2], nom: 'Campal · 4 cuerpos de 8 divisiones'}},
  terrenos: {
    campo: {bio: 1, nom: 'Campo abierto con aldeas', fort: false}, alturas: {bio: 7, nom: 'Colinas y alturas', fort: false}, bosque: {bio: 6, nom: 'Bosques y marismas', fort: false},
    pueblo: {bio: 1, nom: 'Pueblos y casas', fort: false, pueblo: true}, fuerte: {bio: 1, nom: 'Asalto a un fuerte', fort: true}, nieve: {bio: 8, nom: 'Montaña nevada', fort: false}, desierto: {bio: 3, nom: 'Desierto y dunas', fort: false}, rio: {bio: 2, nom: 'Paso de un río', fort: false}
  },
  esc: [
    {id: 'waterloo', nom: 'Waterloo · 1815', y: 1815, A: ['GBR'], B: ['FRA'], att: 'B', ter: 'pueblo', size: 'gra', txt: 'Napoleón ataca la línea de Wellington en la cresta de Mont-Saint-Jean. Hougoumont y La Haye Sainte estrechan el frente.'},
    {id: 'borodino', nom: 'Borodinó · 1812', y: 1812, A: ['RUS'], B: ['FRA'], att: 'B', ter: 'fuerte', size: 'gra', txt: 'La Grande Armée contra los reductos rusos. Ataque frontal costoso sin victoria decisiva.'},
    {id: 'solferino', nom: 'Solferino · 1859', y: 1859, A: ['FRA'], B: ['AUS', 'AUT'], att: 'A', ter: 'alturas', size: 'gra', txt: 'Franceses contra los austriacos en las colinas: fusil rayado frente al avancarga.'},
    {id: 'gettysburg', nom: 'Gettysburg · 1863', y: 1863, A: ['USA'], B: ['CSA', 'USA'], att: 'B', ter: 'alturas', size: 'gra', txt: 'La Unión defiende la loma del cementerio; los confederados atacan la línea. La carga de Pickett.'},
    {id: 'koniggratz', nom: 'Königgrätz · 1866', y: 1866, A: ['AUS', 'AUT'], B: ['PRU', 'GER'], att: 'B', ter: 'campo', size: 'gra', txt: 'Fusil de aguja contra columnas de choque. Los prusianos llegan por el flanco.'},
    {id: 'sedan', nom: 'Sedán · 1870', y: 1870, A: ['FRA'], B: ['PRU', 'GER'], att: 'B', ter: 'alturas', size: 'gra', txt: 'Cerco de las fuerzas francesas por la artillería de acero prusiana.'},
    {id: 'verdun', nom: 'Verdún · 1916', y: 1916, A: ['FRA'], B: ['GER', 'PRU'], att: 'B', ter: 'fuerte', size: 'med', txt: 'Asalto a los fuertes bajo un cañoneo constante; trinchera, ametralladora y gas.'},
    {id: 'stalingrado', nom: 'Stalingrado · 1942', y: 1942, A: ['URS', 'RUS'], B: ['GER', 'PRU'], att: 'B', ter: 'pueblo', size: 'med', txt: 'Combate casa por casa; defensores aferrados a las ruinas.'},
    {id: 'normandia', nom: 'Normandía · 1944', y: 1944, A: ['GER', 'PRU'], B: ['USA', 'GBR'], att: 'B', ter: 'bosque', size: 'med', txt: 'Bocage, setos y carros; los atacantes aliados con superioridad aérea y artillera.'},
    {id: 'austerlitz', nom: 'Austerlitz · 1805', y: 1805, A: ['RUS'], B: ['FRA'], att: 'A', ter: 'alturas', size: 'gra', txt: 'Napoleón cede la meseta de Pratzen para atraer a los aliados y los destroza en el centro.'},
    {id: 'ayacucho', nom: 'Ayacucho · 1824', y: 1824, A: ['SPA'], B: ['COL', 'PER'], att: 'B', ter: 'alturas', size: 'med', txt: 'La última gran batalla de la independencia sudamericana, en la altiplanicie andina.'},
    {id: 'maipu', nom: 'Maipú · 1818', y: 1818, A: ['SPA'], B: ['CHL', 'ARG'], att: 'B', ter: 'alturas', size: 'peq', txt: 'El Ejército de los Andes cierra el paso a los realistas y asegura la independencia de Chile.'},
    {id: 'leipzig', nom: 'Leipzig · 1813', y: 1813, A: ['FRA'], B: ['PRU', 'RUS', 'AUS'], att: 'B', ter: 'pueblo', size: 'gra', txt: 'La Batalla de las Naciones: Napoleón, rodeado por cuatro ejércitos, resiste tres días en las afueras de la ciudad.'},
    {id: 'konya', nom: 'Konya · 1832', y: 1832, A: ['OTT'], B: ['EGY'], att: 'B', ter: 'campo', size: 'med', txt: 'Ibrahim Pachá derrota al ejército del sultán en Anatolia con infantería y artillería modernas.'},
    {id: 'alamo', nom: 'El Álamo · 1836', y: 1836, A: ['TEX'], B: ['MEX'], att: 'B', ter: 'fuerte', size: 'peq', txt: 'Una guarnición pequeña tras los muros de una misión contra el ejército de Santa Anna.'},
    {id: 'sanjacinto', nom: 'San Jacinto · 1836', y: 1836, A: ['MEX'], B: ['TEX'], att: 'B', ter: 'campo', size: 'peq', txt: 'Ataque por sorpresa a media tarde sobre el campamento mexicano: la batalla dura dieciocho minutos.'},
    {id: 'isly', nom: 'Isly · 1844', y: 1844, A: ['MOR'], B: ['FRA'], att: 'B', ter: 'campo', size: 'med', txt: 'Bugeaud forma sus cuadros contra la inmensa caballería marroquí y ataca al campamento del príncipe.'},
    {id: 'chillianwala', nom: 'Chillianwala · 1849', y: 1849, A: ['SIK'], B: ['GBR'], att: 'B', ter: 'bosque', size: 'med', txt: 'El ejército sij, disciplinado y con artillería potente, aguanta a los británicos entre la maleza.'},
    {id: 'alma', nom: 'El Alma · 1854', y: 1854, A: ['RUS'], B: ['GBR', 'FRA'], att: 'B', ter: 'alturas', size: 'med', txt: 'Crimea: los aliados asaltan las alturas del río Alma con el fusil Minié contra el mosquete ruso.'},
    {id: 'inkerman', nom: 'Inkerman · 1854', y: 1854, A: ['GBR'], B: ['RUS'], att: 'B', ter: 'bosque', size: 'med', txt: 'Batalla de los soldados en la niebla: ataque ruso por sorpresa sobre las líneas británicas.'},
    {id: 'sebastopol', nom: 'Sebastopol · 1855', y: 1855, A: ['RUS'], B: ['FRA', 'GBR'], att: 'B', ter: 'fuerte', size: 'med', txt: 'Asalto al Malakoff y al Redan tras un año de asedio y cañoneo.'},
    {id: 'magenta', nom: 'Magenta · 1859', y: 1859, A: ['AUS'], B: ['FRA'], att: 'B', ter: 'campo', size: 'med', txt: 'Los franceses cruzan el Tesino y se pelea por el canal y los pueblos con bayoneta y fusil rayado.'},
    {id: 'fredericksburg', nom: 'Fredericksburg · 1862', y: 1862, A: ['CSA'], B: ['USA'], att: 'B', ter: 'alturas', size: 'gra', txt: 'Oleadas de infantería azul contra el muro de piedra de Marye\'s Heights: un ataque suicida.'},
    {id: 'gravelotte', nom: 'Gravelotte · 1870', y: 1870, A: ['FRA'], B: ['PRU', 'GER'], att: 'B', ter: 'pueblo', size: 'gra', txt: 'El chassepot francés contra la artillería Krupp: la guardia prusiana es diezmada en Saint-Privat.'},
    {id: 'plevna', nom: 'Plevna · 1877', y: 1877, A: ['OTT'], B: ['RUS'], att: 'B', ter: 'fuerte', size: 'med', txt: 'Osman Pachá, con rifles Peabody y reductos, rechaza tres asaltos rusos.'},
    {id: 'isandlwana', nom: 'Isandlwana · 1879', y: 1879, A: ['GBR'], B: ['ZUL'], att: 'B', ter: 'alturas', size: 'med', txt: 'Los impi zulúes rodean un campamento británico mal fortificado: «cuernos del búfalo».'},
    {id: 'rorkesdrift', nom: 'Rorke\'s Drift · 1879', y: 1879, A: ['GBR'], B: ['ZUL'], att: 'B', ter: 'fuerte', size: 'peq', txt: 'Un puesto de misión defendido con cajas de galleta y fusiles Martini-Henry durante toda la noche.'},
    {id: 'adwa', nom: 'Adua · 1896', y: 1896, A: ['ETH'], B: ['ITA', 'SAR'], att: 'B', ter: 'alturas', size: 'med', txt: 'Menelik II aplasta a la columna italiana entre las montañas: Etiopía conserva su independencia.'},
    {id: 'mukden', nom: 'Mukden · 1905', y: 1905, A: ['RUS'], B: ['JAP'], att: 'B', ter: 'campo', size: 'gra', txt: 'La mayor batalla anterior a 1914: ametralladoras, alambre y artillería de tiro rápido en Manchuria.'},
    {id: 'tannenberg', nom: 'Tannenberg · 1914', y: 1914, A: ['RUS'], B: ['GER', 'PRU'], att: 'B', ter: 'bosque', size: 'gra', txt: 'Hindenburg y Ludendorff envuelven al Segundo Ejército ruso entre lagos y bosques.'},
    {id: 'marne', nom: 'El Marne · 1914', y: 1914, A: ['FRA'], B: ['GER', 'PRU'], att: 'A', ter: 'campo', size: 'gra', txt: 'Los franceses frenan el avance alemán sobre París; llegan refuerzos en taxis.'},
    {id: 'somme', nom: 'El Somme · 1916', y: 1916, A: ['GER', 'PRU'], B: ['GBR'], att: 'B', ter: 'fuerte', size: 'gra', txt: 'Una semana de cañoneo y 60.000 bajas británicas el primer día contra trincheras profundas.'},
    {id: 'caporetto', nom: 'Caporetto · 1917', y: 1917, A: ['ITA', 'SAR'], B: ['AUS', 'GER'], att: 'B', ter: 'alturas', size: 'med', txt: 'Tropas de asalto y gas rompen el frente italiano en los Alpes e infiltran las líneas.'},
    {id: 'passchendaele', nom: 'Passchendaele · 1917', y: 1917, A: ['GER', 'PRU'], B: ['GBR'], att: 'B', ter: 'bosque', size: 'med', txt: 'Barro, cráteres y cañoneo incesante: tres meses para ganar unos kilómetros.'},
    {id: 'alamein', nom: 'El Alamein · 1942', y: 1942, A: ['GBR'], B: ['GER', 'PRU'], att: 'B', ter: 'desierto', size: 'med', txt: 'Montgomery detiene a Rommel entre campos de minas y dunas: el giro de la guerra en África.'},
    {id: 'kursk', nom: 'Kursk · 1943', y: 1943, A: ['URS', 'RUS'], B: ['GER', 'PRU'], att: 'B', ter: 'campo', size: 'gra', txt: 'La mayor batalla de carros: líneas defensivas en profundidad contra la Ciudadela alemana.'},
    {id: 'ardenas', nom: 'Las Ardenas · 1944', y: 1944, A: ['USA'], B: ['GER', 'PRU'], att: 'B', ter: 'nieve', size: 'med', txt: 'La última ofensiva alemana en un invierno helado y niebla que impide el apoyo aéreo.'}
  ]
};
const bmEra = (e, k) => !k || (k === 'a' ? e.y <= 1830 : k === 'b' ? e.y > 1830 && e.y <= 1870 : k === 'c' ? e.y > 1870 && e.y < 1914 : e.y >= 1914);
const bmTag = list => list.find(t => G.C[t] && G.C[t].states && G.C[t].states.length) || list.find(t => G.C[t]) || null;
const bmTechsAt = y => ['percussion_cap', 'rifled_muskets', 'breech_loaders', 'steel_artillery', 'machine_guns', 'tanks', 'chemical_weapons', 'mechanized_infantry', 'radio'].filter((t, i) => TECH[t] && y >= [1840, 1855, 1866, 1880, 1885, 1917, 1915, 1939, 1925][i]);
/* ---------- Estado Mayor: plan de batalla de un bando ---------- */
function bmPlan(b, side, cfg) {
  const own = b[side].map(armyById).filter(Boolean), foe = b[side === 'A' ? 'B' : 'A'].map(armyById).filter(Boolean), cnt = (L, k) => L.reduce((n, a) => n + a.divs.filter(d => dKind(d) === k).length, 0), tot = L => Math.max(1, L.reduce((n, a) => n + a.divs.length, 0));
  const fo = {inf: cnt(own, 'inf'), cav: cnt(own, 'cav'), art: cnt(own, 'art')}, to = tot(own), tf = tot(foe), ratio = own.reduce((n, a) => n + armyStr(a) * a.divs.length, 0) / Math.max(0.3, foe.reduce((n, a) => n + armyStr(a) * a.divs.length, 0)), att = b.att === side, bio = MAP.provs[b.prov].biome, hills = bio === 7 || bio === 8, fort = (b.forts || []).some(f => f.side === side);
  let k, why;
  if (!att && (hills || fort)) { k = 'hold'; why = 'defiende la posición elevada y deja que el enemigo se desgaste contra su línea'; }
  else if (!att) { k = 'skirmish'; why = 'defiende con escaramuzadores adelantados y contraataca al romper el empuje'; }
  else if (fo.art / to >= 0.18) { k = 'barrage'; why = 'abre con un cañoneo concentrado y lanza la infantería sobre el sector quebrado'; }
  else if (fo.cav / to >= 0.12 && ratio >= 0.85) { k = 'flank'; why = 'fija el centro y envuelve por un ala con la caballería'; }
  else if (ratio >= 1.4) { k = 'frontal'; why = 'aprovecha su superioridad con un ataque frontal en varias oleadas'; }
  else if (ratio < 0.7) { k = 'charge'; why = 'juega todo a una carga masiva antes de que la inferioridad lo decida'; }
  else { k = 'frontal'; why = 'ataca de frente apoyado por la artillería'; }
  const ala = ['izquierda', 'derecha'][(b.id + (side === 'A' ? 1 : 0)) % 2], res = fo.cav + Math.round(fo.inf * 0.15);
  return {k, ala, reserva: res, text: `Plan del Estado Mayor ${G.C[side === 'A' ? b.A0 : b.B0].name}: ${STRATS[k].name.toLowerCase()} — ${why}. Esfuerzo principal por el ala ${ala}; reserva de ${res} divisiones.`};
}
/* ---------- construcción de la batalla ---------- */
function bmComp(size, era, cuerpo) { const S = BM.sizes[size], d = S.d.slice(); if (cuerpo % 2 === 1) { d[2] = Math.max(1, d[2] - 1); d[0]++; } return d; }
function bmProv(terr, seed) {
  const T = BM.terrenos[terr] || BM.terrenos.campo, ids = []; MAP.provs.forEach((p, i) => { if (p && p.biome === T.bio) ids.push(i); });
  if (!ids.length) MAP.provs.forEach((p, i) => { if (p) ids.push(i); }); return ids[Math.floor(hash2(seed, 77, 3) * ids.length)];
}
function bmCreate(cfg) {
  const A = cfg.A, B = cfg.B; if (!G.C[A] || !G.C[B] || A === B) return {ok: false, msg: 'Elige dos países distintos.'};
  G.bmode = true; G.noOffers = true; G.pendingEvent = null; G.date.y = cfg.y; try { applyEraNames(cfg.y); } catch (e) { } G.date.m = Math.min(11, G.date.m || 0);
  [A, B].forEach(t => { const c = G.C[t]; bmTechsAt(cfg.y).forEach(t => { if (c.techs.add) c.techs.add(t); else if (!c.techs.includes(t)) c.techs.push(t); }); c.bloc = null; try { recalcMods(c); } catch (e) { } });
  G.armies = G.armies.filter(a => !a._bm); G.battles = G.battles.filter(x => !x.modo);
  const seed = cfg.seed || Math.floor(Math.random() * 1e6), prov = bmProv(cfg.ter, seed); G.pacts = (G.pacts || []).filter(p => ![A, B].includes(p.a) && ![A, B].includes(p.b));
  const w = declareWar(A, B, 'humiliate', [], {free: true}); if (w && w.ok === false) { if (!G.hostile) G.hostile = new Set(); G.hostile.add(A + '|' + B); G.hostile.add(B + '|' + A); }
  const mk = (tag, nm) => { const ids = [], N = BM.sizes[cfg.size].n; for (let k = 0; k < N; k++) { const [ni, nc, na] = bmComp(cfg.size, cfg.y, k), divs = []; for (let i = 0; i < ni; i++) divs.push(mkDivision('inf', cfg.tr)); for (let i = 0; i < nc; i++) divs.push(mkDivision('cav', cfg.tr)); for (let i = 0; i < na; i++) divs.push(mkDivision('art', cfg.tr));
    if (cfg.y >= 1939 && DIVS.tank && k % 2 === 0) divs.push(mkDivision('tank', cfg.tr)); divs.forEach(d => { d.tr = Math.min(1, Math.max(0.1, cfg.tr + (Math.random() - 0.5) * 0.2)); });
    const a = mkArmy(tag, prov, divs, `${k + 1}.º Cuerpo`); a._bm = 1; a.arrived = G.date.t + (nm ? 0 : 0); ids.push(a.id); } return ids; };
  const idA = mk(A, 0), idB = mk(B, 1), attack = cfg.att === 'A' ? 'A' : cfg.att === 'B' ? 'B' : (Math.random() < 0.5 ? 'A' : 'B');
  const bt = {id: G.nextBattleId++, prov, state: provState(prov), A: idA, B: idB, A0: A, B0: B, day: 0, att: attack, hist: [], modo: {cfg, seed}};
  G.battles.push(bt); [...idA, ...idB].forEach(id => { const a = armyById(id); a.battle = bt.id; a.path = []; a.loc = prov; a.arrived = G.date.t; });
  if (cfg.ter === 'fuerte' && typeof tacAddFort === 'function') { const def = attack === 'A' ? 'B' : 'A'; try { tacAddFort(bt, def, 'fort', def === 'B' ? 1400 : 520, 210, 0); } catch (e) { } }
  bt.strA = bmPlan(bt, 'A', cfg).k; bt.strB = bmPlan(bt, 'B', cfg).k; bt.plan = {A: bmPlan(bt, 'A', cfg), B: bmPlan(bt, 'B', cfg)};
  return {ok: true, b: bt};
}
function bmGo(cfg) {
  try { localStorage.setItem('victoria-tut', 'no'); } catch (e) { }
  G.bmode = true; BM.on = true; if (!UI.started) { UI.startTag = cfg.A; startGame(); } G.scenYear = -1;
  G.player = cfg.A; G.tags.forEach(t => { G.C[t].ai = t !== cfg.A; });
  const r = bmCreate(cfg); if (!r.ok) { toast('⚠️', r.msg); return; }
  try { battleDay(r.b); } catch (e) { console.warn('preparación', e); }                      // abre la fase de preparación (despliegue libre) con la IA ya fortificada
  BM.on = true; BM.cfg = cfg; document.body.classList.add('bmode'); const ov = document.getElementById('bmov'); if (ov) ov.remove();
  G.paused = false; UI.speed = Math.max(UI.speed || 1, 1); UI.battle = r.b.id; R.bv3d = true; R.b3Dead = false; try { renderBattlePanel(); } catch (e) { console.warn(e); }
  toast('⚔️', `Modo Batalla: ${G.C[cfg.A].name} contra ${G.C[cfg.B].name}. ${r.b.plan[cfg.att === 'B' ? 'A' : 'B'] ? '' : ''}Pulsa «Tomar el control y combatir» para entrar en la piel de un soldado.`);
  try { bmIntel(r.b); } catch (e) { }
}
function bmIntel(b) { const e = b.plan[b.A0 === G.player ? 'B' : 'A']; if (e) setTimeout(() => toast('🧭', 'Inteligencia: ' + e.text), 1200); }
/* ---------- mundo congelado ---------- */
const _advanceDayBM = advanceDay;
advanceDay = function () {
  if (!G.bmode) return _advanceDayBM();
  const d = G.date; d.t++; d.d++; const dim = DAYS_IN_MONTH[d.m] + (d.m === 1 && isLeap(d.y) ? 1 : 0); if (d.d > dim) { d.d = 1; d.m++; if (d.m > 11) { d.m = 0; d.y = d.y; } }
  militaryDay();
};
// sin huida: sin retirada ordenada ni desesperada; la batalla se decide por aniquilación del bando
if (typeof ACT !== 'undefined') { const _r = ACT.bvretreat; ACT.bvretreat = function () { const b = typeof UI !== 'undefined' && G.battles.find(x => x.id === UI.battle); if (b && b.modo) { toast('🚫', 'En el Modo Batalla no hay retirada: se pelea hasta el final.'); return; } return _r && _r.apply(this, arguments); }; }
const _battleDayBM = battleDay;
battleDay = function (b) {
  if (!b.modo) return _battleDayBM(b);
  b.noRetreat = true; const was = {A: b.retreatA, B: b.retreatB}; b.retreatA = b.retreatB = false;
  _battleDayBM(b); if (b.ended) return;
};
const _endBattleBM = endBattle;
endBattle = function (b, winner) {
  if (b.modo && !b.bmDone) {
    const A = b.A.map(armyById).filter(Boolean), B = b.B.map(armyById).filter(Boolean), org = (L, k) => L.length ? sideStats(b, k, true).org : 0, oA = org(A, b.A), oB = org(B, b.B), act = L => L.some(a => a.divs.some(d => (typeof divFrac === 'function' ? divFrac(d) : 1) > 0));
    const crush = Math.min(oA, oB) < 0.025 || !act(A) || !act(B) || b.day >= 14 || b.objEnd;
    if (!crush) { b.retreatA = b.retreatB = b.orderly = false; return; }          // nadie se va: sigue la lucha
    b.bmDone = true; _endBattleBM(b, winner); setTimeout(() => bmResult(b, winner), 900); return;
  }
  return _endBattleBM(b, winner);
};
/* ---------- resultado ---------- */
function bmResult(b, winner) {
  const cfg = (b.modo && b.modo.cfg) || {}, W = winner === 'A' ? b.A0 : b.B0, L = winner === 'A' ? b.B0 : b.A0, lostW = Math.round(winner === 'A' ? b.lostA : b.lostB), lostL = Math.round(winner === 'A' ? b.lostB : b.lostA);
  let h = document.getElementById('bmres'); if (h) h.remove(); h = document.createElement('div'); h.id = 'bmres'; h.className = 'bm-ov';
  h.innerHTML = `<div class="bm-box"><h2>${W === G.player ? '🏆 Victoria' : '🏳️ Derrota'} · ${G.C[W].name} vence a ${G.C[L].name}</h2><p class="bm-sub">${cfg.nom || 'Batalla'} · ${b.day} día${b.day === 1 ? '' : 's'} de combate</p>
   <div class="bm-grid"><div><small>Bajas de ${G.C[W].name}</small><b>${fmtN(lostW, 1)}</b></div><div><small>Bajas de ${G.C[L].name}</small><b>${fmtN(lostL, 1)}</b></div><div><small>Plan del vencedor</small><b>${STRATS[(b['str' + winner] || 'frontal')].name}</b></div><div><small>Plan del vencido</small><b>${STRATS[(b['str' + (winner === 'A' ? 'B' : 'A')] || 'frontal')].name}</b></div></div>
   <p class="bm-sub">${(b.plan && b.plan[winner] && b.plan[winner].text) || ''}</p>${b.obj ? `<p class="bm-sub"><b>🎯 Objetivo (${OBJ.KINDS[b.obj.kind]}):</b> ${b.obj.st === 'ok' ? '✔ cumplido — ' + b.obj.res : b.obj.st === 'fail' ? '✘ fracasado — ' + b.obj.res : 'sin resolver'}</p>` : ''}
   <div class="bm-btns"><button class="primary" data-act="bmagain">⚔️ Otra batalla</button><button data-act="bmquit">🏠 Menú principal</button><button data-act="bmmanual">📖 Manual de batalla</button><button data-act="bmhide">Ver el campo</button></div></div>`;
  document.body.appendChild(h);
}
/* ---------- interfaz ---------- */
(function () {
  const st = document.createElement('style');
  st.textContent = `.bm-ov{position:fixed;inset:0;z-index:9000;background:rgba(6,10,16,.88);display:flex;align-items:center;justify-content:center;padding:16px}
.bm-box{width:min(1040px,100%);max-height:94vh;overflow:auto;background:var(--sup-1,#111c28);border:1px solid var(--filete,#8a6c2c);box-shadow:var(--sombra-3);padding:22px 26px;color:var(--tx-1,#efe3c6)}
.bm-box h2{font-family:var(--f-tit,serif);letter-spacing:.14em;text-transform:uppercase;color:var(--tx-tit,#e0c27a);margin:0 0 4px;font-size:22px}.bm-sub{color:var(--tx-2,#cdbd96);margin:4px 0 12px}
.bm-cols{display:grid;grid-template-columns:1fr 1fr;gap:14px 26px}@media(max-width:800px){.bm-cols{grid-template-columns:1fr}}
.bm-f{display:flex;flex-direction:column;gap:5px}.bm-f>small{letter-spacing:.1em;text-transform:uppercase;color:var(--tx-3,#9a9078);font-size:11px}
.bm-f select{background:var(--sup-0,#0b121a);color:var(--tx-1);border:1px solid var(--filete-suave,#555);padding:7px 8px;font-size:14px}
.bm-box .seg{flex-wrap:wrap}.bm-box .seg button{flex:1 1 auto}
.bm-filt{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.bm-filt button{padding:4px 10px;font-size:12px}.bm-filt button.on{border-color:var(--laton-300,#e0c27a);background:var(--sup-3,#223850)}.bm-meta{display:block;color:#9fb0c0;font-size:11px;margin:1px 0 3px}.bm-esc{max-height:34vh;overflow:auto;padding-right:4px;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;margin:6px 0 14px}
.bm-card{border:1px solid var(--filete-suave,#555);background:var(--sup-2,#18283a);padding:9px 10px;cursor:pointer;text-align:left}.bm-card:hover{border-color:var(--laton-500,#b8903e)}.bm-card.on{border-color:var(--laton-300,#e0c27a);background:var(--sup-3,#223850)}
.bm-card b{display:block;font-family:var(--f-cap,serif);color:var(--tx-tit,#e0c27a)}.bm-card span{font-size:12px;color:var(--tx-2)}
.bm-btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}.bm-btns button{padding:10px 16px}
.bm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:12px 0}.bm-grid div{background:var(--sup-2,#18283a);padding:10px}.bm-grid small{display:block;color:var(--tx-3);font-size:11px;text-transform:uppercase;letter-spacing:.08em}.bm-grid b{font-size:18px}
.bm-intel{background:rgba(0,0,0,.25);border-left:3px solid var(--laton-500,#b8903e);padding:8px 12px;margin:8px 0;font-size:13px;color:var(--tx-2)}
.bmode #hud{display:none!important}`;
  document.head.appendChild(st);
})();
function bmCfgDefault() { const s = UI.startTag || G.player || G.tags[0], list = G.tags.filter(t => G.C[t].states.length).sort((a, b) => G.C[a].rank - G.C[b].rank), o = list.find(t => t !== s) || list[1]; return {A: s, B: o, y: G.date.y, size: 'med', ter: 'campo', att: 'azar', tr: 0.5, dif: 1, real: false, seed: 0, nom: 'Batalla personalizada', esc: ''}; }
function bmOpen() {
  BM.cfg = BM.cfg || bmCfgDefault(); let ov = document.getElementById('bmov'); if (!ov) { ov = document.createElement('div'); ov.id = 'bmov'; ov.className = 'bm-ov'; document.body.appendChild(ov); } bmRender();
}
function bmRender() {
  const ov = document.getElementById('bmov'); if (!ov) return; const c = BM.cfg, tags = G.tags.filter(t => G.C[t].states.length).sort((a, b) => G.C[a].name.localeCompare(G.C[b].name));
  const opt = (sel) => tags.map(t => `<option value="${t}" ${t === sel ? 'selected' : ''}>${G.C[t].name}</option>`).join(''), seg = (k, items, cur) => `<div class="seg">${items.map(([v, n, tip]) => `<button class="${cur === v ? 'on' : ''}" data-act="bmset" data-k="${k}" data-v="${v}" ${tip ? `data-tip="${escA(tip)}"` : ''}>${n}</button>`).join('')}</div>`;
  const tmp = {id: 0}; let prev = '';
  ov.innerHTML = `<div class="bm-box"><h2>⚔️ Modo Batalla</h2><p class="bm-sub">Una batalla campal vivida como un soldado más, sin campaña. Los jefes dirigen a los ejércitos; tú combates. El enemigo no huye: se pelea hasta el final.</p>
   <div class="bm-filt">${[['', 'Todas'], ['a', 'Napoleónicas · hasta 1830'], ['b', '1831–1870'], ['c', '1871–1913'], ['d', 'Guerras mundiales']].map(([k, n]) => `<button class="${(BM.filt || '') === k ? 'on' : ''}" data-act="bmfilt" data-k="${k}">${n}</button>`).join('')}</div><div class="bm-esc">${BM.esc.filter(e => bmEra(e, BM.filt || '')).sort((a, b) => a.y - b.y).map(e => `<button class="bm-card ${c.esc === e.id ? 'on' : ''}" data-act="bmesc" data-id="${e.id}"><b>${e.nom}</b><small class="bm-meta">${BM.sizes[e.size].nom.split(' · ')[0]} · ${BM.terrenos[e.ter].nom.split(' ')[0]}</small><span>${e.txt}</span></button>`).join('')}<button class="bm-card" data-act="bmrand"><b>🎲 Aleatoria</b><span>Dos países, época, terreno y tamaño al azar.</span></button></div>
   <div class="bm-cols">
    <div class="bm-f"><small>Tu ejército (bando A)</small><select data-act="bmsel" data-k="A">${opt(c.A)}</select></div>
    <div class="bm-f"><small>Ejército enemigo (bando B)</small><select data-act="bmsel" data-k="B">${opt(c.B)}</select></div>
    <div class="bm-f"><small>Época</small>${seg('y', [[1815, '1815'], [1836, '1836'], [1859, '1859'], [1866, '1866'], [1870, '1870'], [1900, '1900'], [1916, '1916'], [1942, '1942']], c.y)}</div>
    <div class="bm-f"><small>Tamaño</small>${seg('size', Object.keys(BM.sizes).map(k => [k, BM.sizes[k].nom]), c.size)}</div>
    <div class="bm-f"><small>Terreno</small>${seg('ter', Object.keys(BM.terrenos).map(k => [k, BM.terrenos[k].nom]), c.ter)}</div>
    <div class="bm-f"><small>Quién ataca</small>${seg('att', [['A', 'Yo'], ['B', 'El enemigo'], ['azar', 'Al azar']], c.att)}</div>
    <div class="bm-f"><small>Dificultad</small>${seg('dif', [[0, 'Fácil'], [1, 'Normal'], [2, 'Difícil']], c.dif === undefined ? 1 : c.dif)}</div>
    <div class="bm-f"><small>Instrucción de las tropas</small>${seg('tr', [[0.25, 'Reclutas'], [0.5, 'Regulares'], [0.75, 'Veteranos'], [0.95, 'Élite']], c.tr)}</div>
   </div>
   <div class="bm-intel" id="bm-intel">${bmIntelHtml()}</div>
   <div class="bm-btns"><button class="primary big" data-act="bmgo">⚔️ ¡A la batalla!</button><button data-act="bmmanual">📖 Manual de batalla</button><button data-act="bmquit">⬅ Volver</button></div></div>`;
}
function bmIntelHtml() {
  const c = BM.cfg; try { const A = c.A, B = c.B, fake = {id: 7, prov: bmProv(c.ter, 1), A: [], B: [], A0: A, B0: B, att: c.att === 'B' ? 'B' : 'A', forts: []}; const dA = BM.sizes[c.size].d.reduce((x, y) => x + y, 0) * BM.sizes[c.size].n;
    return `<b>Terreno:</b> ${BM.terrenos[c.ter].nom} · <b>Época:</b> ${c.y} · <b>Fuerza por bando:</b> ≈ ${dA} divisiones · <b>Ataca:</b> ${c.att === 'A' ? G.C[A].name : c.att === 'B' ? G.C[B].name : 'se sortea'} ${c.esc ? `<br><i>${(BM.esc.find(e => e.id === c.esc) || {}).txt || ''}</i>` : ''}<br><small>El Estado Mayor de cada bando generará su plan al empezar (visible como «inteligencia» para el enemigo).</small>`; } catch (e) { return ''; }
}
Object.assign(ACT, {
  bmode: () => bmOpen(), bmquit: () => { try { sessionStorage.removeItem('bm-open'); } catch (e) { } if (BM.on) location.reload(); else { const o = document.getElementById('bmov'); if (o) o.remove(); } },
  bmagain: () => { try { sessionStorage.setItem('bm-open', '1'); } catch (e) { } location.reload(); }, bmhide: () => { const o = document.getElementById('bmres'); if (o) o.remove(); },
  bmset: d => { let v = d.v; if (v === 'true') v = true; else if (v === 'false') v = false; else if (!isNaN(+v) && d.k !== 'att' && d.k !== 'ter' && d.k !== 'size') v = +v; BM.cfg[d.k] = v; BM.cfg.esc = ''; bmRender(); },
  bmsel: (d, el) => { BM.cfg[d.k] = el.value; BM.cfg.esc = ''; bmRender(); },
  bmfilt: d => { BM.filt = d.k; bmRender(); },
  bmesc: d => { const e = BM.esc.find(x => x.id === d.id); if (!e) return; const A = bmTag(e.A), B = bmTag(e.B.filter(t => t !== A)) || bmTag(e.B); if (!A || !B || A === B) { toast('⚠️', 'En este mundo no están los países del escenario; elige otros bandos.'); }
    Object.assign(BM.cfg, {A: A || BM.cfg.A, B: (B && B !== A) ? B : BM.cfg.B, y: e.y, ter: e.ter, size: e.size, att: e.att, esc: e.id, nom: e.nom, tr: 0.6}); bmRender(); },
  bmrand: () => { const tags = G.tags.filter(t => G.C[t].states.length), p = a => a[Math.floor(Math.random() * a.length)], A = p(tags); let B = p(tags); while (B === A) B = p(tags);
    Object.assign(BM.cfg, {A, B, y: p([1836, 1859, 1866, 1900, 1916, 1942]), ter: p(Object.keys(BM.terrenos)), size: p(['med', 'gra']), att: 'azar', esc: '', nom: 'Batalla aleatoria', tr: p([0.25, 0.5, 0.75]), seed: Math.floor(Math.random() * 1e6)}); bmRender(); },
  bmgo: () => bmGo(BM.cfg),
  bmmanual: () => bmManual()
});
/* ---------- manual del modo ---------- */
BM.manual = [
  ['Qué es el Modo Batalla', `<p>Una batalla campal independiente de la campaña: eliges bandos, época, terreno y tamaño (o un escenario histórico) y combates de principio a fin. El mundo queda congelado: no hay economía ni diplomacia, solo el campo.</p><p>La batalla es <b>continua</b>: despliegue, fuego de artillería, avance, combate decisivo, ruptura y persecución. No hay retirada: se pelea hasta que un ejército queda deshecho.</p>`],
  ['Constructor y escenarios', `<p><b>Escenarios históricos</b>: Waterloo (1815), Borodinó (1812), Solferino (1859), Gettysburg (1863), Königgrätz (1866), Sedán (1870), Verdún (1916), Stalingrado (1942) y Normandía (1944). Cada uno fija época, bandos, terreno, tamaño y quién ataca. Si el mundo no tiene los países originales se sustituyen por los más cercanos.</p><p><b>Aleatoria</b>: sortea países, época, terreno, tamaño e instrucción. <b>Tamaño</b>: pequeña (6 divisiones), media (2 cuerpos de 10) o campal (4 cuerpos de 8).</p>`],
  ['Los jefes y el mando', `<p>Tú no das órdenes de ejército: eres un <b>soldado raso</b>. Cada bando genera un plan de batalla (asalto frontal, flanqueo, posición defensiva, cañoneo y asalto, hostigamiento o carga masiva) a partir de las fuerzas, el terreno y la doctrina. Después, <b>el jefe de cada bando</b> reevalúa a sus regimientos cada pocos segundos y decide: <i>relevar</i> a un regimiento quebrado con la reserva, <i>asaltar</i> con la bayoneta cuando hay superioridad local, <i>cambiar de posición</i> a mejor terreno si defiende en inferioridad, <i>envolver</i> el flanco enemigo, <i>apoyar</i> al vecino desbordado y lanzar la <i>caballería</i> contra la artillería sin protección o la infantería desorganizada.</p><p>Tu <b>teniente</b> es el jefe visible de tu pelotón: marca las órdenes con gestos y voces y se adelanta a la línea al avanzar. Cada soldado las cumple a su manera (se cubre, avanza por saltos, dispara cuando puede). El panel de abajo a la izquierda muestra la orden en vigor.</p>`],
  ['Cómo se juega', `<p>El botón <b>⚔️ Tomar el control y combatir</b> empieza la batalla y te pone en primera persona en un soldado de primera línea. <b>WASD</b> mover, <b>ratón</b> apuntar, <b>clic</b> disparar, <b>clic derecho</b> mirar con precisión, <b>Mayús</b> correr, <b>Z</b> rodillas, <b>X</b> cuerpo a tierra, <b>R</b> recargar, <b>G</b> granada, <b>B</b> bayoneta, <b>V</b> primera/tercera persona, <b>O</b> ajustes. <b>M</b> minimapa · <b>F10</b> pantalla completa.</p><p><b>Si caes</b>, pasas al instante a otro soldado de tu bando y sigues la batalla. Si ya no queda ninguno, la batalla termina. El resultado se decide por el conjunto del campo: tu fuego y tus bajas cuentan, pero ganan los ejércitos.</p>`],
  ['Infantería', `<p>Línea, columna y cuadro. En avancarga las líneas disparan a la voz del oficial, por mitades; el mosquete liso es eficaz a unos 100 m y falla 1 de cada 8 con chispa. Con fusil rayado y retrocarga el alcance y la cadencia suben, y la columna cerrada se paga con bajas. Escaramuzadores adelantados, abanderado con la bandera del regimiento y moral individual.</p>`],
  ['Caballería', `<p>Aires reales: paso, trote, galope y carga. La carga contra infantería firme se rompe antes del contacto; contra infantería en línea sin apoyo o contra artillería es decisiva. Persigue a las tropas rotas. Tipos: húsar, lancero, dragón y coracero.</p>`],
  ['Artillería', `<p>Piezas por época con dotación completa: escobillar, cargar, atacar, cebar, apuntar y dar fuego. Bala redonda (rebota y mata a su paso), metralla a corta distancia y obús. Contrabatería y humo que tapa la visión. Al marchar va enganchada con el avantrén.</p>`],
  ['Asedios, pueblos y terreno', `<p>Los pueblos tienen calles, casas con ventanas y aspilleras y colisión; el bocage, los muros y los setos dan cobertura. La misión de asalto a un fuerte abre brecha con el cañón de asedio. El terreno cuenta: pendiente, barro, bosque, río, nieve.</p>`],
  ['Fin de la batalla', `<p>No hay retirada. La batalla acaba cuando un bando queda con menos del 2,5 % de organización, sin divisiones útiles o al cabo de 14 días. Verás las bajas, el plan de cada bando y podrás repetir con otro enfoque.</p>`],
  ['Consejos tácticos', `<p>• Cañonea antes de asaltar. • Fija el centro y flanquea con la caballería. • Mantén una reserva: la batalla se decide por quien tiene la última. • No cargues contra infantería firme con caballería. • Aprovecha alturas, muros y pueblos. • Cuida la moral: un regimiento que ve caer a su oficial flaquea.</p>`]
];
function bmManual() {
  let h = document.getElementById('bmman'); if (h) h.remove(); h = document.createElement('div'); h.id = 'bmman'; h.className = 'bm-ov'; h.style.zIndex = 9500;
  h.innerHTML = `<div class="bm-box"><h2>📖 Manual de batalla</h2><div class="bm-cols">${BM.manual.map(([t, x]) => `<div class="bm-intel"><b>${t}</b>${x}</div>`).join('')}</div><div class="bm-btns"><button class="primary" onclick="this.closest('.bm-ov').remove()">Cerrar</button></div></div>`;
  document.body.appendChild(h);
}
/* ---------- punto de entrada en la pantalla de inicio ---------- */
const _selStartBM = selectStartCountry;
selectStartCountry = function () { const r = _selStartBM.apply(this, arguments); try { const cta = document.querySelector('#st-info .st-cta'); if (cta && !cta.querySelector('[data-act=bmode]')) { const b = document.createElement('button'); b.className = 'cont'; b.dataset.act = 'bmode'; b.dataset.tip = '<b>Modo Batalla</b><br>Una batalla campal independiente: sin campaña, con escenarios históricos y aleatorios.'; b.textContent = '⚔️ Modo Batalla'; cta.appendChild(b); } } catch (e) { } return r; };
(() => { let want = false; try { want = sessionStorage.getItem('bm-open') === '1'; sessionStorage.removeItem('bm-open'); } catch (e) { } if (!want) return; let n = 0;
  const iv = setInterval(() => { try { const c = document.querySelector('#st-list .st-card'); if (++n > 400) return clearInterval(iv); if (typeof UI === 'undefined' || UI.started) return clearInterval(iv); if (!c || !G.tags || !G.tags.length) return; clearInterval(iv); c.click(); setTimeout(() => ACT.bmode(), 500); } catch (e) { } }, 500); })();
// en el Modo Batalla no salen ofertas de campaña, tutorial ni sucesos
['campMenus', 'tutOffer', 'tutAddButton'].forEach(n => { try { const f = window[n] || (typeof eval(n) === 'function' ? eval(n) : null); } catch (e) { } });
if (typeof campMenus === 'function') { const _cm = campMenus; campMenus = function () { if (G.bmode || BM.on) return; return _cm.apply(this, arguments); }; }
if (typeof tutOffer === 'function') { const _to = tutOffer; tutOffer = function () { if (G.bmode || BM.on) return; return _to.apply(this, arguments); }; }
