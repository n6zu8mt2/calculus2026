/* 第5章 5.3節 不定積分の公式 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff), integral/js/int-common.js (Int)
 *
 * この節だけの部品
 *   chipRow(box, items, cur, onPick) … 関数を選ぶボタンの列
 *   POOL                              … タイムアタックの問題（q: f の TeX, a: 正しい不定積分, w: まちがいの選択肢, f, F）
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff;
  const { el, num, setTex, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const PI = Math.PI;
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 3 : d);
  const sinh = Math.sinh, cosh = Math.cosh, LN2 = Math.LN2;
  function setHTML(node, h) { if (node._v === h) return; node._v = h; node.innerHTML = h; typeset(node); }
  function chipRow(box, items, cur, onPick) {
    box.innerHTML = '';
    const btns = items.map(function (it, i) {
      const b = el('button', 'chip', ''); b.type = 'button';
      setTex(b, it.chip || it.tex);
      b.addEventListener('click', () => { btns.forEach((x, j) => x.setAttribute('aria-pressed', String(j === i))); onPick(it, i); });
      box.append(b);
      return b;
    });
    btns.forEach((x, j) => x.setAttribute('aria-pressed', String(j === cur)));
    return btns;
  }
  // 1/x のように x=0 で切れる関数のために、定義域 [lo, hi] と穴 gap をよける
  function fitX(P, x) {
    x = clamp(x, P.lo, P.hi);
    if (P.gap && Math.abs(x) < P.gap) x = x < 0 ? -P.gap : P.gap;
    return x;
  }

  /* ==========================================================
     5.3(1) +C のグラフの族
     ========================================================== */
  function initFamily() {
    const root = $id('w-family');
    const FNS = [
      { tex: '2x', Ftex: 'x^2', f: (x) => 2 * x, F: (x) => x * x, lo: -2.4, hi: 2.4, view: { xmin: -2.6, xmax: 2.6, ymin: -3.6, ymax: 7.5 }, sy: 1, x0: 1 },
      { tex: '\\cos x', Ftex: '\\sin x', f: Math.cos, F: Math.sin, lo: -3, hi: 3, view: { xmin: -3.3, xmax: 3.3, ymin: -4.2, ymax: 4.2 }, sy: 1, x0: 0.6 },
      { tex: 'e^x', Ftex: 'e^x', f: Math.exp, F: Math.exp, lo: -2.5, hi: 1.4, view: { xmin: -2.8, xmax: 1.8, ymin: -3.5, ymax: 7 }, sy: 1, x0: 0.5 },
      { tex: '\\dfrac1x', Ftex: '\\log|x|', f: (x) => 1 / x, F: (x) => Math.log(Math.abs(x)), lo: -3, hi: 3, gap: 0.25, view: { xmin: -3.3, xmax: 3.3, ymin: -4.5, ymax: 4.5 }, sy: 1, x0: 1 },
    ];
    const st = { k: 0, C: 1, x: 1 };
    const P = () => FNS[st.k];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.8, 0.5] }, P().view));
    const sc = slider(root.querySelector('.controls'), { tex: 'C', min: -3, max: 3, step: 0.5, value: st.C, color: 'violet', aria: '積分定数 C' });
    sc.on((v) => { st.C = v; update(); });
    chipRow(R(root, 'fns'), FNS, 0, (it, i) => { st.k = i; st.x = it.x0; plot.setView(it.view); update(); });
    plot.addHandle({ get x() { return st.x; }, get y() { return P().F(st.x) + st.C; }, get color() { return plot.c ? plot.c.teal : '#198'; }, r: 8,
      drag(x) { st.x = fitX(P(), x); update(); } });
    const cs = (C) => (C === 0 ? '' : (C > 0 ? '+' : '-') + num(Math.abs(C), 1));
    function update() {
      const p = P(), x = st.x;
      tex(root, 'F', '\\violet{y=' + p.Ftex + cs(st.C) + '}');
      tex(root, 'slope', '\\teal{\\text{どの曲線も }' + fm(p.f(x), 3) + '}=\\blue{f(' + fm(x, 2) + ')}');
      setHTML(R(root, 'how'), '$C$ を変えると曲線が上下に動くだけで、同じ $x$ での接線（緑）はすべて平行。だから $\\left(' + p.Ftex + '+C\\right)\'=' + p.tex + '$ はどの $C$ でも成り立ちます。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, p = P(), x = st.x, m = p.f(x);
      g.grid({ step: 1, stepY: p.sy, xlabel: 'x', ylabel: 'y' });
      const seg = (g.xmax - g.xmin) * 0.07;
      for (let C = -3; C <= 3; C++) {
        const F = (t) => p.F(t) + C;
        if (p.gap) { D.curve(g, F, { x0: g.xmin, x1: -0.02, color: c.violet, width: 1.5, alpha: 0.35 }); D.curve(g, F, { x0: 0.02, x1: g.xmax, color: c.violet, width: 1.5, alpha: 0.35 }); }
        else D.curve(g, F, { color: c.violet, width: 1.5, alpha: 0.35 });
        const y = F(x);
        g.line(x - seg, y - m * seg, x + seg, y + m * seg, { color: c.teal, width: 2, alpha: 0.75 });
      }
      const F = (t) => p.F(t) + st.C;
      if (p.gap) { D.curve(g, F, { x0: g.xmin, x1: -0.02, color: c.violet, width: 3.5 }); D.curve(g, F, { x0: 0.02, x1: g.xmax, color: c.violet, width: 3.5 }); }
      else D.curve(g, F, { color: c.violet, width: 3.5 });
      D.tangent(g, F, x, { df: p.f, width: 2.5, point: false });
      g.line(x, g.ymin, x, g.ymax, { color: c.muted, width: 1, dash: [4, 4] });
      g.texPx('\\violet{y=' + p.Ftex + '+C}', g.w - 10, 8, { align: 'right', valign: 'top', size: 15 });
    };
    update();
  }

  /* ==========================================================
     5.3(2) 公式の逆読み：F の傾き ＝ f の高さ
     ========================================================== */
  function initReverse() {
    const root = $id('w-reverse');
    const FNS = [
      { tex: 'x^2', Ftex: '\\dfrac{x^3}{3}', f: (x) => x * x, F: (x) => x * x * x / 3, lo: -2, hi: 2, fy: [-1, 4.5], Fy: [-3, 3] },
      { tex: '\\sqrt x', Ftex: '\\dfrac23x\\sqrt x', f: Math.sqrt, F: (x) => 2 / 3 * Math.pow(x, 1.5), lo: 0, hi: 3, fy: [-0.4, 2], Fy: [-0.6, 3.8], xv: [-0.4, 3.3] },
      { tex: '\\dfrac1x', Ftex: '\\log|x|', f: (x) => 1 / x, F: (x) => Math.log(Math.abs(x)), lo: -3, hi: 3, gap: 0.3, fy: [-3.5, 3.5], Fy: [-2.5, 1.8] },
      { tex: 'e^x', Ftex: 'e^x', f: Math.exp, F: Math.exp, lo: -2.5, hi: 1.3, fy: [-0.5, 4], Fy: [-0.5, 4], xv: [-2.8, 1.6] },
      { tex: '2^x', Ftex: '\\dfrac{2^x}{\\log2}', f: (x) => Math.pow(2, x), F: (x) => Math.pow(2, x) / LN2, lo: -2.5, hi: 1.8, fy: [-0.5, 4], Fy: [-0.5, 5.5], xv: [-2.8, 2.1] },
      { tex: '\\sin x', Ftex: '-\\cos x', f: Math.sin, F: (x) => -Math.cos(x), lo: -3, hi: 3, fy: [-1.4, 1.4], Fy: [-1.4, 1.4] },
      { tex: '\\cos x', Ftex: '\\sin x', f: Math.cos, F: Math.sin, lo: -3, hi: 3, fy: [-1.4, 1.4], Fy: [-1.4, 1.4] },
      { tex: '\\dfrac{1}{\\cos^2x}', Ftex: '\\tan x', f: (x) => 1 / (Math.cos(x) * Math.cos(x)), F: Math.tan, lo: -1.25, hi: 1.25, fy: [-0.5, 4.5], Fy: [-3.5, 3.5], xv: [-1.6, 1.6] },
      { tex: '\\dfrac{1}{1+x^2}', Ftex: '\\tan^{-1}x', f: (x) => 1 / (1 + x * x), F: Math.atan, lo: -3, hi: 3, fy: [-0.3, 1.3], Fy: [-1.8, 1.8] },
      { tex: '\\dfrac{1}{\\sqrt{1-x^2}}', Ftex: '\\sin^{-1}x', f: (x) => 1 / Math.sqrt(1 - x * x), F: Math.asin, lo: -0.95, hi: 0.95, fy: [-0.4, 3.6], Fy: [-1.8, 1.8], xv: [-1.3, 1.3] },
      { tex: '\\sinh x', Ftex: '\\cosh x', f: sinh, F: cosh, lo: -2, hi: 2, fy: [-3.8, 3.8], Fy: [-0.5, 4] },
      { tex: '\\cosh x', Ftex: '\\sinh x', f: cosh, F: sinh, lo: -2, hi: 2, fy: [-0.5, 4], Fy: [-3.8, 3.8] },
    ];
    const st = { k: 0, x: 1 };
    const P = () => FNS[st.k];
    const cvs = root.querySelectorAll('canvas');
    const xv = (p) => { const v = p.xv || [-3.3, 3.3]; return { xmin: v[0], xmax: v[1] }; };
    const pf = new Plot(cvs[0], { xmin: -3.3, xmax: 3.3, ymin: -1, ymax: 4.5, ratio: [0.56, 0.3] });
    const pF = new Plot(cvs[1], { xmin: -3.3, xmax: 3.3, ymin: -3, ymax: 3, ratio: [0.56, 0.3] });
    function setView() {
      const p = P();
      pf.setView(Object.assign(xv(p), { ymin: p.fy[0], ymax: p.fy[1] }));
      pF.setView(Object.assign(xv(p), { ymin: p.Fy[0], ymax: p.Fy[1] }));
    }
    const drag = (x) => { st.x = fitX(P(), x); update(); };
    pf.addHandle({ get x() { return st.x; }, get y() { return P().f(st.x); }, get color() { return pf.c ? pf.c.primary : '#36c'; }, r: 8, drag });
    pF.addHandle({ get x() { return st.x; }, get y() { return P().F(st.x); }, get color() { return pF.c ? pF.c.violet : '#84c'; }, r: 8, drag });
    chipRow(R(root, 'fns'), FNS, 0, (it, i) => { st.k = i; st.x = fitX(it, st.x === 0 ? 0.5 : st.x); if (it.lo >= 0 && st.x < 0.5) st.x = 1; setView(); update(); });
    function update() {
      const p = P(), x = st.x;
      tex(root, 'rule', '\\left(\\violet{' + p.Ftex + '}\\right)\'=\\blue{' + p.tex + '}\\quad\\Longrightarrow\\quad\\int\\blue{' + p.tex + '}\\,dx=\\violet{' + p.Ftex + '}+C');
      tex(root, 'slope', '\\teal{F\'(' + fm(x, 2) + ')=' + fm(D.d1(p.F, x), 3) + '}');
      tex(root, 'fx', '\\blue{f(' + fm(x, 2) + ')=' + fm(p.f(x), 3) + '}');
      pf.invalidate(); pF.invalidate();
    }
    const draw2 = (g, f, p, o) => {
      if (p.gap) { D.curve(g, f, Object.assign({ x0: g.xmin, x1: -0.03 }, o)); D.curve(g, f, Object.assign({ x0: 0.03, x1: g.xmax }, o)); }
      else D.curve(g, f, Object.assign({ x0: Math.max(g.xmin, p.lo === 0 ? 0 : p.lo - 0.3), x1: Math.min(g.xmax, p.hi + 0.3) }, o));
    };
    pf.draw = function (g) {
      const c = g.c, p = P(), x = st.x;
      g.grid({ step: 1, stepY: 1, xlabel: 'x' });
      draw2(g, p.f, p, { color: c.primary, width: 3 });
      g.line(x, 0, x, p.f(x), { color: c.primary, width: 3.5 });
      g.line(x, g.ymin, x, g.ymax, { color: c.muted, width: 1, dash: [4, 4] });
      g.tex('\\text{高さ }' + fm(p.f(x), 2), x, p.f(x) / 2, { color: c.primary, size: 13, align: x > (g.xmin + g.xmax) / 2 ? 'right' : 'left', dx: x > (g.xmin + g.xmax) / 2 ? -8 : 8 });
    };
    pF.draw = function (g) {
      const c = g.c, p = P(), x = st.x, m = p.f(x), y = p.F(x), run = (g.xmax - g.xmin) * 0.1;
      g.grid({ step: 1, stepY: 1, xlabel: 'x' });
      g.line(x, g.ymin, x, g.ymax, { color: c.muted, width: 1, dash: [4, 4] });
      draw2(g, p.F, p, { color: c.violet, width: 3 });
      g.line(x - run * 3, y - m * run * 3, x + run * 3, y + m * run * 3, { color: c.teal, width: 2.5 });
      g.line(x, y, x + run, y, { color: c.teal, width: 1.5, dash: [4, 4] });
      g.line(x + run, y, x + run, y + m * run, { color: c.teal, width: 1.5, dash: [4, 4] });
      g.tex('\\text{傾き }' + fm(m, 2), x + run, y + m * run / 2, { color: c.teal, size: 13, align: 'left', dx: 6 });
    };
    setView(); update();
  }

  /* ==========================================================
     5.3(3) 微分して確かめる
     ========================================================== */
  function initCheck() {
    const root = $id('w-check');
    const PROBS = [
      { tex: '\\int x^2\\,dx', q: 'x^2', f: (x) => x * x, view: { xmin: -2.4, xmax: 2.4, ymin: -1.5, ymax: 5 },
        cands: [
          { tex: '\\dfrac{x^3}{3}+C', d: 'x^2', F: (x) => x * x * x / 3, ok: true },
          { tex: '2x+C', d: '2', F: (x) => 2 * x, why: 'これは $x^2$ を<b>微分</b>したもの。積分とは逆の計算です。' },
          { tex: 'x^3+C', d: '3x^2', F: (x) => x * x * x, why: '指数を $1$ 増やしたら、その数 $3$ で割るのを忘れています。' },
        ] },
      { tex: '\\int\\dfrac{1}{x^2}\\,dx', q: '\\dfrac{1}{x^2}', f: (x) => 1 / (x * x), view: { xmin: -3, xmax: 3, ymin: -1.5, ymax: 5 },
        cands: [
          { tex: '-\\dfrac1x+C', d: '\\dfrac{1}{x^2}', F: (x) => -1 / x, ok: true },
          { tex: '\\dfrac1x+C', d: '-\\dfrac{1}{x^2}', F: (x) => 1 / x, why: '符号が逆。$\\dfrac{x^{-1}}{-1}=-\\dfrac1x$ のマイナスを忘れています。' },
          { tex: '-\\dfrac{1}{3x^3}+C', d: '\\dfrac{1}{x^4}', F: (x) => -1 / (3 * x * x * x), why: '指数を $-2-1=-3$ にしてしまっています。正しくは $-2+1=-1$。' },
        ] },
      { tex: '\\int\\sin x\\,dx', q: '\\sin x', f: Math.sin, view: { xmin: -3.3, xmax: 3.3, ymin: -1.6, ymax: 1.6 },
        cands: [
          { tex: '-\\cos x+C', d: '\\sin x', F: (x) => -Math.cos(x), ok: true },
          { tex: '\\cos x+C', d: '-\\sin x', F: Math.cos, why: '$(\\cos x)\'=-\\sin x$ なので、マイナスが必要です。' },
          { tex: '-\\sin x+C', d: '-\\cos x', F: (x) => -Math.sin(x), why: '$\\sin$ と $\\cos$ が入れかわっていません。' },
        ] },
      { tex: '\\int(x+1)^2\\,dx', q: '(x+1)^2', f: (x) => (x + 1) * (x + 1), view: { xmin: -3, xmax: 1.6, ymin: -1, ymax: 6 },
        cands: [
          { tex: '\\dfrac{x^3}{3}+x^2+x+C', d: 'x^2+2x+1', F: (x) => x * x * x / 3 + x * x + x, ok: true },
          { tex: '\\dfrac{(x+1)^3}{3}+C', d: '(x+1)^2', F: (x) => Math.pow(x + 1, 3) / 3, ok: true, note: '展開すると上の答えと定数 $\\frac13$ だけちがう。これも正解です。' },
          { tex: '(x+1)^3+C', d: '3(x+1)^2', F: (x) => Math.pow(x + 1, 3), why: '$3$ で割るのを忘れています。' },
        ] },
      { tex: '\\int\\dfrac1x\\,dx', q: '\\dfrac1x', f: (x) => 1 / x, view: { xmin: -3, xmax: 3, ymin: -3.5, ymax: 3.5 },
        cands: [
          { tex: '\\log|x|+C', d: '\\dfrac1x', F: (x) => Math.log(Math.abs(x)), ok: true },
          { tex: '-\\dfrac{1}{x^2}+C', d: '\\dfrac{2}{x^3}', F: (x) => -1 / (x * x), why: 'これは $\\dfrac1x$ を<b>微分</b>したもの（の符号まちがい）。$\\dfrac1x$ の積分は $\\log|x|$ です。' },
          { tex: '\\log x+C', d: '\\dfrac1x\\ (x\\gt0\\text{ だけ})', F: Math.log, part: true, why: '$x\\gt0$ では正しいが、$x\\lt0$ では $\\log x$ が使えない（緑の点がない）。絶対値をつけて $\\log|x|$ とします。' },
        ] },
    ];
    const st = { p: 0, c: 0 };
    const P = () => PROBS[st.p], Cd = () => P().cands[st.c];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.8, 0.48] }, P().view));
    let cBtns = [];
    function setCands() {
      cBtns = chipRow(R(root, 'cands'), P().cands, st.c, (it, i) => { st.c = i; update(); });
    }
    chipRow(R(root, 'probs'), PROBS, 0, (it, i) => { st.p = i; st.c = 0; plot.setView(it.view); setCands(); update(); });
    function update() {
      const p = P(), c = Cd();
      tex(root, 'd', '\\left(' + c.tex.replace('+C', '') + '\\right)\'=' + c.d);
      let v;
      if (c.ok) v = '✓ 微分すると $' + p.q + '$ に戻るので正解。緑の点（答えの接線の傾き）が青いグラフにぴったり乗っています。' + (c.note ? '　' + c.note : '');
      else if (c.part) v = '△ 半分だけ正しい。' + c.why;
      else v = '✗ 微分しても $' + p.q + '$ に戻りません。緑の点が青いグラフからずれています。' + c.why;
      setHTML(R(root, 'verdict'), v);
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, p = P(), cd = Cd();
      g.grid({ step: 1, stepY: 1, xlabel: 'x', ylabel: 'y' });
      D.curve(g, cd.F, { color: c.violet, width: 2.2, alpha: 0.75 });
      D.curve(g, p.f, { color: c.primary, width: 3 });
      const n = 22;
      for (let i = 0; i <= n; i++) {
        const x = g.xmin + (g.xmax - g.xmin) * (i + 0.5) / (n + 1);
        if (Math.abs(x) < 0.12) continue;
        const m = D.d1(cd.F, x);
        if (!isFinite(m) || m < g.ymin || m > g.ymax) continue;
        g.dot(x, m, { r: 4.5, color: c.teal });
      }
      g.texPx('\\blue{y=' + p.q + '}', g.w - 10, 8, { align: 'right', valign: 'top', size: 15 });
      g.texPx('\\teal{\\bullet\\ \\text{答えの傾き}}\\quad\\violet{\\text{答えのグラフ}}', 10, g.h - 8, { align: 'left', valign: 'bottom', size: 13 });
    };
    setCands(); update();
  }

  /* ==========================================================
     5.3(4) チャレンジ：原始関数タイムアタック（4.3節 initGameTA をもとに）
     ========================================================== */
  const POOL = [
    // ステージ1 多項式
    { s: 0, q: 'x^3', a: '\\dfrac{x^4}{4}+C', w: ['3x^2+C', 'x^4+C', '\\dfrac{x^4}{3}+C'], f: (x) => x * x * x, F: (x) => x ** 4 / 4 },
    { s: 0, q: '2x', a: 'x^2+C', w: ['2+C', '2x^2+C', '\\dfrac{x^2}{2}+C'], f: (x) => 2 * x, F: (x) => x * x },
    { s: 0, q: '3x^2-4x', a: 'x^3-2x^2+C', w: ['6x-4+C', 'x^3-4x^2+C', '3x^3-4x^2+C'], f: (x) => 3 * x * x - 4 * x, F: (x) => x ** 3 - 2 * x * x },
    { s: 0, q: '5', a: '5x+C', w: ['5+C', '\\dfrac{5x^2}{2}+C', 'x^5+C'], f: () => 5, F: (x) => 5 * x },
    { s: 0, q: 'x^2+x+1', a: '\\dfrac{x^3}{3}+\\dfrac{x^2}{2}+x+C', w: ['2x+1+C', 'x^3+x^2+x+C', '\\dfrac{x^3}{3}+\\dfrac{x^2}{2}+C'], f: (x) => x * x + x + 1, F: (x) => x ** 3 / 3 + x * x / 2 + x },
    { s: 0, q: '(x+1)(x-1)', a: '\\dfrac{x^3}{3}-x+C', w: ['2x+C', '\\dfrac{x^3}{3}-1+C', '\\dfrac{x^2}{2}-x+C'], f: (x) => x * x - 1, F: (x) => x ** 3 / 3 - x },
    // ステージ2 分数・根号
    { s: 1, q: '\\sqrt x', a: '\\dfrac23x\\sqrt x+C', w: ['\\dfrac{1}{2\\sqrt x}+C', '\\dfrac32x\\sqrt x+C', '2\\sqrt x+C'], f: Math.sqrt, F: (x) => 2 / 3 * x ** 1.5 },
    { s: 1, q: '\\dfrac{1}{x^2}', a: '-\\dfrac1x+C', w: ['\\dfrac1x+C', '-\\dfrac{2}{x^3}+C', '-\\dfrac{1}{3x^3}+C'], f: (x) => 1 / (x * x), F: (x) => -1 / x },
    { s: 1, q: '\\dfrac{1}{\\sqrt x}', a: '2\\sqrt x+C', w: ['\\dfrac{\\sqrt x}{2}+C', '-\\dfrac{1}{2x\\sqrt x}+C', '\\dfrac23x\\sqrt x+C'], f: (x) => 1 / Math.sqrt(x), F: (x) => 2 * Math.sqrt(x) },
    { s: 1, q: '\\dfrac{1}{x^3}', a: '-\\dfrac{1}{2x^2}+C', w: ['-\\dfrac{3}{x^4}+C', '\\dfrac{1}{2x^2}+C', '-\\dfrac{1}{4x^4}+C'], f: (x) => 1 / x ** 3, F: (x) => -1 / (2 * x * x) },
    { s: 1, q: 'x\\sqrt x', a: '\\dfrac25x^2\\sqrt x+C', w: ['\\dfrac32\\sqrt x+C', '\\dfrac52x^2\\sqrt x+C', '\\dfrac{x^2\\sqrt x}{2}+C'], f: (x) => x ** 1.5, F: (x) => 0.4 * x ** 2.5 },
    { s: 1, q: '\\dfrac{x+1}{x}', a: 'x+\\log|x|+C', w: ['-\\dfrac{1}{x^2}+C', 'x\\log|x|+C', '\\dfrac{x^2}{2}+x+C'], f: (x) => 1 + 1 / x, F: (x) => x + Math.log(Math.abs(x)) },
    // ステージ3 指数・対数
    { s: 2, q: 'e^x', a: 'e^x+C', w: ['xe^{x-1}+C', '\\dfrac{e^{x+1}}{x+1}+C', 'e^x\\log x+C'], f: Math.exp, F: Math.exp },
    { s: 2, q: '\\dfrac1x', a: '\\log|x|+C', w: ['-\\dfrac{1}{x^2}+C', '\\dfrac{1}{x^2}+C', 'x\\log|x|+C'], f: (x) => 1 / x, F: (x) => Math.log(Math.abs(x)) },
    { s: 2, q: '2^x', a: '\\dfrac{2^x}{\\log2}+C', w: ['2^x\\log2+C', '\\dfrac{2^{x+1}}{x+1}+C', 'x\\cdot2^{x-1}+C'], f: (x) => 2 ** x, F: (x) => 2 ** x / LN2 },
    { s: 2, q: '3e^x', a: '3e^x+C', w: ['3xe^{x-1}+C', 'e^{3x}+C', '\\dfrac{e^x}{3}+C'], f: (x) => 3 * Math.exp(x), F: (x) => 3 * Math.exp(x) },
    { s: 2, q: '\\dfrac2x', a: '2\\log|x|+C', w: ['-\\dfrac{2}{x^2}+C', '\\log|2x|+C', '\\dfrac{x^2}{2}+C'], f: (x) => 2 / x, F: (x) => 2 * Math.log(Math.abs(x)) },
    { s: 2, q: 'e^x+x', a: 'e^x+\\dfrac{x^2}{2}+C', w: ['e^x+1+C', 'e^x+x^2+C', 'xe^x+C'], f: (x) => Math.exp(x) + x, F: (x) => Math.exp(x) + x * x / 2 },
    // ステージ4 三角
    { s: 3, q: '\\cos x', a: '\\sin x+C', w: ['-\\sin x+C', '\\cos x+C', '-\\cos x+C'], f: Math.cos, F: Math.sin },
    { s: 3, q: '\\sin x', a: '-\\cos x+C', w: ['\\cos x+C', '-\\sin x+C', '\\sin x+C'], f: Math.sin, F: (x) => -Math.cos(x) },
    { s: 3, q: '\\dfrac{1}{\\cos^2x}', a: '\\tan x+C', w: ['-\\tan x+C', '\\dfrac{1}{\\sin^2x}+C', '\\dfrac{2\\sin x}{\\cos^3x}+C'], f: (x) => 1 / Math.cos(x) ** 2, F: Math.tan },
    { s: 3, q: '\\dfrac{1}{1+x^2}', a: '\\tan^{-1}x+C', w: ['\\log(1+x^2)+C', '\\sin^{-1}x+C', '-\\dfrac{2x}{(1+x^2)^2}+C'], f: (x) => 1 / (1 + x * x), F: Math.atan },
    { s: 3, q: '\\dfrac{1}{\\sqrt{1-x^2}}', a: '\\sin^{-1}x+C', w: ['\\tan^{-1}x+C', '\\sqrt{1-x^2}+C', '\\log\\sqrt{1-x^2}+C'], f: (x) => 1 / Math.sqrt(1 - x * x), F: Math.asin },
    { s: 3, q: '2\\sin x-3\\cos x', a: '-2\\cos x-3\\sin x+C', w: ['2\\cos x+3\\sin x+C', '-2\\cos x+3\\sin x+C', '2\\cos x-3\\sin x+C'], f: (x) => 2 * Math.sin(x) - 3 * Math.cos(x), F: (x) => -2 * Math.cos(x) - 3 * Math.sin(x) },
    // ステージ5 だけに出る問題（ミックス）
    { s: 4, q: '\\sinh x', a: '\\cosh x+C', w: ['-\\cosh x+C', '\\sinh x+C', '-\\sinh x+C'], f: sinh, F: cosh },
    { s: 4, q: '\\cosh x', a: '\\sinh x+C', w: ['-\\sinh x+C', '\\cosh x+C', '-\\cosh x+C'], f: cosh, F: sinh },
    { s: 4, q: '\\tan^2x', a: '\\tan x-x+C', w: ['\\dfrac{\\tan^3x}{3}+C', '\\tan x+C', '\\tan x+x+C'], f: (x) => Math.tan(x) ** 2, F: (x) => Math.tan(x) - x },
    { s: 4, q: '(x+1)^2', a: '\\dfrac{x^3}{3}+x^2+x+C', w: ['(x+1)^3+C', '2(x+1)+C', '\\dfrac{x^3}{3}+x+C'], f: (x) => (x + 1) ** 2, F: (x) => x ** 3 / 3 + x * x + x },
    { s: 4, q: 'e^x+\\dfrac2x', a: 'e^x+2\\log|x|+C', w: ['e^x-\\dfrac{2}{x^2}+C', 'xe^{x-1}+2\\log|x|+C', 'e^x+\\log|2x|+C'], f: (x) => Math.exp(x) + 2 / x, F: (x) => Math.exp(x) + 2 * Math.log(Math.abs(x)) },
  ];
  const ansList = (s) => POOL.filter((P) => P.s === s).map((P) => '$\\displaystyle\\int' + P.q + '\\,dx=' + P.a + '$').join('<br>');
  const TA_STAGES = [
    { name: '多項式', text: '多項式の 6 問。正しい不定積分を選ぼう（$C$ は積分定数）。',
      hint: '$\\displaystyle\\int x^a\\,dx=\\dfrac{x^{a+1}}{a+1}+C$：指数を $1$ 増やして、その数で割る。定数 $5$ の積分は $5x$。かけ算は展開してから。',
      answer: () => ansList(0) },
    { name: '分数・根号', text: '根号と分数の 6 問。$x^a$ の形に書き直してから！',
      hint: '$\\sqrt x=x^{\\frac12}$、$\\dfrac1{\\sqrt x}=x^{-\\frac12}$、$\\dfrac1{x^2}=x^{-2}$。指数に $1$ を<b>足す</b>（$-2+1=-1$）。$\\dfrac1x$ だけは $\\log|x|$。',
      answer: () => ansList(1) },
    { name: '指数・対数', text: '指数関数と $\\dfrac1x$ の 6 問。',
      hint: '$\\displaystyle\\int e^x\\,dx=e^x+C$、$\\displaystyle\\int a^x\\,dx=\\dfrac{a^x}{\\log a}+C$（微分ではかけた $\\log a$ で割る）、$\\displaystyle\\int\\dfrac1x\\,dx=\\log|x|+C$。',
      answer: () => ansList(2) },
    { name: '三角', text: '三角関数と逆三角関数の 6 問。マイナスに注意！',
      hint: '$\\displaystyle\\int\\sin x\\,dx=-\\cos x+C$、$\\displaystyle\\int\\cos x\\,dx=\\sin x+C$、$\\displaystyle\\int\\dfrac{dx}{\\cos^2x}=\\tan x+C$、$\\displaystyle\\int\\dfrac{dx}{1+x^2}=\\tan^{-1}x+C$、$\\displaystyle\\int\\dfrac{dx}{\\sqrt{1-x^2}}=\\sin^{-1}x+C$。',
      answer: () => ansList(3) },
    { name: '60秒ミックス', text: '全部の公式（双曲線関数も）をまぜた 60 秒タイムアタック！ 正解 7 問で★1、13 問で★2、20 問で★3。',
      hint: 'まちがえると正解が表示されて 1 秒ほど止まる。迷ったら、選択肢を微分して $f(x)$ に戻るかを考えよう。',
      answer: () => '公式の一覧は、この節の「覚える｜この節のまとめ」の表を見よう。このステージだけの問題：<br>' + ansList(4) },
  ];
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function initGameTA() {
    const root = $id('w-game-ta');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -3.3, xmax: 3.3, ymin: -3.2, ymax: 3.6, ratio: [0.62, 0.36] });
    const DUR = 60, BEST_KEY = 'calc2026-int-5-3-ta';
    const getBest = () => { try { return +(localStorage.getItem(BEST_KEY) || 0); } catch (e) { return 0; } };
    const setBest = (v) => { try { localStorage.setItem(BEST_KEY, String(v)); } catch (e) { /* noop */ } };
    const ctl = root.querySelector('.controls');
    const row = el('div', 'btn-row');
    const bStart = el('button', 'btn primary', 'スタート'), bNext = el('button', 'btn', '次のステージへ →');
    [bStart, bNext].forEach((b) => { b.type = 'button'; row.append(b); });
    ctl.append(row);
    const note = el('p', 'note-txt', 'グラフの青は問題の関数 f、答えるとオレンジで原始関数 F（C = 0）のグラフが出ます。F の傾きが f の高さになっているか見比べよう。');
    note.style.margin = '10px 0 0';
    ctl.append(note);
    const box = R(root, 'ans'), qBox = R(root, 'q');
    const btns = [0, 1, 2, 3].map(function () {
      const b = el('button', 'chip ta-chip'); b.type = 'button';
      const s = el('span'); b.append(s); b._s = s;
      b.addEventListener('click', () => answer(b));
      box.append(b); return b;
    });
    const st = { run: false, list: [], i: 0, cur: null, miss: 0, score: 0, t: 0, wait: 0, reveal: false, done: false };
    const conf = L.game.Confetti(root, plot);
    let game = null;
    game = L.game.GameShell(root, { key: '5-3:game', stages: TA_STAGES, idle: 'スタートを押すと始まります',
      onStage(k) { reset(k); typeset(R(root, 'mission')); } });
    // 「式」の行は使わない
    const fr = R(root, 'formula'); if (fr) fr.closest('.row').remove();
    const timed = () => game.k === 4;
    function showBest() { R(root, 'best').textContent = timed() ? getBest() + ' 問（60 秒）' : '—'; }
    function showProg() {
      R(root, 'prog').textContent = timed() ? '正解 ' + st.score + ' 問（まちがい ' + st.miss + '）'
        : '答えた数 ' + st.i + ' / ' + (st.list.length || 6) + ' 問（まちがい ' + st.miss + '）';
    }
    function showTime() {
      const t = timed() ? Math.max(0, DUR - st.t) : st.t;
      R(root, 'time').textContent = (timed() ? '残り ' : '') + t.toFixed(1) + ' 秒';
      R(root, 'bar').style.width = (timed() ? 100 * Math.max(0, DUR - st.t) / DUR : 100) + '%';
    }
    function reset() {
      st.run = false; st.done = false; st.list = []; st.i = 0; st.cur = null; st.miss = 0; st.score = 0; st.t = 0; st.wait = 0; st.reveal = false;
      btns.forEach((b) => { b.disabled = true; b.classList.remove('ok', 'ng'); b._s.textContent = ''; b._ok = false; });
      qBox.textContent = 'スタートを押すと問題が出ます';
      bStart.textContent = 'スタート'; bStart.disabled = false; bNext.hidden = true;
      showBest(); showProg(); showTime(); plot.invalidate();
    }
    function ask(P) {
      st.cur = P; st.reveal = false;
      setTex(qBox, '\\displaystyle\\int ' + P.q + '\\,dx=\\ ?');
      const opts = shuffle([{ t: P.a, ok: true }].concat(P.w.map((t) => ({ t, ok: false }))));
      btns.forEach((b, i) => { b.disabled = false; b.classList.remove('ok', 'ng'); b._ok = opts[i].ok; setTex(b._s, opts[i].t); });
      showProg(); plot.invalidate();
    }
    function next() {
      if (timed()) {
        let P;
        do { P = POOL[Math.floor(Math.random() * POOL.length)]; } while (st.cur && P === st.cur);
        ask(P);
      } else if (st.i < st.list.length) ask(st.list[st.i]);
      else finish();
    }
    function start() {
      reset();
      st.run = true;
      st.list = timed() ? [] : shuffle(POOL.filter((P) => P.s === game.k));
      bStart.textContent = 'やり直す';
      game.result('挑戦中…');
      next(); anim.kick();
    }
    function answer(b) {
      if (!st.run || st.wait > 0 || !st.cur) return;
      st.reveal = true;
      btns.forEach((x) => { x.disabled = true; if (x._ok) x.classList.add('ok'); });
      if (b._ok) { st.score++; st.wait = 0.5; game.result('○ 正解！', 'hit'); }
      else { st.miss++; b.classList.add('ng'); st.wait = 1.4; game.result('× 緑のボタンが正解。オレンジの原始関数の傾きが、青の高さになっているか確かめよう', 'miss'); }
      if (!timed()) st.i++;
      showProg(); plot.invalidate();
    }
    function finish() {
      st.run = false; st.done = true;
      btns.forEach((b) => { b.disabled = true; });
      bStart.textContent = 'もう一度';
      let n;
      if (timed()) {
        const best = getBest(), nb = st.score > best;
        if (nb) setBest(st.score);
        n = st.score >= 20 ? 3 : st.score >= 13 ? 2 : st.score >= 7 ? 1 : 0;
        qBox.textContent = 'タイムアップ！ ' + st.score + ' 問正解' + (nb ? '（最高記録！）' : '');
        game.result(n ? '⏱ ' + st.score + ' 問正解 ' + L.game.starStr(n) + (nb ? '　🎉 最高記録を更新' : '') : st.score + ' 問正解。7 問で★1。公式を復習してもう一度！', n ? 'hit' : 'miss');
        showBest();
      } else {
        n = st.miss === 0 ? 3 : st.miss <= 2 ? 2 : 1;
        qBox.textContent = 'ステージクリア！ ' + st.t.toFixed(1) + ' 秒';
        game.result('🏁 クリア ' + L.game.starStr(n) + '（まちがい ' + st.miss + ' 問、' + st.t.toFixed(1) + ' 秒）' + (n < 3 ? '　まちがい 0 で★3！' : ''), 'hit');
        bNext.hidden = game.k >= TA_STAGES.length - 1;
      }
      if (n) game.award(n);
      if (n === 3) conf.fire(plot.w / 2, plot.h / 3);
      showProg(); plot.invalidate();
    }
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.t += dt; showTime();
      if (st.wait > 0) { st.wait -= dt; if (st.wait <= 0) { st.wait = 0; if (!(timed() && st.t >= DUR)) next(); } }
      if (timed() && st.t >= DUR) { finish(); return false; }
      return st.run;
    });
    bStart.addEventListener('click', start);
    bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, TA_STAGES.length - 1)));
    plot.draw = function (g) {
      const c = g.c, P = st.cur;
      g.grid({ step: 1, stepY: 1, xlabel: 'x', ylabel: 'y' });
      if (P) {
        if (st.reveal) D.curve(g, P.F, { color: c.violet, width: 3 });
        D.curve(g, P.f, { color: c.primary, width: 3 });
        g.texPx('\\blue{y=' + P.q + '}', g.w - 10, g.h - (st.reveal ? 40 : 8), { align: 'right', valign: 'bottom', size: 15 });
        if (st.reveal) g.texPx('\\violet{y=' + P.a.replace('+C', '') + '}', g.w - 10, g.h - 8, { align: 'right', valign: 'bottom', size: 15 });
      }
      conf.draw(g);
    };
    game.setStage(0);
  }

  D.boot([
    [initFamily, 'w-family'],
    [initReverse, 'w-reverse'],
    [initCheck, 'w-check'],
    [initGameTA, 'w-game-ta'],
  ]);
})();
