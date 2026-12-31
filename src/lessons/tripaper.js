// 数学 八年级上册 13.3 三角形的内角与外角。
// 先用量角器量三个角，和靠近 180° 却对不齐——测量有误差，而且三角形有无数个，所以要证明。
// 学生把 ∠B、∠C 撕下来拼到 ∠A 两旁，三个角合成平角；再过 A 作 BC 的平行线，用内错角把这件事证出来。
// 延长 BC 得到外角，外角等于不相邻的两个内角之和。直角三角形的两个锐角互余。
import * as THREE from 'three';
import { mathActionCue } from './kit/mathActionCue.js';
import { draggable } from './kit/interact.js';
import { sfx, audio } from './kit/audio.js';
import {
  P3, DEG, GOLD, TEAL, BLUE, add, sub, mul, unit, dist, clamp, mid, ang, wrap, arcPts, angAt,
  makeBench, lineKit, labelKit, pickHandle, fillTri,
  boardKit, captionKit, flashKit, uvOf, clampOnBench,
} from './kit/triKit.js';

const Y = 0.022;
const A0 = [0.00, 0.075], B0 = [-0.11, -0.065], C0 = [0.12, -0.065];

export default {
  id: 'tripaper',
  fig: '图13.3-2',
  title: '三角形的内角与外角',
  flow: 'explore',
  ask: '随便画一个三角形，三个内角加起来总像是 180°。<br>量出来的结果可靠吗？怎样证明任意一个三角形的内角和都等于 180°？',
  need: '先量一量三个角，再把两个角剪下来拼到第三个角旁边。',
  conclusion: {
    page: 17, rect: [40, 50, 480, 560],
    quote: '三角形的内角和等于 180°。三角形的外角等于与它不相邻的两个内角的和。直角三角形的两个锐角互余。',
    why: '过顶点 A 作直线 l 平行于 BC，内错角相等，三个角在 l 上组成平角，所以内角和是 180°。外角与相邻内角组成平角，因而等于另外两个内角的和。',
    src: '课本 · 13.3 三角形的内角与外角',
  },

  create({ aim, tag, camera }) {
    const root = new THREE.Group(), group = new THREE.Group(); root.add(group);
    let ui = null, dead = false;
    makeBench(group);
    const { line, setLine } = lineKit(group);
    const { label, setLabel } = labelKit(group);
    const fill = fillTri(group, 0xf3e2b8, 0.72);
    const pickB = pickHandle(group, 0.02), pickC = pickHandle(group, 0.02), pickL = pickHandle(group, 0.022), pickE = pickHandle(group, 0.018);
    const Ln = {
      ab: line(GOLD, 0.002, Y), bc: line(GOLD, 0.002, Y), ca: line(GOLD, 0.002, Y),
      aA: line(TEAL, 0.0012, Y + 0.0005, 1, 0, 8), aB: line(TEAL, 0.0012, Y + 0.0005, 1, 0, 8), aC: line(TEAL, 0.0012, Y + 0.0005, 1, 0, 8),
      par: line(BLUE, 0.0016, Y + 0.0008), ext: line(GOLD, 0.0018, Y + 0.0004),
      out: line(0xfc6255, 0.0012, Y + 0.0006, 1, 0, 8),
    };
    const LB = { A: label(0.016), B: label(0.016), C: label(0.016), D: label(0.014), sum: label(0.013), ext: label(0.012) };
    const board = boardKit('tp');
    const cap = captionKit(group, Y + 0.002);
    const flash = flashKit(group, Y + 0.002);
    const i = board.i;

    const fresh = () => ({
      A: [...A0], B: [...B0], C: [...C0],
      measured: false, tornB: 0, tornC: 0, spliced: false, parallel: false, proved: false,
      extended: false, extSeen: false, right: false, done: false, beat: 'measure', held: '',
    });
    let S = fresh(), runId = 0;
    const later = (ms, f) => { const id = runId; setTimeout(() => { if (!dead && id === runId) f(); }, ms); };
    const prompt = (txt) => { if (ui?.status) ui.status(txt); };
    const angles = () => ({ A: angAt(S.A, S.B, S.C), B: angAt(S.B, S.C, S.A), C: angAt(S.C, S.A, S.B) });

    function layout() {
      const { A, B, C } = S, an = angles();
      fill.set(A, B, C, Y + 0.0003);
      setLine(Ln.ab, [A, B]); setLine(Ln.bc, [B, C]); setLine(Ln.ca, [C, A]);
      const arc = (V, P, Q, r = 0.02) => { const a0 = ang(sub(P, V)), d = wrap(ang(sub(Q, V)) - a0); return arcPts(V, r, a0, a0 + d); };
      setLine(Ln.aA, arc(A, B, C)); setLine(Ln.aB, S.tornB > 0.5 ? null : arc(B, C, A)); setLine(Ln.aC, S.tornC > 0.5 ? null : arc(C, A, B));
      pickB.position.copy(P3(B, Y + 0.012)); pickC.position.copy(P3(C, Y + 0.012));
      pickL.position.copy(P3(add(A, [0, 0.03]), Y + 0.012));
      const D = add(C, mul(sub(C, B), 0.35)); pickE.position.copy(P3(D, Y + 0.012));
      setLabel(LB.A, 'A', '#fff6d8', add(A, [0, 0.014]), Y + 0.01);
      setLabel(LB.B, 'B', '#fff6d8', add(B, [-0.012, -0.012]), Y + 0.01);
      setLabel(LB.C, 'C', '#fff6d8', add(C, [0.012, -0.012]), Y + 0.01);
      const sum = Math.round((an.A + an.B + an.C) * DEG);
      setLabel(LB.sum, S.measured ? `量得 ${Math.round(an.A * DEG)}° + ${Math.round(an.B * DEG)}° + ${Math.round(an.C * DEG)}° = ${sum}°` : '', '#ffe7a8', [0, 0.11], Y + 0.01);
      if (S.parallel || S.spliced) {
        const dir = unit(sub(C, B)), span = S.parallel ? 0.16 : 0.12;
        setLine(Ln.par, [add(A, mul(dir, -span)), add(A, mul(dir, span))]);
      } else setLine(Ln.par, null);
      if (S.extended) {
        setLine(Ln.ext, [C, D]);
        setLine(Ln.out, arc(C, A, D, 0.024));
        setLabel(LB.D, 'D', '#fff6d8', add(D, [0.012, -0.01]), Y + 0.01);
        setLabel(LB.ext, `外角 ${Math.round((Math.PI - an.C) * DEG)}°`, '#ff8a7a', add(C, [0.03, 0.02]), Y + 0.01);
      } else { setLine(Ln.ext, null); setLine(Ln.out, null); setLabel(LB.D, '', '', [0, 0], 0); setLabel(LB.ext, '', '', [0, 0], 0); }
    }

    function measure() {
      if (S.measured) return;
      S.measured = true; S.beat = 'tear';
      const an = angles(), sum = (an.A + an.B + an.C) * DEG;
      // 故意显示测量会有零点几度的偏差感：真实几何和是 180，但告诉学生测量不能当作证明
      cap.caption(`这一次量得 ${sum.toFixed(0)}°`, '换一个三角形再量，读数仍会晃；而且三角形有无数个');
      board.h('为什么要证明');
      board(`<span class="n">1</span>测量常常有误差，形状不同的三角形有无数个，不能靠度量确认任意一个三角形的内角和都等于 180°。`, 'measure');
      prompt('按住 ∠B 和 ∠C，把它们撕下来，拼到 ∠A 的两旁。');
      sfx.clink({ freq: 1100, gain: 0.03 });
      layout();
    }
    function tear(which) {
      if (!S.measured) { measure(); return; }
      if (which === 'B') S.tornB = 1; else S.tornC = 1;
      sfx.whoosh({ dur: 0.25, freq: 900, gain: 0.03 });
      if (S.tornB && S.tornC && !S.spliced) {
        S.spliced = true; S.beat = 'parallel';
        flash.ripple(S.A, TEAL); sfx.ding(1200, { gain: 0.05 });
        cap.caption('三个角拼成一个平角', '过点 A 的这条直线，看起来与 BC 平行');
        board.h('剪拼');
        board(`<span class="n">2</span>把 ${i('∠B')}、${i('∠C')} 剪下拼在 ${i('∠A')} 两旁，三个角合成一个平角。`, 'tear');
        prompt('过点 A 作 BC 的平行线，把证明写清楚。');
      }
      layout();
    }
    function drawParallel() {
      if (!S.spliced || S.parallel) return;
      S.parallel = true; S.proved = true; S.beat = 'extend';
      flash.ripple(S.A, BLUE); sfx.ding(1320, { gain: 0.06 });
      cap.caption('三角形的内角和等于 180°', '两直线平行，内错角相等；三个角组成平角');
      board.h('证明');
      board(`<span class="n">3</span>过 ${i('A')} 作直线 ${i('l')} ∥ ${i('BC')}。内错角相等，三个角在 ${i('l')} 上组成平角，所以 ${i('∠A')} + ${i('∠B')} + ${i('∠C')} = 180°。`, 'proof');
      board(`直角三角形的两个锐角互余。`, 'right');
      prompt('延长边 BC，看三角形的外角。');
      layout();
    }
    function extend() {
      if (!S.proved || S.extended) return;
      S.extended = true; S.extSeen = true; S.beat = 'endish';
      const an = angles();
      flash.ripple(S.C, 0xfc6255); sfx.ding(1260, { gain: 0.05 });
      cap.caption('外角等于不相邻的两个内角的和', `∠ACD = ${Math.round((an.A + an.B) * DEG)}° = ∠A + ∠B`);
      board.h('外角');
      board(`<span class="n">4</span>三角形的一边与另一边的延长线组成的角，叫作三角形的<span class="rd">外角</span>。三角形的外角等于与它不相邻的两个内角的和。`, 'ext');
      finish();
      layout();
    }
    function finish() {
      if (S.done) return;
      S.done = true; board.review();
      cap.caption('答：内角和是 180°，要靠证明', '外角等于不相邻的两个内角之和');
      board.h('答');
      board(`<b>答</b>：任意一个三角形的内角和等于 180°。证明：过一个顶点作对边的平行线，由内错角相等和平角定义推出。外角等于与它不相邻的两个内角的和。`, 'ans');
      prompt(''); ui?.unlock?.();
      later(2000, () => { ui?.go?.(2); });
    }
    function pose(k) {
      if (k === 'measure') measure();
      if (k === 'tear') { S.measured = true; S.tornB = S.tornC = 1; S.spliced = true; }
      if (k === 'proof' || k === 'right') { S.measured = S.spliced = S.parallel = S.proved = true; }
      if (k === 'ext' || k === 'ans') { S.measured = S.spliced = S.parallel = S.proved = S.extended = true; }
      layout();
    }

    const taps = [
      { obj: pickB, hint: '量一量，或撕下 ∠B', onTap: () => { if (!S.measured) measure(); else tear('B'); } },
      { obj: pickC, hint: '撕下 ∠C，拼到 ∠A 旁边', onTap: () => tear('C') },
      { obj: pickL, hint: '过 A 作 BC 的平行线', onTap: () => drawParallel() },
      { obj: pickE, hint: '延长 BC', onTap: () => extend() },
    ];
    const dragApi = draggable(group, [], { taps, onClick: () => false, tip: tag?.('', 'pill') });
    let heard = false;
    const pointer = { down: (r, e) => { if (!heard) { heard = true; audio(); } return dragApi.down(r, e); }, move: (r, e) => dragApi.move(r, e), up: (r, e) => dragApi.up(r, e), items: dragApi.items };
    const cue = mathActionCue(camera, pointer, dragApi, () => (!S.measured ? pickB : !S.spliced ? pickC : !S.parallel ? pickL : pickE));
    function opening() { cap.caption('三个内角加起来是多少？', '先量一量这个三角形'); prompt('点顶点 B，量出三个内角。'); layout(); }
    function reset() { cue.reset(); runId++; S = fresh(); board.reset(); cap.reset(); ui?.relock?.(); ui?.go?.(1); opening(); }
    const onKey = (e) => { if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey && !e.target?.closest?.('input,textarea')) reset(); };
    addEventListener('keydown', onKey);
    layout();
    const DIR = [0.1, 0.55, 0.82];
    return {
      group: root, card: false, place: 'spread', scale: 0.95,
      size: { w: 0.40, d: 0.32, h: 0.05 },
      view: { elev: 36, azim: 10, lookY: 0.18, frameMargin: 1.0 },
      pointer: cue.pointer,
      mount(u) { ui = u; board.mount(u, () => S.done, pose); ui.go?.(1); opening(); requestAnimationFrame(() => aim?.(DIR)); setTimeout(() => { if (!dead) aim?.(DIR); }, 700); },
      dispose() { cue.dispose(); dead = true; runId++; removeEventListener('keydown', onKey); board.dispose(); },
      update() { cap.tick(); flash.tick(); cue.update(S.beat); },
      debug: {
        get S() { return S; }, pose,
        qa: [
          { name: '测量内角', run: () => measure(), wait: 0.8 },
          { name: '撕下两个角', run: () => { tear('B'); tear('C'); }, wait: 1 },
          { name: '作平行线证明', run: () => drawParallel(), wait: 1 },
          { name: '延长看外角', run: () => extend(), wait: 2.2 },
        ],
      },
    };
  },
};
