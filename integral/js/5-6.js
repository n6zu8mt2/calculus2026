/* 第5章 5.6節 有理関数の積分：部分分数分解 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff), integral/js/int-common.js (Int)
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff;
  const { el, setTex, slider, Plot } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 3 : d);
  const frac = (v) => D.fracTeX(v, 12);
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
  // 極の縦線（灰色の点線）
  function poleLine(g, p, lab) {
    g.line(p, g.ymin, p, g.ymax, { color: g.c.muted, width: 1.2, dash: [5, 5] });
    if (lab) g.texPx('x=' + lab, g.X(p) + 4, 6, { align: 'left', valign: 'top', size: 13, color: g.c.muted });
  }

  /* ==========================================================
     5.6(3) 「隠す」方法と、極の近くのようす
     ========================================================== */
  function initCover() {
    const root = $id('w-cover');
    const FNS = [
      { tex: '\\frac{x+7}{(x+2)(x-1)}', num: 'x+7', nf: (x) => x + 7,
        facs: [{ a: -2, d: '(x+2)', t: 'x+2' }, { a: 1, d: '(x-1)', t: 'x-1' }],
        view: { xmin: -5.5, xmax: 4.5, ymin: -9, ymax: 9 } },
      { tex: '\\frac{1}{x(x+1)}', num: '1', nf: () => 1,
        facs: [{ a: 0, d: 'x', t: 'x' }, { a: -1, d: '(x+1)', t: 'x+1' }],
        view: { xmin: -3.5, xmax: 2.5, ymin: -9, ymax: 9 } },
      { tex: '\\frac{1}{(x-2)(x+2)}', num: '1', nf: () => 1,
        facs: [{ a: 2, d: '(x-2)', t: 'x-2' }, { a: -2, d: '(x+2)', t: 'x+2' }],
        view: { xmin: -5, xmax: 5, ymin: -2.5, ymax: 2.5 } },
      { tex: '\\frac{x}{(x-1)(x+1)}', num: 'x', nf: (x) => x,
        facs: [{ a: 1, d: '(x-1)', t: 'x-1' }, { a: -1, d: '(x+1)', t: 'x+1' }],
        view: { xmin: -4, xmax: 4, ymin: -6, ymax: 6 } },
    ];
    // 係数：A_i = 分子(a_i) / (ほかの因数の a_i での値の積)
    FNS.forEach(function (F) {
      F.facs.forEach(function (fc, i) {
        fc.other = F.facs.filter((_, j) => j !== i);
        fc.den = fc.other.reduce((p, o) => p * (fc.a - o.a), 1);
        fc.A = F.nf(fc.a) / fc.den;
      });
      F.f = (x) => F.nf(x) / F.facs.reduce((p, o) => p * (x - o.a), 1);
    });
    const st = { k: 0, j: 0, d: 0.6 };
    const F = () => FNS[st.k], FC = () => F().facs[st.j];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.85, 0.5] }, F().view));
    const sd = slider(root.querySelector('.controls'), { tex: 'x-a', min: -1.5, max: 1.5, step: 0.01, value: st.d, color: 'teal', aria: '極からの距離 x−a' });
    sd.on((v) => { st.d = v; update(); });
    const facBox = R(root, 'facs');
    const facChips = () => chipRow(facBox, F().facs.map((fc) => ({ tex: fc.d + '\\ \\text{を隠す}' })), st.j, (it, i) => { st.j = i; update(); });
    chipRow(R(root, 'fns'), FNS.map((F) => ({ tex: F.tex.replace(/\\frac/g, '\\dfrac') })), 0, (it, i) => { st.k = i; st.j = 0; facChips(); plot.setView(F().view); update(); });
    facChips();
    const sgnTeX = (v) => (v < 0 ? '-' + Math.abs(v) : String(v));
    function update() {
      const f = F(), fc = FC();
      let d = st.d; if (Math.abs(d) < 0.01) d = 0.01;
      const x = fc.a + d, val = d * f.f(x);
      const denCover = f.facs.map((o) => (o === fc ? '\\cancel{' + o.d + '}' : o.d)).join('\\,');
      const otherVals = fc.other.map((o) => '(' + sgnTeX(fc.a) + (o.a > 0 ? '-' + o.a : o.a < 0 ? '+' + (-o.a) : '') + ')').join('');
      const numVal = f.nf(fc.a);
      tex(root, 'cover', '\\teal{A}=\\left.\\dfrac{' + f.num + '}{' + denCover + '}\\right|_{x=' + fc.a + '}=\\dfrac{' + sgnTeX(numVal) + '}{' + otherVals + '}=\\teal{' + frac(fc.A) + '}');
      tex(root, 'near', 'x=' + fm(x, 2) + ':\\ \\ (' + fc.t + ')\\times\\blue{f(x)}=' + fm(val, 4) + '\\ \\to\\ \\teal{' + frac(fc.A) + '}');
      const dec = f.facs.map((o, i) => { const s = (i && o.A > 0 ? '+' : '') + (o.A < 0 ? '-' : '') + '\\dfrac{' + frac(Math.abs(o.A)) + '}{' + o.t + '}'; return o === fc ? '\\teal{' + s + '}' : s; }).join('');
      tex(root, 'dec', '\\blue{' + f.tex.replace('\\frac', '\\dfrac') + '}=' + dec);
      setHTML(R(root, 'how'), Math.abs(d) <= 0.15
        ? '極 $x=' + fc.a + '$ のすぐ近くでは、青い関数と緑の $\\dfrac{A}{' + fc.t + '}$ がほとんど重なっています。'
        : 'スライダーで $x$ を極 $x=' + fc.a + '$ に近づけると、$(' + fc.t + ')\\times f(x)$ が $A=' + frac(fc.A) + '$ に近づきます。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, f = F(), fc = FC();
      g.grid({ step: 1, stepY: g.ymax > 5 ? 2 : 1, xlabel: 'x', ylabel: 'y' });
      f.facs.forEach((o) => poleLine(g, o.a, String(o.a)));
      const term = (x) => fc.A / (x - fc.a);
      D.curve(g, term, { color: c.teal, width: 2.5, dash: [7, 5] });
      D.curve(g, f.f, { color: c.primary, width: 3 });
      let d = st.d; if (Math.abs(d) < 0.01) d = 0.01;
      const x = fc.a + d, y = f.f(x);
      if (y > g.ymin && y < g.ymax) g.dot(x, y, { r: 5.5, color: c.primary });
      const yt = term(x);
      if (yt > g.ymin && yt < g.ymax) g.dot(x, yt, { r: 4.5, color: c.teal });
      g.texPx('\\teal{y=\\dfrac{' + frac(fc.A) + '}{' + fc.t + '}}', g.w - 8, g.h - 8, { align: 'right', valign: 'bottom', size: 14 });
    };
    update();
  }

  /* ==========================================================
     5.6(7) 分数の関数 ＝ 双曲線の足し算
     ========================================================== */
  function initSum() {
    const root = $id('w-sum');
    const COLS = ['accent', 'teal', 'amber'], MAC = ['\\red', '\\teal', '\\amber'];
    const FNS = [
      { tex: '\\frac{x+7}{(x+2)(x-1)}', f: (x) => (x + 7) / ((x + 2) * (x - 1)), poles: [-2, 1],
        terms: [{ t: '-\\frac{5/3}{x+2}', f: (x) => -5 / 3 / (x + 2) }, { t: '\\frac{8/3}{x-1}', f: (x) => 8 / 3 / (x - 1) }],
        view: { xmin: -5.5, xmax: 4.5, ymin: -7, ymax: 7 } },
      { tex: '\\frac{1}{x(x+1)}', f: (x) => 1 / (x * (x + 1)), poles: [-1, 0],
        terms: [{ t: '\\frac1x', f: (x) => 1 / x }, { t: '-\\frac{1}{x+1}', f: (x) => -1 / (x + 1) }],
        view: { xmin: -3.5, xmax: 2.5, ymin: -7, ymax: 7 } },
      { tex: '\\frac{x^3}{x^2-1}', f: (x) => x * x * x / (x * x - 1), poles: [-1, 1],
        terms: [{ t: 'x', f: (x) => x }, { t: '\\frac{1/2}{x-1}', f: (x) => 0.5 / (x - 1) }, { t: '\\frac{1/2}{x+1}', f: (x) => 0.5 / (x + 1) }],
        view: { xmin: -4, xmax: 4, ymin: -6, ymax: 6 } },
      { tex: '\\frac{1}{x^2(x+1)}', f: (x) => 1 / (x * x * (x + 1)), poles: [-1, 0],
        terms: [{ t: '-\\frac1x', f: (x) => -1 / x }, { t: '\\frac{1}{x^2}', f: (x) => 1 / (x * x) }, { t: '\\frac{1}{x+1}', f: (x) => 1 / (x + 1) }],
        view: { xmin: -3.5, xmax: 2.5, ymin: -7, ymax: 7 } },
      { tex: '\\frac{x+7}{(x+2)^2(x^2+1)}', f: (x) => (x + 7) / ((x + 2) * (x + 2) * (x * x + 1)), poles: [-2],
        terms: [{ t: '\\frac{1}{x+2}', f: (x) => 1 / (x + 2) }, { t: '\\frac{1}{(x+2)^2}', f: (x) => 1 / ((x + 2) * (x + 2)) }, { t: '\\frac{1-x}{x^2+1}', f: (x) => (1 - x) / (x * x + 1) }],
        view: { xmin: -5, xmax: 4, ymin: -4, ymax: 8 } },
    ];
    const st = { k: 0, on: [true, false, false], x: 0.5 };
    const F = () => FNS[st.k];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.85, 0.5] }, F().view));
    const sx = slider(root.querySelector('.controls'), { tex: 'x', min: -4, max: 4, step: 0.05, value: st.x, color: 'primary', aria: '値を調べる x' });
    sx.on((v) => { st.x = v; update(); });
    const termBox = R(root, 'terms');
    function termChips() {
      termBox.innerHTML = '';
      F().terms.forEach(function (T, i) {
        const b = el('button', 'chip', ''); b.type = 'button';
        setTex(b, T.t.replace(/\\frac/g, '\\dfrac'));
        b.style.boxShadow = 'inset 0 -4px 0 var(--' + COLS[i] + ')';
        b.setAttribute('aria-pressed', String(st.on[i]));
        b.addEventListener('click', () => { st.on[i] = !st.on[i]; b.setAttribute('aria-pressed', String(st.on[i])); update(); });
        termBox.append(b);
      });
    }
    chipRow(R(root, 'fns'), FNS.map((F) => ({ tex: F.tex.replace(/\\frac/g, '\\dfrac') })), 0, (it, i) => { st.k = i; st.on = [true, false, false]; termChips(); plot.setView(F().view); update(); });
    termChips();
    const sum = (x) => F().terms.reduce((s, T, i) => s + (st.on[i] ? T.f(x) : 0), 0);
    function update() {
      const f = F(), x = st.x;
      const dec = f.terms.map((T, i) => { let s = T.t.replace(/\\frac/g, '\\dfrac'); if (i && s[0] !== '-') s = '+' + s; return MAC[i] + '{' + s + '}'; }).join('');
      tex(root, 'dec', '\\blue{' + f.tex.replace('\\frac', '\\dfrac') + '}=' + dec);
      const onPole = f.poles.some((p) => Math.abs(x - p) < 1e-9);
      if (onPole) tex(root, 'val', 'x=' + fm(x, 2) + '\\ \\text{は極（分母が }0\\text{）}');
      else {
        const parts = f.terms.map((T, i) => { const v = T.f(x); return MAC[i] + '{' + (i && v >= 0 ? '+' : '') + fm(v, 3) + '}'; }).join('');
        tex(root, 'val', 'x=' + fm(x, 2) + ':\\ \\ \\blue{' + fm(f.f(x), 3) + '}=' + parts);
      }
      const all = f.terms.every((_, i) => st.on[i]), none = f.terms.every((_, i) => !st.on[i]);
      setHTML(R(root, 'how'), all
        ? '全部の項を足した点線が、もとの関数（太い青）にぴったり重なりました。極の近くの飛び方は、その極をもつ項が決めています。'
        : none ? '項のボタンを押して、表示する項を選びましょう。'
          : '点線は、いま選んでいる項の合計です。残りの項も足すと、太い青に重なります。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, f = F();
      g.grid({ step: 1, stepY: 1, xlabel: 'x', ylabel: 'y' });
      f.poles.forEach((p) => poleLine(g, p, String(p)));
      D.curve(g, f.f, { color: c.primary, width: 7, alpha: 0.3 });
      f.terms.forEach((T, i) => { if (st.on[i]) D.curve(g, T.f, { color: c[COLS[i]], width: 2 }); });
      if (f.terms.some((_, i) => st.on[i])) D.curve(g, sum, { color: c.text, width: 2.5, dash: [6, 5] });
      const y = f.f(st.x);
      g.line(st.x, g.ymin, st.x, g.ymax, { color: c.primary, width: 1, alpha: 0.4 });
      if (isFinite(y) && y > g.ymin && y < g.ymax) g.dot(st.x, y, { r: 5, color: c.primary });
    };
    update();
  }

  /* ==========================================================
     5.6(8) 望遠鏡和 1/(1·2) + 1/(2·3) + … = 1 − 1/(n+1)
     ========================================================== */
  function initTele() {
    const root = $id('w-tele');
    const st = { n: 3 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.05, xmax: 1.05, ymin: -0.38, ymax: 0.95, ratio: [0.5, 0.24] });
    const sn = slider(root.querySelector('.controls'), { tex: 'n', min: 1, max: 60, step: 1, value: st.n, color: 'primary', aria: '足す項の数 n' });
    sn.on((v) => { st.n = v; update(); });
    function update() {
      const n = st.n;
      let t;
      if (n <= 4) {
        const P = [];
        for (let k = 1; k <= n; k++) {
          const a = k === 1 ? '1' : '\\cancel{\\tfrac1{' + k + '}}', b = k === n ? '\\tfrac1{' + (k + 1) + '}' : '\\cancel{\\tfrac1{' + (k + 1) + '}}';
          P.push('\\left(' + a + '-' + b + '\\right)');
        }
        t = P.join('+') + '=1-\\tfrac1{' + (n + 1) + '}';
      } else t = '\\left(1-\\tfrac12\\right)+\\left(\\tfrac12-\\tfrac13\\right)+\\cdots+\\left(\\tfrac1{' + n + '}-\\tfrac1{' + (n + 1) + '}\\right)=1-\\tfrac1{' + (n + 1) + '}';
      tex(root, 'tel', t);
      tex(root, 'sum', '\\displaystyle\\sum_{k=1}^{' + n + '}\\frac{1}{k(k+1)}=1-\\frac{1}{' + (n + 1) + '}=' + fm(1 - 1 / (n + 1), 4));
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, ctx = g.ctx, n = st.n, y0 = 0.1, y1 = 0.55;
      // 棒の外枠
      ctx.save(); ctx.strokeStyle = c.muted; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ctx.strokeRect(g.X(0), g.Y(y1), g.X(1) - g.X(0), g.Y(y0) - g.Y(y1)); ctx.restore();
      for (let k = 1; k <= n; k++) {
        const a = 1 - 1 / k, b = 1 - 1 / (k + 1);
        ctx.save(); ctx.fillStyle = k % 2 ? c.primary : c.teal; ctx.globalAlpha = 0.45;
        ctx.fillRect(g.X(a), g.Y(y1), g.X(b) - g.X(a), g.Y(y0) - g.Y(y1));
        ctx.globalAlpha = 1; ctx.strokeStyle = c.bg; ctx.lineWidth = 1; ctx.strokeRect(g.X(a), g.Y(y1), g.X(b) - g.X(a), g.Y(y0) - g.Y(y1));
        ctx.restore();
        if (k <= 3) g.tex(['\\dfrac12', '\\dfrac16', '\\dfrac1{12}'][k - 1], (a + b) / 2, y1, { align: 'center', valign: 'bottom', dy: -4, size: 15, color: k % 2 ? c.primary : c.teal });
      }
      [0, 0.5, 1].forEach((v) => {
        g.line(v, y0 - 0.06, v, y0, { color: c.muted, width: 1.2 });
        g.tex(v === 0.5 ? '\\dfrac12' : String(v), v, y0 - 0.08, { align: 'center', valign: 'top', size: 13, color: c.muted });
      });
      const r = 1 / (n + 1);
      if (g.X(1) - g.X(1 - r) > 26) g.tex('\\text{残り }\\dfrac{1}{' + (n + 1) + '}', 1 - r / 2, y1, { align: 'right', valign: 'bottom', dy: -4, dx: 18, size: 13, color: c.muted });
      else g.texPx('\\text{残り }\\dfrac{1}{' + (n + 1) + '}', g.X(1), g.Y(y1) - 4, { align: 'right', valign: 'bottom', size: 13, color: c.muted });
    };
    update();
  }

  /* ==========================================================
     5.6(9) チャレンジ：分解せよ
     ========================================================== */
  const PF = [
    { name: '基本', q: '\\frac{1}{x(x+1)}', f: (x) => 1 / (x * (x + 1)), poles: [-1, 0],
      form: '\\frac{@0}{x}+\\frac{@1}{x+1}', keys: ['A', 'B'], ans: [1, -1],
      g: (c, x) => c[0] / x + c[1] / (x + 1), view: { xmin: -3.5, xmax: 2.5, ymin: -6, ymax: 6 },
      text: '異なる1次式の積。下の式の $A,\\ B$ を求めよう。',
      hint: '隠す方法：$A$ は分母の $x$ を隠して $x=0$ を代入 → $\\left.\\dfrac{1}{x+1}\\right|_{x=0}$。',
      answer: '<b>$A=1,\\ B=-1$</b>。$A=\\left.\\dfrac{1}{x+1}\\right|_{x=0}=1$、$B=\\left.\\dfrac{1}{x}\\right|_{x=-1}=-1$。<br>$\\dfrac{1}{x(x+1)}=\\dfrac1x-\\dfrac1{x+1}$' },
    { name: '分子に x', q: '\\frac{3x+1}{(x-1)(x+1)}', f: (x) => (3 * x + 1) / ((x - 1) * (x + 1)), poles: [-1, 1],
      form: '\\frac{@0}{x-1}+\\frac{@1}{x+1}', keys: ['A', 'B'], ans: [2, 1],
      g: (c, x) => c[0] / (x - 1) + c[1] / (x + 1), view: { xmin: -4, xmax: 4, ymin: -8, ymax: 8 },
      text: '分子に $x$ があっても、やり方は同じ。$A,\\ B$ を求めよう。',
      hint: '$A$ は $(x-1)$ を隠して $x=1$ を代入：$\\left.\\dfrac{3x+1}{x+1}\\right|_{x=1}$。',
      answer: '<b>$A=2,\\ B=1$</b>。$A=\\left.\\dfrac{3x+1}{x+1}\\right|_{x=1}=\\dfrac42=2$、$B=\\left.\\dfrac{3x+1}{x-1}\\right|_{x=-1}=\\dfrac{-2}{-2}=1$。<br>検算 $x=0$：左辺 $-1$、右辺 $-2+1=-1$。' },
    { name: '分数の係数', q: '\\frac{1}{x^2-4}', f: (x) => 1 / (x * x - 4), poles: [-2, 2],
      form: '\\frac{@0}{x-2}+\\frac{@1}{x+2}', keys: ['A', 'B'], ans: [0.25, -0.25],
      g: (c, x) => c[0] / (x - 2) + c[1] / (x + 2), view: { xmin: -5, xmax: 5, ymin: -2, ymax: 2 },
      text: 'まず分母を因数分解。$A,\\ B$ を求めよう（分数は <code>1/4</code> のように入力）。',
      hint: 'まず因数分解 $x^2-4=(x-2)(x+2)$。$A=\\left.\\dfrac{1}{x+2}\\right|_{x=2}$。',
      answer: '<b>$A=\\dfrac14,\\ B=-\\dfrac14$</b>。$A=\\left.\\dfrac{1}{x+2}\\right|_{x=2}=\\dfrac14$、$B=\\left.\\dfrac{1}{x-2}\\right|_{x=-2}=-\\dfrac14$。' },
    { name: '重解', q: '\\frac{1}{x^2(x+1)}', f: (x) => 1 / (x * x * (x + 1)), poles: [-1, 0],
      form: '\\frac{@0}{x}+\\frac{@1}{x^2}+\\frac{@2}{x+1}', keys: ['A', 'B', 'D'], ans: [-1, 1, 1],
      g: (c, x) => c[0] / x + c[1] / (x * x) + c[2] / (x + 1), view: { xmin: -3.5, xmax: 2.5, ymin: -6, ymax: 6 },
      text: '重解 $x^2$ があるので項は3つ。$A,\\ B,\\ D$ を求めよう。',
      hint: '$B$ は $x^2$ を隠して $x=0$、$D$ は $(x+1)$ を隠して $x=-1$。残った $A$ は、分子 $1=Ax(x+1)+B(x+1)+Dx^2$ の $x^2$ の係数から。',
      answer: '<b>$A=-1,\\ B=1,\\ D=1$</b>。$B=\\left.\\dfrac{1}{x+1}\\right|_{x=0}=1$、$D=\\left.\\dfrac{1}{x^2}\\right|_{x=-1}=1$。<br>$x^2$ の係数：$0=A+D$ より $A=-1$。' },
    { name: '2次式', q: '\\frac{5}{(x+1)(x^2+4)}', f: (x) => 5 / ((x + 1) * (x * x + 4)), poles: [-1],
      form: '\\frac{@0}{x+1}+\\frac{@1x+@2}{x^2+4}', keys: ['A', 'P', 'Q'], ans: [1, -1, 1],
      g: (c, x) => c[0] / (x + 1) + (c[1] * x + c[2]) / (x * x + 4), view: { xmin: -4, xmax: 4, ymin: -5, ymax: 5 },
      text: '因数分解できない $x^2+4$ には $\\dfrac{Px+Q}{x^2+4}$。$A,\\ P,\\ Q$ を求めよう。',
      hint: '$A$ は $(x+1)$ を隠して $x=-1$。そのあと、もとの分数から $\\dfrac{A}{x+1}$ を引いて約分すると $\\dfrac{Px+Q}{x^2+4}$ が残る。',
      answer: '<b>$A=1,\\ P=-1,\\ Q=1$</b>。$A=\\left.\\dfrac{5}{x^2+4}\\right|_{x=-1}=1$。<br>$\\dfrac{5}{(x+1)(x^2+4)}-\\dfrac{1}{x+1}=\\dfrac{5-(x^2+4)}{(x+1)(x^2+4)}=\\dfrac{-(x-1)(x+1)}{(x+1)(x^2+4)}=\\dfrac{-x+1}{x^2+4}$' },
  ];
  // 「-5/3」「0.25」「−1」などを数に（全角も可）。読めなければ NaN
  function parseNum(s) {
    s = String(s || '').normalize('NFKC').replace(/[−ー―‐]/g, '-').replace(/\s+/g, '');
    const m = s.match(/^([+-]?)(\d+(?:\.\d+)?|\.\d+)(?:\/(\d+(?:\.\d+)?))?$/);
    if (!m) return NaN;
    const v = parseFloat(m[2]) / (m[3] ? parseFloat(m[3]) : 1);
    return m[1] === '-' ? -v : v;
  }
  function initGamePF() {
    const root = $id('w-game-pf');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -4, xmax: 4, ymin: -6, ymax: 6, ratio: [0.75, 0.42] });
    const ctl = root.querySelector('.controls');
    const B = L.game.gameButtons(ctl, '▶ 判定');
    const conf = L.game.Confetti(root, plot);
    const inBox = R(root, 'inputs'), qBox = R(root, 'q');
    let inputs = [], game = null;
    const S = () => PF[game ? game.k : 0];
    const vals = () => inputs.map((i) => parseNum(i.value));
    function texVal(v) { return isFinite(v) ? frac(v) : '?'; }
    function userTeX() {
      const s = S(), v = vals();
      let t = s.form.replace(/\\frac/g, '\\dfrac');
      s.keys.forEach((k, i) => { t = t.replace('@' + i, '\\red{(' + texVal(v[i]) + ')}'); });
      return t;
    }
    game = L.game.GameShell(root, { key: '5-6:game', stages: PF, idle: '係数を入力して「▶ 判定」を押そう',
      formula: function () { return '\\blue{' + S().q.replace(/\\frac/g, '\\dfrac') + '}=' + userTeX(); },
      onStage(k, s) {
        let ft = s.form.replace(/\\frac/g, '\\dfrac'); s.keys.forEach((k, i) => { ft = ft.replace('@' + i, k); });
        setTex(qBox, '\\blue{' + s.q.replace(/\\frac/g, '\\dfrac') + '}=' + ft);
        inBox.innerHTML = '';
        inputs = s.keys.map(function (key) {
          const lab = el('label', 'pf-in');
          const t = el('span', 'pf-k'); setTex(t, key + '=');
          const inp = document.createElement('input');
          inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.placeholder = '例 -5/3';
          inp.setAttribute('aria-label', '係数 ' + key);
          inp.addEventListener('input', () => { game.formula(); plot.invalidate(); });
          inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') judge(); });
          lab.append(t, inp); inBox.append(lab);
          return inp;
        });
        B.bMain.disabled = false; B.bNext.hidden = true;
        plot.setView(s.view);
        typeset(R(root, 'mission'));
      } });
    function judge() {
      if (game.done || game.used >= 3) return;
      const s = S(), v = vals();
      if (v.some((x) => !isFinite(x))) { game.result('数が読めない欄があります。-5/3 や 0.25 のように入力してください（回数は減りません）', 'miss'); return; }
      game.used++; game.renderThrows();
      const ok = v.map((x, i) => Math.abs(x - s.ans[i]) < 1e-6);
      if (ok.every(Boolean)) {
        const n = 4 - game.used; game.award(n); game.done = true;
        inputs.forEach((i) => { i.disabled = true; });
        game.result('🎉 正解！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）　赤い点線が青いグラフにぴったり重なりました', 'hit');
        B.bMain.disabled = true; B.bNext.hidden = game.k >= PF.length - 1;
        conf.fire(plot.w / 2, plot.h / 3);
      } else {
        const good = s.keys.filter((_, i) => ok[i]), bad = s.keys.filter((_, i) => !ok[i]);
        let msg = '✗ ' + (good.length ? '$' + good.join(',\\ ') + '$ は正しい。' : '') + '$' + bad.join(',\\ ') + '$ がちがいます。グラフのずれも見て、計算し直そう。';
        if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; }
        game.result(msg, 'miss');
      }
      plot.invalidate();
    }
    B.bMain.addEventListener('click', judge);
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, PF.length - 1)));
    plot.draw = function (g) {
      const c = g.c, s = S(), v = vals();
      g.grid({ step: 1, stepY: g.ymax > 3 ? 1 : 0.5, xlabel: 'x', ylabel: 'y' });
      s.poles.forEach((p) => poleLine(g, p, null));
      D.curve(g, s.f, { color: c.primary, width: 4 });
      if (v.every((x) => isFinite(x))) D.curve(g, (x) => s.g(v, x), { color: c.accent, width: 2.5, dash: [7, 5] });
      conf.draw(g);
    };
    game.setStage(0);
  }

  D.boot([
    [initCover, 'w-cover'],
    [initSum, 'w-sum'],
    [initTele, 'w-tele'],
    [initGamePF, 'w-game-pf'],
  ]);
})();
