/* ===== PULIDO DEL COMBATE INDIVIDUAL (CBP) =====
   Capa final sobre b3Free (la última en envolverla): corrige lo que se ve mal en los soldados individuales.
   1) «Moonwalk»: si un soldado se desplaza de verdad (>1 u/s) con un clip de locomoción hacia delante (marcha/carrera/carga/huida) pero mira en otra dirección,
      se le cambia el clip por el paso atrás o el paso lateral cuando va despacio, y se le gira hacia donde va cuando va deprisa. Así nadie camina de espaldas ni corre de lado.
   2) Estadísticas de diagnóstico (CBP.st) para el auditor. */
const CBP = {on: true, prev: new Map(), st: {fix: 0, turn: 0, back: 0, side: 0}};
const CBP_LOCO = /^(marcha|correr|carga_bayoneta|huida|huir)/;
const _b3FreeCBP = b3Free;
b3Free = function (blk, f, j, x, z, yaw, clip, tU, ca, h1, h2) {
  const o = _b3FreeCBP.apply(this, arguments); if (!o || !CBP.on) return o;
  const key = blk.id + ':' + f.i + ':' + j, pv = CBP.prev.get(key); let pr = pv;
  if (!pr) { pr = {x: o.x, z: o.z, t: tU}; CBP.prev.set(key, pr); return o; }
  const dt = tU - pr.t; if (dt <= 0.001) return o; const vx = (o.x - pr.x) / dt, vz = (o.z - pr.z) / dt, sp = Math.hypot(vx, vz); pr.x = o.x; pr.z = o.z; pr.t = tU;
  if (dt > 0.3 || sp > 30 || sp < 1.0 || !o.clip || !CBP_LOCO.test(o.clip)) return o;
  const fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), dot = (vx * fx + vz * fz) / sp; if (dot > 0.35) return o;
  CBP.st.fix++;
  if (sp < 3.4 && dot < -0.5 && npcHas('paso_atras')) { o.clip = 'paso_atras'; o.start = null; CBP.st.back++; return o; }
  if (sp < 3.4 && Math.abs(dot) <= 0.5 && npcHas('paso_lateral_de') && npcHas('paso_lateral_iz')) { const side = (-vx * Math.cos(o.yaw) + vz * Math.sin(o.yaw)) > 0; o.clip = side ? 'paso_lateral_de' : 'paso_lateral_iz'; o.start = null; CBP.st.side++; return o; }
  const want = Math.atan2(vx, vz), ny = angLerp(o.yaw, want, Math.min(1, dt * 12)); o.yaw = ny; const s = NPC.get(key); if (s) s.yaw = ny; CBP.st.turn++; return o;
};
setInterval(() => { if (CBP.prev.size > 3000) CBP.prev.clear(); }, 20000);
