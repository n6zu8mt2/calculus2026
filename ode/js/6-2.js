/* 第6章 6.2節 y'=ky（指数的な増加と減衰） — 図とチャレンジ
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
  // 数を TeX 用に（負の数はそのまま -0.5 など）
  const n2 = (v, d) => num(v, d == null ? 2 : d);

  /* ==========================================================
     6.2(1) 粒で見る：増える細菌・減る原子
     ========================================================== */
  const CELLS = [
    { tex: '\\text{細菌（増える）}', k: 0.7, n0: 10, T: 6, max: 420, unit: '時間', speed: 1, ymax: 460, sy: 100 },
    { tex: '\\text{放射性原子（減る）}', k: -LN2 / 2, n0: 400, T: 10, max: 400, unit: '年', speed: 1.6, ymax: 440, sy: 100 },
  ];
  function initCells() {
    const root = $id('w-cells');
    const st = { m: 0, t: 0, run: false, ps: [], hist: [] };
    const M = () => CELLS[st.m];
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: 0, xmax: 1, ymin: 0, ymax: 1, ratio: [0.8, 0.8] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -0.4, xmax: 7, ymin: -25, ymax: 460, ratio: [0.8, 0.8] });
    const bP = R(root, 'play');
    function reset() {
      const m = M(); st.t = 0; st.run = false; st.ps = []; st.hist = [[0, m.n0]];
      bP.textContent = '▶ スタート';
      if (m.k > 0) for (let i = 0; i < m.n0; i++) st.ps.push({ x: 0.35 + 0.3 * Math.random(), y: 0.35 + 0.3 * Math.random(), on: true, f: 0 });
      else for (let i = 0; i < m.n0; i++) st.ps.push({ x: 0.035 + 0.93 * ((i % 20) + 0.5) / 20, y: 0.035 + 0.93 * (Math.floor(i / 20) + 0.5) / 20, on: true, f: 0 });
      plot.setView({ xmin: -m.T * 0.06, xmax: m.T, ymin: -m.ymax * 0.05, ymax: m.ymax });
      update();
    }
    const count = () => st.ps.reduce((a, p) => a + (p.on ? 1 : 0), 0);
    chipRow(R(root, 'mode'), CELLS, 0, (it, i) => { st.m = i; reset(); });
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      const m = M(), h = dt * m.speed;
      st.t += h;
      if (m.k > 0) {
        const born = [];
        st.ps.forEach(function (p) {
          if (p.f > 0) p.f -= dt;
          if (Math.random() < m.k * h && st.ps.length + born.length < m.max) {
            // 空いている近くの場所に分裂する
            let q = null;
            for (let k = 0; k < 8 && !q; k++) {
              const a = Math.random() * 2 * Math.PI, d = 0.03 + 0.05 * Math.random();
              const x = clamp(p.x + d * Math.cos(a), 0.03, 0.97), y = clamp(p.y + d * Math.sin(a), 0.03, 0.97);
              if (!st.ps.concat(born).some((o) => (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < 0.0007)) q = { x, y, on: true, f: 0.4 };
            }
            if (!q) q = { x: 0.03 + 0.94 * Math.random(), y: 0.03 + 0.94 * Math.random(), on: true, f: 0.4 };
            born.push(q); p.f = 0.4;
          }
        });
        st.ps.push.apply(st.ps, born);
      } else {
        st.ps.forEach(function (p) { if (p.f > 0) p.f -= dt; if (p.on && Math.random() < -m.k * h) { p.on = false; p.f = 0.5; } });
      }
      st.hist.push([st.t, count()]);
      if (st.t >= m.T || (m.k > 0 && st.ps.length >= m.max)) { st.run = false; bP.textContent = '▶ スタート'; }
      update();
      return st.run;
    });
    bP.addEventListener('click', function () {
      const m = M();
      if (st.t >= m.T || (m.k > 0 && st.ps.length >= m.max)) reset();
      st.run = !st.run; bP.textContent = st.run ? '⏸ 止める' : '▶ つづける'; anim.kick();
    });
    R(root, 'reset').addEventListener('click', reset);
    function update() {
      const m = M(), n = count(), y = m.n0 * E(m.k * st.t);
      tex(root, 't', 't=' + fm(st.t, 1) + '\\ \\text{' + m.unit + '}');
      tex(root, 'n', 'y=' + n + '\\quad(\\text{点線の式では }' + fm(y, 0) + ')');
      setHTML(R(root, 'how'), m.k > 0
        ? 'どの細菌も 1 時間あたり約 70% の割合で分裂する（光った粒が分裂したところ）。数が多いほど、同じ時間に分裂する数も多いので、どんどん速く増える：$y\'=0.7y$。'
        : 'どの原子も同じ割合で崩壊する（灰色になった粒）。半減期 2 年ごとに、残りがほぼ半分になる。残りが少ないほど、崩壊する数も少ない：$y\'=-\\frac{\\log2}{2}y$。');
      pic.invalidate(); plot.invalidate();
    }
    pic.draw = function (g) {
      const c = g.c, ctx = g.ctx, m = M();
      ctx.save(); ctx.strokeStyle = c.grid; ctx.lineWidth = 2; ctx.strokeRect(g.X(0) + 1, g.Y(1) + 1, g.X(1) - g.X(0) - 2, g.Y(0) - g.Y(1) - 2); ctx.restore();
      const r = Math.max(2.2, Math.min(5, g.w / 75));
      st.ps.forEach(function (p) {
        let col = p.on ? (m.k > 0 ? c.teal : c.violet) : c.grid;
        if (p.f > 0) col = p.on ? c.amber : c.muted;
        ctx.beginPath(); ctx.fillStyle = col; ctx.arc(g.X(p.x), g.Y(p.y), r * (p.f > 0 ? 1.4 : 1), 0, 2 * Math.PI); ctx.fill();
      });
    };
    plot.draw = function (g) {
      const c = g.c, m = M();
      g.grid({ step: m.T > 8 ? 2 : 1, stepY: m.sy, xlabel: 't', ylabel: 'y' });
      D.curve(g, (t) => m.n0 * E(m.k * t), { x0: 0, x1: g.xmax, color: c.muted, width: 2, dash: [6, 5] });
      if (m.k < 0) for (let n = 1; n * 2 <= m.T; n++) g.dot(2 * n, m.n0 / Math.pow(2, n), { r: 3.5, color: c.amber });
      g.poly(st.hist, { color: m.k > 0 ? c.teal : c.violet, width: 3 });
      const last = st.hist[st.hist.length - 1];
      g.dot(last[0], last[1], { r: 5, color: m.k > 0 ? c.teal : c.violet });
    };
    reset();
  }

  /* ==========================================================
     6.2(1) y'=ky の解と接線
     ========================================================== */
  function initGrow() {
    const root = $id('w-grow');
    const st = { k: 0.5, y0: 1, tp: 2 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -0.5, xmax: 5, ymin: -1, ymax: 10, ratio: [0.8, 0.5] });
    const ctl = root.querySelector('.controls');
    const sk = slider(ctl, { tex: '\\teal{k}', min: -1, max: 1, step: 0.05, value: st.k, color: 'teal', aria: '比例定数 k' });
    const sy = slider(ctl, { tex: '\\red{y_0}', min: 0.5, max: 5, step: 0.5, value: st.y0, color: 'accent', aria: 'はじめの量 y0' });
    sk.on((v) => { st.k = v; update(); });
    sy.on((v) => { st.y0 = v; update(); });
    const f = (t) => st.y0 * E(st.k * t);
    plot.addHandle({ get x() { return st.tp; }, get y() { return clamp(f(st.tp), plot.ymin, plot.ymax); },
      drag(x) { st.tp = clamp(Math.round(x * 20) / 20, 0, 4.8); update(); } });
    function update() {
      const k = st.k, y = f(st.tp);
      const kk = k === 0 ? '0' : n2(k);
      tex(root, 'sol', '\\blue{y=' + (st.y0 === 1 ? '' : '\\red{' + n2(st.y0) + '}') + 'e^{\\teal{' + kk + '}t}}' + (k === 0 ? '=' + n2(st.y0) : ''));
      tex(root, 'pt', 't=' + n2(st.tp) + ',\\ \\ y=' + fm(y, 3));
      tex(root, 'slope', "y'=\\teal{k}\\,y=\\teal{" + kk + '}\\times' + fm(y, 3) + '=' + fm(k * y, 3));
      let msg;
      if (k > 0) msg = '増加：$y$ が大きいほど傾きも大きく、どんどん急になる。2倍になる時間は $\\dfrac{\\log2}{k}=' + fm(LN2 / k, 2) + '$。';
      else if (k < 0) msg = '減衰：$y$ が小さくなるほど減り方もゆるやかになり、$0$ に近づくが $0$ にはならない。半減期は $\\dfrac{\\log2}{|k|}=' + fm(LN2 / -k, 2) + '$。';
      else msg = '$k=0$：変化の速さがいつも $0$ なので、$y$ は $y_0$ のまま変わらない。';
      setHTML(R(root, 'how'), msg);
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, k = st.k, tp = st.tp, y = f(tp);
      plot.handles[0].color = c.primary;
      g.grid({ step: 1, stepY: 2, xlabel: 't', ylabel: 'y' });
      D.curve(g, f, { x0: 0, x1: g.xmax, color: c.primary, width: 3.5 });
      D.curve(g, f, { x0: g.xmin, x1: 0, color: c.primary, width: 2, alpha: 0.35 });
      // 接線 y = y(tp) + k y(tp) (t − tp)
      if (y < g.ymax) {
        const m = k * y;
        g.line(g.xmin, y + m * (g.xmin - tp), g.xmax, y + m * (g.xmax - tp), { color: c.teal, width: 2, dash: [7, 5] });
        g.tex("\\teal{\\text{傾き }y'=ky}", tp, y, { size: 13, align: 'left', dx: 12, dy: k >= 0 ? 16 : -14 });
      }
      g.dot(0, st.y0, { r: 6, color: c.accent });
      g.tex('\\red{y_0}', 0, st.y0, { size: 14, align: 'right', dx: -8 });
    };
    update();
  }

  /* ==========================================================
     6.2(2) 倍になる時間・半減期
     ========================================================== */
  const HALF = [
    { tex: '\\text{炭素14}', T: 5730, grow: false, unit: '年', y0: 100, yu: '\\%', xmax: 24000, step: 5000, ymax: 112, sy: 25, dig: 0,
      eq: "y'=-\\dfrac{\\log2}{5730}\\,y", lab: 't\\ (年)', ylab: '残り\\ (\\%)', how: '炭素14：半減期 5730 年ごとに、残りが半分になる。年代測定に使う。' },
    { tex: '\\text{薬（血中濃度）}', T: 4, grow: false, unit: '時間', y0: 100, yu: '\\%', xmax: 16.5, step: 2, ymax: 112, sy: 25, dig: 1,
      eq: "y'=-\\dfrac{\\log2}{4}\\,y", lab: 't\\ (時間)', ylab: '濃度\\ (\\%)', how: '半減期 4 時間の薬：12 時間で $\\frac18$。効き目を保つには、減った分を決まった間隔で飲み足す。' },
    { tex: '\\text{連続複利 }5\\%', T: LN2 / 0.05, grow: true, unit: '年', y0: 100, yu: '\\text{万円}', xmax: 46, step: 5, ymax: 900, sy: 100, dig: 1,
      eq: "y'=0.05\\,y", lab: 't\\ (年)', ylab: 'y\\ (万円)', how: '年 5% の連続複利：$\\dfrac{\\log2}{0.05}\\approx13.9$ 年ごとに2倍。100 万円が約 41.6 年で 800 万円。' },
  ];
  function initHalf() {
    const root = $id('w-half');
    const st = { e: 0, t: 5730 };
    const H = () => HALF[st.e];
    const view = (h) => ({ xmin: -h.xmax * 0.06, xmax: h.xmax, ymin: -h.ymax * 0.08, ymax: h.ymax });
    const plot = new Plot(root.querySelector('canvas'), Object.assign({ ratio: [0.8, 0.5] }, view(H())));
    const ctl = root.querySelector('.controls');
    let sT = null;
    function makeSlider() {
      ctl.innerHTML = '';
      const h = H();
      const stp = h.xmax > 1000 ? 10 : 0.1;
      sT = slider(ctl, { tex: 't', min: 0, max: Math.floor(h.xmax / stp) * stp, step: stp, value: st.t, color: 'primary', aria: '時間 t', fmt: (v) => num(v, h.dig) + ' ' + h.unit });
      sT.on((v) => { st.t = v; update(); });
    }
    chipRow(R(root, 'ex'), HALF, 0, (it, i) => {
      st.e = i; const h = H(); st.t = h.grow ? Math.round(h.T * 10) / 10 : h.T;
      plot.setView(view(h)); makeSlider(); update();
    });
    const f = (t) => { const h = H(); return h.y0 * Math.pow(h.grow ? 2 : 0.5, t / h.T); };
    function update() {
      const h = H(), y = f(st.t), r = st.t / h.T;
      tex(root, 'eq', h.eq);
      tex(root, 'sol', h.grow ? '\\blue{y=100\\cdot2^{t/' + fm(h.T, 1) + '}=100e^{0.05t}}' : '\\blue{y=100\\left(\\dfrac12\\right)^{t/' + h.T + '}}');
      tex(root, 'now', 't=' + num(st.t, h.dig) + '\\ (\\text{' + h.unit + '})=' + fm(r, 2) + 'T\\quad\\Rightarrow\\quad y=' + fm(y, 1) + h.yu);
      setHTML(R(root, 'how'), h.how);
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, h = H();
      g.grid({ step: h.step, stepY: h.sy, xlabel: h.lab, ylabel: h.ylab });
      // T, 2T, 3T の目盛りと階段
      const lab = h.grow ? ['\\times2', '\\times4', '\\times8'] : ['\\tfrac12', '\\tfrac14', '\\tfrac18'];
      for (let n = 1; n <= 3; n++) {
        const t = n * h.T, y = f(t);
        if (t > g.xmax) break;
        g.line(t, 0, t, y, { color: c.amber, width: 1.5, dash: [4, 4] });
        g.line(0, y, t, y, { color: c.amber, width: 1.5, dash: [4, 4] });
        g.dot(t, y, { r: 4.5, color: c.amber });
        g.tex(lab[n - 1], t, y, { color: c.amber, size: 14, align: 'left', dx: 6, dy: h.grow ? 12 : -12 });
        g.tex((n === 1 ? '' : n) + 'T', t, 0, { color: c.amber, size: 13, align: 'center', dy: 16 });
      }
      D.curve(g, f, { x0: 0, x1: g.xmax, color: c.primary, width: 3.5 });
      g.dot(0, h.y0, { r: 6, color: c.accent });
      const y = f(st.t);
      g.line(st.t, 0, st.t, Math.min(y, g.ymax), { color: c.primary, width: 1, dash: [2, 4] });
      if (y <= g.ymax) g.dot(st.t, y, { r: 7, color: c.primary });
    };
    makeSlider(); update();
  }

  /* ==========================================================
     6.2(3) 冷めるコーヒー y'=-k(y-a)
     ========================================================== */
  function initCool() {
    const root = $id('w-cool');
    const st = { y0: 90, a: 20, k: 0.056, tp: 10 };
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -4, xmax: 60, ymin: -8, ymax: 105, ratio: [0.8, 0.8] });
    const cup = new Plot(root.querySelector('canvas.pic'), { xmin: 0, xmax: 1, ymin: 0, ymax: 1, ratio: [0.8, 0.8] });
    const bP = R(root, 'play');
    let run = false;
    const anim = L.animate(root, function (dt) {
      if (!run) return false;
      st.tp = Math.min(58, st.tp + dt * 8);
      if (st.tp >= 58) { run = false; bP.textContent = '▶ 時間を進める'; }
      update();
      return run;
    });
    bP.addEventListener('click', function () { if (!run && (st.tp >= 58 || bP.textContent.indexOf('進める') >= 0)) st.tp = 0; run = !run; bP.textContent = run ? '⏸ 止める' : '▶ つづける'; anim.kick(); });
    const ctl = root.querySelector('.controls');
    const s0 = slider(ctl, { tex: '\\red{y_0}', min: 40, max: 100, step: 5, value: st.y0, color: 'accent', aria: 'はじめの温度 y0', fmt: (v) => v + ' ℃' });
    const sa = slider(ctl, { tex: '\\teal{a}', min: 0, max: 35, step: 1, value: st.a, color: 'teal', aria: '室温 a', fmt: (v) => v + ' ℃' });
    const sk = slider(ctl, { tex: 'k', min: 0.02, max: 0.2, step: 0.002, value: st.k, color: 'primary', aria: '冷めやすさ k', fmt: (v) => v.toFixed(3) });
    s0.on((v) => { st.y0 = v; update(); });
    sa.on((v) => { st.a = v; update(); });
    sk.on((v) => { st.k = v; update(); });
    const f = (t) => st.a + (st.y0 - st.a) * E(-st.k * t);
    plot.addHandle({ get x() { return st.tp; }, get y() { return f(st.tp); },
      drag(x) { st.tp = clamp(Math.round(x), 0, 58); update(); } });
    function update() {
      const y = f(st.tp), Th = LN2 / st.k, d0 = st.y0 - st.a;
      tex(root, 'sol', '\\blue{y=\\teal{' + st.a + '}+' + (d0 < 0 ? '(' + d0 + ')' : d0) + 'e^{-' + n2(st.k, 3) + 't}}');
      tex(root, 'pt', 't=' + st.tp + '\\ \\text{分},\\ \\ y=' + fm(y, 1) + '\\ ℃,\\ \\ \\text{差}\\ y-a=' + fm(y - st.a, 1));
      tex(root, 'half', '\\dfrac{\\log2}{k}=\\dfrac{0.693}{' + n2(st.k, 3) + '}\\approx' + fm(Th, 1) + '\\ \\text{分}');
      let msg = '室温との差（オレンジの矢印）が、' + fm(Th, 1) + ' 分ごとに半分になる。';
      if (d0 < 0) msg = 'はじめが室温より低いと、温まって室温に近づく（差がマイナスのまま縮む）。';
      else if (d0 === 0) msg = 'はじめから室温と同じなので、温度は変わらない。';
      setHTML(R(root, 'how'), msg + '　$k$ が大きいほど速く冷める（カップが薄い、風が当たる など）。');
      plot.invalidate(); cup.invalidate();
    }
    // 温度 → 色（冷たいと青、熱いと赤）
    const tcol = (T) => { const s = clamp((T - 10) / 80, 0, 1), m = (a, b) => Math.round(a + (b - a) * s); return 'rgb(' + m(120, 228) + ',' + m(170, 70) + ',' + m(230, 40) + ')'; };
    cup.draw = function (g) {
      const c = g.c, ctx = g.ctx, y = f(st.tp), W = g.w, H = g.h;
      const cx = W * 0.4, top = H * 0.38, bw = W * 0.42, bh = H * 0.42;
      // 湯気（差が大きいほど多い）
      const nS = Math.round(clamp((y - st.a) / 25, 0, 3));
      ctx.save(); ctx.strokeStyle = c.muted; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      const ph = performance.now() / 600;
      for (let i = 0; i < nS; i++) {
        const x0 = cx - bw * 0.25 + i * bw * 0.25; ctx.beginPath();
        for (let k = 0; k <= 20; k++) { const yy = top - 8 - k * (H * 0.2 / 20); const xx = x0 + 6 * Math.sin(k / 3 + ph + i); k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
        ctx.stroke();
      }
      // カップ
      ctx.fillStyle = tcol(y); ctx.strokeStyle = c.text; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - bw / 2, top); ctx.lineTo(cx - bw * 0.4, top + bh); ctx.lineTo(cx + bw * 0.4, top + bh); ctx.lineTo(cx + bw / 2, top); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + bw * 0.52, top + bh * 0.4, bh * 0.2, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      // 温度計
      const tx = W * 0.85, t0 = H * 0.12, t1 = H * 0.86, tw = 12;
      ctx.fillStyle = c.grid; ctx.fillRect(tx - tw / 2, t0, tw, t1 - t0);
      const yy = (T) => t1 - (t1 - t0) * clamp(T / 100, 0, 1);
      ctx.fillStyle = tcol(y); ctx.fillRect(tx - tw / 2, yy(y), tw, t1 - yy(y));
      ctx.strokeStyle = c.teal; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx - tw, yy(st.a)); ctx.lineTo(tx + tw, yy(st.a)); ctx.stroke();
      ctx.restore();
      g.texPx(fm(y, 1) + '^\\circ\\mathrm{C}', cx, top + bh + 10, { align: 'center', valign: 'top', size: 16, color: c.text });
      g.texPx('t=' + fm(st.tp, 0) + '\\ \\text{分}', 8, 8, { align: 'left', valign: 'top', size: 14, color: c.muted });
      g.texPx('\\teal{\\text{室温}}', tx - tw - 4, yy(st.a), { align: 'right', size: 12 });
      if (run && nS > 0) cup.invalidate();
    };
    plot.draw = function (g) {
      const c = g.c, Th = LN2 / st.k, y = f(st.tp);
      plot.handles[0].color = c.primary;
      g.grid({ step: 10, stepY: 20, xlabel: 't\\ (分)', ylabel: 'y\\ (℃)' });
      g.line(g.xmin, st.a, g.xmax, st.a, { color: c.teal, width: 2, dash: [8, 5] });
      g.tex('\\teal{\\text{室温 }a=' + st.a + '}', g.xmax, st.a, { size: 13, align: 'right', dx: -6, dy: st.a > 10 ? 14 : -14 });
      // 差の半減期ごとの点
      for (let n = 1; n * Th < g.xmax && n <= 4; n++) g.dot(n * Th, f(n * Th), { r: 3.5, color: c.amber });
      D.curve(g, f, { x0: 0, x1: g.xmax, color: c.primary, width: 3.5 });
      g.dot(0, st.y0, { r: 6, color: c.accent });
      if (Math.abs(y - st.a) > 1.5) g.arrow(st.tp, st.a, st.tp, y, { color: c.violet, width: 2.5 });
      g.tex('\\violet{y-a}', st.tp, (y + st.a) / 2, { size: 13, align: 'left', dx: 8 });
    };
    update();
  }

  /* ==========================================================
     6.2(4) チャレンジ：何年前の化石？
     ========================================================== */
  const T14 = 5730;
  const FOSSIL = [
    { name: '半分', p: 0.5, hide: false,
      text: '木片に、炭素14 が生きていたときの <b>50%</b> 残っていた。何年前に切られた木？',
      hint: '半分になる時間が半減期。グラフで 50% の線と曲線の交わる所を見てもよい。',
      answer: '<b>5730 年前</b>。ちょうど半減期1回分。' },
    { name: '4分の1', p: 0.25, hide: false,
      text: '骨に、炭素14 が <b>25%</b> 残っていた。何年前の骨？',
      hint: '$25\\%=\\dfrac14=\\left(\\dfrac12\\right)^2$。半減期何回分？',
      answer: '<b>11460 年前</b>。$\\dfrac14=\\left(\\dfrac12\\right)^2$ なので半減期2回分、$2\\times5730=11460$ 年。' },
    { name: '8分の1', p: 0.125, hide: false,
      text: '貝がらに、炭素14 が <b>12.5%</b> 残っていた。何年前の貝？',
      hint: '$12.5\\%=\\dfrac18$。',
      answer: '<b>17190 年前</b>。$\\dfrac18=\\left(\\dfrac12\\right)^3$ なので半減期3回分、$3\\times5730=17190$ 年。' },
    { name: '70%（計算）', p: 0.7, hide: true,
      text: '木炭に、炭素14 が <b>70%</b> 残っていた。何年前の木炭？（グラフは隠れています）',
      hint: '$\\left(\\dfrac12\\right)^{t/5730}=0.7$ の両辺の対数をとる。$t=5730\\times\\dfrac{\\log(1/0.7)}{\\log2}$。$\\log\\dfrac1{0.7}\\approx0.357$。',
      answer: '<b>約 2950 年前</b>。$\\dfrac{t}{5730}\\log\\dfrac12=\\log0.7$ より<br>$t=5730\\times\\dfrac{\\log(1/0.7)}{\\log2}=5730\\times\\dfrac{0.3567}{0.6931}\\approx2949$ 年。<br>半減期（5730年）より短いのは、半分より多く残っているから。' },
    { name: '40%（計算）', p: 0.4, hide: true,
      text: 'マンモスの牙に、炭素14 が <b>40%</b> 残っていた。何年前のマンモス？（グラフは隠れています）',
      hint: '$t=5730\\times\\dfrac{\\log(1/0.4)}{\\log2}$。$\\log\\dfrac1{0.4}=\\log2.5\\approx0.916$。半減期1回（50%）と2回（25%）の間になるはず。',
      answer: '<b>約 7570 年前</b>。$t=5730\\times\\dfrac{\\log2.5}{\\log2}=5730\\times\\dfrac{0.9163}{0.6931}\\approx7575$ 年。<br>50% と 25% の間なので、5730 年と 11460 年の間になっている。' },
  ];
  function initGameFossil() {
    const root = $id('w-game-fossil');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -1500, xmax: 24000, ymin: -9, ymax: 110, ratio: [0.75, 0.5] });
    const st = { tries: [] };
    let game = null;
    const S = () => FOSSIL[game ? game.k : 0];
    const ans = (s) => T14 * Math.log(1 / s.p) / LN2;
    const rem = (t) => 100 * Math.pow(0.5, t / T14);
    const inp = R(root, 'input');
    const ctl = root.querySelector('.controls');
    const B = L.game.gameButtons(ctl, '✓ これで答える');
    const conf = L.game.Confetti(root, plot);
    game = L.game.GameShell(root, { key: '6-2:game', stages: FOSSIL, idle: '年数を入力して「これで答える」',
      formula: function () {
        const s = S();
        return '\\left(\\dfrac12\\right)^{t/5730}=' + (s.p * 100) + '\\%\\quad\\Rightarrow\\quad t=\\ ?';
      },
      onStage(k, s) {
        st.tries = []; inp.value = ''; inp.disabled = false;
        B.bMain.disabled = false; B.bNext.hidden = true;
        typeset(R(root, 'mission'));
        plot.invalidate();
      } });
    function submit() {
      if (game.done) return;
      const v = parseFloat(inp.value);
      if (!isFinite(v) || v < 0) { game.result('年数を数字で入力してください（例：5000）'); return; }
      const s = S(), a = ans(s);
      game.used++; game.renderThrows();
      st.tries.push(v);
      if (Math.abs(v - a) <= 0.02 * a) {
        const n = 4 - game.used; game.award(n); game.done = true;
        game.result('🎉 正解！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）　答え：約 ' + Math.round(a) + ' 年前', 'hit');
        B.bMain.disabled = true; inp.disabled = true; B.bNext.hidden = game.k >= FOSSIL.length - 1;
        conf.fire(plot.X(a), plot.Y(s.p * 100));
      } else {
        const r = rem(v);
        let msg = '✗ ' + Math.round(v) + ' 年前なら、残りは $' + fm(r, 1) + '\\%$。' + (r > s.p * 100 ? 'まだ多すぎるので、<b>もっと古い</b>。' : '少なすぎるので、<b>もっと新しい</b>。');
        if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; inp.disabled = true; game.done = true; }
        game.result(msg, 'miss');
      }
      plot.invalidate();
    }
    B.bMain.addEventListener('click', submit);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, FOSSIL.length - 1)));
    plot.draw = function (g) {
      const c = g.c, s = S(), y = s.p * 100;
      g.grid({ stepX: 5000, stepY: 25, xlabel: 't\\ (年)', ylabel: '残り\\ (\\%)' });
      const show = !s.hide || game.done;
      if (show) D.curve(g, rem, { x0: 0, x1: g.xmax, color: c.primary, width: 3 });
      else g.text('グラフは隠れています（計算で！）', g.xmax * 0.5, 80, { align: 'center', size: 14, color: c.muted });
      g.line(0, y, g.xmax, y, { color: c.accent, width: 2, dash: [8, 5] });
      g.tex('\\red{' + (s.p * 100) + '\\%}', g.xmax, y, { size: 14, align: 'right', dx: -6, dy: -12 });
      g.dot(0, 100, { r: 5, color: c.primary });
      st.tries.forEach(function (t, i) {
        const last = i === st.tries.length - 1;
        g.line(t, 0, t, rem(t), { color: last ? c.violet : c.muted, width: last ? 2 : 1.5, dash: [4, 4] });
        g.dot(t, rem(t), { r: last ? 6 : 4, color: last ? c.violet : c.muted });
      });
      if (game.done) { const a = ans(s); g.dot(a, y, { r: 7, color: c.accent }); }
      conf.draw(g);
    };
    game.setStage(0);
  }

  /* ==========================================================
     確認問題の答えのグラフ
     ========================================================== */
  function initQuizFigs() {
    document.querySelectorAll('#check canvas[data-q]').forEach(function (cv) {
      const plot = new Plot(cv, { xmin: -2, xmax: 32, ymin: -6, ymax: 90, height: (w) => clamp(w * 0.6, 180, 280) });
      plot.draw = function (g) {
        const c = g.c, f = (t) => 20 + 60 * Math.pow(0.5, t / 5);
        g.grid({ step: 5, stepY: 20, xlabel: 't\\ (分)', ylabel: 'y\\ (℃)' });
        g.line(g.xmin, 20, g.xmax, 20, { color: c.teal, width: 1.5, dash: [6, 5] });
        D.curve(g, f, { x0: 0, x1: g.xmax, color: c.primary, width: 3 });
        g.dot(0, 80, { r: 5, color: c.accent });
        [[5, 50], [10, 35]].forEach((p) => { g.dot(p[0], p[1], { r: 4.5, color: c.primary }); g.tex('(' + p[0] + ',\\ ' + p[1] + ')', p[0], p[1], { size: 13, align: 'left', dx: 8, dy: -10, color: c.primary }); });
        g.dot(17.9, 25, { r: 4.5, color: c.amber });
        g.tex('(17.9,\\ 25)', 17.9, 25, { size: 13, align: 'left', dx: 6, dy: -14, color: c.amber });
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initCells, 'w-cells'],
    [initGrow, 'w-grow'],
    [initHalf, 'w-half'],
    [initCool, 'w-cool'],
    [initGameFossil, 'w-game-fossil'],
    [initQuizFigs, 'check'],
  ]);
})();
