/* 第6章 6.8節 強制振動と共振 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff)
 * 色: y = 青、外からの力（ω）= オレンジ(violet)、ω0 = 緑、抵抗 b・揺れ幅の線 = 黄(amber)
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff;
  const { num, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 2 : d);
  const PI2 = 2 * Math.PI;
  function setHTML(node, h) { if (node._v === h) return; node._v = h; node.innerHTML = h; typeset(node); }

  // y''+b y'+w0^2 y = F cos(w t)、y(0)=y'(0)=0 を RK4 で解いて、刻み h の配列で返す
  function simulate(w0, w, b, F, T, h) {
    const n = Math.ceil(T / h) + 1, ys = new Float64Array(n);
    let y = 0, v = 0;
    const f = (t, y, v) => F * Math.cos(w * t) - b * v - w0 * w0 * y;
    for (let i = 0; i < n; i++) {
      ys[i] = y; const t = i * h;
      const a1 = f(t, y, v), y2 = y + h / 2 * v, v2 = v + h / 2 * a1;
      const a2 = f(t + h / 2, y2, v2), y3 = y + h / 2 * v2, v3 = v + h / 2 * a2;
      const a3 = f(t + h / 2, y3, v3), y4 = y + h * v3, v4 = v + h * a3;
      const a4 = f(t + h, y4, v4);
      y += h / 6 * (v + 2 * v2 + 2 * v3 + v4); v += h / 6 * (a1 + 2 * a2 + 2 * a3 + a4);
    }
    return { ys, h, at: (t) => ys[Math.min(n - 1, Math.max(0, Math.round(t / h)))] };
  }
  const ampOf = (w0, w, b, F) => F / Math.sqrt(Math.pow(w0 * w0 - w * w, 2) + Math.pow(b * w, 2));

  function drawSpring(g, x, yTop, yBot, col, halfW) {
    const ctx = g.ctx, n = 10, lead = 0.03;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(g.X(x), g.Y(yTop)); ctx.lineTo(g.X(x), g.Y(yTop - lead));
    const len = yTop - yBot - 2 * lead;
    for (let i = 1; i <= n; i++) ctx.lineTo(g.X(x + (i % 2 ? -halfW : halfW)), g.Y(yTop - lead - len * (i - 0.5) / n));
    ctx.lineTo(g.X(x), g.Y(yBot + lead)); ctx.lineTo(g.X(x), g.Y(yBot));
    ctx.stroke(); ctx.restore();
  }
  function drawMass(g, x, y, hw, hh, col, label) {
    const ctx = g.ctx;
    ctx.save(); ctx.fillStyle = col;
    const px = g.X(x - hw), py = g.Y(y + hh), w = g.X(x + hw) - px, h = g.Y(y - hh) - py;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(px, py, w, h, 5); else ctx.rect(px, py, w, h); ctx.fill(); ctx.restore();
    if (label) g.texPx(label, px + w / 2, py + h / 2, { align: 'center', size: 13, color: '#fff' });
  }

  /* ==========================================================
     6.8(2) 外から揺らすばね
     ========================================================== */
  function initForced() {
    const root = $id('w-forced');
    const W0 = 2, F = 0.4, TM = 40, SPEED = 2;
    const st = { w: 1, b: 0.1, t: 0, run: false, sim: null, ym: 1 };
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: -0.7, xmax: 0.7, ymin: -0.55, ymax: 1.0, ratio: [0.85, 0.85] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -1, xmax: TM, ymin: -1, ymax: 1, ratio: [0.85, 0.85] });
    const ctl = root.querySelector('.controls');
    const sw = slider(ctl, { tex: '\\violet{\\omega}', min: 0.5, max: 4, step: 0.05, value: st.w, color: 'violet', aria: '揺らす角振動数 ω', fmt: (v) => v.toFixed(2) });
    const sb = slider(ctl, { tex: '\\amber{b}', min: 0, max: 0.5, step: 0.05, value: st.b, color: 'amber', aria: '抵抗の強さ b', fmt: (v) => v.toFixed(2) });
    sw.on((v) => { st.w = +v.toFixed(2); reset(); });
    sb.on((v) => { st.b = +v.toFixed(2); reset(); });
    const bP = R(root, 'play');
    function reset() { st.t = 0; st.run = false; bP.textContent = '▶ 揺らす'; update(); }
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.t = Math.min(TM, st.t + dt * SPEED);
      if (st.t >= TM) { st.run = false; bP.textContent = '▶ 揺らす'; }
      pic.invalidate(); plot.invalidate();
      return st.run;
    });
    bP.addEventListener('click', function () { if (st.t >= TM) st.t = 0; st.run = !st.run; bP.textContent = st.run ? '⏸ 止める' : '▶ つづける'; anim.kick(); });
    R(root, 'reset').addEventListener('click', reset);
    function update() {
      st.sim = simulate(W0, st.w, st.b, F, TM, 0.01);
      let m = 0; st.sim.ys.forEach((y) => { m = Math.max(m, Math.abs(y)); });
      st.ym = Math.max(0.5, m * 1.15);
      plot.setView({ ymin: -st.ym, ymax: st.ym });
      const res = Math.abs(st.w - W0) < 1e-9;
      tex(root, 'ratio', '\\violet{\\omega=' + num(st.w, 2) + '},\\ \\teal{\\omega_0=2}\\ \\ (\\text{周期 }' + fm(PI2 / st.w, 2) + '\\text{ と }3.14)');
      if (st.b > 0) tex(root, 'amp', '\\amber{\\dfrac{F}{\\sqrt{(\\omega_0^2-\\omega^2)^2+(b\\omega)^2}}}\\approx' + fm(ampOf(W0, st.w, st.b, F), 3) + '\\quad(F=0.4)');
      else if (res) tex(root, 'amp', '\\dfrac{F}{2\\omega_0}\\,t=0.1t\\quad(\\text{どこまでも大きくなる})');
      else tex(root, 'amp', '|K|=\\dfrac{F}{|\\omega_0^2-\\omega^2|}=' + fm(F / Math.abs(W0 * W0 - st.w * st.w), 3) + '\\quad(+\\text{ばね自身の揺れ})');
      const near = Math.abs(st.w - W0) <= 0.15;
      setHTML(R(root, 'how'), near ? 'リズムがばねの $\\omega_0=2$ とほぼ同じ。<b>共振</b>して揺れ幅がとても大きくなる。' + (st.b === 0 ? '抵抗がないと、揺れ幅は時間に比例して大きくなり続ける。' : '抵抗があると、ある高さで止まる。')
        : (st.w < W0 ? 'ゆっくり揺らすと、おもりは板とほぼいっしょに（同じ向きに）動く。' : '速く揺らしすぎると、おもりは板と反対向きに小さく揺れる（$K&lt;0$）。')
          + (st.b > 0 ? '　はじめのばね自身の揺れは、抵抗でだんだん消える。' : '　抵抗がないので、ばね自身の揺れ（$\\omega_0=2$）も残って、うなりのような形になる。'));
      pic.invalidate(); plot.invalidate();
    }
    pic.draw = function (g) {
      const c = g.c, t = st.t, y = st.sim.at(t), sc = 0.38 / st.ym;
      const top = 0.82 + 0.06 * Math.cos(st.w * t);
      const ctx = g.ctx;
      ctx.save(); ctx.fillStyle = c.violet; ctx.globalAlpha = 0.85;
      ctx.fillRect(g.X(-0.35), g.Y(top + 0.05), g.X(0.35) - g.X(-0.35), g.Y(top) - g.Y(top + 0.05)); ctx.restore();
      g.arrow(0.5, 0.82, 0.5, 0.82 + 0.12 * Math.cos(st.w * t), { color: c.violet, width: 2.5, head: 10 });
      g.texPx('\\violet{\\text{外から揺らす}}', g.X(0.4), g.Y(0.97), { align: 'center', valign: 'top', size: 12 });
      g.line(-0.65, 0, 0.65, 0, { color: c.teal, width: 1.2, dash: [6, 5] });
      drawSpring(g, 0, top, sc * y + 0.08, c.text, 0.06);
      drawMass(g, 0, sc * y, 0.17, 0.08, c.primary, 'm');
      g.texPx('t=' + fm(t, 1), g.w - 6, g.h - 4, { align: 'right', valign: 'bottom', size: 12, color: c.muted });
    };
    plot.draw = function (g) {
      const c = g.c, ym = st.ym;
      g.grid({ step: 10, stepY: ym > 2 ? 1 : ym > 1 ? 0.5 : 0.25, xlabel: 't', ylabel: 'y' });
      D.curve(g, (t) => ym * 0.35 * Math.cos(st.w * t), { x0: 0, x1: g.xmax, color: c.violet, width: 1.2, alpha: 0.45, n: 1200 });
      if (st.b > 0) {
        const a = ampOf(W0, st.w, st.b, F);
        g.line(0, a, g.xmax, a, { color: c.amber, width: 1.5, dash: [5, 4] });
        g.line(0, -a, g.xmax, -a, { color: c.amber, width: 1.5, dash: [5, 4] });
      } else if (Math.abs(st.w - W0) < 1e-9) {
        D.curve(g, (t) => 0.1 * t, { x0: 0, x1: g.xmax, color: c.amber, width: 1.5, dash: [5, 4] });
        D.curve(g, (t) => -0.1 * t, { x0: 0, x1: g.xmax, color: c.amber, width: 1.5, dash: [5, 4] });
      }
      const n = Math.round(st.t / st.sim.h), pts = [];
      const step = Math.max(1, Math.round(0.03 / st.sim.h));
      for (let i = 0; i <= n; i += step) pts.push([i * st.sim.h, st.sim.ys[i]]);
      if (pts.length > 1) g.poly(pts, { color: c.primary, width: 2.2 });
      g.dot(st.t, st.sim.at(st.t), { r: 5, color: c.primary });
      g.texPx('\\violet{\\text{外からの力}}\\quad\\blue{y}', g.w - 6, 4, { align: 'right', valign: 'top', size: 12 });
    };
    update();
  }

  /* ==========================================================
     6.8(4) 共振曲線
     ========================================================== */
  function initCurve() {
    const root = $id('w-curve');
    const W0 = 2, F = 1;
    const st = { b: 0.3, w: 1.5 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.2, xmax: 4.2, ymin: -0.3, ymax: 4, ratio: [0.7, 0.45] });
    const ctl = root.querySelector('.controls');
    const sb = slider(ctl, { tex: '\\amber{b}', min: 0.1, max: 2, step: 0.05, value: st.b, color: 'amber', aria: '抵抗の強さ b', fmt: (v) => v.toFixed(2) });
    sb.on((v) => { st.b = +v.toFixed(2); update(); });
    const A = (w) => ampOf(W0, w, st.b, F);
    plot.addHandle({
      get x() { return st.w; }, get y() { return A(st.w); }, get color() { return plot.c ? plot.c.violet : '#e60'; }, r: 7,
      drag(x) { st.w = clamp(Math.round(x * 20) / 20, 0.05, 4); update(); },
    });
    function peak() { let m = 0, wm = 0; for (let w = 0.01; w <= 4; w += 0.005) { const a = A(w); if (a > m) { m = a; wm = w; } } return [wm, m]; }
    function update() {
      const p = peak();
      plot.setView({ ymin: -p[1] * 0.08, ymax: Math.max(1, p[1] * 1.18) });
      tex(root, 'val', '\\violet{\\omega=' + num(st.w, 2) + '}:\\ \\text{揺れ幅}\\approx' + fm(A(st.w), 3));
      tex(root, 'peak', '\\omega\\approx' + fm(p[0], 2) + '\\text{ で }' + fm(p[1], 2) + '\\quad(\\tfrac{F}{b\\omega_0}=' + fm(F / (st.b * W0), 2) + ')');
      setHTML(R(root, 'how'), '$\\omega_0=2$、$F=1$。灰色の点線は抵抗なし（$|K|=\\dfrac{1}{|4-\\omega^2|}$、$\\omega=2$ で無限大）。抵抗 $b$ を小さくすると山が高く鋭く、大きくすると低くなだらかになる。'
        + (st.b >= 1.5 ? 'ここまで大きいと、山のてっぺんが $\\omega_0$ より左にずれる。' : ''));
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, sy = g.ymax > 6 ? 2 : g.ymax > 3 ? 1 : 0.5;
      g.grid({ step: 0.5, stepY: sy, xlabel: '\\omega', ylabel: '揺れ幅' });
      g.line(W0, g.ymin, W0, g.ymax, { color: c.teal, width: 1.5, dash: [5, 4] });
      g.tex('\\teal{\\omega_0}', W0, g.ymax, { size: 13, align: 'left', dx: 4, dy: 10 });
      D.curve(g, (w) => F / Math.abs(W0 * W0 - w * w), { x0: 0, x1: g.xmax, color: c.muted, width: 1.5, dash: [3, 4] });
      D.curve(g, A, { x0: 0, x1: g.xmax, color: c.amber, width: 3 });
      g.line(st.w, 0, st.w, A(st.w), { color: c.violet, width: 1.5, dash: [3, 3] });
    };
    update();
  }

  /* ==========================================================
     6.8(5) チャレンジ：ブランコをこげ
     ========================================================== */
  const G = 9.8;
  const SW = [
    { name: 'L=2.45 m', L: 2.45, tgt: 0.7,
      text: 'ひもの長さ <b>2.45 m</b> のブランコ。何秒ごとに押せば、<b>高さの目盛り 0.7</b> まで上がる？',
      hint: '$T_0=2\\pi\\sqrt{\\dfrac{2.45}{9.8}}=2\\pi\\times0.5$。',
      answer: '<b>約 3.14 秒ごと</b>（$T_0=\\pi$）。押すリズムをブランコの周期に合わせると共振する。' },
    { name: 'L=1 m', L: 1, tgt: 0.7,
      text: '短いブランコ（<b>1 m</b>）。何秒ごとに押す？',
      hint: '$T_0=2\\pi\\sqrt{\\dfrac{1}{9.8}}$。$\\sqrt{\\dfrac1{9.8}}\\approx0.319$。',
      answer: '<b>約 2.01 秒ごと</b>。6.5節の振り子と同じで、1 m なら約 2 秒。' },
    { name: 'L=4 m', L: 4, tgt: 0.7,
      text: '長いブランコ（<b>4 m</b>）。何秒ごとに押す？',
      hint: '長さが4倍なら、周期は $\\sqrt4=2$ 倍。ステージ2 の2倍。',
      answer: '<b>約 4.01 秒ごと</b>。長いブランコはゆっくり押す。' },
    { name: 'L=0.5 m', L: 0.5, tgt: 0.6,
      text: '子ども用の短いブランコ（<b>0.5 m</b>）。目標は <b>0.6</b>。',
      hint: '$T_0=2\\pi\\sqrt{\\dfrac{0.5}{9.8}}$。$\\dfrac{0.5}{9.8}\\approx0.051$。',
      answer: '<b>約 1.42 秒ごと</b>。$2\\pi\\times0.226\\approx1.42$。' },
    { name: '高く上げる', L: 3, tgt: 0.8,
      text: '<b>3 m</b> のブランコを、<b>0.8</b> まで上げる。少しのずれも許されない。',
      hint: '$T_0=2\\pi\\sqrt{\\dfrac{3}{9.8}}$。$\\sqrt{0.306}\\approx0.553$。',
      answer: '<b>約 3.48 秒ごと</b>。目標が高いほど、リズムをぴったり合わせる必要がある（共振曲線の山のてっぺん）。' },
  ];
  function initGameSwing() {
    const root = $id('w-game-swing');
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: -1, xmax: 1, ymin: -0.2, ymax: 1, ratio: [0.85, 0.85] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -1, xmax: 60, ymin: -1.15, ymax: 1.15, ratio: [0.85, 0.85] });
    const st = { T: 2.5, t: 0, shot: null };
    let game = null;
    const S = () => SW[game ? game.k : 0];
    const ctl = root.querySelector('.controls');
    const sT = slider(ctl, { tex: '\\violet{T}', min: 0.8, max: 6, step: 0.01, value: st.T, color: 'violet', aria: '押す周期 T', fmt: (v) => v.toFixed(2) + ' 秒' });
    sT.on((v) => { st.T = +v.toFixed(2); game.formula(); });
    const B = L.game.gameButtons(ctl, '✓ 押しはじめる');
    const conf = L.game.Confetti(root, pic);
    const prm = (s) => { const w0 = Math.sqrt(G / s.L); return { w0, T0: PI2 / w0, b: 0.05 * w0, F: 0.05 * w0 * w0, Tend: 20 * PI2 / w0 }; };
    const anim = L.animate(root, function (dt) {
      if (!st.shot || st.t >= st.shot.Tend) return false;
      st.t = Math.min(st.shot.Tend, st.t + dt * st.shot.Tend / 6);
      pic.invalidate(); plot.invalidate();
      if (st.t >= st.shot.Tend) st.shot.fin();
      return st.t < st.shot.Tend;
    });
    game = L.game.GameShell(root, { key: '6-8:game', stages: SW, idle: '押す周期を決めて「押しはじめる」',
      formula: () => '\\violet{\\omega=\\dfrac{2\\pi}{T}=' + fm(PI2 / st.T, 2) + '}',
      onStage(k, s) {
        st.shot = null; st.t = 0;
        plot.setView({ xmax: prm(s).Tend });
        B.bMain.disabled = false; B.bNext.hidden = true;
        typeset(R(root, 'mission'));
        pic.invalidate(); plot.invalidate();
      } });
    B.bMain.addEventListener('click', function () {
      if (game.done || (st.shot && st.t < st.shot.Tend)) return;
      const s = S(), p = prm(s), w = PI2 / st.T;
      const sim = simulate(p.w0, w, p.b, p.F, p.Tend, Math.min(0.005, p.T0 / 400));
      let m = 0; sim.ys.forEach((y) => { m = Math.max(m, Math.abs(y)); });
      game.used++; game.renderThrows();
      st.t = 0;
      st.shot = { sim, w, Tend: p.Tend, fin() {
        if (m >= s.tgt) {
          const n = 4 - game.used; game.award(n); game.done = true;
          game.result('🎉 成功！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）　いちばん高くて ' + fm(m, 2) + '（目標 ' + s.tgt + '）', 'hit');
          B.bMain.disabled = true; B.bNext.hidden = game.k >= SW.length - 1;
          conf.fire(pic.X(0), pic.Y(0.5));
        } else {
          let msg = '✗ いちばん高くて ' + fm(m, 2) + '（目標 ' + s.tgt + '）。押すリズムがブランコと合っていない。';
          if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; }
          game.result(msg, 'miss');
        }
      } };
      anim.kick();
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, SW.length - 1)));
    pic.draw = function (g) {
      const c = g.c, ctx = g.ctx, s = S();
      const y = st.shot ? st.shot.sim.at(st.t) : 0, th = y * 0.75;
      const px = g.X(0), py = g.Y(0.92), Lp = (g.Y(0.05) - py);
      // 横木と支柱
      ctx.save(); ctx.strokeStyle = c.text; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(g.X(-0.6), py); ctx.lineTo(g.X(0.6), py); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(g.X(-0.55), py); ctx.lineTo(g.X(-0.75), g.Y(-0.15)); ctx.moveTo(g.X(0.55), py); ctx.lineTo(g.X(0.75), g.Y(-0.15)); ctx.stroke();
      // 目標の高さ（角度）
      ctx.strokeStyle = c.accent; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
      [1, -1].forEach(function (sg) { const a = sg * s.tgt * 0.75; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Lp * Math.sin(a), py + Lp * Math.cos(a)); ctx.stroke(); });
      ctx.setLineDash([]);
      const bx = px + Lp * Math.sin(th), by = py + Lp * Math.cos(th);
      ctx.strokeStyle = c.muted; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = c.primary; ctx.fillRect(bx - 18, by - 4, 36, 8);
      ctx.beginPath(); ctx.arc(bx, by - 16, 9, 0, PI2); ctx.fill();
      ctx.restore();
      if (st.shot && Math.cos(st.shot.w * st.t) > 0.8) g.texPx('\\violet{\\text{押す！}}', bx - 30, by - 10, { align: 'right', size: 13 });
      g.texPx('\\text{ひも }' + s.L + '\\ \\mathrm{m}', 6, g.h - 4, { align: 'left', valign: 'bottom', size: 12, color: c.muted });
      conf.draw(g);
    };
    plot.draw = function (g) {
      const c = g.c, s = S();
      g.grid({ step: g.xmax > 40 ? 10 : 5, stepY: 0.5, xlabel: 't\\ (秒)', ylabel: '' });
      g.line(g.xmin, s.tgt, g.xmax, s.tgt, { color: c.accent, width: 1.5, dash: [5, 4] });
      g.line(g.xmin, -s.tgt, g.xmax, -s.tgt, { color: c.accent, width: 1.5, dash: [5, 4] });
      g.tex('\\red{\\text{目標}}', g.xmax, s.tgt, { size: 12, align: 'right', dx: -4, dy: -10 });
      if (st.shot) {
        const sim = st.shot.sim, n = Math.round(st.t / sim.h), pts = [], step = Math.max(1, Math.round(n / 800));
        for (let i = 0; i <= n; i += step) pts.push([i * sim.h, sim.ys[i]]);
        if (pts.length > 1) g.poly(pts, { color: c.primary, width: 2 });
      }
    };
    game.setStage(0);
  }

  /* ==========================================================
     確認問題の答えのグラフ
     ========================================================== */
  function initQuizFigs() {
    document.querySelectorAll('#check canvas[data-q]').forEach(function (cv) {
      const plot = new Plot(cv, { xmin: -0.4, xmax: 10, ymin: -1.4, ymax: 1.4, height: (w) => clamp(w * 0.5, 160, 240) });
      plot.draw = function (g) {
        const c = g.c;
        g.grid({ step: 1, stepY: 0.5, xlabel: 't', ylabel: 'y' });
        D.curve(g, (t) => t / 8, { x0: 0, x1: g.xmax, color: c.amber, width: 2, dash: [5, 4] });
        D.curve(g, (t) => -t / 8, { x0: 0, x1: g.xmax, color: c.amber, width: 2, dash: [5, 4] });
        D.curve(g, (t) => t / 8 * Math.sin(4 * t), { x0: 0, x1: g.xmax, color: c.primary, width: 2.5, n: 800 });
        g.tex('\\amber{\\pm\\tfrac t8}', 8, 1, { size: 13, align: 'right', dx: -4, dy: -12 });
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initForced, 'w-forced'],
    [initCurve, 'w-curve'],
    [initGameSwing, 'w-game-swing'],
    [initQuizFigs, 'check'],
  ]);
})();
