/* 第5章 5.8節 定積分の計算と応用：面積・体積・平均 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff), integral/js/int-common.js (Int)
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff, I = window.Int;
  const { el, num, setTex, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const PI = Math.PI;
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

  /* ----------------------------------------------------------
     回転体を斜めから見た絵
       axis: 'v'（軸が縦・x=0 が下）または 'h'（軸が横・x=0 が左）
       O: x=0 の軸上の点（px）、s: 半径 1 あたりの px、k: 断面の円のつぶれ具合、sx: 軸方向 1 あたりの px（省略すると s）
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

  // 単調な3次補間（PCHIP）。点 xs, ys を通り、値の範囲をはみ出さない
  function pchip(xs, ys) {
    const n = xs.length, h = [], d = [], m = new Array(n);
    for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
    }
    return function (x) {
      let i = 0;
      while (i < n - 2 && x > xs[i + 1]) i++;
      const t = clamp((x - xs[i]) / h[i], 0, 1), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1];
    };
  }

  /* ==========================================================
     5.8(1) 偶関数と奇関数
     ========================================================== */
  function initEvenOdd() {
    const root = $id('w-evenodd');
    const FNS = [
      { tex: 'x^3', f: (x) => x * x * x, F: (x) => x ** 4 / 4, kind: 'odd', ymin: -9, ymax: 9, sy: 3 },
      { tex: 'x^2', f: (x) => x * x, F: (x) => x ** 3 / 3, kind: 'even', ymin: -2, ymax: 9.5, sy: 2 },
      { tex: '\\sin x', f: Math.sin, F: (x) => -Math.cos(x), kind: 'odd', ymin: -1.5, ymax: 1.5, sy: 0.5 },
      { tex: '\\cos x', f: Math.cos, F: Math.sin, kind: 'even', ymin: -1.5, ymax: 1.5, sy: 0.5 },
      { tex: 'x^3+x^2', f: (x) => x ** 3 + x * x, F: (x) => x ** 4 / 4 + x ** 3 / 3, kind: 'mix', ymin: -6, ymax: 12, sy: 3 },
    ];
    const st = { k: 0, a: 1.5 };
    const F = () => FNS[st.k];
    const plot = new Plot(root.querySelector('canvas'), { xmin: -3.4, xmax: 3.4, ymin: -9, ymax: 9, ratio: [0.75, 0.42] });
    const sa = slider(root.querySelector('.controls'), { tex: 'a', min: 0.2, max: 3, step: 0.01, value: st.a, color: 'primary', aria: '積分範囲の a' });
    sa.on((v) => { st.a = v; update(); });
    chipRow(R(root, 'fns'), FNS, 0, (it, i) => { st.k = i; const f = F(); plot.setView({ ymin: f.ymin, ymax: f.ymax }); update(); });
    plot.addHandle({ get x() { return st.a; }, y: 0, get color() { return plot.c ? plot.c.primary : '#36c'; }, r: 7, tex: 'a', ldx: 8, ldy: 16, drag(x) { st.a = clamp(Math.round(x * 100) / 100, 0.2, 3); sa.set(st.a); update(); } });
    function update() {
      const f = F(), a = st.a, l = f.F(0) - f.F(-a), r = f.F(a) - f.F(0);
      const K = { odd: '奇関数：$f(-x)=-f(x)$。原点について対称で、左右の面積が打ち消し合う。',
        even: '偶関数：$f(-x)=f(x)$。$y$ 軸について対称で、左右の面積が等しい。',
        mix: '$x^3$（奇関数）と $x^2$（偶関数）の和。$x^3$ の部分は打ち消し合い、$x^2$ の部分だけが $2$ 倍で残る。' };
      setHTML(R(root, 'kind'), K[f.kind]);
      tex(root, 'left', '\\int_{-a}^{0}f(x)\\,dx=' + fm(l, 4));
      tex(root, 'right', '\\int_{0}^{a}f(x)\\,dx=' + fm(r, 4));
      const tot = l + r;
      let s = '\\int_{-a}^{a}f(x)\\,dx=' + fm(tot, 4);
      if (f.kind === 'odd') s += '=0';
      else if (f.kind === 'even') s += '=2\\times' + fm(r, 4);
      else s += '=2\\int_0^ax^2\\,dx';
      tex(root, 'sum', s);
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, f = F(), a = st.a;
      g.grid({ step: 1, stepY: f.sy, xlabel: 'x', ylabel: 'y' });
      I.fill(g, f.f, -a, a, { alpha: 0.25 });
      I.vline(g, -a, f.f(-a)); I.vline(g, a, f.f(a));
      D.curve(g, f.f, { color: c.primary, width: 3 });
      g.tex('-a', -a, 0, { color: c.primary, size: 14, align: 'center', valign: f.f(-a) < 0 ? 'bottom' : 'top', dy: f.f(-a) < 0 ? -6 : 8 });
      if (f.kind !== 'mix') {
        const l = f.F(0) - f.F(-a), r = f.F(a) - f.F(0), yl = f.f(-a / 2) / 2, yr = f.f(a / 2) / 2;
        g.tex('\\int_{-a}^0=' + fm(l, 2), -a / 2, yl, { color: l >= 0 ? c.primary : c.accent, size: 14, align: 'center', dy: l >= 0 ? -10 : 10 });
        g.tex('\\int_0^a=' + fm(r, 2), a / 2, yr, { color: r >= 0 ? c.primary : c.accent, size: 14, align: 'center', dy: r >= 0 ? -10 : 10 });
      }
      g.texPx('y=' + f.tex, g.w - 10, 8, { color: c.primary, size: 15, align: 'right', valign: 'top' });
    };
    update();
  }

  /* ==========================================================
     5.8(2) 2つの曲線の間の面積
     ========================================================== */
  function initBetween() {
    const root = $id('w-between');
    const EXS = [
      { tex: 'y=\\tfrac3x,\\ y=-x+4', f: (x) => -x + 4, g: (x) => 3 / x, a: 1, b: 3, at: '1', bt: '3', ft: 'y=-x+4', gt: 'y=\\frac3x', S: 4 - 3 * Math.log(3), St: '4-3\\log3',
        diff: () => '(-x+4)-\\tfrac3x', view: { xmin: -0.35, xmax: 5.2, ymin: -0.5, ymax: 4.6 }, sy: 1,
        how: '交点 $x=1,\\ 3$ の間では直線が上。帯の高さ（上 − 下）を $1$ から $3$ まで足す。' },
      { tex: 'y=x^2,\\ y=x+2', f: (x) => x + 2, g: (x) => x * x, a: -1, b: 2, at: '-1', bt: '2', ft: 'y=x+2', gt: 'y=x^2', S: 4.5, St: '\\frac92',
        diff: () => '(x+2)-x^2', view: { xmin: -2.2, xmax: 3, ymin: -0.6, ymax: 5.6 }, sy: 1,
        how: '交点 $x=-1,\\ 2$。$\\dfrac16$ 公式で $\\dfrac16\\cdot3^3=\\dfrac92$。' },
      { tex: 'y=\\sin x,\\ y=\\cos x', f: Math.sin, g: Math.cos, a: PI / 4, b: 5 * PI / 4, at: '\\frac\\pi4', bt: '\\frac{5\\pi}4', ft: 'y=\\sin x', gt: 'y=\\cos x', S: 2 * Math.SQRT2, St: '2\\sqrt2',
        diff: () => '\\sin x-\\cos x', view: { xmin: -0.3, xmax: 4.6, ymin: -1.4, ymax: 1.4 }, sy: 0.5,
        how: '交点 $x=\\dfrac\\pi4,\\ \\dfrac{5\\pi}4$ の間では $\\sin x$ が上。$x$ 軸の下にはみ出ていても「上 − 下」でよい。' },
    ];
    const st = { k: 0, x: 2 };
    const E = () => EXS[st.k];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.78, 0.45] }, E().view));
    chipRow(R(root, 'exs'), EXS, 0, (it, i) => { st.k = i; st.x = (E().a + E().b) / 2; plot.setView(E().view); update(); });
    const setX = (x) => { const e = E(); st.x = clamp(x, e.a + 0.02, e.b - 0.02); update(); };
    plot.addHandle({ get x() { return st.x; }, get y() { return E().f(st.x); }, get color() { return plot.c ? plot.c.accent : '#d33'; }, r: 7, drag(x) { setX(x); } });
    function update() {
      const e = E(), x = st.x, h = e.f(x) - e.g(x);
      tex(root, 'strip', 'f(x)-g(x)=' + e.diff() + '=' + fm(h, 3) + '\\quad(x=' + fm(x, 2) + ')');
      tex(root, 'area', 'S=\\int_{' + e.at + '}^{' + e.bt + '}\\{' + e.diff() + '\\}\\,dx=' + e.St + '\\approx' + fm(e.S, 4));
      setHTML(R(root, 'how'), e.how);
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, e = E(), x = st.x, w = (e.b - e.a) / 40;
      g.grid({ step: 1, stepY: e.sy, xlabel: 'x', ylabel: 'y' });
      I.fill(g, e.f, e.a, e.b, { lower: e.g, alpha: 0.22 });
      // 赤い帯
      const ctx = g.ctx, x0 = x - w / 2, x1 = x + w / 2;
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = c.accent;
      ctx.fillRect(g.X(x0), g.Y(e.f(x)), g.X(x1) - g.X(x0), g.Y(e.g(x)) - g.Y(e.f(x)));
      ctx.globalAlpha = 1; ctx.strokeStyle = c.accent; ctx.lineWidth = 1.5;
      ctx.strokeRect(g.X(x0), g.Y(e.f(x)), g.X(x1) - g.X(x0), g.Y(e.g(x)) - g.Y(e.f(x)));
      ctx.restore();
      D.curve(g, e.g, { color: c.teal, width: 3, x0: st.k === 0 ? 0.6 : g.xmin });
      D.curve(g, e.f, { color: c.primary, width: 3 });
      [e.a, e.b].forEach((t) => { I.vline(g, t, e.f(t)); g.dot(t, e.f(t), { r: 4.5, color: c.text }); });
      g.tex('\\red{dx}', x, e.g(x), { size: 13, align: 'center', valign: 'top', dy: 6 });
      // 塗った部分が何の面積か（引き出し線）
      const mx = st.k === 2 ? 2.2 : (e.a + e.b) / 2 + (st.k === 0 ? 0.35 : -0.2), my = (e.f(mx) + e.g(mx)) / 2, left = st.k >= 1;
      const tx = left ? 8 : g.w - 8, ty = st.k === 2 ? g.h * 0.8 : 10;
      g.line(mx, my, g.ix(tx + (left ? 120 : -120)), g.iy(ty + 18), { color: c.muted, width: 1.2 });
      g.dot(mx, my, { r: 3.5, color: c.text, stroke: false });
      g.texPx('\\text{面積}=\\int_{' + e.at + '}^{' + e.bt + '}\\{' + e.diff() + '\\}dx=' + fm(e.S, 3), tx, ty, { align: left ? 'left' : 'right', valign: 'top', size: 14, color: c.text });
      const lab = st.k === 2 ? { fx: 2.6, gx: 3.6 } : st.k === 1 ? { fx: 2.5, gx: -1.75 } : { fx: 0.7, gx: 4.4 };
      g.tex(e.ft, lab.fx, e.f(lab.fx), { color: c.primary, size: 15, align: 'center', dy: -16, avoid: true });
      g.tex(e.gt, lab.gx, e.g(lab.gx), { color: c.teal, size: 15, align: 'center', dy: st.k === 0 ? -18 : 16, avoid: true });
    };
    update();
  }

  /* ==========================================================
     5.8(3) 曲線を回転させて立体を作る
     ========================================================== */
  function initSolid() {
    const root = $id('w-solid');
    const XS = [0, 2, 4, 6, 8, 10];
    const PRE = [
      { tex: '\\text{円柱}', ys: [3, 3, 3, 3, 3, 3], chk: '円柱：$\\pi r^2h=\\pi\\cdot3^2\\cdot10=90\\pi\\approx282.7$。積分と一致。' },
      { tex: '\\text{円錐}', ys: [0, 0.8, 1.6, 2.4, 3.2, 4], chk: '円錐：$\\dfrac13\\pi r^2h=\\dfrac13\\pi\\cdot4^2\\cdot10=\\dfrac{160}3\\pi\\approx167.6$。積分と一致。' },
      { tex: '\\text{ワイングラス}', ys: [0.25, 2.3, 3.2, 3.55, 3.45, 3.05], chk: '' },
      { tex: '\\text{壺}', ys: [2.2, 3.8, 4.2, 3.1, 1.5, 2.2], chk: '' },
      { tex: '\\text{ひょうたん}', ys: [1.2, 3, 1.4, 2.5, 1.5, 0.6], chk: '' },
    ];
    const VIEWS = [{ tex: '\\text{横から（}x\\text{ 軸が横）}', v: 'h' }, { tex: '\\text{立てる（グラスの形）}', v: 'v' }];
    const st = { ys: PRE[2].ys.slice(), pre: 2, view: 'h', xs: 6 };
    let f = pchip(XS, st.ys);
    const cvs = root.querySelectorAll('canvas');
    const VIEW = { xmin: -0.9, xmax: 10.9, ymin: -5.8, ymax: 5.8 };
    const p2 = new Plot(cvs[0], Object.assign({ ratio: [0.8, 0.46] }, VIEW));
    const p3 = new Plot(cvs[1], Object.assign({ ratio: [0.8, 0.5] }, VIEW));
    const btnPre = chipRow(R(root, 'presets'), PRE, st.pre, (it, i) => { st.pre = i; st.ys = it.ys.slice(); update(); });
    chipRow(R(root, 'views'), VIEWS, 0, (it) => { st.view = it.v; update(); });
    XS.forEach(function (x0, i) {
      p2.addHandle({ x: x0, get y() { return st.ys[i]; }, get color() { return p2.c ? p2.c.primary : '#36c'; }, r: 7,
        drag(x, y) { st.ys[i] = clamp(Math.round(y * 20) / 20, 0, 5); if (st.pre >= 0) { st.pre = -1; btnPre.forEach((b) => b.setAttribute('aria-pressed', 'false')); } update(); } });
    });
    p2.addHandle({ get x() { return st.xs; }, y: 0, get color() { return p2.c ? p2.c.accent : '#d33'; }, r: 6, drag(x) { st.xs = clamp(Math.round(x * 20) / 20, 0, 10); update(); } });
    function update() {
      f = pchip(XS, st.ys);
      const V = PI * I.integrate((x) => f(x) * f(x), 0, 10, 400), r = f(st.xs);
      tex(root, 'area', 'A(' + fm(st.xs, 2) + ')=\\pi f(x)^2=\\pi\\times' + fm(r, 2) + '^2=' + fm(PI * r * r, 2) + '\\ \\text{cm}^2');
      tex(root, 'vol', 'V=\\pi\\int_0^{10}f(x)^2\\,dx=' + fm(V, 1) + '\\ \\text{cm}^3');
      setHTML(R(root, 'check'), st.pre >= 0 && PRE[st.pre].chk ? PRE[st.pre].chk : '自由な形には体積の「公式」はありませんが、定積分なら計算できます（ここではコンピュータで数値計算）。');
      setHTML(R(root, 'cap3d'), st.view === 'h' ? '回転してできる立体（$x$ 軸のまわりに回転）' : '回転してできる立体（$x$ 軸を上向きに立てた図）');
      p2.invalidate(); p3.invalidate();
    }
    p2.draw = function (g) {
      const c = g.c;
      g.grid({ step: 1, xlabel: 'x', ylabel: 'y' });
      I.fill(g, f, 0, 10, { lower: (x) => -f(x), alpha: 0.12 });
      D.curve(g, (x) => -f(x), { x0: 0, x1: 10, color: c.primary, width: 1.5, dash: [5, 5] });
      D.curve(g, f, { x0: 0, x1: 10, color: c.primary, width: 3 });
      const r = f(st.xs);
      g.line(st.xs, -r, st.xs, r, { color: c.accent, width: 2.5 });
      g.tex('y=f(x)', 9, f(9), { color: c.primary, size: 14, align: 'center', dy: f(9) > 1.2 ? 18 : -18 });
    };
    p3.draw = function (g) {
      const c = g.c;
      let M;
      if (st.view === 'h') M = solidMap('h', [g.X(0), g.Y(0)], g.h / (g.ymax - g.ymin), 0.32, g.pxPerX);
      else {
        let rm = 0; for (let i = 0; i <= 50; i++) rm = Math.max(rm, f(i / 5));
        const s = Math.min((g.h - 30) / (10 + 0.32 * (rm + f(0)) * 2), (g.w - 40) / (2 * Math.max(rm, 3)));
        M = solidMap('v', [g.w / 2, g.h - 12 - 0.32 * s * f(0)], s, 0.32);
      }
      if (st.view === 'h') g.line(g.xmin, 0, g.xmax, 0, { color: c.muted, width: 1, dash: [6, 5] });
      drawSolid(g, M, f, 0, 10, { color: c.primary, alpha: 0.3, rings: 10, cap0: 'half', cap1: 'full' });
      // 赤い断面
      const r = f(st.xs), p = M.c(st.xs), ctx = g.ctx;
      if (r > 0.02) {
        ctx.save(); ctx.fillStyle = c.accent; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(p[0], p[1], M.rx(r), M.ry(r), 0, 0, 2 * PI); ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = c.accent; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      }
      const q = M.side(st.xs, r, 1);
      g.texPx('\\red{A(x)=\\pi f(x)^2}', q[0] + (M.v ? 10 : 0), q[1] - (M.v ? 0 : 10), { size: 13, align: M.v ? 'left' : 'center', valign: M.v ? 'middle' : 'bottom' });
    };
    update();
  }

  /* ==========================================================
     5.8(4) 面積をならすと平均値
     ========================================================== */
  function initMean() {
    const root = $id('w-mean');
    const FNS = [
      { tex: 'x^2', f: (x) => x * x, a: 0, b: 3, m: 3, mt: '3', S: 9, St: '9', view: { xmin: -0.4, xmax: 3.5, ymin: -0.8, ymax: 10 }, sx: 1, sy: 2, xl: 'x', yl: 'y' },
      { tex: '\\sin x', f: Math.sin, a: 0, b: PI, m: 2 / PI, mt: '\\frac2\\pi', S: 2, St: '2', view: { xmin: -0.3, xmax: 3.6, ymin: -0.15, ymax: 1.25 }, sx: 1, sy: 0.25, xl: 'x', yl: 'y' },
      { tex: 'v=10t', f: (t) => 10 * t, a: 0, b: 3, m: 15, mt: '15', S: 45, St: '45', view: { xmin: -0.4, xmax: 3.5, ymin: -2.5, ymax: 34 }, sx: 1, sy: 5, xl: 't\\ (秒)', yl: 'v\\ (\\mathrm{m}/秒)' },
      { tex: '\\sqrt x', f: Math.sqrt, a: 0, b: 4, m: 4 / 3, mt: '\\frac43', S: 16 / 3, St: '\\frac{16}3', view: { xmin: -0.4, xmax: 4.6, ymin: -0.2, ymax: 2.4 }, sx: 1, sy: 0.5, xl: 'x', yl: 'y' },
      { tex: 'e^x', f: Math.exp, a: 0, b: 1, m: Math.E - 1, mt: 'e-1', S: Math.E - 1, St: 'e-1', view: { xmin: -0.15, xmax: 1.25, ymin: -0.25, ymax: 3 }, sx: 0.25, sy: 0.5, xl: 'x', yl: 'y' },
    ];
    const st = { k: 0, s: 0, play: false };
    const F = () => FNS[st.k];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.75, 0.42] }, F().view));
    const ss = slider(root.querySelector('.controls'), { tex: '\\text{ならす}', min: 0, max: 1, step: 0.01, value: 0, color: 'accent', aria: 'ならす割合', fmt: (v) => Math.round(v * 100) + '%' });
    ss.row.style.gridTemplateColumns = '64px minmax(0,1fr) 48px';
    ss.on((v) => { st.play = false; show(); st.s = v; update(); });
    chipRow(R(root, 'fns'), FNS, 0, (it, i) => { st.k = i; st.s = 0; ss.set(0); plot.setView(F().view); update(); });
    const bP = R(root, 'play');
    const show = () => { bP.textContent = st.play ? '⏸ 止める' : '▶ ならす'; };
    const anim = L.animate(root, function (dt) {
      if (!st.play) return false;
      st.s = Math.min(1, st.s + dt / 1.8); ss.set(st.s); update();
      if (st.s >= 1) { st.play = false; show(); }
      return st.play;
    });
    bP.addEventListener('click', () => { st.play = !st.play; if (st.play && st.s >= 1) st.s = 0; show(); if (st.play) anim.kick(); });
    function update() {
      const f = F();
      tex(root, 'area', '\\int_{' + f.a + '}^{' + (st.k === 1 ? '\\pi' : f.b) + '}' + (st.k === 2 ? '10t\\,dt' : f.tex + '\\,dx') + '=' + f.St);
      tex(root, 'mean', '\\overline{f}=\\frac{' + f.St + '}{' + (st.k === 1 ? '\\pi' : f.b - f.a) + '}=' + f.mt + (/^\d+$/.test(f.mt) ? '' : '\\approx' + fm(f.m, 3)));
      setHTML(R(root, 'how'), st.k === 2
        ? '落下の速度 $v=10t$ の平均は $15$ m/秒。4.1節の平均の速さ $\\dfrac{45-0}{3-0}=15$ と同じ。'
        : 'グラフの高いところを削って低いところを埋めると、高さ $\\overline f$ の長方形になる。面積は変わらない。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, f = F(), s = st.s, h = (x) => (1 - s) * f.f(x) + s * f.m;
      g.grid({ step: f.sx, stepY: f.sy, xlabel: f.xl, ylabel: f.yl });
      I.fill(g, h, f.a, f.b, { alpha: 0.22 });
      D.curve(g, f.f, { x0: f.a, x1: f.b, color: c.primary, width: s > 0 ? 1.5 : 3, dash: s > 0 ? [5, 5] : null });
      if (s > 0) D.curve(g, h, { x0: f.a, x1: f.b, color: c.primary, width: 3 });
      const ctx = g.ctx;
      ctx.save(); ctx.strokeStyle = c.accent; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.strokeRect(g.X(f.a), g.Y(f.m), g.X(f.b) - g.X(f.a), g.Y(0) - g.Y(f.m)); ctx.restore();
      g.tex('\\overline{f}=' + f.mt, f.b, f.m, { color: c.accent, size: 14, align: 'left', dx: 6, dy: 0 });
      g.texPx(st.k === 2 ? 'v=10t' : 'y=' + f.tex, g.w - 10, 8, { color: c.primary, size: 15, align: 'right', valign: 'top' });
    };
    update();
  }

  /* ==========================================================
     5.8(5) チャレンジ：ワイングラスを作れ（200 cm³）
       高さ x のところの内側の半径が f(x)。容量 V = π∫_0^h f(x)^2 dx
     ========================================================== */
  const TARGET = 200, TOL = 3;
  const GLASS = [
    { name: '円柱のコップ', par: 'h', min: 3, max: 12, step: 0.01, x0: 5, ans: 200 / (9 * PI), stem: false,
      f: () => () => 3, rim: (p) => p, judgeH: (p) => p, vol: (p, x) => 9 * PI * x,
      fTex: () => 'f(x)=3', VTex: (p) => '\\pi\\int_0^{' + num(p, 2) + '}3^2\\,dx',
      text: '内側の半径が $3$ cm の円柱のコップ。高さ $\\red{h}$ を何 cm にすると、ちょうど $200\\ \\text{cm}^3$ 入る？',
      hint: '$f(x)=3$ なので $V=\\pi\\displaystyle\\int_0^h3^2\\,dx=9\\pi h$。$9\\pi h=200$ を解く（$\\pi\\approx3.14$）。',
      answer: '<b>$h=\\dfrac{200}{9\\pi}\\approx7.07$ cm</b>。$V=\\pi\\displaystyle\\int_0^h9\\,dx=9\\pi h=200$ より。' },
    { name: '円錐のグラス', par: 'h', min: 4, max: 12, step: 0.01, x0: 6, ans: Math.cbrt(2400 / PI), stem: true,
      f: () => (x) => x / 2, rim: (p) => p, judgeH: (p) => p, vol: (p, x) => PI * x ** 3 / 12,
      fTex: () => 'f(x)=\\frac x2', VTex: (p) => '\\pi\\int_0^{' + num(p, 2) + '}\\left(\\frac x2\\right)^2dx',
      text: 'カクテルグラスのような円錐のグラス。底から高さ $x$ のところの半径が $f(x)=\\dfrac x2$。高さ $\\red{h}$ を何 cm にすると $200\\ \\text{cm}^3$？',
      hint: '$V=\\pi\\displaystyle\\int_0^h\\frac{x^2}4\\,dx=\\frac{\\pi h^3}{12}$。$h^3=\\dfrac{2400}{\\pi}\\approx764$。$9^3=729$、$10^3=1000$ だから…',
      answer: '<b>$h=\\sqrt[3]{\\dfrac{2400}{\\pi}}\\approx9.14$ cm</b>。$V=\\pi\\displaystyle\\int_0^h\\frac{x^2}4\\,dx=\\pi\\Bigl[\\frac{x^3}{12}\\Bigr]_0^h=\\frac{\\pi h^3}{12}=200$ より。' },
    { name: '放物線のグラス', par: 'a', min: 0.5, max: 4, step: 0.01, x0: 3, ans: 200 / (32 * PI), stem: true,
      f: (p) => (x) => Math.sqrt(p * x), rim: () => 8, judgeH: () => 8, vol: (p, x) => PI * p * x * x / 2,
      fTex: (p) => 'f(x)=\\sqrt{' + num(p, 2) + 'x}', VTex: (p) => '\\pi\\int_0^{8}' + num(p, 2) + 'x\\,dx',
      text: '高さ $8$ cm のワイングラス。内側は放物線を回転した形で、半径は $f(x)=\\sqrt{\\red{a}x}$。$\\red{a}$ をいくつにすると $200\\ \\text{cm}^3$？',
      hint: '$f(x)^2=ax$ なので $V=\\pi\\displaystyle\\int_0^8ax\\,dx=\\pi a\\Bigl[\\frac{x^2}2\\Bigr]_0^8=32\\pi a$。',
      answer: '<b>$a=\\dfrac{200}{32\\pi}=\\dfrac{25}{4\\pi}\\approx1.99$</b>。$V=32\\pi a=200$ より。（断面の曲線は $x=\\dfrac{y^2}{a}$：放物線）' },
    { name: '目盛りの線', par: 'c', min: 2, max: 10, step: 0.01, x0: 5, ans: Math.sqrt(200 / PI), stem: true,
      f: () => (x) => Math.sqrt(2 * x), rim: () => 10, judgeH: (p) => p, vol: (p, x) => PI * x * x,
      fTex: () => 'f(x)=\\sqrt{2x}', VTex: (p) => '\\pi\\int_0^{' + num(p, 2) + '}2x\\,dx',
      text: '半径 $f(x)=\\sqrt{2x}$、高さ $10$ cm のグラス（容量 $100\\pi\\approx314\\ \\text{cm}^3$）。$200\\ \\text{cm}^3$ の目盛りの線を、底から何 cm の高さ $\\red{c}$ に引く？',
      hint: '底から高さ $c$ までの体積は $\\pi\\displaystyle\\int_0^c2x\\,dx=\\pi c^2$。半分の高さ $5$ cm では $25\\pi\\approx79$ しか入らない。',
      answer: '<b>$c=\\sqrt{\\dfrac{200}{\\pi}}\\approx7.98$ cm</b>。$\\pi\\displaystyle\\int_0^c2x\\,dx=\\pi c^2=200$ より。容量 $314$ の $\\frac{200}{314}\\approx64\\%$ なのに、高さは $80\\%$ のところ。' },
    { name: '半球のグラス', par: 'R', min: 2, max: 7, step: 0.01, x0: 3.5, ans: Math.cbrt(300 / PI), stem: true,
      f: (p) => (x) => Math.sqrt(Math.max(0, p * p - (p - x) * (p - x))), rim: (p) => p, judgeH: (p) => p, vol: (p, x) => PI * (p * x * x - x ** 3 / 3),
      fTex: (p) => 'f(x)=\\sqrt{' + num(p, 2) + '^2-(' + num(p, 2) + '-x)^2}', VTex: (p) => '\\pi\\int_0^{' + num(p, 2) + '}(2Rx-x^2)\\,dx',
      text: '内側が半径 $\\red{R}$ の半球（おわん形）のグラス。半径 $\\red{R}$ を何 cm にすると $200\\ \\text{cm}^3$？',
      hint: '球の中心が高さ $R$ にあるので、半径は $f(x)=\\sqrt{R^2-(R-x)^2}$、$f(x)^2=2Rx-x^2$。$\\pi\\displaystyle\\int_0^R(2Rx-x^2)\\,dx$ を計算（半球＝球の半分）。',
      answer: '<b>$R=\\sqrt[3]{\\dfrac{300}{\\pi}}\\approx4.57$ cm</b>。$\\pi\\displaystyle\\int_0^R(2Rx-x^2)\\,dx=\\pi\\Bigl[Rx^2-\\frac{x^3}3\\Bigr]_0^R=\\frac23\\pi R^3=200$ より $R^3=\\dfrac{300}\\pi$。' },
  ];
  function initGameGlass() {
    const root = $id('w-game-glass');
    const plot = new Plot(root.querySelector('canvas'), { xmin: 0, xmax: 1, ymin: 0, ymax: 1, ratio: [0.95, 0.52] });
    const st = { p: 5, run: false, Vp: 0, tries: [], last: null };
    let game = null;
    const S = () => GLASS[game ? game.k : 0];
    const ctl = root.querySelector('.controls');
    const sp = slider(ctl, { tex: 'h', min: 3, max: 12, step: 0.01, value: 5, color: 'accent', aria: '決める値' });
    sp.on((v) => { if (game.done || st.run) return; st.p = v; st.last = null; game.formula(); plot.invalidate(); });
    const B = L.game.gameButtons(ctl, '▶ 注ぐ');
    const conf = L.game.Confetti(root, plot);
    // 注いだ体積 Vp のときの水面の高さ
    function level(s, p, Vp) {
      const top = s.rim(p);
      if (s.vol(p, top) <= Vp) return top;
      let lo = 0, hi = top;
      for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (s.vol(p, m) < Vp) lo = m; else hi = m; }
      return lo;
    }
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.Vp = Math.min(TARGET, st.Vp + dt * TARGET / 2.2);
      plot.invalidate();
      if (st.Vp >= TARGET) { st.run = false; judge(); return false; }
      return true;
    });
    game = L.game.GameShell(root, { key: '5-8:game', stages: GLASS, idle: 'スライダーで決めて「▶ 注ぐ」を押そう',
      formula: function () {
        const s = S(), p = st.p, V = st.last;
        return '\\begin{aligned}&' + s.fTex(p) + '\\ \\ (\\red{' + s.par + '}=' + num(p, 2) + ')\\\\&V=' + s.VTex(p) + '=' + (V == null ? '?' : fm(V, 1) + '\\ \\text{cm}^3') + '\\end{aligned}';
      },
      onStage(k, s) {
        st.tries = []; st.p = s.x0; st.run = false; st.Vp = 0; st.last = null;
        sp.input.min = s.min; sp.input.max = s.max; sp.input.step = s.step; sp.input.disabled = false; sp.set(s.x0);
        setTex(sp.row.querySelector('.ctrl-label'), '\\red{' + s.par + '}');
        B.bMain.disabled = false; B.bNext.hidden = true;
        typeset(R(root, 'mission'));
        plot.invalidate();
      } });
    function judge() {
      const s = S(), p = st.p, V = s.vol(p, s.judgeH(p)), hit = Math.abs(V - TARGET) <= TOL + 1e-9;
      st.last = V;
      game.used++; game.renderThrows();
      st.tries.push({ V, hit });
      if (hit) {
        const n = 4 - game.used; game.award(n); game.done = true; sp.input.disabled = true;
        game.result('🎉 ぴったり ' + L.game.starStr(n) + '（' + game.used + ' 回目）　' + (game.k === 3 ? '線までの体積' : '容量') + ' $' + fm(V, 1) + '\\ \\text{cm}^3$', 'hit');
        B.bMain.disabled = true; B.bNext.hidden = game.k >= GLASS.length - 1;
        conf.fire(plot.w / 2, plot.h * 0.3);
      } else {
        let msg;
        if (game.k === 3) msg = '✗ ' + (V < TARGET ? 'ジュースが線より上まで来た' : 'ジュースが線まで届かない') + '：線までの体積は $' + fm(V, 1) + '\\ \\text{cm}^3$。';
        else msg = '✗ ' + (V < TARGET ? 'あふれた！容量が小さい' : '縁まで届かない。容量が大きい') + '：容量は $' + fm(V, 1) + '\\ \\text{cm}^3$。';
        msg += '回転体の体積を計算し直そう。';
        if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; sp.input.disabled = true; }
        game.result(msg, 'miss');
      }
      game.formula();
      plot.invalidate();
    }
    B.bMain.addEventListener('click', function () {
      if (game.done || st.run || game.used >= 3) return;
      st.run = true; st.Vp = 0; st.last = null; game.formula(); anim.kick();
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, GLASS.length - 1)));
    plot.draw = function (g) {
      const c = g.c, ctx = g.ctx, s = S(), p = st.p, f = s.f(p), top = s.rim(p);
      const s0 = Math.min((g.h - 28) / 17.5, (g.w - 70) / 16), k = 0.3;
      const baseY = g.h - 14 - (s.stem ? 3.6 : 0.2) * s0;
      const cx = g.w / 2 + 18;
      const M = solidMap('v', [cx, baseY], s0, k);
      // 目盛り（左）
      const rx = cx - 8.2 * s0;
      ctx.save(); ctx.strokeStyle = c.muted; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(rx, baseY); ctx.lineTo(rx, baseY - 13 * s0); ctx.stroke();
      for (let y = 0; y <= 13; y++) { ctx.beginPath(); ctx.moveTo(rx, baseY - y * s0); ctx.lineTo(rx + (y % 2 ? 4 : 8), baseY - y * s0); ctx.stroke(); }
      ctx.restore();
      for (let y = 0; y <= 12; y += 2) g.texPx(String(y), rx - 4, baseY - y * s0, { align: 'right', size: 11, color: c.muted });
      g.texPx('\\text{cm}', rx - 4, baseY - 13 * s0, { align: 'right', size: 11, color: c.muted });
      // 脚
      if (s.stem) {
        ctx.save(); ctx.fillStyle = c.muted; ctx.globalAlpha = 0.35;
        ctx.fillRect(cx - 0.18 * s0, baseY, 0.36 * s0, 3.4 * s0);
        ctx.beginPath(); ctx.ellipse(cx, baseY + 3.5 * s0, 3 * s0, 3 * s0 * k, 0, 0, 2 * PI); ctx.fill();
        ctx.globalAlpha = 0.8; ctx.strokeStyle = c.muted; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
      }
      // グラスの本体（うすい灰色）
      drawSolid(g, M, f, 0, top, { color: c.muted, alpha: 0.12, rings: 0, line: c.muted, width: 1.6, cap0: s.stem ? 'none' : 'half', cap1: 'full', shine: true });
      // ジュース
      const showV = st.run ? st.Vp : (st.tries.length ? TARGET : 0);
      if (showV > 0) {
        const Lv = level(s, p, showV);
        drawSolid(g, M, f, 0, Lv, { color: c.primary, alpha: 0.5, rings: 0, width: 1.2, cap0: 'none', cap1: 'full', capFill: c.bg, shine: true });
        const rL = f(Lv), pL = M.c(Lv);
        if (rL > 0.02) { ctx.save(); ctx.fillStyle = c.primary; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(pL[0], pL[1], M.rx(rL), M.ry(rL), 0, 0, 2 * PI); ctx.fill(); ctx.restore(); }
        // あふれた分
        const cap = s.vol(p, top);
        if (game && game.k !== 3 && showV > cap + TOL) {
          const q = M.side(top, f(top), 1), yb = baseY + (s.stem ? 3.5 * s0 : 0);
          ctx.save(); ctx.strokeStyle = c.primary; ctx.globalAlpha = 0.6; ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.quadraticCurveTo(q[0] + 14, q[1] + 10, q[0] + 16, yb); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(q[0] + 22, yb + 2, 6 + (showV - cap) / 4, 3, 0, 0, 2 * PI); ctx.fillStyle = c.primary; ctx.fill();
          ctx.restore();
          g.texPx('\\text{あふれた!}', q[0] + 26, q[1] + 4, { align: 'left', size: 13, color: c.accent });
        }
      }
      // 目盛りの線（ステージ4）／縁の高さ
      const markH = game && game.k === 3 ? p : top;
      const rm = f(markH);
      if (game && game.k === 3) {
        ctx.save(); ctx.strokeStyle = c.amber; ctx.lineWidth = 2.5; ellipseHalf(ctx, M, markH, rm, true); ctx.stroke();
        ctx.globalAlpha = 0.5; ctx.setLineDash([4, 4]); ellipseHalf(ctx, M, markH, rm, false); ctx.stroke(); ctx.restore();
        const q = M.side(markH, rm, 1);
        g.texPx('\\amber{c=' + num(p, 2) + '}', q[0] + 8, q[1], { align: 'left', size: 13 });
      } else {
        const q = M.side(top, rm, 1);
        g.texPx('\\red{' + s.par + '=' + num(p, 2) + '}', q[0] + 8, q[1] - 10, { align: 'left', size: 13, valign: 'bottom' });
      }
      ctx.save(); ctx.strokeStyle = c.accent; ctx.globalAlpha = 0.5; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(rx, baseY - markH * s0); ctx.lineTo(M.side(markH, rm, -1)[0], baseY - markH * s0); ctx.stroke(); ctx.restore();
      g.texPx('\\text{注いだ量 }' + Math.round(showV) + '\\ \\text{cm}^3', g.w - 8, 8, { align: 'right', valign: 'top', size: 13, color: c.primary });
      conf.draw(g);
    };
    game.setStage(0);
  }

  /* ==========================================================
     確認問題の答えのグラフ
     ========================================================== */
  function initQuizFigs() {
    document.querySelectorAll('#check canvas[data-q]').forEach(function (cv) {
      const q = cv.dataset.q;
      const V = q === '2' ? { xmin: -0.4, xmax: 2.4, ymin: -0.4, ymax: 3.3 } : { xmin: -0.6, xmax: 2.6, ymin: -0.5, ymax: 4.8 };
      const plot = new Plot(cv, Object.assign({ height: (w) => clamp(w * 0.55, 170, 260) }, V));
      plot.draw = function (g) {
        const c = g.c;
        if (q === '2') {
          const f = (x) => Math.abs(x * x - 1);
          g.grid({ step: 1, stepY: 1, xlabel: 'x', ylabel: 'y' });
          I.fill(g, f, 0, 2, { alpha: 0.25 });
          D.curve(g, f, { x0: -0.3, x1: 2.1, color: c.primary, width: 3 });
          g.tex('\\int_0^1(1-x^2)dx=\\frac23', 0.05, 1.5, { color: c.text, size: 13, align: 'left' });
          g.line(0.4, 0.4, 0.3, 1.35, { color: c.muted, width: 1 });
          g.tex('\\int_1^2(x^2-1)dx=\\frac43', 1.15, 2.4, { color: c.text, size: 13, align: 'right' });
          g.line(1.6, 0.6, 1.1, 2.25, { color: c.muted, width: 1 });
          g.tex('y=|x^2-1|', 2.05, 3.1, { color: c.primary, size: 14, align: 'right', dx: -12 });
        } else {
          g.grid({ step: 1, stepY: 1, xlabel: 'x', ylabel: 'y' });
          I.fill(g, (x) => 2 * x, 0, 2, { lower: (x) => x * x, alpha: 0.25 });
          D.curve(g, (x) => x * x, { color: c.teal, width: 3 });
          D.curve(g, (x) => 2 * x, { color: c.primary, width: 3 });
          g.tex('y=2x', 1.2, 2.4, { color: c.primary, size: 14, align: 'right', dx: -8, dy: -6 });
          g.tex('y=x^2', 2.2, 3.1, { color: c.teal, size: 14, align: 'left', dx: 4 });
          g.tex('\\int_0^2(2x-x^2)dx=\\frac43', -0.5, 3.6, { color: c.text, size: 13, align: 'left' });
          g.line(1, 1.5, 0.4, 3.35, { color: c.muted, width: 1 });
        }
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initEvenOdd, 'w-evenodd'],
    [initBetween, 'w-between'],
    [initSolid, 'w-solid'],
    [initMean, 'w-mean'],
    [initGameGlass, 'w-game-glass'],
    [initQuizFigs, 'check'],
  ]);
})();
