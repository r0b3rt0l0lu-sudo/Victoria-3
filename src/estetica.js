/* Emojis → glifos monocromos de latón (se ven grabados, no pegados). Excluye avisos y estados de color. */
const EST_EMO = /[\u{1F300}-\u{1F7DF}\u{1F900}-\u{1FAFF}\u{2600}-\u{269F}\u{26A1}-\u{27BF}\u{2B50}]️?/gu, EST_SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|CANVAS|OPTION|SELECT)$/;
let _estQ = new Set(), _estT = 0;
function estWrap(root) {
  if (root.nodeType === 3) root = root.parentNode; if (!root || root.nodeType !== 1 || EST_SKIP.test(root.tagName) || root.closest('.eg')) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => EST_SKIP.test(n.parentNode.tagName) || n.parentNode.classList.contains('eg') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT}), L = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) { EST_EMO.lastIndex = 0; if (EST_EMO.test(n.nodeValue)) L.push(n); }
  L.forEach(n => { const f = document.createDocumentFragment(); let last = 0; const s = n.nodeValue; EST_EMO.lastIndex = 0;
    for (let m; (m = EST_EMO.exec(s));) { if (m[0].replace('️', '') === '⚠') continue; f.append(s.slice(last, m.index)); const e = document.createElement('span'); e.className = 'eg'; e.textContent = m[0]; f.append(e); last = m.index + m[0].length; }
    f.append(s.slice(last)); n.replaceWith(f); });
}
const estObs = new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 || n.nodeType === 3) _estQ.add(n); })); if (!_estT) _estT = requestAnimationFrame(() => { _estT = 0; const q = [..._estQ]; _estQ.clear(); q.forEach(n => { try { estWrap(n); } catch (e) { } }); }); });
document.addEventListener('DOMContentLoaded', () => { estObs.observe(document.body, {childList: true, subtree: true}); estWrap(document.body); });
if (document.body) { estObs.observe(document.body, {childList: true, subtree: true}); estWrap(document.body); }
