/* ===== RIGOR HISTÓRICO =====
   · Cada escenario histórico se libra en la provincia del mundo más cercana al lugar real (lon/lat), no en una provincia al azar del mismo bioma.
   · El título es el del lugar real y los pueblos del mapa llevan primero los nombres reales de la batalla; el resto, nombres propios de la lengua de esa provincia (TOWN_NAMES), en cualquier batalla. */
const HIST = {
  waterloo: [4.41, 50.68, ['Mont-Saint-Jean', 'Hougoumont', 'La Haye Sainte', 'Plancenoit', 'Papelotte', 'Smohain', 'Frischermont']],
  borodino: [35.82, 55.52, ['Borodinó', 'Semiónovskoye', 'Shevardinó', 'Utitsa', 'Gorki', 'Máslovo']],
  solferino: [10.57, 45.39, ['Solferino', 'Cavriana', 'Medole', 'San Martino', 'Guidizzolo', 'Pozzolengo']],
  gettysburg: [-77.23, 39.83, ['Gettysburg', 'Cashtown', 'Hunterstown', 'Emmitsburg', 'Fairfield']],
  koniggratz: [15.85, 50.25, ['Sadová', 'Chlum', 'Lípa', 'Problus', 'Střezetice', 'Hořenice', 'Dohalice']],
  sedan: [4.94, 49.7, ['Floing', 'Givonne', 'Bazeilles', 'Illy', 'Daigny', 'La Moncelle', 'Balan']],
  verdun: [5.39, 49.16, ['Douaumont', 'Vaux', 'Fleury', 'Souville', 'Thiaumont', 'Bras-sur-Meuse']],
  stalingrado: [44.5, 48.72, ['Rynok', 'Spartanovka', 'Gumrak', 'Orlovka', 'Kuporosnoye', 'Beketovka']],
  normandia: [-0.85, 49.37, ['Sainte-Mère-Église', 'Carentan', 'Colleville', 'Vierville', 'Arromanches', 'Ouistreham']],
  austerlitz: [16.76, 49.13, ['Sokolnitz', 'Telnitz', 'Pratzen', 'Blasowitz', 'Holubice', 'Augezd']],
  ayacucho: [-74.14, -13.16, ['Quinua', 'Huamanga', 'Acos Vinchos', 'Chacco', 'Pacaycasa']],
  maipu: [-70.77, -33.5, ['Lo Espejo', 'Cerrillos', 'Calera de Tango', 'Pudahuel', 'Lo Prado']],
  leipzig: [12.37, 51.34, ['Liebertwolkwitz', 'Wachau', 'Connewitz', 'Probstheida', 'Lindenau', 'Möckern', 'Markkleeberg']],
  konya: [32.49, 37.87, ['Meram', 'Sille', 'Ilgın', 'Kadınhanı', 'Ladik']],
  alamo: [-98.49, 29.43, ['La Villita', 'Misión Concepción', 'Misión San José', 'Cibolo', 'Béjar']],
  sanjacinto: [-95.08, 29.75, ['Lynchburg', 'Harrisburg', 'New Washington', 'Morgan\'s Point', 'Buffalo Bayou']],
  isly: [-2.0, 34.65, ['Oujda', 'Lalla Maghnia', 'Sidi Yahya', 'Ahfir', 'Bni Drar']],
  chillianwala: [73.63, 32.67, ['Rasul', 'Mong', 'Dinghi', 'Lakhnewala', 'Moong']],
  alma: [33.6, 44.83, ['Burliuk', 'Bulganak', 'Almatamak', 'Eupatoria', 'Kourgané']],
  inkerman: [33.6, 44.6, ['Kadikoi', 'Balaklava', 'Chorgun', 'Mekenzia', 'Karabelnaya']],
  sebastopol: [33.52, 44.6, ['Balaklava', 'Kamiesch', 'Karabelnaya', 'Inkerman', 'Malakoff']],
  magenta: [8.88, 45.46, ['Ponte di Magenta', 'Boffalora', 'Turbigo', 'Robecco', 'Marcallo', 'Cuggiono']],
  fredericksburg: [-77.46, 38.3, ['Falmouth', 'Stafford', 'Hamilton\'s Crossing', 'Chatham', 'Marye\'s Heights']],
  gravelotte: [6.03, 49.1, ['Saint-Privat', 'Rezonville', 'Vionville', 'Mars-la-Tour', 'Amanvillers', 'Sainte-Marie-aux-Chênes']],
  plevna: [24.62, 43.41, ['Grivitsa', 'Radishevo', 'Opanets', 'Bukovlak', 'Krishin']],
  isandlwana: [30.65, -28.35, ['Nqutu', 'Mangeni', 'Babanango', 'Mahlabathini']],
  rorkesdrift: [30.53, -28.35, ['Oscarsberg', 'Helpmekaar', 'Msinga', 'Umsinga']],
  adwa: [38.9, 14.17, ['Abba Garima', 'Enticho', 'Axum', 'Yeha', 'Mariam Shavitu']],
  mukden: [123.43, 41.8, ['Sandepu', 'Shaho', 'Fushun', 'Tieling', 'Liaoyang']],
  tannenberg: [20.1, 53.5, ['Frögenau', 'Usdau', 'Hohenstein', 'Gilgenburg', 'Orlau', 'Ortelsburg']],
  marne: [3.85, 48.95, ['Meaux', 'Esbly', 'Chambry', 'Barcy', 'Villeroy', 'Montmirail']],
  somme: [2.69, 50.0, ['Thiepval', 'Pozières', 'Beaumont-Hamel', 'Fricourt', 'Mametz', 'La Boisselle', 'Contalmaison']],
  caporetto: [13.58, 46.19, ['Tolmino', 'Plezzo', 'Monte Nero', 'Cividale', 'Gorizia']],
  passchenaele: [3.0, 50.9, ['Ypres', 'Zonnebeke', 'Poelcappelle', 'Langemark', 'Gheluvelt', 'Zillebeke']],
  alamein: [28.95, 30.83, ['Tell el Eisa', 'Ruweisat', 'Alam Halfa', 'Deir el Shein', 'Sidi Abd el Rahman']],
  kursk: [36.18, 51.73, ['Prójorovka', 'Ponyri', 'Oboyán', 'Teploe', 'Belgorod']],
  ardenas: [5.7, 50.1, ['Bastogne', 'Saint-Vith', 'Clervaux', 'Malmedy', 'Houffalize', 'Stavelot']]
};
const histEsc = b => { const id = b && b.modo && b.modo.cfg && b.modo.cfg.esc; return id && HIST[id] ? id : null; };
const _bmProvHist = bmProv;
bmProv = function (terr, seed) {
  const id = typeof BM !== 'undefined' && BM.cfg && BM.cfg.esc, h = id && HIST[id]; if (!h) return _bmProvHist.apply(this, arguments);
  let best = -1, bd = 1e9; MAP.provs.forEach((p, i) => { if (!p || p.lon === undefined) return; const dx = (p.lon - h[0]) * Math.cos(h[1] * Math.PI / 180), dy = p.lat - h[1], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } });
  return best >= 0 ? best : _bmProvHist.apply(this, arguments);
};
const _battleSiteHist = battleSite;
battleSite = function (b) {
  const s = _battleSiteHist.apply(this, arguments), id = histEsc(b); if (!id) return s;
  if (!b._hsite || b._hsite.i !== s.i) { const e = BM.esc.find(x => x.id === id); b._hsite = Object.assign({}, s, {name: e ? e.nom.split(' · ')[0] : s.name}); }
  return b._hsite;
};
const _battleTerrHist = battleTerrain;
battleTerrain = function (b) {
  const tf = _battleTerrHist.apply(this, arguments); if (!tf || tf._hn || !tf.villages) return tf; tf._hn = 1;
  try { const pv = MAP.provs[b.prov], pool = TOWN_NAMES[nameLang(pv.lon, pv.lat)] || [], id = histEsc(b), real = id ? HIST[id][2].filter(n => n !== battleSite(b).name) : [], used = new Set(real);
    [...tf.villages].sort((a, c) => (c.big ? 1 : 0) - (a.big ? 1 : 0) || (c.n || 0) - (a.n || 0)).forEach((v, vi) => { const ttl = id && battleSite(b).name; if (v.name && (!real.length || v.name === ttl)) return;
      if (real.length) { v.name = real.shift(); return; } if (v.name) return;
      let k = Math.floor(hash2(b.prov, vi + 5, 3399) * pool.length), g = 0; while (pool.length && used.has(pool[k % pool.length]) && g++ < pool.length) k++; if (pool.length) { v.name = pool[k % pool.length]; used.add(v.name); } }); } catch (e) { }
  return tf;
};
