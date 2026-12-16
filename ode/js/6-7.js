/* 第6章 6.7節 減衰振動 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff)
 * 色: y = 青、抵抗 b = オレンジ(violet)、ばね c = 緑、包み = 黄(amber)
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff;
  const { num, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 2 : d);
  function setHTML(node, h) { if (node._v === h) return; node._v = h; node.innerHTML = h; typeset(node); }

  /* ---------- y''+by'+cy=0, y(0)=y0, y'(0)=v0 の解 ---------- */
  function solve(b, c, y0, v0) {
    const Dd = b * b - 4 * c, p = b / 2, o = { b, c, D: Dd, p };
    if (Math.abs(Dd) < 1e-9) {
      o.kind = 1; o.l = -p; o.A = y0; o.B = v0 + p * y0;
      o.f = (t) => (o.A + o.B * t) * Math.exp(-p * t);
    } else if (Dd < 0) {
      o.kind = 0; o.q = Math.sqrt(-Dd) / 2; o.A = y0; o.B = (v0 + p * y0) / o.q;
      o.f = (t) => Math.exp(-p * t) * (o.A * Math.cos(o.q * t) + o.B * Math.sin(o.q * t));
    } else {
      o.kind = 2; const s = Math.sqrt(Dd) / 2; o.l1 = -p + s; o.l2 = -p - s;
      o.A = (v0 - o.l2 * y0) / (o.l1 - o.l2); o.B = y0 - o.A;
      o.f = (t) => o.A * Math.exp(o.l1 * t) + o.B * Math.exp(o.l2 * t);
    }
    return o;
  }
  const KIND = ['減衰振動', '臨界減衰', '過減衰'];
  // 係数つきの項
  function term(v, body, first, d) {
    if (Math.abs(v) < 5e-4) return '';
    const s = Math.abs(Math.abs(v) - 1) < 5e-4 && body ? '' : num(Math.abs(v), d == null ? 2 : d);
    return (v < 0 ? '-' : (first ? '' : '+')) + s + body;
  }
  const ex = (k) => 'e^{' + (k < 0 ? '-' : '') + (Math.abs(Math.abs(k) - 1) < 5e-4 ? '' : num(Math.abs(k), 2)) + 't}';
  // 止まった時刻（|y|>0.05 の最後の時刻）
  function settle(f, T) { let last = 0; for (let t = 0; t <= T; t += 0.01) if (Math.abs(f(t)) > 0.05) last = t; return last; }

  /* ---------- 絵の部品 ---------- */
  function drawSpring(g, x, yTop, yBot, col, halfW) {
    const ctx = g.ctx, n = 10, lead = 0.03;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(g.X(x), g.Y(yTop)); ctx.lineTo(g.X(x), g.Y(yTop - lead));
    const len = yTop - yBot - 2 * lead;
    for (let i = 1; i <= n; i++) ctx.lineTo(g.X(x + (i % 2 ? -halfW : halfW)), g.Y(yTop - lead - len * (i - 0.5) / n));
    ctx.lineTo(g.X(x), g.Y(yBot + lead)); ctx.lineTo(g.X(x), g.Y(yBot));
    ctx.stroke(); ctx.restore();
  }
  function drawCeiling(g, x0, x1, y) {
    const ctx = g.ctx, c = g.c;
    ctx.save(); ctx.strokeStyle = c.text; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(g.X(x0), g.Y(y)); ctx.lineTo(g.X(x1), g.Y(y)); ctx.stroke();
    ctx.lineWidth = 1.2; ctx.strokeStyle = c.muted;
    for (let x = x0; x < x1; x += (x1 - x0) / 10) { ctx.beginPath(); ctx.moveTo(g.X(x), g.Y(y)); ctx.lineTo(g.X(x) + 7, g.Y(y) - 7); ctx.stroke(); }
    ctx.restore();
  }
  function drawMass(g, x, y, hw, hh, col, label) {
    const ctx = g.ctx;
    ctx.save(); ctx.fillStyle = col;
    const px = g.X(x - hw), py = g.Y(y + hh), w = g.X(x + hw) - px, h = g.Y(y - hh) - py;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(px, py, w, h, 5); else ctx.rect(px, py, w, h); ctx.fill(); ctx.restore();
    if (label) g.texPx(label, px + w / 2, py + h / 2, { align: 'center', size: 13, color: '#fff' });
  }
  // 油の筒（ダンパー）：天井 yTop から下がる筒と、おもりから伸びる棒
  function drawDamper(g, x, yTop, cylBot, rodBot, piston, col) {
    const ctx = g.ctx, hw = 0.055;
    ctx.save();
    ctx.fillStyle = col; ctx.globalAlpha = 0.18;
    ctx.fillRect(g.X(x - hw), g.Y(yTop), g.X(x + hw) - g.X(x - hw), g.Y(cylBot) - g.Y(yTop));
    ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(g.X(x - hw), g.Y(cylBot)); ctx.lineTo(g.X(x - hw), g.Y(yTop)); ctx.lineTo(g.X(x + hw), g.Y(yTop)); ctx.lineTo(g.X(x + hw), g.Y(cylBot));
    ctx.stroke();
    const pp = Math.max(piston, cylBot);
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(g.X(x), g.Y(rodBot)); ctx.lineTo(g.X(x), g.Y(pp)); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(g.X(x - hw * 0.8), g.Y(pp)); ctx.lineTo(g.X(x + hw * 0.8), g.Y(pp)); ctx.stroke();
    ctx.restore();
  }
  // ばね＋ダンパー＋おもりを1組描く（y はおもりの位置。SC 倍して描く）
  function drawUnit(g, x, y, SC, o) {
    const c = g.c, top = 0.88, mt = SC * y + 0.08;
    drawSpring(g, x - 0.09 * o.s, top, mt, c.text, 0.05 * o.s);
    if (o.damper !== false) drawDamper(g, x + 0.09 * o.s, top, 0.36, mt, mt + 0.45, c.violet);
    drawMass(g, x, SC * y, 0.2 * o.s, 0.08, o.col || c.primary, o.label || '');
  }
  function fitEq(plot, x0, x1, y0, y1) {
    if (!plot.w) return;
    const asp = plot.h / plot.w, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    let w = x1 - x0; const h = y1 - y0;
    if (h > w * asp) w = h / asp;
    plot.setView({ xmin: cx - w / 2, xmax: cx + w / 2, ymin: cy - w * asp / 2, ymax: cy + w * asp / 2 });
  }

  /* ==========================================================
     6.7(2) 抵抗のあるばね
     ========================================================== */
  function initDamp() {
    const root = $id('w-damp');
    const st = { b: 1, c: 4, t: 0, run: false }, TM = 10, SC = 0.2;
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: -0.7, xmax: 0.7, ymin: -0.35, ymax: 0.95, ratio: [0.8, 0.8] });
    const rp = new Plot(root.querySelector('canvas.roots'), { xmin: -5, xmax: 1, ymin: -3, ymax: 3, ratio: [0.8, 0.8] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -0.3, xmax: TM, ymin: -1.15, ymax: 1.15, ratio: [0.6, 0.32] });
    const ctl = root.querySelector('.controls');
    const sb = slider(ctl, { tex: '\\violet{b}', min: 0, max: 8, step: 0.1, value: st.b, color: 'violet', aria: '抵抗の強さ b', fmt: (v) => v.toFixed(1) });
    const sc = slider(ctl, { tex: '\\teal{c}', min: 1, max: 9, step: 0.25, value: st.c, color: 'teal', aria: 'ばねの強さ c', fmt: (v) => v.toFixed(2) });
    sb.on((v) => { st.b = +v.toFixed(1); reset(); });
    sc.on((v) => { st.c = +v.toFixed(2); reset(); });
    let S = solve(st.b, st.c, 1, 0);
    const bP = R(root, 'play');
    function reset() { st.t = 0; st.run = false; bP.textContent = '▶ はなす'; update(); }
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.t = Math.min(TM, st.t + dt);
      if (st.t >= TM) { st.run = false; bP.textContent = '▶ はなす'; }
      pic.invalidate(); plot.invalidate();
      return st.run;
    });
    bP.addEventListener('click', function () { if (st.t >= TM) st.t = 0; st.run = !st.run; bP.textContent = st.run ? '⏸ 止める' : '▶ つづける'; anim.kick(); });
    R(root, 'reset').addEventListener('click', reset);
    function update() {
      S = solve(st.b, st.c, 1, 0);
      const b = st.b, c = st.c, Dd = S.D;
      tex(root, 'eq', '\\lambda^2+\\violet{' + num(b, 1) + '}\\lambda+\\teal{' + num(c, 2) + '}=0');
      tex(root, 'D', 'D=b^2-4c=' + fm(Dd, 2) + (S.kind === 1 ? '=0' : S.kind === 0 ? '\\lt 0' : '\\gt 0') + '\\ \\ \\Rightarrow\\ \\text{' + KIND[S.kind] + '}');
      if (S.kind === 0) {
        tex(root, 'lam', '\\lambda=-\\amber{p}\\pm i\\,q=' + (S.p ? '-' + fm(S.p, 2) : '') + '\\pm' + fm(S.q, 2) + 'i');
        tex(root, 'sol', 'y=e^{-\\amber{p}t}(A\\cos qt+B\\sin qt)');
        tex(root, 'AB', 'A=y(0)=1,\\ \\ B=\\dfrac{p}{q}\\approx' + fm(S.B, 2));
        tex(root, 'num', 'y=' + (S.p ? ex(-S.p) : '') + '\\left(\\cos' + fm(S.q, 2) + 't' + term(S.B, '\\sin' + fm(S.q, 2) + 't', false) + '\\right)');
      } else if (S.kind === 1) {
        tex(root, 'lam', '\\lambda=-\\dfrac b2=' + fm(S.l, 2) + '\\ (\\text{重解})');
        tex(root, 'sol', 'y=(A+Bt)e^{\\lambda t}');
        tex(root, 'AB', 'A=y(0)=1,\\ \\ B=\\dfrac b2=' + fm(S.B, 2));
        tex(root, 'num', 'y=(1' + term(S.B, 't', false) + ')' + ex(S.l));
      } else {
        tex(root, 'lam', '\\lambda_1=' + fm(S.l1, 2) + ',\\ \\ \\lambda_2=' + fm(S.l2, 2));
        tex(root, 'sol', 'y=Ae^{\\lambda_1t}+Be^{\\lambda_2t}');
        tex(root, 'AB', 'A\\approx' + fm(S.A, 2) + ',\\ B\\approx' + fm(S.B, 2));
        tex(root, 'num', 'y=' + term(S.A, ex(S.l1), true) + term(S.B, ex(S.l2), false));
      }
      // 解の図の範囲
      const lams = S.kind === 2 ? [S.l1, S.l2] : [-S.p];
      const xl = Math.min(-Math.sqrt(c), ...lams) - 0.6;
      fitEq(rp, xl, 0.8, -Math.sqrt(c) - 0.4, Math.sqrt(c) + 0.6);
      pic.invalidate(); plot.invalidate(); rp.invalidate();
    }
    rp.onResize = () => update();
    pic.draw = function (g) {
      const c = g.c, y = S.f(st.t);
      drawCeiling(g, -0.4, 0.4, 0.88);
      g.line(-0.65, 0, 0.65, 0, { color: c.teal, width: 1.2, dash: [6, 5] });
      g.texPx('\\teal{y=0}', g.X(-0.67), g.Y(0), { align: 'left', valign: 'bottom', size: 12 });
      drawUnit(g, 0, y, SC, { s: 1, label: 'm' });
      g.texPx('\\violet{\\text{油の筒}}', g.X(0.17), g.Y(0.6), { align: 'left', size: 12 });
      g.texPx('y=' + fm(y, 2), g.w - 6, g.h - 4, { align: 'right', valign: 'bottom', size: 12, color: c.muted });
    };
    rp.draw = function (g) {
      const c = g.c, rc = Math.sqrt(st.c), ctx = g.ctx;
      g.grid({ step: g.xmax - g.xmin > 10 ? 2 : 1, xlabel: '実部', ylabel: '虚部' });
      ctx.save(); ctx.strokeStyle = c.teal; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(g.X(0), g.Y(0), rc * g.pxPerX, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
      g.tex('\\teal{\\sqrt c}', -rc * 0.7071, rc * 0.7071, { size: 12, align: 'right', dx: -6, dy: -6 });
      const pts = S.kind === 0 ? [[-S.p, S.q], [-S.p, -S.q]] : S.kind === 1 ? [[S.l, 0]] : [[S.l1, 0], [S.l2, 0]];
      pts.forEach((p) => g.dot(p[0], p[1], { r: 7, color: c.violet }));
      if (S.kind === 0) {
        g.line(-S.p, 0, -S.p, S.q, { color: c.amber, width: 1.5, dash: [3, 3] });
        g.tex('\\lambda=-p\\pm iq', -S.p, S.q, { size: 12, align: 'left', dx: 10, dy: -10, color: c.violet });
      } else if (S.kind === 1) g.tex('\\text{重解}', S.l, 0, { size: 12, align: 'center', dy: -16, color: c.violet });
      else { g.tex('\\lambda_1', S.l1, 0, { size: 12, align: 'center', dy: -16, color: c.violet }); g.tex('\\lambda_2', S.l2, 0, { size: 12, align: 'center', dy: -16, color: c.violet }); }
      g.texPx('\\text{特性方程式の解 }\\lambda', 6, g.h - 4, { align: 'left', valign: 'bottom', size: 12, color: c.muted });
    };
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ step: 1, stepY: 0.5, xlabel: 't', ylabel: 'y' });
      if (S.kind === 0 && S.p > 0) {
        const r = Math.hypot(S.A, S.B);
        D.curve(g, (t) => r * Math.exp(-S.p * t), { x0: 0, x1: g.xmax, color: c.amber, width: 2, dash: [5, 4] });
        D.curve(g, (t) => -r * Math.exp(-S.p * t), { x0: 0, x1: g.xmax, color: c.amber, width: 2, dash: [5, 4] });
        g.tex('\\amber{\\pm re^{-pt}}', 1.6, r * Math.exp(-S.p * 1.6), { size: 12, align: 'left', dx: 4, dy: -10 });
      }
      D.curve(g, S.f, { x0: 0, x1: g.xmax, color: c.primary, width: 1.5, alpha: 0.35 });
      if (st.t > 0) D.curve(g, S.f, { x0: 0, x1: st.t, color: c.primary, width: 3 });
      g.dot(0, 1, { r: 5, color: c.accent });
      g.dot(st.t, S.f(st.t), { r: 6, color: c.primary });
      g.texPx('\\text{' + KIND[S.kind] + '}', g.w - 6, 4, { align: 'right', valign: 'top', size: 13, color: c.violet });
    };
    update();
  }

  /* ==========================================================
     6.7(3) 3つのばねを並べて比べる
     ========================================================== */
  function initThree() {
    const root = $id('w-three');
    const TM = 8, SC = 0.2;
    const st = { t: 0, run: false };
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: -1, xmax: 1, ymin: -0.42, ymax: 0.95, ratio: [0.8, 0.8] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -0.2, xmax: TM, ymin: -0.8, ymax: 1.1, ratio: [0.8, 0.8] });
    const cases = [[1, 'accent', '減衰振動', 'b=1'], [4, 'teal', '臨界減衰', 'b=4'], [10, 'violet', '過減衰', 'b=10']].map((k) => ({ S: solve(k[0], 4, 1, 0), col: k[1], name: k[2], bb: k[3] }));
    cases.forEach((k) => { k.ts = settle(k.S.f, 30); });
    const bP = R(root, 'play');
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.t = Math.min(TM, st.t + dt * 0.8);
      if (st.t >= TM) { st.run = false; bP.textContent = '▶ 同時にはなす'; }
      pic.invalidate(); plot.invalidate();
      return st.run;
    });
    bP.addEventListener('click', function () { if (st.t >= TM) st.t = 0; st.run = !st.run; bP.textContent = st.run ? '⏸ 止める' : '▶ つづける'; anim.kick(); });
    R(root, 'reset').addEventListener('click', function () { st.t = 0; st.run = false; bP.textContent = '▶ 同時にはなす'; pic.invalidate(); plot.invalidate(); });
    setHTML(R(root, 'settle'), cases.map((k) => '<span class="t-' + (k.col === 'accent' ? 'red' : k.col) + '">' + k.name + '（$' + k.bb + '$）</span>：約 ' + fm(k.ts, 1) + ' 秒').join('<br>'));
    setHTML(R(root, 'how'), '「止まる」は、揺れが $0.05$ 以内におさまるまでの時間。臨界減衰（緑）がいちばん早い。減衰振動（赤）は行きすぎをくり返し、過減衰（オレンジ）は抵抗が強すぎてなかなか戻らない。');
    pic.draw = function (g) {
      const c = g.c;
      drawCeiling(g, -0.95, 0.95, 0.88);
      g.line(-0.98, 0, 0.98, 0, { color: c.grid, width: 1.2, dash: [5, 4] });
      cases.forEach(function (k, i) {
        const x = -0.62 + 0.62 * i;
        drawUnit(g, x, k.S.f(st.t), SC, { s: 0.75, col: c[k.col] });
        g.texPx('\\text{' + k.name + '}', g.X(x), g.h - 18, { align: 'center', valign: 'bottom', size: 12, color: c[k.col] });
        g.texPx(k.bb, g.X(x), g.h - 2, { align: 'center', valign: 'bottom', size: 12, color: c[k.col] });
      });
    };
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ step: 1, stepY: 0.5, xlabel: 't', ylabel: 'y' });
      g.line(g.xmin, 0.05, g.xmax, 0.05, { color: c.grid, width: 1, dash: [2, 3] });
      g.line(g.xmin, -0.05, g.xmax, -0.05, { color: c.grid, width: 1, dash: [2, 3] });
      cases.forEach(function (k) {
        D.curve(g, k.S.f, { x0: 0, x1: g.xmax, color: c[k.col], width: 1.5, alpha: 0.3 });
        if (st.t > 0) D.curve(g, k.S.f, { x0: 0, x1: st.t, color: c[k.col], width: 3 });
        g.dot(st.t, k.S.f(st.t), { r: 5, color: c[k.col] });
      });
    };
  }

  /* ==========================================================
     6.7(4) チャレンジ：ドアを静かに閉めろ
     ========================================================== */
  // はね返り（y<-0.001）なしで、y≤0.05 になる時刻
  function judge(b, c, v0) {
    const f = solve(b, c, 1, v0).f; let tc = null, mn = 1;
    for (let t = 0; t <= 12; t += 0.002) { const y = f(t); if (y < mn) mn = y; if (tc == null && y <= 0.05) tc = t; }
    return { over: mn < -1e-3, tc, mn };
  }
  function bestTime(c, v0) {
    let best = Infinity;
    for (let b = 0; b <= 20; b += 0.05) { const j = judge(b, c, v0); if (!j.over && j.tc != null && j.tc < best) best = j.tc; }
    return best;
  }
  const DOOR = [
    { name: 'c=4', c: 4, v0: 0,
      text: 'ドアクローザーのばねは $c=4$。全開のドアから静かに手をはなす（$y(0)=1,\\ y\'(0)=0$）。抵抗 $b$ はいくつ？',
      hint: 'はね返らずにいちばん早く閉まるのは臨界減衰。$D=b^2-4c=0$ となる $b$ は？',
      answer: '<b>$b=4$</b>（臨界減衰 $b=2\\sqrt c$）。少し小さくても、はね返りがごくわずか（$0.001$ 未満）なら成功にしている。' },
    { name: 'c=9', c: 9, v0: 0,
      text: 'ばねを強くして $c=9$。静かに手をはなす。',
      hint: '$b=2\\sqrt c$。',
      answer: '<b>$b=6$</b>。ばねが強いほど、合う抵抗も大きい。' },
    { name: 'c=1', c: 1, v0: 0,
      text: '弱いばね $c=1$。静かに手をはなす。',
      hint: '$b=2\\sqrt1$。抵抗を大きくしすぎると、ばねが弱いのでなかなか閉まらない。',
      answer: '<b>$b=2$</b>。$y=(1+t)e^{-t}$ で、閉まるまで約 $4.7$ 秒。ばねが弱いと、どうしても時間がかかる。' },
    { name: '押して閉める', c: 4, v0: -4,
      text: '$c=4$ のドアを、勢いよく押して閉めた（$y(0)=1,\\ y\'(0)=-4$）。はね返らないように $b$ を決めよう。',
      hint: '臨界減衰の $b=4$ だと $y=(1-2t)e^{-2t}$ となり、$t=0.5$ で $y=0$ を通りすぎてしまう。もう少し強いブレーキが必要。',
      answer: '<b>$b\\approx5$</b>（過減衰）。勢いがついているときは、臨界減衰より強い抵抗でないとはね返る。' },
    { name: '強いばね', c: 16, v0: -8,
      text: '強いばね $c=16$ のドアを、勢いよく押して閉めた（$y\'(0)=-8$）。',
      hint: 'ステージ4 の時間の目盛りを半分にした動き（$c$ が4倍、速さが2倍）。$b$ も2倍にすると同じ形になる。',
      answer: '<b>$b\\approx10$</b>。ステージ4 の $b\\approx5$ の2倍。' },
  ];
  function initGameDoor() {
    const root = $id('w-game-door');
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: -1, xmax: 1, yc: 0.05, equal: true, ratio: [0.85, 0.85] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -0.3, xmax: 6, ymin: -0.6, ymax: 1.15, ratio: [0.85, 0.85] });
    const st = { b: 1, t: 0, shot: null };
    let game = null;
    const S = () => DOOR[game ? game.k : 0];
    const ctl = root.querySelector('.controls');
    const sb = slider(ctl, { tex: '\\violet{b}', min: 0, max: 20, step: 0.1, value: st.b, color: 'violet', aria: '抵抗の強さ b', fmt: (v) => v.toFixed(1) });
    sb.on((v) => { st.b = +v.toFixed(1); game.formula(); });
    const B = L.game.gameButtons(ctl, '✓ 閉める');
    const conf = L.game.Confetti(root, pic);
    const anim = L.animate(root, function (dt) {
      if (!st.shot || st.t >= st.shot.T) return false;
      st.t = Math.min(st.shot.T, st.t + dt);
      pic.invalidate(); plot.invalidate();
      if (st.t >= st.shot.T) st.shot.fin();
      return st.t < st.shot.T;
    });
    game = L.game.GameShell(root, { key: '6-7:game', stages: DOOR, idle: '抵抗 $b$ を決めて「閉める」',
      formula: function () {
        const s = S(), Dd = st.b * st.b - 4 * s.c;
        return 'D=b^2-4c=' + fm(Dd, 2) + '\\ \\Rightarrow\\ \\text{' + KIND[Math.abs(Dd) < 1e-9 ? 1 : Dd < 0 ? 0 : 2] + '}';
      },
      onStage(k, s) {
        st.shot = null; st.t = 0;
        if (s.best == null) { s.best = bestTime(s.c, s.v0); s.goal = Math.ceil(s.best * 1.25 * 10) / 10; }
        plot.setView({ xmax: Math.max(3, Math.ceil(s.goal * 2.2)) });
        B.bMain.disabled = false; B.bNext.hidden = true;
        game.formula();
        typeset(R(root, 'mission'));
        pic.invalidate(); plot.invalidate();
      } });
    B.bMain.addEventListener('click', function () {
      if (game.done || (st.shot && st.t < st.shot.T)) return;
      const s = S(), j = judge(st.b, s.c, s.v0), sol = solve(st.b, s.c, 1, s.v0);
      game.used++; game.renderThrows();
      st.t = 0;
      st.shot = { f: sol.f, T: plot.xmax, j, fin() {
        if (!j.over && j.tc != null && j.tc <= s.goal) {
          const n = 4 - game.used; game.award(n); game.done = true;
          game.result('🎉 成功！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）　約 ' + fm(j.tc, 2) + ' 秒で静かに閉まった（目標 ' + s.goal + ' 秒以内）', 'hit');
          B.bMain.disabled = true; B.bNext.hidden = game.k >= DOOR.length - 1;
          conf.fire(pic.X(0.4), pic.Y(0.3));
        } else {
          let msg = j.over ? '✗ バタン！ 行きすぎてはね返った（いちばん下で $y\\approx' + fm(j.mn, 3) + '$）。抵抗 $b$ を大きく。'
            : '✗ 閉まるのが遅い（' + (j.tc == null ? '12 秒以上' : '約 ' + fm(j.tc, 2) + ' 秒') + '、目標 ' + s.goal + ' 秒以内）。抵抗 $b$ を小さく。';
          if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; }
          game.result(msg, 'miss');
        }
      } };
      anim.kick();
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, DOOR.length - 1)));
    pic.draw = function (g) {
      const c = g.c, ctx = g.ctx, hx = -0.6, hy = -0.45, Ld = 1.15;
      const y = st.shot ? st.shot.f(st.t) : 1, ang = y * Math.PI / 2;
      // 壁と戸口
      ctx.save(); ctx.strokeStyle = c.text; ctx.lineWidth = 5; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(g.X(-1.05), g.Y(hy)); ctx.lineTo(g.X(hx - 0.03), g.Y(hy)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(g.X(hx + Ld + 0.03), g.Y(hy)); ctx.lineTo(g.X(1.05), g.Y(hy)); ctx.stroke();
      ctx.restore();
      g.line(hx, hy, hx + Ld, hy, { color: c.grid, width: 1.5, dash: [4, 4] });
      // ドアの通る弧
      ctx.save(); ctx.strokeStyle = c.grid; ctx.setLineDash([3, 4]); ctx.beginPath();
      ctx.arc(g.X(hx), g.Y(hy), Ld * g.pxPerX, -Math.PI / 2, 0); ctx.stroke(); ctx.restore();
      const bad = y < -1e-3;
      g.line(hx, hy, hx + Ld * Math.cos(ang), hy + Ld * Math.sin(ang), { color: bad ? c.accent : c.primary, width: 8 });
      g.dot(hx, hy, { r: 6, color: c.text });
      if (bad) g.texPx('\\red{\\text{バタン！}}', g.X(0.25), g.Y(hy) + 20, { align: 'center', valign: 'top', size: 16 });
      g.texPx('\\text{上から見たドア}\\quad y=' + fm(y, 2), 6, 4, { align: 'left', valign: 'top', size: 12, color: c.muted });
      conf.draw(g);
    };
    plot.draw = function (g) {
      const c = g.c, s = S();
      g.grid({ step: 1, stepY: 0.5, xlabel: 't\\ (秒)', ylabel: 'y' });
      g.line(g.xmin, 0.05, g.xmax, 0.05, { color: c.teal, width: 1.2, dash: [3, 3] });
      if (s.goal) {
        g.line(s.goal, g.ymin, s.goal, g.ymax, { color: c.amber, width: 2, dash: [6, 4] });
        g.tex('\\amber{\\text{目標 }' + s.goal + '}', s.goal, g.ymax, { size: 12, align: 'left', dx: 4, dy: 10 });
      }
      if (st.shot) {
        D.curve(g, st.shot.f, { x0: 0, x1: Math.max(0.001, st.t), color: c.primary, width: 3 });
        g.dot(st.t, st.shot.f(st.t), { r: 5, color: c.primary });
      }
      g.dot(0, 1, { r: 5, color: c.accent });
    };
    game.setStage(0);
  }

  /* ==========================================================
     確認問題の答えのグラフ
     ========================================================== */
  function initQuizFigs() {
    document.querySelectorAll('#check canvas[data-q]').forEach(function (cv) {
      const plot = new Plot(cv, { xmin: -0.3, xmax: 5, ymin: -1.1, ymax: 1.1, height: (w) => clamp(w * 0.5, 160, 240) });
      plot.draw = function (g) {
        const c = g.c;
        g.grid({ step: 1, stepY: 0.5, xlabel: 't', ylabel: 'y' });
        D.curve(g, (t) => Math.exp(-t), { x0: 0, x1: g.xmax, color: c.amber, width: 2, dash: [5, 4] });
        D.curve(g, (t) => -Math.exp(-t), { x0: 0, x1: g.xmax, color: c.amber, width: 2, dash: [5, 4] });
        D.curve(g, (t) => Math.exp(-t) * Math.cos(3 * t), { x0: 0, x1: g.xmax, color: c.primary, width: 3 });
        g.dot(0, 1, { r: 5, color: c.accent });
        g.tex('\\amber{\\pm e^{-t}}', 1.2, Math.exp(-1.2), { size: 13, align: 'left', dx: 4, dy: -10 });
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initDamp, 'w-damp'],
    [initThree, 'w-three'],
    [initGameDoor, 'w-game-door'],
    [initQuizFigs, 'check'],
  ]);
})();
