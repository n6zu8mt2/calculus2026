/* 第6章 6.5節 ばねと単振動 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff)
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff;
  const { num, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 3 : d);
  const PI2 = 2 * Math.PI, G = 9.8;
  function setHTML(node, h) { if (node._v === h) return; node._v = h; node.innerHTML = h; typeset(node); }
  // 係数つきの項（"+0.1\cos10t" など）
  function term(v, body, first) {
    if (Math.abs(v) < 1e-9) return '';
    const s = num(Math.abs(v), 3);
    return (v < 0 ? '-' : (first ? '' : '+')) + s + body;
  }

  /* ---------- 絵の部品 ---------- */
  // 天井から (x, yTop) → (x, yBot) へのばね（座標は図の単位）
  function drawSpring(g, x, yTop, yBot, col, halfW) {
    const ctx = g.ctx, n = 10, lead = 0.04;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(g.X(x), g.Y(yTop)); ctx.lineTo(g.X(x), g.Y(yTop - lead));
    const len = yTop - yBot - 2 * lead;
    for (let i = 1; i <= n; i++) {
      const yy = yTop - lead - len * (i - 0.5) / n, xx = x + (i % 2 ? -halfW : halfW);
      ctx.lineTo(g.X(xx), g.Y(yy));
    }
    ctx.lineTo(g.X(x), g.Y(yBot + lead)); ctx.lineTo(g.X(x), g.Y(yBot));
    ctx.stroke(); ctx.restore();
  }
  function drawCeiling(g, x0, x1, y) {
    const ctx = g.ctx, c = g.c;
    ctx.save(); ctx.strokeStyle = c.text; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(g.X(x0), g.Y(y)); ctx.lineTo(g.X(x1), g.Y(y)); ctx.stroke();
    ctx.lineWidth = 1.2; ctx.strokeStyle = c.muted;
    for (let x = x0; x < x1; x += (x1 - x0) / 12) { ctx.beginPath(); ctx.moveTo(g.X(x), g.Y(y)); ctx.lineTo(g.X(x) + 8, g.Y(y) - 8); ctx.stroke(); }
    ctx.restore();
  }
  function drawMass(g, x, y, hw, hh, col, label) {
    const ctx = g.ctx;
    ctx.save(); ctx.fillStyle = col;
    const px = g.X(x - hw), py = g.Y(y + hh), w = g.X(x + hw) - px, h = g.Y(y - hh) - py;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(px, py, w, h, 5); else ctx.rect(px, py, w, h); ctx.fill(); ctx.restore();
    if (label) g.texPx(label, px + w / 2, py + h / 2, { align: 'center', size: 13, color: '#fff' });
  }

  /* ==========================================================
     6.5(2) ばねの単振動
     ========================================================== */
  function initSpring() {
    const root = $id('w-spring');
    const st = { m: 0.5, k: 50, y0: 0.1, v0: 0, t: 0, run: false };
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: -1, xmax: 1, ymin: -0.75, ymax: 0.85, ratio: [0.85, 0.85] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -0.3, xmax: 6, ymin: -0.3, ymax: 0.3, ratio: [0.85, 0.85] });
    const ctl = root.querySelector('.controls');
    const sm = slider(ctl, { tex: 'm', min: 0.1, max: 2, step: 0.05, value: st.m, color: 'primary', aria: '質量 m', fmt: (v) => v.toFixed(2) + ' kg' });
    const sk = slider(ctl, { tex: '\\teal{k}', min: 10, max: 200, step: 5, value: st.k, color: 'teal', aria: 'ばね定数 k', fmt: (v) => v + ' N/m' });
    const sy = slider(ctl, { tex: '\\red{y_0}', min: -0.3, max: 0.3, step: 0.01, value: st.y0, color: 'accent', aria: 'はじめの位置 y0', fmt: (v) => v.toFixed(2) + ' m' });
    const sv = slider(ctl, { tex: '\\violet{v_0}', min: -1, max: 1, step: 0.1, value: st.v0, color: 'violet', aria: 'はじめの速さ v0', fmt: (v) => v.toFixed(1) + ' m/秒' });
    [[sm, 'm'], [sk, 'k'], [sy, 'y0'], [sv, 'v0']].forEach((p) => p[0].on((v) => { st[p[1]] = v; st.t = 0; st.run = false; bP.textContent = '▶ はなす'; update(); }));
    const om = () => Math.sqrt(st.k / st.m), TM = () => clamp(3 * PI2 / om(), 1.2, 6), A = () => st.y0, B = () => st.v0 / om();
    const y = (t) => A() * Math.cos(om() * t) + B() * Math.sin(om() * t);
    const v = (t) => -A() * om() * Math.sin(om() * t) + B() * om() * Math.cos(om() * t);
    const bP = R(root, 'play');
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.t = Math.min(TM(), st.t + dt);
      if (st.t >= TM()) { st.run = false; bP.textContent = '▶ はなす'; }
      pic.invalidate(); plot.invalidate();
      return st.run;
    });
    bP.addEventListener('click', function () { if (st.t >= TM()) st.t = 0; st.run = !st.run; bP.textContent = st.run ? '⏸ 止める' : '▶ つづける'; anim.kick(); });
    R(root, 'reset').addEventListener('click', function () { st.t = 0; st.run = false; bP.textContent = '▶ はなす'; pic.invalidate(); plot.invalidate(); });
    function update() {
      const w = om(), r = Math.hypot(A(), B());
      tex(root, 'om', '\\omega=\\sqrt{\\dfrac{\\teal{k}}{m}}=\\sqrt{\\dfrac{\\teal{' + st.k + '}}{' + num(st.m, 2) + '}}\\approx' + fm(w, 2) + ',\\ \\ T=\\dfrac{2\\pi}{\\omega}\\approx' + fm(PI2 / w, 2) + '\\ \\text{秒}');
      const body = (term(A(), '\\cos' + fm(w, 2) + 't', true) + term(B(), '\\sin' + fm(w, 2) + 't', !A())) || '0';
      tex(root, 'sol', 'y=A\\cos\\omega t+B\\sin\\omega t=\\blue{' + body + '}');
      tex(root, 'AB', 'A=\\red{y_0}=' + num(A(), 2) + ',\\ \\ B=\\dfrac{\\violet{v_0}}{\\omega}=' + fm(B(), 3));
      tex(root, 'amp', 'r=\\sqrt{A^2+B^2}\\approx' + fm(r, 3) + '\\ \\mathrm{m}');
      const ym = Math.max(0.25, r * 1.25);
      plot.setView({ xmin: -TM() * 0.05, xmax: TM(), ymin: -ym, ymax: ym });
      pic.invalidate(); plot.invalidate();
    }
    pic.draw = function (g) {
      const c = g.c, yy = y(st.t), vv = v(st.t);
      drawCeiling(g, -0.45, 0.45, 0.8);
      g.line(-0.9, 0, 0.9, 0, { color: c.teal, width: 1.5, dash: [6, 5] });
      g.texPx('\\teal{y=0}', g.X(-0.92), g.Y(0), { align: 'left', valign: 'bottom', size: 12 });
      drawSpring(g, 0, 0.8, yy + 0.09, c.text, 0.09);
      drawMass(g, 0, yy, 0.16, 0.09, c.primary, 'm');
      if (Math.abs(vv) > 0.02) g.arrow(0.3, yy, 0.3, yy + vv * 0.3, { color: c.violet, width: 2.5 });
      g.texPx('y=' + fm(yy, 2), g.w - 6, g.h - 4, { align: 'right', valign: 'bottom', size: 12, color: c.muted });
    };
    plot.draw = function (g) {
      const c = g.c, w = om();
      g.grid({ step: TM() > 3 ? 1 : 0.5, stepY: g.ymax > 0.5 ? 0.2 : 0.1, xlabel: 't\\ (秒)', ylabel: 'y\\ (\\mathrm{m})' });
      // cos の部分と sin の部分（足すと青い曲線）
      if (Math.abs(A()) > 1e-9) D.curve(g, (t) => A() * Math.cos(w * t), { x0: 0, x1: g.xmax, color: c.accent, width: 1.6, dash: [3, 4], alpha: 0.8 });
      if (Math.abs(B()) > 1e-9) D.curve(g, (t) => B() * Math.sin(w * t), { x0: 0, x1: g.xmax, color: c.violet, width: 1.6, dash: [3, 4], alpha: 0.8 });
      D.curve(g, y, { x0: 0, x1: g.xmax, color: c.primary, width: 1.5, alpha: 0.35 });
      if (st.t > 0) D.curve(g, y, { x0: 0, x1: st.t, color: c.primary, width: 3 });
      // 1周期の目盛り
      const T = PI2 / w;
      if (T < g.xmax) {
        const yb = -g.ymax * 0.9;
        g.line(0, yb, T, yb, { color: c.amber, width: 2.5 });
        g.line(0, yb - g.ymax * 0.05, 0, yb + g.ymax * 0.05, { color: c.amber, width: 2 });
        g.line(T, yb - g.ymax * 0.05, T, yb + g.ymax * 0.05, { color: c.amber, width: 2 });
        g.tex('\\amber{T\\approx' + fm(T, 2) + '\\ (\\text{1往復})}', T, yb, { size: 12, align: 'left', dx: 6 });
      }
      g.texPx('\\omega\\approx' + fm(w, 2) + '\\quad\\red{A\\cos\\omega t}\\ \\violet{B\\sin\\omega t}', g.w - 6, 4, { align: 'right', valign: 'top', size: 12, color: c.muted });
      g.dot(0, st.y0, { r: 5, color: c.accent });
      g.dot(st.t, y(st.t), { r: 6, color: c.primary });
    };
    update();
  }

  /* ==========================================================
     6.5(3) エネルギーの入れ替わり
     ========================================================== */
  function initEnergy() {
    const root = $id('w-energy');
    const m = 0.5, k = 50, y0 = 0.1, w = 10, E0 = 0.5 * k * y0 * y0, SLOW = 0.25, TM = 2 * PI2 / w;
    const st = { t: 0, run: false };
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: -1, xmax: 1, ymin: -0.3, ymax: 0.85, ratio: [0.85, 0.85] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -0.05, xmax: TM, ymin: -0.02, ymax: 0.3, ratio: [0.85, 0.85] });
    const yy = (t) => y0 * Math.cos(w * t), vv = (t) => -y0 * w * Math.sin(w * t);
    const KE = (t) => 0.5 * m * vv(t) * vv(t), PE = (t) => 0.5 * k * yy(t) * yy(t);
    const bP = R(root, 'play');
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.t = (st.t + dt * SLOW) % TM;
      update();
      return true;
    });
    bP.addEventListener('click', function () { st.run = !st.run; bP.textContent = st.run ? '⏸ 止める' : '▶ 揺らす'; anim.kick(); });
    function update() {
      tex(root, 'now', '\\violet{\\tfrac12mv^2=' + fm(KE(st.t), 3) + '}\\ +\\ \\teal{\\tfrac12ky^2=' + fm(PE(st.t), 3) + '}\\ =\\ ' + fm(E0, 3) + '\\ \\mathrm{J}');
      setHTML(R(root, 'how'), '4倍のスロー再生。端では全部がばねのエネルギー（緑）、まん中（$y=0$）では全部が運動エネルギー（オレンジ）。合計の $0.25$ J はいつも同じ。');
      pic.invalidate(); plot.invalidate();
    }
    pic.draw = function (g) {
      const c = g.c, ctx = g.ctx, y = yy(st.t) * 2.5;
      drawCeiling(g, -0.85, -0.25, 0.8);
      g.line(-0.95, 0.3, -0.15, 0.3, { color: c.grid, width: 1.2, dash: [5, 4] });
      drawSpring(g, -0.55, 0.8, 0.3 + y + 0.08, c.text, 0.07);
      drawMass(g, -0.55, 0.3 + y, 0.13, 0.08, c.primary, 'm');
      // 棒グラフ
      const bars = [[0.15, KE(st.t), c.violet, '\\text{運動}'], [0.45, PE(st.t), c.teal, '\\text{ばね}'], [0.75, E0, c.muted, '\\text{合計}']];
      const base = -0.15, top = 0.75;
      bars.forEach(function (b) {
        const h = (top - base) * b[1] / E0;
        ctx.save(); ctx.fillStyle = b[2]; ctx.globalAlpha = b[3].indexOf('合計') >= 0 ? 0.35 : 0.9;
        ctx.fillRect(g.X(b[0] - 0.09), g.Y(base + h), g.X(b[0] + 0.09) - g.X(b[0] - 0.09), g.Y(base) - g.Y(base + h));
        ctx.restore();
        g.texPx(b[3], g.X(b[0]), g.Y(base) + 4, { align: 'center', valign: 'top', size: 12, color: b[2] });
      });
      g.line(0.0, base, 0.92, base, { color: c.axis, width: 1.5 });
    };
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ step: 0.2, stepY: 0.05, xlabel: 't\\ (秒)', ylabel: 'E\\ (\\mathrm{J})' });
      g.line(g.xmin, E0, g.xmax, E0, { color: c.muted, width: 2, dash: [6, 4] });
      D.curve(g, KE, { x0: 0, x1: g.xmax, color: c.violet, width: 2.5 });
      D.curve(g, PE, { x0: 0, x1: g.xmax, color: c.teal, width: 2.5 });
      g.line(st.t, g.ymin, st.t, g.ymax, { color: c.amber, width: 1.5, dash: [4, 4] });
      g.dot(st.t, KE(st.t), { r: 5, color: c.violet });
      g.dot(st.t, PE(st.t), { r: 5, color: c.teal });
      g.tex('\\text{合計}', g.xmax, E0, { size: 12, align: 'right', dx: -4, dy: -10, color: c.muted });
    };
    update();
  }

  /* ==========================================================
     6.5(4) 振り子：小さい揺れと大きい揺れ
     ========================================================== */
  function agm(a, b) { for (let i = 0; i < 30; i++) { const a1 = (a + b) / 2; b = Math.sqrt(a * b); a = a1; } return a; }
  function initPendulum() {
    const root = $id('w-pendulum');
    const st = { L: 1, th0: 60, t: 0, run: false, sol: [] };
    const H = 0.004;
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: -1, xmax: 1, ymin: -0.15, ymax: 1, ratio: [0.85, 0.85] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -0.2, xmax: 6, ymin: -3.3, ymax: 3.3, ratio: [0.85, 0.85] });
    const ctl = root.querySelector('.controls');
    const s0 = slider(ctl, { tex: '\\theta_0', min: 5, max: 170, step: 5, value: st.th0, color: 'accent', aria: 'はじめの角度', fmt: (v) => v + '°' });
    const sL = slider(ctl, { tex: 'L', min: 0.25, max: 2, step: 0.05, value: st.L, color: 'primary', aria: 'ひもの長さ L', fmt: (v) => v.toFixed(2) + ' m' });
    s0.on((v) => { st.th0 = v; reset(); });
    sL.on((v) => { st.L = v; reset(); });
    const T0 = () => PI2 * Math.sqrt(st.L / G), om = () => Math.sqrt(G / st.L), a0 = () => st.th0 * Math.PI / 180;
    const TM = () => 3 * T0();
    // 本当の式 θ''=-(g/L)sinθ をルンゲ＝クッタ法で解いておく
    function solve() {
      const w2 = G / st.L, n = Math.ceil(TM() / H) + 2, out = new Float64Array(n);
      let th = a0(), om1 = 0;
      const f = (a, b) => [b, -w2 * Math.sin(a)];
      for (let i = 0; i < n; i++) {
        out[i] = th;
        const k1 = f(th, om1), k2 = f(th + H / 2 * k1[0], om1 + H / 2 * k1[1]), k3 = f(th + H / 2 * k2[0], om1 + H / 2 * k2[1]), k4 = f(th + H * k3[0], om1 + H * k3[1]);
        th += H / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); om1 += H / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      }
      st.sol = out;
    }
    const real = (t) => { const i = Math.min(st.sol.length - 1, Math.max(0, Math.round(t / H))); return st.sol[i]; };
    const lin = (t) => a0() * Math.cos(om() * t);
    const bP = R(root, 'play');
    function reset() { st.t = 0; st.run = false; bP.textContent = '▶ はなす'; solve(); plot.setView({ xmax: TM() }); update(); }
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.t = Math.min(TM(), st.t + dt);
      if (st.t >= TM()) { st.run = false; bP.textContent = '▶ はなす'; }
      pic.invalidate(); plot.invalidate();
      return st.run;
    });
    bP.addEventListener('click', function () { if (st.t >= TM()) st.t = 0; st.run = !st.run; bP.textContent = st.run ? '⏸ 止める' : '▶ つづける'; anim.kick(); });
    R(root, 'reset').addEventListener('click', reset);
    function update() {
      const t0 = T0(), t1 = t0 / agm(1, Math.cos(a0() / 2));
      tex(root, 't0', 'T_0=2\\pi\\sqrt{\\dfrac{L}{g}}=2\\pi\\sqrt{\\dfrac{' + num(st.L, 2) + '}{9.8}}\\approx' + fm(t0, 3) + '\\ \\text{秒}');
      tex(root, 't1', 'T\\approx' + fm(t1, 3) + '\\ \\text{秒}\\quad(T_0\\text{ の }' + fm(t1 / t0, 3) + '\\text{ 倍})');
      setHTML(R(root, 'how'), '左（灰色）が近似の単振動 $\\theta=\\theta_0\\cos\\omega t$、右（青）が本当の振り子。'
        + (st.th0 <= 20 ? '小さい揺れでは、ほとんど同じ動きになる。' : '揺れが大きいほど本当の振り子は遅れていき、周期が長くなる。'));
      pic.invalidate(); plot.invalidate();
    }
    pic.draw = function (g) {
      const c = g.c, ctx = g.ctx, W = g.w, Hh = g.h, Lp = Math.min(W * 0.24, Hh * 0.62);
      [[W * 0.27, lin(st.t), c.muted, '\\text{近似}'], [W * 0.73, real(st.t), c.primary, '\\text{本当}']].forEach(function (p) {
        const px = p[0], py = Hh * 0.2, th = p[1];
        const bx = px + Lp * Math.sin(th), by = py + Lp * Math.cos(th);
        ctx.save();
        ctx.strokeStyle = c.grid; ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(px, py, Lp, 0, 2 * Math.PI); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + Lp); ctx.stroke();
        ctx.setLineDash([]); ctx.strokeStyle = c.text; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke();
        ctx.fillStyle = c.text; ctx.beginPath(); ctx.arc(px, py, 3.5, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = p[2]; ctx.beginPath(); ctx.arc(bx, by, Math.max(7, W / 38), 0, 2 * Math.PI); ctx.fill();
        ctx.restore();
        g.texPx(p[3], px, Hh - 4, { align: 'center', valign: 'bottom', size: 13, color: p[2] });
      });
      g.texPx('t=' + fm(st.t, 2) + '\\ \\text{秒}', 6, 4, { align: 'left', valign: 'top', size: 12, color: c.muted });
    };
    plot.draw = function (g) {
      const c = g.c, a = a0();
      g.grid({ step: 1, stepY: 1, xlabel: 't\\ (秒)', ylabel: '\\theta' });
      D.curve(g, lin, { x0: 0, x1: g.xmax, color: c.muted, width: 2, dash: [6, 4] });
      D.curve(g, real, { x0: 0, x1: g.xmax, color: c.primary, width: 1.5, alpha: 0.35 });
      if (st.t > 0) D.curve(g, real, { x0: 0, x1: st.t, color: c.primary, width: 3 });
      g.dot(st.t, real(st.t), { r: 5, color: c.primary });
      g.dot(st.t, lin(st.t), { r: 4, color: c.muted });
      g.line(g.xmin, a, g.xmax, a, { color: c.accent, width: 1, dash: [3, 5] });
    };
    reset();
  }

  /* ==========================================================
     6.5(5) チャレンジ：周期をそろえろ
     ========================================================== */
  const PER = [
    { name: 'm を決める', Tt: PI2 / 10, m: null, k: 50,
      text: 'ばね定数 <b>50 N/m</b> のばね。左のばね（周期 <b>0.628 秒</b>）と同じ周期にするには、質量 $m$ を何 kg にする？',
      hint: '$T=2\\pi\\sqrt{\\dfrac mk}$ を $m$ について解くと $m=k\\left(\\dfrac{T}{2\\pi}\\right)^2$。',
      answer: '<b>$m=0.5$ kg</b>。$m=50\\times\\left(\\dfrac{0.628}{6.28}\\right)^2=50\\times0.01=0.5$。' },
    { name: 'k を決める', Tt: 1, m: 1, k: null,
      text: '質量 <b>1 kg</b> のおもり。周期をちょうど <b>1 秒</b> にするばね定数 $k$ は？',
      hint: '$k=m\\left(\\dfrac{2\\pi}{T}\\right)^2$。',
      answer: '<b>$k=4\\pi^2\\approx39.5$ N/m</b>。$k=1\\times(2\\pi)^2\\approx39.5$。' },
    { name: '速く揺らす', Tt: 0.5, m: null, k: 80,
      text: 'ばね定数 <b>80 N/m</b>。周期を <b>0.5 秒</b> にする質量は？',
      hint: '$m=k\\left(\\dfrac{T}{2\\pi}\\right)^2=80\\times\\left(\\dfrac{0.5}{2\\pi}\\right)^2$。',
      answer: '<b>$m\\approx0.51$ kg</b>。$\\dfrac{0.5}{2\\pi}\\approx0.0796$、$80\\times0.0796^2\\approx0.507$。' },
    { name: '4倍の重さ', Tt: PI2 * Math.sqrt(0.2 / 20), m: 0.8, k: null,
      text: '左は $m=0.2$ kg、$k=20$ N/m のばね。右は <b>4倍の 0.8 kg</b> のおもり。同じ周期にするには、ばねの硬さ $k$ をどうする？',
      hint: '$T$ は $\\dfrac mk$ だけで決まる。$m$ が4倍なら、$k$ も…？',
      answer: '<b>$k=80$ N/m</b>（4倍）。$\\dfrac mk$ が同じなら周期も同じ。' },
    { name: '両方決める', Tt: PI2 / 20, m: null, k: null,
      text: '周期 <b>0.314 秒</b>（ステージ1の半分）にしたい。$m$ と $k$ を両方決めてよい。',
      hint: '$\\omega=\\dfrac{2\\pi}{T}=20$ なので $\\dfrac km=400$。たとえば $m=0.25$ なら？',
      answer: '<b>$\\dfrac km=400$ となる組ならどれでも正解</b>（例：$m=0.25,\\ k=100$、$m=0.5,\\ k=200$）。周期を半分にするには、$\\dfrac km$ を4倍にする。' },
  ];
  function initGamePeriod() {
    const root = $id('w-game-period');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -1, xmax: 1, ymin: -0.55, ymax: 0.85, ratio: [0.7, 0.45] });
    const st = { m: 0.3, k: 30, t: 0, shot: null };
    let game = null;
    const S = () => PER[game ? game.k : 0];
    const ctl = root.querySelector('.controls');
    const sm = slider(ctl, { tex: 'm', min: 0.05, max: 2, step: 0.01, value: st.m, color: 'primary', aria: '質量 m', fmt: (v) => v.toFixed(2) + ' kg' });
    const sk = slider(ctl, { tex: '\\teal{k}', min: 5, max: 200, step: 0.5, value: st.k, color: 'teal', aria: 'ばね定数 k', fmt: (v) => v.toFixed(1) + ' N/m' });
    sm.on((v) => { st.m = v; game.formula(); });
    sk.on((v) => { st.k = v; game.formula(); });
    const B = L.game.gameButtons(ctl, '✓ これで揺らす');
    const conf = L.game.Confetti(root, plot);
    const Tmine = () => PI2 * Math.sqrt(st.m / st.k);
    L.animate(root, function (dt) { st.t += dt; plot.invalidate(); return true; }).kick();
    game = L.game.GameShell(root, { key: '6-5:game', stages: PER, idle: '$m$ と $k$ を決めて「これで揺らす」',
      formula: function () {
        return 'T=2\\pi\\sqrt{\\dfrac{m}{k}}=2\\pi\\sqrt{\\dfrac{' + num(st.m, 2) + '}{' + num(st.k, 1) + '}}\\approx' + fm(Tmine(), 3) + '\\ \\text{秒}';
      },
      onStage(k, s) {
        st.shot = null; st.t = 0;
        if (s.m != null) { st.m = s.m; sm.set(s.m); } if (s.k != null) { st.k = s.k; sk.set(s.k); }
        sm.input.disabled = s.m != null; sk.input.disabled = s.k != null;
        B.bMain.disabled = false; B.bNext.hidden = true;
        typeset(R(root, 'mission'));
      } });
    B.bMain.addEventListener('click', function () {
      if (game.done) return;
      const s = S(), T = Tmine();
      game.used++; game.renderThrows(); st.t = 0;
      if (Math.abs(T - s.Tt) <= 0.02 * s.Tt) {
        const n = 4 - game.used; game.award(n); game.done = true;
        game.result('🎉 成功！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）　2つのばねがそろって揺れている！', 'hit');
        B.bMain.disabled = true; B.bNext.hidden = game.k >= PER.length - 1;
        conf.fire(plot.X(0.5), plot.Y(0.3));
      } else {
        let msg = '✗ 周期 $' + fm(T, 3) + '$ 秒。目標より' + (T > s.Tt ? '長い（ゆっくりすぎる）' : '短い（速すぎる）') + '。';
        if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; }
        game.result(msg, 'miss');
      }
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, PER.length - 1)));
    plot.draw = function (g) {
      const c = g.c, s = S(), A0 = 0.2;
      const yt = A0 * Math.cos(PI2 / s.Tt * st.t), ym = A0 * Math.cos(PI2 / Tmine() * st.t);
      drawCeiling(g, -0.8, 0.8, 0.8);
      g.line(-0.95, 0, 0.95, 0, { color: c.grid, width: 1.2, dash: [5, 4] });
      drawSpring(g, -0.45, 0.8, yt + 0.08, c.muted, 0.06);
      drawMass(g, -0.45, yt, 0.14, 0.08, c.muted, '');
      drawSpring(g, 0.45, 0.8, ym + 0.08, c.text, 0.06);
      drawMass(g, 0.45, ym, 0.14, 0.08, c.primary, '');
      g.texPx('\\text{目標 }T=' + fm(s.Tt, 3), g.X(-0.45), g.h - 4, { align: 'center', valign: 'bottom', size: 13, color: c.muted });
      g.texPx('\\blue{\\text{あなた }T=' + fm(Tmine(), 3) + '}', g.X(0.45), g.h - 4, { align: 'center', valign: 'bottom', size: 13 });
      conf.draw(g);
    };
    game.setStage(0);
  }

  /* ==========================================================
     確認問題の答えのグラフ
     ========================================================== */
  function initQuizFigs() {
    document.querySelectorAll('#check canvas[data-q]').forEach(function (cv) {
      const plot = new Plot(cv, { xmin: -0.3, xmax: 6.6, ymin: -0.3, ymax: 0.3, height: (w) => clamp(w * 0.5, 160, 240) });
      plot.draw = function (g) {
        const c = g.c, f = (t) => 0.2 * Math.cos(3 * t);
        g.grid({ step: 1, stepY: 0.1, xlabel: 't', ylabel: 'y' });
        D.curve(g, f, { x0: 0, x1: g.xmax, color: c.primary, width: 3 });
        g.dot(0, 0.2, { r: 5, color: c.accent });
        const T = PI2 / 3;
        g.line(0, -0.26, T, -0.26, { color: c.amber, width: 2 });
        g.tex('T=\\tfrac{2\\pi}{3}', T / 2, -0.26, { size: 13, align: 'center', dy: -11, color: c.amber });
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initSpring, 'w-spring'],
    [initEnergy, 'w-energy'],
    [initPendulum, 'w-pendulum'],
    [initGamePeriod, 'w-game-period'],
    [initQuizFigs, 'check'],
  ]);
})();
