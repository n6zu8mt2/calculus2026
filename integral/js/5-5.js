/* 第5章 5.5節 部分積分 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff), integral/js/int-common.js (Int)
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff, I = window.Int;
  const { el, setTex, slider, Plot, clamp } = L;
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
  function niceStep(span, n) {
    const raw = span / (n || 6), p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }
  const { sin, cos, exp, log, atan, PI } = Math;

  /* ==========================================================
     5.5(3) 瞬間部分積分（表を使う方法）
       d: 微分する側 g を微分していく列（最後は 0）
       i: 積分する側 f を積分していく列（i[0] = f、i[k] = k 回積分）
       term: 斜めの積（符号込み）
     ========================================================== */
  function initTable() {
    const root = $id('w-table');
    const EX = [
      { tex: 'x^2\\cos x', q: '\\int x^2\\cos x\\,dx', d: ['x^2', '2x', '2', '0'], i: ['\\cos x', '\\sin x', '-\\cos x', '-\\sin x'],
        prod: ['x^2\\cdot\\sin x', '2x\\cdot(-\\cos x)', '2\\cdot(-\\sin x)'], term: ['x^2\\sin x', '+2x\\cos x', '-2\\sin x'] },
      { tex: 'x^2e^x', q: '\\int x^2e^x\\,dx', d: ['x^2', '2x', '2', '0'], i: ['e^x', 'e^x', 'e^x', 'e^x'],
        prod: ['x^2\\cdot e^x', '2x\\cdot e^x', '2\\cdot e^x'], term: ['x^2e^x', '-2xe^x', '+2e^x'] },
      { tex: 'x^3\\sin x', q: '\\int x^3\\sin x\\,dx', d: ['x^3', '3x^2', '6x', '6', '0'], i: ['\\sin x', '-\\cos x', '-\\sin x', '\\cos x', '\\sin x'],
        prod: ['x^3\\cdot(-\\cos x)', '3x^2\\cdot(-\\sin x)', '6x\\cdot\\cos x', '6\\cdot\\sin x'], term: ['-x^3\\cos x', '+3x^2\\sin x', '+6x\\cos x', '-6\\sin x'] },
      { tex: 'x^3e^x', q: '\\int x^3e^x\\,dx', d: ['x^3', '3x^2', '6x', '6', '0'], i: ['e^x', 'e^x', 'e^x', 'e^x', 'e^x'],
        prod: ['x^3\\cdot e^x', '3x^2\\cdot e^x', '6x\\cdot e^x', '6\\cdot e^x'], term: ['x^3e^x', '-3x^2e^x', '+6xe^x', '-6e^x'] },
    ];
    const st = { k: 0, n: 0 };
    const E = () => EX[st.k];
    const plot = new Plot(root.querySelector('canvas'), { height: () => 52 + E().d.length * 54 + 4 });
    chipRow(R(root, 'fns'), EX, 0, (it, i) => { st.k = i; st.n = 0; plot.resize(); render(); });
    R(root, 'next').addEventListener('click', () => { st.n = Math.min(E().term.length, st.n + 1); render(); });
    R(root, 'all').addEventListener('click', () => { st.n = E().term.length; render(); });
    R(root, 'reset').addEventListener('click', () => { st.n = 0; render(); });
    const sign = (k) => (k % 2 ? '-' : '+');
    function render() {
      const e = E(), n = st.n;
      let s = n ? e.term.slice(0, n).join('').replace(/^\+/, '') : '\\ ?';
      if (n === e.term.length) s += '+C';
      tex(root, 'sum', '\\begin{aligned}&' + e.q + '\\\\&=' + s + '\\end{aligned}');
      let how;
      if (n === 0) how = '左の列は $x^n$ を微分していき、右の列は相手を積分していきます。「次の段」を押すと、左の1段目と右の2段目を斜めの線でかけます。';
      else if (n < e.term.length) how = n + ' 本目の斜めの線：$' + sign(n - 1) + '\\ ' + e.prod[n - 1] + '$。符号は上から $+,\\,-,\\,+,\\cdots$ と交互につけます。';
      else how = '左の列が $0$ になったので終わり。斜めの積を全部足して、積分定数 $C$ をつけたものが答えです。';
      setHTML(R(root, 'how'), how);
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, ctx = g.ctx, e = E(), n = st.n, rows = e.d.length, W = g.w;
      const xs = W * 0.08, xl = W * 0.34, xr = W * 0.78, cw = Math.min(150, W * 0.25), ch = 40;
      const Y = (r) => 52 + r * 54 + ch / 2;
      g.texPx('\\text{符号}', xs, 22, { align: 'center', size: 14, color: c.muted });
      g.texPx('\\class{ul-dif}{g}\\text{：微分していく}', xl, 22, { align: 'center', size: 15, color: c.text });
      g.texPx('\\class{ul-int}{f}\\text{：積分していく}', xr, 22, { align: 'center', size: 15, color: c.text });
      const box = (cx, cy, col, on, cur, dash) => {
        ctx.save();
        ctx.beginPath(); ctx.roundRect(cx - cw / 2, cy - ch / 2, cw, ch, 8);
        ctx.fillStyle = col; ctx.globalAlpha = cur ? 0.22 : on ? 0.1 : 0.03; ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = cur ? 3 : 2; if (dash) ctx.setLineDash([2, 4]); ctx.lineCap = 'round'; ctx.stroke();
        ctx.restore();
      };
      for (let r = 0; r < rows; r++) {
        const cy = Y(r);
        box(xl, cy, c.primary, r < n, r === n - 1, true);
        box(xr, cy, c.accent, r >= 1 && r <= n, r === n && r >= 1);
        if (r <= n || r === 0) g.texPx(e.d[r], xl, cy, { align: 'center', size: 19, color: c.text });
        if (r <= n || r === 0) g.texPx(e.i[r], xr, cy, { align: 'center', size: 19, color: c.text });
        if (r === 0 || r <= n) { /* 表示済み */ }
        if (r < rows - 1) g.texPx(sign(r), xs, cy, { align: 'center', size: 22, color: r < n ? c.text : c.muted });
        if (r > 0) { // 列の中の矢印（微分・積分）
          g.texPx('\\downarrow', xl - cw / 2 - 12, (Y(r - 1) + cy) / 2, { align: 'center', size: 14, color: c.primary });
          g.texPx('\\downarrow', xr + cw / 2 + 12, (Y(r - 1) + cy) / 2, { align: 'center', size: 14, color: c.accent });
        }
      }
      if (W > 420) {
        g.texPx('\\text{微分}', xl - cw / 2 - 26, (Y(0) + Y(1)) / 2, { align: 'right', size: 12, color: c.primary });
        g.texPx('\\text{積分}', xr + cw / 2 + 26, (Y(0) + Y(1)) / 2, { align: 'left', size: 12, color: c.accent });
      }
      // 斜めの線（左の r 段目 → 右の r+1 段目）
      for (let r = 0; r < n; r++) {
        const cur = r === n - 1, x0 = xl + cw / 2 + 4, y0 = Y(r) + 4, x1 = xr - cw / 2 - 4, y1 = Y(r + 1) - 4;
        const col = cur ? c.teal : c.muted;
        ctx.save(); ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = cur ? 3 : 1.8; ctx.globalAlpha = cur ? 1 : 0.7;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        const a = Math.atan2(y1 - y0, x1 - x0);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 12 * Math.cos(a - 0.4), y1 - 12 * Math.sin(a - 0.4)); ctx.lineTo(x1 - 12 * Math.cos(a + 0.4), y1 - 12 * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill();
        ctx.restore();
        g.texPx(sign(r), (x0 + x1) / 2 + 6, (y0 + y1) / 2 - 6, { align: 'left', valign: 'bottom', size: 20, color: col });
      }
    };
    render();
  }
  /* ==========================================================
     5.5(4) 下の面積＋左の面積＝長方形の差
     ========================================================== */
  function initPieces() {
    const root = $id('w-pieces');
    const EX = [
      { tex: 'g=x,\\ F=e^x', f: (x) => x, g: exp, df: () => 1, lo: 0, hi: 2, a: 0.3, b: 1.6,
        ut: '\\int_a^bx\\,e^x\\,dx', lt: '\\int_a^be^x\\cdot1\\,dx', view: { xmin: -0.5, xmax: 8.2, ymin: -0.3, ymax: 2.35 } },
      { tex: 'g=\\log x,\\ F=x', f: log, g: (x) => x, df: (x) => 1 / x, lo: 1, hi: 4, a: 1.3, b: 3.2,
        ut: '\\int_a^b\\log x\\,dx', lt: '\\int_a^bx\\cdot\\frac1x\\,dx', view: { xmin: -0.3, xmax: 4.4, ymin: -0.15, ymax: 1.6 } },
      { tex: 'g=x,\\ F=\\sin x', f: (x) => x, g: sin, df: () => 1, lo: 0, hi: PI / 2, a: 0.3, b: 1.3,
        ut: '\\int_a^bx\\cos x\\,dx', lt: '\\int_a^b\\sin x\\cdot1\\,dx', view: { xmin: -0.12, xmax: 1.2, ymin: -0.12, ymax: 1.75 } },
    ];
    const st = { k: 0, a: EX[0].a, b: EX[0].b };
    const E = () => EX[st.k];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.72, 0.42] }, E().view));
    const ctl = root.querySelector('.controls');
    const sa = slider(ctl, { tex: 'a', min: 0, max: 2, step: 0.01, value: st.a, color: 'muted', aria: 'はじめの x = a' });
    const sb = slider(ctl, { tex: 'b', min: 0, max: 2, step: 0.01, value: st.b, color: 'primary', aria: '終わりの x = b' });
    sa.on((v) => { st.a = Math.min(v, st.b - 0.05); sa.set(st.a); update(); });
    sb.on((v) => { st.b = Math.max(v, st.a + 0.05); sb.set(st.b); update(); });
    const setRange = () => { const e = E(); [sa, sb].forEach((s) => { s.input.min = e.lo; s.input.max = e.hi; }); sa.set(st.a); sb.set(st.b); };
    chipRow(R(root, 'fns'), EX, 0, (it, i) => { st.k = i; st.a = E().a; st.b = E().b; setRange(); plot.setView(E().view); update(); });
    setRange();
    function areas() {
      const e = E(), dg = (x) => D.d1(e.g, x, 1e-6);
      const U = I.integrate((x) => e.f(x) * dg(x), st.a, st.b, 400), Lf = I.integrate((x) => e.df(x) * e.g(x), st.a, st.b, 400);
      return { U, Lf, R: e.f(st.b) * e.g(st.b) - e.f(st.a) * e.g(st.a) };
    }
    function update() {
      const e = E(), A = areas();
      tex(root, 'under', '\\blue{' + e.ut + '=' + fm(A.U, 4) + '}');
      tex(root, 'left', '\\amber{' + e.lt + '=' + fm(A.Lf, 4) + '}');
      tex(root, 'sum', '\\begin{aligned}&\\blue{' + fm(A.U, 4) + '}+\\amber{' + fm(A.Lf, 4) + '}=' + fm(A.U + A.Lf, 4) + '\\\\&F(b)g(b)-F(a)g(a)=' + fm(A.R, 4) + '\\end{aligned}');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, ctx = g.ctx, e = E(), a = st.a, b = st.b, N = 160;
      const P = (x) => [e.g(x), e.f(x)];
      g.grid({ stepX: niceStep(g.xmax - g.xmin, 8), stepY: niceStep(g.ymax - g.ymin, 5), xlabel: 'v=F(x)', ylabel: 'u=g(x)' });
      const poly = (pts, col, al) => {
        ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(g.X(p[0]), g.Y(p[1])) : ctx.moveTo(g.X(p[0]), g.Y(p[1]))));
        ctx.closePath(); ctx.fill(); ctx.restore();
      };
      const curve = []; for (let i = 0; i <= N; i++) curve.push(P(a + (b - a) * i / N));
      const pa = P(a), pb = P(b);
      // 下の面積（青）：曲線と v 軸の間、v = g(a) から g(b)
      poly([[pa[0], 0]].concat(curve, [[pb[0], 0]]), c.primary, 0.28);
      // 左の面積（緑）：曲線と u 軸の間、u = f(a) から f(b)
      poly([[0, pa[1]]].concat(curve, [[0, pb[1]]]), c.amber, 0.32);
      // 小さい長方形（灰色）
      poly([[0, 0], [pa[0], 0], pa, [0, pa[1]]], c.muted, 0.18);
      // 長方形の枠
      g.poly([[0, 0], [pb[0], 0], pb, [0, pb[1]], [0, 0]], { color: c.text, width: 1.5, dash: [5, 4] });
      g.poly([[0, 0], [pa[0], 0], pa, [0, pa[1]], [0, 0]], { color: c.muted, width: 1.5, dash: [3, 3] });
      const full = []; for (let i = 0; i <= N; i++) full.push(P(e.lo + (e.hi - e.lo) * i / N));
      g.poly(full, { color: c.violet, width: 1.5, alpha: 0.45 });
      g.poly(curve, { color: c.violet, width: 3 });
      g.dot(pa[0], pa[1], { r: 5, color: c.violet }); g.dot(pb[0], pb[1], { r: 5, color: c.violet });
      g.tex('x=a', pa[0], pa[1], { dx: 8, dy: 10, size: 13, align: 'left', valign: 'top', color: c.violet, avoid: true });
      g.tex('x=b', pb[0], pb[1], { dx: -6, dy: -8, size: 13, align: 'right', valign: 'bottom', color: c.violet, avoid: true });
      const A = areas();
      if (g.w >= 520) g.texPx('\\blue{\\text{下}}+\\amber{\\text{左}}=\\text{大きい長方形}-\\text{小さい長方形}', g.w - 8, 8, { align: 'right', valign: 'top', size: 13, color: c.text });
      const xm = (a + b) / 2;
      if (A.Lf > 0.05) g.tex('\\amber{' + e.lt + '}', e.g(xm) * 0.45, e.f(xm), { align: 'center', size: 14 });
      if (A.U > 0.05) g.tex('\\blue{' + e.ut + '}', (pa[0] + pb[0]) / 2, Math.max(0.04 * (g.ymax - g.ymin), e.f((a + b) / 2) * 0.35), { align: 'center', size: 14 });
    };
    update();
  }

  /* ==========================================================
     5.5(5) 波を足して y = x を作る（フーリエ級数）
     ========================================================== */
  function initFourier() {
    const root = $id('w-fourier');
    const st = { N: 3 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -3.6, xmax: 3.6, ymin: -4.1, ymax: 4.1, ratio: [0.72, 0.4] });
    const sN = slider(root.querySelector('.controls'), { tex: 'N', min: 1, max: 30, step: 1, value: st.N, color: 'primary', aria: '足す波の数 N' });
    sN.on((v) => { st.N = v; update(); });
    const S = (x) => { let s = 0; for (let n = 1; n <= st.N; n++) s += 2 * (n % 2 ? 1 : -1) * sin(n * x) / n; return s; };
    function update() {
      const N = st.N;
      let t = '2\\left(\\sin x';
      for (let n = 2; n <= Math.min(N, 3); n++) t += (n % 2 ? '+' : '-') + '\\frac{\\sin ' + n + 'x}{' + n + '}';
      if (N > 4) t += '\\pm\\cdots';
      if (N >= 4) t += (N % 2 ? '+' : '-') + '\\frac{\\sin ' + N + 'x}{' + N + '}';
      t += '\\right)';
      tex(root, 'sum', t);
      tex(root, 'val', '\\text{波の和}=' + fm(S(PI / 2), 4) + ',\\quad \\frac{\\pi}{2}=' + fm(PI / 2, 4));
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ step: 1, xlabel: 'x', ylabel: 'y' });
      [-PI, PI].forEach((x) => g.line(x, g.ymin, x, g.ymax, { color: c.muted, width: 1, dash: [4, 4] }));
      g.tex('\\pi', PI, g.ymin, { align: 'left', valign: 'bottom', dx: 4, dy: -4, size: 13, color: c.muted });
      g.tex('-\\pi', -PI, g.ymin, { align: 'right', valign: 'bottom', dx: -4, dy: -4, size: 13, color: c.muted });
      g.line(-PI, -PI, PI, PI, { color: c.muted, width: 5, alpha: 0.35 });
      D.curve(g, S, { x0: -3.6, x1: 3.6, color: c.primary, width: 2.5, n: 900 });
      g.texPx('\\text{太い灰色：}y=x', 8, 8, { align: 'left', valign: 'top', size: 13, color: c.muted });
      g.texPx('\\blue{\\text{波を }' + st.N + '\\text{ 個足したもの}}', g.w - 8, 8, { align: 'right', valign: 'top', size: 13 });
    };
    update();
  }

  /* ==========================================================
     5.5(6) チャレンジ：どちらを微分する？
     ========================================================== */
  const AL = (lines) => '$$\\begin{aligned}' + lines.join('\\\\') + '\\end{aligned}$$';
  // 選択肢：a を積分する側（赤の実線の下線）、b を微分する側（青の点線の下線）
  const OPT = (a, b) => '\\class{ul-int}{' + a + '}\\text{ を積分、}\\class{ul-dif}{' + b + '}\\text{ を微分}';
  const PSTAGES = [
    { name: '三角', q: '\\int x\\sin x\\,dx', f: (x) => x * sin(x), F: (x) => -x * cos(x) + sin(x), a: -6, b: 6, Ft: '-x\\cos x+\\sin x',
      opts: [
        { t: OPT('\\sin x', 'x'), ok: true },
        { t: OPT('x', '\\sin x'), bad: '\\int x\\sin x\\,dx=\\frac{x^2}{2}\\sin x-\\int\\frac{x^2}{2}\\cos x\\,dx', why: '残った積分の $x^2$ は、もとの $x$ より次数が上がってしまった。' },
      ],
      work: '積分する側 $f=\\sin x$（$F=-\\cos x$）、微分する側 $g=x$（$g\'=1$）。' + AL(['\\int x\\sin x\\,dx&=-\\cos x\\cdot x-\\int(-\\cos x)\\cdot1\\,dx', '&=-x\\cos x+\\int\\cos x\\,dx', '&=-x\\cos x+\\sin x+C']),
      hint: '表の $x^n\\sin x$ の行。微分して簡単になるのは $x$（$x\\to1$）。$\\sin x$ は積分しても $-\\cos x$ で形が変わらない。',
      ans: '$\\sin x$ を積分、$x$ を微分。$\\displaystyle\\int x\\sin x\\,dx=-x\\cos x+\\int\\cos x\\,dx=-x\\cos x+\\sin x+C$（$C$ は積分定数）' },
    { name: '対数', q: '\\int x^2\\log x\\,dx', f: (x) => x * x * log(x), F: (x) => x * x * x / 3 * log(x) - x * x * x / 9, a: 0.02, b: 2.2, Ft: '\\frac{x^3}{3}\\log x-\\frac{x^3}{9}',
      opts: [
        { t: OPT('x^2', '\\log x'), ok: true },
        { t: OPT('\\log x', 'x^2'), bad: '\\int x^2\\log x\\,dx=x^2(x\\log x-x)-\\int2x(x\\log x-x)\\,dx', why: '$\\log x$ を積分すると $x\\log x-x$。$\\log x$ が残ったまま、式が長くなった。' },
      ],
      work: '積分する側 $f=x^2$（$F=\\dfrac{x^3}{3}$）、微分する側 $g=\\log x$（$g\'=\\dfrac1x$）。' + AL(['\\int x^2\\log x\\,dx&=\\frac{x^3}{3}\\log x-\\int\\frac{x^3}{3}\\cdot\\frac1x\\,dx', '&=\\frac{x^3}{3}\\log x-\\frac13\\int x^2\\,dx', '&=\\frac{x^3}{3}\\log x-\\frac{x^3}{9}+C']),
      hint: '表の $x^n\\log x$ の行。$\\log x$ は微分すると $\\dfrac1x$ になって $\\log$ が消える（逆関数は微分する側）。今度は $x^2$ が積分する側。',
      ans: '$x^2$ を積分、$\\log x$ を微分。$\\displaystyle\\frac{x^3}{3}\\log x-\\int\\frac{x^2}{3}\\,dx=\\frac{x^3}{3}\\log x-\\frac{x^3}{9}+C$（$C$ は積分定数）' },
    { name: '指数', q: '\\int xe^{3x}\\,dx', f: (x) => x * exp(3 * x), F: (x) => (3 * x - 1) * exp(3 * x) / 9, a: -2.5, b: 0.6, Ft: '\\frac19(3x-1)e^{3x}',
      opts: [
        { t: OPT('e^{3x}', 'x'), ok: true },
        { t: OPT('x', 'e^{3x}'), bad: '\\int xe^{3x}\\,dx=\\frac{x^2}{2}e^{3x}-\\int\\frac{3x^2}{2}e^{3x}\\,dx', why: '残った積分は $x^2e^{3x}$ で、もとの $xe^{3x}$ より難しくなった。' },
      ],
      work: '積分する側 $f=e^{3x}$（$F=\\dfrac13e^{3x}$）、微分する側 $g=x$（$g\'=1$）。' + AL(['\\int xe^{3x}\\,dx&=\\frac{x}{3}e^{3x}-\\int\\frac13e^{3x}\\,dx', '&=\\frac{x}{3}e^{3x}-\\frac19e^{3x}+C', '&=\\frac19(3x-1)e^{3x}+C']),
      hint: '$e^{3x}$ は積分しても $\\dfrac13e^{3x}$ で、形が変わらない。',
      ans: '$e^{3x}$ を積分、$x$ を微分。$\\displaystyle\\frac{x}{3}e^{3x}-\\frac19e^{3x}+C=\\frac19(3x-1)e^{3x}+C$（$C$ は積分定数）' },
    { name: '逆三角', q: '\\int x\\tan^{-1}x\\,dx', f: (x) => x * atan(x), F: (x) => ((x * x + 1) * atan(x) - x) / 2, a: -3, b: 3, Ft: '\\frac12\\bigl\\{(x^2+1)\\tan^{-1}x-x\\bigr\\}',
      opts: [
        { t: OPT('x', '\\tan^{-1}x'), ok: true },
        { t: OPT('\\tan^{-1}x', 'x'), bad: '\\int x\\tan^{-1}x\\,dx=x\\Bigl(x\\tan^{-1}x-\\tfrac12\\log(1+x^2)\\Bigr)-\\int\\Bigl(x\\tan^{-1}x-\\tfrac12\\log(1+x^2)\\Bigr)dx', why: '$\\tan^{-1}x$ の積分（例6）が入って、もとの積分より複雑になった。' },
      ],
      work: '積分する側 $f=x$（$F=\\dfrac{x^2}{2}$）、微分する側 $g=\\tan^{-1}x$（$g\'=\\dfrac{1}{1+x^2}$）。' + AL(['\\int x\\tan^{-1}x\\,dx&=\\frac{x^2}{2}\\tan^{-1}x-\\frac12\\int\\frac{x^2}{1+x^2}\\,dx', '&=\\frac{x^2}{2}\\tan^{-1}x-\\frac12\\int\\left(1-\\frac{1}{1+x^2}\\right)dx', '&=\\frac{x^2}{2}\\tan^{-1}x-\\frac{x}{2}+\\frac12\\tan^{-1}x+C', '&=\\frac12\\bigl\\{(x^2+1)\\tan^{-1}x-x\\bigr\\}+C']),
      hint: '$\\tan^{-1}x$ は微分すると $\\dfrac{1}{1+x^2}$ で、分数（有理関数）になる。2行目は $\\dfrac{x^2}{1+x^2}=1-\\dfrac{1}{1+x^2}$。',
      ans: '$x$ を積分、$\\tan^{-1}x$ を微分。$\\displaystyle\\frac{x^2}{2}\\tan^{-1}x-\\frac12\\int\\left(1-\\frac{1}{1+x^2}\\right)dx=\\frac12\\bigl\\{(x^2+1)\\tan^{-1}x-x\\bigr\\}+C$（$C$ は積分定数）' },
    { name: '2回', q: '\\int x^2\\cos x\\,dx', f: (x) => x * x * cos(x), F: (x) => x * x * sin(x) + 2 * x * cos(x) - 2 * sin(x), a: -6, b: 6, Ft: 'x^2\\sin x+2x\\cos x-2\\sin x',
      opts: [
        { t: OPT('\\cos x', 'x^2'), ok: true },
        { t: OPT('x^2', '\\cos x'), bad: '\\int x^2\\cos x\\,dx=\\frac{x^3}{3}\\cos x+\\int\\frac{x^3}{3}\\sin x\\,dx', why: '残った積分は $x^3$ で、次数が上がってしまった。' },
        { t: OPT('1', 'x^2\\cos x'), bad: '\\int x^2\\cos x\\,dx=x^3\\cos x-\\int x(2x\\cos x-x^2\\sin x)\\,dx', why: '$x^2\\cos x$ を微分すると積の微分で2つの項になり、かえって複雑になった。' },
      ],
      work: '積分する側 $f=\\cos x$（$F=\\sin x$）、微分する側 $g=x^2$（$g\'=2x$）。残りの $\\int2x\\sin x\\,dx$ も同じ選び方（$\\sin x$ を積分、$x$ を微分）でもう一度。' + AL(['\\int x^2\\cos x\\,dx&=x^2\\sin x-\\int2x\\sin x\\,dx', '&=x^2\\sin x-2\\Bigl(-x\\cos x+\\sin x\\Bigr)+C', '&=x^2\\sin x+2x\\cos x-2\\sin x+C']),
      hint: '多項式 $x^2$ を微分する側に。2回微分すれば $x^2\\to2x\\to2$ で消える。瞬間部分積分でも解ける。',
      ans: '$\\cos x$ を積分、$x^2$ を微分（2回使う）。$\\displaystyle x^2\\sin x-\\int2x\\sin x\\,dx=x^2\\sin x+2x\\cos x-2\\sin x+C$（$C$ は積分定数）' },
  ];
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function initGameParts() {
    const root = $id('w-game-parts');
    const plot = new Plot(root.querySelector('canvas'), { ratio: [0.6, 0.32] });
    const st = { done: false, miss: 0 };
    const ctl = root.querySelector('.controls');
    const row = el('div', 'btn-row');
    const bRetry = el('button', 'btn', 'やり直す'), bNext = el('button', 'btn', '次のステージへ →');
    [bRetry, bNext].forEach((b) => { b.type = 'button'; row.append(b); });
    ctl.append(row);
    const note = el('p', 'note-txt', '微分すると簡単になる方を微分する側 g、積分しやすい方を積分する側 f にしよう（相手によって変わる）。');
    note.style.margin = '10px 0 0';
    ctl.append(note);
    const conf = L.game.Confetti(root, plot);
    let S = PSTAGES[0];
    const game = L.game.GameShell(root, { key: '5-5:game',
      stages: PSTAGES.map((G) => ({ name: G.name, text: 'どちらを積分する側 $f$、どちらを微分する側 $g$ にすると、部分積分がうまく進む？', hint: G.hint, answer: G.ans })),
      idle: '選び方を1つ選ぼう',
      onStage(k) { reset(k); typeset(R(root, 'mission')); } });
    const fr = R(root, 'formula'); if (fr) fr.closest('.row').remove();
    function showMiss() { R(root, 'miss').textContent = st.miss + ' 回'; }
    function reset(k) {
      S = PSTAGES[k]; st.done = false; st.miss = 0;
      setTex(R(root, 'q'), S.q);
      const box = R(root, 'opts'); box.innerHTML = '';
      box.style.setProperty('--nopt', S.opts.length);
      shuffle(S.opts).forEach(function (o) {
        const b = el('button', 'chip ta-chip'); b.type = 'button';
        const s = el('span'); b.append(s); setTex(s, o.t);
        b.addEventListener('click', () => pick(b, o));
        box.append(b);
      });
      const wk = R(root, 'work'); wk.hidden = true; wk.innerHTML = ''; wk._v = null;
      bNext.hidden = true;
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i <= 300; i++) { const x = S.a + (S.b - S.a) * i / 300; lo = Math.min(lo, S.f(x), S.F(x), 0); hi = Math.max(hi, S.f(x), S.F(x), 0); }
      const p = (hi - lo) * 0.1, pad = (S.b - S.a) * 0.05;
      plot.setView({ xmin: S.a - pad, xmax: S.b + pad, ymin: lo - p, ymax: hi + p * 2.5 });
      showMiss(); plot.invalidate();
    }
    function pick(b, o) {
      if (st.done) return;
      const wk = R(root, 'work'); wk.hidden = false;
      if (o.ok) {
        st.done = true; b.classList.add('ok');
        R(root, 'opts').querySelectorAll('button').forEach((x) => { x.disabled = true; });
        setHTML(wk, '<div class="pi-work-ttl">計算（うまく進む）</div>' + S.work + '<p class="pi-c">（$C$ は積分定数）</p>');
        const n = st.miss === 0 ? 3 : st.miss === 1 ? 2 : 1;
        game.result('🏁 正解 ' + L.game.starStr(n) + '（まちがい ' + st.miss + ' 回）' + (n < 3 ? '　まちがい 0 で★3！' : ''), 'hit');
        game.award(n);
        if (n === 3) conf.fire(plot.w / 2, plot.h / 3);
        bNext.hidden = game.k >= PSTAGES.length - 1;
      } else {
        st.miss++; b.classList.add('ng'); b.disabled = true;
        setHTML(wk, '<div class="pi-work-ttl pi-bad">この選び方だと…</div>' + AL([o.bad]) + '<p class="pi-c">' + o.why + '</p>');
        game.result('× 計算が簡単にならない。別の選び方を試そう', 'miss');
      }
      showMiss(); plot.invalidate();
    }
    bRetry.addEventListener('click', () => game.setStage(game.k));
    bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, PSTAGES.length - 1)));
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ stepX: niceStep(g.xmax - g.xmin, 8), stepY: niceStep(g.ymax - g.ymin, 5), xlabel: 'x', ylabel: 'y' });
      D.curve(g, S.f, { x0: S.a, x1: S.b, color: c.primary, width: 3 });
      g.texPx('\\blue{y=\\text{積分する関数}}', 8, 8, { align: 'left', valign: 'top', size: 13 });
      if (st.done) {
        D.curve(g, S.F, { x0: S.a, x1: S.b, color: c.violet, width: 3 });
        g.texPx('\\violet{y=' + S.Ft + '}', 8, 30, { align: 'left', valign: 'top', size: 14 });
      }
      conf.draw(g);
    };
    game.setStage(0);
  }

  /* ==========================================================
     確認問題の答えのグラフ
     ========================================================== */
  function initQuizFigs() {
    document.querySelectorAll('#check canvas[data-q]').forEach(function (cv) {
      const plot = new Plot(cv, { xmin: -0.3, xmax: 3.3, ymin: -0.35, ymax: 1.4, height: (w) => clamp(w * 0.5, 170, 240) });
      plot.draw = function (g) {
        const c = g.c, E = Math.E;
        g.grid({ step: 1, stepY: 0.5, xlabel: 'x', ylabel: 'y' });
        I.fill(g, log, 1, E, { alpha: 0.25 });
        D.curve(g, log, { x0: 0.25, x1: 3.3, color: c.primary, width: 3 });
        g.line(E, 0, E, 1, { color: c.muted, width: 1.2, dash: [4, 4] });
        g.tex('e', E, 0, { align: 'center', valign: 'top', dy: 16, size: 14, color: c.muted });
        g.tex('y=\\log x', 3.2, log(3.2), { align: 'right', valign: 'bottom', dy: -8, size: 14, color: c.primary });
        g.texPx('\\int_1^e\\log x\\,dx=1', g.X(1.95), g.Y(0.3), { align: 'center', size: 14, color: c.primary });
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initTable, 'w-table'],
    [initPieces, 'w-pieces'],
    [initFourier, 'w-fourier'],
    [initGameParts, 'w-game-parts'],
    [initQuizFigs, 'check'],
  ]);
})();
