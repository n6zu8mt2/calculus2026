/* 第6章 6.3節 y'=ky+g(x)（1階線形微分方程式） — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff)
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff;
  const { el, num, setTex, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 3 : d);
  const E = Math.exp, LN2 = Math.log(2);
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
  // C e^{kx} の項を TeX に（C=0 なら空）
  function cTerm(C, ex) {
    if (Math.abs(C) < 1e-9) return '';
    const a = Math.abs(C);
    return (C < 0 ? '-' : '+') + (Math.abs(a - 1) < 1e-9 ? '' : num(a, 2)) + ex;
  }

  /* ==========================================================
     6.3(2) 一般解 = 特殊解 + Ce^{kx}
     ========================================================== */
  const FAM = [
    { tex: "y'=-2y+6", k: -2, yp: () => 3, ypt: '3', ex: 'e^{-2x}', view: { xmin: -0.6, xmax: 3.2, ymin: -2, ymax: 7 }, y0: 1,
      how: '$k=-2\\lt0$：どの解も特殊解 $y_p=3$（$y\'=0$ となる値）に近づく。' },
    { tex: "y'=-y+x", k: -1, yp: (x) => x - 1, ypt: 'x-1', ex: 'e^{-x}', view: { xmin: -1, xmax: 4.2, ymin: -3, ymax: 4 }, y0: 1,
      how: '$k=-1\\lt0$：どの解も直線 $y_p=x-1$ に近づく（6.1節の確認問題4と同じ式）。' },
    { tex: "y'=y+x", k: 1, yp: (x) => -(x + 1), ypt: '-(x+1)', ex: 'e^{x}', view: { xmin: -2.6, xmax: 2, ymin: -4, ymax: 5 }, y0: 0,
      how: '$k=1\\gt0$：$Ce^{x}$ がどんどん大きくなり、特殊解 $y_p=-(x+1)$ から離れていく。ぴったり $C=0$ のときだけ直線のまま。' },
    { tex: "y'=-y+2\\cos x", k: -1, yp: (x) => Math.sin(x) + Math.cos(x), ypt: '\\sin x+\\cos x', ex: 'e^{-x}', view: { xmin: -0.5, xmax: 9.5, ymin: -3, ymax: 4 }, y0: 3,
      how: '$k=-1\\lt0$：はじめの違いは消え、どの解も特殊解 $y_p=\\sin x+\\cos x$ の揺れにそろう（6.8節の予告）。' },
  ];
  function initFamily() {
    const root = $id('w-family');
    const st = { e: 0, y0: FAM[0].y0 };
    const F = () => FAM[st.e];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.8, 0.5] }, F().view));
    const sY = slider(root.querySelector('.controls'), { tex: '\\red{y(0)}', min: -3, max: 6, step: 0.1, value: st.y0, color: 'accent', aria: '初期値 y(0)' });
    sY.on((v) => { st.y0 = v; update(); });
    chipRow(R(root, 'eqs'), FAM, 0, (it, i) => { st.e = i; st.y0 = F().y0; sY.set(st.y0); plot.setView(F().view); update(); });
    const Cof = () => st.y0 - F().yp(0);
    const sol = (C) => (x) => F().yp(x) + C * E(F().k * x);
    plot.addHandle({ get x() { return 0; }, get y() { return st.y0; },
      drag(x, y) { st.y0 = clamp(Math.round(y * 10) / 10, -3, 6); sY.set(st.y0); update(); } });
    function update() {
      const f = F(), C = Cof();
      tex(root, 'gen', 'y=\\blue{' + f.ypt + '}+C' + f.ex + '\\quad(\\text{特殊解}+Ce^{kx})');
      tex(root, 'init', 'y(0)=\\red{' + num(st.y0, 2) + '}\\ \\Rightarrow\\ C=' + num(st.y0, 2) + (f.yp(0) ? (f.yp(0) > 0 ? '-' : '+') + num(Math.abs(f.yp(0)), 2) : '') + '=' + num(C, 2));
      const body = Math.abs(C) < 1e-9 ? f.ypt : f.ypt + cTerm(C, f.ex);
      tex(root, 'sol', '\\blue{y=' + body + '}');
      setHTML(R(root, 'how'), f.how);
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, f = F();
      plot.handles[0].color = c.accent;
      g.grid({ step: 1, xlabel: 'x', ylabel: 'y' });
      for (let C = -6; C <= 6; C += 1) D.curve(g, sol(C), { color: c.muted, width: 1.3, alpha: 0.6 });
      D.curve(g, f.yp, { color: c.teal, width: 2.5, dash: [8, 6] });
      g.texPx('\\teal{\\text{点線：特殊解 }y_p=' + f.ypt + '}', g.w - 8, g.h - 8, { align: 'right', valign: 'bottom', size: 13 });
      D.curve(g, sol(Cof()), { color: c.primary, width: 3.5 });
    };
    update();
  }

  /* ==========================================================
     6.3(3) 一定の値に落ち着く y'=-ky+b
     ========================================================== */
  const APPS = [
    { tex: '\\text{点滴}', unit: '時間', yu: 'mg', view: { xmin: -1.5, xmax: 30, ymin: -15, ymax: 260 }, step: 5, sy: 50, lab: ['t\\ (時間)', 'y\\ (\\mathrm{mg})'],
      sliders: [{ key: 'c', tex: '\\violet{c}', min: 0, max: 40, step: 1, value: 20, color: 'violet', aria: '1時間に入れる量 c', fmt: (v) => v + ' mg/時' },
                { key: 'T', tex: 'T', min: 1, max: 8, step: 0.5, value: 4, color: 'primary', aria: '薬の半減期', fmt: (v) => v + ' 時間' },
                { key: 'y0', tex: '\\red{y_0}', min: 0, max: 200, step: 5, value: 0, color: 'accent', aria: 'はじめの量 y0', fmt: (v) => v + ' mg' }],
      calc: (p) => ({ k: LN2 / p.T, b: p.c, y0: p.y0 }),
      eq: (p, k) => "y'=\\violet{" + p.c + '}-' + fm(k, 3) + 'y\\quad\\left(k=\\dfrac{\\log2}{' + p.T + '}\\right)',
      how: '入れる量 $c$ と出ていく量 $ky$ がつりあう所が定常状態。はじめに多めに入れても（$y_0$ を大きく）、やはり同じ定常状態に近づく。' },
    { tex: '\\text{落下の終端速度}', unit: '秒', yu: 'm/秒', view: { xmin: -0.8, xmax: 15, ymin: -4, ymax: 60 }, step: 2, sy: 10, lab: ['t\\ (秒)', 'v\\ (\\mathrm{m}/秒)'],
      sliders: [{ key: 'k', tex: 'k', min: 0.2, max: 1, step: 0.05, value: 0.5, color: 'primary', aria: '空気抵抗の係数 k' }],
      calc: (p) => ({ k: p.k, b: 10, y0: 0 }),
      eq: (p) => "v'=10-" + num(p.k, 2) + 'v,\\ \\ v(0)=0',
      how: '重力の加速度 10 と空気抵抗 $kv$ がつりあうと、それ以上速くならない（終端速度）。$k$ が大きい（軽くて広がった物）ほど遅い。' },
    { tex: '\\text{RC 回路の充電}', unit: '秒', yu: 'V', view: { xmin: -1, xmax: 20, ymin: -0.8, ymax: 11.5 }, step: 2, sy: 2, lab: ['t\\ (秒)', 'V\\ (\\mathrm{V})'],
      sliders: [{ key: 'E', tex: '\\violet{E}', min: 1, max: 10, step: 0.5, value: 5, color: 'violet', aria: '電池の電圧 E', fmt: (v) => v + ' V' },
                { key: 'RC', tex: 'RC', min: 0.5, max: 4, step: 0.5, value: 2, color: 'primary', aria: '時定数 RC', fmt: (v) => v + ' 秒' }],
      calc: (p) => ({ k: 1 / p.RC, b: p.E / p.RC, y0: 0 }),
      eq: (p) => "V'=\\dfrac{1}{" + num(p.RC, 1) + '}(\\violet{' + num(p.E, 1) + '}-V),\\ \\ V(0)=0',
      how: '時定数 $RC$（橙の点）で約 63%、$5RC$ で約 99%。$RC$ が小さいほど速く充電される。' },
  ];
  function initApps() {
    const root = $id('w-apps');
    const st = { e: 0, p: {} };
    const A = () => APPS[st.e];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.8, 0.5] }, A().view));
    const ctl = root.querySelector('.controls');
    function makeSliders() {
      ctl.innerHTML = ''; st.p = {};
      A().sliders.forEach(function (o) {
        st.p[o.key] = o.value;
        const s = slider(ctl, o);
        s.on((v) => { st.p[o.key] = v; update(); });
      });
    }
    chipRow(R(root, 'ex'), APPS, 0, (it, i) => { st.e = i; plot.setView(A().view); makeSliders(); update(); });
    const Q = () => A().calc(st.p);
    const f = (t) => { const q = Q(), s = q.b / q.k; return s + (q.y0 - s) * E(-q.k * t); };
    function update() {
      const a = A(), q = Q(), s = q.b / q.k, v = st.e === 1 ? 'v' : st.e === 2 ? 'V' : 'y';
      tex(root, 'eq', a.eq(st.p, q.k));
      const d = q.y0 - s;
      tex(root, 'sol', '\\blue{' + v + '=' + fm(s, 1) + (Math.abs(d) < 1e-9 ? '' : (d < 0 ? '-' : '+') + fm(Math.abs(d), 1) + 'e^{-' + fm(q.k, 3) + 't}') + '}');
      tex(root, 'steady', v + '\\to\\dfrac bk=' + fm(s, 1) + '\\ \\text{' + a.yu + '}');
      setHTML(R(root, 'how'), '定常状態の 90% まで $\\dfrac{\\log10}{k}\\approx' + fm(Math.log(10) / q.k, 1) + '$ ' + a.unit + '。' + a.how);
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, a = A(), q = Q(), s = q.b / q.k;
      g.grid({ step: a.step, stepY: a.sy, xlabel: a.lab[0], ylabel: a.lab[1] });
      g.line(g.xmin, s, g.xmax, s, { color: c.teal, width: 2, dash: [8, 5] });
      g.tex('\\teal{\\text{定常状態 }' + fm(s, 1) + '}', g.xmax, s, { size: 13, align: 'right', dx: -6, dy: s > (g.ymax + g.ymin) / 2 ? 14 : -14 });
      D.curve(g, f, { x0: 0, x1: g.xmax, color: c.primary, width: 3.5 });
      g.dot(0, q.y0, { r: 6, color: c.accent });
      if (st.e === 2) {
        const RC = st.p.RC;
        [1, 5].forEach(function (n) {
          const t = n * RC; if (t > g.xmax) return;
          g.line(t, 0, t, f(t), { color: c.amber, width: 1.5, dash: [4, 4] });
          g.dot(t, f(t), { r: 5, color: c.amber });
          g.tex((n === 1 ? '' : '5') + 'RC\\ (' + (n === 1 ? '63' : '99') + '\\%)', t, f(t), { size: 13, align: 'left', dx: 6, dy: 14, color: c.amber });
        });
      } else {
        const t9 = Math.log(10) / q.k;
        if (t9 < g.xmax && Math.abs(q.y0 - s) > 1e-9) {
          g.line(t9, 0, t9, f(t9), { color: c.amber, width: 1.5, dash: [4, 4] });
          g.dot(t9, f(t9), { r: 5, color: c.amber });
          g.tex('90\\%', t9, f(t9), { size: 13, align: 'left', dx: 6, dy: 14, color: c.amber });
        }
      }
    };
    makeSliders(); update();
  }

  /* ==========================================================
     6.3(4) 点滴のイメージ
     ========================================================== */
  function initDripAnim() {
    const root = $id('w-drip-anim');
    const kk = LN2 / 4, TM = 30;
    const st = { c: 20, y0: 0, t: 0, run: false, din: [], dout: [], accIn: 0, accOut: 0 };
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: 0, xmax: 1, ymin: 0, ymax: 1, ratio: [0.8, 0.8] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -1.5, xmax: TM, ymin: -12, ymax: 250, ratio: [0.8, 0.8] });
    const ctl = root.querySelector('.controls');
    const sc = slider(ctl, { tex: '\\violet{c}', min: 0, max: 40, step: 1, value: st.c, color: 'violet', aria: '1時間に入れる量 c', fmt: (v) => v + ' mg/時' });
    const sy = slider(ctl, { tex: '\\red{y_0}', min: 0, max: 200, step: 10, value: st.y0, color: 'accent', aria: 'はじめの量 y0', fmt: (v) => v + ' mg' });
    sc.on((v) => { st.c = v; reset(); });
    sy.on((v) => { st.y0 = v; reset(); });
    const f = (t) => st.c / kk + (st.y0 - st.c / kk) * E(-kk * t);
    const bP = R(root, 'play');
    function reset() { st.t = 0; st.run = false; st.din = []; st.dout = []; bP.textContent = '▶ スタート'; update(); }
    // 絵の中の位置（0〜1）
    const BAG = { x: 0.3, y0: 0.8, y1: 0.97, w: 0.18 }, TANK = { x0: 0.18, x1: 0.72, y0: 0.12, y1: 0.58 }, YMAX = 250;
    const level = () => TANK.y0 + (TANK.y1 - TANK.y0) * clamp(f(st.t) / YMAX, 0, 1);
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.t = Math.min(TM, st.t + dt * 3);
      // しずくを出す（1秒あたりの数：入る c/5、出る ky/5 → 定常状態で同じ数になる）
      st.accIn += dt * st.c / 5; st.accOut += dt * kk * f(st.t) / 5;
      while (st.accIn >= 1) { st.accIn -= 1; st.din.push({ x: BAG.x, y: BAG.y0 - 0.02 }); }
      while (st.accOut >= 1) { st.accOut -= 1; st.dout.push({ x: TANK.x1 + 0.03, y: TANK.y0 + 0.02 }); }
      const lv = level();
      st.din.forEach((d) => { d.y -= dt * 0.9; });
      st.din = st.din.filter((d) => d.y > lv);
      st.dout.forEach((d) => { d.y -= dt * 0.6; d.x += dt * 0.12; });
      st.dout = st.dout.filter((d) => d.y > -0.02);
      if (st.t >= TM) { st.run = false; bP.textContent = '▶ スタート'; }
      update();
      return st.run;
    });
    bP.addEventListener('click', function () { if (st.t >= TM) reset(); st.run = !st.run; bP.textContent = st.run ? '⏸ 止める' : '▶ つづける'; anim.kick(); });
    R(root, 'reset').addEventListener('click', reset);
    function update() {
      const y = f(st.t), out = kk * y;
      tex(root, 'now', 't=' + fm(st.t, 1) + '\\ \\text{時間},\\ \\ y=' + fm(y, 1) + '\\ \\mathrm{mg}');
      tex(root, 'io', '\\violet{c=' + st.c + '}\\ ,\\ \\ ky=' + fm(out, 1) + '\\ \\Rightarrow\\ y\'=' + fm(st.c - out, 1));
      setHTML(R(root, 'how'), '薬の半減期は 4 時間（$k\\approx0.173$）。入るしずく（紫）と出るしずく（青）の数がそろうと、量は定常状態 $\\frac ck\\approx' + fm(st.c / kk, 1) + '$ mg で止まる。$\\red{y_0}$ を定常状態より多くすると、出るほうが多いので減っていく。');
      pic.invalidate(); plot.invalidate();
    }
    pic.draw = function (g) {
      const c = g.c, ctx = g.ctx, X = g.X.bind(g), Y = g.Y.bind(g);
      ctx.save();
      // 袋と管
      ctx.fillStyle = c.violet; ctx.globalAlpha = 0.25;
      ctx.fillRect(X(BAG.x - BAG.w / 2), Y(BAG.y1), X(BAG.x + BAG.w / 2) - X(BAG.x - BAG.w / 2), Y(BAG.y0) - Y(BAG.y1));
      ctx.globalAlpha = 1; ctx.strokeStyle = c.violet; ctx.lineWidth = 2;
      ctx.strokeRect(X(BAG.x - BAG.w / 2), Y(BAG.y1), X(BAG.x + BAG.w / 2) - X(BAG.x - BAG.w / 2), Y(BAG.y0) - Y(BAG.y1));
      // 体（水槽）
      const lv = level();
      ctx.fillStyle = c.primary; ctx.globalAlpha = 0.28;
      ctx.fillRect(X(TANK.x0), Y(lv), X(TANK.x1) - X(TANK.x0), Y(TANK.y0) - Y(lv));
      ctx.globalAlpha = 1; ctx.strokeStyle = c.text; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(X(TANK.x0), Y(TANK.y1)); ctx.lineTo(X(TANK.x0), Y(TANK.y0)); ctx.lineTo(X(TANK.x1), Y(TANK.y0)); ctx.lineTo(X(TANK.x1), Y(TANK.y1)); ctx.stroke();
      // 定常状態の高さ
      const ls = TANK.y0 + (TANK.y1 - TANK.y0) * clamp(st.c / kk / YMAX, 0, 1);
      ctx.setLineDash([6, 4]); ctx.strokeStyle = c.teal; ctx.beginPath(); ctx.moveTo(X(TANK.x0), Y(ls)); ctx.lineTo(X(TANK.x1), Y(ls)); ctx.stroke(); ctx.setLineDash([]);
      // しずく
      const r = Math.max(3, g.w / 90);
      ctx.fillStyle = c.violet; st.din.forEach((d) => { ctx.beginPath(); ctx.arc(X(d.x), Y(d.y), r, 0, 2 * Math.PI); ctx.fill(); });
      ctx.fillStyle = c.primary; st.dout.forEach((d) => { ctx.beginPath(); ctx.arc(X(d.x), Y(d.y), r, 0, 2 * Math.PI); ctx.fill(); });
      ctx.restore();
      g.tex('\\violet{\\text{点滴 }c}', BAG.x + BAG.w / 2, (BAG.y0 + BAG.y1) / 2, { size: 13, align: 'left', dx: 6 });
      g.tex('\\text{体}\\ y', (TANK.x0 + TANK.x1) / 2, TANK.y1, { size: 13, align: 'center', dy: -12, color: c.muted });
      g.tex('\\blue{\\text{出る }ky}', TANK.x1 + 0.04, TANK.y0, { size: 13, align: 'left', dy: 14 });
      g.tex('\\teal{\\tfrac ck}', TANK.x0, ls, { size: 13, align: 'right', dx: -4 });
    };
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ step: 5, stepY: 50, xlabel: 't\\ (時間)', ylabel: 'y\\ (\\mathrm{mg})' });
      g.line(g.xmin, st.c / kk, g.xmax, st.c / kk, { color: c.teal, width: 2, dash: [8, 5] });
      D.curve(g, f, { x0: 0, x1: g.xmax, color: c.muted, width: 1.5, dash: [4, 4], alpha: 0.6 });
      if (st.t > 0) D.curve(g, f, { x0: 0, x1: st.t, color: c.primary, width: 3.5 });
      g.dot(st.t, f(st.t), { r: 6, color: c.primary });
      g.dot(0, st.y0, { r: 5, color: c.accent });
    };
    reset();
  }

  /* ==========================================================
     6.3(3) 利息と積立 y'=ry+a
     ========================================================== */
  function initSaving() {
    const root = $id('w-saving');
    const st = { r: 0.05, a: 12 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -1.5, xmax: 30, ymin: -50, ymax: 900, ratio: [0.8, 0.5] });
    const ctl = root.querySelector('.controls');
    const sr = slider(ctl, { tex: '\\teal{r}', min: 0, max: 0.1, step: 0.005, value: st.r, color: 'teal', aria: '年利 r', fmt: (v) => (v * 100).toFixed(1) + ' %' });
    const sa = slider(ctl, { tex: '\\violet{a}', min: 1, max: 30, step: 1, value: st.a, color: 'violet', aria: '1年の積立額 a', fmt: (v) => v + ' 万/年' });
    sr.on((v) => { st.r = v; update(); });
    sa.on((v) => { st.a = v; update(); });
    const f = (t) => st.r === 0 ? st.a * t : st.a / st.r * (E(st.r * t) - 1);
    function niceStep(m) { const p = Math.pow(10, Math.floor(Math.log10(m))); const u = m / p; return (u < 2 ? 0.2 : u < 5 ? 0.5 : 1) * p * 1; }
    function update() {
      const y30 = f(30), ymax = Math.max(60, y30 * 1.12);
      plot.setView({ ymin: -ymax * 0.06, ymax });
      tex(root, 'sol', st.r === 0 ? '\\blue{y=' + st.a + 't}' : '\\blue{y=\\dfrac{\\violet{' + st.a + '}}{\\teal{' + num(st.r, 3) + '}}\\left(e^{\\teal{' + num(st.r, 3) + '}t}-1\\right)=' + fm(st.a / st.r, 1) + '\\left(e^{' + num(st.r, 3) + 't}-1\\right)}');
      tex(root, 'end', 'y(30)\\approx' + fm(y30, 1) + '\\ \\text{万円}');
      setHTML(R(root, 'how'), '積み立てた合計 ' + 30 * st.a + ' 万円の約 ' + fm(y30 / (30 * st.a), 2) + ' 倍。灰色の直線は利息なし（積立だけ）。青との差が利息の分。$k=r\\gt0$ なので、時間がたつほど利息が利息を生んで差が開く。');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, sy = niceStep(g.ymax / 4);
      g.grid({ step: 5, stepY: sy, xlabel: 't\\ (年)', ylabel: 'y\\ (万円)' });
      D.curve(g, (t) => st.a * t, { x0: 0, x1: g.xmax, color: c.muted, width: 2, dash: [6, 5] });
      D.curve(g, f, { x0: 0, x1: g.xmax, color: c.primary, width: 3.5 });
      g.dot(30, f(30), { r: 5, color: c.primary });
      g.dot(30, 30 * st.a, { r: 4, color: c.muted });
      g.tex('\\text{積立だけ}', 22, 22 * st.a, { size: 13, align: 'left', dy: 16, color: c.muted });
    };
    update();
  }

  /* ==========================================================
     6.3(4) チャレンジ：点滴の量をねらえ
     ========================================================== */
  const DRIP = [
    { name: '定常状態', T: 4, y0: 0, at: null, target: 100,
      text: '薬の半減期は <b>4 時間</b>。十分時間がたったとき（定常状態）の薬の量を <b>100 mg</b> にしたい。1時間に何 mg 入れる？',
      hint: '定常状態は $y\'=0$、つまり $c=ky$。$k=\\dfrac{\\log2}{4}\\approx0.173$。',
      answer: '<b>$c\\approx17.3$ mg/時</b>。定常状態 $\\dfrac ck=100$ より $c=100k=100\\times\\dfrac{\\log2}{4}\\approx17.3$。' },
    { name: '半減期が短い', T: 2, y0: 0, at: null, target: 100,
      text: '別の薬で、半減期は <b>2 時間</b>。定常状態を <b>100 mg</b> にするには？',
      hint: '半減期が半分なので $k$ は2倍。$c=100k$。',
      answer: '<b>$c\\approx34.7$ mg/時</b>。$k=\\dfrac{\\log2}{2}\\approx0.347$、$c=100k\\approx34.7$。速く出ていく薬ほど、たくさん入れ続ける必要がある。' },
    { name: '12時間後', T: 4, y0: 0, at: 12, target: 120,
      text: '半減期 <b>4 時間</b>、はじめは 0 mg。<b>12 時間後</b>にちょうど <b>120 mg</b> にしたい。',
      hint: '$y=\\dfrac ck\\left(1-e^{-kt}\\right)$。12 時間は半減期3回分なので $e^{-12k}=\\dfrac18$。',
      answer: '<b>$c\\approx23.8$ mg/時</b>。$\\dfrac ck\\left(1-\\dfrac18\\right)=120$ より $\\dfrac ck=\\dfrac{960}{7}\\approx137.1$、$c\\approx137.1\\times0.1733\\approx23.8$。' },
    { name: '6時間後', T: 6, y0: 0, at: 6, target: 100,
      text: '半減期 <b>6 時間</b>、はじめは 0 mg。<b>6 時間後</b>に <b>100 mg</b> にしたい。',
      hint: '6 時間は半減期1回分なので $1-e^{-6k}=\\dfrac12$。定常状態の半分まで来ている。',
      answer: '<b>$c\\approx23.1$ mg/時</b>。$\\dfrac ck\\cdot\\dfrac12=100$ より $\\dfrac ck=200$、$c=200\\times\\dfrac{\\log2}{6}\\approx23.1$。' },
    { name: 'はじめから一定', T: 4, y0: null, at: 'flat', target: 100,
      text: '半減期 <b>4 時間</b>。はじめに入れる量 $\\red{y_0}$ と、点滴の量 $\\violet{c}$ を決めて、<b>最初からずっと 100 mg</b> に保ちたい。',
      hint: 'ずっと一定なら $y\'=0$。$y_0$ は目標そのもの、$c$ は定常状態の式から。',
      answer: '<b>$y_0=100$ mg、$c\\approx17.3$ mg/時</b>。$y=\\dfrac ck+\\left(y_0-\\dfrac ck\\right)e^{-kt}$ が一定になるのは $y_0=\\dfrac ck=100$ のとき。病院で最初に多めの量を入れる（負荷投与）のはこのため。' },
  ];
  function initGameDrip() {
    const root = $id('w-game-drip');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -1.5, xmax: 24.5, ymin: -12, ymax: 210, ratio: [0.75, 0.5] });
    const st = { c: 10, y0: 0, shot: null, tries: [] };
    let game = null;
    const S = () => DRIP[game ? game.k : 0];
    const ctl = root.querySelector('.controls');
    const sc = slider(ctl, { tex: '\\violet{c}', min: 0, max: 60, step: 0.1, value: st.c, color: 'violet', aria: '1時間に入れる量 c', fmt: (v) => v.toFixed(1) + ' mg/時' });
    const sy = slider(ctl, { tex: '\\red{y_0}', min: 0, max: 200, step: 1, value: 0, color: 'accent', aria: 'はじめに入れる量 y0', fmt: (v) => v + ' mg' });
    sc.on((v) => { st.c = v; game.formula(); });
    sy.on((v) => { st.y0 = v; game.formula(); });
    const B = L.game.gameButtons(ctl, '💉 投与する');
    const conf = L.game.Confetti(root, plot);
    const kOf = (s) => LN2 / s.T;
    const yOf = (s, c, y0) => (t) => c / kOf(s) + (y0 - c / kOf(s)) * E(-kOf(s) * t);
    const sweep = L.game.Sweep(root, plot, 1.2, judge);
    game = L.game.GameShell(root, { key: '6-3:game', stages: DRIP, idle: '$c$ を決めて「投与する」',
      formula: function () {
        const s = S();
        return "y'=\\violet{" + st.c.toFixed(1) + '}-' + fm(kOf(s), 3) + 'y,\\ \\ y(0)=\\red{' + (s.y0 == null ? st.y0 : s.y0) + '}';
      },
      onStage(k, s) {
        st.shot = null; st.tries = []; sweep.st.on = false; sweep.st.p = 1;
        sy.row.style.display = s.y0 != null ? 'none' : '';
        if (s.y0 != null) st.y0 = s.y0; else { st.y0 = 0; sy.set(0); }
        B.bMain.disabled = false; B.bNext.hidden = true;
        typeset(R(root, 'mission'));
        plot.invalidate();
      } });
    function value(s, c, y0) { return s.at == null || s.at === 'flat' ? c / kOf(s) : yOf(s, c, y0)(s.at); }
    function judge() {
      const s = S(), q = st.shot;
      if (!q) return;
      const v = value(s, q.c, q.y0), tol = 0.03 * s.target;
      let ok = Math.abs(v - s.target) <= tol;
      if (s.at === 'flat') ok = ok && Math.abs(q.y0 - s.target) <= tol;
      if (ok) {
        const n = 4 - game.used; game.award(n); game.done = true;
        game.result('🎉 成功！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）', 'hit');
        B.bMain.disabled = true; B.bNext.hidden = game.k >= DRIP.length - 1;
        conf.fire(plot.X(s.at == null || s.at === 'flat' ? 22 : s.at), plot.Y(s.target));
      } else {
        let msg = '✗ ';
        if (s.at === 'flat') msg += 'はじめ $' + q.y0 + '$ mg、定常状態 $' + fm(v, 1) + '$ mg。どちらも 100 にしよう。';
        else msg += (s.at == null ? '定常状態は' : s.at + ' 時間後は') + ' $' + fm(v, 1) + '$ mg。目標より' + (v > s.target ? '多い' : '少ない') + '。';
        if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; }
        game.result(msg, 'miss');
      }
    }
    B.bMain.addEventListener('click', function () {
      if (game.done || sweep.st.on) return;
      if (st.shot) st.tries.push(st.shot);
      st.shot = { c: st.c, y0: st.y0 };
      game.used++; game.renderThrows();
      sweep.start();
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, DRIP.length - 1)));
    plot.draw = function (g) {
      const c = g.c, s = S(), tol = 0.03 * s.target;
      g.grid({ step: 4, stepY: 50, xlabel: 't\\ (時間)', ylabel: 'y\\ (\\mathrm{mg})' });
      // 目標の帯
      const ctx = g.ctx, x0 = s.at == null ? 18 : s.at === 'flat' ? 0 : s.at - 0.6, x1 = s.at == null || s.at === 'flat' ? g.xmax : s.at + 0.6;
      ctx.save(); ctx.fillStyle = c.amber; ctx.globalAlpha = 0.25;
      ctx.fillRect(g.X(x0), g.Y(s.target + tol), g.X(x1) - g.X(x0), g.Y(s.target - tol) - g.Y(s.target + tol)); ctx.restore();
      g.line(x0, s.target, x1, s.target, { color: c.amber, width: 1.5, dash: [5, 4] });
      g.tex('\\text{目標 }' + s.target + '\\,\\mathrm{mg}' + (s.at == null ? '\\ (\\text{定常状態})' : s.at === 'flat' ? '\\ (\\text{ずっと})' : '\\ (t=' + s.at + ')'), s.at == null || s.at === 'flat' ? g.xmax : s.at, s.target + tol, { size: 13, align: s.at == null || s.at === 'flat' ? 'right' : 'center', dy: -12, color: c.amber, dx: s.at == null || s.at === 'flat' ? -4 : 0 });
      st.tries.forEach((q) => D.curve(g, yOf(s, q.c, q.y0), { x0: 0, x1: g.xmax, color: c.muted, width: 1.5, dash: [4, 4], alpha: 0.7 }));
      if (st.shot) {
        const p = sweep.st.on ? sweep.st.p : 1;
        D.curve(g, yOf(s, st.shot.c, st.shot.y0), { x0: 0, x1: Math.max(0.01, g.xmax * p), color: c.primary, width: 3.5 });
        if (!sweep.st.on) {
          const kk = kOf(s), ss = st.shot.c / kk;
          g.line(0, ss, g.xmax, ss, { color: c.teal, width: 1.2, dash: [3, 5] });
        }
      }
      g.dot(0, s.y0 == null ? st.y0 : s.y0, { r: 6, color: c.accent });
      conf.draw(g);
    };
    game.setStage(0);
  }

  /* ==========================================================
     確認問題の答えのグラフ
     ========================================================== */
  function initQuizFigs() {
    document.querySelectorAll('#check canvas[data-q]').forEach(function (cv) {
      const plot = new Plot(cv, { xmin: -0.6, xmax: 10.5, ymin: -0.5, ymax: 6, height: (w) => clamp(w * 0.6, 180, 280) });
      plot.draw = function (g) {
        const c = g.c, f = (t) => 5 * (1 - E(-t / 2));
        g.grid({ step: 1, xlabel: 't\\ (秒)', ylabel: 'V\\ (\\mathrm{V})' });
        g.line(g.xmin, 5, g.xmax, 5, { color: c.teal, width: 1.5, dash: [6, 5] });
        D.curve(g, f, { x0: 0, x1: g.xmax, color: c.primary, width: 3 });
        g.dot(2, f(2), { r: 5, color: c.primary });
        g.tex('(2,\\ 3.16)', 2, f(2), { size: 13, align: 'left', dx: 8, dy: 12, color: c.primary });
        g.dot(4.61, 4.5, { r: 5, color: c.amber });
        g.tex('(4.61,\\ 4.5)', 4.61, 4.5, { size: 13, align: 'left', dx: 8, dy: 14, color: c.amber });
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initFamily, 'w-family'],
    [initDripAnim, 'w-drip-anim'],
    [initApps, 'w-apps'],
    [initSaving, 'w-saving'],
    [initGameDrip, 'w-game-drip'],
    [initQuizFigs, 'check'],
  ]);
})();
