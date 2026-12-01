/* 第5章 5.1節 足し合わせと面積：区分求積 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff), integral/js/int-common.js (Int)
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

  // 1本の長方形を強調し、幅（下）と高さ（右）を矢印と TeX で示す
  function markRect(g, x0, x1, h, wTex, hTex) {
    const c = g.c, ctx = g.ctx, px0 = g.X(x0), px1 = g.X(x1), py0 = g.Y(0), py1 = g.Y(h);
    ctx.save(); ctx.strokeStyle = c.accent; ctx.lineWidth = 3;
    ctx.strokeRect(Math.min(px0, px1), Math.min(py0, py1), Math.abs(px1 - px0), Math.abs(py1 - py0)); ctx.restore();
    const yb = py0 + 22;
    ctx.save(); ctx.strokeStyle = c.accent; ctx.fillStyle = c.accent; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(px0, py0 + 4); ctx.lineTo(px0, yb + 5); ctx.moveTo(px1, py0 + 4); ctx.lineTo(px1, yb + 5);
    ctx.moveTo(px0, yb); ctx.lineTo(px1, yb); ctx.stroke();
    [[px0, 1], [px1, -1]].forEach(function (q) { ctx.beginPath(); ctx.moveTo(q[0], yb); ctx.lineTo(q[0] + 6 * q[1], yb - 4); ctx.lineTo(q[0] + 6 * q[1], yb + 4); ctx.closePath(); ctx.fill(); });
    ctx.restore();
    g.texPx(wTex, (px0 + px1) / 2, yb + 4, { align: 'center', valign: 'top', size: 14, color: c.accent });
    if (Math.abs(py1 - py0) > 14) g.texPx(hTex, px1 + 6, (py0 + py1) / 2, { align: 'left', size: 14, color: c.accent });
  }

  /* ==========================================================
     5.1(1) 速度のグラフを長方形で埋める
     ========================================================== */
  function initRiemann() {
    const root = $id('w-riemann');
    const FNS = [
      { tex: '\\text{落下 }v=10t', f: (t) => 10 * t, a: 0, b: 3, exact: 45, view: { xmin: -0.35, xmax: 3.4, ymin: -9, ymax: 34 }, sy: 5, lab: 'v=10t',
        note: '落下：三角形の面積 $\\frac12\\times3\\times30=45$。4.1節の $x(3)=5\\times3^2=45$ m と同じ。' },
      { tex: '\\text{一定 }v=8', f: () => 8, a: 0, b: 3, exact: 24, view: { xmin: -0.35, xmax: 3.4, ymin: -3, ymax: 10.5 }, sy: 2, lab: 'v=8',
        note: '速さが一定なら、長方形1本でもぴったり $8\\times3=24$ m。' },
      { tex: '\\text{電車 }', f: (t) => (t < 2 ? 6 * t : t < 6 ? 12 : t < 9 ? 12 - 4 * (t - 6) : 0), a: 0, b: 9, exact: 12 + 48 + 18, view: { xmin: -0.8, xmax: 9.8, ymin: -4.2, ymax: 15 }, sy: 2, lab: '',
        note: '電車：加速（三角形 $12$）＋一定（長方形 $48$）＋減速（三角形 $18$）＝ $78$ m。' },
      { tex: '\\text{投げ上げ }v=10-10t', f: (t) => 10 - 10 * t, a: 0, b: 2, exact: 0, view: { xmin: -0.3, xmax: 2.3, ymin: -12, ymax: 12 }, sy: 5, lab: 'v=10-10t',
        note: '投げ上げ：上った $5$ m（青）と下りた $-5$ m（赤）で、合計 $0$。2 秒後に投げた位置へ戻る。' },
      { tex: '\\text{波 }v=2+\\sin t', f: (t) => 2 + Math.sin(t), a: 0, b: 6, exact: 12 + 1 - Math.cos(6), view: { xmin: -0.5, xmax: 6.6, ymin: -1.3, ymax: 3.6 }, sy: 1, lab: 'v=2+\\sin t',
        note: '速さが波のように変わる動き。面積は図形の公式では出せないが、長方形の和の行き先として決まる（式は 5.2節以降で）。' },
    ];
    const MODES = [{ tex: '\\text{左端}', m: 'left' }, { tex: '\\text{右端}', m: 'right' }, { tex: '\\text{中点}', m: 'mid' }];
    const st = { k: 0, n: 6, mode: 'left', play: false };
    const F = () => FNS[st.k];
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.8, 0.5] }, F().view));
    const ctl = root.querySelector('.controls');
    const sn = slider(ctl, { tex: '\\red{n}', min: 1, max: 200, step: 1, value: st.n, color: 'accent', aria: '長方形の本数 n' });
    sn.on((v) => { stop(); st.n = v; update(); });
    chipRow(R(root, 'fns'), FNS, 0, (it, i) => { st.k = i; plot.setView(F().view); update(); });
    chipRow(R(root, 'modes'), MODES, 0, (it) => { st.mode = it.m; update(); });
    const bP = R(root, 'play');
    const show = () => { bP.textContent = st.play ? '⏸ 止める' : '▶ 細かくしていく'; };
    const stop = () => { if (st.play) { st.play = false; show(); } };
    let acc = 0;
    const anim = L.animate(root, function (dt) {
      if (!st.play) return false;
      acc += dt;
      if (acc > 0.35) { acc = 0; st.n = st.n < 10 ? st.n + 1 : st.n < 40 ? st.n + 5 : st.n + 40; if (st.n >= 200) { st.n = 200; st.play = false; show(); } update(); }
      return st.play;
    });
    bP.addEventListener('click', () => { st.play = !st.play; if (st.play && st.n >= 200) st.n = 1; show(); if (st.play) anim.kick(); });
    show();
    function update() {
      const f = F(), n = st.n, dt = (f.b - f.a) / n, s = I.sum(f.f, f.a, f.b, n, st.mode);
      sn.set(n);
      tex(root, 'one', '\\text{幅 }\\red{\\Delta t}=\\dfrac{' + fm(f.b - f.a, 2) + '}{' + n + '}=' + fm(dt, 4) + ',\\ \\ \\text{面積}=\\text{高さ}\\times\\red{\\Delta t}');
      tex(root, 'sum', '\\red{' + fm(s, 4) + '}\\ \\text{m}\\quad(n=' + n + ')');
      tex(root, 'exact', fm(f.exact, 4) + '\\ \\text{m}\\quad(\\text{差 }' + fm(Math.abs(s - f.exact), 4) + ')');
      setHTML(R(root, 'how'), f.note + (n < 30 ? '　$n$ を大きくすると、長方形の和が本当の面積に近づきます。' : ''));
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, f = F();
      g.grid({ step: f.b > 4 ? 1 : 0.5, stepY: f.sy, xlabel: 't\\ (秒)', ylabel: 'v\\ (\\mathrm{m}/秒)' });
      I.fill(g, f.f, f.a, f.b, { alpha: 0.18 });
      I.rects(g, f.f, f.a, f.b, st.n, st.mode, { dots: true });
      D.curve(g, f.f, { x0: f.a, x1: f.b, color: c.primary, width: 3 });
      if (st.n <= 40) {
        const n = st.n, dt = (f.b - f.a) / n, k = Math.min(n - 1, Math.floor(n * 0.6));
        const x0 = f.a + k * dt, x1 = x0 + dt, xs = st.mode === 'right' ? x1 : st.mode === 'mid' ? x0 + dt / 2 : x0, h = f.f(xs);
        const L = f.b - f.a;
        markRect(g, x0, x1, h, '\\Delta t=\\dfrac{' + num(L, 2) + '}{' + n + '}', 'v=' + fm(h, 2));
      }
      if (f.lab) g.tex(f.lab, f.b, f.f(f.b), { color: c.primary, size: 15, align: 'right', dx: -8, dy: f.f(f.b) > 0 ? -16 : 16 });
    };
    update();
  }

  /* ==========================================================
     5.1(1) 縦 8・横 3 の長方形 と、n=3 の左端・右端
     ========================================================== */
  function initRect() {
    const root = $id('w-rect');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.45, xmax: 4.3, ymin: -1.4, ymax: 10.5, ratio: [0.62, 0.34] });
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ step: 1, stepY: 2, xlabel: 't\\ (秒)', ylabel: 'v\\ (\\mathrm{m}/秒)' });
      I.fill(g, () => 8, 0, 3, { alpha: 0.25 });
      g.line(0, 8, 3, 8, { color: c.primary, width: 3 });
      g.line(3, 0, 3, 8, { color: c.primary, width: 1.5, dash: [4, 4] });
      g.tex('v=8', 3, 8, { color: c.primary, size: 15, align: 'left', dx: 8, dy: -2 });
      g.tex('\\text{面積}=8\\times3=24', 1.5, 4, { color: c.primary, size: 16, align: 'center' });
      g.tex('\\text{縦 }8', 0, 6, { color: c.text, size: 13, align: 'left', dx: 6 });
      g.tex('\\text{横 }3', 1.5, 0, { color: c.text, size: 13, align: 'center', valign: 'top', dy: 6 });
    };
    plot.invalidate();
  }
  function initFall3() {
    const root = $id('w-fall3');
    const f = (t) => 10 * t;
    root.querySelectorAll('canvas').forEach(function (cv, i) {
      const mode = i ? 'right' : 'left';
      const plot = new Plot(cv, { xmin: -0.4, xmax: 3.4, ymin: -3, ymax: 39, ratio: [0.62, 0.62] });
      plot.draw = function (g) {
        const c = g.c;
        g.grid({ step: 1, stepY: 10, xlabel: 't', ylabel: 'v' });
        I.fill(g, f, 0, 3, { alpha: 0.15 });
        I.rects(g, f, 0, 3, 3, mode, { dots: true, alpha: 0.22 });
        D.curve(g, f, { x0: 0, x1: 3, color: c.primary, width: 3 });
        for (let k = 0; k < 3; k++) {
          const h = f(mode === 'right' ? k + 1 : k);
          if (h > 0) g.tex(String(h), k + 0.5, h / 2, { color: c.accent, size: 14, align: 'center' });
        }
      };
      plot.invalidate();
    });
  }

  /* ==========================================================
     5.1(2) 放物線 y = x² の下の面積
     ========================================================== */
  function initPara() {
    const root = $id('w-para');
    const f = (x) => x * x;
    const st = { n: 5, k: 3 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.12, xmax: 1.25, ymin: -0.33, ymax: 1.1, ratio: [0.85, 0.55] });
    const sn = slider(root.querySelector('.controls'), { tex: '\\red{n}', min: 1, max: 100, step: 1, value: st.n, color: 'accent', aria: '長方形の本数 n' });
    const sk = slider(root.querySelector('.controls'), { tex: '\\red{k}', min: 1, max: st.n, step: 1, value: st.k, color: 'accent', aria: '何番目の長方形か k' });
    sn.on((v) => { st.n = v; sk.input.max = v; st.k = Math.min(st.k, v); sk.set(st.k); update(); });
    sk.on((v) => { st.k = v; update(); });
    function update() {
      const n = st.n, s = (n + 1) * (2 * n + 1) / (6 * n * n), k = st.k;
      tex(root, 'kth', '\\text{幅 }\\dfrac1{' + n + '}\\times\\text{高さ }\\left(\\dfrac{' + k + '}{' + n + '}\\right)^2=' + fm(Math.pow(k / n, 2) / n, 5));
      tex(root, 'sum', 'S_{' + n + '}=\\dfrac16\\left(1+\\dfrac1{' + n + '}\\right)\\left(2+\\dfrac1{' + n + '}\\right)=\\red{' + fm(s, 5) + '}');
      tex(root, 'exact', '\\dfrac13=0.33333\\cdots');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c;
      g.grid({ step: 0.25, xlabel: 'x', ylabel: 'y' });
      g.line(0, 1, 1, 1, { color: c.muted, width: 1, dash: [4, 4] });
      g.line(1, 0, 1, 1, { color: c.muted, width: 1, dash: [4, 4] });
      I.fill(g, f, 0, 1, { alpha: 0.18 });
      I.rects(g, f, 0, 1, st.n, 'right', { dots: true });
      D.curve(g, f, { x0: -0.1, x1: 1.05, color: c.primary, width: 3 });
      if (st.n <= 40) {
        const n = st.n, k = st.k;
        markRect(g, (k - 1) / n, k / n, (k / n) * (k / n), '\\dfrac1{' + n + '}', '\\left(\\dfrac{' + k + '}{' + n + '}\\right)^2');
      }
      g.tex('y=x^2', 1, 1, { color: c.primary, size: 15, align: 'right', dx: -10, dy: -14 });
    };
    update();
  }

  /* ==========================================================
     5.1(4) チャレンジ：電車をぴったり止めろ
       一定の速さ V で走り、時刻 tb からブレーキ、T 秒で止まる。
       進む距離 = V·tb + V·T/2（速度のグラフの台形の面積）
     ========================================================== */
  const TRAIN = [
    { name: 'ブレーキの時刻', V: 10, T: 5, D: 45, ask: 'tb', min: 0, max: 5, step: 0.1, x0: 0.5, ans: 2,
      text: '秒速 $10$ m で走る電車。ブレーキをかけると $5$ 秒で止まります。停止位置は $45$ m 先。走り始めて<b>何秒後</b>にブレーキをかける？',
      hint: 'ブレーキ中に進む距離は三角形の面積 $\\frac12\\times5\\times10=25$ m。残りの $45-25=20$ m を秒速 $10$ m で走る時間は？',
      answer: '<b>$t_b=2$ 秒</b>。台形の面積 $10\\times t_b+\\dfrac12\\times5\\times10=45$ より $10t_b=20$、$t_b=2$。' },
    { name: '速い電車', V: 20, T: 5, D: 110, ask: 'tb', min: 0, max: 6, step: 0.1, x0: 1, ans: 3,
      text: '秒速 $20$ m（時速 $72$ km）の電車。ブレーキをかけると $5$ 秒で止まります。停止位置は $110$ m 先。何秒後にブレーキ？',
      hint: 'ブレーキ中の距離は $\\frac12\\times5\\times20=50$ m。',
      answer: '<b>$t_b=3$ 秒</b>。$20t_b+\\dfrac12\\times5\\times20=110$ より $20t_b=60$。' },
    { name: 'ブレーキの強さ', V: 12, tb: 0, D: 36, ask: 'T', min: 1, max: 12, step: 0.5, x0: 3, ans: 6,
      text: '秒速 $12$ m の電車が、<b>いますぐ</b>ブレーキをかけて $36$ m 先に止まりたい。止まるまでに<b>何秒</b>かかるブレーキにする？',
      hint: '速度のグラフは三角形。面積 $\\frac12\\times T\\times12=36$。',
      answer: '<b>$T=6$ 秒</b>。$\\dfrac12\\times T\\times12=6T=36$ より $T=6$（毎秒 $2$ m ずつ減速）。' },
    { name: '2秒後にブレーキ', V: 20, tb: 2, D: 90, ask: 'T', min: 1, max: 10, step: 0.5, x0: 2, ans: 5,
      text: '秒速 $20$ m の電車が、$2$ 秒後にブレーキをかけて $90$ m 先に止まりたい。止まるまでに何秒かかるブレーキにする？',
      hint: 'ブレーキまでに $20\\times2=40$ m 進む。残り $50$ m が三角形の面積。',
      answer: '<b>$T=5$ 秒</b>。$40+\\dfrac12\\times T\\times20=90$ より $10T=50$。' },
    { name: '端数あり', V: 16, T: 8, D: 100, ask: 'tb', min: 0, max: 5, step: 0.05, x0: 1, ans: 2.25,
      text: '秒速 $16$ m の電車。ブレーキをかけると $8$ 秒で止まります。停止位置は $100$ m 先。何秒後にブレーキ？（$0.05$ 秒きざみ）',
      hint: 'ブレーキ中の距離は $\\frac12\\times8\\times16=64$ m。',
      answer: '<b>$t_b=2.25$ 秒</b>。$16t_b+64=100$ より $t_b=\\dfrac{36}{16}=2.25$。' },
  ];
  function initGameTrain() {
    const root = $id('w-game-train');
    const cvs = root.querySelectorAll('canvas');
    const pTrack = new Plot(cvs[0], { xmin: -8, xmax: 130, ymin: -1, ymax: 2, ratio: [0.3, 0.16] });
    const pV = new Plot(cvs[1], { xmin: -0.6, xmax: 12, ymin: -3, ymax: 24, ratio: [0.62, 0.36] });
    const st = { x: 1, run: false, t: 0, tries: [] };
    let game = null;
    const S = () => TRAIN[game ? game.k : 0];
    const P = () => { const s = S(); return s.ask === 'tb' ? { tb: st.x, T: s.T } : { tb: s.tb, T: st.x }; };
    const dist = (p) => S().V * p.tb + S().V * p.T / 2;
    const vAt = (t, p) => { const V = S().V; return t < p.tb ? V : t < p.tb + p.T ? V * (1 - (t - p.tb) / p.T) : 0; };
    const xAt = (t, p) => I.integrate((u) => vAt(u, p), 0, t, 400);
    const ctl = root.querySelector('.controls');
    const sx = slider(ctl, { tex: 't_b', min: 0, max: 5, step: 0.1, value: 1, color: 'accent', aria: '決める値', fmt: (v) => num(v, 2) + ' 秒' });
    sx.on((v) => { if (game.done || st.run) return; st.x = v; game.formula(); pV.invalidate(); });
    const B = L.game.gameButtons(ctl, '▶ 運転する');
    const conf = L.game.Confetti(root, pTrack);
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      const p = P(), end = p.tb + p.T;
      st.t = Math.min(end, st.t + dt * Math.max(1.5, end / 3.5));
      pTrack.invalidate(); pV.invalidate();
      if (st.t >= end) { st.run = false; judge(); return false; }
      return true;
    });
    game = L.game.GameShell(root, { key: '5-1:game', stages: TRAIN, idle: 'スライダーで決めて「▶ 運転する」を押そう',
      formula: function () {
        const s = S(), p = P(), last = st.tries[st.tries.length - 1];
        return '\\begin{aligned}&\\text{秒速 }' + s.V + '\\text{ m}\\ \\ t_b=' + num(p.tb, 2) + ',\\ T=' + num(p.T, 2) + '\\\\&\\text{止まる位置}=' +
          (last ? fm(last.d, 2) + '\\ \\text{m}' : '?') + '\\quad(\\text{停止位置 }' + s.D + '\\ \\text{m})\\end{aligned}';
      },
      onStage(k, s) {
        st.tries = []; st.x = s.x0; st.run = false; st.t = 0;
        sx.input.min = s.min; sx.input.max = s.max; sx.input.step = s.step; sx.input.disabled = false; sx.set(s.x0);
        setTex(sx.row.querySelector('.ctrl-label'), s.ask === 'tb' ? '\\red{t_b}' : '\\red{T}');
        pTrack.setView({ xmin: -s.D * 0.08, xmax: s.D * 1.3, ymin: -1, ymax: 2 });
        pV.setView({ xmin: -0.6, xmax: Math.max(10, s.ask === 'tb' ? s.max + s.T : s.tb + s.max) + 0.6, ymin: -s.V * 0.15, ymax: s.V * 1.25 });
        B.bMain.disabled = false; B.bNext.hidden = true;
        typeset(R(root, 'mission'));
        pTrack.invalidate(); pV.invalidate();
      } });
    function judge() {
      const s = S(), p = P(), d = dist(p), diff = d - s.D, hit = Math.abs(diff) <= 1 + 1e-9;
      game.used++; game.renderThrows();
      st.tries.push({ d, hit });
      if (hit) {
        const n = 4 - game.used; game.award(n); game.done = true; sx.input.disabled = true;
        game.result('🎉 ぴったり停車！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）　止まった位置 $' + fm(d, 2) + '$ m', 'hit');
        B.bMain.disabled = true; B.bNext.hidden = game.k >= TRAIN.length - 1;
        conf.fire(pTrack.X(s.D), pTrack.h / 2);
      } else {
        let msg = '✗ ' + (diff > 0 ? '行き過ぎ' : '手前で止まった') + '：止まった位置は $' + fm(d, 2) + '$ m（停止位置との差 $' + fm(Math.abs(diff), 2) + '$ m）。速度のグラフの面積を計算し直そう。';
        if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; sx.input.disabled = true; }
        game.result(msg, 'miss');
      }
      game.formula();
      pTrack.invalidate(); pV.invalidate();
    }
    B.bMain.addEventListener('click', function () {
      if (game.done || st.run || game.used >= 3) return;
      st.run = true; st.t = 0; anim.kick();
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, TRAIN.length - 1)));
    pTrack.draw = function (g) {
      const c = g.c, ctx = g.ctx, s = S(), p = P();
      g.line(g.xmin, 0, g.xmax, 0, { color: c.axis, width: 3 });
      for (let x = 0; x <= g.xmax; x += s.D > 60 ? 20 : 10) {
        g.line(x, -0.15, x, 0.15, { color: c.muted, width: 1 });
        g.texPx(String(x), g.X(x), g.Y(-0.25), { align: 'center', valign: 'top', size: 11, color: c.muted });
      }
      // ホーム
      ctx.save(); ctx.fillStyle = c.muted; ctx.globalAlpha = 0.25;
      ctx.fillRect(g.X(s.D - s.D * 0.35), g.Y(1.2), g.X(s.D) - g.X(s.D - s.D * 0.35), g.Y(0.15) - g.Y(1.2)); ctx.restore();
      g.line(s.D, -0.4, s.D, 1.6, { color: c.teal, width: 2.5 });
      g.texPx('\\teal{\\text{停止位置 }' + s.D + '\\text{ m}}', g.X(s.D) + 4, g.Y(1.6), { align: 'left', valign: 'top', size: 12 });
      st.tries.forEach((t) => g.line(t.d, -0.3, t.d, 0.9, { color: t.hit ? c.teal : c.accent, width: 1.5, dash: [3, 3] }));
      // 電車（先頭が位置 x）
      const x = st.run || st.tries.length ? xAt(st.run ? st.t : p.tb + p.T, p) : 0;
      const w = Math.max(18, g.X(s.D * 0.22) - g.X(0)), px = g.X(x);
      ctx.save(); ctx.fillStyle = c.primary;
      ctx.fillRect(px - w, g.Y(0.95), w - 3, g.Y(0.12) - g.Y(0.95));
      ctx.fillStyle = c.bg; for (let i = 1; i <= 3; i++) ctx.fillRect(px - w + i * w / 4 - 4, g.Y(0.8), 7, 6);
      ctx.restore();
      conf.draw(g);
    };
    pV.draw = function (g) {
      const c = g.c, s = S(), p = P(), f = (t) => vAt(t, p), end = p.tb + p.T;
      g.grid({ step: 1, stepY: s.V >= 15 ? 5 : 2, xlabel: 't\\ (秒)', ylabel: 'v' });
      const upto = st.run ? st.t : end;
      I.fill(g, f, 0, upto, { alpha: 0.25 });
      D.curve(g, f, { x0: 0, x1: end + 0.5, color: c.primary, width: 3 });
      g.line(p.tb, 0, p.tb, s.V, { color: c.accent, width: 1.2, dash: [4, 4] });
      g.tex('t_b', p.tb, 0, { color: c.accent, size: 13, align: 'center', valign: 'top', dy: 6, avoid: true });
      if (st.tries.length && !st.run) g.texPx('\\text{面積}=' + fm(st.tries[st.tries.length - 1].d, 2) + '\\text{ m}', g.w - 8, 8, { align: 'right', valign: 'top', size: 13, color: c.primary });
    };
    game.setStage(0);
  }

  /* ==========================================================
     確認問題の答えのグラフ
     ========================================================== */
  function initQuizFigs() {
    document.querySelectorAll('#check canvas[data-q]').forEach(function (cv) {
      const q = cv.dataset.q;
      const V = q === '2' ? { xmin: -1.5, xmax: 20, ymin: -3, ymax: 25 } : { xmin: -0.5, xmax: 4.5, ymin: -5, ymax: 5 };
      const plot = new Plot(cv, Object.assign({ height: (w) => clamp(w * 0.55, 170, 260) }, V));
      plot.draw = function (g) {
        const c = g.c;
        if (q === '2') {
          const f = (t) => (t < 10 ? 20 : t < 18 ? 20 - 2.5 * (t - 10) : 0);
          g.grid({ step: 2, stepY: 5, xlabel: 't', ylabel: 'v' });
          I.fill(g, f, 0, 18, { alpha: 0.22 });
          D.curve(g, f, { x0: 0, x1: 19.5, color: c.primary, width: 3 });
          g.texPx('\\text{面積}=280', g.X(9), g.Y(9), { align: 'center', size: 14, color: c.primary });
        } else {
          const f = (t) => 4 - 2 * t;
          g.grid({ step: 1, stepY: 1, xlabel: 't', ylabel: 'v' });
          I.fill(g, f, 0, 4, { alpha: 0.25 });
          D.curve(g, f, { x0: 0, x1: 4, color: c.primary, width: 3 });
          g.tex('+4', 0.7, 1.2, { color: c.primary, size: 14, align: 'center' });
          g.tex('-4', 3.3, -1.2, { color: c.accent, size: 14, align: 'center' });
        }
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initRect, 'w-rect'],
    [initFall3, 'w-fall3'],
    [initRiemann, 'w-riemann'],
    [initPara, 'w-para'],
    [initGameTrain, 'w-game-train'],
    [initQuizFigs, 'check'],
  ]);
})();
