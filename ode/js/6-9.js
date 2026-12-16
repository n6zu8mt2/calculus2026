/* 第6章 6.9節 連立微分方程式と相平面 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff)
 * 色: x(t)・S = 青、y(t)（2つめの量）= オレンジ(violet)、I = 赤、R・矢印 = 緑
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff;
  const { num, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 2 : d);
  function setHTML(node, h) { if (node._v === h) return; node._v = h; node.innerHTML = h; typeset(node); }

  // 2つの量 (x,y) の RK4。[[t,x,y], …] を返す
  function rk2d(f, x, y, T, h) {
    const out = [[0, x, y]];
    for (let t = 0; t < T - 1e-9; t += h) {
      const k1 = f(x, y), k2 = f(x + h / 2 * k1[0], y + h / 2 * k1[1]), k3 = f(x + h / 2 * k2[0], y + h / 2 * k2[1]), k4 = f(x + h * k3[0], y + h * k3[1]);
      x += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      if (!isFinite(x) || !isFinite(y)) break;
      out.push([t + h, x, y]);
    }
    return out;
  }
  // 矢印の図（向きだけ。長さはそろえる）
  function field(g, f, step) {
    const ctx = g.ctx, c = g.c, len = step * 0.42;
    ctx.save(); ctx.strokeStyle = ctx.fillStyle = c.teal; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    for (let px = step / 2; px < g.w; px += step) for (let py = step / 2; py < g.h; py += step) {
      const x = g.ix(px), y = g.iy(py), v = f(x, y);
      // 画面の向き（縦は反転）。図の縮尺で向きを出す
      let dx = v[0] * g.pxPerX, dy = -v[1] * g.h / (g.ymax - g.ymin);
      const r = Math.hypot(dx, dy); if (r < 1e-9) continue;
      dx *= len / r; dy *= len / r;
      ctx.beginPath(); ctx.moveTo(px - dx, py - dy); ctx.lineTo(px + dx, py + dy); ctx.stroke();
      const a = Math.atan2(dy, dx), hs = 5;
      ctx.beginPath(); ctx.moveTo(px + dx, py + dy);
      ctx.lineTo(px + dx - hs * Math.cos(a - 0.5), py + dy - hs * Math.sin(a - 0.5));
      ctx.lineTo(px + dx - hs * Math.cos(a + 0.5), py + dy - hs * Math.sin(a + 0.5)); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  /* ==========================================================
     6.9(2) 相平面で見る
     ========================================================== */
  const SYS = [
    { name: '単振動', f: (x, y) => [y, -x], view: { xmin: -2.6, xmax: 2.6, yc: 0, equal: true }, T: 4 * Math.PI, h: 0.01,
      xl: 'x', yl: 'v', eq: "x'=v,\\quad v'=-x", start: [1.5, 0], tg: [-2.6, 2.6],
      how: '矢印は時計回りに回っている。どこから始めても<b>円</b>を回り、もとの点に戻る（エネルギー保存）。時間のグラフは $\\cos$ と $\\sin$ の波。' },
    { name: '減衰振動', f: (x, y) => [y, -x - 0.3 * y], view: { xmin: -2.6, xmax: 2.6, yc: 0, equal: true }, T: 25, h: 0.01,
      xl: 'x', yl: 'v', eq: "x'=v,\\quad v'=-x-0.3v", start: [2, 0], tg: [-2.6, 2.6],
      how: '抵抗でエネルギーが減るので、軌跡は<b>原点（平衡点）に巻きこまれるらせん</b>。時間のグラフは 6.7節の減衰振動。' },
    { name: 'ウサギとキツネ', f: (x, y) => [x - 0.1 * x * y, -0.5 * y + 0.02 * x * y], view: { xmin: -4, xmax: 85, ymin: -2, ymax: 36, equal: false }, T: 30, h: 0.01,
      xl: 'x (ウサギ)', yl: 'y (キツネ)', eq: "x'=x-0.1xy,\\quad y'=-0.5y+0.02xy", start: [40, 10], tg: [0, 120], eq0: [25, 10],
      how: '平衡点 $(25,\\ 10)$（赤い点）のまわりを<b>反時計回り</b>に回る閉じた曲線。右の時間のグラフでは、<b>キツネ（オレンジ）の山がウサギ（青）の山より遅れて</b>来る。' },
  ];
  function initPhase() {
    const root = $id('w-phase');
    const st = { k: 0, trs: [], t: 0 };
    const pic = new Plot(root.querySelector('canvas.pic'), Object.assign({ ratio: [0.85, 0.85] }, SYS[0].view));
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -0.5, xmax: 13, ymin: -2.6, ymax: 2.6, ratio: [0.85, 0.85] });
    const S = () => SYS[st.k];
    const anim = L.animate(root, function (dt) {
      const tr = st.trs[st.trs.length - 1];
      if (!tr || st.t >= S().T) return false;
      st.t = Math.min(S().T, st.t + dt * S().T / 8);
      readout(); pic.invalidate(); plot.invalidate();
      return st.t < S().T;
    });
    function add(x, y) {
      const s = S();
      if (st.k === 2 && (x <= 0.5 || y <= 0.5)) return;
      st.trs.push(rk2d(s.f, x, y, s.T, s.h)); if (st.trs.length > 4) st.trs.shift();
      st.t = 0; anim.kick();
    }
    root.querySelector('canvas.pic').addEventListener('pointerdown', function (e) {
      const r = e.currentTarget.getBoundingClientRect();
      add(pic.ix(e.clientX - r.left), pic.iy(e.clientY - r.top));
    });
    root.querySelectorAll('[data-s]').forEach(function (b) {
      b.addEventListener('click', function () { setSys(+b.dataset.s); });
    });
    R(root, 'clear').addEventListener('click', function () { st.trs = []; st.t = 0; readout(); pic.invalidate(); plot.invalidate(); });
    const at = (tr, t) => tr[Math.min(tr.length - 1, Math.round(t / S().h))];
    function readout() {
      const tr = st.trs[st.trs.length - 1], s = S();
      if (!tr) { tex(root, 'now', '\\text{（図をクリック）}'); return; }
      const p = at(tr, st.t), d = st.k === 2 ? 1 : 2;
      tex(root, 'now', 't=' + fm(p[0], 1) + ',\\quad \\blue{' + (st.k === 2 ? 'x' : 'x') + '=' + fm(p[1], d) + '},\\quad \\violet{' + (st.k === 2 ? 'y' : 'v') + '=' + fm(p[2], d) + '}');
    }
    function setSys(k) {
      st.k = k; st.trs = []; st.t = 0;
      root.querySelectorAll('[data-s]').forEach((b) => b.classList.toggle('primary', +b.dataset.s === k));
      const s = S();
      pic.setView(Object.assign({ yc: 0, ymin: -3, ymax: 3 }, s.view));
      plot.setView({ xmin: -s.T * 0.04, xmax: s.T, ymin: s.tg[0], ymax: k === 2 ? 70 : s.tg[1] });
      tex(root, 'eq', s.eq);
      setHTML(R(root, 'how'), s.how + '　別の点をクリックすると、軌跡を4本まで重ねて比べられる。');
      add(s.start[0], s.start[1]);
      readout();
    }
    pic.draw = function (g) {
      const c = g.c, s = S();
      g.grid({ step: st.k === 2 ? 10 : 1, stepY: st.k === 2 ? 5 : 1, xlabel: s.xl, ylabel: s.yl });
      field(g, s.f, 30);
      if (s.eq0) g.dot(s.eq0[0], s.eq0[1], { r: 6, color: c.accent });
      else g.dot(0, 0, { r: 5, color: c.accent });
      st.trs.forEach(function (tr, i) {
        const last = i === st.trs.length - 1, n = last ? Math.round(st.t / s.h) : tr.length - 1;
        const pts = []; for (let j = 0; j <= n && j < tr.length; j += 2) pts.push([tr[j][1], tr[j][2]]);
        if (pts.length > 1) g.poly(pts, { color: c.primary, width: last ? 3 : 2, alpha: last ? 1 : 0.4 });
        g.dot(tr[0][1], tr[0][2], { r: 4, color: c.primary });
        if (last) { const p = at(tr, st.t); g.dot(p[1], p[2], { r: 6, color: c.primary }); }
      });
    };
    plot.draw = function (g) {
      const c = g.c, s = S(), tr = st.trs[st.trs.length - 1];
      g.grid({ step: st.k === 2 ? 5 : st.k === 1 ? 5 : 2, stepY: st.k === 2 ? 10 : 1, xlabel: 't', ylabel: '' });
      if (!tr) return;
      const n = Math.round(st.t / s.h), px = [], py = [];
      for (let j = 0; j <= n && j < tr.length; j += 2) { px.push([tr[j][0], tr[j][1]]); py.push([tr[j][0], tr[j][2]]); }
      if (px.length > 1) { g.poly(px, { color: c.primary, width: 2.5 }); g.poly(py, { color: c.violet, width: 2.5 }); }
      g.texPx(st.k === 2 ? '\\blue{x\\ \\text{ウサギ}}\\quad\\violet{y\\ \\text{キツネ}}' : '\\blue{x\\ \\text{位置}}\\quad\\violet{v\\ \\text{速度}}', g.w - 6, 4, { align: 'right', valign: 'top', size: 12 });
    };
    setSys(0);
  }

  /* ==========================================================
     6.9(3) SIR モデル
     ========================================================== */
  // β(t) を関数で与えて SIR を解く。{ts, S, I, R, peak, pday}
  function sir(betaF, gam, T, h) {
    h = h || 0.1;
    let S = 0.999, I = 0.001, Rr = 0;
    const n = Math.round(T / h), oS = new Float64Array(n + 1), oI = new Float64Array(n + 1), oR = new Float64Array(n + 1);
    let pk = 0, pd = 0;
    for (let i = 0; i <= n; i++) {
      const t = i * h; oS[i] = S; oI[i] = I; oR[i] = Rr;
      if (I > pk) { pk = I; pd = t; }
      const b = betaF(t), f = (S, I) => [-b * S * I, b * S * I - gam * I];
      const k1 = f(S, I), k2 = f(S + h / 2 * k1[0], I + h / 2 * k1[1]), k3 = f(S + h / 2 * k2[0], I + h / 2 * k2[1]), k4 = f(S + h * k3[0], I + h * k3[1]);
      S += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); I += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); Rr = 1 - S - I;
    }
    return { h, S: oS, I: oI, R: oR, peak: pk, pday: pd, n };
  }
  function series(g, arr, h, upTo, o) {
    const pts = [], n = Math.min(arr.length - 1, Math.round(upTo / h)), step = Math.max(1, Math.round(n / 600));
    for (let i = 0; i <= n; i += step) pts.push([i * h, arr[i]]);
    if (pts.length > 1) g.poly(pts, o);
  }
  function initSIR() {
    const root = $id('w-sir');
    const st = { b: 0.3, g: 0.1, sol: null };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -6, xmax: 200, ymin: -0.05, ymax: 1.05, ratio: [0.7, 0.45] });
    const ctl = root.querySelector('.controls');
    const sb = slider(ctl, { tex: '\\red{\\beta}', min: 0.1, max: 0.6, step: 0.01, value: st.b, color: 'accent', aria: 'うつしやすさ β', fmt: (v) => v.toFixed(2) });
    const sg = slider(ctl, { tex: '\\teal{\\gamma}', min: 0.05, max: 0.3, step: 0.01, value: st.g, color: 'teal', aria: '回復の速さ γ', fmt: (v) => v.toFixed(2) });
    sb.on((v) => { st.b = v; update(); });
    sg.on((v) => { st.g = v; update(); });
    function update() {
      st.sol = sir(() => st.b, st.g, 200);
      const r0 = st.b / st.g, s = st.sol;
      tex(root, 'r0', 'R_0=\\dfrac{\\red\\beta}{\\teal\\gamma}=\\dfrac{' + num(st.b, 2) + '}{' + num(st.g, 2) + '}\\approx' + fm(r0, 2) + (r0 > 1 ? ',\\ \\ 1-\\dfrac1{R_0}\\approx' + fm(1 - 1 / r0, 2) : '\\lt 1'));
      tex(root, 'peak', r0 > 1 && s.peak > 0.0015 ? '\\red{I}\\text{ の最大}\\approx' + fm(s.peak, 3) + '\\ (\\text{約 }' + Math.round(s.pday) + '\\text{ 日目})' : '\\text{はじめから減る（流行しない）}');
      tex(root, 'fin', '\\text{一度もかからない人 }\\blue{S}\\approx' + fm(s.S[s.n], 2) + '\\ (200\\text{ 日目})');
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, s = st.sol, r0 = st.b / st.g;
      g.grid({ step: 20, stepY: 0.2, xlabel: 't\\ (日)', ylabel: '' });
      if (r0 > 1) { g.line(0, 1 / r0, g.xmax, 1 / r0, { color: c.muted, width: 1.5, dash: [5, 4] }); g.tex('S=\\tfrac1{R_0}', g.xmax, 1 / r0, { size: 12, align: 'right', dx: -4, dy: -10, color: c.muted }); }
      series(g, s.S, s.h, 200, { color: c.primary, width: 2.5 });
      series(g, s.R, s.h, 200, { color: c.teal, width: 2.5 });
      series(g, s.I, s.h, 200, { color: c.accent, width: 3 });
      if (r0 > 1 && s.peak > 0.0015) { g.line(s.pday, 0, s.pday, s.peak, { color: c.accent, width: 1.2, dash: [3, 3] }); g.dot(s.pday, s.peak, { r: 5, color: c.accent }); }
      g.texPx('\\blue{S}\\ \\ \\red{I}\\ \\ \\teal{R}', g.w - 6, 4, { align: 'right', valign: 'top', size: 14 });
    };
    update();
  }

  /* ==========================================================
     6.9(4) チャレンジ：流行のピークを下げろ
     ========================================================== */
  const B0 = 0.3, G0 = 0.1;
  const SIRG = [
    { name: 'ずっと続ける', d: 0, s: null, D: 1000, smax: 0.6, tgt: 0.1,
      text: '1日目から<b>ずっと</b>続ける対策。ピークを <b>0.10 以下</b>にする強さは？ ただし負担が大きいので、強さは <b>60% まで</b>。',
      hint: '強さ $s$ なら $R_0$ は $3(1-s)$ になる。ピークは $R_0$ が小さいほど低い。',
      answer: '<b>約 44%〜60%</b>。44% 下げると $R_0\\approx1.7$ になり、ピークが約 0.10。' },
    { name: '始める日', d: null, s: 0.5, D: 60, tgt: 0.15,
      text: '強さ <b>50%</b>、<b>60日間</b>の対策。何日目に始めれば、ピークを <b>0.15 以下</b>にできる？',
      hint: '早すぎると、対策が終わったあとに大きな流行が来る。遅すぎると、ピークに間に合わない。灰色のグラフ（何もしないとき）を見よう。',
      answer: '<b>約 15〜26 日目</b>に始める。何もしないときのピーク（38日目）より少し前。' },
    { name: '短い対策', d: null, s: 0.5, D: 40, tgt: 0.2,
      text: '強さ <b>50%</b>、<b>40日間</b>。ピークを <b>0.20 以下</b>に。',
      hint: '期間が短いので、流行がいちばん大きくなるころに重ねたい。',
      answer: '<b>約 17〜29 日目</b>。' },
    { name: '強いが短い', d: null, s: 0.7, D: 30, tgt: 0.2,
      text: '強さ <b>70%</b>、<b>30日間</b>だけの強い対策。ピークを <b>0.20 以下</b>に。',
      hint: '短い対策は、タイミングがもっと大事。',
      answer: '<b>約 22〜29 日目</b>。早すぎると、終わってから流行がぶり返す。' },
    { name: '両方決める', d: null, s: null, D: 60, smax: 0.6, tgt: 0.12,
      text: '<b>60日間</b>の対策。始める日と強さ（<b>60% まで</b>）を両方決めて、ピークを <b>0.12 以下</b>に。',
      hint: '強さは上限近くに。始める日はステージ2 を参考に、少し遅め。',
      answer: '<b>強さ 60%、約 21〜25 日目</b>。強さを弱くすると、成功する日の幅がせまくなる。' },
  ];
  function initGameSIR() {
    const root = $id('w-game-sir');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -5, xmax: 200, ymin: -0.02, ymax: 0.33, ratio: [0.7, 0.45] });
    const st = { d: 10, s: 0.3, shot: null, t: 0 };
    const base = sir(() => B0, G0, 200);
    let game = null;
    const S = () => SIRG[game ? game.k : 0];
    const ctl = root.querySelector('.controls');
    const sd = slider(ctl, { tex: '\\text{始める日}', min: 0, max: 120, step: 1, value: st.d, color: 'amber', aria: '対策を始める日', fmt: (v) => v + ' 日目' });
    const ss = slider(ctl, { tex: '\\text{強さ}', min: 0, max: 0.8, step: 0.01, value: st.s, color: 'amber', aria: '対策の強さ', fmt: (v) => Math.round(v * 100) + '%' });
    sd.on((v) => { st.d = v; game.formula(); plot.invalidate(); });
    ss.on((v) => { st.s = +v.toFixed(2); game.formula(); plot.invalidate(); });
    const B = L.game.gameButtons(ctl, '✓ 対策する');
    const conf = L.game.Confetti(root, plot);
    const anim = L.animate(root, function (dt) {
      if (!st.shot || st.t >= 200) return false;
      st.t = Math.min(200, st.t + dt * 60);
      plot.invalidate();
      if (st.t >= 200) st.shot.fin();
      return st.t < 200;
    });
    game = L.game.GameShell(root, { key: '6-9:game', stages: SIRG, idle: '始める日と強さを決めて「対策する」',
      formula: function () {
        const s = S();
        return '\\beta=0.3\\times(1-' + num(st.s, 2) + ')=' + fm(B0 * (1 - st.s), 3) + ',\\ \\ R_0=' + fm(3 * (1 - st.s), 2);
      },
      onStage(k, s) {
        st.shot = null; st.t = 0;
        if (s.d != null) { st.d = s.d; sd.set(s.d); } if (s.s != null) { st.s = s.s; ss.set(s.s); }
        sd.input.disabled = s.d != null; ss.input.disabled = s.s != null;
        B.bMain.disabled = false; B.bNext.hidden = true;
        game.formula();
        typeset(R(root, 'mission'));
        plot.invalidate();
      } });
    B.bMain.addEventListener('click', function () {
      if (game.done || (st.shot && st.t < 200)) return;
      const s = S(), d = st.d, sv = st.s, D2 = s.D;
      const sol = sir((t) => (t >= d && t < d + D2) ? B0 * (1 - sv) : B0, G0, 200);
      game.used++; game.renderThrows();
      st.t = 0;
      st.shot = { sol, d, D: D2, sv, fin() {
        const tooStrong = s.smax != null && sv > s.smax + 1e-9;
        if (!tooStrong && sol.peak <= s.tgt) {
          const n = 4 - game.used; game.award(n); game.done = true;
          game.result('🎉 成功！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）　ピーク ' + fm(sol.peak, 3) + '（' + Math.round(sol.pday) + ' 日目）', 'hit');
          B.bMain.disabled = true; B.bNext.hidden = game.k >= SIRG.length - 1;
          conf.fire(plot.X(sol.pday), plot.Y(sol.peak));
        } else {
          let msg;
          if (tooStrong) msg = '✗ 強さが上限（' + Math.round(s.smax * 100) + '%）を超えている。';
          else {
            msg = '✗ ピーク ' + fm(sol.peak, 3) + '（' + Math.round(sol.pday) + ' 日目、目標 ' + s.tgt + ' 以下）。';
            if (s.D < 1000) msg += sol.pday > d + D2 ? '対策が終わったあとに流行が来た（始めるのが早すぎる）。' : sol.pday < d ? '対策の前にピークが来た（始めるのが遅すぎる）。' : '';
            else msg += '強さが足りない。';
          }
          if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; }
          game.result(msg, 'miss');
        }
      } };
      anim.kick();
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, SIRG.length - 1)));
    plot.draw = function (g) {
      const c = g.c, s = S(), ctx = g.ctx;
      const d = st.shot ? st.shot.d : st.d, D2 = s.D;
      ctx.save(); ctx.fillStyle = c.amber; ctx.globalAlpha = 0.15;
      ctx.fillRect(g.X(d), 0, g.X(Math.min(g.xmax, d + D2)) - g.X(d), g.h); ctx.restore();
      g.grid({ step: 20, stepY: 0.05, xlabel: 't\\ (日)', ylabel: 'I' });
      g.tex('\\amber{\\text{対策}}', d, g.ymax, { size: 12, align: 'left', dx: 4, dy: 10 });
      g.line(g.xmin, s.tgt, g.xmax, s.tgt, { color: c.accent, width: 1.5, dash: [6, 4] });
      g.tex('\\red{\\text{目標}}', g.xmax, s.tgt, { size: 12, align: 'right', dx: -4, dy: -10 });
      series(g, base.I, base.h, 200, { color: c.muted, width: 2, dash: [5, 4] });
      if (st.shot) series(g, st.shot.sol.I, st.shot.sol.h, st.t, { color: c.accent, width: 3 });
      conf.draw(g);
    };
    game.setStage(0);
  }

  /* ==========================================================
     確認問題の答えの図
     ========================================================== */
  function initQuizFigs() {
    document.querySelectorAll('#check canvas[data-q]').forEach(function (cv) {
      const plot = new Plot(cv, { xmin: -2.5, xmax: 2.5, yc: 0, equal: true, height: (w) => clamp(w * 0.62, 200, 280) });
      plot.draw = function (g) {
        const c = g.c, pts = [];
        g.grid({ step: 1, xlabel: 'x', ylabel: 'v' });
        for (let i = 0; i <= 200; i++) { const t = Math.PI * i / 100; pts.push([Math.cos(t), -2 * Math.sin(t)]); }
        g.poly(pts, { color: c.primary, width: 3 });
        g.dot(1, 0, { r: 5, color: c.accent });
        g.arrow(0.72, -1.39, 0.4, -1.83, { color: c.primary, width: 2.5 });
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initPhase, 'w-phase'],
    [initSIR, 'w-sir'],
    [initGameSIR, 'w-game-sir'],
    [initQuizFigs, 'check'],
  ]);
})();
