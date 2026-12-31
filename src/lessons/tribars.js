// 数学 八年级上册 13.2.1 三角形的边：两边的和大于第三边，以及三角形的稳定性。
// 三根可以换长度的木条。学生试着首尾相接：3、4、8 接不上；5、6、10 接得上。
// 接上以后，从 B 经 A 到 C 比直接走 BC 长——两点之间，线段最短。再推三角架和四边形门框：三角架不变形。
import * as THREE from 'three';
import { mathActionCue } from './kit/mathActionCue.js';
import { draggable } from './kit/interact.js';
import { sfx, audio } from './kit/audio.js';
import {
  P3, GOLD, TEAL, RED, add, dist, clamp, mid,
  canForm, makeBench, lineKit, labelKit, pickHandle, rodMesh, placeRod, fillTri,
  boardKit, captionKit, flashKit, uvOf, lit, solid, quiet,
} from './kit/triKit.js';

const Y = 0.022;
const CM = 0.012; // 1 cm
const PRESETS = [
  { name: '3, 4, 8', L: [3, 4, 8] },
  { name: '5, 6, 11', L: [5, 6, 11] },
  { name: '6, 8, 10', L: [6, 8, 10] },
];

export default {
  id: 'tribars',
  fig: '图13.2-1',
  title: '三角形的边',
  flow: 'explore',
  ask: '任意三根木条都能钉成一个三角形吗？<br>钉成以后，推一推，它的形状会变吗？',
  need: '换一组木条，试着把它们首尾相接。',
  conclusion: {
    page: 11, rect: [40, 60, 480, 500],
    quote: '三角形两边的和大于第三边。三角形两边的差小于第三边。三角形是具有稳定性的图形。',
    why: '把两个顶点看成定点，由两点之间线段最短，得到两边之和大于第三边。三边长度一旦确定，三角形的形状就确定，所以三角形具有稳定性。',
    src: '课本 · 13.2.1 三角形的边',
  },

  create({ aim, tag, camera }) {
    const root = new THREE.Group(), group = new THREE.Group(); root.add(group);
    let ui = null, dead = false;
    makeBench(group);
    const { line, setLine } = lineKit(group);
    const { label, setLabel } = labelKit(group);
    const fill = fillTri(group, 0xe8c98a, 0.4);
    const rods = [rodMesh(group, 0xb8893a), rodMesh(group, 0xc49a52), rodMesh(group, 0xa87838)];
    const handles = [pickHandle(group, 0.02), pickHandle(group, 0.02), pickHandle(group, 0.02)];
    const Lns = { path: line(GOLD, 0.002, Y + 0.001), short: line(TEAL, 0.002, Y + 0.0012), gap: line(RED, 0.0024, Y + 0.0014) };
    const LB = { a: label(0.013), b: label(0.013), c: label(0.013), gap: label(0.012), note: label(0.013) };
    const board = boardKit('tb');
    const cap = captionKit(group, Y + 0.002);
    const flash = flashKit(group, Y + 0.002);
    const i = board.i;

    // 三角架与四边形：稳定性对照
    const triF = new THREE.Group(), quadF = new THREE.Group(); group.add(triF, quadF);
    const mkStick = (parent, col) => { const m = solid(new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 1, 10), lit({ color: col, roughness: 0.5 }))); parent.add(m); return m; };
    const triSt = [mkStick(triF, 0x8a6238), mkStick(triF, 0x8a6238), mkStick(triF, 0x8a6238)];
    const quadSt = [mkStick(quadF, 0x6d7c8a), mkStick(quadF, 0x6d7c8a), mkStick(quadF, 0x6d7c8a), mkStick(quadF, 0x6d7c8a)];
    const triPick = pickHandle(group, 0.03, 0.03), quadPick = pickHandle(group, 0.03, 0.03);
    triF.position.set(-0.12, Y, 0.08); quadF.position.set(0.12, Y, 0.08);
    triPick.position.set(-0.12, Y + 0.02, 0.08); quadPick.position.set(0.12, Y + 0.02, 0.08);

    const fresh = () => ({ lens: [6, 8, 10], joined: false, failed: false, proved: false, pushedTri: false, pushedQuad: false, shear: 0, triShake: 0, done: false, beat: 'try', held: '', beatAt: 0, seenFail: false, seenOk: false });
    let S = fresh(), runId = 0;
    const later = (ms, f) => { const id = runId; setTimeout(() => { if (!dead && id === runId) f(); }, ms); };
    const prompt = (txt) => { if (ui?.status) ui.status(txt); };

    function ends() {
      const [a, b, c] = S.lens.map((x) => x * CM); // a=BC, b=CA, c=AB
      const B = [-c / 2, -0.04], C = [c / 2, -0.04];
      if (!canForm(a, b, c)) {
        const A1 = [B[0] + b * 0.15, B[1] + b];
        const A2 = [C[0] - a * 0.15, C[1] + a];
        return { B, C, A1, A2, ok: false, a, b, c };
      }
      const x = (c * c + b * b - a * a) / (2 * c);
      const h = Math.sqrt(Math.max(0, b * b - x * x));
      const A = [B[0] + x, B[1] + h];
      return { B, C, A, ok: true, a, b, c };
    }

    function layoutFrames() {
      const tA = [0, 0.045], tB = [-0.038, -0.03], tC = [0.038, -0.03];
      placeRod(triSt[0], tA, tB, 0.004); placeRod(triSt[1], tB, tC, 0.004); placeRod(triSt[2], tC, tA, 0.004);
      triF.rotation.z = S.triShake;
      const q = S.shear;
      const qA = [-0.04 + q, 0.035], qB = [0.04 + q, 0.035], qC = [0.04, -0.035], qD = [-0.04, -0.035];
      placeRod(quadSt[0], qA, qB, 0.004); placeRod(quadSt[1], qB, qC, 0.004); placeRod(quadSt[2], qC, qD, 0.004); placeRod(quadSt[3], qD, qA, 0.004);
    }

    function layout() {
      const E = ends();
      if (E.ok) {
        placeRod(rods[0], E.A, E.B, Y + 0.003);
        placeRod(rods[1], E.B, E.C, Y + 0.003);
        placeRod(rods[2], E.C, E.A, Y + 0.003);
        fill.set(E.A, E.B, E.C, Y + 0.0004);
        setLine(Lns.gap, null);
        handles[0].position.copy(P3(E.A, Y + 0.012));
        handles[1].position.copy(P3(E.B, Y + 0.012));
        handles[2].position.copy(P3(E.C, Y + 0.012));
        setLabel(LB.gap, '', '', [0, 0], 0);
        if (S.proved) { setLine(Lns.path, [E.B, E.A, E.C]); setLine(Lns.short, [E.B, E.C]); }
        else { setLine(Lns.path, null); setLine(Lns.short, null); }
      } else {
        fill.hide();
        placeRod(rods[0], E.B, E.A1, Y + 0.003);
        placeRod(rods[1], E.B, E.C, Y + 0.003);
        placeRod(rods[2], E.C, E.A2, Y + 0.003);
        setLine(Lns.gap, [E.A1, E.A2]); setLine(Lns.path, null); setLine(Lns.short, null);
        handles[0].position.copy(P3(mid(E.A1, E.A2), Y + 0.012));
        handles[1].position.copy(P3(E.B, Y + 0.012));
        handles[2].position.copy(P3(E.C, Y + 0.012));
        setLabel(LB.gap, '接不上', '#ff8a7a', add(mid(E.A1, E.A2), [0, 0.016]), Y + 0.012);
      }
      const [la, lb, lc] = S.lens;
      setLabel(LB.a, `${la} cm`, '#ffd45c', [0.0, -0.055], Y + 0.01);
      setLabel(LB.b, `${lb} cm`, '#ffd45c', [-0.09, 0.02], Y + 0.01);
      setLabel(LB.c, `${lc} cm`, '#ffd45c', [0.09, 0.02], Y + 0.01);
      layoutFrames();
    }

    function tryJoin() {
      const [a, b, c] = S.lens;
      if (!canForm(a, b, c)) {
        S.joined = false; S.failed = true; S.seenFail = true;
        flash.ripple([0, 0.04], RED); sfx.clink({ freq: 420, gain: 0.05 });
        const longest = Math.max(a, b, c), rest = a + b + c - longest;
        cap.caption(`${rest} ${rest > longest ? '>' : rest === longest ? '=' : '<'} ${longest}，接不上`, '有两边的和小于或等于第三边，不能组成三角形');
        if (!board.rows.some((r) => r.dataset?.k === 'fail')) {
          board.h('探究');
          board(`<span class="n">1</span>三边 ${a} cm、${b} cm、${c} cm：较短两边的和是 ${rest} cm，${rest > longest ? '大于' : rest === longest ? '等于' : '小于'}最长边 ${longest} cm，木条首尾接不上。`, 'fail');
        }
        prompt('换一组能接上的木条：点台面上的木条，轮换长度。');
      } else {
        S.joined = true; S.seenOk = true; S.beat = 'why';
        flash.ripple([0, 0.02], GOLD); sfx.ding(1200, { gain: 0.05 });
        cap.caption('接上了：任意两边的和都大于第三边', '从 B 到 C，绕到 A 比直接走 BC 更长');
        board.h('结论');
        board(`<span class="n">2</span>三角形两边的和大于第三边。依据是：两点之间，线段最短。所以 ${i('BA')} + ${i('AC')} > ${i('BC')}。`, 'ok');
        S.proved = true;
        prompt('推一推左边的三角架和右边的四边形门框。');
        later(400, () => { S.beat = 'stable'; });
      }
      layout();
    }

    function cycleLen(k) {
      const opts = [3, 4, 5, 6, 8, 10, 11];
      S.lens[k] = opts[(opts.indexOf(S.lens[k]) + 1) % opts.length];
      sfx.clink({ freq: 900, gain: 0.03 });
      tryJoin();
    }

    function pushTri() {
      S.pushedTri = true; S.triShake = 0.04;
      sfx.clink({ freq: 700, gain: 0.04 });
      cap.caption('三角架推不动', '三边长度定了，形状就定了');
      setTimeout(() => { S.triShake = 0; layout(); }, 280);
      if (S.pushedQuad) stableDone();
      layout();
    }
    function pushQuad() {
      S.pushedQuad = true; S.shear = 0.028;
      sfx.whoosh({ dur: 0.3, freq: 500, gain: 0.04 });
      cap.caption('四边形一推就歪', '四边形没有稳定性');
      if (S.pushedTri) stableDone();
      layout();
    }
    function stableDone() {
      if (S.done || !S.seenOk) return;
      S.done = true; S.beat = 'end'; board.review();
      flash.ripple([-0.12, 0.08], GOLD); sfx.ding(1320, { gain: 0.06 });
      board(`<span class="n">3</span>三角形具有<span class="ia">稳定性</span>：三边确定，形状就确定。`, 'stable');
      cap.caption('答：两边之和大于第三边才能围成', '三角形的形状不会因扭动而改变');
      board.h('答');
      board(`<b>答</b>：三条线段要满足任意两边的和大于第三边，才能组成三角形。钉成的三角形木架形状不会改变，这就是三角形的稳定性。`, 'ans');
      prompt(''); ui?.unlock?.();
      later(2000, () => { ui?.go?.(2); });
    }

    function pose(k) {
      if (k === 'fail') { S.lens = [3, 4, 8]; tryJoin(); }
      if (k === 'ok') { S.lens = [6, 8, 10]; tryJoin(); }
      if (k === 'stable' || k === 'ans') { S.lens = [6, 8, 10]; S.joined = true; S.proved = true; S.shear = 0.028; layout(); }
    }

    const taps = [
      { obj: handles[0], hint: '点一下，换这根木条的长度', onTap: () => cycleLen(0) },
      { obj: handles[1], hint: '点一下，换这根木条的长度', onTap: () => cycleLen(1) },
      { obj: handles[2], hint: '点一下，换这根木条的长度', onTap: () => cycleLen(2) },
      { obj: triPick, hint: '推一推三角架', onTap: () => pushTri() },
      { obj: quadPick, hint: '推一推四边形', onTap: () => pushQuad() },
    ];
    const dragApi = draggable(group, [], { taps, onClick: () => false, tip: tag?.('', 'pill') });
    let heard = false;
    const pointer = { down: (r, e) => { if (!heard) { heard = true; audio(); } return dragApi.down(r, e); }, move: (r, e) => dragApi.move(r, e), up: (r, e) => dragApi.up(r, e), items: dragApi.items };
    const cue = mathActionCue(camera, pointer, dragApi, () => (S.beat === 'stable' ? triPick : handles[0]));
    function opening() {
      S.lens = [3, 4, 8];
      cap.caption('这三根木条能钉成三角形吗？', '先看 3 cm、4 cm、8 cm');
      prompt('点木条换长度，看哪一组能首尾相接。');
      tryJoin();
    }
    function reset() { cue.reset(); runId++; S = fresh(); board.reset(); cap.reset(); ui?.relock?.(); ui?.go?.(1); opening(); }
    const onKey = (e) => { if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey && !e.target?.closest?.('input,textarea')) reset(); };
    addEventListener('keydown', onKey);
    const DIR = [0.1, 0.55, 0.82];
    layout();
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
          { name: '3 4 8 接不上', run: () => { S.lens = [3, 4, 8]; tryJoin(); }, wait: 0.8 },
          { name: '换成 6 8 10', run: () => { S.lens = [6, 8, 10]; tryJoin(); }, wait: 1 },
          { name: '推三角架', run: () => pushTri(), wait: 0.6 },
          { name: '推四边形', run: () => pushQuad(), wait: 2.2 },
        ],
      },
    };
  },
};
