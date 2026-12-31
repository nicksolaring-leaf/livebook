// 数学 八年级上册 综合与实践 确定匀质薄板的重心位置。
// 把三角形薄板从两个顶点悬挂，铅垂线的交点就是重心，并与三条中线的交点重合。
// 再换一块 L 形薄板：分成两个矩形，重心是两部分重心按面积加权的平均。
import * as THREE from 'three';
import { mathActionCue } from './kit/mathActionCue.js';
import { draggable } from './kit/interact.js';
import { sfx, audio } from './kit/audio.js';
import {
  P3, GOLD, TEAL, RED, BLUE, add, mid, dist,
  makeBench, lineKit, labelKit, pickHandle, fillTri,
  boardKit, captionKit, flashKit, lit, solid, quiet,
} from './kit/triKit.js';

const Y = 0.022;
const TA = [0.00, 0.08], TB = [-0.11, -0.07], TC = [0.12, -0.07];

export default {
  id: 'triplate',
  fig: '问题',
  title: '匀质薄板的重心',
  flow: 'explore',
  ask: '一块质地均匀的三角形薄板，重心在哪里？<br>换成 L 形薄板，又怎样确定重心？',
  need: '把薄板从一个顶点挂起来，看铅垂线落到哪里。',
  conclusion: {
    page: 29, rect: [40, 40, 480, 400],
    quote: '三角形的重心位于三条中线的交点处。匀质薄板的重心位置与薄板的形状有关。',
    why: '悬挂时重力作用线通过重心，所以两次悬挂的铅垂线交点就是重心。三角形薄板的重心与三条中线的交点重合。组合图形的重心是各部分重心按面积加权平均。',
    src: '课本 · 综合与实践 确定匀质薄板的重心位置',
  },

  create({ aim, tag, camera }) {
    const root = new THREE.Group(), group = new THREE.Group(); root.add(group);
    let ui = null, dead = false;
    makeBench(group);
    const { line, setLine } = lineKit(group);
    const { label, setLabel } = labelKit(group);
    const fill = fillTri(group, 0xd9b57a, 0.78);
    const pickA = pickHandle(group, 0.018), pickB = pickHandle(group, 0.018), pickL = pickHandle(group, 0.03);
    const Ln = {
      ab: line(GOLD, 0.002, Y), bc: line(GOLD, 0.002, Y), ca: line(GOLD, 0.002, Y),
      p1: line(RED, 0.0014, Y + 0.0008), p2: line(BLUE, 0.0014, Y + 0.0008),
      m1: line(TEAL, 0.0012, Y + 0.0005), m2: line(TEAL, 0.0012, Y + 0.0005), m3: line(TEAL, 0.0012, Y + 0.0005),
    };
    const LB = { A: label(0.016), B: label(0.016), C: label(0.016), G: label(0.014), tip: label(0.012) };
    const board = boardKit('tl');
    const cap = captionKit(group, Y + 0.002);
    const flash = flashKit(group, Y + 0.002);
    const i = board.i;
    const bob = quiet(new THREE.Mesh(new THREE.SphereGeometry(0.005, 12, 10), lit({ color: 0x333333 })));
    group.add(bob);

    // L 形：两个矩形
    const L1 = { x0: -0.05, x1: 0.01, z0: -0.06, z1: 0.07 }; // 竖条
    const L2 = { x0: 0.01, x1: 0.08, z0: -0.06, z1: -0.01 }; // 横条
    const area = (r) => (r.x1 - r.x0) * (r.z1 - r.z0);
    const cen = (r) => [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
    const lMesh = (r, col) => {
      const m = quiet(new THREE.Mesh(new THREE.BoxGeometry(r.x1 - r.x0, 0.004, r.z1 - r.z0), lit({ color: col, roughness: 0.8 })));
      m.position.set((r.x0 + r.x1) / 2, Y + 0.002, -((r.z0 + r.z1) / 2)); m.visible = false; group.add(m); return m;
    };
    const plate1 = lMesh(L1, 0xc9a36a), plate2 = lMesh(L2, 0xb89258);

    const fresh = () => ({ hang: 0, line1: false, line2: false, med: false, ell: false, split: false, done: false, beat: 'hang' });
    let S = fresh(), runId = 0;
    const later = (ms, f) => { const id = runId; setTimeout(() => { if (!dead && id === runId) f(); }, ms); };
    const prompt = (txt) => { if (ui?.status) ui.status(txt); };
    const Gtri = () => [(TA[0] + TB[0] + TC[0]) / 3, (TA[1] + TB[1] + TC[1]) / 3];
    const Gell = () => {
      const a1 = area(L1), a2 = area(L2), c1 = cen(L1), c2 = cen(L2);
      return [(c1[0] * a1 + c2[0] * a2) / (a1 + a2), (c1[1] * a1 + c2[1] * a2) / (a1 + a2)];
    };

    function layout() {
      const showTri = !S.ell;
      fill[showTri ? 'set' : 'hide'](TA, TB, TC, Y + 0.0003);
      if (!showTri) fill.hide();
      setLine(Ln.ab, showTri ? [TA, TB] : null); setLine(Ln.bc, showTri ? [TB, TC] : null); setLine(Ln.ca, showTri ? [TC, TA] : null);
      pickA.position.copy(P3(TA, Y + 0.012)); pickB.position.copy(P3(TB, Y + 0.012));
      pickA.visible = pickB.visible = showTri;
      plate1.visible = plate2.visible = S.ell;
      pickL.position.set(0.12, Y + 0.02, -0.1);
      const G = Gtri();
      setLine(Ln.p1, S.line1 && showTri ? [TA, G] : null);
      setLine(Ln.p2, S.line2 && showTri ? [TB, G] : null);
      if (S.med && showTri) {
        setLine(Ln.m1, [TA, mid(TB, TC)]); setLine(Ln.m2, [TB, mid(TC, TA)]); setLine(Ln.m3, [TC, mid(TA, TB)]);
      } else { setLine(Ln.m1, null); setLine(Ln.m2, null); setLine(Ln.m3, null); }
      setLabel(LB.A, showTri ? 'A' : '', '#fff6d8', add(TA, [0, 0.014]), Y + 0.01);
      setLabel(LB.B, showTri ? 'B' : '', '#fff6d8', add(TB, [-0.012, -0.012]), Y + 0.01);
      setLabel(LB.C, showTri ? 'C' : '', '#fff6d8', add(TC, [0.012, -0.012]), Y + 0.01);
      const showG = (S.line1 && S.line2 && showTri) || (S.ell && S.split);
      const Gp = showTri ? G : Gell();
      setLabel(LB.G, showG ? 'G' : '', '#ff8a7a', add(Gp, [0.012, 0.01]), Y + 0.012);
      bob.visible = S.hang > 0 && showTri;
      if (bob.visible) bob.position.copy(P3(G, Y + 0.012));
      if (S.ell && S.split) {
        setLine(Ln.p1, [cen(L1), Gell()]);
        setLine(Ln.p2, [cen(L2), Gell()]);
      }
      setLabel(LB.tip, S.ell ? (S.split ? 'L 形的重心在两部分重心的加权位置' : '点一下 L 形，分成两个矩形') : '', '#ffe7a8', [0, 0.11], Y + 0.01);
    }

    function hangFrom(k) {
      if (S.ell) return;
      S.hang = k;
      if (k === 1) S.line1 = true; else S.line2 = true;
      sfx.whoosh({ dur: 0.3, freq: 700, gain: 0.03 });
      cap.caption(k === 1 ? '从 A 挂起来，铅垂线过重心' : '从 B 挂起来，铅垂线也过重心', '重力作用线通过重心');
      if (S.line1 && S.line2 && !S.med) {
        flash.ripple(Gtri(), RED); sfx.ding(1280, { gain: 0.06 });
        board.h('悬挂法');
        board(`<span class="n">1</span>从两个顶点分别悬挂，两条铅垂线的交点就是这块匀质薄板的<span class="rd">重心</span>。`, 'hang');
        S.beat = 'median'; prompt('画出三条中线，看交点是否就是刚才的重心。');
      } else prompt('再从另一个顶点挂一次。');
      layout();
    }
    function showMedians() {
      if (!(S.line1 && S.line2) || S.med) return;
      S.med = true; flash.ripple(Gtri(), TEAL); sfx.ding(1340, { gain: 0.05 });
      cap.caption('重心与三条中线的交点重合', '三角形匀质薄板的重心就是三角形的重心');
      board(`<span class="n">2</span>三角形的重心位于三条中线的交点处。匀质三角形薄板顶住这一点能保持平衡。`, 'med');
      S.beat = 'ell'; prompt('点台面右侧，换一块 L 形薄板。');
      layout();
    }
    function toL() {
      if (!S.med) return;
      S.ell = true; S.beat = 'split';
      cap.caption('L 形薄板的重心在哪里？', '先把它分成两个矩形');
      prompt('点 L 形薄板，分成两个矩形。');
      layout();
    }
    function splitL() {
      if (!S.ell || S.split) return;
      S.split = true;
      const G = Gell();
      flash.ripple(G, GOLD); sfx.ding(1300, { gain: 0.06 });
      cap.caption('组合图形的重心按面积加权', '每一部分的重心在它自己的中心');
      board.h('组合图形');
      board(`<span class="n">3</span>把 L 形分成两个矩形。矩形的重心在两条对角线的交点。整块板的重心坐标是两部分重心按面积加权的平均。`, 'ell');
      finish();
      layout();
    }
    function finish() {
      if (S.done) return;
      S.done = true; board.review();
      cap.caption('答：先悬挂或找中线，再按面积加权', '匀质薄板的重心由形状决定');
      board.h('答');
      board(`<b>答</b>：三角形匀质薄板的重心是三条中线的交点，也可以用两次悬挂的铅垂线交点找到。L 形等组合图形，先分成已知重心的简单图形，再按面积加权求重心。`, 'ans');
      prompt(''); ui?.unlock?.();
      later(2000, () => { ui?.go?.(2); });
    }
    function pose(k) {
      if (k === 'hang') { S.line1 = S.line2 = true; }
      if (k === 'med') { S.line1 = S.line2 = S.med = true; }
      if (k === 'ell' || k === 'ans') { S.med = S.ell = S.split = true; }
      layout();
    }

    const taps = [
      { obj: pickA, hint: '从顶点 A 挂起来', onTap: () => hangFrom(1) },
      { obj: pickB, hint: '从顶点 B 挂起来', onTap: () => hangFrom(2) },
      { obj: pickL, hint: () => (S.ell ? '把 L 形分成两个矩形' : '换一块 L 形薄板'), onTap: () => { if (!S.ell) toL(); else splitL(); } },
    ];
    const fillPick = pickHandle(group, 0.04, 0.02); fillPick.position.copy(P3(Gtri(), Y + 0.01));
    taps.push({ obj: fillPick, hint: '画出三条中线', onTap: () => showMedians() });
    const dragApi = draggable(group, [], { taps, onClick: () => false, tip: tag?.('', 'pill') });
    let heard = false;
    const pointer = { down: (r, e) => { if (!heard) { heard = true; audio(); } return dragApi.down(r, e); }, move: (r, e) => dragApi.move(r, e), up: (r, e) => dragApi.up(r, e), items: dragApi.items };
    const cue = mathActionCue(camera, pointer, dragApi, () => (!S.line1 ? pickA : !S.line2 ? pickB : !S.med ? fillPick : pickL));
    function opening() { cap.caption('这块三角形薄板的重心在哪里？', '从一个顶点把它挂起来'); prompt('点顶点 A，把薄板挂起来。'); layout(); }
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
          { name: '从 A 悬挂', run: () => hangFrom(1), wait: 0.6 },
          { name: '从 B 悬挂', run: () => hangFrom(2), wait: 0.8 },
          { name: '画三条中线', run: () => showMedians(), wait: 0.8 },
          { name: '换成 L 形', run: () => toL(), wait: 0.6 },
          { name: '分割求重心', run: () => splitL(), wait: 2.2 },
        ],
      },
    };
  },
};
