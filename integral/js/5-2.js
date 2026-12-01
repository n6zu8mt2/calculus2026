/* 第5章 5.2節 微分積分学の基本定理 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff), integral/js/int-common.js (Int)
 *
 * この節だけの部品
 *   chipRow(box, items, cur, onPick) … 関数を選ぶボタンの列
 *   piTicks(g)                        … 横軸の目盛りを π/2 の倍数（TeX）で書く
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff, I = window.Int;
  const { el, num, setTex, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const PI = Math.PI, H = PI / 2;
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 3 : d);
  const snap = (v, s) => Math.round(v / s) * s;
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
  const PI_TEX = { 1: '\\frac{\\pi}{2}', 2: '\\pi', 3: '\\frac{3\\pi}{2}', 4: '2\\pi' };
  function piTicks(g) {
    const c = g.c, y0 = g.ymin <= 0 && g.ymax >= 0 ? g.Y(0) : g.h - 16;
    for (let i = 1; i * H <= g.xmax + 1e-9; i++) {
      if (!PI_TEX[i]) continue;
      const px = g.X(i * H);
      if (px < 12 || px > g.w - 14) continue;
      g.texPx(PI_TEX[i], px, y0 + 4, { align: 'center', valign: 'top', size: 13, color: c.muted });
    }
  }
  // 方眼（pi:true なら横軸は π の目盛り）
  function axes(g, o) {
    if (o.pi) {
      g.grid({ stepX: H, stepY: o.sy || 1, labels: false, xlabel: o.xl, ylabel: o.yl });
      piTicks(g);
      const c = g.c, x0 = g.X(0), sy = o.sy || 1;
      for (let j = Math.ceil(g.ymin / sy); j * sy <= g.ymax + 1e-9; j++) {
        if (!j) continue;
        const py = g.Y(j * sy);
        if (py < 16 || py > g.h - 8) continue;
        g.texPx(num(j * sy, 2), x0 - 5, py, { align: 'right', size: 12, color: c.muted });
      }
    } else g.grid({ step: o.sx || 1, stepY: o.sy || 1, xlabel: o.xl, ylabel: o.yl });
  }


  // 塗った部分の中に「何の面積か」を書く。塗りが狭いときは上の空いた所に書き、引き出し線を引く
  function areaLabel(g, f, a, b, str, o) {
    o = o || {};
    if (b - a < 1e-9) return;
    const c = g.c, n = 80;
    let m = 0, mx = 0, my = 0, hmax = 0;
    for (let i = 0; i <= n; i++) {
      const t = a + (b - a) * i / n, y = f(t), w = Math.abs(y);
      m += w; mx += w * t; my += w * y / 2; hmax = Math.max(hmax, Math.abs(g.Y(y) - g.Y(0)));
    }
    if (m < 1e-9) return;
    const cx = g.X(mx / m), cy = g.Y(my / m), wpx = g.X(b) - g.X(a);
    if (wpx > (o.minW || 150) && hmax > 44) {
      g.texPx(str, cx, cy, { align: 'center', size: 14, color: c.text });
    } else {
      // 右端 x の縦線とかさならないよう、縦線の左右の広い方に書く
      const xb = g.X(b), right = xb < g.w / 2, ly = o.ly != null ? o.ly : 52;
      const est = o.est || 240;
      let lx = right ? xb + 10 : xb - 10, al = right ? 'left' : 'right';
      if (right && g.w - lx < est) { lx = g.w - 6; al = 'right'; }
      if (!right && lx < est) { lx = 6; al = 'left'; }
      g.line(g.ix(cx), g.iy(cy), g.ix(right ? xb + 34 : xb - 34), g.iy(ly + 4), { color: c.muted, width: 1.2 });
      g.dot(g.ix(cx), g.iy(cy), { r: 3, color: c.muted, stroke: false });
      g.texPx(str, lx, ly, { align: al, valign: 'bottom', size: 13, color: c.text });
    }
  }

  /* ==========================================================
     5.2(1) 面積関数 S(x) と、その接線の傾き
     ========================================================== */
  function initFTC() {
    const root = $id('w-ftc');
    const FNS = [
      { tex: 'f(t)=t', f: (t) => t, S: (x) => x * x / 2, Stex: '\\dfrac{x^2}{2}', b: 3, fy: [-0.7, 3.6], sy: [-0.8, 5], fs: 1, ss: 1 },
      { tex: 'f(t)=t^2', f: (t) => t * t, S: (x) => x * x * x / 3, Stex: '\\dfrac{x^3}{3}', b: 2.2, fy: [-0.8, 5.2], sy: [-0.6, 3.8], fs: 1, ss: 1 },
      { tex: 'f(t)=2-t', f: (t) => 2 - t, S: (x) => 2 * x - x * x / 2, Stex: '2x-\\dfrac{x^2}{2}', b: 4.5, fy: [-2.9, 2.9], sy: [-1.6, 2.8], fs: 1, ss: 1 },
      { tex: 'f(t)=\\sin t', f: Math.sin, S: (x) => 1 - Math.cos(x), Stex: '1-\\cos x', b: 2 * PI, fy: [-1.4, 1.4], sy: [-0.5, 2.5], fs: 1, ss: 1, pi: true },
      { tex: 'f(t)=t^2-4t+3', f: (t) => t * t - 4 * t + 3, S: (x) => x * x * x / 3 - 2 * x * x + 3 * x, Stex: '\\dfrac{x^3}{3}-2x^2+3x', b: 4.2, fy: [-1.7, 4.3], sy: [-0.7, 2.4], fs: 1, ss: 0.5 },
    ];
    const st = { k: 0, x: 1.5, play: false };
    const F = () => FNS[st.k];
    const cvs = root.querySelectorAll('canvas');
    const vx = (f) => ({ xmin: -0.12 * f.b, xmax: f.b * 1.08 });
    const pf = new Plot(cvs[0], Object.assign({ ratio: [0.62, 0.34] }, vx(F()), { ymin: F().fy[0], ymax: F().fy[1] }));
    const ps = new Plot(cvs[1], Object.assign({ ratio: [0.62, 0.34] }, vx(F()), { ymin: F().sy[0], ymax: F().sy[1] }));
    function setView() {
      const f = F();
      pf.setView(Object.assign(vx(f), { ymin: f.fy[0], ymax: f.fy[1] }));
      ps.setView(Object.assign(vx(f), { ymin: f.sy[0], ymax: f.sy[1] }));
    }
    const drag = (x) => { stop(); st.x = clamp(x, 0, F().b); update(); };
    pf.addHandle({ get x() { return st.x; }, get y() { return F().f(st.x); }, get color() { return pf.c ? pf.c.primary : '#36c'; }, r: 8, drag });
    ps.addHandle({ get x() { return st.x; }, get y() { return F().S(st.x); }, get color() { return ps.c ? ps.c.violet : '#84c'; }, r: 8, drag });
    chipRow(R(root, 'fns'), FNS, 0, (it, i) => { stop(); st.k = i; st.x = Math.min(st.x, it.b); setView(); update(); });
    const bP = R(root, 'play');
    const show = () => { bP.textContent = st.play ? '⏸ 止める' : '▶ 右端を動かす'; };
    const stop = () => { if (st.play) { st.play = false; show(); } };
    const anim = L.animate(root, function (dt) {
      if (!st.play) return false;
      st.x += dt * F().b / 5;
      if (st.x >= F().b) { st.x = F().b; st.play = false; show(); }
      update();
      return st.play;
    });
    bP.addEventListener('click', () => { st.play = !st.play; if (st.play && st.x > F().b * 0.9) st.x = 0; show(); if (st.play) anim.kick(); });
    show();
    const xs = (f, x) => fm(x, 2);
    function update() {
      const f = F(), x = st.x, s = f.S(x), y = f.f(x);
      tex(root, 's', '\\violet{S(' + xs(f, x) + ')}=\\int_0^{' + xs(f, x) + '}\\blue{f(t)}\\,dt=\\violet{' + fm(s, 3) + '}');
      tex(root, 'slope', '\\teal{S\'(' + xs(f, x) + ')=' + fm(D.d1(f.S, x), 3) + '}');
      tex(root, 'fx', '\\blue{f(' + xs(f, x) + ')=' + fm(y, 3) + '}');
      const how = y > 1e-6 ? '$f(x)\\gt0$ なので、右へ進むと面積が増え、$S$ は上り坂。' : y < -1e-6 ? '$f(x)\\lt0$ なので、右へ進むと面積が引かれ、$S$ は下り坂。' : '$f(x)=0$ なので、$S$ の接線は水平（山か谷）。';
      setHTML(R(root, 'how'), how + '　この関数では $\\violet{S(x)=' + f.Stex + '}$。');
      pf.invalidate(); ps.invalidate();
    }
    pf.draw = function (g) {
      const c = g.c, f = F(), x = st.x;
      axes(g, { pi: f.pi, sx: 1, sy: f.fs, xl: 't', yl: '' });
      I.fill(g, f.f, 0, x, { alpha: 0.22 });
      D.curve(g, f.f, { x0: 0, x1: f.b, color: c.primary, width: 3 });
      g.line(x, 0, x, f.f(x), { color: c.primary, width: 3.5 });
      g.line(x, g.ymin, x, g.ymax, { color: c.muted, width: 1, dash: [4, 4] });
      g.texPx('x', g.X(x) + 5, g.h - 4, { color: c.text, size: 14, align: 'left', valign: 'bottom' });
      g.tex('a=0', 0, 0, { color: c.muted, size: 12, align: 'right', valign: 'bottom', dx: -4, dy: -4 });
      areaLabel(g, f.f, 0, x, '\\violet{S(x)}=\\int_0^{x}\\blue{f(t)}\\,dt=' + fm(f.S(x), 2), { minW: 190 });
    };
    ps.draw = function (g) {
      const c = g.c, f = F(), x = st.x;
      axes(g, { pi: f.pi, sx: 1, sy: f.ss, xl: 'x', yl: '' });
      g.line(x, g.ymin, x, g.ymax, { color: c.muted, width: 1, dash: [4, 4] });
      D.curve(g, f.S, { x0: 0, x1: f.b, color: c.violet, width: 1.5, alpha: 0.25, dash: [3, 4] });
      if (x > 0) D.curve(g, f.S, { x0: 0, x1: x, color: c.violet, width: 3.5 });
      // 接線（傾き f(x)）と、横 1 に対する縦 f(x) の階段
      const m = f.f(x), sx = f.S(x), run = (g.xmax - g.xmin) * 0.12;
      g.line(x - run * 2.5, sx - m * run * 2.5, x + run * 2.5, sx + m * run * 2.5, { color: c.teal, width: 2.5 });
      g.line(x, sx, x + run, sx, { color: c.teal, width: 1.5, dash: [4, 4] });
      g.line(x + run, sx, x + run, sx + m * run, { color: c.teal, width: 1.5, dash: [4, 4] });
      g.tex('\\text{傾き}=\\blue{f(x)}', x + run, sx + m * run / 2, { color: c.teal, size: 13, align: 'left', dx: 6 });
      const hi = f.S(f.b) > (g.ymin + g.ymax) / 2;
      g.tex('S(x)=\\int_0^x f(t)\\,dt', f.b, f.S(f.b), { color: c.violet, size: 13, align: 'right', valign: hi ? 'top' : 'bottom', dx: -6, dy: hi ? 10 : -10, avoid: true });
    };
    setView(); update();
  }

  /* ==========================================================
     5.2(2) 増えた面積は細い長方形1本
     ========================================================== */
  function initStrip() {
    const root = $id('w-strip');
    const f = (t) => 1 + t * t / 4, S = (x) => x + x * x * x / 12;
    const st = { x: 1.6, h: 0.6 };
    const cvs = root.querySelectorAll('canvas');
    const pm = new Plot(cvs[0], { xmin: -0.3, xmax: 3.3, ymin: -0.35, ymax: 3.8, ratio: [0.62, 0.36] });
    const pz = new Plot(cvs[1], { xmin: 0, xmax: 1, ymin: 0, ymax: 1, ratio: [0.5, 0.26] });
    const ctl = root.querySelector('.controls');
    const sx = slider(ctl, { tex: 'x', min: 0.4, max: 2.2, step: 0.1, value: st.x, color: 'violet', aria: '位置 x' });
    const sh = slider(ctl, { tex: '\\red{h}', min: 0.02, max: 1, step: 0.02, value: st.h, color: 'accent', aria: '帯の幅 h' });
    sx.on((v) => { st.x = v; update(); });
    sh.on((v) => { st.h = v; update(); });
    function zoomView() {
      const x = st.x, h = st.h, y0 = f(x), y1 = f(x + h), dy = Math.max(y1 - y0, 0.02);
      pz.setView({ xmin: x - 0.25 * h, xmax: x + 1.25 * h, ymin: y0 - 1.1 * dy, ymax: y1 + 0.45 * dy });
    }
    function update() {
      const x = st.x, h = st.h, ds = S(x + h) - S(x), r = f(x) * h;
      tex(root, 'ds', '\\violet{S(x+\\red h)-S(x)}=' + fm(ds, 5));
      tex(root, 'rect', '\\blue{f(x)}\\times\\red h=' + fm(f(x), 3) + '\\times' + fm(h, 2) + '=' + fm(r, 5) + '\\quad(\\text{差 }' + fm(ds - r, 5) + ')');
      tex(root, 'ratio', '\\dfrac{S(x+\\red h)-S(x)}{\\red h}=' + fm(ds / h, 4) + '\\ \\to\\ \\blue{f(x)=' + fm(f(x), 4) + '}');
      zoomView();
      pm.invalidate(); pz.invalidate();
    }
    function strip(g, light) {
      const c = g.c, ctx = g.ctx, x = st.x, h = st.h;
      // 帯（赤のうす塗り）
      // 長方形 高さ f(x)（赤のうす塗り）
      ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = c.accent;
      ctx.fillRect(g.X(x), g.Y(f(x)), g.X(x + h) - g.X(x), g.Y(0) - g.Y(f(x)));
      ctx.globalAlpha = 1; ctx.strokeStyle = c.accent; ctx.lineWidth = 2;
      ctx.strokeRect(g.X(x), g.Y(f(x)), g.X(x + h) - g.X(x), g.Y(0) - g.Y(f(x)));
      ctx.restore();
      // 長方形からはみ出す部分（灰色）
      const n = 60;
      ctx.save(); ctx.globalAlpha = light ? 0.35 : 0.5; ctx.fillStyle = c.muted; ctx.beginPath();
      ctx.moveTo(g.X(x), g.Y(f(x)));
      for (let i = 0; i <= n; i++) { const t = x + h * i / n; ctx.lineTo(g.X(t), g.Y(f(t))); }
      ctx.lineTo(g.X(x + h), g.Y(f(x))); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    pm.draw = function (g) {
      const c = g.c, x = st.x, h = st.h;
      g.grid({ step: 1, xlabel: 't' });
      I.fill(g, f, 0, x, { alpha: 0.2 });
      strip(g, true);
      D.curve(g, f, { x0: 0, x1: 3.2, color: c.primary, width: 3 });
      g.tex('\\violet{S(x)}=\\int_0^x\\blue{f(t)}\\,dt', x / 2, 0.4, { size: 13, align: 'center' });
      g.tex('\\red{\\int_x^{x+h}f(t)\\,dt}', x + h / 2, f(x + h) + 0.15, { size: 13, align: 'center', valign: 'bottom' });
      g.tex('x', x, 0, { size: 13, align: 'center', valign: 'top', dy: 5 });
      g.tex('x+\\red h', x + h, 0, { size: 13, align: 'left', valign: 'top', dy: 5, dx: h < 0.5 ? 6 : -10 });
      g.tex('\\blue{f(x)}', x, f(x) * 0.8, { size: 13, align: 'right', dx: -4, avoid: true });
    };
    pz.draw = function (g) {
      const c = g.c, x = st.x, h = st.h;
      strip(g, false);
      D.curve(g, f, { x0: g.xmin, x1: g.xmax, color: c.primary, width: 3 });
      g.line(x, g.ymin, x, g.ymax, { color: c.muted, width: 1, dash: [4, 4] });
      g.line(x + h, g.ymin, x + h, g.ymax, { color: c.muted, width: 1, dash: [4, 4] });
      g.texPx('\\text{灰色}=\\text{長方形との差}', g.w - 8, g.h - 8, { align: 'right', valign: 'bottom', size: 13, color: c.muted });
      g.tex('\\red{h}', x + h / 2, g.ymin, { size: 14, align: 'center', valign: 'bottom', dy: -4 });
    };
    update();
  }

  /* ==========================================================
     5.2(4) 加速度 → 速度 → 位置
     ========================================================== */
  function initAVX() {
    const root = $id('w-avx');
    const MOVES = [
      { tex: '\\text{落下}', a: 10, v0: 0, T: 3, vy: [-3, 34], xy: [-4, 48], ay: [-2, 13], vs: 10, xs: 10, as: 5,
        note: '下向きを正。$a=10$ の長方形の面積 $10t$ が速度、速度の三角形の面積 $5t^2$ が位置。' },
      { tex: '\\text{投げ上げ}', a: -10, v0: 10, T: 2, vy: [-12, 15], xy: [-1.2, 7.5], ay: [-13, 3], vs: 5, xs: 2, as: 5,
        note: '上向きを正、$v(0)=10$。$a=-10$ の面積で速度が減り、$t=1$ で $v=0$（最高点 $x=5$）。そのあと $v\\lt0$ で落ちてくる。' },
      { tex: '\\text{ブレーキ}', a: -2, v0: 10, T: 5, vy: [-1.5, 12], xy: [-3, 29], ay: [-3, 1], vs: 2, xs: 5, as: 1,
        note: '秒速 $10$ m の車が $a=-2$ でブレーキ。$v=10-2t$ は $t=5$ で $0$、止まるまでに $x(5)=25$ m 進む。' },
    ];
    const st = { k: 0, t: 1.5 };
    const M = () => MOVES[st.k];
    const v = (t) => M().v0 + M().a * t, x = (t) => M().v0 * t + M().a * t * t / 2;
    const cvs = root.querySelectorAll('canvas');
    const mk = (cv, r) => new Plot(cv, { xmin: -0.3, xmax: 3.3, ymin: 0, ymax: 1, ratio: r });
    const pa = mk(cvs[0], [0.36, 0.2]), pv = mk(cvs[1], [0.44, 0.24]), px = mk(cvs[2], [0.44, 0.24]);
    const st_ = slider(root.querySelector('.controls'), { tex: 't', min: 0, max: 3, step: 0.05, value: st.t, aria: '時刻 t', fmt: (u) => num(u, 2) + ' 秒' });
    st_.on((u) => { st.t = u; update(); });
    function setView() {
      const m = M(), xv = { xmin: -0.1 * m.T, xmax: m.T * 1.08 };
      pa.setView(Object.assign({ ymin: m.ay[0], ymax: m.ay[1] }, xv));
      pv.setView(Object.assign({ ymin: m.vy[0], ymax: m.vy[1] }, xv));
      px.setView(Object.assign({ ymin: m.xy[0], ymax: m.xy[1] }, xv));
      st_.input.max = m.T; st.t = Math.min(st.t, m.T); st_.set(st.t);
    }
    chipRow(R(root, 'fns'), MOVES, 0, (it, i) => { st.k = i; setView(); update(); });
    function update() {
      const m = M(), t = st.t;
      tex(root, 'v', '\\blue{v(' + fm(t, 2) + ')}=' + m.v0 + '+\\int_0^{' + fm(t, 2) + '}(' + m.a + ')\\,du=\\blue{' + fm(v(t), 3) + '}');
      tex(root, 'x', '\\violet{x(' + fm(t, 2) + ')}=\\int_0^{' + fm(t, 2) + '}\\blue{v(u)}\\,du=\\violet{' + fm(x(t), 3) + '}');
      setHTML(R(root, 'how'), m.note);
      pa.invalidate(); pv.invalidate(); px.invalidate();
    }
    const T = () => M().T, step = () => (M().T > 3 ? 1 : 0.5);
    pa.draw = function (g) {
      const c = g.c, m = M(), t = st.t, a = () => m.a;
      g.grid({ step: step(), stepY: m.as, xlabel: 't' });
      I.fill(g, a, 0, t, { alpha: 0.22 });
      D.curve(g, a, { x0: 0, x1: T(), color: c.text, width: 2.5 });
      g.line(t, g.ymin, t, g.ymax, { color: c.muted, width: 1, dash: [4, 4] });
      g.texPx('\\int_0^{' + fm(t, 2) + '}a\\,du=' + fm(m.a * t, 2) + '\\ (\\text{速度の変化})', g.w - 8, m.a > 0 ? g.Y(m.a) + 6 : g.Y(m.a) - 6, { align: 'right', valign: m.a > 0 ? 'top' : 'bottom', size: 13, color: c.text });
    };
    pv.draw = function (g) {
      const c = g.c, m = M(), t = st.t;
      g.grid({ step: step(), stepY: m.vs, xlabel: 't' });
      I.fill(g, v, 0, t, { alpha: 0.22 });
      D.curve(g, v, { x0: 0, x1: T(), color: c.primary, width: 3 });
      g.line(t, g.ymin, t, g.ymax, { color: c.muted, width: 1, dash: [4, 4] });
      g.dot(t, v(t), { r: 5, color: c.primary });
      const low = m.a > 0;
      g.texPx('\\int_0^{' + fm(t, 2) + '}v\\,du=' + fm(x(t), 2) + '\\ (\\text{位置の変化})', g.w - 8, low ? g.Y(0) - 22 : 26, { align: 'right', valign: low ? 'bottom' : 'top', size: 13, color: c.primary });
    };
    px.draw = function (g) {
      const c = g.c, m = M(), t = st.t;
      g.grid({ step: step(), stepY: m.xs, xlabel: 't' });
      D.curve(g, x, { x0: 0, x1: T(), color: c.violet, width: 1.5, alpha: 0.3, dash: [3, 4] });
      if (t > 0) D.curve(g, x, { x0: 0, x1: t, color: c.violet, width: 3.5 });
      g.line(t, g.ymin, t, g.ymax, { color: c.muted, width: 1, dash: [4, 4] });
      D.tangent(g, x, t, { df: v, width: 2, point: false });
      g.dot(t, x(t), { r: 5, color: c.violet });
      g.texPx('\\teal{\\text{接線の傾き}=v}', 96, 4, { align: 'left', valign: 'top', size: 13 });
    };
    setView(); update();
  }

  /* ==========================================================
     5.2(5) チャレンジ：面積のグラフを選べ（4.2節「傾きのグラフを描け」の逆）
     ========================================================== */
  const KANA = ['ア', 'イ', 'ウ', 'エ'];
  const sinS = (x) => 1 - Math.cos(x);
  const cubS = (x) => x * x * x / 3 - 2 * x * x + 3 * x;
  const AREA_STAGES = [
    { name: '一定', ftex: '2', f: () => 2, S: (x) => 2 * x, b: 3, y: [-0.8, 3.3], dy: [-6.8, 6.8], sy: 1, dsy: 2, x0: 1.5,
      opts: [(x) => 2 * x * x / 3, (x) => 2 * x, () => 2, (x) => -2 * x], ok: 1,
      text: '$f(x)=2$（一定）のとき、$\\violet{S(x)}=\\displaystyle\\int_0^xf(t)\\,dt$ のグラフはどれ？',
      hint: '$0$ から $x$ までの部分は、縦 $2$・横 $x$ の長方形です。$x=1$ なら面積は？ $x=3$ なら？',
      answer: '<b>（イ）</b>　$S(x)=2x$（長方形の面積 $2\\times x$）。原点を通り、傾き $2$ の直線。<br>傾きがいつも $f(x)=2$ に等しい。（ア）は $x=1$ で $\\frac23$ しかなく、（ウ）は $f$ そのもの、（エ）は面積が減っていく。' },
    { name: '直線', ftex: 'x', f: (x) => x, S: (x) => x * x / 2, b: 3, y: [-0.7, 3.4], dy: [-5.5, 5.5], sy: 1, dsy: 2, x0: 1,
      opts: [(x) => x, (x) => -x * x / 2, (x) => 3 * x - x * x / 2, (x) => x * x / 2], ok: 3,
      text: '$f(x)=x$ のとき、$\\violet{S(x)}$ のグラフはどれ？',
      hint: '$0$ から $x$ までは三角形。はじめは高さが低いので面積はゆっくり増え、右へ行くほど速く増えます。',
      answer: '<b>（エ）</b>　$S(x)=\\dfrac{x^2}{2}$（三角形 $\\frac12\\cdot x\\cdot x$）。<br>$f$ の高さが $0$ から増えるので、$S$ の傾きも $0$ から増える（下に凸）。（ウ）は傾きがだんだん小さくなっていて逆。（ア）は $f$ そのもの。' },
    { name: '正から負へ', ftex: '2-x', f: (x) => 2 - x, S: (x) => 2 * x - x * x / 2, b: 4, y: [-2.6, 2.6], dy: [-3.4, 3.6], sy: 1, dsy: 1, x0: 1,
      opts: [(x) => 2 - x, (x) => 0.75 * x, (x) => 2 * x - x * x / 2, (x) => x * x / 2 - 2 * x], ok: 2,
      text: '$f(x)=2-x$ は $x=2$ でプラスからマイナスに変わります。$\\violet{S(x)}$ のグラフはどれ？',
      hint: '$0\\lt x\\lt2$ では $f\\gt0$ なので面積は増え、$x\\gt2$ では $f\\lt0$ なので面積が引かれて減ります。$S$ は $x=2$ で山になるはず。',
      answer: '<b>（ウ）</b>　$S(x)=2x-\\dfrac{x^2}{2}$。$x=2$ で山（最大値 $2$）、$x=4$ で上と下の三角形が打ち消し合って $S(4)=0$。<br>（イ）は $x\\gt2$ でも増え続けていて、マイナスの面積を引いていない。' },
    { name: '波', ftex: '\\sin x', f: Math.sin, S: sinS, b: 2 * PI, y: [-1.4, 1.4], dy: [-2.4, 2.4], sy: 1, dsy: 1, x0: 1, pi: true,
      opts: [(x) => Math.cos(x) - 1, sinS, Math.sin, (x) => -Math.cos(x)], ok: 1,
      text: '$f(x)=\\sin x$（$0\\leqq x\\leqq2\\pi$）のとき、$\\violet{S(x)}$ のグラフはどれ？',
      hint: '$S(0)=0$ から始まります。$0\\lt x\\lt\\pi$ では $\\sin x\\gt0$ なので $S$ は増え続け、$x=\\pi$ で最大。そのあと減ります。',
      answer: '<b>（イ）</b>　$S(x)=\\Bigl[-\\cos t\\Bigr]_0^x=1-\\cos x$。$x=\\pi$ で最大値 $2$（山1つ分の面積）、$x=2\\pi$ で $0$ に戻る。<br>（ウ）は $f$ そのもの（$x=\\frac{\\pi}{2}$ で減り始めてしまう）、（エ）は $S(0)=-1$ で $0$ から始まっていない、（ア）は上下が逆。' },
    { name: '山と谷', ftex: 'x^2-4x+3', f: (x) => x * x - 4 * x + 3, S: cubS, b: 4, y: [-1.6, 3.6], dy: [-4.6, 4.6], sy: 1, dsy: 2, x0: 0.5,
      opts: [(x) => 2 * x - 4, (x) => -cubS(x), (x) => x * x - 4 * x + 3, cubS], ok: 3,
      text: '$f(x)=x^2-4x+3=(x-1)(x-3)$ のとき、$\\violet{S(x)}$ のグラフはどれ？',
      hint: '$f$ は $x=1$ と $x=3$ で $0$。$S$ はそこで水平（山か谷）になるはず。$0\\lt x\\lt1$ では $f\\gt0$ なので、まず増えます。',
      answer: '<b>（エ）</b>　$S(x)=\\dfrac{x^3}{3}-2x^2+3x$。$x=1$ で山（$S=\\frac43$）、$x=3$ で谷（$S=0$）。<br>（ア）は $f$ を<b>微分</b>した $f\'(x)=2x-4$（逆の計算！）、（ウ）は $f$ そのもの、（イ）は上下が逆。' },
  ];
  function initGameArea() {
    const root = $id('w-game-area');
    const top = new Plot(root.querySelector('.stage canvas'), { xmin: -0.3, xmax: 3.3, ymin: -1, ymax: 3, ratio: [0.6, 0.34] });
    const box = R(root, 'opts');
    const cards = [], minis = [];
    const st = { sel: -1, x: 1, mark: null };
    let game = null;
    const S = () => AREA_STAGES[game ? game.k : 0];
    const view = (s, y) => ({ xmin: -0.08 * s.b, xmax: s.b * 1.06, ymin: y[0], ymax: y[1] });
    KANA.forEach(function (k, i) {
      const b = el('button', 'opt-card');
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', '（' + k + '）のグラフを選ぶ');
      b.innerHTML = '<span class="opt-lab">（' + k + '）</span><div class="stage"><canvas></canvas></div>';
      box.append(b);
      cards.push(b);
      const pl = new Plot(b.querySelector('canvas'), { xmin: -0.3, xmax: 3.3, ymin: -5, ymax: 5, height: (w) => clamp(w * 0.62, 110, 170) });
      pl.draw = function (g) {
        const c = g.c, s = S();
        if (s.pi) g.grid({ stepX: H, stepY: s.dsy, labels: false }); else g.grid({ step: 1, stepY: s.dsy, labels: false });
        D.curve(g, s.opts[i], { x0: 0, x1: s.b, color: c.violet, width: 3 });
        if (st.mark != null && st.mark.i === i) {
          g.line(st.mark.x, g.ymin, st.mark.x, g.ymax, { color: c.accent, width: 1.2, dash: [4, 4] });
          g.dot(st.mark.x, s.opts[i](st.mark.x), { r: 5.5, color: c.accent });
        }
      };
      minis.push(pl);
      b.addEventListener('click', function () {
        if (game.done || b.disabled) return;
        st.sel = i;
        cards.forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
        game.formula();
      });
    });
    top.addHandle({ get x() { return st.x; }, get y() { return S().f(st.x); }, get color() { return top.c ? top.c.primary : '#36c'; }, r: 8,
      drag(x) { const s = S(); st.x = clamp(snap(x, s.pi ? PI / 12 : 0.1), 0, s.b); game.formula(); } });
    const ctl = root.querySelector('.controls');
    const B = L.game.gameButtons(ctl, '✅ 判定');
    const conf = L.game.Confetti(root, top);
    const PI12 = { 0: '0', 1: '\\frac{\\pi}{12}', 2: '\\frac{\\pi}{6}', 3: '\\frac{\\pi}{4}', 4: '\\frac{\\pi}{3}', 6: '\\frac{\\pi}{2}', 8: '\\frac{2\\pi}{3}', 9: '\\frac{3\\pi}{4}', 12: '\\pi', 16: '\\frac{4\\pi}{3}', 18: '\\frac{3\\pi}{2}', 24: '2\\pi' };
    const xTeX = (s, x) => {
      if (s.pi) { const k = Math.round(x / (PI / 12)); if (Math.abs(x - k * PI / 12) < 1e-6 && PI12[k]) return PI12[k]; }
      return num(x, 2);
    };
    game = L.game.GameShell(root, { key: '5-2:game', stages: AREA_STAGES, idle: 'グラフを選んで「判定」を押そう',
      formula: function () {
        const s = S(), a = s.S(st.x);
        return '\\begin{aligned}&\\blue{f(x)=' + s.ftex + '}\\qquad\\text{選択：}' + (st.sel < 0 ? '\\text{まだ}' : '\\text{（' + KANA[st.sel] + '）}') +
          '\\\\&\\int_0^{' + xTeX(s, st.x) + '}f(t)\\,dt\\ ' + (Math.abs(a - Math.round(a * 100) / 100) < 1e-9 ? '=' : '\\approx') + fm(a, 2) + '\\end{aligned}';
      },
      onStage(k, s) {
        st.sel = -1; st.mark = null; st.x = s.x0;
        top.setView(view(s, s.y));
        minis.forEach((p) => p.setView(view(s, s.dy)));
        cards.forEach((b) => { b.disabled = false; b.classList.remove('ok', 'ng'); b.setAttribute('aria-pressed', 'false'); });
        B.bMain.disabled = false; B.bNext.hidden = true;
        typeset(R(root, 'mission'));
        top.invalidate();
      } });
    // まちがいの理由をさがす：① S(0)=0 か ② 傾きの符号が f の符号と同じか ③ 値が面積と合うか
    function witness(s, g) {
      if (Math.abs(g(0)) > 0.05) return { x: 0, kind: 'zero', v: g(0) };
      const lo = s.b * 0.04, hi = s.b * 0.96;
      let mx = 0;
      for (let i = 0; i <= 200; i++) mx = Math.max(mx, Math.abs(s.f(lo + (hi - lo) * i / 200)));
      const tol = 0.05 * mx, cat = (v) => (v > tol ? 1 : v < -tol ? -1 : 0);
      let best = null, bs = -1;
      for (let i = 0; i <= 200; i++) {
        const x = lo + (hi - lo) * i / 200, a = s.f(x), b = D.d1(g, x), ca = cat(a), cb = cat(b);
        if (ca === cb) continue;
        const sc = (ca * cb < 0 ? 10 - Math.abs(Math.abs(a) / mx - 0.6) : ca === 0 ? 5 - Math.abs(a) / mx : 2 - Math.abs(Math.abs(a) / mx - 0.6)) - 0.01 * Math.abs(x - s.b / 2) / s.b;
        if (sc > bs + 1e-12) { bs = sc; best = { x, ca, cb, kind: 'slope' }; }
      }
      // 値のちがい
      let xb = 0, db = 0;
      for (let i = 1; i <= 2 * s.b; i++) { const x = i / 2, d = Math.abs(g(x) - s.S(x)); if (d > db + 1e-9) { db = d; xb = x; } }
      if (best && bs < 9 && db > 0.1) return { x: xb, kind: 'value' };
      if (best) {
        const steps = s.pi ? [PI / 4, PI / 6, PI / 12] : [0.5, 0.25, 0.1];
        for (const step of steps) {
          const xr = snap(best.x, step);
          if (xr >= lo - 1e-9 && xr <= hi + 1e-9 && cat(s.f(xr)) === best.ca && cat(D.d1(g, xr)) === best.cb) { best.x = xr; break; }
        }
        return best;
      }
      return db > 0.1 ? { x: xb, kind: 'value' } : null;
    }
    const WHY = { 1: '$f\\gt0$ なので面積が増え、$S$ は上り坂のはず', '-1': '$f\\lt0$ なので面積が引かれ、$S$ は下り坂のはず', 0: '$f=0$ なので $S$ は水平のはず' };
    const SAY = { 1: '上り坂', '-1': '下り坂', 0: '水平' };
    B.bMain.addEventListener('click', function () {
      if (game.done || game.used >= 3) return;
      const s = S();
      if (st.sel < 0) { game.result('先に（ア）〜（エ）からグラフを1つ選ぼう', 'miss'); return; }
      game.used++; game.renderThrows();
      const i = st.sel;
      if (i === s.ok) {
        const n = 4 - game.used; game.award(n); game.done = true; st.mark = null;
        cards[i].classList.add('ok');
        game.result('🎉 正解！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）', 'hit');
        B.bMain.disabled = true; B.bNext.hidden = game.k >= AREA_STAGES.length - 1;
        conf.fire(top.w / 2, top.h / 3);
      } else {
        cards[i].classList.add('ng'); cards[i].disabled = true; cards[i].setAttribute('aria-pressed', 'false');
        const w = witness(s, s.opts[i]);
        let m = '✗ （' + KANA[i] + '）ではありません。';
        if (w) {
          st.mark = { i, x: w.x }; st.x = w.x;
          if (w.kind === 'zero') m += '$x=0$ ではまだ何も塗っていないので $S(0)=0$ のはず。でも（' + KANA[i] + '）は $x=0$ で $' + fm(w.v, 2) + '$。';
          else if (w.kind === 'slope') m += '$x=' + xTeX(s, w.x) + '$ のところでは、' + WHY[w.ca] + '。でも（' + KANA[i] + '）はそこで' + SAY[w.cb] + '。';
          else m += '$0$ から $x=' + xTeX(s, w.x) + '$ までの面積は $' + fm(s.S(w.x), 2) + '$ なのに、（' + KANA[i] + '）の高さは $' + fm(s.opts[i](w.x), 2) + '$。';
        }
        st.sel = -1;
        if (game.used >= 3) { m += '　― 3回使い切りました。「やり直す」で再挑戦！'; B.bMain.disabled = true; game.done = true; }
        game.result(m, 'miss');
      }
      game.formula();
      top.invalidate(); minis.forEach((p) => p.invalidate());
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, AREA_STAGES.length - 1)));
    top.draw = function (g) {
      const c = g.c, s = S(), x = st.x;
      axes(g, { pi: s.pi, sx: 1, sy: s.sy, xl: 'x', yl: 'y' });
      I.fill(g, s.f, 0, x, { alpha: 0.25 });
      areaLabel(g, s.f, 0, x, '\\int_0^{' + xTeX(s, x) + '}f(t)\\,dt=' + fm(s.S(x), 2), { minW: 170, ly: 34, est: 150 });
      D.curve(g, s.f, { x0: 0, x1: s.b, color: c.primary, width: 3.5 });
      g.texPx('\\text{青い点をドラッグ}', g.w - 10, 8, { align: 'right', valign: 'top', size: 13, color: c.primary });
      conf.draw(g);
    };
    const origSet = game.setStage;
    game.setStage = function (k) { origSet(k); minis.forEach((p) => p.invalidate()); };
    game.setStage(0);
  }

  /* ==========================================================
     確認問題の答えのグラフ
     ========================================================== */
  function initQuizFigs() {
    document.querySelectorAll('#check canvas[data-q]').forEach(function (cv) {
      const plot = new Plot(cv, { xmin: -0.4, xmax: 3.3, ymin: -1.3, ymax: 2.3, height: (w) => clamp(w * 0.55, 170, 260) });
      plot.draw = function (g) {
        const c = g.c, f = (x) => x - 1, S = (x) => x * x / 2 - x;
        g.grid({ step: 1, stepY: 0.5, xlabel: 'x', ylabel: 'y' });
        I.fill(g, f, 0, 2, { alpha: 0.22 });
        g.tex('-\\tfrac12', 0.6, -0.2, { color: c.accent, size: 13, align: 'center' });
        g.tex('+\\tfrac12', 1.7, 0.27, { color: c.primary, size: 13, align: 'center' });
        D.curve(g, f, { x0: 0, x1: 3.2, color: c.primary, width: 3 });
        D.curve(g, S, { x0: 0, x1: 3.2, color: c.violet, width: 3 });
        g.dot(1, -0.5, { r: 5, color: c.violet });
        g.tex('y=f(x)', 3.1, f(3.1), { color: c.primary, size: 14, align: 'right', dx: -8, dy: -12 });
        g.tex('y=S(x)=\\int_0^x f(t)\\,dt', 2.0, S(2.0), { color: c.violet, size: 13, align: 'left', dx: 8, dy: 14 });
        g.tex('\\left(1,\\,-\\tfrac12\\right)', 1, -0.5, { color: c.violet, size: 13, align: 'center', valign: 'top', dy: 8 });
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initFTC, 'w-ftc'],
    [initStrip, 'w-strip'],
    [initAVX, 'w-avx'],
    [initGameArea, 'w-game-area'],
    [initQuizFigs, 'check'],
  ]);
})();
