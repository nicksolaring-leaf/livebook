// 数学 八年级上册 13.1 三角形的概念。
// 木工台上三枚钉、三根木条。学生拖钉子：三点一旦共线，木条摊成一条，围不成三角形；
// 围成以后，边、顶点、角自己长出来。再拖，按边分成不等边 / 等腰 / 等边，按角分成锐角 / 直角 / 钝角。
import * as THREE from 'three';
import { mathActionCue } from './kit/mathActionCue.js';
import { draggable } from './kit/interact.js';
import { sfx, audio } from './kit/audio.js';
import {
  P3, DEG, GOLD, TEAL, RED, add, sub, dist, clamp, mid, ang, wrap, arcPts,
  isCollinear, sideClass, angleClass, sidesOf, angsOf, nearly,
  makeBench, lineKit, labelKit, dotKit, pickHandle, rodMesh, placeRod, fillTri,
  boardKit, captionKit, flashKit, clampOnBench, uvOf, quiet, lit, solid,
} from './kit/triKit.js';

const Y = 0.022;
const A0 = [-0.09, -0.02], B0 = [0.01, -0.07], C0 = [0.10, 0.04];

export default {
  id: 'triconcept',
  fig: '图13.1-1',
  title: '三角形的概念',
  flow: 'explore',
  ask: '三根木条首尾相接，钉在一起。<br>怎样才围成一个三角形？围成以后，怎样按边、按角来分类？',
  need: '拖动三枚钉子，看木条什么时候围得成、什么时候摊平。',
  conclusion: {
    page: 8, rect: [40, 80, 480, 420],
    quote: '由不在同一条直线上的三条线段首尾顺次相接所组成的图形叫作三角形。组成三角形的线段叫作三角形的边，相邻两边的公共端点叫作三角形的顶点，相邻两边所组成的角叫作三角形的内角，简称三角形的角。',
    why: '三点不共线，三条线段才能首尾顺次相接围成三角形。有两边相等的叫等腰三角形，三边都相等的叫等边三角形；等边三角形是特殊的等腰三角形。按角可分为锐角三角形、直角三角形和钝角三角形。',
    src: '课本 · 13.1 三角形的概念',
  },

  create({ aim, tag, camera }) {
    const root = new THREE.Group(), group = new THREE.Group(); root.add(group);
    let ui = null, dead = false;
    const T0 = performance.now(), now = () => (performance.now() - T0) / 1000;
    makeBench(group);
    const { line, setLine } = lineKit(group);
    const { label, setLabel } = labelKit(group);
    const { dotPt } = dotKit(group);
    const fill = fillTri(group, 0xe8c98a, 0.42);
    const rods = [rodMesh(group, 0xb8893a), rodMesh(group, 0xc49a52), rodMesh(group, 0xa87838)];
    const nails = [0, 1, 2].map(() => {
      const g = new THREE.Group();
      const head = solid(new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0046, 0.003, 16), lit({ color: 0x6a6e74, metalness: 0.45, roughness: 0.35 })));
      head.position.y = 0.0015; g.add(head); group.add(g); return g;
    });
    const picks = [pickHandle(group, 0.018), pickHandle(group, 0.018), pickHandle(group, 0.018)];
    const PT = [dotPt(GOLD), dotPt(GOLD), dotPt(GOLD)];
    const L = { ab: line(GOLD, 0.0022, Y, 1), bc: line(GOLD, 0.0022, Y, 1), ca: line(GOLD, 0.0022, Y, 1),
      aA: line(TEAL, 0.0011, Y + 0.0004, 1, 0, 8), aB: line(TEAL, 0.0011, Y + 0.0004, 1, 0, 8), aC: line(TEAL, 0.0011, Y + 0.0004, 1, 0, 8) };
    const LB = { A: label(0.016), B: label(0.016), C: label(0.016), a: label(0.012), b: label(0.012), c: label(0.012),
      gA: label(0.011), gB: label(0.011), gC: label(0.011), kind: label(0.013) };
    const board = boardKit('tc');
    const cap = captionKit(group, Y + 0.002);
    const flash = flashKit(group, Y + 0.002);
    const i = board.i;

    const fresh = () => ({ A: [...A0], B: [...B0], C: [...C0], held: -1, formed: false, named: false, sided: false, angled: false, seenIso: false, seenEq: false, seenRight: false, seenObt: false, done: false, beat: 'join', beatAt: 0, hint: 0, ask: '' });
    let S = fresh(), runId = 0;
    const later = (ms, f) => { const id = runId; setTimeout(() => { if (!dead && id === runId) f(); }, ms); };
    const pts = () => [S.A, S.B, S.C];
    const prompt = (txt) => { S.ask = txt; if (ui?.status) ui.status(txt); };

    function layout() {
      const [A, B, C] = pts();
      const flat = isCollinear(A, B, C);
      for (let k = 0; k < 3; k++) {
        const p = pts()[k];
        nails[k].position.copy(P3(p, Y));
        picks[k].position.copy(P3(p, Y + 0.01));
        PT[k].position.copy(P3(p, Y + 0.001));
        PT[k].visible = S.named;
      }
      placeRod(rods[0], A, B, Y + 0.003);
      placeRod(rods[1], B, C, Y + 0.003);
      placeRod(rods[2], C, A, Y + 0.003);
      if (!flat && S.formed) fill.set(A, B, C, Y + 0.0004); else fill.hide();
      setLine(L.ab, S.named ? [A, B] : null); setLine(L.bc, S.named ? [B, C] : null); setLine(L.ca, S.named ? [C, A] : null);
      const showAng = S.named && !flat;
      const arc = (V, P, Q, r = 0.022) => {
        const a0 = ang(sub(P, V)), a1 = ang(sub(Q, V));
        const d = wrap(a1 - a0); return arcPts(V, r, a0, a0 + d);
      };
      setLine(L.aA, showAng ? arc(A, B, C) : null);
      setLine(L.aB, showAng ? arc(B, C, A) : null);
      setLine(L.aC, showAng ? arc(C, A, B) : null);
      setLabel(LB.A, S.named ? 'A' : '', '#fff6d8', add(A, [-0.012, 0.012]), Y + 0.01);
      setLabel(LB.B, S.named ? 'B' : '', '#fff6d8', add(B, [-0.012, -0.014]), Y + 0.01);
      setLabel(LB.C, S.named ? 'C' : '', '#fff6d8', add(C, [0.012, 0.01]), Y + 0.01);
      const { a, b, c } = sidesOf(A, B, C), an = angsOf(A, B, C);
      setLabel(LB.a, S.named ? 'a' : '', '#ffd45c', add(mid(B, C), [0.01, -0.01]), Y + 0.008);
      setLabel(LB.b, S.named ? 'b' : '', '#ffd45c', add(mid(C, A), [0.012, 0.006]), Y + 0.008);
      setLabel(LB.c, S.named ? 'c' : '', '#ffd45c', add(mid(A, B), [-0.012, -0.008]), Y + 0.008);
      setLabel(LB.gA, showAng ? `${Math.round(an.A * DEG)}°` : '', '#a6f5e0', add(A, [0, -0.028]), Y + 0.008);
      setLabel(LB.gB, showAng ? `${Math.round(an.B * DEG)}°` : '', '#a6f5e0', add(B, [0.02, 0.016]), Y + 0.008);
      setLabel(LB.gC, showAng ? `${Math.round(an.C * DEG)}°` : '', '#a6f5e0', add(C, [-0.022, 0.012]), Y + 0.008);
      const kind = !flat && S.sided ? `${sideClass(A, B, C)} · ${angleClass(A, B, C)}` : '';
      setLabel(LB.kind, kind, '#ffe7a8', [0, 0.105], Y + 0.01);
    }

    function formed() {
      if (S.formed) return;
      S.formed = true; S.named = true; S.beat = 'name'; S.beatAt = now();
      flash.ripple(S.A, GOLD); sfx.ding(1180, { gain: 0.05 });
      cap.caption('围成了一个三角形', '三条线段首尾顺次相接，三个顶点不在同一条直线上');
      board.h('概念');
      board(`<span class="n">1</span>由不在同一条直线上的三条线段首尾顺次相接所组成的图形叫作<span class="ia">三角形</span>。记作 ${i('△ABC')}。`, 'join');
      board(`边是 ${i('AB')}、${i('BC')}、${i('CA')}；顶点是 ${i('A')}、${i('B')}、${i('C')}；角是 ${i('∠A')}、${i('∠B')}、${i('∠C')}。顶点 ${i('A')} 所对的边 ${i('BC')} 用 ${i('a')} 表示。`, 'name');
      prompt('拖动钉子，让两边一样长，再让三边一样长。');
      later(400, () => { S.beat = 'side'; });
      layout();
    }
    function collapsed() {
      cap.caption('三点在同一条直线上', '三条线段摊成一条，围不成三角形');
      prompt('把其中一枚钉子拖离这条直线。');
    }
    function checkClass() {
      const [A, B, C] = pts();
      if (isCollinear(A, B, C)) { collapsed(); return; }
      if (!S.formed) { formed(); return; }
      const sc = sideClass(A, B, C), ac = angleClass(A, B, C);
      S.sided = true;
      if ((sc === '等腰三角形' || sc === '等边三角形') && !S.seenIso) {
        S.seenIso = true; flash.ripple(mid(A, B), GOLD); sfx.ding(1240, { gain: 0.05 });
        cap.caption('有两边相等：等腰三角形', '相等的两边叫作腰，另一边叫作底边');
        board.h('按边分类');
        board(`<span class="n">2</span>有两边相等的三角形叫作<span class="ia">等腰三角形</span>。`, 'iso');
      }
      if (sc === '等边三角形' && !S.seenEq) {
        S.seenEq = true; flash.ripple(A, TEAL); sfx.ding(1360, { gain: 0.06 });
        cap.caption('三边都相等：等边三角形', '等边三角形是特殊的等腰三角形');
        board(`<span class="n">3</span>三边都相等的三角形叫作<span class="ia">等边三角形</span>，它是特殊的等腰三角形。`, 'eq');
        prompt('再拖钉子，让一个角变成直角，再变成钝角。');
        S.beat = 'angle';
      }
      if (ac === '直角三角形' && !S.seenRight) {
        S.seenRight = true; flash.ripple(B, TEAL); sfx.clink({ freq: 1500, gain: 0.04 });
        cap.caption('有一个角是直角：直角三角形', '按三个内角的大小，还可以分成锐角、直角、钝角三角形');
        board.h('按角分类');
        board(`<span class="n">4</span>有一个角是直角的三角形叫作<span class="tl">直角三角形</span>。`, 'right');
      }
      if (ac === '钝角三角形' && !S.seenObt) {
        S.seenObt = true; flash.ripple(A, RED); sfx.ding(1280, { gain: 0.05 });
        cap.caption('有一个角是钝角：钝角三角形', '三个角都是锐角的，叫锐角三角形');
        board(`<span class="n">5</span>三个角都是锐角的叫<span class="tl">锐角三角形</span>；有一个角是钝角的叫<span class="tl">钝角三角形</span>。`, 'obt');
      }
      if (S.seenIso && S.seenEq && S.seenRight && S.seenObt && !S.done) finish();
      layout();
    }
    function finish() {
      S.done = true; S.beat = 'end'; board.review();
      cap.caption('答：不共线才能围成三角形', '按边看有没有相等的边；按角看最大的那个角');
      board.h('答');
      board(`<b>答</b>：三条线段首尾顺次相接，并且三个顶点不在同一条直线上，才围成三角形。按边分成三边都不相等的三角形和等腰三角形，等边三角形是特殊的等腰三角形；按角分成锐角三角形、直角三角形和钝角三角形。`, 'ans');
      prompt(''); ui?.unlock?.();
      later(2200, () => { ui?.go?.(2); ui?.fold?.(false); });
    }
    function pose(k) {
      if (k === 'join' || k === 'name') { S.A = [...A0]; S.B = [...B0]; S.C = [...C0]; S.formed = S.named = true; }
      if (k === 'iso') { S.A = [0.00, 0.07]; S.B = [-0.09, -0.06]; S.C = [0.09, -0.06]; S.formed = S.named = S.seenIso = true; }
      if (k === 'eq') { const r = 0.09; S.A = [0, 0.07]; S.B = [-r * Math.sin(Math.PI / 3), 0.07 - r * 1.5]; S.C = [r * Math.sin(Math.PI / 3), 0.07 - r * 1.5]; S.formed = S.named = S.sided = S.seenEq = true; }
      if (k === 'right') { S.A = [-0.08, 0.06]; S.B = [-0.08, -0.07]; S.C = [0.08, -0.07]; S.formed = S.named = S.sided = true; }
      if (k === 'obt' || k === 'ans') { S.A = [-0.10, -0.01]; S.B = [-0.02, -0.07]; S.C = [0.12, -0.05]; S.formed = S.named = S.sided = true; }
      layout();
    }

    const uv = uvOf;
    const drags = picks.map((obj, k) => ({
      obj, cueTarget: nails[k], plane: 'xz', offset: Y + 0.004,
      hint: () => '拖动这枚钉子',
      onStart: () => { S.held = k; if (!S.formed) board.h('问题'); },
      onDrag: (p) => {
        const q = clampOnBench(uv(p));
        if (k === 0) S.A = q; else if (k === 1) S.B = q; else S.C = q;
        layout();
      },
      onEnd: () => { S.held = -1; checkClass(); },
    }));
    const dragApi = draggable(group, drags, { onClick: () => false, tip: tag?.('', 'pill') });
    let heard = false;
    const pointer = { down: (r, e) => { if (!heard) { heard = true; audio(); } return dragApi.down(r, e); }, move: (r, e) => dragApi.move(r, e), up: (r, e) => dragApi.up(r, e), items: dragApi.items };
    const cue = mathActionCue(camera, pointer, dragApi, () => picks[S.held >= 0 ? S.held : 0]);
    function opening() { cap.caption('怎样才围成一个三角形？', '拖动三枚钉子，看三根木条'); prompt('拖动钉子，看三根木条什么时候围成三角形。'); }
    function reset() {
      cue.reset(); runId++; S = fresh(); board.reset(); cap.reset(); fill.hide();
      ui?.relock?.(); ui?.go?.(1); opening(); layout();
    }
    const onKey = (e) => { if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey && !e.target?.closest?.('input,textarea')) reset(); };
    addEventListener('keydown', onKey);
    layout();
    const DIR = [0.12, 0.55, 0.82];
    return {
      group: root, card: false, place: 'spread', scale: 0.95,
      size: { w: 0.40, d: 0.32, h: 0.05 },
      view: { elev: 36, azim: 12, lookY: 0.18, frameMargin: 1.0 },
      pointer: cue.pointer,
      mount(u) {
        ui = u; board.mount(u, () => S.done, pose);
        ui.go?.(1); if (!cap.cap.key) opening(); else if (S.ask) ui.status?.(S.ask);
        requestAnimationFrame(() => aim?.(DIR)); setTimeout(() => { if (!dead) aim?.(DIR); }, 700);
      },
      dispose() { cue.dispose(); dead = true; runId++; removeEventListener('keydown', onKey); board.dispose(); },
      update() { cap.tick(); flash.tick(); cue.update(S.beat); },
      debug: {
        get S() { return S; }, pose, rows: board.rows,
        qa: [
          { name: '摊成共线', run: () => { S.A = [-0.12, 0]; S.B = [0, 0]; S.C = [0.12, 0]; checkClass(); }, wait: 0.6 },
          { name: '围成三角形', run: () => { S.A = [...A0]; S.B = [...B0]; S.C = [...C0]; checkClass(); }, wait: 1.2 },
          { name: '拖成等腰', run: () => { pose('iso'); checkClass(); }, wait: 1 },
          { name: '拖成等边', run: () => { pose('eq'); checkClass(); }, wait: 1 },
          { name: '拖成直角', run: () => { pose('right'); checkClass(); }, wait: 1 },
          { name: '拖成钝角', run: () => { pose('obt'); checkClass(); }, wait: 2.4 },
        ],
      },
    };
  },
};
