/* 第6章 6.10節 数値解法 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff), ode/js/ode-common.js (Ode)
 * 色: 本当の解 = 青、オイラー法 = 赤、ホイン法 = オレンジ(violet)、ルンゲ＝クッタ法 = 青(濃)・緑、傾きの場 = 緑
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff, O = window.Ode;
  const { num, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 2 : d);
  function setHTML(node, h) { if (node._v === h) return; node._v = h; node.innerHTML = h; typeset(node); }
  const METH = ['オイラー法', 'ホイン法', 'ルンゲ＝クッタ法'];
  const EVALS = [1, 2, 4];

  // スカラーの y'=f(t,y) を方法 m で n 歩。[[t,y], …]
  function solve1(m, f, t0, y0, h, n) {
    const out = [[t0, y0]]; let t = t0, y = y0;
    for (let i = 0; i < n; i++) {
      if (m === 0) y += h * f(t, y);
      else if (m === 1) { const k1 = f(t, y), k2 = f(t + h, y + h * k1); y += h / 2 * (k1 + k2); }
      else { const k1 = f(t, y), k2 = f(t + h / 2, y + h / 2 * k1), k3 = f(t + h / 2, y + h / 2 * k2), k4 = f(t + h, y + h * k3); y += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); }
      t += h; out.push([t, y]);
    }
    return out;
  }
  // ベクトル（配列）の s'=F(s) を方法 m で1歩
  const addv = (a, b, k) => a.map((v, i) => v + k * b[i]);
  function stepV(m, F, s, h) {
    if (m === 0) return addv(s, F(s), h);
    if (m === 1) { const k1 = F(s), k2 = F(addv(s, k1, h)); return s.map((v, i) => v + h / 2 * (k1[i] + k2[i])); }
    const k1 = F(s), k2 = F(addv(s, k1, h / 2)), k3 = F(addv(s, k2, h / 2)), k4 = F(addv(s, k3, h));
    return s.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }

  /* ==========================================================
     6.10(1) 傾きの場と解の曲線
     ========================================================== */
  const EQS = [
    { f: (t, y) => t, view: { xmin: -3, xmax: 3, ymin: -2, ymax: 4 }, seeds: [[0, 0], [0, 1.5], [0, -1.5]],
      how: '傾きは $t$ だけで決まるので、縦に並んだ線はみな同じ向き。解は $y=\\dfrac{t^2}2+C$ の放物線で、上下にずらした形。' },
    { f: (t, y) => y, view: { xmin: -3, xmax: 3, ymin: -4, ymax: 4 }, seeds: [[0, 1], [0, 0.3], [0, -0.5]],
      how: '傾きは $y$ だけで決まるので、横に並んだ線はみな同じ向き。$y&gt;0$ では右へ行くほど急に増え、$y&lt;0$ では急に減る（$y=Ce^t$。6.2節）。$y=0$ もまた解。' },
    { f: (t, y) => t - y, view: { xmin: -2, xmax: 4, ymin: -3, ymax: 4 }, seeds: [[-2, 3], [-2, -2], [0, 2]],
      how: '直線 $y=t$ の上で傾き $0$。どこから始めた解も、緑の点線 $y=t-1$ に近づく（$y=t-1+Ce^{-t}$。6.3節）。' },
    { f: (t, y) => y * (1 - y), view: { xmin: -3, xmax: 5, ymin: -0.8, ymax: 1.8 }, seeds: [[-3, 0.05], [0, 1.6], [-1, 0.5]],
      how: 'ロジスティック方程式（6.4節、$r=1,\\ K=1$）。$0\\lt y\\lt 1$ の解は S 字カーブで $y=1$ に近づき、$y&gt;1$ の解は上から $y=1$ に近づく。$y=0$ と $y=1$ は平衡点（傾き $0$ の横線）。' },
  ];
  function initField() {
    const root = $id('w-field');
    const st = { k: 0, seeds: [] };
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.85, 0.55] }, EQS[0].view));
    const E = () => EQS[st.k];
    root.querySelector('canvas').addEventListener('pointerdown', function (e) {
      const r = e.currentTarget.getBoundingClientRect();
      st.seeds.push([plot.ix(e.clientX - r.left), plot.iy(e.clientY - r.top)]); if (st.seeds.length > 8) st.seeds.shift();
      plot.invalidate();
    });
    root.querySelectorAll('[data-e]').forEach((b) => b.addEventListener('click', () => setEq(+b.dataset.e)));
    R(root, 'clear').addEventListener('click', () => { st.seeds = []; plot.invalidate(); });
    function setEq(k) {
      st.k = k; st.seeds = E().seeds.slice();
      root.querySelectorAll('[data-e]').forEach((b) => b.classList.toggle('primary', +b.dataset.e === k));
      plot.setView(E().view);
      setHTML(R(root, 'how'), E().how);
    }
    plot.draw = function (g) {
      const c = g.c, e = E();
      g.grid({ step: 1, stepY: g.ymax - g.ymin > 4 ? 1 : 0.5, xlabel: 't', ylabel: 'y' });
      O.field(g, e.f, { step: 28, color: c.teal, alpha: 0.6 });
      if (st.k === 2) g.line(g.xmin, g.xmin - 1, g.xmax, g.xmax - 1, { color: c.teal, width: 2, dash: [6, 4] });
      st.seeds.forEach(function (s) {
        O.path(g, O.through(g, e.f, s[0], s[1]), { color: c.primary, width: 2.5 });
        g.dot(s[0], s[1], { r: 5, color: c.accent });
      });
    };
    setEq(0);
  }

  /* ==========================================================
     6.10(3) 3つの方法を比べる
     ========================================================== */
  function initMethods() {
    const root = $id('w-methods');
    const HS = [0.5, 0.25, 0.2, 0.1, 0.05];
    const st = { i: 0 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.05, xmax: 1.08, ymin: 0.85, ymax: 2.9, ratio: [0.8, 0.5] });
    const ctl = root.querySelector('.controls');
    const sh = slider(ctl, { tex: 'h', min: 0, max: HS.length - 1, step: 1, value: st.i, color: 'accent', aria: '刻み幅 h', fmt: (v) => 'h=' + HS[v] + '（' + Math.round(1 / HS[v]) + ' 歩）' });
    sh.on((v) => { st.i = v; update(); });
    const f = (t, y) => y, cols = ['accent', 'violet', 'primary'];
    let sols = [];
    function update() {
      const h = HS[st.i], n = Math.round(1 / h);
      sols = [0, 1, 2].map((m) => solve1(m, f, 0, 1, h, n));
      tex(root, 'ex', 'e\\approx2.718282');
      sols.forEach(function (s, m) {
        const y = s[s.length - 1][1];
        tex(root, 'm' + m, '\\' + ['red', 'violet', 'blue'][m] + '{' + fm(y, 6) + '}\\quad(\\text{誤差 }' + (Math.abs(Math.E - y) < 1e-4 ? (Math.abs(Math.E - y)).toExponential(1).replace(/e-?(\d+)/, (a, b) => '\\times10^{-' + b + '}') : fm(Math.abs(Math.E - y), 4)) + ')');
      });
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ step: 0.1, stepY: 0.25, xlabel: 't', ylabel: 'y' });
      D.curve(g, Math.exp, { x0: 0, x1: 1.05, color: c.muted, width: 5, alpha: 0.35 });
      sols.forEach(function (s, m) {
        g.poly(s, { color: c[cols[m]], width: 2.5 });
        s.forEach((p) => g.dot(p[0], p[1], { r: 4, color: c[cols[m]], stroke: false }));
      });
      g.texPx('\\text{太い灰色}=e^t\\quad\\red{\\text{オイラー}}\\quad\\violet{\\text{ホイン}}\\quad\\blue{\\text{ルンゲ＝クッタ}}', 6, 4, { align: 'left', valign: 'top', size: 12 });
    };
    update();
  }

  /* ==========================================================
     6.10(3) 誤差と刻み幅（両対数）
     ========================================================== */
  function initErr() {
    const root = $id('w-err');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -3.3, xmax: -0.1, ymin: -16, ymax: 0.5, ratio: [0.75, 0.45] });
    const f = (t, y) => y;
    const data = [0, 1, 2].map(function (m) {
      const pts = [];
      for (let e = 0.3; e <= 3; e += 0.1) {
        const n = Math.round(Math.pow(10, e)), h = 1 / n, s = solve1(m, f, 0, 1, h, n), err = Math.abs(s[n][1] - Math.E);
        if (err > 0) pts.push([Math.log10(h), Math.log10(err)]);
      }
      return pts;
    });
    plot.draw = function (g) {
      const c = g.c, ctx = g.ctx;
      g.grid({ step: 1, stepY: 2, labels: false, axes: false });
      for (let k = -3; k <= -1; k++) g.tex('10^{' + k + '}', k, g.ymin, { size: 12, align: 'center', dy: -10, color: c.muted });
      for (let k = -14; k <= 0; k += 2) g.tex('10^{' + k + '}', g.xmin, k, { size: 12, align: 'left', dx: 4, color: c.muted });
      g.texPx('h', g.w - 8, g.h - 22, { align: 'right', valign: 'bottom', size: 14, color: c.muted });
      g.texPx('\\text{誤差}', g.X(-3.0), 4, { align: 'left', valign: 'top', size: 13, color: c.muted });
      ['accent', 'violet', 'primary'].forEach((col, m) => {
        g.poly(data[m], { color: c[col], width: 3 });
        data[m].forEach((p) => g.dot(p[0], p[1], { r: 3, color: c[col], stroke: false }));
      });
      g.tex('\\red{\\text{オイラー（傾き1）}}', -0.9, -0.6, { size: 12, align: 'right', dy: -12 });
      g.tex('\\violet{\\text{ホイン（傾き2）}}', -0.9, -3.4, { size: 12, align: 'right', dy: -12 });
      g.tex('\\blue{\\text{ルンゲ＝クッタ（傾き4）}}', -0.9, -7.6, { size: 12, align: 'right', dy: 10 });
      ctx.save(); ctx.restore();
    };
    plot.invalidate();
  }

  /* ==========================================================
     6.10(4) ばねのシミュレーション
     ========================================================== */
  function initPhys() {
    const root = $id('w-phys');
    const st = { m: 0, h: 0.2, t: 0, run: false, pts: [] }, TM = 30;
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: -3, xmax: 3, yc: 0, equal: true, ratio: [0.85, 0.85] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -1, xmax: TM, ymin: -0.1, ymax: 3, ratio: [0.85, 0.85] });
    const ctl = root.querySelector('.controls');
    const sh = slider(ctl, { tex: 'h', min: 0.05, max: 0.3, step: 0.05, value: st.h, color: 'accent', aria: '刻み幅 h', fmt: (v) => v.toFixed(2) });
    sh.on((v) => { st.h = +v.toFixed(2); reset(); });
    const bP = R(root, 'play');
    root.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', function () {
      st.m = +b.dataset.m; root.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('primary', x === b)); reset();
    }));
    function compute() {
      const h = st.h, n = Math.round(TM / h); let x = 1, v = 0; const out = [[0, x, v]];
      for (let i = 0; i < n; i++) {
        if (st.m === 0) { const x1 = x + h * v; v = v - h * x; x = x1; }
        else if (st.m === 1) { v = v - h * x; x = x + h * v; }
        else { const s = stepV(2, (s) => [s[1], -s[0]], [x, v], h); x = s[0]; v = s[1]; }
        out.push([(i + 1) * h, x, v]);
      }
      st.pts = out;
    }
    function reset() { compute(); st.t = 0; st.run = false; bP.textContent = '▶ 動かす'; update(); }
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.t = Math.min(TM, st.t + dt * 3);
      if (st.t >= TM) { st.run = false; bP.textContent = '▶ 動かす'; }
      update();
      return st.run;
    });
    bP.addEventListener('click', function () { if (st.t >= TM) st.t = 0; st.run = !st.run; bP.textContent = st.run ? '⏸ 止める' : '▶ つづける'; anim.kick(); });
    const cur = () => st.pts[Math.min(st.pts.length - 1, Math.floor(st.t / st.h))];
    function update() {
      const p = cur(), E = 0.5 * (p[1] * p[1] + p[2] * p[2]);
      tex(root, 'E', 'E=\\tfrac12(x^2+v^2)\\approx' + fm(E, 3) + '\\quad(\\text{はじめ }0.5,\\ t=' + fm(p[0], 1) + ')');
      setHTML(R(root, 'how'), ['ふつうのオイラー法。1歩ごとにエネルギーが $(1+h^2)$ 倍になり、らせんを描いて外へ飛び出す。$h$ を小さくしても、時間をかければいつか飛び出す。',
        '半陰的オイラー法。速度を先に更新するだけで、エネルギーは $0.5$ のまわりで少し揺れるだけ。何周しても円からはずれない。',
        'ルンゲ＝クッタ法。とても正確（エネルギーはごくわずかずつ減るが、この時間ではほとんど見えない）。1歩の計算は4倍。'][st.m]);
      pic.invalidate(); plot.invalidate();
    }
    pic.draw = function (g) {
      const c = g.c, n = Math.floor(st.t / st.h), pts = [];
      g.grid({ step: 1, xlabel: 'x', ylabel: 'v' });
      const ctx = g.ctx; ctx.save(); ctx.strokeStyle = c.muted; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(g.X(0), g.Y(0), g.pxPerX, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
      for (let i = 0; i <= n && i < st.pts.length; i++) pts.push([st.pts[i][1], st.pts[i][2]]);
      if (pts.length > 1) g.poly(pts, { color: [c.accent, c.teal, c.primary][st.m], width: 2 });
      const p = cur();
      if (Math.abs(p[1]) < 3.2 && Math.abs(p[2]) < 3.2) g.dot(p[1], p[2], { r: 6, color: [c.accent, c.teal, c.primary][st.m] });
      else g.texPx('\\red{\\text{図の外へ飛び出した！}}', g.w / 2, g.h - 6, { align: 'center', valign: 'bottom', size: 14 });
      g.texPx('\\text{相平面（点線が本当の円）}', 6, 4, { align: 'left', valign: 'top', size: 12, color: c.muted });
    };
    plot.draw = function (g) {
      const c = g.c, n = Math.floor(st.t / st.h), pts = [];
      g.grid({ step: 5, stepY: 0.5, xlabel: 't', ylabel: 'E' });
      g.line(0, 0.5, g.xmax, 0.5, { color: c.muted, width: 1.5, dash: [5, 4] });
      for (let i = 0; i <= n && i < st.pts.length; i++) { const q = st.pts[i]; pts.push([q[0], Math.min(3.5, 0.5 * (q[1] * q[1] + q[2] * q[2]))]); }
      if (pts.length > 1) g.poly(pts, { color: [c.accent, c.teal, c.primary][st.m], width: 2.5 });
    };
    reset();
  }

  /* ==========================================================
     6.10(5) チャレンジ：探査機を基地に帰せ
     ========================================================== */
  const ORB = [
    { name: '予算 1000', v0: 1, budget: 1000,
      text: '円の軌道（はじめの速さ 1、1周の時間 $2\\pi$）。予算は <b>1000 回</b>。',
      hint: 'オイラー法で 1000 歩でも、基地から 0.36 もずれる。誤差が $h^2$ や $h^4$ に比例する方法なら？',
      answer: '<b>ホイン法 500 歩</b>（ずれ約 0.0014）や<b>ルンゲ＝クッタ法 250 歩</b>。オイラー法では予算内に届かない。' },
    { name: '予算 200', v0: 1, budget: 200,
      text: '同じ円の軌道を、予算 <b>200 回</b>で。',
      hint: 'ホイン法なら 100 歩、ルンゲ＝クッタ法なら 50 歩まで使える。',
      answer: '<b>ルンゲ＝クッタ法 50 歩</b>（ずれ約 0.0001）。ホイン法 100 歩でもぎりぎり成功（約 0.036）。' },
    { name: '予算 60', v0: 1, budget: 60,
      text: '予算 <b>60 回</b>だけ。',
      hint: 'ホイン法 30 歩だと約 0.43 ずれる。1歩の計算は多くても、ルンゲ＝クッタ法のほうが…？',
      answer: '<b>ルンゲ＝クッタ法 15 歩</b>（ずれ約 0.015）。少ない計算回数なら、精度の高い方法が圧倒的に有利。' },
    { name: '楕円の軌道', v0: 0.8, budget: 100,
      text: 'はじめの速さを <b>0.8</b> に落とした楕円の軌道（惑星に近づくところで速くなる）。予算 <b>100 回</b>。',
      hint: '惑星の近くでは動きが急なので、誤差が大きくなりやすい。',
      answer: '<b>ルンゲ＝クッタ法 25 歩</b>（ずれ約 0.012）。ホイン法 50 歩では約 0.19 ずれる。' },
    { name: '大きな楕円', v0: 1.2, budget: 200,
      text: 'はじめの速さ <b>1.2</b> で、遠くまで行って戻ってくる大きな楕円（1周に約 15）。予算 <b>200 回</b>。',
      hint: '時間が長いぶん誤差がたまる。予算を全部使おう。',
      answer: '<b>ルンゲ＝クッタ法 50 歩</b>（ずれ約 0.008）。ホイン法 100 歩では約 2.3 もずれる。' },
  ];
  const period = (v0) => 2 * Math.PI * Math.pow(1 / (2 - v0 * v0), 1.5);
  const Fo = (s) => { const r3 = Math.pow(s[0] * s[0] + s[1] * s[1], 1.5); return [s[2], s[3], -s[0] / r3, -s[1] / r3]; };
  function orbit(m, n, v0) {
    const T = period(v0), h = T / n; let s = [1, 0, 0, v0]; const pts = [[1, 0]];
    for (let i = 0; i < n; i++) { s = stepV(m, Fo, s, h); if (!isFinite(s[0]) || Math.abs(s[0]) > 50) break; pts.push([s[0], s[1]]); }
    return pts;
  }
  function initGameOrbit() {
    const root = $id('w-game-orbit');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -1.6, xmax: 1.6, yc: 0, equal: true, ratio: [0.85, 0.6] });
    const st = { m: 2, n: 50, shot: null, p: 0, truth: null };
    let game = null;
    const S = () => ORB[game ? game.k : 0];
    const ctl = root.querySelector('.controls');
    const sn = slider(ctl, { tex: '\\text{歩数}', min: 5, max: 1000, step: 1, value: st.n, color: 'primary', aria: '歩数', fmt: (v) => v + ' 歩' });
    sn.on((v) => { st.n = v; game.formula(); });
    root.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', function () {
      st.m = +b.dataset.m; root.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('primary', x === b)); game.formula();
    }));
    const B = L.game.gameButtons(ctl, '✓ 計算する');
    const conf = L.game.Confetti(root, plot);
    const anim = L.animate(root, function (dt) {
      if (!st.shot || st.p >= 1) return false;
      st.p = Math.min(1, st.p + dt / 2);
      plot.invalidate();
      if (st.p >= 1) st.shot.fin();
      return st.p < 1;
    });
    const cost = () => st.n * EVALS[st.m];
    game = L.game.GameShell(root, { key: '6-10:game', stages: ORB, idle: '方法と歩数を決めて「計算する」',
      formula: function () {
        const s = S(), cc = cost();
        return '\\text{計算 }' + st.n + '\\times' + EVALS[st.m] + '=' + (cc > s.budget ? '\\red{' + cc + '}' : cc) + '\\text{ 回}\\ (\\text{予算 }' + s.budget + ')';
      },
      onStage(k, s) {
        st.shot = null; st.p = 0;
        st.truth = orbit(2, 2000, s.v0);
        const a = 1 / (2 - s.v0 * s.v0), far = 2 * a - 1;
        const x0 = Math.min(-far, -1) - 0.4, b = a * Math.sqrt(1 - Math.pow(1 - 1 / a, 2));
        plot.setView({ xmin: x0, xmax: 1.5, yc: s.v0 > 1 ? 0 : 0 });
        void b;
        B.bMain.disabled = false; B.bNext.hidden = true;
        game.formula();
        typeset(R(root, 'mission'));
        plot.invalidate();
      } });
    B.bMain.addEventListener('click', function () {
      if (game.done || (st.shot && st.p < 1)) return;
      const s = S(), cc = cost();
      if (cc > s.budget) { game.result('✗ 計算回数 ' + cc + ' 回は予算（' + s.budget + ' 回）オーバー。歩数を減らそう（回数は使っていません）。', 'miss'); return; }
      const pts = orbit(st.m, st.n, s.v0), e = pts[pts.length - 1], d = pts.length === st.n + 1 ? Math.hypot(e[0] - 1, e[1]) : Infinity;
      game.used++; game.renderThrows();
      st.p = 0;
      st.shot = { pts, m: st.m, fin() {
        if (d <= 0.05) {
          const n = 4 - game.used; game.award(n); game.done = true;
          game.result('🎉 成功！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）　基地とのずれ ' + (d < 0.001 ? d.toExponential(1) : fm(d, 4)) + '（' + METH[st.shot.m] + '・計算 ' + cc + ' 回）', 'hit');
          B.bMain.disabled = true; B.bNext.hidden = game.k >= ORB.length - 1;
          conf.fire(plot.X(1), plot.Y(0));
        } else {
          let msg = '✗ 基地とのずれ ' + (isFinite(d) ? fm(d, 3) : '（遠くへ飛んでいった）') + '（目標 0.05 以内）。';
          if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; }
          game.result(msg, 'miss');
        }
      } };
      anim.kick();
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, ORB.length - 1)));
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ step: 1, labels: false });
      if (st.truth) g.poly(st.truth, { color: c.muted, width: 1.5, dash: [5, 4] });
      const ctx = g.ctx; ctx.save(); ctx.fillStyle = c.amber; ctx.beginPath(); ctx.arc(g.X(0), g.Y(0), 12, 0, 2 * Math.PI); ctx.fill(); ctx.restore();
      g.dot(1, 0, { r: 9, color: c.accent, ring: true });
      g.tex('\\red{\\text{基地}}', 1, 0, { size: 12, align: 'left', dx: 12, dy: -12 });
      if (st.shot) {
        const pts = st.shot.pts, n = Math.max(1, Math.round((pts.length - 1) * st.p)), col = [c.accent, c.violet, c.primary][st.shot.m];
        const sub = pts.slice(0, n + 1).filter((p) => Math.abs(p[0]) < 20 && Math.abs(p[1]) < 20);
        if (sub.length > 1) g.poly(sub, { color: col, width: 2.5 });
        if (pts.length < 120) sub.forEach((p) => g.dot(p[0], p[1], { r: 3, color: col, stroke: false }));
        const e = pts[n]; if (e) g.dot(e[0], e[1], { r: 6, color: col });
      }
      conf.draw(g);
    };
    game.setStage(0);
  }

  D.boot([
    [initField, 'w-field'],
    [initMethods, 'w-methods'],
    [initErr, 'w-err'],
    [initPhys, 'w-phys'],
    [initGameOrbit, 'w-game-orbit'],
  ]);
})();
