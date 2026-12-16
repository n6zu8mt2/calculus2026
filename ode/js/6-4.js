/* 第6章 6.4節 変数分離形 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff)
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff;
  const { el, num, setTex, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 3 : d);
  const E = Math.exp;
  const sinh = (x) => (E(x) - E(-x)) / 2, cosh = (x) => (E(x) + E(-x)) / 2, tanh = (x) => { const a = E(2 * x); return (a - 1) / (a + 1); };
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

  /* ==========================================================
     6.4(2) ロジスティック曲線
     ========================================================== */
  function initLogistic() {
    const root = $id('w-logistic');
    const st = { r: 1, K: 1000, y0: 10 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.8, xmax: 15, ymin: -90, ymax: 1700, ratio: [0.8, 0.5] });
    const ctl = root.querySelector('.controls');
    const sr = slider(ctl, { tex: '\\teal{r}', min: 0.3, max: 2, step: 0.1, value: st.r, color: 'teal', aria: '増える速さ r' });
    const sK = slider(ctl, { tex: '\\red{K}', min: 300, max: 1500, step: 50, value: st.K, color: 'accent', aria: '上限 K' });
    const s0 = slider(ctl, { tex: '\\blue{y_0}', min: 1, max: 200, step: 1, value: st.y0, color: 'primary', aria: 'はじめの量 y0' });
    sr.on((v) => { st.r = v; update(); });
    sK.on((v) => { st.K = v; update(); });
    s0.on((v) => { st.y0 = v; update(); });
    const A = () => (st.K - st.y0) / st.y0;
    const f = (t) => st.K / (1 + A() * E(-st.r * t));
    function update() {
      tex(root, 'sol', 'y=\\dfrac{\\red{K}}{1+Ae^{-\\teal{r}t}}=\\blue{\\dfrac{\\red{' + st.K + '}}{1+' + fm(A(), 1) + 'e^{-\\teal{' + num(st.r, 1) + '}t}}}');
      tex(root, 'A', 'A=\\dfrac{\\red{K}-\\blue{y_0}}{\\blue{y_0}}=\\dfrac{\\red{' + st.K + '}-\\blue{' + st.y0 + '}}{\\blue{' + st.y0 + '}}=' + fm(A(), 1));
      if (A() > 1) tex(root, 'half', 'y=\\dfrac K2\\ \\text{となるのは}\\ t=\\dfrac{\\log A}{r}\\approx' + fm(Math.log(A()) / st.r, 2));
      else tex(root, 'half', '\\text{はじめから }\\dfrac K2\\text{ 以上}');
      setHTML(R(root, 'how'), '点線（$y\'=ry$ の指数関数 $y_0e^{rt}$）とはじめはほぼ重なるが、$K$ に近づくと青はにぶり、上限 $K$ で止まる。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ step: 1, stepY: 250, xlabel: 't', ylabel: 'y' });
      g.line(g.xmin, st.K, g.xmax, st.K, { color: c.accent, width: 2, dash: [8, 5] });
      g.tex('\\red{K=' + st.K + '}', g.xmax, st.K, { size: 13, align: 'right', dx: -6, dy: -12 });
      D.curve(g, (t) => st.y0 * E(st.r * t), { x0: 0, x1: g.xmax, color: c.muted, width: 2, dash: [6, 5] });
      D.curve(g, f, { x0: 0, x1: g.xmax, color: c.primary, width: 3.5 });
      if (A() > 1) {
        const th = Math.log(A()) / st.r;
        if (th < g.xmax) {
          g.dot(th, st.K / 2, { r: 6, color: c.amber });
          g.line(th - 1.2, st.K / 2 - st.r * st.K / 4 * 1.2, th + 1.2, st.K / 2 + st.r * st.K / 4 * 1.2, { color: c.amber, width: 1.5, dash: [4, 4] });
        }
      }
      g.dot(0, st.y0, { r: 6, color: c.primary });
      g.tex('\\blue{y_0}', 0, st.y0, { size: 14, align: 'left', dx: 8, dy: -12 });
      if (A() > 1) { const th = Math.log(A()) / st.r; if (th < g.xmax) g.tex('\\amber{\\tfrac K2}', th, st.K / 2, { size: 14, align: 'left', dx: 10, dy: 12 }); }
    };
    update();
  }

  /* ==========================================================
     6.4(2) 限られた場所で増える生き物
     ========================================================== */
  function initLogiAnim() {
    const root = $id('w-logi-anim');
    const K = 300, r = 1, N0 = 5, TM = 12;
    const st = { t: 0, run: false, ps: [], hist: [] };
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: 0, xmax: 1, ymin: 0, ymax: 1, ratio: [0.8, 0.8] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -0.6, xmax: TM, ymin: -18, ymax: 340, ratio: [0.8, 0.8] });
    const bP = R(root, 'play');
    const A = (K - N0) / N0, f = (t) => K / (1 + A * E(-r * t));
    function reset() {
      st.t = 0; st.run = false; st.ps = []; st.hist = [[0, N0]]; bP.textContent = '▶ スタート';
      for (let i = 0; i < N0; i++) st.ps.push({ x: 0.1 + 0.8 * Math.random(), y: 0.1 + 0.8 * Math.random(), f: 0 });
      update();
    }
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      const h = dt * 1.2, n = st.ps.length, born = [];
      st.t += h;
      st.ps.forEach(function (p) {
        if (p.f > 0) p.f -= dt;
        if (Math.random() < r * (1 - (n + born.length) / K) * h) {
          // 空いている場所に子どもを置く
          let q = null;
          for (let k = 0; k < 6 && !q; k++) {
            const a = Math.random() * 2 * Math.PI, d = 0.04 + 0.08 * Math.random();
            const x = clamp(p.x + d * Math.cos(a), 0.03, 0.97), y = clamp(p.y + d * Math.sin(a), 0.03, 0.97);
            if (!st.ps.concat(born).some((o) => (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < 0.0009)) q = { x, y, f: 0.4 };
          }
          if (!q) q = { x: 0.03 + 0.94 * Math.random(), y: 0.03 + 0.94 * Math.random(), f: 0.4 };
          born.push(q); p.f = 0.4;
        }
      });
      st.ps.push.apply(st.ps, born);
      st.hist.push([st.t, st.ps.length]);
      if (st.t >= TM) { st.run = false; bP.textContent = '▶ スタート'; }
      update();
      return st.run;
    });
    bP.addEventListener('click', function () { if (st.t >= TM) reset(); st.run = !st.run; bP.textContent = st.run ? '⏸ 止める' : '▶ つづける'; anim.kick(); });
    R(root, 'reset').addEventListener('click', reset);
    function update() {
      const n = st.ps.length;
      tex(root, 'now', 't=' + fm(st.t, 1) + ',\\ \\ y=' + n + '\\quad(\\text{空き }1-\\tfrac yK=' + fm(1 - n / K, 2) + ')');
      tex(root, 'rate', "y'=ry\\left(1-\\tfrac yK\\right)\\approx" + fm(r * n * (1 - n / K), 1) + '\\ \\text{匹/単位時間}');
      setHTML(R(root, 'how'), n < K * 0.3 ? 'まだ空いているので、ほぼ指数関数的に増える（光った点が産まれたところ）。'
        : n < K * 0.7 ? '半分の $\\frac K2=150$ のあたりで、増える数がいちばん多い。'
          : '混んできて産まれにくくなり、増え方がにぶる。上限 $K=300$ に近づくと、ほとんど増えない。');
      pic.invalidate(); plot.invalidate();
    }
    pic.draw = function (g) {
      const c = g.c, ctx = g.ctx, rr = Math.max(2.4, Math.min(5, g.w / 80));
      ctx.save(); ctx.strokeStyle = c.accent; ctx.lineWidth = 2; ctx.strokeRect(g.X(0) + 1, g.Y(1) + 1, g.X(1) - g.X(0) - 2, g.Y(0) - g.Y(1) - 2);
      st.ps.forEach(function (p) { ctx.beginPath(); ctx.fillStyle = p.f > 0 ? c.amber : c.primary; ctx.arc(g.X(p.x), g.Y(p.y), rr * (p.f > 0 ? 1.3 : 1), 0, 2 * Math.PI); ctx.fill(); });
      ctx.restore();
    };
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ step: 2, stepY: 100, xlabel: 't', ylabel: 'y' });
      g.line(g.xmin, K, g.xmax, K, { color: c.accent, width: 2, dash: [8, 5] });
      g.tex('\\red{K=300}', g.xmax, K, { size: 13, align: 'right', dx: -6, dy: 12 });
      D.curve(g, f, { x0: 0, x1: g.xmax, color: c.muted, width: 2, dash: [6, 5] });
      g.poly(st.hist, { color: c.primary, width: 3 });
      const last = st.hist[st.hist.length - 1];
      g.dot(last[0], last[1], { r: 5, color: c.primary });
    };
    reset();
  }

  /* ==========================================================
     6.4(3) 落ちる速さの比べ
     ========================================================== */
  function initRain() {
    const root = $id('w-rain');
    const st = { k: 0.1, t: 0, run: false };
    const TM = 6, DEPTH = 60;
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -0.3, xmax: 6, ymin: -2, ymax: 32, ratio: [0.8, 0.8] });
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: 0, xmax: 1, ymin: 0, ymax: 1, ratio: [0.8, 0.8] });
    const bP = R(root, 'play');
    // 落ちた距離（速さを積分したもの）
    const dFree = (t) => 5 * t * t;
    const dLin = (t) => { const v = V(); return v * t - v * v / 10 * (1 - E(-10 / v * t)); };
    const dSq = (t) => Math.log(cosh(Math.sqrt(10 * st.k) * t)) / st.k;
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.t = Math.min(TM, st.t + dt);
      if (st.t >= TM) { st.run = false; bP.textContent = '▶ 落とす'; }
      pic.invalidate(); plot.invalidate();
      return st.run;
    });
    bP.addEventListener('click', function () { if (st.t >= TM) st.t = 0; st.run = !st.run; bP.textContent = st.run ? '⏸ 止める' : '▶ つづける'; anim.kick(); });
    R(root, 'reset').addEventListener('click', function () { st.t = 0; st.run = false; bP.textContent = '▶ 落とす'; pic.invalidate(); plot.invalidate(); });
    pic.draw = function (g) {
      const c = g.c, ctx = g.ctx, top = 0.8, Yd = (d) => top - d / DEPTH * top;
      // 目盛り（10 m ごと）
      ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 1;
      for (let d = 0; d <= DEPTH; d += 10) { ctx.beginPath(); ctx.moveTo(g.X(0.08), g.Y(Yd(d))); ctx.lineTo(g.X(0.98), g.Y(Yd(d))); ctx.stroke(); }
      ctx.restore();
      for (let d = 10; d <= DEPTH; d += 10) g.texPx(d + '\\,\\mathrm{m}', g.X(0.07), g.Y(Yd(d)), { align: 'right', size: 11, color: c.muted });
      const balls = [[0.3, dFree, (t) => 10 * t, c.muted, '\\text{抵抗なし}', "v'=10"], [0.57, dLin, flin, c.violet, '\\text{比例}', "v'=10-cv"], [0.84, dSq, fsq, c.primary, '\\text{2乗に比例}', "v'=10-kv^2"]];
      const rr = Math.max(6, g.w / 40);
      balls.forEach(function (b) {
        const d = b[1](st.t), v = b[2](st.t);
        g.texPx(b[4], g.X(b[0]), 4, { align: 'center', valign: 'top', size: 12, color: b[3] });
        g.texPx(b[5], g.X(b[0]), 21, { align: 'center', valign: 'top', size: 12, color: b[3] });
        g.texPx('v=' + fm(v, 1), g.X(b[0]), 40, { align: 'center', valign: 'top', size: 12, color: b[3] });
        if (d <= DEPTH + 2) { const ctx2 = g.ctx; ctx2.beginPath(); ctx2.fillStyle = b[3]; ctx2.arc(g.X(b[0]), g.Y(Yd(d)), rr, 0, 2 * Math.PI); ctx2.fill(); }
        else g.texPx('\\downarrow\\ \\text{画面の外}', g.X(b[0]), g.h - 4, { align: 'center', valign: 'bottom', size: 11, color: b[3] });
      });
      g.texPx('t=' + fm(st.t, 1) + '\\ \\text{秒}', g.w - 6, g.h - 4, { align: 'right', valign: 'bottom', size: 12, color: c.muted });
    };
    const sk = slider(root.querySelector('.controls'), { tex: 'k', min: 0.02, max: 0.5, step: 0.01, value: st.k, color: 'primary', aria: '空気抵抗の係数 k' });
    sk.on((v) => { st.k = v; update(); });
    const V = () => Math.sqrt(10 / st.k);
    const fsq = (t) => V() * tanh(Math.sqrt(10 * st.k) * t);
    const flin = (t) => V() * (1 - E(-10 / V() * t));   // 同じ終端速度になる「比例」の場合 v'=10-(10/V)v
    function update() {
      tex(root, 'free', "v'=10,\\ \\ v=10t");
      tex(root, 'lin', "\\violet{v'=10-cv\\ \\ (c=" + fm(10 / V(), 2) + ')}');
      tex(root, 'sq', "\\blue{v'=10-kv^2\\ \\ (k=" + num(st.k, 2) + ')}');
      setHTML(R(root, 'how'), '$c$ は、終端速度が「2乗に比例」と同じ $V=\\sqrt{10/k}\\approx' + fm(V(), 1) + '$ m/秒 になるように選んだ（$c=\\frac{10}{V}$）。灰色は空気抵抗なし（$v=10t$）。2乗に比例する青は、はじめは抵抗なしとほぼ同じで、終端速度の近くで急に増え方がにぶる。');
      plot.invalidate(); pic.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ step: 1, stepY: 5, xlabel: 't\\ (秒)', ylabel: 'v\\ (\\mathrm{m}/秒)' });
      g.line(g.xmin, V(), g.xmax, V(), { color: c.teal, width: 2, dash: [8, 5] });
      g.tex('\\teal{\\text{終端速度 }' + fm(V(), 1) + '}', g.xmax, V(), { size: 13, align: 'right', dx: -6, dy: V() > 27 ? 14 : -12 });
      D.curve(g, (t) => 10 * t, { x0: 0, x1: g.xmax, color: c.muted, width: 2, dash: [5, 5] });
      D.curve(g, flin, { x0: 0, x1: g.xmax, color: c.violet, width: 2.5 });
      D.curve(g, fsq, { x0: 0, x1: g.xmax, color: c.primary, width: 3.5 });
      if (st.t > 0) {
        g.line(st.t, g.ymin, st.t, g.ymax, { color: c.amber, width: 1.5, dash: [4, 4] });
        [[(t) => 10 * t, c.muted], [flin, c.violet], [fsq, c.primary]].forEach((q) => { const v = q[0](st.t); if (v < g.ymax) g.dot(st.t, v, { r: 5, color: q[1] }); });
      }
    };
    update();
  }

  /* ==========================================================
     6.4(4) 鎖の一部にはたらく力
     ========================================================== */
  function initChain() {
    const root = $id('w-chain');
    const st = { a: 1.5, xp: 1.8 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -4.2, xmax: 4.2, ymin: -2.5, ymax: 4.2, ratio: [0.75, 0.6] });
    const sa = slider(root.querySelector('.controls'), { tex: 'a', min: 0.8, max: 3, step: 0.1, value: st.a, color: 'teal', aria: 'a = T0 / (ρg)' });
    sa.on((v) => { st.a = v; st.xp = Math.min(st.xp, xmaxP()); update(); });
    const y = (x) => st.a * (cosh(x / st.a) - 1);
    const xmaxP = () => { const cc = 1 + 3.2 / st.a; return Math.min(3.6, st.a * Math.log(cc + Math.sqrt(cc * cc - 1))); }; // y が 3.6 を超えない範囲
    plot.addHandle({ get x() { return st.xp; }, get y() { return y(st.xp); },
      drag(x) { st.xp = clamp(Math.round(x * 20) / 20, 0.3, xmaxP()); update(); } });
    function update() {
      const s = st.a * sinh(st.xp / st.a);
      tex(root, 's', 's=a\\sinh\\dfrac{x}{a}\\approx' + fm(s, 2));
      tex(root, 'slope', "y'=\\tan\\theta=\\dfrac sa=\\dfrac{" + fm(s, 2) + '}{' + num(st.a, 1) + '}\\approx' + fm(s / st.a, 2));
      setHTML(R(root, 'how'), '緑 $T_0$（水平）、オレンジ $\\rho gs$（重さ、下向き）、青 $T$（接線の向き）の3つの力がつりあう。青の矢印の横の成分は $T_0$、縦の成分は $\\rho gs$。$s$ が長いほど重さが増え、傾きが急になる。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, a = st.a, xp = st.xp, yp = y(xp), s = a * sinh(xp / a), sc = 0.4;
      plot.handles[0].color = c.primary;
      g.grid({ step: 1, xlabel: 'x', ylabel: 'y' });
      D.curve(g, y, { color: c.muted, width: 2.5 });
      D.curve(g, y, { x0: 0, x1: xp, color: c.primary, width: 5 });
      g.dot(0, 0, { r: 5, color: c.teal });
      // 張力 T0（左向き）
      g.arrow(0, 0, -a * sc, 0, { color: c.teal, width: 3 });
      g.tex('\\teal{T_0}', -a * sc, 0, { size: 14, align: 'right', dx: -4, dy: -12 });
      // 張力 T（接線方向：成分 (T0, ρgs) = (a, s)）
      g.arrow(xp, yp, xp + a * sc, yp + s * sc, { color: c.primary, width: 3 });
      g.tex('\\blue{T}', xp + a * sc, yp + s * sc, { size: 14, align: 'left', dx: 6 });
      // 重さ（部分の中ほどから下向き）
      const xm = a * Math.log((s / 2) / a + Math.sqrt(1 + (s / 2) * (s / 2) / (a * a))); // 長さが半分になる点
      g.arrow(xm, y(xm), xm, y(xm) - s * sc, { color: c.violet, width: 3 });
      g.tex('\\violet{\\rho g s}', xm, y(xm) - s * sc, { size: 14, align: 'right', dx: -6, dy: 4 });
      g.tex('\\mathrm{P}', xp, yp, { size: 14, align: 'left', dx: 10, dy: 14 });
      g.texPx('y=a\\cosh\\dfrac xa-a', 8, 8, { align: 'left', valign: 'top', size: 13, color: c.muted });
    };
    update();
  }

  /* ==========================================================
     6.4(5) チャレンジ：分けて積分せよ
     ========================================================== */
  const SEP = [
    { name: "y'=2xy", eq: "y'=2xy", init: [0, 3], view: { xmin: -1.6, xmax: 1.6, ymin: -1, ymax: 12 },
      cands: [{ tex: 'y=3e^{2x}', y: (x) => 3 * E(2 * x) }, { tex: 'y=3e^{x^2}', y: (x) => 3 * E(x * x) }, { tex: 'y=e^{x^2}+2', y: (x) => E(x * x) + 2 }, { tex: 'y=3+x^2', y: (x) => 3 + x * x }], ans: 1,
      text: "微分方程式 $y'=2xy$、初期条件 $y(0)=3$ の解はどれ？（4つとも $y(0)=3$）",
      hint: '$\\dfrac{dy}{y}=2x\\,dx$ と分けて積分する。',
      answer: '<b>$y=3e^{x^2}$</b>。$\\log|y|=x^2+C_1$ より $y=Ce^{x^2}$、$y(0)=3$ で $C=3$。<br>$y=e^{x^2}+2$ は $y\'=2xe^{x^2}$、$2xy=2xe^{x^2}+4x$ で違う。' },
    { name: "y'=y^2", eq: "y'=y^2", init: [0, 2], view: { xmin: -2, xmax: 0.9, ymin: -1, ymax: 10 },
      cands: [{ tex: 'y=\\dfrac{2}{1+2x}', y: (x) => 2 / (1 + 2 * x) }, { tex: 'y=2e^{2x}', y: (x) => 2 * E(2 * x) }, { tex: 'y=\\dfrac{2}{1-2x}', y: (x) => 2 / (1 - 2 * x) }, { tex: 'y=2+4x', y: (x) => 2 + 4 * x }], ans: 2,
      text: "微分方程式 $y'=y^2$、初期条件 $y(0)=2$ の解はどれ？",
      hint: '$\\dfrac{dy}{y^2}=dx$ を積分すると $-\\dfrac1y=x+C$。',
      answer: '<b>$y=\\dfrac{2}{1-2x}$</b>。$-\\dfrac1y=x+C$、$y(0)=2$ より $C=-\\dfrac12$。$y=\\dfrac{-1}{x-\\frac12}=\\dfrac{2}{1-2x}$。$x=\\dfrac12$ で爆発する。<br>$\\dfrac{2}{1+2x}$ は $y\'=-y^2$ の解（符号が逆）。' },
    { name: '円', eq: "y'=-\\dfrac xy", init: [0, 2], view: { xmin: -2.6, xmax: 2.6, ymin: -0.6, ymax: 3.4 },
      cands: [{ tex: 'y=2\\cos x', y: (x) => 2 * Math.cos(x) }, { tex: 'y=2-\\dfrac{x^2}4', y: (x) => 2 - x * x / 4 }, { tex: 'y=\\sqrt{4+x^2}', y: (x) => Math.sqrt(4 + x * x) }, { tex: 'y=\\sqrt{4-x^2}', y: (x) => Math.sqrt(4 - x * x) }], ans: 3,
      text: "微分方程式 $y'=-\\dfrac xy$、初期条件 $y(0)=2$ の解はどれ？（$y\\gt0$）",
      hint: '$y\\,dy=-x\\,dx$ を積分すると $\\dfrac{y^2}2=-\\dfrac{x^2}2+C$。',
      answer: '<b>$y=\\sqrt{4-x^2}$</b>。$x^2+y^2=C$、$(0,\\,2)$ を通るので $C=4$（半径 2 の円）。<br>$y=2-\\dfrac{x^2}4$ は $x=0$ の近くで円とほぼ重なるが、$y\'=-\\dfrac x2$ で $-\\dfrac xy$ と違う。$\\sqrt{4+x^2}$ は $y\'=\\dfrac xy$ の解。' },
    { name: '双曲線', eq: "y'=\\dfrac xy", init: [0, 1], view: { xmin: -2.6, xmax: 2.6, ymin: -0.4, ymax: 4 },
      cands: [{ tex: 'y=\\sqrt{1+x^2}', y: (x) => Math.sqrt(1 + x * x) }, { tex: 'y=\\sqrt{1-x^2}', y: (x) => Math.sqrt(1 - x * x) }, { tex: 'y=1+\\dfrac{x^2}2', y: (x) => 1 + x * x / 2 }, { tex: 'y=e^{x^2/2}', y: (x) => E(x * x / 2) }], ans: 0,
      text: "微分方程式 $y'=\\dfrac xy$、初期条件 $y(0)=1$ の解はどれ？（$y\\gt0$）",
      hint: '$y\\,dy=x\\,dx$ を積分すると $\\dfrac{y^2}2=\\dfrac{x^2}2+C$。',
      answer: '<b>$y=\\sqrt{1+x^2}$</b>。$y^2-x^2=1$（双曲線）。$y\'=\\dfrac{x}{\\sqrt{1+x^2}}=\\dfrac xy$。<br>$e^{x^2/2}$ は $y\'=xy$ の解、$1+\\dfrac{x^2}2$ は $y\'=x$ の解。' },
    { name: 'ロジスティック', eq: "y'=y(1-y)", init: [0, 0.5], view: { xmin: -4.5, xmax: 4.5, ymin: -0.3, ymax: 1.6 },
      cands: [{ tex: 'y=\\dfrac{1}{1+e^{-2x}}', y: (x) => 1 / (1 + E(-2 * x)) }, { tex: 'y=\\dfrac12e^{x}', y: (x) => E(x) / 2 }, { tex: 'y=\\dfrac{1}{1+e^{-x}}', y: (x) => 1 / (1 + E(-x)) }, { tex: 'y=\\dfrac{1}{2-x}', y: (x) => 1 / (2 - x) }], ans: 2,
      text: "微分方程式 $y'=y(1-y)$、初期条件 $y(0)=\\dfrac12$ の解はどれ？（4つとも $y(0)=\\dfrac12$）",
      hint: '$K=1,\\ r=1$ のロジスティック方程式。$A=\\dfrac{K-y_0}{y_0}$。',
      answer: '<b>$y=\\dfrac{1}{1+e^{-x}}$</b>。$A=\\dfrac{1-\\frac12}{\\frac12}=1$。<br>$\\dfrac{1}{1+e^{-2x}}$ は $r=2$ の $y\'=2y(1-y)$ の解。$\\dfrac12e^x$ は $y\'=y$ の解（上限がない）。$\\dfrac1{2-x}$ は $y\'=y^2$ の解。' },
  ];
  function initGameSep() {
    const root = $id('w-game-sep');
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.75, 0.5] }, SEP[0].view));
    const st = { sel: -1, wrong: [] };
    let game = null;
    const S = () => SEP[game ? game.k : 0];
    const ctl = root.querySelector('.controls');
    const B = L.game.gameButtons(ctl, '✓ これに決める');
    const conf = L.game.Confetti(root, plot);
    function candChips() {
      const btns = chipRow(R(root, 'cands'), S().cands, -1, (it, i) => { if (game.done) return; st.sel = i; game.formula(); plot.invalidate(); });
      btns.forEach((b, i) => { if (st.wrong.indexOf(i) >= 0) { b.disabled = true; b.classList.add('ng'); } });
    }
    game = L.game.GameShell(root, { key: '6-4:game', stages: SEP, idle: '分けて積分してから、候補を選んで「これに決める」',
      formula: function () {
        const s = S();
        return s.eq + ',\\ \\ y(' + s.init[0] + ')=' + num(s.init[1], 2) + (st.sel >= 0 ? '\\qquad\\text{選んだ：}\\blue{' + s.cands[st.sel].tex + '}' : '');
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
        game.result('🎉 正解！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）　「答えと解説」で計算を確かめよう', 'hit');
        B.bMain.disabled = true; B.bNext.hidden = game.k >= SEP.length - 1;
        conf.fire(plot.X(s.init[0]), plot.Y(s.init[1]));
      } else {
        st.wrong.push(st.sel);
        const y = s.cands[st.sel].y, ok0 = Math.abs(y(s.init[0]) - s.init[1]) < 1e-9;
        let msg = '✗ ちがいます。' + (ok0 ? '初期条件はみたしますが、微分方程式に代入すると左辺と右辺が等しくなりません。' : '初期条件をみたしていません（赤い点を通らない）。');
        st.sel = -1;
        if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; }
        game.result(msg, 'miss');
        candChips();
      }
      game.formula();
      plot.invalidate();
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, SEP.length - 1)));
    plot.draw = function (g) {
      const c = g.c, s = S();
      g.grid({ step: 1, xlabel: 'x', ylabel: 'y' });
      st.wrong.forEach((i) => D.curve(g, s.cands[i].y, { color: c.muted, width: 1.5, dash: [4, 4], alpha: 0.7 }));
      if (game && game.done && game.used && st.sel < 0) D.curve(g, s.cands[s.ans].y, { color: c.primary, width: 3 });
      if (st.sel >= 0) D.curve(g, s.cands[st.sel].y, { color: c.primary, width: 3.5 });
      g.dot(s.init[0], s.init[1], { r: 7, color: c.accent });
      conf.draw(g);
    };
    game.setStage(0);
  }

  /* ==========================================================
     確認問題の答えのグラフ
     ========================================================== */
  function initQuizFigs() {
    document.querySelectorAll('#check canvas[data-q]').forEach(function (cv) {
      const plot = new Plot(cv, { xmin: -0.6, xmax: 12, ymin: -60, ymax: 1120, height: (w) => clamp(w * 0.6, 180, 280) });
      plot.draw = function (g) {
        const c = g.c, f = (t) => 1000 / (1 + 99 * E(-t));
        g.grid({ step: 1, stepY: 200, xlabel: 't\\ (週)', ylabel: 'y' });
        g.line(g.xmin, 1000, g.xmax, 1000, { color: c.accent, width: 1.5, dash: [6, 5] });
        D.curve(g, f, { x0: 0, x1: g.xmax, color: c.primary, width: 3 });
        g.dot(5, f(5), { r: 5, color: c.primary });
        g.tex('(5,\\ 600)', 5, f(5), { size: 13, align: 'left', dx: 8, dy: 10, color: c.primary });
        g.dot(Math.log(891), 900, { r: 5, color: c.amber });
        g.tex('(6.8,\\ 900)', Math.log(891), 900, { size: 13, align: 'left', dx: 8, dy: 12, color: c.amber });
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initLogiAnim, 'w-logi-anim'],
    [initLogistic, 'w-logistic'],
    [initRain, 'w-rain'],
    [initChain, 'w-chain'],
    [initGameSep, 'w-game-sep'],
    [initQuizFigs, 'check'],
  ]);
})();
