/* 第5章 5.4節 置換積分 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff), integral/js/int-common.js (Int)
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff, I = window.Int;
  const { el, num, setTex, slider, Plot } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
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
  // 目盛りの間隔（1, 2, 5 × 10^k）を、だいたい n 本になるように選ぶ
  function niceStep(span, n) {
    const raw = span / (n || 6), p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }
  const { sin, cos, exp, log, sqrt } = Math;

  /* ==========================================================
     5.4(2) 答えを微分すると元に戻る（F の傾き = f の高さ）
     ========================================================== */
  function initCheck() {
    const root = $id('w-check');
    const EX = [
      { tex: '2x(x^2+1)^3', f: (x) => 2 * x * Math.pow(x * x + 1, 3), F: (x) => Math.pow(x * x + 1, 4) / 4, Ft: '\\dfrac{(x^2+1)^4}{4}', a: -1.1, b: 1.1, x0: 0.6 },
      { tex: '(2x+1)^5', f: (x) => Math.pow(2 * x + 1, 5), F: (x) => Math.pow(2 * x + 1, 6) / 12, Ft: '\\dfrac{(2x+1)^6}{12}', a: -1, b: 0.4, x0: 0.1 },
      { tex: 'xe^{-x^2}', f: (x) => x * exp(-x * x), F: (x) => -exp(-x * x) / 2, Ft: '-\\dfrac12e^{-x^2}', a: -2.5, b: 2.5, x0: 0.7 },
      { tex: '\\dfrac{2x+3}{x^2+3x+1}', f: (x) => (2 * x + 3) / (x * x + 3 * x + 1), F: (x) => log(Math.abs(x * x + 3 * x + 1)), Ft: '\\log|x^2+3x+1|', a: 0, b: 3, x0: 1 },
      { tex: '\\tan x', f: Math.tan, F: (x) => -log(Math.abs(cos(x))), Ft: '-\\log|\\cos x|', a: -1.3, b: 1.3, x0: 0.8 },
      { tex: 'x\\sqrt{x+1}', f: (x) => x * sqrt(x + 1), F: (x) => 0.4 * Math.pow(x + 1, 2.5) - 2 / 3 * Math.pow(x + 1, 1.5), Ft: '\\dfrac25(x+1)^{\\frac52}-\\dfrac23(x+1)^{\\frac32}', a: -1, b: 2, x0: 1 },
      { tex: '\\sin^3x\\cos x', f: (x) => Math.pow(sin(x), 3) * cos(x), F: (x) => Math.pow(sin(x), 4) / 4, Ft: '\\dfrac{\\sin^4x}{4}', a: -Math.PI, b: Math.PI, x0: 0.9 },
    ];
    EX.forEach(function (e) {
      let lo = Infinity, hi = -Infinity, lo2 = Infinity, hi2 = -Infinity;
      for (let i = 0; i <= 300; i++) {
        const x = e.a + (e.b - e.a) * i / 300, F = e.F(x), f = e.f(x);
        lo = Math.min(lo, F); hi = Math.max(hi, F); lo2 = Math.min(lo2, f, 0); hi2 = Math.max(hi2, f, 0);
      }
      const pad = (e.b - e.a) * 0.06, p1 = (hi - lo) * 0.15 + 0.02, p2 = (hi2 - lo2) * 0.12 + 0.02;
      e.v1 = { xmin: e.a - pad, xmax: e.b + pad, ymin: Math.min(lo - p1, -p1 * 0.6), ymax: Math.max(hi + p1, p1 * 0.6) };
      e.v2 = { xmin: e.a - pad, xmax: e.b + pad, ymin: lo2 - p2, ymax: hi2 + p2 };
    });
    const st = { k: 0, x: EX[0].x0 };
    const E = () => EX[st.k];
    const stage = root.querySelector('.stage');
    const cv2 = document.createElement('canvas'); cv2.setAttribute('aria-label', 'もとの関数 f のグラフ');
    const st2 = el('div', 'stage int-sub'); st2.append(cv2); stage.after(st2);
    const pF = new Plot(stage.querySelector('canvas'), Object.assign({ ratio: [0.62, 0.34] }, E().v1));
    const pf = new Plot(cv2, Object.assign({ ratio: [0.5, 0.26] }, E().v2));
    const sx = slider(root.querySelector('.controls'), { tex: 'x', min: E().a, max: E().b, step: 0.01, value: st.x, color: 'teal', aria: 'x の位置' });
    sx.on((v) => { st.x = v; update(); });
    chipRow(R(root, 'fns'), EX, 0, (it, i) => {
      st.k = i; const e = E(); st.x = e.x0;
      sx.input.min = e.a + 0.02; sx.input.max = e.b - 0.02; sx.set(st.x);
      pF.setView(e.v1); pf.setView(e.v2); update();
    });
    sx.input.min = E().a + 0.02; sx.input.max = E().b - 0.02; sx.set(st.x);
    function update() {
      const e = E(), x = st.x, m = D.d1(e.F, x), y = e.f(x);
      tex(root, 'q', '\\displaystyle\\int ' + e.tex + '\\,dx');
      tex(root, 'F', '\\violet{F(x)=' + e.Ft + '}+C');
      tex(root, 'cmp', '\\teal{F\'(' + fm(x, 2) + ')=' + fm(m, 3) + '},\\quad \\blue{f(' + fm(x, 2) + ')=' + fm(y, 3) + '}');
      pF.invalidate(); pf.invalidate();
    }
    pF.draw = function (g) {
      const c = g.c, e = E(), x = st.x;
      g.grid({ stepX: niceStep(g.xmax - g.xmin, 7), stepY: niceStep(g.ymax - g.ymin, 5), xlabel: 'x', ylabel: 'y' });
      D.curve(g, e.F, { x0: e.a, x1: e.b, color: c.violet, width: 3 });
      const m = D.d1(e.F, x), y = e.F(x), w = (g.xmax - g.xmin) * 0.12;
      g.line(x - w, y - m * w, x + w, y + m * w, { color: c.teal, width: 2.5 });
      g.dot(x, y, { r: 6, color: c.teal });
      g.texPx('\\violet{y=F(x)}', 8, 8, { align: 'left', valign: 'top', size: 16 });
      g.texPx('\\teal{\\text{接線の傾き }' + fm(m, 3) + '}', g.w - 8, 8, { align: 'right', valign: 'top', size: 14 });
    };
    pf.draw = function (g) {
      const c = g.c, e = E(), x = st.x;
      g.grid({ stepX: niceStep(g.xmax - g.xmin, 7), stepY: niceStep(g.ymax - g.ymin, 4), xlabel: 'x', ylabel: 'y' });
      D.curve(g, e.f, { x0: e.a, x1: e.b, color: c.primary, width: 3 });
      g.line(x, 0, x, e.f(x), { color: c.teal, width: 2, dash: [4, 4] });
      g.dot(x, e.f(x), { r: 6, color: c.primary });
      g.texPx('\\blue{y=f(x)}', 8, 8, { align: 'left', valign: 'top', size: 16 });
      g.texPx('\\blue{\\text{高さ }' + fm(e.f(x), 3) + '}', g.w - 8, 8, { align: 'right', valign: 'top', size: 14 });
    };
    update();
  }

  /* ==========================================================
     5.4(3) 面積が t になる（x = sinh t / x = sin t）
     ========================================================== */
  function initSinh() {
    const root = $id('w-sinh');
    const FNS = [
      { tex: '\\dfrac{1}{\\sqrt{x^2+1}}', f: (x) => 1 / sqrt(x * x + 1), T: Math.asinh, lim: 3, x0: 1, view: { xmin: -3.4, xmax: 3.4, ymin: -0.25, ymax: 1.3 }, sy: 0.5,
        tt: (x, t) => '\\amber{t}=\\sinh^{-1}x=\\log\\left(x+\\sqrt{x^2+1}\\right)=\\amber{' + fm(t, 4) + '}',
        how: '$x=\\sinh\\amber{t}$ のとき、$0$ から $x$ までの面積がちょうど $\\amber{t}$。$x=1$ なら $\\amber{t}=\\log(1+\\sqrt2)\\approx0.8814$。' },
      { tex: '\\dfrac{1}{\\sqrt{1-x^2}}', f: (x) => 1 / sqrt(1 - x * x), T: Math.asin, lim: 0.99, x0: 0.5, view: { xmin: -1.2, xmax: 1.2, ymin: -0.35, ymax: 4 }, sy: 1,
        tt: (x, t) => '\\amber{t}=\\sin^{-1}x=\\amber{' + fm(t, 4) + '}',
        how: '$x=\\sin\\amber{t}$ のとき、面積は $\\amber{t}$。$x=\\frac12$ なら $\\amber{t}=\\frac{\\pi}{6}\\approx0.5236$。$x\\to1$ で $\\amber{t}\\to\\frac{\\pi}{2}\\approx1.5708$。' },
    ];
    const st = { k: 0, x: 1 };
    const F = () => FNS[st.k];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.62, 0.36] }, F().view));
    const sx = slider(root.querySelector('.controls'), { tex: 'x', min: -3, max: 3, step: 0.01, value: st.x, color: 'primary', aria: '右端 x' });
    sx.on((v) => { st.x = v; update(); });
    chipRow(R(root, 'fns'), FNS, 0, (it, i) => {
      st.k = i; const f = F(); st.x = f.x0;
      sx.input.min = -f.lim; sx.input.max = f.lim; sx.set(st.x); plot.setView(f.view); update();
    });
    function update() {
      const f = F(), x = st.x, A = I.integrate(f.f, 0, x, 2000), t = f.T(x);
      tex(root, 'area', '\\displaystyle\\int_0^{' + fm(x, 2) + '}' + f.tex + '\\,dx=' + fm(A, 4));
      tex(root, 't', f.tt(x, t));
      setHTML(R(root, 'how'), f.how);
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, f = F(), x = st.x;
      g.grid({ step: f.lim > 2 ? 1 : 0.5, stepY: f.sy, xlabel: 'x', ylabel: 'y' });
      I.fill(g, f.f, 0, x, { alpha: 0.25 });
      D.curve(g, f.f, { x0: -f.lim - 0.009, x1: f.lim + 0.009, color: c.primary, width: 3 });
      g.line(x, 0, x, f.f(x), { color: c.primary, width: 1.5, dash: [4, 4] });
      g.dot(x, 0, { r: 5, color: c.primary });
      g.tex('x', x, 0, { align: 'center', valign: 'top', dy: 6, size: 14, color: c.primary });
      const A = I.integrate(f.f, 0, x, 400);
      if (Math.abs(x) > 0.35) g.tex('\\int_0^{' + fm(x, 2) + '}' + f.tex.replace(/\\dfrac/g, '\\frac') + '\\,dx=\\amber{t}=' + fm(A, 3), x / 2, f.f(x / 2) * 0.42, { align: 'center', size: 14, color: c.text });
      g.texPx('y=' + f.tex, 8, 8, { align: 'left', valign: 'top', size: 14, color: c.primary });
    };
    update();
  }

  /* ==========================================================
     5.4(4) x 軸の帯と t 軸の帯（幅が g'(x) 倍に伸び縮み）
     ========================================================== */
  function initStretch() {
    const root = $id('w-stretch');
    const EX = [
      { tex: '2x(x^2+1)^3', h: (x) => 2 * x * Math.pow(x * x + 1, 3), g: (x) => x * x + 1, dg: (x) => 2 * x, f: (t) => t * t * t,
        a: 0, b: 1, ht: 'y=2x(x^2+1)^3', ft: 'y=\\amber{t}^3', fi: '\\amber{t}^3', dgt: (x) => '2\\times' + fm(x, 3),
        all: '\\int_0^12x(x^2+1)^3\\,dx=\\int_1^2\\amber{t}^3\\,d\\amber{t}=\\frac{15}{4}=3.75' },
      { tex: 'e^{2x}\\cdot2', h: (x) => 2 * exp(2 * x), g: (x) => 2 * x, dg: () => 2, f: (t) => exp(t),
        a: 0, b: 1, ht: 'y=e^{2x}\\cdot2', ft: 'y=e^{\\amber{t}}', fi: 'e^{\\amber{t}}', dgt: () => '2',
        all: '\\int_0^1e^{2x}\\cdot2\\,dx=\\int_0^2e^{\\amber{t}}\\,d\\amber{t}=e^2-1\\approx' + fm(exp(2) - 1, 3) },
    ];
    EX.forEach(function (e) {
      e.ta = e.g(e.a); e.tb = e.g(e.b);
      const W = Math.max(e.b - e.a, e.tb - e.ta), pad = W * 0.1;
      let m = 0; for (let i = 0; i <= 200; i++) { const x = e.a + (e.b - e.a) * i / 200; m = Math.max(m, e.h(x), e.f(e.g(x))); }
      const ymin = -m * 0.25, ymax = m * 1.1;
      e.v1 = { xmin: e.a - pad, xmax: e.a + W + pad, ymin, ymax };
      e.v2 = { xmin: e.ta - pad, xmax: e.ta + W + pad, ymin, ymax };
    });
    const st = { k: 0, n: 10, j: 8 };
    const E = () => EX[st.k];
    const cvs = root.querySelectorAll('canvas');
    const p1 = new Plot(cvs[0], Object.assign({ ratio: [0.56, 0.3] }, E().v1));
    const p2 = new Plot(cvs[1], Object.assign({ ratio: [0.56, 0.3] }, E().v2));
    const ctl = root.querySelector('.controls');
    const sn = slider(ctl, { tex: '\\red{n}', min: 2, max: 24, step: 1, value: st.n, color: 'accent', aria: '帯の本数' });
    const sj = slider(ctl, { tex: '\\red{k}', min: 1, max: st.n, step: 1, value: st.j, color: 'accent', aria: '選ぶ帯の番号' });
    sn.on((v) => { const r = (st.j - 0.5) / st.n; st.n = v; st.j = Math.max(1, Math.min(v, Math.round(r * v + 0.5))); sj.input.max = v; sj.set(st.j); update(); });
    sj.on((v) => { st.j = v; update(); });
    chipRow(R(root, 'fns'), EX, 0, (it, i) => { st.k = i; p1.setView(E().v1); p2.setView(E().v2); update(); });
    const strip = () => { const e = E(), dx = (e.b - e.a) / st.n, x0 = e.a + (st.j - 1) * dx; return { x0, x1: x0 + dx, dx }; };
    function update() {
      const e = E(), s = strip(), t0 = e.g(s.x0), t1 = e.g(s.x1), xm = (s.x0 + s.x1) / 2;
      const A1 = I.integrate(e.h, s.x0, s.x1, 200), A2 = I.integrate(e.f, t0, t1, 200);
      tex(root, 'top', '\\begin{aligned}&\\red{dx}=' + fm(s.dx, 3) + '\\\\&\\int_{' + fm(s.x0, 2) + '}^{' + fm(s.x1, 2) + '}' + e.tex + '\\,dx=' + fm(A1, 4) + '\\end{aligned}');
      tex(root, 'bot', '\\begin{aligned}&d\\amber{t}=' + fm(t1 - t0, 3) + '\\approx g\'(x)\\,\\red{dx}=' + e.dgt(xm) + '\\times' + fm(s.dx, 3) + '\\\\&\\int_{' + fm(t0, 3) + '}^{' + fm(t1, 3) + '}' + e.fi + '\\,d\\amber{t}=' + fm(A2, 4) + '\\end{aligned}');
      tex(root, 'all', e.all);
      p1.invalidate(); p2.invalidate();
    }
    function drawStrips(g, f, xs, sel, col) {
      const c = g.c;
      for (let i = 0; i < xs.length - 1; i++) {
        if (i === sel) I.fill(g, f, xs[i], xs[i + 1], { alpha: 0.42, color: col });
        g.line(xs[i], 0, xs[i], f(xs[i]), { color: col, width: 1.6, alpha: 0.85 });
      }
      const L2 = xs.length - 1; g.line(xs[L2], 0, xs[L2], f(xs[L2]), { color: col, width: 1.6, alpha: 0.85 });
      xs.forEach((x) => g.line(x, -(g.ymax - g.ymin) * 0.03, x, (g.ymax - g.ymin) * 0.03, { color: col, width: 2.5 }));
    }
    p1.draw = function (g) {
      const c = g.c, e = E(), n = st.n, xs = [];
      for (let i = 0; i <= n; i++) xs.push(e.a + (e.b - e.a) * i / n);
      g.grid({ step: 0.5, stepY: niceStep(g.ymax - g.ymin, 4), xlabel: '', ylabel: '' });
      g.texPx('x', g.w - 8, g.Y(0) - 6, { align: 'right', valign: 'bottom', size: 18, color: c.text });
      I.fill(g, e.h, e.a, e.b, { alpha: 0.12 });
      drawStrips(g, e.h, xs, st.j - 1, c.accent);
      D.curve(g, e.h, { x0: e.a, x1: e.b, color: c.primary, width: 3 });
      g.texPx('\\blue{' + e.ht + '}', g.X(e.a) + 10, 30, { align: 'left', valign: 'top', size: 16 });
      g.texPx('\\text{全体の塗り}=\\int_{' + e.a + '}^{' + e.b + '}' + e.tex + '\\,dx', g.w - 8, 4, { align: 'right', valign: 'top', size: 13, color: c.muted });
      const s = strip();
      g.tex('\\red{dx}', (s.x0 + s.x1) / 2, 0, { align: 'center', valign: 'top', dy: 17, size: 16 });
    };
    p2.draw = function (g) {
      const c = g.c, e = E(), n = st.n, ts = [];
      for (let i = 0; i <= n; i++) ts.push(e.g(e.a + (e.b - e.a) * i / n));
      g.grid({ step: 0.5, stepY: niceStep(g.ymax - g.ymin, 4), xlabel: '', ylabel: '' });
      g.texPx('\\amber{t}', g.w - 8, g.Y(0) - 6, { align: 'right', valign: 'bottom', size: 18 });
      I.fill(g, e.f, e.ta, e.tb, { alpha: 0.12 });
      drawStrips(g, e.f, ts, st.j - 1, c.amber);
      D.curve(g, e.f, { x0: e.ta, x1: e.tb, color: c.primary, width: 3 });
      g.texPx('\\blue{' + e.ft + '}', g.X(e.ta) + 10, 30, { align: 'left', valign: 'top', size: 16 });
      g.texPx('\\text{全体の塗り}=\\int_{' + e.ta + '}^{' + e.tb + '}' + e.fi + '\\,d\\amber{t}', g.w - 8, 4, { align: 'right', valign: 'top', size: 13, color: c.muted });
      const s = strip();
      g.tex('\\amber{dt}', (e.g(s.x0) + e.g(s.x1)) / 2, 0, { align: 'center', valign: 'top', dy: 17, size: 16 });
    };
    update();
  }

  /* ==========================================================
     5.4(5) ガウスぼかしの重み e^{-r^2}
     ========================================================== */
  function initBlur() {
    const root = $id('w-blur');
    const stage = root.querySelector('.stage');
    const cv2 = document.createElement('canvas'); cv2.setAttribute('aria-label', 'y = 2πr e^{-r²} のグラフと 0 から a までの面積');
    const st2 = el('div', 'stage int-sub'); st2.append(cv2); stage.after(st2);
    const pImg = new Plot(stage.querySelector('canvas'), { xmin: -2.6, xmax: 2.6, ymin: -2.6, ymax: 2.6, equal: true, yc: 0, height: (w) => Math.max(250, Math.min(w * 0.5, 320)) });
    pImg.onResize = function (p) { const half = 2.6 * p.w / p.h; p.o.xmin = -half; p.o.xmax = half; p._layout(); };
    pImg.onResize(pImg); pImg.invalidate();
    const pG = new Plot(cv2, { xmin: -0.2, xmax: 2.7, ymin: -0.7, ymax: 3.2, ratio: [0.5, 0.26] });
    const st = { a: 1 };
    const sa = slider(root.querySelector('.controls'), { tex: '\\amber{a}', min: 0, max: 2.5, step: 0.05, value: st.a, color: 'amber', aria: '円の半径 a' });
    sa.on((v) => { st.a = v; update(); });
    const w = (r) => 2 * Math.PI * r * exp(-r * r);
    function update() {
      const a = st.a, v = Math.PI * (1 - exp(-a * a));
      tex(root, 'w', '\\int_0^{' + fm(a, 2) + '}2\\pi r\\,e^{-r^2}dr=\\pi\\left(1-e^{-' + fm(a * a, 4) + '}\\right)=' + fm(v, 4));
      tex(root, 'p', '1-e^{-\\amber{a}^2}=' + fm(1 - exp(-a * a), 4) + '\\ \\ (' + fm(100 * (1 - exp(-a * a)), 1) + '\\%)');
      pImg.invalidate(); pG.invalidate();
    }
    pImg.draw = function (g) {
      const c = g.c, ctx = g.ctx, s = 0.3;
      for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
        const x = i * s, y = j * s, r = Math.hypot(x, y);
        ctx.save(); ctx.globalAlpha = 0.05 + 0.9 * exp(-r * r); ctx.fillStyle = c.primary;
        ctx.fillRect(g.X(x - s / 2) + 0.5, g.Y(y + s / 2) + 0.5, g.X(s) - g.X(0) - 1, g.Y(0) - g.Y(s) - 1); ctx.restore();
      }
      ctx.save(); ctx.strokeStyle = c.amber; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(g.X(0), g.Y(0), g.X(st.a) - g.X(0), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      g.line(0, 0, st.a, 0, { color: c.amber, width: 2 });
      if (st.a > 0.2) g.tex('\\amber{a}', st.a / 2, 0, { align: 'center', valign: 'bottom', dy: -4, size: 15 });
      g.texPx('\\text{重み }e^{-r^2}\\text{（濃いほど重い）}', 8, 8, { align: 'left', valign: 'top', size: 13, color: c.muted });
    };
    pG.draw = function (g) {
      const c = g.c;
      g.grid({ step: 0.5, stepY: 1, xlabel: 'r', ylabel: '' });
      I.fill(g, w, 0, st.a, { alpha: 0.28 });
      D.curve(g, w, { x0: 0, x1: 2.65, color: c.primary, width: 3 });
      g.line(st.a, 0, st.a, w(st.a), { color: c.amber, width: 2 });
      if (st.a > 0.45) g.tex('\\int_0^{\\amber{a}}2\\pi r\\,e^{-r^2}dr', st.a / 2, Math.min(w(st.a / 2), w(st.a)) * 0.45, { align: 'center', size: 13, color: c.text });
      g.tex('\\amber{a}', st.a, 0, { align: 'center', valign: 'top', dy: 18, size: 14 });
      g.texPx('\\blue{y=2\\pi r\\,e^{-r^2}}\\ \\text{（輪の重み）}', g.w - 8, 8, { align: 'right', valign: 'top', size: 14 });
    };
    update();
  }

  /* ==========================================================
     5.4(6) チャレンジ：置き換えを見抜け
     ========================================================== */
  const AL = (lines) => '$$\\begin{aligned}' + lines.join('\\\\') + '\\end{aligned}$$';
  const SSTAGES = [
    { name: '累乗', q: '\\int3x^2(x^3+2)^4\\,dx',
      f: (x) => 3 * x * x * Math.pow(x * x * x + 2, 4), F: (x) => Math.pow(x * x * x + 2, 5) / 5, a: -1.4, b: 0.4, view: { xmin: -1.55, xmax: 0.55, ymin: -1.5, ymax: 10.5 }, Ft: '\\dfrac{(x^3+2)^5}{5}',
      opts: [
        { t: 't=x^3+2', ok: true },
        { t: 't=3x^2', why: '$dt=6x\\,dx$ となり、$(x^3+2)^4$ を $t$ で表せない。' },
        { t: 't=(x^3+2)^4', why: '$dt=12x^2(x^3+2)^3\\,dx$ となり、かえって複雑になる。' },
        { t: 't=x^2', why: '$x^3=t^{\\frac32}$ となり、かえって複雑になる。' },
      ],
      work: '$t=x^3+2$ とおくと $dt=3x^2\\,dx$。' + AL(['\\int3x^2(x^3+2)^4\\,dx&=\\int t^4\\,dt', '&=\\frac{t^5}{5}+C', '&=\\frac{(x^3+2)^5}{5}+C']),
      hint: 'かっこの中身 $x^3+2$ を微分すると $3x^2$。それが外にかかっていないか見てみよう。',
      ans: '$t=x^3+2$。$dt=3x^2\\,dx$ なので $\\displaystyle\\int t^4\\,dt=\\frac{t^5}{5}+C=\\frac{(x^3+2)^5}{5}+C$（$C$ は積分定数）' },
    { name: '指数', q: '\\int\\cos x\\,e^{\\sin x}\\,dx',
      f: (x) => cos(x) * exp(sin(x)), F: (x) => exp(sin(x)), a: -Math.PI, b: Math.PI, view: { xmin: -3.5, xmax: 3.5, ymin: -1.4, ymax: 3.1 }, Ft: 'e^{\\sin x}',
      opts: [
        { t: 't=\\sin x', ok: true },
        { t: 't=\\cos x', why: '$dt=-\\sin x\\,dx$ となるが、式の中に $\\sin x\\,dx$ がない。' },
        { t: 't=e^x', why: '$dt=e^x\\,dx$ となり、$e^{\\sin x}$ とつながらない。' },
        { t: 't=\\tan x', why: '$dt=\\dfrac{dx}{\\cos^2x}$ となり、かえって複雑になる。' },
      ],
      work: '$t=\\sin x$ とおくと $dt=\\cos x\\,dx$。' + AL(['\\int\\cos x\\,e^{\\sin x}\\,dx&=\\int e^t\\,dt', '&=e^t+C', '&=e^{\\sin x}+C']),
      hint: '肩にのっている $\\sin x$ を微分すると？',
      ans: '$t=\\sin x$。$dt=\\cos x\\,dx$ なので $\\displaystyle\\int e^t\\,dt=e^t+C=e^{\\sin x}+C$（$C$ は積分定数）' },
    { name: '対数', q: '\\int\\frac{(\\log x)^2}{x}\\,dx',
      f: (x) => log(x) * log(x) / x, F: (x) => Math.pow(log(x), 3) / 3, a: 0.25, b: 4, view: { xmin: -0.2, xmax: 4.3, ymin: -0.9, ymax: 2.2 }, Ft: '\\dfrac{(\\log x)^3}{3}',
      opts: [
        { t: 't=\\log x', ok: true },
        { t: 't=\\dfrac1x', why: '$dt=-\\dfrac{dx}{x^2}$ となり、$\\log x$ が残る。' },
        { t: 't=x^2', why: '$dt=2x\\,dx$ となり、$\\dfrac{1}{x}$ とも $\\log x$ ともつながらない。' },
        { t: 't=e^x', why: '$dt=e^x\\,dx$ となり、式の中に $e^x$ がない。' },
      ],
      work: '$t=\\log x$ とおくと $dt=\\dfrac1x\\,dx$。' + AL(['\\int\\frac{(\\log x)^2}{x}\\,dx&=\\int(\\log x)^2\\cdot\\frac1x\\,dx', '&=\\int t^2\\,dt', '&=\\frac{t^3}{3}+C', '&=\\frac{(\\log x)^3}{3}+C']),
      hint: '$\\dfrac1x$ は何の微分だった？',
      ans: '$t=\\log x$。$dt=\\dfrac1x\\,dx$ なので $\\displaystyle\\int t^2\\,dt=\\frac{t^3}{3}+C=\\frac{(\\log x)^3}{3}+C$（$C$ は積分定数）' },
    { name: '分数', q: '\\int\\frac{x}{x^2+4}\\,dx',
      f: (x) => x / (x * x + 4), F: (x) => log(x * x + 4) / 2, a: -4, b: 4, view: { xmin: -4.4, xmax: 4.4, ymin: -0.45, ymax: 1.75 }, Ft: '\\dfrac12\\log(x^2+4)',
      opts: [
        { t: 't=x^2+4', ok: true },
        { t: 't=\\dfrac{1}{x^2+4}', why: '$dt=-\\dfrac{2x}{(x^2+4)^2}\\,dx$ となり、かえって複雑になる。' },
        { t: 't=x+2', why: '$dt=dx$ で、$x^2+4=(t-2)^2+4$ となり、簡単にならない。' },
        { t: 't=\\sqrt{x}', why: '$x\\lt0$ では使えず、$dx=2t\\,dt$ でも簡単にならない。' },
      ],
      work: '$t=x^2+4$ とおくと $dt=2x\\,dx$、つまり $x\\,dx=\\dfrac12\\,dt$。' + AL(['\\int\\frac{x}{x^2+4}\\,dx&=\\int\\frac1t\\cdot\\frac12\\,dt', '&=\\frac12\\log|t|+C', '&=\\frac12\\log(x^2+4)+C']),
      hint: '分母を微分すると $2x$。分子 $x$ とは $2$ 倍しか違わない（$\\dfrac{f\'}{f}$ の形）。',
      ans: '$t=x^2+4$。$x\\,dx=\\dfrac12\\,dt$ なので $\\displaystyle\\frac12\\int\\frac1t\\,dt=\\frac12\\log(x^2+4)+C$（$x^2+4\\gt0$、$C$ は積分定数）' },
    { name: '双曲線', q: '\\int\\frac{dx}{\\sqrt{x^2+4}}',
      f: (x) => 1 / sqrt(x * x + 4), F: (x) => Math.asinh(x / 2), a: -4, b: 4, view: { xmin: -4.4, xmax: 4.4, ymin: -1.7, ymax: 1.7 }, Ft: '\\sinh^{-1}\\dfrac x2',
      opts: [
        { t: 'x=2\\sinh t', ok: true },
        { t: 'x=2\\sin t', why: '$\\sqrt{4\\sin^2t+4}$ はきれいな2乗にならない（$\\sin$ は $\\sqrt{4-x^2}$ のとき）。' },
        { t: 't=x^2+4', why: '$dt=2x\\,dx$ だが、分子に $x$ がない。' },
        { t: 'x=\\sinh t', why: '$\\sqrt{\\sinh^2t+4}$ はきれいな2乗にならない。$4$ に合わせて係数をつけよう。' },
      ],
      work: '$x=2\\sinh t$ とおくと $dx=2\\cosh t\\,dt$、$\\sqrt{x^2+4}=\\sqrt{4\\sinh^2t+4}=2\\cosh t$。' + AL(['\\int\\frac{dx}{\\sqrt{x^2+4}}&=\\int\\frac{2\\cosh t}{2\\cosh t}\\,dt', '&=t+C', '&=\\sinh^{-1}\\frac x2+C', '&=\\log\\left(x+\\sqrt{x^2+4}\\right)+C\\quad(-\\log2\\text{ は }C\\text{ に入れた})']),
      hint: '$\\sinh^2t+1=\\cosh^2t$ の両辺を $4$ 倍すると $4\\sinh^2t+4=4\\cosh^2t$。',
      ans: '$x=2\\sinh t$。$dx=2\\cosh t\\,dt$、$\\sqrt{x^2+4}=2\\cosh t$ なので $\\displaystyle\\int dt=t+C=\\sinh^{-1}\\frac x2+C=\\log\\left(x+\\sqrt{x^2+4}\\right)+C$（$C$ は積分定数）' },
  ];
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function initGameSub() {
    const root = $id('w-game-sub');
    const plot = new Plot(root.querySelector('canvas'), { ratio: [0.6, 0.32] });
    const st = { done: false, miss: 0 };
    const ctl = root.querySelector('.controls');
    const row = el('div', 'btn-row');
    const bRetry = el('button', 'btn', 'やり直す'), bNext = el('button', 'btn', '次のステージへ →');
    [bRetry, bNext].forEach((b) => { b.type = 'button'; row.append(b); });
    ctl.append(row);
    const note = el('p', 'note-txt', '中身を t とおいたとき、その微分（dt）が式の中にそろっているものを選ぼう。');
    note.style.margin = '10px 0 0';
    ctl.append(note);
    const conf = L.game.Confetti(root, plot);
    let S = SSTAGES[0];
    const game = L.game.GameShell(root, { key: '5-4:game',
      stages: SSTAGES.map((G) => ({ name: G.name, text: '何を $t$ とおけば（または $x$ を何にすれば）、$t$ だけの簡単な積分になる？', hint: G.hint, answer: G.ans })),
      idle: '置きかえ方を1つ選ぼう',
      onStage(k) { reset(k); typeset(R(root, 'mission')); } });
    const fr = R(root, 'formula'); if (fr) fr.closest('.row').remove();
    function showMiss() { R(root, 'miss').textContent = st.miss + ' 回'; }
    function reset(k) {
      S = SSTAGES[k]; st.done = false; st.miss = 0;
      setTex(R(root, 'q'), S.q);
      const box = R(root, 'opts'); box.innerHTML = '';
      shuffle(S.opts).forEach(function (o) {
        const b = el('button', 'chip ta-chip'); b.type = 'button';
        const s = el('span'); b.append(s); setTex(s, o.t);
        b.addEventListener('click', () => pick(b, o));
        box.append(b);
      });
      const wk = R(root, 'work'); wk.hidden = true; wk.innerHTML = ''; wk._v = null;
      bNext.hidden = true;
      plot.setView(S.view);
      showMiss(); plot.invalidate();
    }
    function pick(b, o) {
      if (st.done) return;
      if (o.ok) {
        st.done = true; b.classList.add('ok');
        R(root, 'opts').querySelectorAll('button').forEach((x) => { x.disabled = true; });
        const wk = R(root, 'work'); wk.hidden = false;
        setHTML(wk, '<div class="sb-work-ttl">計算</div>' + S.work + '<p class="sb-c">（$C$ は積分定数）</p>');
        const n = st.miss === 0 ? 3 : st.miss === 1 ? 2 : 1;
        game.result('🏁 正解 ' + L.game.starStr(n) + '（まちがい ' + st.miss + ' 回）' + (n < 3 ? '　まちがい 0 で★3！' : ''), 'hit');
        game.award(n);
        if (n === 3) conf.fire(plot.w / 2, plot.h / 3);
        bNext.hidden = game.k >= SSTAGES.length - 1;
      } else {
        st.miss++; b.classList.add('ng'); b.disabled = true;
        game.result('× ' + o.why, 'miss');
      }
      showMiss(); plot.invalidate();
    }
    bRetry.addEventListener('click', () => game.setStage(game.k));
    bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, SSTAGES.length - 1)));
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ stepX: niceStep(g.xmax - g.xmin, 8), stepY: niceStep(g.ymax - g.ymin, 5), xlabel: 'x', ylabel: 'y' });
      D.curve(g, S.f, { x0: S.a, x1: S.b, color: c.primary, width: 3 });
      g.texPx('\\blue{y=\\text{積分する関数}}', 8, 8, { align: 'left', valign: 'top', size: 13 });
      if (st.done) {
        D.curve(g, S.F, { x0: S.a, x1: S.b, color: c.violet, width: 3.5 });
        g.texPx('\\violet{y=' + S.Ft + '}', 8, 30, { align: 'left', valign: 'top', size: 14 });
      }
      conf.draw(g);
    };
    game.setStage(0);
  }

  D.boot([
    [initCheck, 'w-check'],
    [initSinh, 'w-sinh'],
    [initStretch, 'w-stretch'],
    [initBlur, 'w-blur'],
    [initGameSub, 'w-game-sub'],
  ]);
})();
