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
     5.10(3) 数値積分の3つの方法
     ========================================================== */
  function initNInt() {
    const root = $id('w-nint');
    const FNS = [
      { tex: 'e^{-x^2}', f: fG, a: 0, b: 1, exact: G, ex: '0.74682413', lab: 'y=e^{-x^2}', view: { xmin: -0.12, xmax: 1.12, ymin: -0.1, ymax: 1.12 }, st: 0.25, sy: 0.25 },
      { tex: '\\dfrac{4}{1+x^2}', f: fP, a: 0, b: 1, exact: Math.PI, ex: '\\pi=3.14159265', lab: 'y=\\dfrac{4}{1+x^2}', view: { xmin: -0.12, xmax: 1.12, ymin: -0.4, ymax: 4.5 }, st: 0.25, sy: 1 },
      { tex: '\\dfrac{\\sin x}{x}', f: fS, a: 0, b: Math.PI, exact: SI, ex: '1.85193705', lab: 'y=\\dfrac{\\sin x}{x}', view: { xmin: -0.35, xmax: 3.6, ymin: -0.16, ymax: 1.12 }, st: 0.5, sy: 0.25 },
    ];
    const MODES = [
      { tex: '\\text{左端}', m: 'left', rule: 'h\\bigl\\{f_0+f_1+\\cdots+f_{n-1}\\bigr\\}',
        how: '左端の高さの長方形。グラフが下がっていく所では、いつも大きすぎます（すきまが三角形のように残る）。' },
      { tex: '\\text{中点}', m: 'mid', rule: 'h\\bigl\\{f(m_1)+f(m_2)+\\cdots+f(m_n)\\bigr\\}',
        how: '真ん中の高さの長方形。はみ出す部分と足りない部分が打ち消し合うので、左端よりずっと正確です。' },
      { tex: '\\text{台形}', m: 'trap', rule: '\\dfrac{h}{2}\\bigl\\{f_0+2f_1+\\cdots+2f_{n-1}+f_n\\bigr\\}',
        how: '上の端を線分でつないだ台形。残るのは曲線の「曲がり」によるすきまだけです。' },
      { tex: '\\text{シンプソン}', m: 'simp', rule: '\\dfrac{h}{3}\\bigl\\{f_0+4f_1+2f_2+\\cdots+4f_{n-1}+f_n\\bigr\\}',
        how: '2つの区間ごとに、3点を通る放物線（赤い曲線）でつなぎます。青いグラフとほとんど重なって見えます。' },
    ];
    const st = { k: 0, m: 0, n: 4 };
    const F = () => FNS[st.k], M = () => MODES[st.m];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.8, 0.48] }, F().view));
    const sn = slider(root.querySelector('.controls'), { tex: '\\red{n}', min: 1, max: 40, step: 1, value: st.n, color: 'accent', aria: '分ける数 n' });
    sn.on((v) => { st.n = v; update(); });
    chipRow(R(root, 'fns'), FNS, 0, (it, i) => { st.k = i; plot.setView(F().view); update(); });
    chipRow(R(root, 'modes'), MODES, 0, (it, i) => { st.m = i; update(); });
    const nEff = () => (M().m === 'simp' && st.n % 2 ? st.n + 1 : st.n);
    function update() {
      const f = F(), m = M(), n = nEff(), h = (f.b - f.a) / n, v = quad(f.f, f.a, f.b, n, m.m);
      const vs = v.toFixed(8), es = f.exact.toFixed(8);
      tex(root, 'rule', m.rule + ',\\ \\ h=\\dfrac{' + (f.b === Math.PI ? '\\pi' : fm(f.b - f.a)) + '}{' + n + '}' + '=' + fm(h, 4));
      tex(root, 'val', '\\red{' + digitsTeX(vs, es) + '}\\quad(n=' + n + ')');
      tex(root, 'exact', f.ex + '\\cdots');
      tex(root, 'err', sciTeX(Math.abs(v - f.exact)));
      setHTML(R(root, 'how'), m.how + (m.m === 'simp' && st.n % 2 ? '　シンプソンは $n$ が偶数なので、$n=' + n + '$ で計算しています。' : '') + '　緑：本当の値と合っている桁');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, f = F(), m = M(), n = nEff();
      g.grid({ step: f.st, stepY: f.sy, xlabel: 'x', ylabel: 'y' });
      if (m.m === 'simp') simpson(g, f.f, f.a, f.b, n);
      else I.rects(g, f.f, f.a, f.b, n, m.m, { dots: true });
      D.curve(g, f.f, { x0: f.a, x1: f.b, color: c.primary, width: 3 });
      if (f.b === Math.PI) g.tex('x=\\pi', Math.PI, 0, { color: c.accent, size: 13, align: 'left', valign: 'top', dx: 4, dy: 18 });
      g.texPx('\\blue{' + f.lab + '}', g.w - 10, 8, { align: 'right', valign: 'top', size: 15 });
    };
    // 2区間ごとに、3点を通る放物線で近似した図
    function simpson(g, f, a, b, n) {
      const c = g.c, ctx = g.ctx, h = (b - a) / n;
      for (let k = 0; k < n; k += 2) {
        const x0 = a + k * h, x1 = x0 + h, x2 = x1 + h, y0 = f(x0), y1 = f(x1), y2 = f(x2);
        const P = (x) => y0 * (x - x1) * (x - x2) / (2 * h * h) - y1 * (x - x0) * (x - x2) / (h * h) + y2 * (x - x0) * (x - x1) / (2 * h * h);
        const pts = [];
        for (let i = 0; i <= 24; i++) { const x = x0 + 2 * h * i / 24; pts.push([x, P(x)]); }
        ctx.save(); ctx.beginPath(); ctx.moveTo(g.X(x0), g.Y(0));
        pts.forEach((p) => ctx.lineTo(g.X(p[0]), g.Y(p[1])));
        ctx.lineTo(g.X(x2), g.Y(0)); ctx.closePath();
        ctx.globalAlpha = 0.16; ctx.fillStyle = c.accent; ctx.fill(); ctx.restore();
        g.line(x0, 0, x0, y0, { color: c.accent, width: n > 30 ? 1 : 1.5 });
        g.line(x2, 0, x2, y2, { color: c.accent, width: n > 30 ? 1 : 1.5 });
        g.line(x1, 0, x1, y1, { color: c.accent, width: 1, dash: [3, 3] });
        g.poly(pts, { color: c.accent, width: 2 });
        if (n <= 24) [[x0, y0], [x1, y1], [x2, y2]].forEach((p) => g.dot(p[0], p[1], { r: 3, color: c.accent, stroke: false }));
      }
    }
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
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.32, xmax: 3.12, ymin: -17.2, ymax: 0.9, ratio: [0.85, 0.55] });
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

  D.boot([
    [initNInt, 'w-nint'],
    [initErr, 'w-err'],
    [initPi, 'w-pi'],
    [initEuler, 'w-euler'],
    [initDrift, 'w-drift'],
  ]);
})();
