/* 第5章 5.7節 三角関数の積分：パターンと置換 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff), integral/js/int-common.js (Int)
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff, I = window.Int;
  const { el, setTex, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 3 : d);
  const PI = Math.PI;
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
  // x 軸に π/4 ごとの目盛り（TeX）
  function piTicks(g, list) {
    list.forEach(function (t) {
      g.line(t[0], -0.03 * (g.ymax - g.ymin), t[0], 0.03 * (g.ymax - g.ymin), { color: g.c.muted, width: 1.2 });
      g.tex(t[1].replace(/\\frac/g, '\\dfrac'), t[0], 0, { align: 'center', valign: 'top', dy: 6, size: 13, color: g.c.muted });
    });
  }

  /* ==========================================================
     5.7(7) 山を切って谷へ：sin²x の平均は 1/2
     ========================================================== */
  function initHalf() {
    const root = $id('w-half');
    const FNS = [
      { tex: '\\sin^2x', f: (x) => Math.sin(x) ** 2, lab: 'y=\\sin^2x',
        pieces: [{ x0: PI / 4, x1: PI / 2, px: PI / 4 }, { x0: PI / 2, x1: 3 * PI / 4, px: 3 * PI / 4 }] },
      { tex: '\\cos^2x', f: (x) => Math.cos(x) ** 2, lab: 'y=\\cos^2x',
        pieces: [{ x0: 0, x1: PI / 4, px: PI / 4 }, { x0: 3 * PI / 4, x1: PI, px: 3 * PI / 4 }] },
    ];
    const st = { k: 0, p: 0, play: false };
    const F = () => FNS[st.k];
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.3, xmax: PI + 0.3, ymin: -0.22, ymax: 1.3, ratio: [0.66, 0.42] });
    const sp = slider(root.querySelector('.controls'), { tex: '\\text{動かす}', min: 0, max: 1, step: 0.01, value: 0, color: 'primary', aria: '山を動かす割合', fmt: (v) => Math.round(v * 100) + '%' });
    sp.on((v) => { stop(); st.p = v; update(); });
    chipRow(R(root, 'fns'), FNS, 0, (it, i) => { st.k = i; update(); });
    const bP = R(root, 'play');
    const show = () => { bP.textContent = st.play ? '⏸ 止める' : '▶ 山を谷へ'; };
    const stop = () => { if (st.play) { st.play = false; show(); } };
    const anim = L.animate(root, function (dt) {
      if (!st.play) return false;
      st.p = Math.min(1, st.p + dt / 2.2);
      if (st.p >= 1) { st.play = false; show(); }
      update();
      return st.play;
    });
    bP.addEventListener('click', () => { st.play = !st.play; if (st.play && st.p >= 1) st.p = 0; show(); if (st.play) anim.kick(); });
    show();
    function update() {
      sp.set(st.p);
      const nm = F().tex;
      tex(root, 'area', '\\displaystyle\\int_0^{\\pi}' + nm + '\\,dx=\\left[\\frac x2' + (st.k ? '+' : '-') + '\\frac{\\sin2x}{4}\\right]_0^{\\pi}=\\frac{\\pi}{2}');
      tex(root, 'mean', '\\dfrac{1}{\\pi}\\displaystyle\\int_0^{\\pi}' + nm + '\\,dx=\\dfrac12');
      setHTML(R(root, 'how'), st.p >= 0.999
        ? '山が谷にぴったり収まり、横 $\\pi$・高さ $\\dfrac12$ の長方形になりました。面積は $\\dfrac{\\pi}{2}$、平均の高さは $\\dfrac12$。'
        : '$\\dfrac12$ より上の山（濃い青）を、端の点を中心に半回転させると、となりの谷にぴったり入ります。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, ctx = g.ctx, f = F().f;
      g.grid({ step: 10, stepY: 10, labels: false });
      piTicks(g, [[PI / 4, '\\frac{\\pi}{4}'], [PI / 2, '\\frac{\\pi}{2}'], [3 * PI / 4, '\\frac{3\\pi}{4}'], [PI, '\\pi']]);
      [[0.5, '\\dfrac12'], [1, '1']].forEach((t) => g.tex(t[1], 0, t[0], { align: 'right', dx: -6, size: 13, color: c.muted }));
      // 1/2 より下の部分（動かない）
      I.fill(g, (x) => Math.min(f(x), 0.5), 0, PI, { alpha: 0.2 });
      g.line(0, 0.5, PI, 0.5, { color: c.muted, width: 1.4, dash: [6, 5] });
      if (st.p >= 0.999) { ctx.save(); ctx.strokeStyle = c.primary; ctx.lineWidth = 2; ctx.strokeRect(g.X(0), g.Y(0.5), g.X(PI) - g.X(0), g.Y(0) - g.Y(0.5)); ctx.restore();
        g.texPx('\\displaystyle\\int_0^{\\pi}' + F().tex + '\\,dx=\\frac{\\pi}{2}', g.X(PI / 2), g.Y(0.25), { align: 'center', size: 14, color: c.primary }); }
      // 動く山
      F().pieces.forEach(function (P) {
        const pts = [], n = 60;
        for (let i = 0; i <= n; i++) { const x = P.x0 + (P.x1 - P.x0) * i / n; pts.push([g.X(x), g.Y(f(x))]); }
        pts.push([g.X(P.x1), g.Y(0.5)], [g.X(P.x0), g.Y(0.5)]);
        const cx = g.X(P.px), cy = g.Y(0.5), sgn = Math.abs(P.px - P.x0) < 1e-9 ? -1 : 1, th = sgn * st.p * PI;
        ctx.save();
        ctx.translate(cx, cy); ctx.rotate(th); ctx.translate(-cx, -cy);
        ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
        ctx.globalAlpha = 0.45; ctx.fillStyle = c.primary; ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = c.primary; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.restore();
      });
      D.curve(g, f, { x0: 0, x1: PI, color: c.primary, width: 3, alpha: st.p > 0 ? 0.45 : 1 });
      g.texPx('\\blue{' + F().lab + '}', g.w - 8, 8, { align: 'right', valign: 'top', size: 15 });
    };
    update();
  }

  /* ==========================================================
     5.7(5) 単位円で見るワイエルシュトラス置換
     ========================================================== */
  function initWeier() {
    const root = $id('w-weier');
    const st = { x: 1.1 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -2.4, xmax: 2.4, equal: true, yc: 0, ratio: [0.95, 0.62] });
    const sx = slider(root.querySelector('.controls'), { tex: 'x', min: -2.8, max: 2.8, step: 0.01, value: st.x, color: 'primary', aria: '角 x（ラジアン）' });
    sx.on((v) => { st.x = v; update(); });
    plot.addHandle({
      get x() { return Math.cos(st.x); }, get y() { return Math.sin(st.x); }, color: plot.c ? plot.c.primary : undefined, r: 8,
      drag(x, y) { st.x = clamp(Math.atan2(y, x), -2.8, 2.8); update(); },
    });
    function update() {
      sx.set(st.x);
      const x = st.x, t = Math.tan(x / 2), t2 = t * t;
      tex(root, 'ang', 'x=' + fm(x, 2) + '\\ (' + fm(x * 180 / PI, 1) + '^\\circ),\\quad \\dfrac x2=' + fm(x / 2, 3) + '\\ (' + fm(x * 90 / PI, 1) + '^\\circ)');
      tex(root, 't', '\\amber{t}=\\tan\\dfrac x2=\\amber{' + fm(t, 3) + '}');
      tex(root, 'cos', '\\cos x=' + fm(Math.cos(x), 4) + ',\\quad \\dfrac{1-\\amber{t}^2}{1+\\amber{t}^2}=' + fm((1 - t2) / (1 + t2), 4));
      tex(root, 'sin', '\\sin x=' + fm(Math.sin(x), 4) + ',\\quad \\dfrac{2\\amber{t}}{1+\\amber{t}^2}=' + fm(2 * t / (1 + t2), 4));
      setHTML(R(root, 'how'), Math.abs(x) > 2.4
        ? '$x$ が $\\pi$ に近づくと、点 P は A に近づき、直線は縦に近づいて $t=\\tan\\frac x2$ はとても大きくなります（$x=\\pi$ では使えない）。'
        : 'A での角（円周角）はいつも中心角 $x$ の半分。直線 AP が $Y$ 軸と交わる高さ（緑）が $t=\\tan\\frac x2$ です。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, ctx = g.ctx, x = st.x, t = Math.tan(x / 2), P = [Math.cos(x), Math.sin(x)];
      plot.handles[0].color = c.primary;
      g.grid({ step: 0.5, labels: false, xlabel: 'X', ylabel: 'Y' });
      // 単位円
      ctx.save(); ctx.strokeStyle = c.text; ctx.lineWidth = 2; ctx.beginPath();
      ctx.arc(g.X(0), g.Y(0), g.X(1) - g.X(0), 0, 2 * PI); ctx.stroke(); ctx.restore();
      // 中心角 x と円周角 x/2 の弧
      const arc = (cx, cy, r, a, col, w) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(g.X(cx), g.Y(cy), r * g.pxPerX, 0, -a, a > 0); ctx.stroke(); ctx.restore(); };
      arc(0, 0, 0.28, x, c.primary, 2.5);
      arc(-1, 0, 0.5, x / 2, c.amber, 2.5);
      // 半径 OP、直線 AP（延長）
      g.line(0, 0, P[0], P[1], { color: c.primary, width: 2 });
      const xe = g.xmax;
      g.line(-1 - 0.4, -0.4 * t, xe, t * (xe + 1), { color: c.amber, width: 2.5 });
      g.line(P[0], 0, P[0], P[1], { color: c.muted, width: 1.2, dash: [4, 4] });
      g.line(0, P[1], P[0], P[1], { color: c.muted, width: 1.2, dash: [4, 4] });
      g.dot(-1, 0, { r: 5, color: c.text });
      g.dot(1, 0, { r: 4, color: c.muted });
      g.tex('\\mathrm{A}', -1, 0, { align: 'right', valign: 'top', dx: -6, dy: 4, size: 15 });
      g.tex('\\mathrm{B}', 1, 0, { align: 'left', valign: 'top', dx: 5, dy: 4, size: 15, color: c.muted });
      g.tex('\\mathrm{P}', P[0], P[1], { align: P[0] >= 0 ? 'left' : 'right', valign: 'bottom', dx: P[0] >= 0 ? 10 : -10, dy: P[1] >= 0 ? -6 : 22, size: 15 });
      const ha = x / 2, hm = x / 4;
      g.tex('x', 0.42 * Math.cos(ha), 0.42 * Math.sin(ha), { align: 'center', size: 15, color: c.primary });
      g.tex('\\dfrac x2', -1 + 0.72 * Math.cos(hm), 0.72 * Math.sin(hm), { align: 'center', size: 15, color: c.amber });
      if (t > g.ymin && t < g.ymax) {
        g.dot(0, t, { r: 6, color: c.amber });
        g.tex('\\amber{t}', 0, t, { align: 'right', dx: -9, dy: t >= 0 ? -10 : 10, size: 16 });
      } else g.texPx('\\amber{t=' + fm(t, 2) + '}\\ ' + (t > 0 ? '\\uparrow' : '\\downarrow'), g.X(0) + 6, t > 0 ? 8 : g.h - 8, { align: 'left', valign: t > 0 ? 'top' : 'bottom', size: 14 });
      g.texPx('\\amber{Y=t(X+1)}', g.w - 8, g.h - 8, { align: 'right', valign: 'bottom', size: 14 });
    };
    update();
  }

  /* ==========================================================
     5.7(3) ウォリス積分 I_n = ∫_0^{π/2} sinⁿx dx
     ========================================================== */
  function initWallis() {
    const root = $id('w-wallis');
    const st = { n: 4 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.12, xmax: PI / 2 + 0.12, ymin: -0.12, ymax: 1.15, ratio: [0.7, 0.42] });
    const sn = slider(root.querySelector('.controls'), { tex: 'n', min: 0, max: 20, step: 1, value: st.n, color: 'primary', aria: '指数 n' });
    sn.on((v) => { st.n = v; update(); });
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    function update() {
      const n = st.n, even = n % 2 === 0;
      let num = 1, den = 1; const fr = [];
      for (let k = n; k >= 2; k -= 2) { num *= k - 1; den *= k; fr.push('\\dfrac{' + (k - 1) + '}{' + k + '}'); }
      const g0 = gcd(num, den); num /= g0; den /= g0;
      let res, val;
      if (even) {
        const d2 = den * 2, g1 = gcd(num, d2);
        res = '\\dfrac{' + (num / g1 === 1 ? '' : num / g1) + '\\pi}{' + d2 / g1 + '}';
        val = num / den * PI / 2;
        fr.push('\\dfrac{\\pi}{2}');
      } else {
        res = den === 1 ? String(num) : '\\dfrac{' + num + '}{' + den + '}';
        val = num / den;
        fr.push('1');
      }
      const chain = fr.length > 5 ? fr.slice(0, 2).join('\\cdot') + '\\cdots' + fr.slice(-2).join('\\cdot') : fr.join('\\cdot');
      tex(root, 'form', 'I_{' + n + '}=' + (n < 2 ? '' : chain + '=') + res);
      tex(root, 'val', 'I_{' + n + '}=' + res + '\\approx' + fm(val, 4) + '\\quad(\\text{数値積分 }' + fm(I.integrate((x) => Math.sin(x) ** n, 0, PI / 2), 4) + ')');
      setHTML(R(root, 'how'), n >= 8
        ? '$n$ が大きいと、$1$ より小さい値は何回もかけるうちに $0$ に近づくので、山は右端 $x=\\frac\\pi2$ の近くだけに寄って細くなります。それでも面積はゆっくりとしか $0$ に近づきません。'
        : '灰色は $n-2$ のときのグラフ。$n$ を2つ上げると面積は $\\dfrac{n-1}{n}$ 倍になります。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, n = st.n, f = (x) => Math.sin(x) ** n;
      g.grid({ step: 10, stepY: 0.5, labels: false });
      [[PI / 4, '\\dfrac{\\pi}{4}'], [PI / 2, '\\dfrac{\\pi}{2}']].forEach((t) => {
        g.line(t[0], -0.03, t[0], 0.03, { color: c.muted, width: 1.2 });
        g.tex(t[1], t[0], 0, { align: 'center', valign: 'top', dy: 6, size: 13, color: c.muted });
      });
      g.tex('1', 0, 1, { align: 'right', dx: -6, size: 13, color: c.muted });
      if (n >= 2) D.curve(g, (x) => Math.sin(x) ** (n - 2), { x0: 0, x1: PI / 2, color: c.muted, width: 1.5, dash: [5, 4] });
      I.fill(g, f, 0, PI / 2, { alpha: 0.25 });
      D.curve(g, f, { x0: 0, x1: PI / 2, color: c.primary, width: 3 });
      g.texPx('\\blue{y=\\sin^{' + n + '}x}', g.X(0.15), g.Y(1.05), { align: 'left', valign: 'top', size: 15 });
      g.texPx('I_{' + n + '}=\\displaystyle\\int_0^{\\pi/2}\\sin^{' + n + '}x\\,dx=' + fm(I.integrate(f, 0, PI / 2), 4), g.X(0.15), g.Y(0.86), { align: 'left', valign: 'top', size: 14, color: c.primary });
    };
    update();
  }

  /* ==========================================================
     5.7(8) コンセントの電圧の波と実効値
     ========================================================== */
  function initAC() {
    const root = $id('w-ac');
    const cvs = root.querySelectorAll('canvas');
    const st = { f: 50, ve: 100 };
    const pV = new Plot(cvs[0], { xmin: -16, xmax: 46, ymin: -330, ymax: 330, ratio: [0.8, 0.4] });
    const pS = new Plot(cvs[1], { xmin: -16, xmax: 46, ymin: -8000, ymax: 92000, ratio: [0.5, 0.22] });
    chipRow(R(root, 'fs'), [{ tex: '\\text{東日本 }50\\,\\mathrm{Hz}', f: 50 }, { tex: '\\text{西日本 }60\\,\\mathrm{Hz}', f: 60 }], 0, (it) => { st.f = it.f; update(); });
    chipRow(R(root, 'vs'), [{ tex: '\\text{家庭用 }100\\,\\mathrm{V}', v: 100 }, { tex: '\\text{エアコン用 }200\\,\\mathrm{V}', v: 200 }], 0, (it) => { st.ve = it.v; update(); });
    const Vm = () => st.ve * Math.SQRT2;
    const V = (ms) => Vm() * Math.sin(2 * PI * st.f * ms / 1000);
    function update() {
      const f = st.f, T = 1000 / f;
      tex(root, 'f', 'f=' + f + '\\ \\mathrm{Hz},\\quad T=\\dfrac{1}{' + f + '}\\approx' + fm(1 / f, 4) + '\\ \\text{秒},\\quad \\omega=2\\pi f=' + 2 * f + '\\pi\\approx' + fm(2 * PI * f, 0));
      tex(root, 'vm', 'V_m=' + st.ve + '\\sqrt2\\approx' + fm(Vm(), 0) + '\\ \\mathrm{V}');
      tex(root, 've', '\\sqrt{V^2\\text{ の平均}}=\\sqrt{\\dfrac{V_m^2}{2}}=\\dfrac{V_m}{\\sqrt2}=\\teal{' + st.ve + '\\ \\mathrm{V}}');
      pV.invalidate(); pS.invalidate();
    }
    pV.draw = function (g) {
      const c = g.c, vm = Vm(), T = 1000 / st.f;
      g.grid({ step: 5, stepY: 100, labels: false, xlabel: 't\\ (ミリ秒)', ylabel: '' });
      [10, 20, 30, 40].forEach((t) => g.texPx(String(t), g.X(t), g.Y(0) + 4, { align: 'center', valign: 'top', size: 11, color: c.muted }));
      g.line(0, vm, g.xmax, vm, { color: c.muted, width: 1.2, dash: [5, 5] });
      g.line(0, -vm, g.xmax, -vm, { color: c.muted, width: 1.2, dash: [5, 5] });
      g.line(0, st.ve, g.xmax, st.ve, { color: c.teal, width: 2, dash: [7, 5] });
      D.curve(g, V, { x0: 0, x1: g.xmax, color: c.primary, width: 3 });
      g.texPx('V_m=' + fm(vm, 0), g.X(0) - 4, g.Y(vm), { align: 'right', size: 13, color: c.muted });
      g.texPx('-' + fm(vm, 0), g.X(0) - 4, g.Y(-vm), { align: 'right', size: 13, color: c.muted });
      g.texPx('0', g.X(0) - 4, g.Y(0), { align: 'right', size: 13, color: c.muted });
      g.texPx('\\teal{\\text{実効値 }' + st.ve + '}', g.X(0) - 4, g.Y(st.ve), { align: 'right', size: 13 });
      // 1周期
      const yb = -vm - 12;
      g.arrow(T / 2, yb, 0, yb, { color: c.accent, width: 1.8, head: 9 });
      g.arrow(T / 2, yb, T, yb, { color: c.accent, width: 1.8, head: 9 });
      g.line(T, -vm, T, vm, { color: c.accent, width: 1, dash: [3, 4] });
      g.tex('\\red{T=' + fm(T, 1) + '\\,\\text{ms}}', T / 2, yb, { align: 'center', valign: 'top', dy: 4, size: 13 });
    };
    pS.draw = function (g) {
      const c = g.c, vm = Vm(), m = vm * vm / 2;
      g.grid({ step: 5, stepY: 1e9, labels: false, xlabel: 't', ylabel: '' });
      const sc = 84000 / (vm * vm);
      const f2 = (t) => V(t) ** 2 * sc;
      I.fill(g, f2, 0, g.xmax, { alpha: 0.18 });
      D.curve(g, f2, { x0: 0, x1: g.xmax, color: c.primary, width: 2.5 });
      g.line(0, m * sc, g.xmax, m * sc, { color: c.teal, width: 2, dash: [7, 5] });
      g.line(0, vm * vm * sc, g.xmax, vm * vm * sc, { color: c.muted, width: 1, dash: [4, 4] });
      g.texPx('\\teal{\\text{平均 }\\tfrac{V_m^2}{2}}', g.X(0) - 4, g.Y(m * sc), { align: 'right', size: 13 });
    };
    update();
  }

  /* ==========================================================
     5.7(8) メルカトル図法の緯線の間隔
     ========================================================== */
  function initMerc() {
    const root = $id('w-merc');
    const cvs = root.querySelectorAll('canvas');
    const yOf = (deg) => { const s = Math.sin(deg * PI / 180); return 0.5 * Math.log((1 + s) / (1 - s)); };
    const st = { p: 60 };
    const pG = new Plot(cvs[0], { xmin: -1.45, xmax: 1.45, equal: true, yc: 0.05, ratio: [0.9, 0.9] });
    const pM = new Plot(cvs[1], { xmin: -PI - 1.1, xmax: PI + 1.3, ymin: -0.45, ymax: 3.3, ratio: [0.6, 0.9] });
    const pA = new Plot(cvs[2], { xmin: -6, xmax: 92, ymin: -0.6, ymax: 6.5, ratio: [0.6, 0.32] });
    const sp = slider(root.querySelector('.controls'), { tex: '\\varphi', min: 0, max: 85, step: 1, value: st.p, color: 'primary', aria: '緯度 φ（度）', fmt: (v) => v + '°' });
    sp.on((v) => { st.p = v; update(); });
    function update() {
      const p = st.p, r = p * PI / 180;
      tex(root, 'y', 'y(' + p + '^\\circ)=\\dfrac12\\log\\dfrac{1+\\sin\\varphi}{1-\\sin\\varphi}=' + fm(yOf(p), 3) + '\\quad(\\text{地球儀では }\\varphi=' + fm(r, 3) + ')');
      tex(root, 'k', '\\dfrac{1}{\\cos' + p + '^\\circ}=' + fm(1 / Math.cos(r), 2) + '\\ \\text{倍（縦にも横にも）}');
      setHTML(R(root, 'how'), p >= 60
        ? '緯度 $' + p + '^\\circ$ では、地図は $' + fm(1 / Math.cos(r), 1) + '$ 倍に拡大されています。$\\varphi\\to90^\\circ$ で積分 $y(\\varphi)$ は限りなく大きくなるので、極は地図にかけません。'
        : '積分 $\\displaystyle y(\\varphi)=\\int_0^{\\varphi}\\frac{d\\theta}{\\cos\\theta}$（地図の高さ）は、低緯度ではほぼ $\\varphi$（ラジアン）と同じ。高緯度になるほど $\\frac{1}{\\cos\\varphi}$ が大きくなり、緯線の間隔が広がります。');
      pA.invalidate(); pM.invalidate(); pG.invalidate();
    }
    // 地球儀：少し上から見た球。緯度 φ の緯線（半径 cos φ の円）を青で
    const AL = 22 * PI / 180;
    const proj = (ph, la) => { const x = Math.cos(ph) * Math.sin(la), y = Math.sin(ph), z = Math.cos(ph) * Math.cos(la);
      return { X: x, Y: y * Math.cos(AL) - z * Math.sin(AL), v: y * Math.sin(AL) + z * Math.cos(AL) >= -1e-9 }; };
    function curve3(g, fn, o) {
      const n = 120; let seg = [], vis = null;
      const flush = () => { if (seg.length > 1) g.poly(seg, { color: o.color, width: vis ? o.width : Math.max(1, o.width * 0.6), alpha: vis ? 1 : 0.3, dash: vis ? null : [3, 4] }); };
      for (let i = 0; i <= n; i++) {
        const q = fn(i / n);
        if (vis !== null && q.v !== vis) { seg.push([q.X, q.Y]); flush(); seg = []; }
        vis = q.v; seg.push([q.X, q.Y]);
      }
      flush();
    }
    pG.draw = function (g) {
      const c = g.c, ctx = g.ctx, ph = st.p * PI / 180;
      ctx.save(); ctx.fillStyle = c.primary; ctx.globalAlpha = 0.06; ctx.beginPath(); ctx.arc(g.X(0), g.Y(0), g.pxPerX, 0, 2 * PI); ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = c.text; ctx.lineWidth = 1.8; ctx.stroke(); ctx.restore();
      for (let la = 0; la < 180; la += 30) curve3(g, (u) => proj(-PI / 2 + PI * u, la * PI / 180), { color: c.muted, width: 1 });
      for (let la = 180; la < 360; la += 30) curve3(g, (u) => proj(-PI / 2 + PI * u, la * PI / 180), { color: c.muted, width: 1 });
      [-60, -30, 30, 60].forEach((d) => curve3(g, (u) => proj(d * PI / 180, 2 * PI * u), { color: c.muted, width: 1 }));
      curve3(g, (u) => proj(0, 2 * PI * u), { color: c.axis, width: 1.8 });
      // 地軸
      g.line(0, -Math.cos(AL) - 0.12, 0, Math.cos(AL) + 0.12, { color: c.muted, width: 1.2, dash: [4, 4] });
      // 選んだ緯線
      curve3(g, (u) => proj(ph, 2 * PI * u), { color: c.primary, width: 3 });
      const cy = Math.sin(ph) * Math.cos(AL), cx = Math.cos(ph);
      g.line(0, 0, cx, cy, { color: c.muted, width: 1.5 });
      g.line(0, cy, cx, cy, { color: c.accent, width: 2.5 });
      g.dot(cx, cy, { r: 4.5, color: c.accent });
      const arcPts = []; for (let i = 0; i <= 30; i++) { const u = ph * i / 30; arcPts.push([0.28 * Math.cos(u), 0.28 * Math.sin(u) * Math.cos(AL)]); }
      if (ph > 0.05) g.poly(arcPts, { color: c.text, width: 1.5 });
      g.tex('\\varphi', 0.4 * Math.cos(ph / 2), 0.4 * Math.sin(ph / 2) * Math.cos(AL), { align: 'center', size: 14 });
      g.tex('\\red{\\cos\\varphi}', cx / 2, cy, { align: 'center', valign: 'bottom', dy: -4, size: 14 });
      g.tex('1', cx / 2, cy / 2, { align: 'left', valign: 'top', dx: 4, dy: 2, size: 13, color: c.muted });
      g.texPx('\\blue{\\text{緯線の長さ }2\\pi\\cos\\varphi=' + fm(2 * PI * Math.cos(ph), 2) + '}', g.w / 2, g.h - 6, { align: 'center', valign: 'bottom', size: 13 });
    };
    const f = (d) => 1 / Math.cos(d * PI / 180);
    pA.draw = function (g) {
      const c = g.c;
      g.grid({ step: 10, stepY: 1, xlabel: '\\varphi\\ (度)', ylabel: '' });
      I.fill(g, f, 0, st.p, { alpha: 0.25 });
      D.curve(g, f, { x0: 0, x1: 88, color: c.primary, width: 3 });
      g.line(st.p, 0, st.p, f(st.p), { color: c.primary, width: 1.5, dash: [4, 4] });
      g.texPx('\\blue{y=\\dfrac{1}{\\cos\\varphi}}', g.X(8), g.Y(4.6), { align: 'left', size: 15 });
      if (st.p >= 30) g.texPx('\\displaystyle\\int_0^{\\varphi}\\frac{d\\theta}{\\cos\\theta}=y(\\varphi)', g.X(st.p / 2), g.Y(0.55), { align: 'center', size: 13, color: c.primary });
    };
    pM.draw = function (g) {
      const c = g.c, ctx = g.ctx, top = yOf(85);
      ctx.save(); ctx.fillStyle = c.primary; ctx.globalAlpha = 0.06;
      ctx.fillRect(g.X(-PI), g.Y(top), g.X(PI) - g.X(-PI), g.Y(0) - g.Y(top)); ctx.restore();
      for (let lo = -180; lo <= 180; lo += 30) g.line(lo * PI / 180, 0, lo * PI / 180, top, { color: c.grid, width: 1 });
      for (let d = 0; d <= 80; d += 10) {
        const y = yOf(d);
        g.line(-PI, y, PI, y, { color: d === 0 ? c.axis : c.muted, width: d === 0 ? 1.8 : 1 });
        if (d % 20 === 0) g.texPx(d + '^\\circ', g.X(-PI) - 5, g.Y(y), { align: 'right', size: 12, color: c.muted });
      }
      // 地球儀と同じ間隔（参考）
      for (let d = 0; d <= 80; d += 10) g.line(PI + 0.25, d * PI / 180, PI + 0.55, d * PI / 180, { color: c.muted, width: 1.2 });
      g.texPx('\\text{地球儀}', g.X(PI + 0.4), g.Y(80 * PI / 180) - 6, { align: 'center', valign: 'bottom', size: 11, color: c.muted });
      // 同じ大きさの円が、緯度が高いほど大きくかかれる
      [0, 30, 50, 65].forEach(function (d) {
        const rr = 0.08 / Math.cos(d * PI / 180) * g.pxPerX;
        ctx.save(); ctx.strokeStyle = c.teal; ctx.lineWidth = 1.6; ctx.beginPath();
        ctx.arc(g.X(1.9), g.Y(yOf(d)), rr, 0, 2 * PI); ctx.stroke(); ctx.restore();
      });
      const y = yOf(st.p);
      g.line(-PI, y, PI, y, { color: c.primary, width: 3 });
      g.texPx('\\blue{' + st.p + '^\\circ}', g.X(-PI) + 6, g.Y(y) - 4, { align: 'left', valign: 'bottom', size: 13 });
      g.texPx('\\blue{\\text{長さ }2\\pi\\ (\\text{横に }\\tfrac{1}{\\cos\\varphi}\\text{ 倍})}', g.w / 2, g.h - 6, { align: 'center', valign: 'bottom', size: 13 });
    };
    update();
  }

  /* ==========================================================
     5.7(9) チャレンジ：どのパターン？
     ========================================================== */
  const OPTS = [
    { id: 'A', html: '半角の公式' },
    { id: 'B', html: '積を和に' },
    { id: 'C', html: '奇数乗を<wbr>1つ取り出す' },
    { id: 'E', html: '$\\tan$ の公式・<wbr>$\\frac{f\'}{f}$' },
    { id: 'D', html: 'ワイエルシュ<wbr>トラス置換' },
  ];
  const NAME = { A: '半角の公式', B: '積を和に', C: '奇数乗を1つ取り出す', D: 'ワイエルシュトラス置換', E: '$\\tan$ の公式・$\\frac{f\'}{f}$' };
  const sin = Math.sin, cos = Math.cos, tan = Math.tan, atan = Math.atan, S3 = Math.sqrt(3);
  const PB = [
    [
      { q: '\\cos^2x', ok: 'A', f: (x) => cos(x) ** 2, F: (x) => x / 2 + sin(2 * x) / 4,
        sol: '\\int\\cos^2x\\,dx=\\int\\frac{1+\\cos2x}{2}\\,dx=\\frac x2+\\frac{\\sin2x}{4}+C' },
      { q: '\\sin5x\\cos2x', ok: 'B', f: (x) => sin(5 * x) * cos(2 * x), F: (x) => -cos(7 * x) / 14 - cos(3 * x) / 6,
        sol: '\\sin5x\\cos2x=\\tfrac12(\\sin7x+\\sin3x)\\ \\Rightarrow\\ -\\frac{\\cos7x}{14}-\\frac{\\cos3x}{6}+C' },
      { q: '\\cos^3x', ok: 'C', f: (x) => cos(x) ** 3, F: (x) => sin(x) - sin(x) ** 3 / 3,
        sol: '\\int(1-\\sin^2x)\\cos x\\,dx=\\int(1-t^2)\\,dt\\ (t=\\sin x)=\\sin x-\\frac{\\sin^3x}{3}+C' },
    ],
    [
      { q: '\\sin^22x', ok: 'A', f: (x) => sin(2 * x) ** 2, F: (x) => x / 2 - sin(4 * x) / 8,
        sol: '\\int\\frac{1-\\cos4x}{2}\\,dx=\\frac x2-\\frac{\\sin4x}{8}+C' },
      { q: '\\cos3x\\cos x', ok: 'B', f: (x) => cos(3 * x) * cos(x), F: (x) => sin(4 * x) / 8 + sin(2 * x) / 4,
        sol: '\\cos3x\\cos x=\\tfrac12(\\cos2x+\\cos4x)\\ \\Rightarrow\\ \\frac{\\sin2x}{4}+\\frac{\\sin4x}{8}+C' },
      { q: '\\sin x\\cos^4x', ok: 'C', f: (x) => sin(x) * cos(x) ** 4, F: (x) => -(cos(x) ** 5) / 5,
        sol: 't=\\cos x,\\ dt=-\\sin x\\,dx:\\ \\int t^4\\,(-dt)=-\\frac{\\cos^5x}{5}+C' },
    ],
    [
      { q: '\\tan x', ok: 'E', f: (x) => tan(x), F: (x) => -Math.log(Math.abs(cos(x))),
        sol: '\\int\\frac{\\sin x}{\\cos x}\\,dx=-\\int\\frac{(\\cos x)\'}{\\cos x}\\,dx=-\\log|\\cos x|+C' },
      { q: '\\sin^2x\\cos^2x', ok: 'A', f: (x) => (sin(x) * cos(x)) ** 2, F: (x) => x / 8 - sin(4 * x) / 32,
        sol: '\\sin^2x\\cos^2x=\\tfrac14\\sin^22x=\\tfrac{1-\\cos4x}{8}\\ \\Rightarrow\\ \\frac x8-\\frac{\\sin4x}{32}+C' },
      { q: '\\dfrac{1}{2+\\cos x}', ok: 'D', f: (x) => 1 / (2 + cos(x)), F: (x) => 2 / S3 * atan(tan(x / 2) / S3),
        sol: 't=\\tan\\tfrac x2:\\ \\int\\frac{2\\,dt}{t^2+3}=\\frac{2}{\\sqrt3}\\tan^{-1}\\Bigl(\\frac{1}{\\sqrt3}\\tan\\frac x2\\Bigr)+C' },
    ],
    [
      { q: '\\sin^3x\\cos^2x', ok: 'C', f: (x) => sin(x) ** 3 * cos(x) ** 2, F: (x) => -(cos(x) ** 3) / 3 + cos(x) ** 5 / 5,
        sol: 't=\\cos x:\\ -\\int(1-t^2)t^2\\,dt=-\\frac{\\cos^3x}{3}+\\frac{\\cos^5x}{5}+C' },
      { q: '\\tan^2x', ok: 'E', f: (x) => tan(x) ** 2, F: (x) => tan(x) - x,
        sol: '\\int\\Bigl(\\frac{1}{\\cos^2x}-1\\Bigr)dx=\\tan x-x+C' },
      { q: '\\sin4x\\sin x', ok: 'B', f: (x) => sin(4 * x) * sin(x), F: (x) => sin(3 * x) / 6 - sin(5 * x) / 10,
        sol: '\\sin4x\\sin x=\\tfrac12(\\cos3x-\\cos5x)\\ \\Rightarrow\\ \\frac{\\sin3x}{6}-\\frac{\\sin5x}{10}+C' },
    ],
    [
      { q: '\\cos^4x', ok: 'A', f: (x) => cos(x) ** 4, F: (x) => 3 * x / 8 + sin(2 * x) / 4 + sin(4 * x) / 32,
        sol: '\\cos^4x=\\tfrac38+\\tfrac12\\cos2x+\\tfrac18\\cos4x\\ \\Rightarrow\\ \\frac38x+\\frac{\\sin2x}{4}+\\frac{\\sin4x}{32}+C' },
      { q: '\\dfrac{1}{2+\\sin x}', ok: 'D', f: (x) => 1 / (2 + sin(x)), F: (x) => 2 / S3 * atan((2 * tan(x / 2) + 1) / S3),
        sol: 't=\\tan\\tfrac x2:\\ \\int\\frac{dt}{t^2+t+1}=\\frac{2}{\\sqrt3}\\tan^{-1}\\frac{2\\tan\\frac x2+1}{\\sqrt3}+C' },
      { q: '\\dfrac{\\sin x}{1+\\cos^2x}', ok: 'C', f: (x) => sin(x) / (1 + cos(x) ** 2), F: (x) => -atan(cos(x)),
        sol: 't=\\cos x,\\ dt=-\\sin x\\,dx:\\ -\\int\\frac{dt}{1+t^2}=-\\tan^{-1}(\\cos x)+C' },
    ],
  ];
  const STAGES = [
    { name: '基本', text: '積分を見て、いちばん楽な方法を選ぼう（3問）。' },
    { name: '倍の角', text: '$\\sin2x$ や $\\cos3x$ のような倍の角が入っても、考え方は同じ（3問）。' },
    { name: '分数の形', text: '$\\tan$ や分数の形も出てきます（3問）。' },
    { name: 'まぜこぜ', text: 'いろいろなパターンのまぜこぜ（3問）。' },
    { name: '仕上げ', text: '最後のステージ。ワイエルシュトラス置換は「ほかで解けないとき」だけ（3問）。' },
  ].map(function (S, k) {
    S.hint = '見分け方：2乗だけ → 半角、ちがう角のかけ算 → 積を和に、奇数乗がある → 1つ取り出す、$\\tan$ → 公式、どれでもない分数 → ワイエルシュトラス。';
    S.answer = PB[k].map((P) => '$\\displaystyle\\int ' + P.q + '\\,dx$ → ' + NAME[P.ok]).join('<br>') + '<br>（$C$ は積分定数）';
    return S;
  });
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function initGamePat() {
    const root = $id('w-game-pat');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -3, xmax: 3, ymin: -2.5, ymax: 2.5, ratio: [0.62, 0.34] });
    const ctl = root.querySelector('.controls');
    const row = el('div', 'btn-row');
    const bNextQ = el('button', 'btn primary', '次の問題 →'), bRetry = el('button', 'btn', 'やり直す'), bNext = el('button', 'btn', '次のステージへ →');
    [bNextQ, bRetry, bNext].forEach((b) => { b.type = 'button'; row.append(b); });
    ctl.append(row);
    const box = R(root, 'ans'), qBox = R(root, 'q'), solBox = R(root, 'sol');
    const btns = OPTS.map(function (o) {
      const b = el('button', 'chip ta-chip'); b.type = 'button'; b._id = o.id;
      const s = el('span', '', o.html); b.append(s); typeset(s);
      b.addEventListener('click', () => answer(b));
      box.append(b); return b;
    });
    const st = { list: [], i: 0, cur: null, miss: 0, reveal: false, done: false };
    const conf = L.game.Confetti(root, plot);
    let game = null;
    game = L.game.GameShell(root, { key: '5-7:game', stages: STAGES, idle: 'ボタンを押して答えよう',
      onStage(k) { reset(k); typeset(R(root, 'mission')); } });
    const fr = R(root, 'formula'); if (fr) fr.closest('.row').remove();
    function showProg() { R(root, 'prog').textContent = '答えた数 ' + (st.i + (st.reveal ? 1 : 0)) + ' / 3 問（まちがい ' + st.miss + '）'; }
    function reset(k) {
      st.list = shuffle(PB[k]); st.i = 0; st.miss = 0; st.done = false;
      bNext.hidden = true; ask();
    }
    function ask() {
      st.cur = st.list[st.i]; st.reveal = false;
      setTex(qBox, '\\displaystyle\\int\\blue{' + st.cur.q + '}\\,dx');
      btns.forEach((b) => { b.disabled = false; b.classList.remove('ok', 'ng'); });
      solBox.innerHTML = ''; solBox.hidden = true;
      bNextQ.disabled = true; bNextQ.textContent = st.i < 2 ? '次の問題 →' : '結果を見る';
      showProg(); plot.invalidate();
    }
    function answer(b) {
      if (st.reveal || st.done || !st.cur) return;
      st.reveal = true;
      const ok = b._id === st.cur.ok;
      btns.forEach((x) => { x.disabled = true; if (x._id === st.cur.ok) x.classList.add('ok'); });
      if (ok) game.result('○ 正解！ 解き方と原始関数（オレンジ）を確かめよう', 'hit');
      else { st.miss++; b.classList.add('ng'); game.result('× 正しいのは「' + NAME[st.cur.ok] + '」。解き方を確かめよう', 'miss'); }
      solBox.hidden = false;
      setTex(solBox, st.cur.sol + '\\quad(C\\text{ は積分定数})', true);
      bNextQ.disabled = false;
      showProg(); plot.invalidate();
    }
    function finish() {
      st.done = true; bNextQ.disabled = true;
      const n = st.miss === 0 ? 3 : st.miss === 1 ? 2 : 1;
      game.award(n);
      game.result('🏁 ステージクリア ' + L.game.starStr(n) + '（まちがい ' + st.miss + ' 問）' + (n < 3 ? '　まちがい 0 で★3！' : ''), 'hit');
      bNext.hidden = game.k >= STAGES.length - 1;
      if (n === 3) conf.fire(plot.w / 2, plot.h / 3);
      plot.invalidate();
    }
    bNextQ.addEventListener('click', () => { if (!st.reveal || st.done) return; if (st.i < 2) { st.i++; ask(); } else finish(); });
    bRetry.addEventListener('click', () => game.setStage(game.k));
    bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, STAGES.length - 1)));
    plot.draw = function (g) {
      const c = g.c, P = st.cur;
      g.grid({ step: 1, xlabel: 'x', ylabel: 'y' });
      if (P) {
        if (st.reveal) { const F0 = P.F(0); D.curve(g, (x) => P.F(x) - F0, { color: c.violet, width: 3 }); }
        D.curve(g, P.f, { color: c.primary, width: 3 });
        g.texPx('\\blue{y=' + P.q + '}', g.w - 10, 8, { align: 'right', valign: 'top', size: 15 });
        if (st.reveal) g.texPx('\\violet{y=F(x)}', g.w - 10, g.h - 8, { align: 'right', valign: 'bottom', size: 15 });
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
      const plot = new Plot(cv, { xmin: -0.3, xmax: PI + 0.3, ymin: -0.18, ymax: 1.15, height: (w) => clamp(w * 0.45, 160, 240) });
      const f = (x) => sin(x) ** 2;
      plot.draw = function (g) {
        const c = g.c;
        g.grid({ step: 10, stepY: 10, labels: false });
        piTicks(g, [[PI / 2, '\\frac{\\pi}{2}'], [PI, '\\pi']]);
        g.tex('\\dfrac12', 0, 0.5, { align: 'right', dx: -6, size: 13, color: c.muted });
        I.fill(g, f, 0, PI, { alpha: 0.25 });
        g.line(0, 0.5, PI, 0.5, { color: c.muted, width: 1.4, dash: [6, 5] });
        D.curve(g, f, { x0: 0, x1: PI, color: c.primary, width: 3 });
        g.texPx('\\displaystyle\\int_0^{\\pi}\\sin^2x\\,dx=\\frac{\\pi}{2}', g.X(PI / 2), g.Y(0.25), { align: 'center', size: 14, color: c.primary });
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initHalf, 'w-half'],
    [initWeier, 'w-weier'],
    [initWallis, 'w-wallis'],
    [initAC, 'w-ac'],
    [initMerc, 'w-merc'],
    [initGamePat, 'w-game-pat'],
    [initQuizFigs, 'check'],
  ]);
})();
