/* 第5章 5.10節 数値積分：コンピュータで足す（試作） — 図
 * 依存: assets/common.js (Lab), assets/plot.js, diff/js/diff-common.js (Diff), integral/js/int-common.js (Int)
 *
 *   initNInt   … 3つの方法（左端・中点・台形・シンプソン）の図
 *   initErr    … n と誤差の両対数グラフ
 *   initPi     … 足し算で π を計算する（桁がそろっていく表）
 *   initEuler  … ゲームの物理（10・30・60 fps のボール落下）
 *   initDrift  … 加速度センサーのずれ ½εt²
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff, I = window.Int;
  const { el, num, setTex, slider, Plot, clamp } = L;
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
  // 数値積分（mode: 'left' | 'mid' | 'trap' | 'simp'）。シンプソンは n を偶数に切り上げる
  function quad(f, a, b, n, mode) {
    if (mode !== 'simp') return I.sum(f, a, b, n, mode);
    if (n % 2) n++;
    const h = (b - a) / n;
    let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
    return s * h / 3;
  }
  function commonPrefix(s, t) { let k = 0; while (k < s.length && k < t.length && s[k] === t[k]) k++; return k; }
  // s のうち t と先頭から一致する桁を緑にした TeX
  function digitsTeX(s, t) { const k = commonPrefix(s, t); return (k ? '\\teal{' + s.slice(0, k) + '}' : '') + s.slice(k); }
  // 0.000123 → 1.23\times10^{-4}
  function sciTeX(e) {
    if (!(e > 0)) return '0';
    let k = Math.floor(Math.log10(e)), m = e / Math.pow(10, k);
    if (m >= 9.995) { m /= 10; k++; }
    return k >= -2 ? fm(e, 4) : m.toFixed(2) + '\\times10^{' + k + '}';
  }

  // 公式では積分できない関数（本当の値は高い精度の数値積分）
  const G = 0.746824132812427, SI = 1.851937051982466;
  const fG = (x) => Math.exp(-x * x), fP = (x) => 4 / (1 + x * x), fS = (x) => (Math.abs(x) < 1e-12 ? 1 : Math.sin(x) / x);

  /* ==========================================================
     近似の形（左端・中点・台形・シンプソン）を描く共通部品
       approxP(f, a, b, n, mode) … 上の端の形 P(x)（区間ごと：水平・線分・放物線）
       gaps(f, P, a, b, n)       … はみ出し（P > f）と足りない（P < f）の面積
       drawApprox(g, f, a, b, n, mode, o)
         本当の面積（青のうす塗り）・近似した図形（赤）・すきま（はみ出し＝赤、足りない＝緑）・曲線
     ========================================================== */
  const MODES = [
    { tex: '\\text{左端}', m: 'left' }, { tex: '\\text{中点}', m: 'mid' },
    { tex: '\\text{台形}', m: 'trap' }, { tex: '\\text{シンプソン}', m: 'simp' },
  ];
  const evenN = (n, mode) => (mode === 'simp' && n % 2 ? n + 1 : n);
  function approxP(f, a, b, n, mode) {
    const h = (b - a) / n;
    return function (x) {
      if (mode === 'simp') {
        let k = Math.floor((x - a) / (2 * h)); k = clamp(k, 0, n / 2 - 1);
        const x0 = a + 2 * k * h, x1 = x0 + h, x2 = x1 + h, y0 = f(x0), y1 = f(x1), y2 = f(x2);
        return y0 * (x - x1) * (x - x2) / (2 * h * h) - y1 * (x - x0) * (x - x2) / (h * h) + y2 * (x - x0) * (x - x1) / (2 * h * h);
      }
      let k = Math.floor((x - a) / h); k = clamp(k, 0, n - 1);
      const x0 = a + k * h, x1 = x0 + h;
      if (mode === 'left') return f(x0);
      if (mode === 'right') return f(x1);
      if (mode === 'mid') return f(x0 + h / 2);
      return f(x0) + (f(x1) - f(x0)) * (x - x0) / h;
    };
  }
  // 区間ごとに細かく分けて、はみ出し・足りない面積を数える
  function gaps(f, P, a, b, n) {
    const h = (b - a) / n, m = Math.max(40, Math.ceil(4000 / n));
    let over = 0, under = 0;
    for (let k = 0; k < n; k++) {
      const x0 = a + k * h, dx = h / m;
      for (let i = 0; i < m; i++) {
        const xa = x0 + i * dx, xb = xa + dx, xm = xa + dx / 2;
        const da = P(xa + 1e-12) - f(xa), db = P(xb - 1e-12) - f(xb), dm = P(xm) - f(xm);
        const d = (da + 4 * dm + db) / 6 * dx;     // シンプソンで小区間の面積
        if (d > 0) over += d; else under -= d;
      }
    }
    return { over, under };
  }
  // 区間の境目を必ず含む x の列
  function xsFor(a, b, n, per) {
    const h = (b - a) / n, xs = [];
    for (let k = 0; k < n; k++) for (let i = 0; i <= per; i++) xs.push(a + k * h + h * i / per + (i === 0 ? 1e-9 : i === per ? -1e-9 : 0));
    return xs;
  }
  function band(g, xs, upper, lower, col, alpha) {
    const ctx = g.ctx;
    ctx.save(); ctx.beginPath();
    xs.forEach((x, i) => { const px = g.X(x), py = g.Y(upper(x)); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
    for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(g.X(xs[i]), g.Y(lower(xs[i])));
    ctx.closePath(); ctx.globalAlpha = alpha; ctx.fillStyle = col; ctx.fill(); ctx.restore();
  }
  function drawApprox(g, f, a, b, n, mode, o) {
    o = o || {};
    const c = g.c, h = (b - a) / n, P = approxP(f, a, b, n, mode);
    const per = Math.max(6, Math.ceil(240 / n)), xs = xsFor(a, b, n, per);
    I.fill(g, f, a, b, { alpha: 0.13 });
    band(g, xs, P, () => 0, c.accent, 0.1);
    if (o.gaps !== false) {
      band(g, xs, P, (x) => Math.min(P(x), f(x)), c.accent, 0.55);      // はみ出し
      band(g, xs, (x) => Math.max(P(x), f(x)), P, c.teal, 0.5);          // 足りない
    }
    // 近似した図形の線
    const lw = n > 30 ? 1 : 1.8;
    for (let k = 0; k <= n; k++) {
      const x = a + k * h, e = 1e-9, top = k === 0 ? P(x + e) : k === n ? P(x - e) : Math.max(P(x - e), P(x + e));
      const odd = mode === 'simp' && k % 2 === 1;
      g.line(x, 0, x, top, { color: c.accent, width: odd ? 1 : lw, dash: odd ? [3, 3] : null });
    }
    g.poly(xs.map((x) => [x, P(x)]), { color: c.accent, width: 2 });
    D.curve(g, f, { x0: a, x1: b, color: c.primary, width: 2.6 });
    // 高さを決めた点
    if (n <= 24) {
      const pts = [];
      if (mode === 'mid') for (let k = 0; k < n; k++) pts.push(a + (k + 0.5) * h);
      else if (mode === 'left') for (let k = 0; k < n; k++) pts.push(a + k * h);
      else for (let k = 0; k <= n; k++) pts.push(a + k * h);
      pts.forEach((x) => g.dot(x, f(x), { r: n > 12 ? 2.5 : 3.5, color: c.accent, stroke: false }));
    }
    return P;
  }

  /* ==========================================================
     5.10(2) 公式の図（n = 4、点の名前つき）
     ========================================================== */
  function initFormulaFigs() {
    const f = (x) => 1.2 + 0.35 * x + 0.8 * Math.sin(1.1 * x), a = 0, b = 4, n = 4;
    document.querySelectorAll('canvas[data-fig]').forEach(function (cv) {
      const mode = cv.dataset.fig;
      const plot = new Plot(cv, { xmin: -0.45, xmax: 4.55, ymin: -0.85, ymax: 3.35, height: (w) => clamp(w * 0.5, 190, 270) });
      plot.draw = function (g) {
        const c = g.c;
        g.grid({ step: 1, labels: false });
        drawApprox(g, f, a, b, n, mode, { gaps: false });
        const lab = (s, x, y, o) => g.tex(s, x, y, Object.assign({ size: 13, align: 'center' }, o));
        if (mode === 'mid') {
          for (let k = 1; k <= n; k++) {
            const m = a + (k - 0.5);
            g.line(m, 0, m, f(m), { color: c.accent, width: 1, dash: [3, 3] });
            lab('\\red{f(m_' + k + ')}', m, f(m), { dy: -14 });
            lab('m_' + k, m, 0, { valign: 'top', dy: 6, color: c.muted });
          }
          lab('a', 0, 0, { valign: 'top', dy: 6, color: c.muted }); lab('b', 4, 0, { valign: 'top', dy: 6, color: c.muted });
        } else {
          for (let k = 0; k <= n; k++) {
            lab('\\red{f_' + k + '}', k, f(k), { dy: -14, dx: k === 0 ? 10 : k === n ? -10 : 0 });
            lab('x_' + k, k, 0, { valign: 'top', dy: 6, color: c.muted });
          }
        }
        if (mode === 'simp') { lab('\\red{\\text{かたまり }1}', 1, 0.55); lab('\\red{\\text{かたまり }2}', 3, 0.55); }
        // 幅 h
        const yh = -0.62;
        g.arrow(0.5, yh, 0.04, yh, { color: c.accent, width: 1.5, head: 8 });
        g.arrow(0.5, yh, 0.96, yh, { color: c.accent, width: 1.5, head: 8 });
        lab('\\red{h}', 0.5, yh, { dy: -10 });
        const cap = mode === 'mid' ? '\\text{長方形の高さ}=\\text{真ん中の値}' : mode === 'trap' ? '\\text{となりの点を線分でつなぐ}' : '\\text{3点ずつ放物線でつなぐ}';
        g.texPx(cap, g.w - 8, 6, { align: 'right', valign: 'top', size: 13, color: c.accent });
        g.texPx('\\blue{y=f(x)}', 8, 6, { align: 'left', valign: 'top', size: 13 });
      };
      plot.invalidate();
    });
  }

  /* ==========================================================
     5.10(2) 例の図（使った点・高さ・すきま）
     ========================================================== */
  function readGap(root, f, a, b, n, mode, exact, exTeX, valTeX) {
    const P = approxP(f, a, b, n, mode), gp = gaps(f, P, a, b, n), v = quad(f, a, b, n, mode);
    tex(root, 'val', '\\red{' + (valTeX || fm(v, 5)) + '}\\quad(\\text{本当は }' + exTeX + ')');
    const sg = (x) => (x < 0 ? '-' : '') + sciTeX(Math.abs(x));
    tex(root, 'gap', '\\red{\\text{はみ出し }' + sciTeX(gp.over) + '}\\quad\\teal{\\text{足りない }' + sciTeX(gp.under) + '}');
    tex(root, 'err', '\\text{はみ出し}-\\text{足りない}=' + sg(v - exact));
  }
  function initExample(id, o) {
    const root = $id(id);
    const st = { m: o.modes[0].m };
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.7, 0.46] }, o.view));
    chipRow(R(root, 'modes'), o.modes, 0, (it) => { st.m = it.m; update(); });
    function update() { const md = o.modes.find((x) => x.m === st.m); readGap(root, o.f, o.a, o.b, o.n, st.m, o.exact, o.exTeX, md.val); plot.invalidate(); }
    plot.draw = function (g) {
      const c = g.c, n = o.n, h = (o.b - o.a) / n;
      g.grid({ step: o.step, stepY: o.stepY, xlabel: 'x', ylabel: 'y' });
      drawApprox(g, o.f, o.a, o.b, n, st.m);
      const md = o.modes.find((x) => x.m === st.m);
      md.pts.forEach(function (p) {
        g.tex(p[1], p[0], o.f(p[0]), { color: c.accent, size: 15, align: p[2] || 'center', dx: p[2] === 'left' ? 8 : p[2] === 'right' ? -8 : 0, dy: -14 });
      });
      g.texPx('\\blue{' + o.lab + '}', g.w - 8, 6, { align: 'right', valign: 'top', size: 14 });
    };
    update();
  }
  function initExamples() {
    const X2 = { f: (x) => x * x, a: 0, b: 1, n: 2, exact: 1 / 3, exTeX: '\\frac13', lab: 'y=x^2', step: 0.25, stepY: 0.25,
      view: { xmin: -0.14, xmax: 1.14, ymin: -0.1, ymax: 1.18 },
      modes: [
        { tex: '\\text{中点}', m: 'mid', val: '\\frac{5}{16}=0.3125', pts: [[0.25, '\\frac1{16}'], [0.75, '\\frac9{16}', 'right']] },
        { tex: '\\text{台形}', m: 'trap', val: '\\frac38=0.375', pts: [[0, '0', 'left'], [0.5, '\\frac14'], [1, '1', 'right']] },
        { tex: '\\text{シンプソン}', m: 'simp', val: '\\frac13', pts: [[0, '0', 'left'], [0.5, '\\frac14'], [1, '1', 'right']] },
      ] };
    const PI4 = { f: fP, a: 0, b: 1, n: 4, exact: Math.PI, exTeX: '\\pi=3.14159', lab: 'y=\\dfrac{4}{1+x^2}', step: 0.25, stepY: 1,
      view: { xmin: -0.14, xmax: 1.14, ymin: -0.35, ymax: 4.7 },
      modes: [
        { tex: '\\text{台形}', m: 'trap', val: '3.13118', pts: [[0, '4', 'left'], [0.25, '3.765'], [0.5, '3.2'], [0.75, '2.56'], [1, '2', 'right']] },
        { tex: '\\text{シンプソン}', m: 'simp', val: '3.14157', pts: [[0, '4', 'left'], [0.25, '3.765'], [0.5, '3.2'], [0.75, '2.56'], [1, '2', 'right']] },
      ] };
    if ($id('w-ex1')) initExample('w-ex1', X2);
    if ($id('w-ex2')) initExample('w-ex2', PI4);
  }

  /* ==========================================================
     5.10(3) n を増やすと、すきまはどう減る？
     ========================================================== */
  function initNInt() {
    const root = $id('w-nint'), cvs = root.querySelectorAll('canvas');
    const FNS = [
      { tex: 'e^{-x^2}', f: fG, a: 0, b: 1, exact: G, ex: '0.74682413', lab: 'y=e^{-x^2}', view: { xmin: -0.12, xmax: 1.12, ymin: -0.1, ymax: 1.12 }, st: 0.25, sy: 0.25 },
      { tex: '\\dfrac{4}{1+x^2}', f: fP, a: 0, b: 1, exact: Math.PI, ex: '\\pi=3.14159265', lab: 'y=\\dfrac{4}{1+x^2}', view: { xmin: -0.12, xmax: 1.12, ymin: -0.4, ymax: 4.5 }, st: 0.25, sy: 1 },
      { tex: '\\dfrac{\\sin x}{x}', f: fS, a: 0, b: Math.PI, exact: SI, ex: '1.85193705', lab: 'y=\\dfrac{\\sin x}{x}', view: { xmin: -0.35, xmax: 3.6, ymin: -0.16, ymax: 1.12 }, st: 0.5, sy: 0.25 },
    ];
    const st = { k: 0, m: 2, n: 2 };
    const F = () => FNS[st.k], M = () => MODES[st.m];
    const plot = new Plot(cvs[0], Object.assign({ ratio: [0.8, 0.46] }, F().view));
    const pg = new Plot(cvs[1], { xmin: F().view.xmin, xmax: F().view.xmax, ymin: -1, ymax: 1, ratio: [0.6, 0.26] });
    const sn = slider(root.querySelector('.controls'), { tex: '\\red{n}', min: 1, max: 32, step: 1, value: st.n, color: 'accent', aria: '分ける数 n' });
    sn.on((v) => { st.n = v; update(); });
    chipRow(R(root, 'fns'), FNS, st.k, (it, i) => { st.k = i; plot.setView(F().view); update(); });
    chipRow(R(root, 'modes'), MODES, st.m, (it, i) => { st.m = i; update(); });
    let scale = 1;
    function update() {
      const f = F(), m = M().m, n = evenN(st.n, m);
      // 拡大図の縦の範囲は、n = 2 のときのすきまの大きさに合わせて固定（n を増やすと細くなるのが見える）
      const P2 = approxP(f.f, f.a, f.b, 2, m);
      scale = 0;
      for (let i = 0; i <= 400; i++) { const x = f.a + (f.b - f.a) * i / 400; scale = Math.max(scale, Math.abs(P2(x) - f.f(x))); }
      scale = scale || 1;
      pg.setView({ xmin: f.view.xmin, xmax: f.view.xmax, ymin: -scale * 1.15, ymax: scale * 1.45 });
      const P = approxP(f.f, f.a, f.b, n, m), gp = gaps(f.f, P, f.a, f.b, n), v = quad(f.f, f.a, f.b, n, m);
      tex(root, 'val', '\\red{' + digitsTeX(v.toFixed(8), f.exact.toFixed(8)) + '}\\quad(n=' + n + ')');
      tex(root, 'exact', f.ex + '\\cdots');
      tex(root, 'gap', '\\red{\\text{はみ出し }' + sciTeX(gp.over) + '}\\quad\\teal{\\text{足りない }' + sciTeX(gp.under) + '}');
      tex(root, 'err', '\\text{はみ出し}-\\text{足りない}=' + (v - f.exact < 0 ? '-' : '') + sciTeX(Math.abs(v - f.exact)));
      let s;
      if (m === 'left') s = '左端の長方形は、グラフが下がる所でいつもはみ出します（赤）。$n$ を2倍にしても、すきまの合計は半分にしかなりません。';
      else if (m === 'mid') s = '中点の長方形は、1本の中で「はみ出し」と「足りない」が打ち消し合います。$n$ を2倍にすると、すきまの幅も高さも半分で、誤差は約 $\\frac14$。';
      else if (m === 'trap') s = '台形は、曲線の曲がりの分だけすきまができます。$n$ を2倍にすると、すきまの幅も高さも半分で、誤差は約 $\\frac14$。';
      else s = '放物線は曲線にほとんど重なり、すきまは上の図では見えません。下の拡大図でも、$n$ を増やすとすぐに平らになります（$n$ を2倍で誤差は約 $\\frac1{16}$）。';
      setHTML(R(root, 'how'), s + (m === 'simp' && st.n % 2 ? '　（シンプソンは $n$ が偶数なので $n=' + n + '$）' : ''));
      plot.invalidate(); pg.invalidate();
    }
    plot.draw = function (g) {
      const f = F();
      g.grid({ step: f.st, stepY: f.sy, xlabel: 'x', ylabel: 'y' });
      drawApprox(g, f.f, f.a, f.b, evenN(st.n, M().m), M().m);
      if (f.b === Math.PI) g.tex('x=\\pi', Math.PI, 0, { color: g.c.muted, size: 13, align: 'left', valign: 'top', dx: 4, dy: 18 });
      g.texPx('\\blue{' + f.lab + '}', g.w - 10, 8, { align: 'right', valign: 'top', size: 15 });
    };
    pg.draw = function (g) {
      const c = g.c, f = F(), m = M().m, n = evenN(st.n, m), P = approxP(f.f, f.a, f.b, n, m);
      const d = (x) => P(x) - f.f(x), xs = xsFor(f.a, f.b, n, Math.max(6, Math.ceil(300 / n)));
      g.line(g.xmin, 0, g.xmax, 0, { color: c.axis, width: 1.2 });
      band(g, xs, (x) => Math.max(0, d(x)), () => 0, c.accent, 0.55);
      band(g, xs, () => 0, (x) => Math.min(0, d(x)), c.teal, 0.5);
      g.poly(xs.map((x) => [x, d(x)]), { color: c.text, width: 1 });
      g.texPx('\\text{すきまの拡大（}\\red{\\text{はみ出し}}\\text{ が上、}\\teal{\\text{足りない}}\\text{ が下）}', 6, 4, { align: 'left', valign: 'top', size: 12, color: c.muted });
      g.texPx('\\text{縦の範囲 }\\pm' + sciTeX(scale), g.w - 6, g.h - 4, { align: 'right', valign: 'bottom', size: 12, color: c.muted });
    };
    update();
  }

  /* ==========================================================
     5.10(4) n を増やすと、誤差はどうなる？（両対数）
     ========================================================== */
  function initErr() {
    const root = $id('w-err');
    const FNS = [
      { tex: '\\displaystyle\\int_0^1e^{-x^2}dx', f: fG, a: 0, b: 1, exact: G },
      { tex: '\\displaystyle\\int_0^\\pi\\frac{\\sin x}{x}dx', f: fS, a: 0, b: Math.PI, exact: SI },
    ];
    const METH = [
      { m: 'left', name: '左端', col: 'accent', ord: '\\dfrac1n' },
      { m: 'mid', name: '中点', col: 'violet', ord: '\\dfrac1{n^2}' },
      { m: 'trap', name: '台形', col: 'amber', ord: '\\dfrac1{n^2}' },
      { m: 'simp', name: 'シンプソン', col: 'teal', ord: '\\dfrac1{n^4}' },
    ];
    // グラフの中の名前（線から離れた空いている所に置く）
    const LABELS = [
      { i: 0, at: 2.75, tex: '\\red{\\text{左端}\\ \\dfrac1n}', dy: -20 },
      { i: 1, at: 2.75, tex: '\\amber{\\text{台形}}\\cdot\\violet{\\text{中点}}\\ \\dfrac1{n^2}', dy: 22 },
      { i: 3, at: 1.55, tex: '\\teal{\\text{シンプソン}\\ \\dfrac1{n^4}}', dy: 22 },
    ];
    const lg = (e) => (e > 0 ? Math.max(-16.5, Math.log10(e)) : -16.5);
    const st = { k: 0, p: 1 };
    let S = [];
    function build() {
      const f = FNS[st.k];
      S = METH.map(function (M) {
        const pts = [], seen = {};
        for (let p = 0; p <= 3.0001; p += 0.01) {
          let n = Math.round(Math.pow(10, p));
          if (M.m === 'simp') n = Math.max(2, n + (n % 2));
          if (seen[n]) continue; seen[n] = 1;
          pts.push([Math.log10(n), lg(Math.abs(quad(f.f, f.a, f.b, n, M.m) - f.exact))]);
        }
        return pts;
      });
    }
    const at = (P, x) => { let best = P[0]; P.forEach((q) => { if (Math.abs(q[0] - x) < Math.abs(best[0] - x)) best = q; }); return best[1]; };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.32, xmax: 3.12, ymin: -17.2, ymax: 0.9, ratio: [0.7, 0.44] });
    const sp = slider(root.querySelector('.controls'), { tex: '\\red{n}', min: 0, max: 3, step: 0.1, value: st.p, color: 'accent', aria: '分ける数 n（10 の何乗か）', fmt: (v) => String(Math.round(Math.pow(10, v))) });
    sp.on((v) => { st.p = v; update(); });
    chipRow(R(root, 'fns'), FNS, 0, (it, i) => { st.k = i; build(); update(); });
    function update() {
      const f = FNS[st.k], n = Math.round(Math.pow(10, st.p));
      METH.forEach(function (M, i) {
        const nn = M.m === 'simp' ? Math.max(2, n + (n % 2)) : n;
        const e = Math.abs(quad(f.f, f.a, f.b, nn, M.m) - f.exact), e2 = Math.abs(quad(f.f, f.a, f.b, 2 * nn, M.m) - f.exact);
        const r = e2 > 0 && e > 1e-13 ? e / e2 : NaN;
        tex(root, 'e' + i, (M.col === 'accent' ? '\\red' : '\\' + M.col) + '{' + sciTeX(e) + '}' +
          (M.m === 'simp' && n % 2 ? '\\ (n=' + nn + ')' : '') + (isFinite(r) ? '\\quad n\\text{ を2倍で }\\dfrac{1}{' + fm(r, 1) + '}' : ''));
      });
      let s;
      if (st.p <= 0.6) s = '$n$ が小さいうちは、どの方法も誤差が大きめです。右へ（$n$ を大きく）動かしてみましょう。';
      else if (st.p <= 2.4) s = '直線の傾きを見ましょう。$n$ が10倍になると、左端は誤差が $\\frac1{10}$、中点・台形は $\\frac1{100}$、シンプソンは $\\frac1{10000}$（縦に1目盛り・2目盛り・4目盛り下がる）。';
      else s = 'シンプソンは $n=1000$ で誤差が $10^{-15}$ くらい。コンピュータは数を16桁くらいでしか覚えていないので（4.9節の丸め誤差）、これ以上 $n$ を増やしても正確にはなりません。';
      setHTML(R(root, 'how'), s);
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ stepX: 1, stepY: 1, labels: false, axes: false });
      for (let p = 0; p <= 3; p++) g.texPx(String(Math.pow(10, p)), g.X(p), g.h - 4, { align: 'center', valign: 'bottom', size: 12, color: c.muted });
      for (let q = -16; q <= 0; q += 4) if (g.Y(q) > 20 && g.Y(q) < g.h - 24) g.texPx(q === 0 ? '1' : '10^{' + q + '}', 4, g.Y(q), { align: 'left', size: 12, color: c.muted });
      g.texPx('\\text{誤差（上ほど大きい）}', 54, 6, { align: 'left', valign: 'top', size: 13, color: c.muted });
      g.texPx('\\red{n}\\text{（分ける数）→}', g.w - 8, g.h - 22, { align: 'right', valign: 'bottom', size: 13, color: c.muted });
      METH.forEach(function (M, i) { g.poly(S[i], { color: c[M.col], width: M.m === 'simp' ? 2.8 : 2.2 }); });
      LABELS.forEach((o) => g.tex(o.tex, o.at, at(S[o.i], o.at), { size: 14, align: 'right', dy: o.dy }));
      const n = Math.round(Math.pow(10, st.p));
      g.line(st.p, g.ymin, st.p, g.ymax, { color: c.accent, width: 1.2, dash: [4, 4] });
      METH.forEach(function (M, i) {
        const nn = M.m === 'simp' ? Math.max(2, n + (n % 2)) : n;
        g.dot(Math.log10(nn), at(S[i], Math.log10(nn)), { r: 5, color: c[M.col] });
      });
    };
    build();
    update();
  }

  /* ==========================================================
     5.10(4) 足し算で π を計算する
     ========================================================== */
  function initPi() {
    const root = $id('w-pi'), body = R(root, 'rows'), bD = R(root, 'dbl');
    const PI = Math.PI.toFixed(12);
    let n = 2;
    const good = (s) => Math.max(0, commonPrefix(s, PI) - 2);
    function addRow() {
      const t = quad(fP, 0, 1, n, 'trap').toFixed(12), s = quad(fP, 0, 1, n, 'simp').toFixed(12);
      const tr = el('tr', '', '<th>$' + n + '$</th><td>$' + digitsTeX(t, PI) + '$</td><td>$' + digitsTeX(s, PI) + '$</td>');
      body.append(tr); typeset(tr);
      setHTML(R(root, 'how'), '$n=' + n + '$：台形は小数第 ' + good(t) + ' 位まで、シンプソンは小数第 ' + good(s) + ' 位まで正しい（緑の桁）。' +
        (n >= 1024 ? '　ここまでにしましょう（$f$ の値を $1025$ 個足しました）。' : '　$n$ を2倍にすると、シンプソンは1回に1〜2桁ずつ正しい桁が増えます。'));
      bD.disabled = n >= 1024;
    }
    bD.addEventListener('click', () => { if (n < 1024) { n *= 2; addRow(); } });
    R(root, 'reset').addEventListener('click', () => { body.innerHTML = ''; n = 2; addRow(); });
    addRow();
  }

  /* ==========================================================
     5.10(5) ゲームの物理：10・30・60 fps のボール落下
       毎フレーム v ← v + aΔt, x ← x + vΔt（a = 10）
       N フレーム後 x = 5Δt²N(N+1) = 5t²(1 + 1/N)
     ========================================================== */
  function initEuler() {
    const root = $id('w-euler'), cvs = root.querySelectorAll('canvas');
    const FPS = [10, 30, 60];
    const st = { t: 1, play: false, sel: 1 };
    const frames = (fps, t) => Math.floor(t * fps + 1e-9);
    const xGame = (fps, t) => { const N = frames(fps, t), dt = 1 / fps; return 5 * dt * dt * N * (N + 1); };
    const pB = new Plot(cvs[0], { xmin: -0.75, xmax: 3.55, ymin: -6.3, ymax: 1.5, ratio: [0.7, 0.45] });
    const pV = new Plot(cvs[1], { xmin: -0.07, xmax: 1.06, ymin: -1.3, ymax: 11.9, ratio: [0.6, 0.36] });
    const stt = slider(root.querySelector('.controls'), { tex: 't', min: 0, max: 1, step: 0.01, value: st.t, color: 'primary', aria: '時刻 t（秒）', fmt: (v) => num(v, 2) + ' 秒' });
    stt.on((v) => { stop(); st.t = v; update(); });
    chipRow(R(root, 'fps'), FPS.map((f) => ({ tex: f + '\\text{ fps}', f })), st.sel, (it, i) => { st.sel = i; update(); });
    const bP = R(root, 'play');
    const show = () => { bP.textContent = st.play ? '⏸ 止める' : '▶ 落とす'; };
    const stop = () => { if (st.play) { st.play = false; show(); } };
    const anim = L.animate(root, function (dt) {
      if (!st.play) return false;
      st.t = Math.min(1, st.t + dt * 0.4);
      if (st.t >= 1) { st.play = false; show(); }
      update();
      return st.play;
    });
    bP.addEventListener('click', () => { st.play = !st.play; if (st.play && st.t >= 1) st.t = 0; show(); if (st.play) anim.kick(); });
    show();
    function update() {
      stt.set(st.t);
      const t = st.t;
      tex(root, 'dist', '\\begin{array}{l}' + FPS.map((f) => f + '\\text{ fps}：' + fm(xGame(f, t), 3) + '\\text{ m}').join('\\\\') +
        '\\\\ \\blue{\\text{本当}：5t^2=' + fm(5 * t * t, 3) + '\\text{ m}}\\end{array}');
      const f = FPS[st.sel];
      setHTML(R(root, 'how'), '下のグラフ：$' + f + '$ fps の1フレームは $\\Delta t=\\frac{1}{' + f + '}$ 秒。赤い長方形（高さはそのフレームで更新した速さ $v$）の面積の和が、ゲームの中で落ちた距離です。' +
        '青い三角形（本当の距離）より、階段の角の分だけ多くなります。' + (t >= 0.999 ? '　1秒後のずれは $5\\times\\frac{1}{N}$ m（$N$ はフレーム数）。' : ''));
      pB.invalidate(); pV.invalidate();
    }
    pB.draw = function (g) {
      const c = g.c, t = st.t;
      for (let k = 1; k <= 6; k++) {
        g.line(-0.45, -k, 3.45, -k, { color: c.grid, width: 1 });
        g.tex(k + '\\text{ m}', -0.5, -k, { align: 'right', size: 12, color: c.muted });
      }
      g.line(-0.45, 0, 3.45, 0, { color: c.axis, width: 1.5 });
      g.line(-0.45, -5, 3.45, -5, { color: c.teal, width: 1.2, dash: [5, 4] });
      const cols = FPS.map((f) => ({ x: xGame(f, t), lab: f + '\\text{ fps}', col: c.accent, fps: f })).concat([{ x: 5 * t * t, lab: '\\text{本当}', col: c.primary }]);
      cols.forEach(function (o, i) {
        g.tex(o.lab, i, 0, { align: 'center', valign: 'bottom', dy: -6, size: 13, color: o.col });
        if (o.fps) {   // 各フレームの位置（残像）
          const N = frames(o.fps, t), dt = 1 / o.fps;
          if (o.fps <= 10) for (let k = 1; k < N; k++) g.dot(i, -5 * dt * dt * k * (k + 1), { r: 2.2, color: o.col, stroke: false });
        }
        g.dot(i, -o.x, { r: 8, color: o.col });
      });
    };
    pV.draw = function (g) {
      const c = g.c, ctx = g.ctx, t = st.t, f = FPS[st.sel], dt = 1 / f, N = frames(f, t);
      g.grid({ step: 0.1, stepY: 2, xlabel: 't\\ (秒)', ylabel: 'v' });
      I.fill(g, (u) => 10 * u, 0, t, { alpha: 0.2 });
      for (let k = 1; k <= N; k++) {
        const x0 = (k - 1) * dt, x1 = k * dt, y = 10 * k * dt;
        ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = c.accent;
        ctx.fillRect(g.X(x0), g.Y(y), g.X(x1) - g.X(x0), g.Y(0) - g.Y(y)); ctx.restore();
        ctx.save(); ctx.strokeStyle = c.accent; ctx.lineWidth = f > 30 ? 0.7 : 1.2;
        ctx.strokeRect(g.X(x0), g.Y(y), g.X(x1) - g.X(x0), g.Y(0) - g.Y(y)); ctx.restore();
      }
      D.curve(g, (u) => 10 * u, { x0: 0, x1: 1, color: c.primary, width: 2.5 });
      g.tex('v=10t', 0.5, 5, { color: c.primary, size: 14, align: 'right', dx: -10, dy: -12 });
      g.line(t, 0, t, 11, { color: c.muted, width: 1, dash: [4, 4] });
    };
    update();
  }

  /* ==========================================================
     5.10(5) 加速度センサーのずれ：位置では ½εt²
     ========================================================== */
  function initDrift() {
    const root = $id('w-drift');
    const st = { e: 0.01, t: 60 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -40, xmax: 640, ymin: -200, ymax: 2000, ratio: [0.8, 0.46] });
    const ctl = root.querySelector('.controls');
    const se = slider(ctl, { tex: '\\red{\\varepsilon}', min: 0.001, max: 0.05, step: 0.001, value: st.e, color: 'accent', aria: '加速度のずれ ε', fmt: (v) => num(v, 3) });
    const stt = slider(ctl, { tex: 't', min: 0, max: 600, step: 5, value: st.t, color: 'primary', aria: '時間 t（秒）', fmt: (v) => v + ' 秒' });
    se.on((v) => { st.e = v; update(); });
    stt.on((v) => { st.t = v; update(); });
    const nice = (v) => { const k = Math.pow(10, Math.floor(Math.log10(v))), m = v / k; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * k; };
    function update() {
      const e = st.e, t = st.t, ymax = 0.5 * e * 600 * 600 * 1.12;
      plot.setView({ ymin: -ymax * 0.1, ymax });
      tex(root, 'v', '\\red{\\varepsilon}t=' + fm(e, 3) + '\\times' + t + '=' + fm(e * t, 2) + '\\ \\mathrm{m/s}');
      tex(root, 'x', '\\dfrac12\\red{\\varepsilon}t^2=\\dfrac12\\times' + fm(e, 3) + '\\times' + t + '^2=' + fm(0.5 * e * t * t, 1) + '\\ \\mathrm{m}');
      setHTML(R(root, 'how'), '時間が2倍になると、位置のずれは $2^2=4$ 倍。$10$ 分（$600$ 秒）では $' + fm(0.5 * e * 360000, 0) + '$ m もずれます。ずれ $\\varepsilon$ を小さくしても、$t^2$ でふくらむことは変わりません。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, e = st.e, t = st.t, f = (u) => 0.5 * e * u * u;
      g.grid({ step: 60, stepY: nice(g.ymax / 5), xlabel: 't\\ (秒)', ylabel: 'ずれ\\ (\\mathrm{m})' });
      D.curve(g, f, { x0: 0, x1: 600, color: c.accent, width: 3 });
      g.line(t, 0, t, f(t), { color: c.muted, width: 1.2, dash: [4, 4] });
      g.line(0, f(t), t, f(t), { color: c.muted, width: 1.2, dash: [4, 4] });
      g.dot(t, f(t), { r: 6, color: c.accent });
      g.tex('\\dfrac12\\varepsilon t^2', 560, f(560), { color: c.accent, size: 15, align: 'right', dx: -10, dy: -6 });
    };
    update();
  }

  /* ==========================================================
     5.10(5) チャレンジ：近似値を当てろ（'5-10:game'）
     ========================================================== */
  function parseNum(str) {
    let s = String(str || '').trim().replace(/[０-９．]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
      .replace(/[−ー－]/g, '-').replace(/[／]/g, '/').replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/\s+/g, '');
    if (!s) return NaN;
    s = s.replace(/π|pi/gi, 'P').replace(/(\d|\))P/g, '$1*P').replace(/P(\d|\()/g, 'P*$1').replace(/P/g, '(' + Math.PI + ')');
    if (!/^[0-9.+\-*/()e]*$/.test(s)) return NaN;
    let v;
    try { v = Function('"use strict";return (' + s + ');')(); } catch (e) { return NaN; }
    return typeof v === 'number' && isFinite(v) ? v : NaN;
  }
  const near = (v, a, t) => Math.abs(v - a) <= t;
  const GSTAGES = [
    { name: '台形', f: (x) => x * x, a: 0, b: 2, n: 2, mode: 'trap', lab: 'y=x^2', view: { xmin: -0.25, xmax: 2.3, ymin: -0.4, ymax: 4.6 }, st: 0.5, sy: 1,
      ans: 3, tol: 0.005, ph: '例：2.5',
      text: '$\\displaystyle\\int_0^2x^2\\,dx$ を、$n=2$ の<b>台形公式</b>で近似すると、いくつ？',
      hint: '$h=1$、$f_0=0,\\ f_1=1,\\ f_2=4$。台形公式は $\\dfrac h2\\{f_0+2f_1+f_2\\}$。',
      answer: '<b>$3$</b><br>$h=\\dfrac{2-0}{2}=1$、$f_0=0,\\ f_1=1,\\ f_2=4$。<br>$\\dfrac12(0+2\\times1+4)=\\dfrac62=3$<br>本当の値は $\\dfrac83\\approx2.667$。$y=x^2$ は下にふくらむ（下に凸）ので、台形ははみ出して大きすぎる。',
      judge(v) {
        if (near(v, 3, this.tol)) return [true, '📐 台形の和、ぴったり！'];
        if (near(v, 8 / 3, 0.005)) return [false, 'それは本当の値 $\\frac83$。台形公式で近似した値を求めよう。'];
        if (near(v, 6, 0.005)) return [false, '$\\dfrac h2$ の $\\dfrac12$ を忘れていない？'];
        if (near(v, 1, 0.005) || near(v, 5, 0.005)) return [false, 'それは左端（または右端）の長方形の和。台形は両端の平均の高さです。'];
        return [false, v > 3 ? '大きすぎる。' : '小さすぎる。'];
      } },
    { name: 'シンプソン', f: Math.sin, a: 0, b: Math.PI, n: 2, mode: 'simp', lab: 'y=\\sin x', view: { xmin: -0.3, xmax: 3.6, ymin: -0.15, ymax: 1.3 }, st: 0.5, sy: 0.5,
      ans: 2 * Math.PI / 3, tol: 0.003, ph: '例：pi/2',
      text: '$\\displaystyle\\int_0^\\pi\\sin x\\,dx$（本当は $2$）を、$n=2$ の<b>シンプソンの公式</b>で近似すると、いくつ？（$\\pi$ を使って入れてもよい）',
      hint: '$h=\\dfrac\\pi2$。$f_0=\\sin0=0$、$f_1=\\sin\\frac\\pi2=1$、$f_2=\\sin\\pi=0$。シンプソンは $\\dfrac h3\\{f_0+4f_1+f_2\\}$。',
      answer: '<b>$\\dfrac{2\\pi}{3}\\approx2.094$</b><br>$h=\\dfrac\\pi2$、$f_0=0$、$f_1=1$、$f_2=0$。<br>$\\dfrac{\\pi}{6}(0+4\\times1+0)$<br>$=\\dfrac{4\\pi}{6}=\\dfrac{2\\pi}{3}$<br>本当の値 $2$ との差は約 $0.094$（たった3点で！）。',
      judge(v) {
        if (near(v, 2 * Math.PI / 3, this.tol)) return [true, '🌈 放物線がぴったり重なった！'];
        if (near(v, 2, 0.003)) return [false, 'それは本当の値 $\\bigl[-\\cos x\\bigr]_0^\\pi=2$。シンプソンの公式で近似した値を求めよう。'];
        if (near(v, 2 * Math.PI, 0.005)) return [false, '$\\dfrac h3$ の $\\dfrac13$ を忘れていない？'];
        if (near(v, Math.PI / 2, 0.003)) return [false, 'それは台形公式 $\\dfrac h2(0+2+0)$ の値。シンプソンは係数 $1,4,1$ と $\\dfrac h3$。'];
        if (near(v, Math.PI / 6, 0.003)) return [false, '真ん中の $f_1$ の係数は $4$ です。'];
        return [false, v > 2 * Math.PI / 3 ? '大きすぎる。' : '小さすぎる。'];
      } },
    { name: '中点', f: (x) => 1 / x, a: 1, b: 3, n: 2, mode: 'mid', lab: 'y=\\dfrac1x', view: { xmin: 0.6, xmax: 3.3, ymin: -0.12, ymax: 1.2 }, st: 0.5, sy: 0.25,
      ans: 16 / 15, tol: 0.003, ph: '例：5/4',
      text: '$\\displaystyle\\int_1^3\\frac{dx}{x}=\\log3\\approx1.0986$ を、$n=2$ の<b>中点の長方形</b>で近似すると、いくつ？（分数でも小数でもよい）',
      hint: '$h=1$。区間 $1\\leqq x\\leqq2$ と $2\\leqq x\\leqq3$ の真ん中は $x=1.5$ と $x=2.5$。',
      answer: '<b>$\\dfrac{16}{15}\\approx1.067$</b><br>$h=1$、真ん中の値は $f(1.5)=\\dfrac23,\\ f(2.5)=\\dfrac25$。<br>$1\\times\\left(\\dfrac23+\\dfrac25\\right)$<br>$=\\dfrac{10+6}{15}=\\dfrac{16}{15}$<br>本当の値 $\\log3\\approx1.0986$ より少し小さい（$y=\\frac1x$ は下に凸なので、中点は足りない）。',
      judge(v) {
        if (near(v, 16 / 15, this.tol)) return [true, '📏 中点の長方形、ぴったり！'];
        if (near(v, Math.log(3), 0.003)) return [false, 'それは本当の値 $\\log3$。中点の長方形で近似した値を求めよう。'];
        if (near(v, 7 / 6, 0.003)) return [false, 'それは台形公式 $\\dfrac12\\left(1+2\\cdot\\frac12+\\frac13\\right)$。高さは区間の<b>真ん中</b> $x=1.5,\\ 2.5$ での値です。'];
        if (near(v, 1.5, 0.003)) return [false, 'それは左端の長方形 $1+\\frac12$。高さは区間の真ん中での値です。'];
        if (near(v, 5 / 6, 0.003)) return [false, 'それは右端の長方形 $\\frac12+\\frac13$。高さは区間の真ん中での値です。'];
        return [false, v > 16 / 15 ? '大きすぎる。' : '小さすぎる。'];
      } },
    { name: '誤差の見積もり', f: fG, a: 0, b: 1, n: 8, mode: 'trap', lab: 'y=e^{-x^2}', view: { xmin: -0.12, xmax: 1.12, ymin: -0.1, ymax: 1.15 }, st: 0.25, sy: 0.25,
      ans: 0.00024, tol: 0.00002, ph: '例：0.0005',
      text: '$\\displaystyle\\int_0^1e^{-x^2}\\,dx$ を台形公式で計算したら、$n=8$ のときの誤差は $0.00096$ だった。$n=16$ にすると、誤差はおよそいくつになる？',
      hint: '台形公式の誤差は $\\dfrac1{n^2}$ に比例。$n$ を2倍にすると、誤差は何分の1？',
      answer: '<b>約 $0.00024$</b><br>台形の誤差は $\\dfrac{1}{n^2}$ に比例するので、$n$ を2倍にすると $\\dfrac1{2^2}=\\dfrac14$ 倍。<br>$0.00096\\times\\dfrac14=0.00024$（実際に計算すると $0.0002395$）',
      judge(v) {
        if (near(v, 0.00024, this.tol)) return [true, '🎯 見積もりどおり！'];
        if (near(v, 0.00048, 0.00002)) return [false, '誤差は $\\dfrac1n$ ではなく $\\dfrac1{n^2}$ に比例します。$n$ を2倍にすると $\\dfrac14$ 倍。'];
        if (near(v, 0.00006, 0.00001)) return [false, '$\\dfrac1{16}$ 倍になるのはシンプソンの公式。台形は $\\dfrac1{n^2}$ に比例します。'];
        return [false, v > 0.00024 ? '大きすぎる（もっと減る）。' : '小さすぎる（そこまでは減らない）。'];
      } },
    { name: '何本必要？', f: fG, a: 0, b: 1, n: 4, mode: 'trap', lab: 'y=e^{-x^2}', view: { xmin: -0.12, xmax: 1.12, ymin: -0.1, ymax: 1.15 }, st: 0.25, sy: 0.25,
      ans: 25, tol: 0, ph: '例：30', int: true,
      text: '同じ $\\displaystyle\\int_0^1e^{-x^2}\\,dx$ を台形公式で計算する。$n=4$ のときの誤差は $0.00384$ だった。誤差を $0.0001$ 以下にするには、$n$ を<b>最小でいくつ</b>にすればよい？（誤差は $\\dfrac{1}{n^2}$ に比例するとして見積もる）',
      hint: '$n$ のときの誤差は $0.00384\\times\\dfrac{16}{n^2}$ くらい。これが $0.0001$ 以下になるのは、$n^2\\geqq614.4$ のとき。',
      answer: '<b>$n=25$</b><br>誤差 $\\approx0.00384\\times\\dfrac{4^2}{n^2}$<br>$=\\dfrac{0.06144}{n^2}\\leqq0.0001$<br>より $n^2\\geqq614.4$。<br>$24^2=576$、$25^2=625$ なので、最小の $n$ は $25$。<br>（実際に計算すると、$n=24$ で誤差 $0.000106$、$n=25$ で $0.0000981$。見積もりどおり）',
      judge(v) {
        if (v === 25) return [true, '🧮 ちょうど足りる本数！'];
        if (v === 24) return [false, '$n=24$ だと $24^2=576\\lt614.4$ で、誤差は $0.0001$ より少し大きい。'];
        if (near(v, 154, 1)) return [false, '$\\dfrac1n$ に比例すると考えていない？ 台形の誤差は $\\dfrac1{n^2}$ に比例します。'];
        if (v > 25) return [false, 'それでも誤差は小さくなるけれど、聞いているのは<b>最小</b>の $n$。'];
        return [false, '足りない。誤差が $0.0001$ 以下になるには、もっと $n$ が必要。'];
      } },
  ];
  function initGameNInt() {
    const root = $id('w-game-nint'), ctl = root.querySelector('.controls');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.2, xmax: 2.3, ymin: -0.4, ymax: 4.6, ratio: [0.75, 0.46] });
    const box = el('div', 'ang-row');
    const lab = el('label', 'ang-lab', '答え');
    const inp = document.createElement('input');
    inp.type = 'text'; inp.className = 'ang-in'; inp.id = 'nint-ans'; lab.htmlFor = inp.id;
    inp.setAttribute('autocomplete', 'off');
    box.append(lab, inp);
    ctl.append(box);
    const B = L.game.gameButtons(ctl, '✔ 決定');
    const conf = L.game.Confetti(root, plot);
    const S = () => GSTAGES[game.k];
    const game = L.game.GameShell(root, { key: '5-10:game', stages: GSTAGES, idle: '紙と電卓で計算して、答えを入れよう',
      formula: function () { const v = parseNum(inp.value); return isFinite(v) ? '\\text{答え}=' + num(v, 6) : '\\text{答え}=\\ ?'; },
      onStage(k, s) {
        inp.value = ''; inp.disabled = false; inp.placeholder = s.ph;
        B.bMain.disabled = false; B.bNext.hidden = true;
        typeset(R(root, 'mission'));
        plot.setView(s.view);
      } });
    inp.addEventListener('input', () => game.formula());
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    function go() {
      const s = S();
      if (game.done || game.used >= game.max) return;
      const v = parseNum(inp.value);
      if (!isFinite(v)) { game.result('数を入れてください（例：1.25、4/3、2pi/3）。', 'miss'); return; }
      game.used++; game.renderThrows();
      const r = s.judge(v);
      if (r[0]) {
        const n = 4 - game.used; game.award(n); game.done = true; B.bMain.disabled = true; inp.disabled = true;
        B.bNext.hidden = game.k >= GSTAGES.length - 1;
        game.result(r[1] + ' ' + L.game.starStr(n) + '（' + game.used + ' 回目）', 'hit');
        plot.invalidate();
        conf.fire(plot.w / 2, plot.h / 3);
      } else {
        let m = r[1];
        if (game.used >= game.max) { m += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; inp.disabled = true; }
        else inp.focus({ preventScroll: true });
        game.result(m, 'miss');
      }
    }
    B.bMain.addEventListener('click', go);
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, GSTAGES.length - 1)));
    plot.draw = function (g) {
      const s = S(), c = g.c;
      // ステージ5はクリアすると n = 25 の台形を見せる
      const n = game.k === 4 && game.done ? 25 : game.k === 3 && game.done ? 16 : s.n;
      g.grid({ step: s.st, stepY: s.sy, xlabel: 'x', ylabel: 'y' });
      drawApprox(g, s.f, s.a, s.b, n, s.mode);
      if (s.b === Math.PI) g.tex('\\pi', Math.PI, 0, { color: c.muted, size: 13, align: 'center', valign: 'top', dy: 6 });
      g.texPx('\\blue{' + s.lab + '}', g.w - 8, 6, { align: 'right', valign: 'top', size: 14 });
      g.texPx('n=' + n, 8, 6, { align: 'left', valign: 'top', size: 14, color: c.accent });
      conf.draw(g);
    };
    game.setStage(0);
  }

  D.boot([
    [initFormulaFigs, 'main'],
    [initExamples, 'main'],
    [initNInt, 'w-nint'],
    [initErr, 'w-err'],
    [initPi, 'w-pi'],
    [initEuler, 'w-euler'],
    [initDrift, 'w-drift'],
    [initGameNInt, 'w-game-nint'],
  ]);
})();
