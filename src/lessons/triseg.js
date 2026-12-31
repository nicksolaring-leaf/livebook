// 数学 八年级上册 13.2.2 三角形的中线、角平分线、高。
// 一块三角形木板。学生拖动对边上的点 D：放到中点就是中线，放到角平分处就是角平分线，让 AD 垂直于 BC 就是高。
// 三条中线交于重心；把钝角顶点拖出去，有两条高落到三角形外部。
import * as THREE from 'three';
import { mathActionCue } from './kit/mathActionCue.js';
import { draggable } from './kit/interact.js';
import { sfx, audio } from './kit/audio.js';
import {
  P3, DEG, GOLD, TEAL, BLUE, RED, add, sub, mul, unit, dist, clamp, mid, angAt,
  makeBench, lineKit, labelKit, dotKit, pickHandle, fillTri,
  boardKit, captionKit, flashKit, clampOnBench, uvOf, lit, solid,
} from './kit/triKit.js';

const Y = 0.022;

export default {
  id: 'triseg',
  fig: '图13.2-5',
  title: '中线、角平分线和高',
  flow: 'explore',
  ask: '三角形里除了三条边，还有哪些重要线段？<br>中线、角平分线和高，各是怎样画出来的？',
  need: '拖动对边上的点 D，分别作出中线、角平分线和高。',
  conclusion: {
    page: 13, rect: [40, 50, 480, 520],
    quote: '连接三角形的顶点和对边中点的线段叫作三角形的中线。三角形的一个内角的平分线与这个角的对边相交，这个角的顶点和交点之间的线段叫作三角形的角平分线。从三角形的一个顶点向它的对边所在直线作垂线，顶点和垂足之间的线段叫作三角形的高。',
    why: '三条中线交于一点，叫作三角形的重心。锐角三角形的三条高都在内部；直角三角形有两条高是直角边；钝角三角形有两条高在外部。',
    src: '课本 · 13.2.2 三角形的中线、角平分线、高',
  },

  create({ aim, tag, camera }) {
    const root = new THREE.Group(), group = new THREE.Group(); root.add(group);
    let ui = null, dead = false;
    makeBench(group);
    const { line, setLine } = lineKit(group);
    const { label, setLabel } = labelKit(group);
    const { dotPt } = dotKit(group);
    const fill = fillTri(group, 0xe4c48a, 0.5);
    const pickA = pickHandle(group, 0.018), pickD = pickHandle(group, 0.016), pickG = pickHandle(group, 0.02);
    const PT = { A: dotPt(GOLD), B: dotPt(GOLD), C: dotPt(GOLD), D: dotPt(TEAL), G: dotPt(RED) };
    const Ln = {
      ab: line(GOLD, 0.002, Y), bc: line(GOLD, 0.002, Y), ca: line(GOLD, 0.002, Y),
      ad: line(TEAL, 0.0022, Y + 0.0006),
      m1: line(0xd4a017, 0.0014, Y + 0.0004), m2: line(0xd4a017, 0.0014, Y + 0.0004), m3: line(0xd4a017, 0.0014, Y + 0.0004),
      ext: line(0xffffff, 0.0008, Y, 0.7, 0.003),
      sq: line(RED, 0.001, Y + 0.0008),
    };
    const LB = { A: label(0.016), B: label(0.016), C: label(0.016), D: label(0.014), G: label(0.014), tip: label(0.012) };
    const board = boardKit('ts');
    const cap = captionKit(group, Y + 0.002);
    const flash = flashKit(group, Y + 0.002);
    const i = board.i;
    const finger = solid(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.028, 12), lit({ color: 0xe0b089, roughness: 0.7 })));
    finger.visible = false; group.add(finger);

    const fresh = () => ({
      A: [0.00, 0.08], B: [-0.11, -0.07], C: [0.12, -0.07], D: [0.02, -0.07],
      mode: 'median', gotM: false, gotBis: false, gotH: false, three: false, hung: false, obtuse: false, sawOut: false, outH: null,
      done: false, beat: 'median', held: '',
    });
    let S = fresh(), runId = 0;
    const later = (ms, f) => { const id = runId; setTimeout(() => { if (!dead && id === runId) f(); }, ms); };
    const prompt = (txt) => { if (ui?.status) ui.status(txt); };

    const foot = (P, B, C) => {
      const u = unit(sub(C, B)), t = (P[0] - B[0]) * u[0] + (P[1] - B[1]) * u[1];
      return add(B, mul(u, t));
    };
    const bisectorHit = (A, B, C) => {
      const ab = dist(A, B), ac = dist(A, C);
      return add(B, mul(sub(C, B), ab / (ab + ac)));
    };
    const centroid = (A, B, C) => [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];

    function layout() {
      const { A, B, C, D } = S;
      fill.set(A, B, C, Y + 0.0003);
      setLine(Ln.ab, [A, B]); setLine(Ln.bc, [B, C]); setLine(Ln.ca, [C, A]);
      setLine(Ln.ad, S.outH ? S.outH : [A, D]);
      PT.A.position.copy(P3(A, Y + 0.001)); PT.B.position.copy(P3(B, Y + 0.001)); PT.C.position.copy(P3(C, Y + 0.001)); PT.D.position.copy(P3(D, Y + 0.0012));
      pickA.position.copy(P3(A, Y + 0.012)); pickD.position.copy(P3(D, Y + 0.012));
      const G = centroid(A, B, C); pickG.position.copy(P3(G, Y + 0.012));
      PT.G.position.copy(P3(G, Y + 0.0014)); PT.G.visible = S.three;
      setLabel(LB.A, 'A', '#fff6d8', add(A, [0, 0.014]), Y + 0.01);
      setLabel(LB.B, 'B', '#fff6d8', add(B, [-0.012, -0.012]), Y + 0.01);
      setLabel(LB.C, 'C', '#fff6d8', add(C, [0.012, -0.012]), Y + 0.01);
      setLabel(LB.D, 'D', '#a6f5e0', add(D, [0, -0.016]), Y + 0.01);
      setLabel(LB.G, S.three ? 'G' : '', '#ff8a7a', add(G, [0.012, 0.01]), Y + 0.01);
      if (S.three) {
        setLine(Ln.m1, [A, mid(B, C)]); setLine(Ln.m2, [B, mid(C, A)]); setLine(Ln.m3, [C, mid(A, B)]);
      } else { setLine(Ln.m1, null); setLine(Ln.m2, null); setLine(Ln.m3, null); }
      const F = foot(A, B, C);
      const onSeg = dist(F, B) + dist(F, C) < dist(B, C) + 0.002;
      setLine(Ln.ext, S.mode === 'alt' && !onSeg ? [B[0] < C[0] ? (F[0] < B[0] ? F : C) : F, B[0] < C[0] ? (F[0] < B[0] ? B : F) : F] : null);
      if (S.mode === 'alt') {
        const u = unit(sub(C, B)), n = [-u[1], u[0]], s = 0.01;
        setLine(Ln.sq, [add(F, mul(u, s)), add(add(F, mul(u, s)), mul(n, s)), add(F, mul(n, s))]);
      } else setLine(Ln.sq, null);
      finger.visible = S.hung; finger.position.copy(P3(G, Y - 0.01));
      let tip = '';
      if (S.mode === 'median') tip = nearlyMid(D, B, C) ? 'BD = DC' : '把 D 拖到 BC 的中点';
      if (S.mode === 'bis') tip = `∠BAD ${Math.round(angAt(A, B, D) * DEG)}°  ∠CAD ${Math.round(angAt(A, C, D) * DEG)}°`;
      if (S.mode === 'alt') tip = onSeg ? 'AD ⊥ BC' : '垂足落到边的延长线上';
      setLabel(LB.tip, tip, '#ffe7a8', [0, 0.11], Y + 0.01);
    }
    const nearlyMid = (D, B, C) => dist(D, mid(B, C)) < 0.008;

    function projectD(p) {
      const u = unit(sub(S.C, S.B));
      let t = (p[0] - S.B[0]) * u[0] + (p[1] - S.B[1]) * u[1];
      const L = dist(S.B, S.C);
      if (S.mode !== 'alt') t = clamp(t, 0.004, L - 0.004);
      else t = clamp(t, -0.08, L + 0.08);
      return add(S.B, mul(u, t));
    }

    function checkD() {
      const { A, B, C, D } = S;
      if (S.mode === 'median' && nearlyMid(D, B, C) && !S.gotM) {
        S.gotM = true; S.D = mid(B, C); flash.ripple(S.D, GOLD); sfx.ding(1180, { gain: 0.05 });
        cap.caption('AD 是边 BC 上的中线', '连接顶点和对边中点的线段');
        board.h('中线'); board(`<span class="n">1</span>连接 ${i('A')} 和 ${i('BC')} 的中点 ${i('D')}，${i('AD')} 叫作 ${i('△ABC')} 的边 ${i('BC')} 上的<span class="ia">中线</span>。`, 'median');
        S.mode = 'bis'; S.beat = 'bis'; prompt('再拖 D，让 AD 平分 ∠A。');
      } else if (S.mode === 'bis' && Math.abs(angAt(A, B, D) - angAt(A, C, D)) < 0.04 && !S.gotBis) {
        S.gotBis = true; S.D = bisectorHit(A, B, C); flash.ripple(A, TEAL); sfx.ding(1240, { gain: 0.05 });
        cap.caption('AD 是 △ABC 的一条角平分线', '角平分线是线段，不是射线');
        board.h('角平分线'); board(`<span class="n">2</span>${i('∠A')} 的平分线交对边于 ${i('D')}，线段 ${i('AD')} 叫作 ${i('△ABC')} 的<span class="tl">角平分线</span>。`, 'bis');
        S.mode = 'alt'; S.beat = 'alt'; prompt('再拖 D，让 AD 垂直于 BC。');
      } else if (S.mode === 'alt' && Math.abs(angAt(D, A, C) - Math.PI / 2) < 0.05 && !S.gotH) {
        S.gotH = true; S.D = foot(A, B, C); flash.ripple(S.D, RED); sfx.ding(1300, { gain: 0.05 });
        cap.caption('AD 是边 BC 上的高', '从顶点向对边所在直线作垂线');
        board.h('高'); board(`<span class="n">3</span>从 ${i('A')} 向 ${i('BC')} 所在直线作垂线，垂足为 ${i('D')}，${i('AD')} 叫作边 ${i('BC')} 上的<span class="rd">高</span>。`, 'alt');
        S.beat = 'three'; prompt('点一下木板中心附近，画出三条中线。');
      }
      layout();
    }

    function showThree() {
      if (!S.gotH || S.three) return;
      S.three = true; S.beat = 'hang';
      flash.ripple(centroid(S.A, S.B, S.C), RED); sfx.ding(1360, { gain: 0.06 });
      cap.caption('三条中线相交于一点', '这个交点叫作三角形的重心');
      board(`<span class="n">4</span>一个三角形有三条中线，它们相交于一点。交点叫作三角形的<span class="rd">重心</span>。`, 'three');
      prompt('点重心，用手指顶住这块匀质木板。');
      layout();
    }
    function hang() {
      if (!S.three || S.hung) return;
      S.hung = true; sfx.clink({ freq: 800, gain: 0.04 });
      cap.caption('顶住重心，木板保持平衡', '匀质三角形薄板的重心就是三条中线的交点');
      S.beat = 'obtuse'; prompt('拖动顶点 A，把三角形拖成钝角三角形，再看高。');
      layout();
    }
    function outsideFoot(P, Q, R) {
      const F = foot(P, Q, R);
      return dist(F, Q) + dist(F, R) > dist(Q, R) + 0.004 ? F : null;
    }
    function checkObtuse() {
      const m = Math.max(angAt(S.A, S.B, S.C), angAt(S.B, S.C, S.A), angAt(S.C, S.A, S.B));
      if (m > Math.PI / 2 + 0.05) {
        S.obtuse = true; S.mode = 'alt';
        const pairs = [[S.A, S.B, S.C], [S.B, S.C, S.A], [S.C, S.A, S.B]];
        let Fout = null, from = null;
        for (const [P, Q, R] of pairs) { const F = outsideFoot(P, Q, R); if (F) { Fout = F; from = P; break; } }
        S.D = foot(S.A, S.B, S.C);
        S.outH = Fout ? [from, Fout] : null;
        if (Fout && !S.sawOut) {
          S.sawOut = true; flash.ripple(Fout, RED); sfx.ding(1280, { gain: 0.05 });
          cap.caption('钝角三角形有两条高在外部', '垂足落在边的延长线上');
          board(`<span class="n">5</span>锐角三角形的三条高都在内部；直角三角形有两条高恰好是直角边；钝角三角形有两条高在三角形的外部。`, 'obt');
          finish();
        }
      }
      layout();
    }
    function finish() {
      if (S.done) return;
      S.done = true; S.beat = 'end'; board.review();
      cap.caption('答：中线、角平分线、高', '三条中线交于重心');
      board.h('答');
      board(`<b>答</b>：中线连接顶点和对边中点；角平分线是内角平分线与对边相交得到的线段；高是从顶点向对边所在直线所作的垂线段。三条中线交于重心。`, 'ans');
      prompt(''); ui?.unlock?.();
      later(2000, () => { ui?.go?.(2); });
    }
    function pose(k) {
      if (k === 'median') { S.mode = 'median'; S.D = mid(S.B, S.C); S.gotM = true; }
      if (k === 'bis') { S.mode = 'bis'; S.D = bisectorHit(S.A, S.B, S.C); }
      if (k === 'alt') { S.mode = 'alt'; S.D = foot(S.A, S.B, S.C); }
      if (k === 'three' || k === 'ans') { S.three = true; S.hung = k === 'ans'; }
      if (k === 'obt') { S.A = [-0.02, 0.01]; S.B = [-0.12, -0.07]; S.C = [0.12, -0.06]; S.mode = 'alt'; S.D = foot(S.A, S.B, S.C); S.three = true; }
      layout();
    }

    const drags = [
      { obj: pickD, plane: 'xz', offset: Y + 0.004, hint: () => '拖动点 D', onStart: () => { S.held = 'D'; }, onDrag: (p) => { S.D = projectD(uvOf(p)); layout(); }, onEnd: () => { S.held = ''; checkD(); } },
      { obj: pickA, plane: 'xz', offset: Y + 0.004, hint: () => '拖动顶点 A', enabled: () => S.gotH, onStart: () => { S.held = 'A'; }, onDrag: (p) => { S.A = clampOnBench(uvOf(p)); if (S.mode === 'alt') S.D = foot(S.A, S.B, S.C); layout(); }, onEnd: () => { S.held = ''; checkObtuse(); } },
    ];
    const taps = [
      { obj: pickG, hint: () => (S.three ? '顶住重心' : '画出三条中线'), onTap: () => { if (!S.three) showThree(); else hang(); } },
    ];
    const dragApi = draggable(group, drags, { taps, onClick: () => false, tip: tag?.('', 'pill') });
    let heard = false;
    const pointer = { down: (r, e) => { if (!heard) { heard = true; audio(); } return dragApi.down(r, e); }, move: (r, e) => dragApi.move(r, e), up: (r, e) => dragApi.up(r, e), items: dragApi.items };
    const cue = mathActionCue(camera, pointer, dragApi, () => (S.beat === 'three' || S.beat === 'hang' ? pickG : S.beat === 'obtuse' ? pickA : pickD));
    function opening() { cap.caption('D 在对边上，AD 什么时候是中线？', '拖动点 D'); prompt('拖动点 D，先作出边 BC 上的中线。'); layout(); }
    function reset() { cue.reset(); runId++; S = fresh(); board.reset(); cap.reset(); finger.visible = false; ui?.relock?.(); ui?.go?.(1); opening(); }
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
          { name: '作出中线', run: () => { S.D = mid(S.B, S.C); checkD(); }, wait: 0.8 },
          { name: '作出角平分线', run: () => { S.D = bisectorHit(S.A, S.B, S.C); checkD(); }, wait: 0.8 },
          { name: '作出高', run: () => { S.D = foot(S.A, S.B, S.C); checkD(); }, wait: 0.8 },
          { name: '三条中线', run: () => showThree(), wait: 0.8 },
          { name: '顶住重心', run: () => hang(), wait: 0.6 },
          { name: '拖成钝角', run: () => { S.A = [-0.06, 0.05]; S.B = [0.02, -0.05]; S.C = [0.14, -0.05]; checkObtuse(); }, wait: 2.2 },
        ],
      },
    };
  },
};
