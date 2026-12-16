/* 第6章 6.1節 微分方程式とは — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff), ode/js/ode-common.js (Ode)
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff, O = window.Ode;
  const { el, num, setTex, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 3 : d);
  const E = Math.exp;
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
  // 係数つきの項を TeX に（"+ 3t" など）。first なら先頭の + をつけない
  function term(v, body, first) {
    if (Math.abs(v) < 1e-12) return '';
    const s = Math.abs(v) === 1 && body ? '' : num(Math.abs(v), 2);
    return (v < 0 ? (first ? '-' : '-') : (first ? '' : '+')) + s + body;
  }

  /* ==========================================================
     6.1(1) 同じルール y''=-10、違うはじめの状態
     ========================================================== */
  function initThrow() {
    const root = $id('w-throw');
    const st = { h0: 0, v0: 15, t: 0, run: false, hist: [] };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.75, xmax: 6.2, ymin: -5, ymax: 54, ratio: [0.85, 0.5] });
    const ctl = root.querySelector('.controls');
    const sh = slider(ctl, { tex: '\\red{y_0}', min: 0, max: 30, step: 1, value: st.h0, color: 'accent', aria: 'はじめの高さ y0', fmt: (v) => v + ' m' });
    const sv = slider(ctl, { tex: '\\violet{v_0}', min: -10, max: 20, step: 1, value: st.v0, color: 'violet', aria: 'はじめの速さ v0', fmt: (v) => v + ' m/秒' });
    const h = (t) => st.h0 + st.v0 * t - 5 * t * t;
    const land = () => { const d = st.v0 * st.v0 + 20 * st.h0; return d <= 0 ? 0 : (st.v0 + Math.sqrt(d)) / 10; };
    sh.on((v) => { st.h0 = v; st.run = false; st.t = 0; update(); });
    sv.on((v) => { st.v0 = v; st.run = false; st.t = 0; update(); });
    const bP = R(root, 'play');
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.t = Math.min(land(), st.t + dt);
      plot.invalidate();
      if (st.t >= land()) { st.run = false; bP.textContent = '▶ 投げる'; return false; }
      return true;
    });
    bP.addEventListener('click', function () {
      const key = st.h0 + ',' + st.v0;
      if (!st.hist.some((q) => q.key === key)) { st.hist.push({ key, h0: st.h0, v0: st.v0 }); if (st.hist.length > 5) st.hist.shift(); }
      st.t = 0; st.run = true; bP.textContent = '… 飛行中'; anim.kick();
    });
    function update() {
      tex(root, 'rule', "y''=-10\\quad(\\text{いつも同じ})");
      tex(root, 'init', 'y(0)=\\red{' + st.h0 + '},\\ \\ y\'(0)=\\violet{' + st.v0 + '}');
      const body = '\\red{' + st.h0 + '}' + (st.v0 ? (st.v0 > 0 ? '+' : '-') + '\\violet{' + Math.abs(st.v0) + '}t' : '') + '-5t^2';
      tex(root, 'sol', 'y=' + body);
      const T = land();
      let msg;
      if (T <= 0) msg = '地面の上で止まったまま（はじめから地面にいて、下向きには動けない）。';
      else if (st.v0 > 0) {
        const tm = st.v0 / 10, H = st.h0 + st.v0 * st.v0 / 20;
        msg = '上がって落ちる：$t=' + fm(tm, 2) + '$ 秒で最高点 $' + fm(H, 2) + '$ m、$t=' + fm(T, 2) + '$ 秒で地面に着く。';
      } else msg = (st.v0 === 0 ? '静かに落とす' : '下向きに投げる') + '：$t=' + fm(T, 2) + '$ 秒で地面に着く。グラフは $t=0$ から下がり始める。';
      setHTML(R(root, 'how'), msg + '　▶ で投げると、前の軌跡が灰色で残ります。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, T = land();
      g.grid({ step: 1, stepY: 10, xlabel: 't\\ (秒)', ylabel: 'y\\ (\\mathrm{m})' });
      // 地面
      const ctx = g.ctx;
      ctx.save(); ctx.fillStyle = c.muted; ctx.globalAlpha = 0.15; ctx.fillRect(0, g.Y(0), g.w, g.h - g.Y(0)); ctx.restore();
      // 以前の軌跡
      st.hist.forEach(function (q) {
        if (q.h0 === st.h0 && q.v0 === st.v0) return;
        const d = q.v0 * q.v0 + 20 * q.h0, Tq = d <= 0 ? 0 : (q.v0 + Math.sqrt(d)) / 10;
        if (Tq > 0) D.curve(g, (t) => q.h0 + q.v0 * t - 5 * t * t, { x0: 0, x1: Tq, color: c.muted, width: 2, alpha: 0.6 });
      });
      if (T > 0) D.curve(g, h, { x0: 0, x1: T, color: c.primary, width: 3 });
      // はじめの速さ（傾き）の矢印
      if (st.v0) {
        const k = 0.5 / Math.hypot(1, st.v0 / 10);
        g.arrow(0, st.h0, k, st.h0 + st.v0 * k, { color: c.violet, width: 3 });
      }
      g.dot(0, st.h0, { r: 6, color: c.accent });
      // 横から見たボール（左の柱）と、グラフ上の点
      const tb = st.run || st.t > 0 ? st.t : 0, hb = Math.max(0, h(tb));
      const xc = -0.4;
      g.line(xc, 0, xc, 50, { color: c.grid, width: 6 });
      g.dot(xc, hb, { r: 8, color: c.violet });
      if (st.run || st.t > 0) { g.dot(tb, hb, { r: 5, color: c.violet }); g.line(xc, hb, tb, hb, { color: c.violet, width: 1, dash: [3, 4] }); }
      g.texPx('\\text{ボール}', Math.max(2, g.X(xc) - 18), g.h - 4, { color: c.muted, size: 12, align: 'left', valign: 'bottom' });
    };
    update();
  }

  /* ==========================================================
     6.1(2) 代入して確かめる
     ========================================================== */
  const CHECK = [
    { tex: "y'=2y", lhs: "y'", rhs: '2y', view: { xmin: -2, xmax: 2.2, ymin: -4, ymax: 14 }, sy: 2, R: (t, y) => 2 * y,
      cands: [
        { tex: 'y=e^{2x}', y: (t) => E(2 * t), d: (t) => 2 * E(2 * t), ok: true, lt: '(e^{2x})\'=2e^{2x}', rt: '2e^{2x}' },
        { tex: 'y=3e^{2x}', y: (t) => 3 * E(2 * t), d: (t) => 6 * E(2 * t), ok: true, lt: '(3e^{2x})\'=6e^{2x}', rt: '2\\cdot3e^{2x}=6e^{2x}' },
        { tex: 'y=x^2', y: (t) => t * t, d: (t) => 2 * t, tc: 2, lt: '(x^2)\'=2x', rt: '2x^2' },
        { tex: 'y=e^{x}', y: (t) => E(t), d: (t) => E(t), tc: 1, lt: '(e^{x})\'=e^{x}', rt: '2e^{x}' },
        { tex: 'y=e^{2x}+1', y: (t) => E(2 * t) + 1, d: (t) => 2 * E(2 * t), tc: 0, lt: '2e^{2x}', rt: '2e^{2x}+2' },
      ] },
    { tex: "y''=-9y", lhs: "y''", rhs: '-9y', view: { xmin: -0.3, xmax: 4.2, ymin: -28, ymax: 28 }, sy: 5, R: (t, y) => -9 * y,
      cands: [
        { tex: 'y=\\cos3x', y: (t) => Math.cos(3 * t), d: (t) => -9 * Math.cos(3 * t), ok: true, lt: '(\\cos3x)\'\'=-9\\cos3x', rt: '-9\\cos3x' },
        { tex: 'y=\\sin3x', y: (t) => Math.sin(3 * t), d: (t) => -9 * Math.sin(3 * t), ok: true, lt: '(\\sin3x)\'\'=-9\\sin3x', rt: '-9\\sin3x' },
        { tex: 'y=2\\cos3x-\\sin3x', y: (t) => 2 * Math.cos(3 * t) - Math.sin(3 * t), d: (t) => -18 * Math.cos(3 * t) + 9 * Math.sin(3 * t), ok: true, lt: '-18\\cos3x+9\\sin3x', rt: '-18\\cos3x+9\\sin3x' },
        { tex: 'y=\\cos x', y: (t) => Math.cos(t), d: (t) => -Math.cos(t), tc: 0, lt: '(\\cos x)\'\'=-\\cos x', rt: '-9\\cos x' },
        { tex: 'y=e^{3x}', y: (t) => E(3 * t), d: (t) => 9 * E(3 * t), tc: 0, lt: '(e^{3x})\'\'=9e^{3x}', rt: '-9e^{3x}' },
      ] },
    { tex: "y'=y^2", lhs: "y'", rhs: 'y^2', view: { xmin: -2.5, xmax: 2.5, ymin: -6, ymax: 6 }, sy: 1, R: (t, y) => y * y,
      cands: [
        { tex: 'y=\\dfrac{1}{1-x}', y: (t) => 1 / (1 - t), d: (t) => 1 / ((1 - t) * (1 - t)), ok: true, lt: '\\dfrac{1}{(1-x)^2}', rt: '\\dfrac{1}{(1-x)^2}' },
        { tex: 'y=-\\dfrac1x', y: (t) => -1 / t, d: (t) => 1 / (t * t), ok: true, lt: '\\left(-\\dfrac1x\\right)\'=\\dfrac{1}{x^2}', rt: '\\dfrac{1}{x^2}' },
        { tex: 'y=\\dfrac1x', y: (t) => 1 / t, d: (t) => -1 / (t * t), tc: 1, lt: '\\left(\\dfrac1x\\right)\'=-\\dfrac{1}{x^2}', rt: '\\dfrac{1}{x^2}' },
        { tex: 'y=x^2', y: (t) => t * t, d: (t) => 2 * t, tc: 1, lt: '(x^2)\'=2x', rt: 'x^4' },
      ] },
  ];
  function initCheck() {
    const root = $id('w-check');
    const st = { e: 0, c: 0 };
    const Q = () => CHECK[st.e], C = () => Q().cands[st.c];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.8, 0.5] }, Q().view));
    let candBtns = [];
    chipRow(R(root, 'eqs'), CHECK, 0, (it, i) => { st.e = i; st.c = 0; plot.setView(Q().view); cands(); update(); });
    function cands() { candBtns = chipRow(R(root, 'cands'), Q().cands, st.c, (it, i) => { st.c = i; update(); }); }
    function update() {
      const q = Q(), k = C();
      tex(root, 'lhs', '\\violet{' + q.lhs + '=' + k.lt + '}');
      tex(root, 'rhs', '\\teal{' + q.rhs + '=' + k.rt + '}');
      let msg;
      if (k.ok) msg = '✓ どの $x$ でも 左辺 ＝ 右辺。<b>解です</b>。グラフの2本がぴったり重なっています。';
      else {
        const t = k.tc, a = k.d(t), b = q.R(t, k.y(t));
        msg = '✗ たとえば $x=' + t + '$ で 左辺 $=' + fm(a, 3) + '$、右辺 $=' + fm(b, 3) + '$ と違うので、<b>解ではありません</b>。';
      }
      setHTML(R(root, 'judge'), msg);
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, q = Q(), k = C();
      g.grid({ step: q.view.xmax - q.view.xmin > 4.5 ? 1 : 0.5, stepY: q.sy, xlabel: 'x' });
      D.curve(g, k.y, { color: c.muted, width: 2, dash: [5, 5] });
      D.curve(g, k.d, { color: c.violet, width: 5, alpha: 0.85 });
      D.curve(g, (t) => q.R(t, k.y(t)), { color: c.teal, width: 2.5, dash: [8, 6] });
      g.texPx('\\violet{\\text{左辺 }' + q.lhs + '}\\quad\\teal{\\text{右辺 }' + q.rhs + '}\\quad\\text{点線の灰色：}' + k.tex, 8, 8, { align: 'left', valign: 'top', size: 13, color: c.muted });
    };
    cands(); update();
  }

  /* ==========================================================
     6.1(3) 一般解の曲線の仲間
     ========================================================== */
  const FAM = [
    { tex: "y'=2x", gen: 'y=x^2+C', y: (t, C) => t * t + C, R: (t) => 2 * t, view: { xmin: -2.6, xmax: 2.6, ymin: -4, ymax: 6 },
      sol: (C) => 'y=x^2' + (C ? (C > 0 ? '+' : '-') + num(Math.abs(C), 2) : '') },
    { tex: "y'=y", gen: 'y=Ce^{x}', y: (t, C) => C * E(t), R: (t, y) => y, view: { xmin: -2.6, xmax: 2, ymin: -5, ymax: 5 },
      sol: (C) => C ? 'y=' + term(C, 'e^{x}', true) : 'y=0' },
    { tex: "y'=-y", gen: 'y=Ce^{-x}', y: (t, C) => C * E(-t), R: (t, y) => -y, view: { xmin: -1.4, xmax: 3.2, ymin: -5, ymax: 5 },
      sol: (C) => C ? 'y=' + term(C, 'e^{-x}', true) : 'y=0' },
  ];
  function initFamily() {
    const root = $id('w-family');
    const st = { k: 0, C: 1 };
    const F = () => FAM[st.k];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.8, 0.5] }, F().view));
    chipRow(R(root, 'eqs'), FAM, 0, (it, i) => { st.k = i; plot.setView(F().view); update(); });
    const sC = slider(root.querySelector('.controls'), { tex: '\\red{C}', min: -4, max: 4, step: 0.1, value: st.C, color: 'accent', aria: '定数 C（はじめの値）' });
    sC.on((v) => { st.C = v; update(); });
    plot.addHandle({ get x() { return 0; }, get y() { return st.C; }, color: plot.c ? plot.c.accent : undefined,
      drag(x, y) { st.C = clamp(Math.round(y * 10) / 10, -4, 4); sC.set(st.C); update(); } });
    function update() {
      const f = F();
      tex(root, 'gen', f.tex + '\\ \\Rightarrow\\ ' + f.gen + '\\quad(C\\text{ は任意の定数})');
      tex(root, 'init', 'y(0)=\\red{' + num(st.C, 2) + '}\\ \\Rightarrow\\ C=' + num(st.C, 2));
      tex(root, 'sol', '\\blue{' + f.sol(st.C) + '}');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, f = F();
      plot.handles[0].color = c.accent;
      g.grid({ step: 1, xlabel: 'x', ylabel: 'y' });
      for (let C = -6; C <= 6; C++) if (C !== st.C) D.curve(g, (t) => f.y(t, C), { color: c.muted, width: 1.4, alpha: 0.7 });
      D.curve(g, (t) => f.y(t, st.C), { color: c.primary, width: 3.5 });
      g.texPx('\\blue{' + f.sol(st.C) + '}', g.w - 8, 8, { align: 'right', valign: 'top', size: 15 });
    };
    update();
  }

  /* ==========================================================
     6.1(4) チャレンジ：解はどれ？
     ========================================================== */
  const WHICH = [
    { name: 'ふえる', eq: "y'=y", init: [0, 2], f: (t, y) => y, view: { xmin: -2, xmax: 2, ymin: -1.5, ymax: 8 },
      cands: [{ tex: 'y=e^{2x}', y: (t) => E(2 * t) }, { tex: 'y=2+x', y: (t) => 2 + t }, { tex: 'y=2e^{x}', y: (t) => 2 * E(t) }, { tex: 'y=e^{x}+1', y: (t) => E(t) + 1 }], ans: 2,
      text: '微分方程式 $y\'=y$、初期条件 $y(0)=2$ の解はどれ？',
      hint: 'まず $x=0$ を入れて $y(0)=2$ になるものにしぼる。次に、微分して $y\'$ と $y$ が同じになるかを調べる。',
      answer: '<b>$y=2e^x$</b>。$y\'=2e^x=y$ で、$y(0)=2$。<br>$y=e^x+1$ は $y(0)=2$ だが $y\'=e^x\\neq e^x+1$。$y=e^{2x}$ は $y(0)=1$ で、$y\'=2e^{2x}\\neq y$。$y=2+x$ は $y\'=1\\neq2+x$。' },
    { name: 'へる', eq: "y'=-2y", init: [0, 3], f: (t, y) => -2 * y, view: { xmin: -0.5, xmax: 2.5, ymin: -2.5, ymax: 5 },
      cands: [{ tex: 'y=3e^{-2x}', y: (t) => 3 * E(-2 * t) }, { tex: 'y=e^{-2x}+2', y: (t) => E(-2 * t) + 2 }, { tex: 'y=3-6x', y: (t) => 3 - 6 * t }, { tex: 'y=3e^{2x}', y: (t) => 3 * E(2 * t) }], ans: 0,
      text: '微分方程式 $y\'=-2y$、初期条件 $y(0)=3$ の解はどれ？（4つとも $y(0)=3$ です）',
      hint: '微分して、$-2y$ と等しくなるか調べる。$x=1$ などで左辺と右辺を比べてもよい。',
      answer: '<b>$y=3e^{-2x}$</b>。$y\'=-6e^{-2x}=-2\\cdot3e^{-2x}=-2y$。<br>$y=e^{-2x}+2$ は $y\'=-2e^{-2x}$、$-2y=-2e^{-2x}-4$ で違う。$y=3-6x$ は $x=0$ での傾きだけ合っている（$y\'=-6$ だが $-2y=-6+12x$）。$y=3e^{2x}$ は $y\'=6e^{2x}=2y$ で符号が逆。' },
    { name: '積分するだけ', eq: "y'=2x", init: [1, 0], f: (t, y) => 2 * t, view: { xmin: -2, xmax: 2.5, ymin: -2, ymax: 5 },
      cands: [{ tex: 'y=x^2', y: (t) => t * t }, { tex: 'y=(x-1)^2', y: (t) => (t - 1) * (t - 1) }, { tex: 'y=2x-2', y: (t) => 2 * t - 2 }, { tex: 'y=x^2-1', y: (t) => t * t - 1 }], ans: 3,
      text: '微分方程式 $y\'=2x$、初期条件 $y(1)=0$ の解はどれ？（初期条件が $x=1$ であることに注意）',
      hint: '一般解は $y=x^2+C$。$x=1$ のとき $y=0$ となる $C$ は？',
      answer: '<b>$y=x^2-1$</b>。一般解 $y=x^2+C$ に $y(1)=0$ を入れて $1+C=0$、$C=-1$。<br>$y=x^2$ は $y(1)=1$。$y=(x-1)^2$ と $y=2x-2$ は $y(1)=0$ だが、微分すると $2x-2$、$2$ で $2x$ にならない。' },
    { name: '直線の解', eq: "y'=x-y", init: [0, -1], f: (t, y) => t - y, view: { xmin: -1.5, xmax: 3.5, ymin: -3, ymax: 3 },
      cands: [{ tex: 'y=-e^{-x}', y: (t) => -E(-t) }, { tex: 'y=x-1', y: (t) => t - 1 }, { tex: 'y=x-1+e^{-x}', y: (t) => t - 1 + E(-t) }, { tex: 'y=x^2-1', y: (t) => t * t - 1 }], ans: 1,
      text: '微分方程式 $y\'=x-y$、初期条件 $y(0)=-1$ の解はどれ？',
      hint: '$x=0$ を入れて初期条件を調べる。$y=x-1+e^{-x}$ は微分方程式の解だが、$y(0)$ は？',
      answer: '<b>$y=x-1$</b>。$y\'=1$、$x-y=x-(x-1)=1$ で等しく、$y(0)=-1$。<br>$y=x-1+e^{-x}$ も微分方程式の解だが $y(0)=0$。$y=-e^{-x}$ は $y(0)=-1$ だが $y\'=e^{-x}$、$x-y=x+e^{-x}$ で違う。$y=x^2-1$ は $y\'=2x$、$x-y=x-x^2+1$ で違う。' },
    { name: '爆発する解', eq: "y'=y^2", init: [0, 1], f: (t, y) => y * y, view: { xmin: -3, xmax: 1.6, ymin: -1, ymax: 6 },
      cands: [{ tex: 'y=1+x', y: (t) => 1 + t }, { tex: 'y=e^{x}', y: (t) => E(t) }, { tex: 'y=\\dfrac{1}{1+x}', y: (t) => 1 / (1 + t) }, { tex: 'y=\\dfrac{1}{1-x}', y: (t) => 1 / (1 - t) }], ans: 3,
      text: '微分方程式 $y\'=y^2$、初期条件 $y(0)=1$ の解はどれ？（4つとも $y(0)=1$ です）',
      hint: '$\\dfrac{1}{1\\pm x}=(1\\pm x)^{-1}$ として、合成関数の微分を使う。',
      answer: '<b>$y=\\dfrac{1}{1-x}$</b>。$y\'=-(1-x)^{-2}\\cdot(-1)=\\dfrac{1}{(1-x)^2}=y^2$。$x\\to1$ で無限大になる（有限の時間で爆発）。<br>$y=\\dfrac1{1+x}$ は $y\'=-\\dfrac{1}{(1+x)^2}=-y^2$ で符号が逆。$y=e^x$ は $y\'=e^x$、$y^2=e^{2x}$。$y=1+x$ は $y\'=1$、$y^2=(1+x)^2$。' },
  ];
  function initGameWhich() {
    const root = $id('w-game-which');
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.75, 0.5] }, WHICH[0].view));
    const st = { sel: -1, wrong: [] };
    let game = null, btns = [];
    const S = () => WHICH[game ? game.k : 0];
    const ctl = root.querySelector('.controls');
    const B = L.game.gameButtons(ctl, '✓ これに決める');
    const conf = L.game.Confetti(root, plot);
    function candChips() {
      const s = S();
      btns = chipRow(R(root, 'cands'), s.cands, -1, (it, i) => { if (game.done) return; st.sel = i; game.formula(); plot.invalidate(); });
      btns.forEach((b, i) => { if (st.wrong.indexOf(i) >= 0) { b.disabled = true; b.classList.add('ng'); } });
    }
    game = L.game.GameShell(root, { key: '6-1:game', stages: WHICH, idle: '候補を押してグラフを見て、代入して確かめてから「これに決める」',
      formula: function () {
        const s = S();
        return s.eq + ',\\ \\ y(' + s.init[0] + ')=' + s.init[1] + (st.sel >= 0 ? '\\qquad\\text{選んだ：}\\blue{' + s.cands[st.sel].tex + '}' : '');
      },
      onStage(k, s) {
        st.sel = -1; st.wrong = [];
        plot.setView(s.view);
        candChips();
        B.bMain.disabled = false; B.bNext.hidden = true;
        typeset(R(root, 'mission'));
        plot.invalidate();
      } });
    B.bMain.addEventListener('click', function () {
      if (game.done) return;
      if (st.sel < 0) { game.result('まず候補を1つ選んでください'); return; }
      const s = S();
      game.used++; game.renderThrows();
      if (st.sel === s.ans) {
        const n = 4 - game.used; game.award(n); game.done = true;
        game.result('🎉 正解！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）　「答えと解説」で代入の計算を確かめよう', 'hit');
        B.bMain.disabled = true; B.bNext.hidden = game.k >= WHICH.length - 1;
        conf.fire(plot.X(s.init[0]), plot.Y(s.init[1]));
      } else {
        st.wrong.push(st.sel);
        const y = s.cands[st.sel].y, t0 = s.init[0];
        const okInit = Math.abs(y(t0) - s.init[1]) < 1e-9;
        let msg = '✗ ちがいます。' + (okInit ? '初期条件はみたしますが、代入すると左辺と右辺が等しくなりません（どこかの $x$ で左辺と右辺を比べてみよう）。' : '初期条件 $y(' + t0 + ')=' + s.init[1] + '$ をみたしていません（赤い点を通らない）。');
        st.sel = -1;
        if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; }
        game.result(msg, 'miss');
        candChips();
      }
      game.formula();
      plot.invalidate();
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, WHICH.length - 1)));
    plot.draw = function (g) {
      const c = g.c, s = S();
      g.grid({ step: 1, xlabel: 'x', ylabel: 'y' });
      st.wrong.forEach((i) => D.curve(g, s.cands[i].y, { color: c.muted, width: 1.5, dash: [4, 4], alpha: 0.7 }));
      if (game && game.done && game.used && st.sel < 0) {
        D.curve(g, s.cands[s.ans].y, { color: c.primary, width: 3 });
      }
      if (st.sel >= 0) D.curve(g, s.cands[st.sel].y, { color: c.primary, width: 3.5 });
      g.dot(s.init[0], s.init[1], { r: 7, color: c.accent });
      g.tex('y(' + s.init[0] + ')=' + s.init[1], s.init[0], s.init[1], { color: c.accent, size: 14, align: 'left', dx: 10, dy: 14 });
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
      const V = q === '3' ? { xmin: -0.4, xmax: 4.6, ymin: -5, ymax: 37 } : { xmin: -1, xmax: 4, ymin: -2, ymax: 4 };
      const plot = new Plot(cv, Object.assign({ height: (w) => clamp(w * 0.6, 180, 280) }, V));
      plot.draw = function (g) {
        const c = g.c;
        if (q === '3') {
          const h = (t) => 20 + 15 * t - 5 * t * t;
          g.grid({ step: 1, stepY: 10, xlabel: 't', ylabel: 'y' });
          D.curve(g, h, { x0: 0, x1: 4, color: c.primary, width: 3 });
          g.dot(0, 20, { r: 5, color: c.accent });
          g.dot(1.5, 31.25, { r: 5, color: c.primary });
          g.dot(4, 0, { r: 5, color: c.primary });
          g.tex('(1.5,\\ 31.25)', 1.5, 31.25, { color: c.primary, size: 13, align: 'left', dx: 8, dy: -10 });
          g.tex('t=4', 4, 0, { color: c.primary, size: 13, align: 'center', dy: -16 });
        } else {
          g.grid({ step: 1, xlabel: 'x', ylabel: 'y' });
          D.curve(g, (t) => t - 1, { color: c.muted, width: 2.5 });
          D.curve(g, (t) => t - 1 + 2 * E(-t), { color: c.primary, width: 3 });
          g.dot(0, 1, { r: 5, color: c.accent });
          g.tex('y=x-1', 1.6, 0.6, { color: c.muted, size: 13, align: 'left', dx: 6, dy: 14 });
          g.tex('y=x-1+2e^{-x}', 0, 1, { color: c.primary, size: 13, align: 'left', dx: 8, dy: -14 });
        }
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initThrow, 'w-throw'],
    [initCheck, 'w-check'],
    [initFamily, 'w-family'],
    [initGameWhich, 'w-game-which'],
    [initQuizFigs, 'check'],
  ]);
})();
