// 第十三章「三角形」几张活页共用的纸面、木工台、墨线、板书和几何。
// 数学的线、点、角仍按课本插图的样子画；情境只负责把学生放进这一课真正用得上的世界。
import * as THREE from 'three';
import { add, sub, mul, unit, dist, clamp, mid, ang, wrap, arcPts } from './sheet.js';

export { add, sub, mul, unit, dist, clamp, mid, ang, wrap, arcPts };
export const P3 = (p, y = 0) => new THREE.Vector3(p[0], y, -p[1]);
export const DEG = 180 / Math.PI;
export const GOLD = 0xffc83d, TEAL = 0x5cd0b3, BLUE = 0x58c4dd, RED = 0xfc6255, INK = 0xf4efe4, WOOD = 0xc4a574;

export const tex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
export const lit = (o) => new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0.02, ...o });
export const basic = (o) => new THREE.MeshBasicMaterial(o);
export const quiet = (m) => { m.raycast = () => {}; m.userData.noFrame = true; return m; };
export const solid = (m) => { m.castShadow = true; m.receiveShadow = true; m.raycast = () => {}; m.userData.noFrame = true; return m; };

export const area2 = (A, B, C) => (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
export const angAt = (V, P, Q) => Math.abs(wrap(ang(sub(Q, V)) - ang(sub(P, V))));
export const sidesOf = (A, B, C) => ({ a: dist(B, C), b: dist(C, A), c: dist(A, B) });
export const angsOf = (A, B, C) => ({ A: angAt(A, B, C), B: angAt(B, C, A), C: angAt(C, A, B) });
export const nearly = (x, y, e = 0.004) => Math.abs(x - y) < e;
export const isCollinear = (A, B, C, e = 0.0012) => Math.abs(area2(A, B, C)) < e || Math.min(dist(A, B), dist(B, C), dist(C, A)) < 0.012;

export function sideClass(A, B, C) {
  const { a, b, c } = sidesOf(A, B, C);
  const ab = nearly(a, b, 0.005), bc = nearly(b, c, 0.005), ca = nearly(c, a, 0.005);
  if (ab && bc) return '等边三角形';
  if (ab || bc || ca) return '等腰三角形';
  return '三边都不相等的三角形';
}
export function angleClass(A, B, C) {
  const { A: aA, B: aB, C: aC } = angsOf(A, B, C), m = Math.max(aA, aB, aC);
  if (Math.abs(m - Math.PI / 2) < 0.035) return '直角三角形';
  if (m > Math.PI / 2) return '钝角三角形';
  return '锐角三角形';
}
export function canForm(a, b, c) { return a + b > c + 1e-6 && b + c > a + 1e-6 && c + a > b + 1e-6; }

export function woodTex() {
  return tex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#c9a36a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      g.strokeStyle = `rgba(${120 + (y % 17)},${86 + (y % 11)},${42},${0.08 + (y % 5) * 0.01})`;
      g.beginPath(); g.moveTo(0, y); for (let x = 0; x < w; x += 18) g.lineTo(x, y + Math.sin(x * 0.02 + y) * 1.4); g.stroke();
    }
    for (let k = 0; k < 1800; k++) { g.fillStyle = `rgba(90,60,28,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1); }
  });
}

export function makeBench(group, { w = 0.40, d = 0.32, h = 0.018, color } = {}) {
  const map = woodTex(); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2.2, 1.8);
  const top = solid(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lit({ map, color: color || 0xffffff, roughness: 0.78 })));
  top.position.y = h / 2; top.userData.qaSupport = true; group.add(top);
  const lip = solid(new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, 0.006, d + 0.012), lit({ color: 0x8a6238, roughness: 0.7 })));
  lip.position.y = 0.002; group.add(lip);
  return { top, h };
}

export function ribbon(pts2, hw, dash) {
  const out = [], uvs = []; let acc = 0;
  const push = (p, q, n) => {
    out.push(p[0] + n[0], 0, -(p[1] + n[1]), p[0] - n[0], 0, -(p[1] - n[1]), q[0] + n[0], 0, -(q[1] + n[1]), q[0] + n[0], 0, -(q[1] + n[1]), p[0] - n[0], 0, -(p[1] - n[1]), q[0] - n[0], 0, -(q[1] - n[1]));
    uvs.push(0, 0.5, 1, 0.5, 0, 0.5, 0, 0.5, 1, 0.5, 1, 0.5);
  };
  for (let i = 0; i < pts2.length - 1; i++) {
    const a = pts2[i], b = pts2[i + 1], d = sub(b, a), l = Math.hypot(...d); if (l < 1e-7) continue;
    const n = [(-d[1] / l) * hw, (d[0] / l) * hw];
    if (!dash) push(a, b, n);
    else {
      let t = 0;
      while (t < l - 1e-9) {
        const ph = (acc + t) % (dash * 2), on = ph < dash, step = Math.max(1e-6, Math.min(l - t, on ? dash - ph : dash * 2 - ph));
        if (on) push(add(a, mul(d, t / l)), add(a, mul(d, (t + step) / l)), n);
        t += step;
      }
      acc += l;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}

export function lineKit(group) {
  const beamTex = tex(64, 4, (g, w) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    for (const [o, a] of [[0, 0], [0.14, 0.5], [0.26, 1], [0.74, 1], [0.86, 0.5], [1, 0]]) gr.addColorStop(o, `rgba(255,255,255,${a})`);
    g.fillStyle = gr; g.fillRect(0, 0, w, 4);
  });
  beamTex.colorSpace = THREE.NoColorSpace;
  const sub3 = (color, w, y, order, o, dash) => {
    const m = quiet(new THREE.Mesh(new THREE.BufferGeometry(), basic({ color, map: beamTex, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide })));
    m.position.y = y; m.renderOrder = order; m.visible = false; m.userData.w = w; m.userData.o = o; m.userData.dash = dash; group.add(m); return m;
  };
  const line = (color, w, y, o = 1, dash = 0, order = 6) => sub3(color, w, y, order, o, dash);
  const setLine = (m, p) => {
    if (!p) { m.visible = false; return; }
    m.geometry.dispose(); m.geometry = ribbon(p, m.userData.w / 2, m.userData.dash); m.visible = true;
  };
  return { line, setLine };
}

export function labelKit(group) {
  const measure = (font, txt) => { const g = document.createElement('canvas').getContext('2d'); g.font = font; return g.measureText(txt).width; };
  const labTex = (txt, col, px = 64) => {
    const f = /^[A-Z]′?$|^[a-z]$|^l$/.test(txt) ? `italic 500 ${px * 1.08}px "Times New Roman",serif` : `600 ${px}px "Times New Roman","Songti SC","STSong",serif`;
    return tex(Math.ceil(measure(f, txt)) + 44, Math.round(px * 1.55), (g, w, h) => {
      g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.shadowColor = 'rgba(6,10,14,0.55)'; g.shadowBlur = px * 0.18; g.lineWidth = px * 0.14; g.strokeStyle = 'rgba(20,16,10,0.55)'; g.strokeText(txt, w / 2, h / 2 + 2);
      g.shadowBlur = 0; g.fillStyle = col; g.fillText(txt, w / 2, h / 2 + 2);
    });
  };
  const label = (hgt) => {
    const sp = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })));
    sp.renderOrder = 20; sp.userData.h = hgt; sp.userData.k = ''; group.add(sp); sp.visible = false; return sp;
  };
  const setLabel = (sp, txt, col, p, y) => {
    if (!txt) { sp.visible = false; return; }
    if (sp.userData.k !== txt + col) {
      sp.userData.k = txt + col; const t = labTex(txt, col);
      sp.material.map?.dispose?.(); sp.material.map = t; sp.material.needsUpdate = true;
      sp.scale.set((sp.userData.h * t.image.width) / t.image.height, sp.userData.h, 1);
    }
    sp.position.copy(P3(p, y)); sp.visible = true;
  };
  return { label, setLabel };
}

export function dotKit(group) {
  const discGeo = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const dotPt = (col) => {
    const g = new THREE.Group();
    const rim = quiet(new THREE.Mesh(discGeo, basic({ color: 0x1a140c, transparent: true, opacity: 0.5, depthWrite: false })));
    const core = quiet(new THREE.Mesh(discGeo, basic({ color: col, transparent: true, depthWrite: false })));
    rim.scale.setScalar(0.0036); core.scale.setScalar(0.0026); rim.position.y = 0.00005; core.position.y = 0.0001;
    rim.renderOrder = 11; core.renderOrder = 12; g.add(rim, core); group.add(g); return g;
  };
  return { dotPt };
}

export function pickHandle(group, r = 0.016, h = 0.02) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), basic({ visible: false }));
  m.userData.pick = true; m.userData.noFrame = true; group.add(m); return m;
}

export function rodMesh(group, color = 0xc48a3a) {
  const m = solid(new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 1, 12), lit({ color, roughness: 0.55 })));
  group.add(m); return m;
}
export function placeRod(mesh, a, b, y) {
  const d = dist(a, b), midp = mid(a, b);
  mesh.scale.set(1, Math.max(0.004, d), 1);
  mesh.position.copy(P3(midp, y));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - a[0], 0, -(b[1] - a[1])).normalize());
}

export function fillTri(group, color = 0xf0d9a0, opacity = 0.55) {
  const m = quiet(new THREE.Mesh(new THREE.BufferGeometry(), lit({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 })));
  m.renderOrder = 4; group.add(m);
  m.set = (A, B, C, y) => {
    m.geometry.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([A[0], y, -A[1], B[0], y, -B[1], C[0], y, -C[1]], 3));
    g.computeVertexNormals(); m.geometry = g; m.visible = true;
  };
  m.hide = () => { m.visible = false; };
  return m;
}

export function boardKit(prefix) {
  const css = document.createElement('style');
  css.textContent = `
.${prefix}-board{margin:4px 0 6px;display:flex;flex-direction:column;gap:8px;font:15px/1.7 "Kaiti SC","STKaiti","Songti SC",serif;color:#2b2722}
.${prefix}-board .rb-row{opacity:0;transform:translateY(5px);transition:opacity .5s,transform .5s,background-color 2.4s;padding:3px 8px 3px 6px;border-radius:5px;border-left:3px solid transparent}
.${prefix}-board .rb-row.in{opacity:1;transform:none}
.${prefix}-board .rb-row.fresh{background:rgba(255,206,110,.34);border-left-color:#d98a2b}
.${prefix}-board .n{display:inline-block;min-width:1.25em;color:#b0532a;font-weight:700}
.${prefix}-board b{color:#8a2f1d}
.${prefix}-board i{font-family:"Times New Roman",serif;font-style:italic;letter-spacing:.02em}
.${prefix}-board .ia{color:#c98600;font-weight:600}.${prefix}-board .ca{color:#2589b0;font-weight:600}.${prefix}-board .tl{color:#1a9a82;font-weight:600}.${prefix}-board .rd{color:#c4473a;font-weight:600}
.${prefix}-board .rb-h{font:600 12px/1.3 "PingFang SC","Hiragino Sans GB",sans-serif;color:#a07a45;letter-spacing:.3em;margin:6px 0 -4px;opacity:0;transition:opacity .4s}
.${prefix}-board .rb-h.in{opacity:1}
.${prefix}-board.review .rb-row[data-k]{cursor:pointer}.${prefix}-board.review .rb-row[data-k]:hover{background:rgba(255,206,110,.16)}
.${prefix}-board .rb-row.sel{background:rgba(255,206,110,.34);border-left-color:#d98a2b}`;
  document.head.append(css);
  let boardEl = null, lastH = ''; const rows = [];
  const reveal = (r) => {
    const body = boardEl?.closest('.p-body'); if (!body) return;
    setTimeout(() => { const rb = r.getBoundingClientRect(), bb = body.getBoundingClientRect(); if (rb.bottom > bb.bottom - 14) body.scrollBy({ top: rb.bottom - bb.bottom + 28, behavior: 'smooth' }); }, 80);
  };
  const board = (html, key = '') => {
    const r = document.createElement('div'); r.className = 'rb-row'; r.innerHTML = html; r.dataset.k = key; rows.push(r);
    for (const o of rows) o.classList?.remove('fresh');
    if (boardEl) { boardEl.append(r); requestAnimationFrame(() => { r.classList.add('in', 'fresh'); reveal(r); }); }
    return r;
  };
  board.h = (title) => {
    if (title === lastH) return; lastH = title;
    const r = document.createElement('div'); r.className = 'rb-h'; r.textContent = title; rows.push(r);
    if (boardEl) { boardEl.append(r); requestAnimationFrame(() => { r.classList.add('in'); reveal(r); }); }
  };
  board.mount = (u, done, onPose) => {
    boardEl = document.createElement('div'); boardEl.className = `${prefix}-board` + (done ? ' review' : '');
    u.controls?.append(boardEl);
    boardEl.addEventListener('click', (e) => {
      const r = e.target.closest?.('.rb-row'); if (!done() || !r?.dataset.k) return;
      for (const o of rows) o.classList?.remove('sel', 'fresh'); r.classList.add('sel'); onPose?.(r.dataset.k);
    });
    for (const r of rows) { boardEl.append(r); r.classList.add('in'); }
  };
  board.reset = () => { rows.length = 0; lastH = ''; if (boardEl) { boardEl.innerHTML = ''; boardEl.classList.remove('review'); } };
  board.review = () => boardEl?.classList.add('review');
  board.dispose = () => css.remove();
  board.rows = rows;
  board.i = (s) => `<i>${s}</i>`;
  return board;
}

export function captionKit(group, y = 0.012) {
  const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.028).rotateX(-Math.PI / 2), basic({ transparent: true, opacity: 0, depthWrite: false })));
  mesh.position.set(0, y, 0.145); mesh.renderOrder = 3; group.add(mesh);
  const cap = { key: '', born: -9 };
  const paint = (big, small) => tex(1600, 120, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const band = g.createLinearGradient(80, 0, w - 80, 0);
    band.addColorStop(0, 'rgba(42,30,16,0)'); band.addColorStop(0.08, 'rgba(42,30,16,0.62)'); band.addColorStop(0.92, 'rgba(42,30,16,0.62)'); band.addColorStop(1, 'rgba(42,30,16,0)');
    g.fillStyle = band; g.fillRect(40, 10, w - 80, h - 20);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 42px "Times New Roman","Songti SC","STSong",serif'; g.fillStyle = '#f8efdc'; g.fillText(big, w / 2, small ? 46 : 60);
    if (small) { g.font = '500 28px "Times New Roman","Songti SC","STSong",serif'; g.fillStyle = '#e6dac2'; g.fillText(small, w / 2, 86); }
  });
  const caption = (big, small = '') => {
    const key = big + '|' + small; if (key === cap.key) return;
    cap.key = key; cap.born = performance.now();
    mesh.material.map?.dispose?.(); mesh.material.map = paint(big, small); mesh.material.needsUpdate = true; mesh.visible = true;
  };
  const tick = (t) => { mesh.material.opacity = clamp((performance.now() - cap.born) / 400, 0, 1); void t; };
  const reset = () => { cap.key = ''; mesh.material.opacity = 0; };
  return { caption, tick, reset, mesh, cap };
}

export function flashKit(group, y) {
  const flashes = [];
  const ripple = (p, col) => {
    const rays = [];
    for (let n = 0; n < 12; n++) {
      const m = quiet(new THREE.Mesh(new THREE.BufferGeometry(), basic({ color: col, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide })));
      m.position.y = y; m.renderOrder = 13; group.add(m); rays.push(m);
    }
    flashes.push({ p, rays, t0: performance.now() });
  };
  const tick = () => {
    const now = performance.now();
    for (let n = flashes.length - 1; n >= 0; n--) {
      const f = flashes[n], k = (now - f.t0) / 600;
      if (k >= 1) { for (const r of f.rays) { group.remove(r); r.geometry.dispose(); r.material.dispose(); } flashes.splice(n, 1); continue; }
      const e = 1 - (1 - k) ** 2;
      f.rays.forEach((r, q) => {
        const a = (q / f.rays.length) * Math.PI * 2 + 0.13, d = [Math.cos(a), Math.sin(a)];
        const r0 = 0.006 + 0.024 * e, r1 = r0 + 0.012 * (1 - k);
        r.geometry.dispose(); r.geometry = ribbon([add(f.p, mul(d, r0)), add(f.p, mul(d, r1))], 0.0016, 0);
        r.visible = true; r.material.opacity = 1 - k;
      });
    }
  };
  return { ripple, tick };
}

export function clampOnBench(p, pad = 0.16) {
  return [clamp(p[0], -pad, pad), clamp(p[1], -0.12, 0.12)];
}

export const uvOf = (p) => [p.x, -p.z];
