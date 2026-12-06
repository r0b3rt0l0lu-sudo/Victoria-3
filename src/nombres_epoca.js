/* ===== NOMBRES DE LOS PAÍSES SEGÚN LA ÉPOCA =====
   La etiqueta interna (PRU, AUS, RUS…) no cambia, pero el nombre y el gentilicio que ve el jugador sí: Prusia es el Imperio Alemán desde 1871 y Alemania desde 1919,
   Austria pasa a Austria-Hungría de 1867 a 1918, Rusia es la Unión Soviética desde 1922, el Imperio Otomano es Turquía desde 1923, etc. Se aplica al empezar una partida
   (1836, 1910, 1939), al cargar, cada mes (al cruzar un año de cambio) y en el Modo Batalla según el año del escenario. Solo toca un país si conserva uno de sus nombres
   conocidos (no pisa los nombres que haya puesto el juego por otras razones, como una unificación o formación de nación). */
const ERA_NOMBRES = {
  PRU: [[0, 'Prusia', 'prusiano'], [1871, 'Imperio Alemán', 'alemán'], [1919, 'República de Weimar', 'alemán'], [1933, 'Alemania', 'alemán']],
  AUS: [[0, 'Austria', 'austriaco'], [1867, 'Austria-Hungría', 'austrohúngaro'], [1919, 'Austria', 'austriaco']],
  RUS: [[0, 'Rusia', 'ruso'], [1922, 'Unión Soviética', 'soviético']],
  OTT: [[0, 'Imperio Otomano', 'otomano'], [1923, 'Turquía', 'turco']],
  SAR: [[0, 'Cerdeña-Piamonte', 'sardo'], [1861, 'Italia', 'italiano']],
  JAP: [[0, 'Japón Tokugawa', 'japonés'], [1868, 'Imperio del Japón', 'japonés']],
  CHN: [[0, 'China Qing', 'chino'], [1912, 'China', 'chino']],
  SWE: [[0, 'Suecia-Noruega', 'sueco'], [1905, 'Suecia', 'sueco']],
  WAL: [[0, 'Principados Danubianos', 'rumano'], [1862, 'Rumanía', 'rumano']],
  SER: [[0, 'Serbia', 'serbio'], [1918, 'Yugoslavia', 'yugoslavo']],
  PRS: [[0, 'Persia', 'persa'], [1935, 'Irán', 'iraní']],
  SIA: [[0, 'Siam', 'siamés'], [1939, 'Tailandia', 'tailandés']],
  KOR: [[0, 'Joseon', 'coreano'], [1897, 'Imperio Coreano', 'coreano']],
  MEX: [[0, 'México', 'mexicano']]
};
const eraNameAt = (tag, y) => { const L = ERA_NOMBRES[tag]; if (!L) return null; let r = L[0]; L.forEach(e => { if (y >= e[0]) r = e; }); return r; };
function applyEraNames(y) {
  if (typeof G === 'undefined' || !G.C) return; y = y || (G.date && G.date.y) || 1836; let ch = 0;
  Object.keys(ERA_NOMBRES).forEach(tag => { const c = G.C[tag]; if (!c) return; const r = eraNameAt(tag, y); if (!r) return; const known = ERA_NOMBRES[tag].map(e => e[1]);
    if (c.name !== r[1] && (known.includes(c.name) || c._eraN)) { c.name = r[1]; c.adj = r[2]; c._eraN = 1; ch++; } });
  return ch;
}
const _buildStartNE = buildStart; buildStart = function () { try { applyEraNames(G.date.y); } catch (e) { } return _buildStartNE.apply(this, arguments); };
const _startGameNE = startGame; startGame = function () { try { applyEraNames(G.date.y); } catch (e) { } return _startGameNE.apply(this, arguments); };
const _monthlyNE = monthlyTick; monthlyTick = function () { const r = _monthlyNE.apply(this, arguments); try { if (G.date && G.date.m === 0 || G._eraY !== G.date.y) { G._eraY = G.date.y; if (applyEraNames(G.date.y) && typeof updateHud === 'function' && UI.started) { try { buildHud(); } catch (e) { } } } } catch (e) { } return r; };
const _loadExtraNE = loadExtra; loadExtra = function () { const r = _loadExtraNE.apply(this, arguments); try { applyEraNames(G.date.y); } catch (e) { } return r; };
