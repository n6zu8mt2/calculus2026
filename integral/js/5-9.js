/* 第5章 5.9節 広義積分：無限の先まで足す — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff), integral/js/int-common.js (Int)
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff, I = window.Int;
  const { el, setTex, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const PI = Math.PI, INF = Infinity;
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 3 : d);
  function setHTML(node, h) { if (node._v === h) return; node._v = h; node.innerHTML = h; typeset(node); }
  function chipRow(box, items, cur, onPick) {
    box.innerHTML = '';
    const btns = items.map(function (it, i) {
      const b = el('button', 'chip', ''); b.type = 'button';
      setTex(b, it.tex);
      b.addEventListener('click', () => { btns.forEach((x, j) => x.setAttribute('aria-pressed', String(j === i))); onPick(it, i); });
      box.append(b);
      return b;
    });
    btns.forEach((x, j) => x.setAttribute('aria-pressed', String(j === cur)));
    return btns;
  }
  /* 塗った部分に「面積 = ∫… = 値」を書く。塗りが広ければ中に、細い・小さいときは引き出し線で外に。
     o.slot: 外に出すときの高さ（キャンバスの高さに対する割合）、o.side: 'auto' | 'left' | 'right' */
  function areaLabel(g, f, lo, hi, str, o) {
    o = o || {};
    const c = g.c, a = Math.max(lo, g.xmin), b = Math.min(hi, g.xmax);
    if (!(b > a)) return false;
    let sw = 0, sx = 0, sy = 0;
    for (let i = 0; i <= 160; i++) {
      const x = a + (b - a) * i / 160, h = clamp(f(x), 0, g.ymax);
      if (!isFinite(h)) continue;
      sw += h; sx += x * h; sy += h * h / 2;
    }
    if (sw <= 0) return false;
    const cx = sx / sw, cy = sy / sw, px = g.X(cx), py = g.Y(cy);
    const wpx = g.X(b) - g.X(a), hpx = g.Y(0) - g.Y(2 * cy), LW = o.w || 200;
    if (!o.out && wpx >= LW + 10 && hpx >= 46) { g.texPx(str, px, py, { align: 'center', size: 15, color: c.text }); return true; }
    const right = o.side === 'right' || (o.side !== 'left' && px < g.w * 0.55);
    let tx = right ? Math.max(px + 36, 0) : px - 36;
    tx = right ? Math.min(tx, g.w - LW - 6) : Math.max(tx, LW + 6);
    const ty = g.h * (o.slot == null ? 0.2 : o.slot);
    g.line(cx, cy, g.ix(tx + (right ? -4 : 4)), g.iy(ty), { color: c.muted, width: 1.2 });
    g.dot(cx, cy, { r: 3.5, color: c.text, stroke: false });
    g.texPx(str, tx, ty, { align: right ? 'left' : 'right', size: 15, color: c.text });
    return true;
  }
  // b = 10^s の表示（1, 10, 100, 1000, 10^4）
  const bFmt = (b) => (b < 10 ? fm(b, 2) : b < 100 ? fm(b, 1) : String(Math.round(b)));

  /* ----------------------------------------------------------
     回転体を斜めから見た絵（5.8節と同じ部品）
     ---------------------------------------------------------- */
  function solidMap(axis, O, s, k, sx) {
    const v = axis === 'v', sa = sx || s;
    return {
      c(x) { return v ? [O[0], O[1] - x * sa] : [O[0] + x * sa, O[1]]; },
      rx(r) { return v ? r * s : r * s * k; },
      ry(r) { return v ? r * s * k : r * s; },
      side(x, r, sg) { const p = this.c(x); return v ? [p[0] + sg * r * s, p[1]] : [p[0], p[1] - sg * r * s]; },
      v, s, k,
    };
  }
  // 前半分（見える側）と後ろ半分の角度
  function halfAngles(M, front) {
    if (M.v) return front ? [0, PI] : [PI, 2 * PI];
    return front ? [PI / 2, 3 * PI / 2] : [-PI / 2, PI / 2];
  }
  function ellipseHalf(ctx, M, x, r, front) {
    const p = M.c(x), a = halfAngles(M, front);
    ctx.beginPath(); ctx.ellipse(p[0], p[1], Math.max(0.01, M.rx(r)), Math.max(0.01, M.ry(r)), 0, a[0], a[1]);
  }
  // 立体の塗り（断面の楕円をたくさん重ねる＝和集合）
  function solidPath(ctx, M, f, x0, x1, n) {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, r = Math.max(0, f(x)), p = M.c(x);
      if (r <= 0) continue;
      ctx.moveTo(p[0] + M.rx(r), p[1]);
      ctx.ellipse(p[0], p[1], M.rx(r), M.ry(r), 0, 0, 2 * PI);
    }
  }
  function drawSolid(g, M, f, x0, x1, o) {
    o = o || {};
    const ctx = g.ctx, c = g.c, col = o.color || c.primary, n = o.n || 90;
    if (x1 - x0 <= 1e-6) return;
    let rmax = 0;
    for (let i = 0; i <= 40; i++) rmax = Math.max(rmax, f(x0 + (x1 - x0) * i / 40));
    ctx.save();
    solidPath(ctx, M, f, x0, x1, n);
    ctx.globalAlpha = o.alpha == null ? 0.28 : o.alpha;
    ctx.fillStyle = col; ctx.fill();
    // つやの帯（立体らしく見せる）
    if (o.shine !== false && rmax > 0) {
      ctx.clip();
      const a = M.side((x0 + x1) / 2, rmax * 1.05, -1), b = M.side((x0 + x1) / 2, rmax * 1.05, 1);
      const gr = M.v ? ctx.createLinearGradient(a[0], 0, b[0], 0) : ctx.createLinearGradient(0, b[1], 0, a[1]);
      gr.addColorStop(0, 'rgba(0,0,0,0.10)'); gr.addColorStop(0.32, 'rgba(255,255,255,0.32)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.16)');
      ctx.globalAlpha = 1; ctx.fillStyle = gr;
      ctx.fillRect(0, 0, g.w, g.h);
    }
    ctx.restore();
    const lc = o.line || col, lw = o.width || 2;
    // 輪（断面の円）
    const rings = o.rings == null ? 8 : o.rings;
    for (let i = 1; i < rings; i++) {
      const x = x0 + (x1 - x0) * i / rings, r = f(x);
      if (r <= 0.02) continue;
      ctx.save(); ctx.strokeStyle = lc; ctx.lineWidth = 1; ctx.globalAlpha = 0.18; ctx.setLineDash([3, 4]);
      ellipseHalf(ctx, M, x, r, false); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.strokeStyle = lc; ctx.lineWidth = 1; ctx.globalAlpha = 0.38;
      ellipseHalf(ctx, M, x, r, true); ctx.stroke(); ctx.restore();
    }
    // 輪郭
    [-1, 1].forEach(function (sg) {
      ctx.save(); ctx.strokeStyle = lc; ctx.lineWidth = lw; ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, p = M.side(x, Math.max(0, f(x)), sg);
        if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
      }
      ctx.stroke(); ctx.restore();
    });
    // 端の円
    [[x0, o.cap0 || 'half'], [x1, o.cap1 || 'full']].forEach(function (e) {
      const r = f(e[0]);
      if (r <= 0.02 || e[1] === 'none') return;
      ctx.save(); ctx.strokeStyle = lc; ctx.lineWidth = lw * 0.8;
      if (e[1] === 'full') { const p = M.c(e[0]); ctx.beginPath(); ctx.ellipse(p[0], p[1], M.rx(r), M.ry(r), 0, 0, 2 * PI); if (o.capFill) { ctx.fillStyle = o.capFill; ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1; } ctx.stroke(); }
      else { ellipseHalf(ctx, M, e[0], r, true); ctx.stroke(); ctx.globalAlpha = 0.35; ctx.setLineDash([4, 4]); ellipseHalf(ctx, M, e[0], r, false); ctx.stroke(); }
      ctx.restore();
    });
  }

  /* ==========================================================
     5.9(3) 1/x² と 1/x の面積を比べる
     ========================================================== */
  function initCompare() {
    const root = $id('w-compare');
    const cvs = root.querySelectorAll('canvas');
    const VIEW = { xmin: -0.4, xmax: 12.6, ymin: -0.14, ymax: 1.3 };
    const p2 = new Plot(cvs[0], Object.assign({ ratio: [0.5, 0.28] }, VIEW));
    const p1 = new Plot(cvs[1], Object.assign({ ratio: [0.5, 0.28] }, VIEW));
    const pS = new Plot(cvs[2], { xmin: -0.25, xmax: 4.3, ymin: -0.9, ymax: 10.2, ratio: [0.6, 0.34] });
    const st = { s: Math.log10(3), play: false };
    const B = () => Math.pow(10, st.s);
    const ss = slider(root.querySelector('.controls'), { tex: 'b', min: 0, max: 4, step: 0.01, value: st.s, color: 'primary', aria: '右端 b', fmt: (v) => bFmt(Math.pow(10, v)) });
    ss.row.style.gridTemplateColumns = '34px minmax(0,1fr) 64px';
    ss.on((v) => { st.play = false; show(); st.s = v; update(); });
    const bP = R(root, 'play');
    const show = () => { bP.textContent = st.play ? '⏸ 止める' : '▶ 大きくしていく'; };
    const anim = L.animate(root, function (dt) {
      if (!st.play) return false;
      st.s = Math.min(4, st.s + dt * 0.8); ss.set(st.s); update();
      if (st.s >= 4) { st.play = false; show(); }
      return st.play;
    });
    bP.addEventListener('click', () => { st.play = !st.play; if (st.play && st.s >= 4) st.s = 0; show(); if (st.play) anim.kick(); });
    show();
    function update() {
      const b = B();
      tex(root, 's2', '\\int_1^{b}\\frac{dx}{x^2}=1-\\frac1b=\\violet{' + fm(1 - 1 / b, 4) + '}');
      tex(root, 's1', '\\int_1^{b}\\frac{dx}{x}=\\log b=\\violet{' + fm(Math.log(b), 3) + '}');
      setHTML(R(root, 'how'), b < 50
        ? '$b$ を大きくしてみよう。どちらのグラフも $0$ に近づくが、面積の増え方がまったく違う。'
        : '$\\frac1{x^2}$ の面積は $1$ に近づく（<b>収束</b>）。$\\frac1x$ の面積は $\\log b$ で、ゆっくりだが<b>いくらでも大きくなる（発散）</b>。');
      p1.invalidate(); p2.invalidate(); pS.invalidate();
    }
    function drawArea(g, f, ft) {
      const c = g.c, b = B(), bb = Math.min(b, g.xmax);
      g.grid({ step: 1, stepY: 0.5, xlabel: 'x', ylabel: 'y' });
      I.fill(g, f, 1, bb, { alpha: 0.25 });
      D.curve(g, f, { x0: 0.7, x1: g.xmax, color: c.primary, width: 3 });
      I.vline(g, 1, 1);
      if (b <= g.xmax) { I.vline(g, b, f(b), { color: c.primary }); g.tex('b', b, f(b), { color: c.primary, size: 14, align: 'left', dx: 6, dy: -12 }); }
      else g.texPx('\\to\\ b=' + bFmt(b) + '\\ \\text{まで}', g.w - 8, g.Y(0.55), { align: 'right', size: 13, color: c.primary });
      const S = ft === 2 ? 1 - 1 / b : Math.log(b);
      areaLabel(g, f, 1, b, '\\text{面積}=\\int_1^{b}\\frac{dx}{' + (ft === 2 ? 'x^2' : 'x') + '}=' + fm(S, 3), { slot: 0.35 });
    }
    p2.draw = (g) => drawArea(g, (x) => 1 / (x * x), 2);
    p1.draw = (g) => drawArea(g, (x) => 1 / x, 1);
    pS.draw = function (g) {
      const c = g.c, ctx = g.ctx;
      g.grid({ step: 1, stepY: 2, labels: false, xlabel: 'b', ylabel: '' });
      ['1', '10', '100', '1000', '10^4'].forEach((t, i) => g.texPx(t, g.X(i), g.Y(0) + 4, { align: 'center', valign: 'top', size: 12, color: c.muted }));
      [2, 4, 6, 8, 10].forEach((v) => g.texPx(String(v), g.X(0) - 5, g.Y(v), { align: 'right', size: 12, color: c.muted }));
      g.line(0, 1, g.xmax, 1, { color: c.muted, width: 1, dash: [5, 4] });
      const S2 = (u) => 1 - Math.pow(10, -u), S1 = (u) => u * Math.LN10;
      D.curve(g, S2, { x0: 0, x1: 4, color: c.violet, width: 3 });
      D.curve(g, S1, { x0: 0, x1: 4, color: c.violet, width: 2.5, dash: [7, 5] });
      g.tex('\\int_1^b\\frac{dx}{x^2}\\to1', 4, 1, { color: c.violet, size: 13, align: 'right', valign: 'bottom', dy: -6 });
      g.tex('\\int_1^b\\frac{dx}{x}=\\log b\\to\\infty', 2.4, S1(2.4), { color: c.violet, size: 13, align: 'right', dx: -10, dy: -10 });
      const u = st.s;
      g.line(u, 0, u, Math.max(S1(u), 1), { color: c.primary, width: 1.2, dash: [3, 3] });
      g.dot(u, S2(u), { r: 5, color: c.violet });
      g.dot(u, S1(u), { r: 5, color: c.violet });
      void ctx;
    };
    update();
  }

  /* ==========================================================
     5.9(1)(2) 例ごとの図：端を動かして極限をとる
       mode: 'log'（b = 10^u）／'lin'（b = u）／'eps'（ε = 10^(−u)）
       u を大きくするほど極限に近づく
     ========================================================== */
  const xa = (x, a) => Math.pow(x, -a);
  const powS = (p, a) => (Math.abs(a - 1) < 1e-9 ? Math.log(p) : (Math.pow(p, 1 - a) - 1) / (1 - a)); // ∫_1^p x^(−a) dx
  const LIM = {
    x2: { title: '$\\displaystyle\\int_1^b\\frac{dx}{x^2}$ の $b$ を大きくする', f: (x) => 1 / (x * x), mode: 'log', umin: 0, umax: 3, u0: 0.3,
      lo: () => 1, hi: (p) => p, S: (p) => 1 - 1 / p, lim: () => 1, view: [-0.4, 12.6, -0.15, 1.3], Sy: [-0.12, 1.3],
      I: () => '\\int_1^{b}\\frac{dx}{x^2}=1-\\frac1b', L: () => '\\lim_{b\\to\\infty}\\left(1-\\frac1b\\right)=1' },
    x1: { title: '$\\displaystyle\\int_1^b\\frac{dx}{x}$ の $b$ を大きくする', f: (x) => 1 / x, mode: 'log', umin: 0, umax: 3, u0: 0.3,
      lo: () => 1, hi: (p) => p, S: (p) => Math.log(p), lim: () => INF, view: [-0.4, 12.6, -0.15, 1.3], Sy: [-0.6, 7.6],
      I: () => '\\int_1^{b}\\frac{dx}{x}=\\log b', L: () => '\\lim_{b\\to\\infty}\\log b=\\infty' },
    xa: { title: '$\\displaystyle\\int_1^b\\frac{dx}{x^a}$ の $a$ と $b$ を動かす', f: xa, mode: 'log', umin: 0, umax: 3, u0: 0.3, A: { min: 0.3, max: 3, step: 0.05, v: 2 },
      lo: () => 1, hi: (p) => p, S: (p, a) => powS(p, a), lim: (a) => (a > 1 + 1e-9 ? 1 / (a - 1) : INF), view: [-0.4, 12.6, -0.15, 1.3], Sy: [-0.4, 6],
      I: (a) => '\\int_1^{b}\\frac{dx}{x^{' + fm(a, 2) + '}}' + (Math.abs(a - 1) < 1e-9 ? '=\\log b' : '=\\frac{b^{' + fm(1 - a, 2) + '}-1}{' + fm(1 - a, 2) + '}'),
      L: (a) => (a > 1 + 1e-9 ? '\\to\\frac1{a-1}=' + fm(1 / (a - 1), 3) : '\\to\\infty\\ \\ (a\\leqq1)') },
    exp: { title: '$\\displaystyle\\int_0^be^{-x}\\,dx$ の $b$ を大きくする', f: (x) => Math.exp(-x), mode: 'lin', umin: 0, umax: 10, u0: 1,
      lo: () => 0, hi: (p) => p, S: (p) => 1 - Math.exp(-p), lim: () => 1, view: [-0.5, 10.6, -0.12, 1.2], Sy: [-0.12, 1.3],
      I: () => '\\int_0^{b}e^{-x}\\,dx=1-e^{-b}', L: () => '\\lim_{b\\to\\infty}\\left(1-e^{-b}\\right)=1' },
    atan: { title: '$\\displaystyle\\int_{-b}^{b}\\frac{dx}{1+x^2}$ の $b$ を大きくする（両側を同時に伸ばす）', f: (x) => 1 / (1 + x * x), mode: 'log', umin: -1, umax: 3, u0: -0.3, sym: true,
      lo: (p) => -p, hi: (p) => p, S: (p) => 2 * Math.atan(p), lim: () => PI, view: [-10.6, 10.6, -0.15, 1.65], Sy: [-0.25, 3.6],
      I: () => '\\int_{-b}^{b}\\frac{dx}{1+x^2}=2\\tan^{-1}b', L: () => '\\to\\frac\\pi2-\\left(-\\frac\\pi2\\right)=\\pi' },
    sqrt0: { title: '$\\displaystyle\\int_\\varepsilon^1\\frac{dx}{\\sqrt x}$ の $\\varepsilon$ を $0$ に近づける', f: (x) => 1 / Math.sqrt(x), mode: 'eps', umin: 0, umax: 4, u0: 0.5,
      lo: (p) => p, hi: () => 1, S: (p) => 2 - 2 * Math.sqrt(p), lim: () => 2, view: [-0.1, 1.45, -0.4, 7], Sy: [-0.2, 2.4],
      I: () => '\\int_{\\varepsilon}^{1}\\frac{dx}{\\sqrt x}=2-2\\sqrt\\varepsilon', L: () => '\\lim_{\\varepsilon\\to+0}\\left(2-2\\sqrt\\varepsilon\\right)=2' },
    inv0: { title: '$\\displaystyle\\int_\\varepsilon^1\\frac{dx}{x}$ の $\\varepsilon$ を $0$ に近づける', f: (x) => 1 / x, mode: 'eps', umin: 0, umax: 4, u0: 0.5,
      lo: (p) => p, hi: () => 1, S: (p) => -Math.log(p), lim: () => INF, view: [-0.1, 1.45, -0.4, 7], Sy: [-0.8, 10],
      I: () => '\\int_{\\varepsilon}^{1}\\frac{dx}{x}=-\\log\\varepsilon', L: () => '\\lim_{\\varepsilon\\to+0}(-\\log\\varepsilon)=\\infty' },
    xa0: { title: '$\\displaystyle\\int_\\varepsilon^1\\frac{dx}{x^a}$ の $a$ と $\\varepsilon$ を動かす', f: xa, mode: 'eps', umin: 0, umax: 4, u0: 0.5, A: { min: 0.2, max: 2.5, step: 0.05, v: 0.5 },
      lo: (p) => p, hi: () => 1, S: (p, a) => -powS(p, a), lim: (a) => (a < 1 - 1e-9 ? 1 / (1 - a) : INF), view: [-0.1, 1.45, -0.4, 7], Sy: [-0.4, 6],
      I: (a) => '\\int_{\\varepsilon}^{1}\\frac{dx}{x^{' + fm(a, 2) + '}}' + (Math.abs(a - 1) < 1e-9 ? '=-\\log\\varepsilon' : '=\\frac{1-\\varepsilon^{' + fm(1 - a, 2) + '}}{' + fm(1 - a, 2) + '}'),
      L: (a) => (a < 1 - 1e-9 ? '\\to\\frac1{1-a}=' + fm(1 / (1 - a), 3) : '\\to\\infty\\ \\ (a\\geqq1)') },
    sqrtx1: { title: '$\\displaystyle\\int_{1+\\varepsilon}^2\\frac{dx}{\\sqrt{x-1}}$ の $\\varepsilon$ を $0$ に近づける', f: (x) => 1 / Math.sqrt(x - 1), mode: 'eps', umin: 0, umax: 4, u0: 0.5,
      lo: (p) => 1 + p, hi: () => 2, S: (p) => 2 - 2 * Math.sqrt(p), lim: () => 2, view: [-0.1, 2.45, -0.4, 7], Sy: [-0.2, 2.4],
      I: () => '\\int_{1+\\varepsilon}^{2}\\frac{dx}{\\sqrt{x-1}}=2-2\\sqrt\\varepsilon', L: () => '\\lim_{\\varepsilon\\to+0}\\left(2-2\\sqrt\\varepsilon\\right)=2' },
  };
  const gridStep = (r) => (r > 16 ? 2 : r > 6 ? 1 : r > 2.5 ? 0.5 : 0.25);
  const epsFmt = (e) => (e >= 0.01 ? fm(e, 3) : e >= 0.001 ? fm(e, 4) : fm(e, 5));
  function initLims() {
    document.querySelectorAll('.lim-w').forEach(function (root) {
      const C = LIM[root.id.replace('w-lim-', '')];
      if (!C) return;
      const eps = C.mode === 'eps', V = eps ? '\\varepsilon' : 'b';
      root.innerHTML = '<div class="widget-head"><span>' + C.title + '</span><span class="hint">スライダーか「▶」で端を動かす</span></div>' +
        '<div class="panel" style="padding-bottom:0"><div class="btn-row"><button class="btn" type="button" data-r="play"></button></div></div>' +
        '<div class="stage"><canvas aria-label="関数のグラフと、端を動かしたときの面積"></canvas></div>' +
        '<div class="stage int-sub"><span class="cap" data-r="cap"></span><canvas aria-label="面積 S のグラフ"></canvas></div>' +
        '<div class="panel two"><div class="controls"></div><div class="readout">' +
        '<div class="row"><span class="k">面積</span><span class="tex" data-r="s"></span></div>' +
        '<div class="row"><span class="k">極限</span><span class="tex" data-r="lim"></span></div>' +
        '<div class="row"><span class="k">見方</span><span class="note-txt" data-r="how"></span></div></div></div>';
      typeset(root);
      const cvs = root.querySelectorAll('canvas');
      const v = C.view;
      const pm = new Plot(cvs[0], { xmin: v[0], xmax: v[1], ymin: v[2], ymax: v[3], ratio: [0.62, 0.36] });
      const pS = new Plot(cvs[1], { xmin: C.umin - (C.umax - C.umin) * 0.05, xmax: C.umax + (C.umax - C.umin) * 0.06, ymin: C.Sy[0] - (C.Sy[1] - C.Sy[0]) * 0.1, ymax: C.Sy[1] + (C.Sy[1] - C.Sy[0]) * 0.22, ratio: [0.5, 0.26] });
      const st = { u: C.u0, a: C.A ? C.A.v : 0, play: false };
      const P = (u) => (C.mode === 'lin' ? u : eps ? Math.pow(10, -u) : Math.pow(10, u));
      const pTex = (p) => (eps ? epsFmt(p) : bFmt(p));
      const ctl = root.querySelector('.controls');
      let sa = null;
      if (C.A) {
        sa = slider(ctl, { tex: 'a', min: C.A.min, max: C.A.max, step: C.A.step, value: st.a, color: 'primary', aria: '指数 a' });
        sa.on((x) => { st.a = x; update(); });
      }
      const su = slider(ctl, { tex: V, min: C.umin, max: C.umax, step: 0.01, value: st.u, color: 'accent', aria: eps ? '左端 ε' : '右端 b', fmt: (u) => pTex(P(u)) });
      su.row.style.gridTemplateColumns = '34px minmax(0,1fr) 72px';
      su.on((u) => { st.play = false; show(); st.u = u; update(); });
      const bP = R(root, 'play');
      const show = () => { bP.textContent = st.play ? '⏸ 止める' : (eps ? '▶ 0 に近づけていく' : '▶ 大きくしていく'); };
      const anim = L.animate(root, function (dt) {
        if (!st.play) return false;
        st.u = Math.min(C.umax, st.u + dt * (C.umax - C.umin) / 4); su.set(st.u); update();
        if (st.u >= C.umax) { st.play = false; show(); }
        return st.play;
      });
      bP.addEventListener('click', () => { st.play = !st.play; if (st.play && st.u >= C.umax - 1e-9) st.u = C.umin; show(); if (st.play) anim.kick(); });
      show();
      function update() {
        const p = P(st.u), S = C.S(p, st.a), lim = C.lim(st.a);
        setHTML(R(root, 'cap'), '$S(' + V + ')=' + C.I(st.a).split('=')[0] + '$ の変化（横軸は $' + V + '$' + (C.mode === 'lin' ? '' : '、目盛りは10倍ずつ') + '）');
        tex(root, 's', C.I(st.a) + '=\\violet{' + fm(S, 4) + '}\\quad(' + V + '=' + pTex(p) + ')');
        tex(root, 'lim', C.L(st.a) + (isFinite(lim) ? '\\ \\ (\\text{収束})' : '\\ \\ (\\text{発散})'));
        let h;
        if (isFinite(lim)) h = '端を動かしても、面積は $' + fm(lim, 3) + '$ をこえず、その値にどんどん近づきます（<b>収束</b>）。';
        else h = '端を動かすほど、面積はいくらでも大きくなります（<b>発散</b>）。増え方がゆっくりでも、ある値に近づくことはありません。';
        setHTML(R(root, 'how'), h);
        pm.invalidate(); pS.invalidate();
      }
      pm.draw = function (g) {
        const c = g.c, p = P(st.u), f = (x) => C.f(x, st.a);
        const lo = Math.max(C.lo(p), g.xmin), hi = Math.min(C.hi(p), g.xmax);
        g.grid({ step: gridStep(g.xmax - g.xmin), stepY: gridStep(g.ymax - g.ymin), xlabel: 'x', ylabel: C.sym ? '' : 'y' });
        const fc = (x) => clamp(f(x), g.ymin - 1, g.ymax + 1);
        I.fill(g, fc, lo, hi, { alpha: 0.3, n: 600 });
        D.curve(g, f, { x0: eps ? Math.max(g.xmin, C.lo(1e-6)) : g.xmin, x1: g.xmax, color: c.primary, width: 3, n: 900 });
        const endX = eps ? C.lo(p) : C.hi(p);
        if (endX >= g.xmin && endX <= g.xmax) {
          g.line(endX, 0, endX, clamp(f(endX), 0, g.ymax), { color: c.accent, width: 2.5 });
          const ym = clamp(f(endX), 0, g.ymax) * 0.5;
          g.tex(V, endX, ym, { color: c.accent, size: 15, align: 'left', dx: 5 });
          if (C.sym) { g.line(-endX, 0, -endX, f(-endX), { color: c.accent, width: 2.5 }); g.tex('-b', -endX, ym, { color: c.accent, size: 15, align: 'right', dx: -5 }); }
        } else if (!eps) {
          g.texPx('\\red{\\to\\ b=' + bFmt(p) + '}\\ \\text{まで}', g.w - 8, g.Y(g.ymax * 0.42), { align: 'right', size: 13 });
          if (C.sym) g.texPx('\\red{-b\\leftarrow}\\ \\text{まで}', 8, g.Y(g.ymax * 0.42), { align: 'left', size: 13 });
        }
        areaLabel(g, fc, C.lo(p), C.hi(p), '\\text{面積}=' + C.I(st.a).split('=')[0] + '=' + fm(C.S(p, st.a), 3), C.sym ? { w: 230, out: true, side: 'left', slot: 0.09 } : { w: 230 });
      };
      pS.draw = function (g) {
        const c = g.c, lim = C.lim(st.a);
        const ys = gridStep(g.ymax - g.ymin);
        g.grid({ step: 1, stepY: ys, labels: false, axes: false });
        g.line(g.xmin, 0, g.xmax, 0, { color: c.axis, width: 1.5 });
        // 横軸の目盛り
        for (let u = Math.ceil(C.umin); u <= C.umax + 1e-9; u += C.mode === 'lin' ? 2 : 1) {
          const t = C.mode === 'lin' ? String(u) : eps ? (u === 0 ? '1' : u <= 2 ? fm(Math.pow(10, -u), 2) : '10^{-' + u + '}') : (u === 0 ? '1' : u <= 3 && u > 0 ? String(Math.pow(10, u)) : '10^{' + u + '}');
          g.texPx(t, g.X(u), g.Y(0) + 4, { align: 'center', valign: 'top', size: 11, color: c.muted });
        }
        for (let y = ys; y <= g.ymax + 1e-9; y += ys) if (Math.abs(y / ys - Math.round(y / ys)) < 1e-6 && Math.round(y / ys) % (g.ymax / ys > 6 ? 2 : 1) === 0) g.texPx(fm(y, 2), 4, g.Y(y), { align: 'left', size: 11, color: c.muted });
        if (isFinite(lim) && lim < g.ymax) {
          g.line(g.xmin, lim, g.xmax, lim, { color: c.violet, width: 1.2, dash: [5, 4] });
          g.tex('\\text{近づく値 }' + fm(lim, 3), g.xmin, lim, { color: c.violet, size: 12, align: 'left', valign: 'bottom', dx: 26, dy: -3 });
        } else if (!isFinite(lim)) g.texPx('\\violet{S(' + V + ')\\to\\infty}', g.w - 8, g.Y(C.Sy[1]), { align: 'right', valign: 'top', size: 14 });
        D.curve(g, (u) => C.S(P(u), st.a), { x0: C.umin, x1: C.umax, color: c.violet, width: 3 });
        const S = C.S(P(st.u), st.a);
        g.line(st.u, 0, st.u, clamp(S, g.ymin, g.ymax), { color: c.accent, width: 1.2, dash: [3, 3] });
        if (S <= g.ymax) g.dot(st.u, S, { r: 5.5, color: c.violet });
        g.texPx(V, g.w - 8, g.Y(0) - 4, { align: 'right', valign: 'bottom', size: 14, color: c.muted });
      };
      update();
    });
  }

  /* ==========================================================
     5.9(3) y = 1/x^a の a を変える（ε と b も動かせる）
     ========================================================== */
  function initPower() {
    const root = $id('w-power');
    const PRE = [{ tex: 'a=\\tfrac12', a: 0.5 }, { tex: 'a=1', a: 1 }, { tex: 'a=2', a: 2 }];
    const st = { a: 0.5, ue: 1, ub: 0.8 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.35, xmax: 8.2, ymin: -0.3, ymax: 4.6, ratio: [0.72, 0.42] });
    const ctl = root.querySelector('.controls');
    const sa = slider(ctl, { tex: 'a', min: 0.2, max: 3, step: 0.05, value: st.a, color: 'primary', aria: '指数 a' });
    const se = slider(ctl, { tex: '\\varepsilon', min: 0, max: 4, step: 0.01, value: st.ue, color: 'accent', aria: '左端 ε', fmt: (u) => epsFmt(Math.pow(10, -u)) });
    const sb = slider(ctl, { tex: 'b', min: 0, max: 3, step: 0.01, value: st.ub, color: 'accent', aria: '右端 b', fmt: (u) => bFmt(Math.pow(10, u)) });
    [se, sb].forEach((s) => { s.row.style.gridTemplateColumns = '34px minmax(0,1fr) 72px'; });
    const chips = chipRow(R(root, 'pre'), PRE, 0, (it) => { st.a = it.a; sa.set(it.a); update(); });
    sa.on((x) => { st.a = x; chips.forEach((b, j) => b.setAttribute('aria-pressed', String(Math.abs(PRE[j].a - x) < 1e-9))); update(); });
    se.on((u) => { st.ue = u; update(); });
    sb.on((u) => { st.ub = u; update(); });
    const E = () => Math.pow(10, -st.ue), B = () => Math.pow(10, st.ub);
    const lt = () => (st.a < 1 - 1e-9 ? 1 / (1 - st.a) : INF);
    const rt = () => (st.a > 1 + 1e-9 ? 1 / (st.a - 1) : INF);
    function update() {
      const A = fm(st.a, 2), e = E(), b = B(), l = lt(), r = rt();
      tex(root, 'left', '\\int_{' + epsFmt(e) + '}^1\\frac{dx}{x^{' + A + '}}=\\violet{' + fm(-powS(e, st.a), 3) + '}\\ \\xrightarrow{\\varepsilon\\to+0}\\ ' + (isFinite(l) ? fm(l, 3) + '\\ (\\text{収束})' : '\\infty\\ (\\text{発散})'));
      tex(root, 'right', '\\int_1^{' + bFmt(b) + '}\\frac{dx}{x^{' + A + '}}=\\violet{' + fm(powS(b, st.a), 3) + '}\\ \\xrightarrow{b\\to\\infty}\\ ' + (isFinite(r) ? fm(r, 3) + '\\ (\\text{収束})' : '\\infty\\ (\\text{発散})'));
      let h;
      if (Math.abs(st.a - 1) < 1e-9) h = '$a=1$（$y=\\frac1x$）は、$0$ の側も $\\infty$ の側も発散。ちょうど境目。';
      else if (st.a < 1) h = '$a\\lt1$：$0$ の近くはゆるやかに伸びるので有限。でも右へはなかなか $0$ に近づかず、$\\infty$ の側は発散。$\\varepsilon$ と $b$ を動かして確かめよう。';
      else h = '$a\\gt1$：右へは速く $0$ に近づくので $\\infty$ の側は有限。でも $0$ の近くで急に伸びすぎて、$0$ の側は発散。$\\varepsilon$ と $b$ を動かして確かめよう。';
      setHTML(R(root, 'how'), h);
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, a = st.a, f = (x) => Math.pow(x, -a), e = E(), b = B();
      const fc = (x) => Math.min(f(x), g.ymax + 1);
      g.grid({ step: 1, xlabel: 'x', ylabel: 'y' });
      I.fill(g, fc, Math.max(e, 1e-5), 1, { alpha: 0.3, n: 600 });
      I.fill(g, f, 1, Math.min(b, g.xmax), { alpha: 0.3 });
      D.curve(g, f, { x0: 0.002, x1: g.xmax, color: c.primary, width: 3, n: 800 });
      I.vline(g, 1, 1);
      if (e > 0.004) { g.line(e, 0, e, Math.min(f(e), g.ymax), { color: c.accent, width: 2.5 }); g.tex('\\varepsilon', e, 0, { color: c.accent, size: 14, align: 'left', valign: 'top', dx: 3, dy: 6 }); }
      if (b <= g.xmax) { g.line(b, 0, b, f(b), { color: c.accent, width: 2.5 }); g.tex('b', b, 0, { color: c.accent, size: 14, align: 'center', valign: 'top', dy: 6 }); }
      else g.texPx('\\red{\\to\\ b=' + bFmt(b) + '}', g.w - 8, g.Y(0.6), { align: 'right', size: 13 });
      const l = lt(), r = rt();
      areaLabel(g, fc, e, 1, '\\int_{\\varepsilon}^{1}\\frac{dx}{x^a}=' + fm(-powS(e, a), 3) + (isFinite(l) ? '\\to' + fm(l, 2) : '\\to\\infty'), { slot: 0.1, side: 'right', w: 190 });
      areaLabel(g, f, 1, b, '\\int_1^{b}\\frac{dx}{x^a}=' + fm(powS(b, a), 3) + (isFinite(r) ? '\\to' + fm(r, 2) : '\\to\\infty'), { slot: 0.36, side: 'right', w: 190 });
      g.texPx('y=\\frac1{x^{' + fm(a, 2) + '}}', g.w - 10, g.h * 0.58, { align: 'right', valign: 'top', size: 15, color: c.primary });
    };
    update();
  }

  /* ==========================================================
     5.9(4) ガブリエルのラッパ
     ========================================================== */
  function initHorn() {
    const root = $id('w-horn');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.4, xmax: 12.6, ymin: -1.6, ymax: 1.6, ratio: [0.55, 0.36] });
    const st = { s: 1 };
    const B = () => Math.pow(10, st.s);
    const sb = slider(root.querySelector('.controls'), { tex: 'b', min: 0.1, max: 3, step: 0.01, value: st.s, color: 'primary', aria: 'ラッパの長さ b', fmt: (v) => bFmt(Math.pow(10, v)) });
    sb.row.style.gridTemplateColumns = '34px minmax(0,1fr) 64px';
    sb.on((v) => { st.s = v; update(); });
    // 表面積 2π∫_1^b (1/x)√(1+1/x^4) dx を x = e^u で計算
    const surf = (b) => 2 * PI * I.integrate((u) => Math.sqrt(1 + Math.exp(-4 * u)), 0, Math.log(b), 400);
    function update() {
      const b = B();
      tex(root, 'vol', 'V=\\pi\\int_1^{b}\\frac{dx}{x^2}=\\pi\\left(1-\\frac1b\\right)=' + fm(PI * (1 - 1 / b), 4) + '\\ \\to\\ \\pi=3.1416');
      tex(root, 'surf', '2\\pi\\int_1^{b}\\frac1x\\sqrt{1+\\frac1{x^4}}\\,dx=' + fm(surf(b), 2) + '\\ \\geqq\\ 2\\pi\\log b=' + fm(2 * PI * Math.log(b), 2) + '\\ \\to\\ \\infty');
      setHTML(R(root, 'how'), '$b$ を大きくしても、体積は $\\pi$ をこえない。表面積は $2\\pi\\log b$ より大きく、いくらでも大きくなる。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, b = B(), bb = Math.min(b, g.xmax), f = (x) => 1 / x;
      g.grid({ step: 1, stepY: 0.5, xlabel: 'x', ylabel: 'y' });
      const M = solidMap('h', [g.X(0), g.Y(0)], g.h / (g.ymax - g.ymin), 0.3, g.pxPerX);
      drawSolid(g, M, f, 1, bb, { color: c.primary, alpha: 0.3, rings: 14, cap0: 'full', cap1: b > g.xmax ? 'none' : 'half', n: 160 });
      D.curve(g, f, { x0: 1, x1: bb, color: c.primary, width: 3 });
      if (b > g.xmax) g.texPx('\\to\\ b=' + bFmt(b) + '\\ \\text{まで}', g.w - 8, g.Y(0.35), { align: 'right', size: 13, color: c.primary });
      g.texPx('\\text{体積}=\\pi\\int_1^{b}\\frac{dx}{x^2}=' + fm(PI * (1 - 1 / b), 3), g.w - 8, 6, { align: 'right', valign: 'top', size: 14, color: c.text });
      g.tex('y=\\frac1x', 2, 0.5, { color: c.primary, size: 15, align: 'left', dx: 8, dy: -12 });
    };
    update();
  }

  /* ==========================================================
     5.9(5) チャレンジ：有限か無限か
     ========================================================== */
  const G = [
    { name: '端が無限大', hint: '有限の $b$ まで積分してから $b\\to\\infty$。$\\frac1b\\to0$、$e^{-b}\\to0$、$\\log b\\to\\infty$。',
      Q: [
        { q: '\\int_1^\\infty\\frac{dx}{x^2}', ans: '1', opts: ['1', '2', '\\frac12', '\\pi'], f: (x) => 1 / (x * x), a: 1, b: INF, v: [-0.3, 8, -0.15, 1.4], exp: '$\\Bigl[-\\frac1x\\Bigr]_1^b=1-\\frac1b\\to1$' },
        { q: '\\int_1^\\infty\\frac{dx}{x}', ans: null, opts: ['1', '2', '\\frac12', '\\log2'], f: (x) => 1 / x, a: 1, b: INF, v: [-0.3, 8, -0.15, 1.4], exp: '$\\Bigl[\\log x\\Bigr]_1^b=\\log b\\to\\infty$（発散）' },
        { q: '\\int_1^\\infty\\frac{dx}{x^3}', ans: '\\frac12', opts: ['\\frac12', '\\frac13', '1', '2'], f: (x) => 1 / (x * x * x), a: 1, b: INF, v: [-0.3, 8, -0.15, 1.4], exp: '$\\Bigl[-\\frac1{2x^2}\\Bigr]_1^b=\\frac12-\\frac1{2b^2}\\to\\frac12$' },
        { q: '\\int_0^\\infty e^{-x}\\,dx', ans: '1', opts: ['1', 'e', '\\frac1e', '0'], f: (x) => Math.exp(-x), a: 0, b: INF, v: [-0.4, 8, -0.15, 1.4], exp: '$\\Bigl[-e^{-x}\\Bigr]_0^b=1-e^{-b}\\to1$' },
      ] },
    { name: '関数が無限大', hint: '$\\varepsilon$ から積分して $\\varepsilon\\to+0$。$\\sqrt\\varepsilon\\to0$、$\\frac1\\varepsilon\\to\\infty$、$\\log\\varepsilon\\to-\\infty$。',
      Q: [
        { q: '\\int_0^1\\frac{dx}{\\sqrt x}', ans: '2', opts: ['2', '1', '\\frac12', '4'], f: (x) => 1 / Math.sqrt(x), a: 0, b: 1, v: [-0.2, 1.8, -0.4, 6], exp: '$\\Bigl[2\\sqrt x\\Bigr]_\\varepsilon^1=2-2\\sqrt\\varepsilon\\to2$' },
        { q: '\\int_0^1\\frac{dx}{x}', ans: null, opts: ['1', '0', '2', '\\frac12'], f: (x) => 1 / x, a: 0, b: 1, v: [-0.2, 1.8, -0.4, 6], exp: '$\\Bigl[\\log x\\Bigr]_\\varepsilon^1=-\\log\\varepsilon\\to\\infty$（発散）' },
        { q: '\\int_0^1\\frac{dx}{x^2}', ans: null, opts: ['1', '-1', '2', '\\frac12'], f: (x) => 1 / (x * x), a: 0, b: 1, v: [-0.2, 1.8, -0.4, 6], exp: '$\\Bigl[-\\frac1x\\Bigr]_\\varepsilon^1=-1+\\frac1\\varepsilon\\to\\infty$（発散）' },
        { q: '\\int_0^1\\frac{dx}{\\sqrt[3]{x}}', ans: '\\frac32', opts: ['\\frac32', '3', '\\frac23', '2'], f: (x) => 1 / Math.cbrt(x), a: 0, b: 1, v: [-0.2, 1.8, -0.4, 6], exp: '$\\Bigl[\\frac32x^{\\frac23}\\Bigr]_\\varepsilon^1=\\frac32-\\frac32\\varepsilon^{\\frac23}\\to\\frac32$' },
      ] },
    { name: 'べき乗の判定', hint: '$\\int_1^\\infty\\frac{dx}{x^a}$ は $a\\gt1$ で $\\frac1{a-1}$。$\\int_0^1\\frac{dx}{x^a}$ は $a\\lt1$ で $\\frac1{1-a}$。',
      Q: [
        { q: '\\int_1^\\infty\\frac{dx}{x\\sqrt x}', ans: '2', opts: ['2', '\\frac23', '\\frac12', '1'], f: (x) => Math.pow(x, -1.5), a: 1, b: INF, v: [-0.3, 8, -0.15, 1.4], exp: '$x\\sqrt x=x^{\\frac32}$、$a=\\frac32\\gt1$ なので $\\frac1{a-1}=\\frac1{\\frac12}=2$' },
        { q: '\\int_1^\\infty\\frac{dx}{\\sqrt x}', ans: null, opts: ['2', '1', '\\frac12', '4'], f: (x) => 1 / Math.sqrt(x), a: 1, b: INF, v: [-0.3, 8, -0.15, 1.4], exp: '$a=\\frac12\\leqq1$。$\\Bigl[2\\sqrt x\\Bigr]_1^b=2\\sqrt b-2\\to\\infty$（発散）' },
        { q: '\\int_1^\\infty\\frac{dx}{x^4}', ans: '\\frac13', opts: ['\\frac13', '\\frac14', '\\frac15', '1'], f: (x) => Math.pow(x, -4), a: 1, b: INF, v: [-0.3, 8, -0.15, 1.4], exp: '$a=4$ なので $\\frac1{4-1}=\\frac13$' },
        { q: '\\int_0^1\\frac{dx}{x\\sqrt x}', ans: null, opts: ['2', '\\frac23', '-2', '1'], f: (x) => Math.pow(x, -1.5), a: 0, b: 1, v: [-0.2, 1.8, -0.4, 6], exp: '$a=\\frac32\\geqq1$。$\\Bigl[-\\frac2{\\sqrt x}\\Bigr]_\\varepsilon^1=-2+\\frac2{\\sqrt\\varepsilon}\\to\\infty$（発散）' },
        { q: '\\int_0^1\\frac{dx}{\\sqrt[3]{x^2}}', ans: '3', opts: ['3', '\\frac35', '\\frac32', '1'], f: (x) => Math.pow(x, -2 / 3), a: 0, b: 1, v: [-0.2, 1.8, -0.4, 6], exp: '$a=\\frac23\\lt1$ なので $\\frac1{1-\\frac23}=3$' },
      ] },
    { name: '指数と逆三角関数', hint: '$\\int e^{-kx}dx=-\\frac1ke^{-kx}$。$\\int\\frac{dx}{1+x^2}=\\tan^{-1}x$ で、$\\tan^{-1}x\\to\\pm\\frac\\pi2$。',
      Q: [
        { q: '\\int_0^\\infty e^{-2x}\\,dx', ans: '\\frac12', opts: ['\\frac12', '2', '1', '\\frac1e'], f: (x) => Math.exp(-2 * x), a: 0, b: INF, v: [-0.4, 6, -0.15, 1.4], exp: '$\\Bigl[-\\frac12e^{-2x}\\Bigr]_0^b=\\frac12-\\frac12e^{-2b}\\to\\frac12$' },
        { q: '\\int_{-\\infty}^\\infty\\frac{dx}{1+x^2}', ans: '\\pi', opts: ['\\pi', '\\frac\\pi2', '2\\pi', '1'], f: (x) => 1 / (1 + x * x), a: -INF, b: INF, v: [-6, 6, -0.15, 1.4], exp: '$\\Bigl[\\tan^{-1}x\\Bigr]_{-c}^b\\to\\frac\\pi2-\\left(-\\frac\\pi2\\right)=\\pi$' },
        { q: '\\int_0^\\infty\\frac{dx}{1+x^2}', ans: '\\frac\\pi2', opts: ['\\frac\\pi2', '\\pi', '\\frac\\pi4', '1'], f: (x) => 1 / (1 + x * x), a: 0, b: INF, v: [-0.6, 8, -0.15, 1.4], exp: '$\\Bigl[\\tan^{-1}x\\Bigr]_0^b=\\tan^{-1}b\\to\\frac\\pi2$' },
        { q: '\\int_0^\\infty\\frac{dx}{1+x}', ans: null, opts: ['1', '\\log2', '\\frac\\pi2', '2'], f: (x) => 1 / (1 + x), a: 0, b: INF, v: [-0.4, 8, -0.15, 1.4], exp: '$\\Bigl[\\log(1+x)\\Bigr]_0^b=\\log(1+b)\\to\\infty$（発散）' },
        { q: '\\int_1^2\\frac{dx}{\\sqrt{x-1}}', ans: '2', opts: ['2', '1', '\\frac12', '4'], f: (x) => 1 / Math.sqrt(x - 1), a: 1, b: 2, v: [-0.2, 2.6, -0.4, 6], exp: '$\\Bigl[2\\sqrt{x-1}\\Bigr]_{1+\\varepsilon}^2=2-2\\sqrt\\varepsilon\\to2$' },
      ] },
    { name: '総合（わなに注意）', hint: '途中で無限大になる関数は、その点で分ける。置換積分・部分分数分解・部分積分も使う。極限が「決まらない」ときも発散。',
      Q: [
        { q: '\\int_{-1}^1\\frac{dx}{x^2}', ans: null, opts: ['-2', '2', '0', '1'], f: (x) => 1 / (x * x), a: -1, b: 1, mid: 0, v: [-1.8, 1.8, -0.4, 6], exp: '$x=0$ で無限大。$\\int_\\varepsilon^1\\frac{dx}{x^2}=-1+\\frac1\\varepsilon\\to\\infty$ なので発散。$\\Bigl[-\\frac1x\\Bigr]_{-1}^1=-2$ はまちがい' },
        { q: '\\int_0^\\infty xe^{-x^2}\\,dx', ans: '\\frac12', opts: ['\\frac12', '1', '\\frac{\\sqrt\\pi}2', '2'], f: (x) => x * Math.exp(-x * x), a: 0, b: INF, v: [-0.3, 4, -0.08, 0.6], exp: '$t=x^2$ とおくと $\\frac12\\int_0^\\infty e^{-t}dt$。$\\Bigl[-\\frac12e^{-x^2}\\Bigr]_0^b\\to\\frac12$' },
        { q: '\\int_2^\\infty\\frac{dx}{x(x-1)}', ans: '\\log2', opts: ['\\log2', '\\frac12', '1', '\\log3'], f: (x) => 1 / (x * (x - 1)), a: 2, b: INF, v: [-0.3, 8, -0.06, 0.6], exp: '$\\frac1{x(x-1)}=\\frac1{x-1}-\\frac1x$。$\\Bigl[\\log\\frac{x-1}x\\Bigr]_2^b\\to0-\\log\\frac12=\\log2$' },
        { q: '\\int_0^1\\log x\\,dx', ans: '-1', opts: ['-1', '1', '0', '-\\frac12'], f: Math.log, a: 0, b: 1, v: [-0.2, 1.8, -4.5, 1.2], exp: '$\\Bigl[x\\log x-x\\Bigr]_\\varepsilon^1=-1-(\\varepsilon\\log\\varepsilon-\\varepsilon)\\to-1$（$\\varepsilon\\log\\varepsilon\\to0$）' },
        { q: '\\int_0^\\infty\\sin x\\,dx', ans: null, opts: ['0', '1', '2', '\\pi'], f: Math.sin, a: 0, b: INF, v: [-0.5, 13, -1.4, 1.4], exp: '$\\Bigl[-\\cos x\\Bigr]_0^b=1-\\cos b$ は $0$ と $2$ の間をゆれ続け、決まらない（発散）' },
      ] },
  ];
  G.forEach(function (S) {
    S.text = 'この ' + S.Q.length + ' 問の広義積分は、収束する？ 発散する？（' + S.name + '）';
    S.answer = function () {
      return S.Q.map((Q, i) => (i + 1) + '. $\\displaystyle' + Q.q + '=' + (Q.ans == null ? '\\infty\\ (\\text{発散})' : Q.ans) + '$　' + Q.exp).join('<br>');
    };
  });
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function initGameImp() {
    const root = $id('w-game-imp');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.3, xmax: 8, ymin: -0.15, ymax: 1.4, ratio: [0.6, 0.34] });
    const ctl = root.querySelector('.controls');
    const row = el('div', 'btn-row');
    const bNextQ = el('button', 'btn primary', '次の問題 →'), bRetry = el('button', 'btn', 'やり直す'), bNextS = el('button', 'btn', '次のステージへ →');
    [bNextQ, bRetry, bNextS].forEach((b) => { b.type = 'button'; row.append(b); });
    ctl.append(row);
    const note = el('p', 'note-txt', '青い部分がその積分の面積です（$x$ 軸より下は赤）。矢印 $\\to$ の先へ、または $y$ 軸方向の上へ、どこまでも続いています。');
    note.style.margin = '10px 0 0';
    ctl.append(note); typeset(note);
    const box = R(root, 'ans'), qBox = R(root, 'q');
    const btns = [0, 1, 2, 3, 4].map(function () {
      const b = el('button', 'chip ta-chip'); b.type = 'button';
      const s = el('span'); b.append(s); b._s = s;
      b.addEventListener('click', () => answer(b));
      box.append(b); return b;
    });
    const st = { i: 0, miss: 0, cur: null, answered: false, done: false };
    let game = null;
    game = L.game.GameShell(root, { key: '5-9:game', stages: G, idle: '下の5つから選ぼう',
      onStage() { reset(); typeset(R(root, 'mission')); } });
    const fr = R(root, 'formula'); if (fr) fr.closest('.row').remove();
    const S = () => G[game ? game.k : 0];
    function showProg() { R(root, 'prog').textContent = (st.done ? S().Q.length : st.i + (st.answered ? 1 : 0)) + ' / ' + S().Q.length + ' 問（まちがい ' + st.miss + '）'; }
    function reset() {
      st.i = 0; st.miss = 0; st.done = false;
      bNextS.hidden = true;
      ask();
    }
    function ask() {
      const Q = S().Q[st.i];
      st.cur = Q; st.answered = false;
      setTex(qBox, '\\displaystyle' + Q.q + '=\\ ?');
      const opts = shuffle(Q.opts.map((t) => ({ t, ok: t === Q.ans }))).concat([{ t: '\\text{発散}', ok: Q.ans == null, div: true }]);
      btns.forEach((b, i) => { b.disabled = false; b.classList.remove('ok', 'ng'); b._ok = opts[i].ok; setTex(b._s, opts[i].t); });
      bNextQ.hidden = true;
      setHTML(R(root, 'exp'), '—');
      plot.setView({ xmin: Q.v[0], xmax: Q.v[1], ymin: Q.v[2], ymax: Q.v[3] });
      showProg(); plot.invalidate();
    }
    function answer(b) {
      if (st.answered || st.done) return;
      st.answered = true;
      btns.forEach((x) => { x.disabled = true; if (x._ok) x.classList.add('ok'); });
      if (b._ok) game.result('○ 正解！', 'hit');
      else { st.miss++; b.classList.add('ng'); game.result('× 緑のボタンが正解', 'miss'); }
      setHTML(R(root, 'exp'), st.cur.exp);
      const last = st.i >= S().Q.length - 1;
      if (last) finish(); else { bNextQ.hidden = false; }
      showProg(); plot.invalidate();
    }
    function finish() {
      st.done = true;
      const n = Math.max(0, 3 - st.miss);
      if (n > 0) {
        game.award(n);
        game.result('🎉 ステージクリア ' + L.game.starStr(n) + '（まちがい ' + st.miss + ' 回）', 'hit');
        bNextS.hidden = game.k >= G.length - 1;
      } else game.result('まちがいが ' + st.miss + ' 回。「答えと解説」を見てから「やり直す」！', 'miss');
    }
    bNextQ.addEventListener('click', () => { if (!st.answered || st.done) return; st.i++; ask(); });
    bRetry.addEventListener('click', () => game.setStage(game.k));
    bNextS.addEventListener('click', () => game.setStage(Math.min(game.k + 1, G.length - 1)));
    plot.draw = function (g) {
      const c = g.c, Q = st.cur;
      if (!Q) return;
      const sx = g.xmax - g.xmin > 6 ? 1 : 0.5, sy = g.ymax - g.ymin > 3 ? 1 : g.ymax - g.ymin > 1 ? 0.5 : 0.1;
      g.grid({ step: sx, stepY: sy, xlabel: 'x', ylabel: 'y' });
      const eps = 1e-4;
      const a = Q.a === -INF ? g.xmin : Q.a, b = Q.b === INF ? g.xmax : Q.b;
      const a0 = isFinite(Q.f(a)) ? a : a + eps, b0 = isFinite(Q.f(b)) ? b : b - eps;
      const parts = Q.mid != null ? [[a0, Q.mid - eps], [Q.mid + eps, b0]] : [[a0, b0]];
      parts.forEach((p) => I.fill(g, (x) => { const y = Q.f(x); return isFinite(y) ? clamp(y, g.ymin - 5, g.ymax + 5) : g.ymax + 5; }, p[0], p[1], { alpha: 0.3, n: 700 }));
      D.curve(g, Q.f, { color: c.primary, width: 3, n: 900 });
      if (Q.b === INF) g.texPx('\\to\\infty', g.w - 8, g.Y(0) - 8, { align: 'right', valign: 'bottom', size: 16, color: c.primary });
      if (Q.a === -INF) g.texPx('-\\infty\\leftarrow', 8, g.Y(0) - 8, { align: 'left', valign: 'bottom', size: 16, color: c.primary });
      if (Q.b !== INF) I.vline(g, Q.b, clamp(Q.f(Q.b), g.ymin, g.ymax));
      const lab = '\\text{塗った部分}=' + Q.q + '=' + (st.answered ? (Q.ans == null ? '\\text{発散}' : Q.ans) : '\\ ?');
      const fl = (x) => { const y = Q.f(x); return isFinite(y) ? clamp(y, g.ymin - 5, g.ymax + 5) : g.ymax + 5; };
      const ok = Q.mid == null && Q.f !== Math.sin && areaLabel(g, fl, a0, b0, lab, { w: 230, slot: 0.16 });
      if (!ok) g.texPx(lab, g.w - 10, 8, { align: 'right', valign: 'top', size: 15, color: c.text });
    };
    game.setStage(0);
  }

  D.boot([
    [initLims, 'main'],
    [initCompare, 'w-compare'],
    [initPower, 'w-power'],
    [initHorn, 'w-horn'],
    [initGameImp, 'w-game-imp'],
  ]);
})();
