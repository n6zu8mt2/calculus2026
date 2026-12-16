/* 第6章 6.6節 複素数とオイラーの公式 — 図とチャレンジ
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff)
 * 色: z（位置）= 青、i・虚部・w = 紫（この節だけ --violet を紫にもどす）、積 zw = 緑、実部 = 赤、速度 z' = 黄
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff;
  const { num, slider, Plot, clamp } = L;
  const R = D.R, tex = D.tex, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 2 : d);
  const PI = Math.PI, PI2 = 2 * PI;
  function setHTML(node, h) { if (node._v === h) return; node._v = h; node.innerHTML = h; typeset(node); }
  const deg = (a) => Math.round(a * 180 / PI);
  const snap = (v, s) => Math.round(v / s) * s;

  // a+bi を TeX の文字列に
  function cnum(a, b, d) {
    d = d == null ? 2 : d;
    const e = 0.5 * Math.pow(10, -d);
    const ra = Math.abs(a) < e ? 0 : a, rb = Math.abs(b) < e ? 0 : b;
    if (!rb) return num(ra, d);
    const bs = Math.abs(rb), bstr = Math.abs(bs - 1) < e ? '' : num(bs, d);
    return (ra ? num(ra, d) : '') + (rb < 0 ? '-' : (ra ? '+' : '')) + bstr + 'i';
  }
  // 複素数平面の目盛り
  function cgrid(g, step) {
    g.grid({ step: step || 1, xlabel: '実部', ylabel: '虚部' });
  }
  // 原点 (cx,cy) 中心、半径 rad（図の単位）の弧。角 a0 → a1
  function arc(g, cx, cy, rad, a0, a1, o) {
    o = o || {};
    const ctx = g.ctx;
    ctx.save(); ctx.strokeStyle = o.color || g.c.text; ctx.lineWidth = o.width || 2; ctx.setLineDash(o.dash || []);
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.beginPath(); ctx.arc(g.X(cx), g.Y(cy), rad * g.pxPerX, -a0, -a1, a1 > a0); ctx.stroke(); ctx.restore();
  }
  function circle(g, r, o) { arc(g, 0, 0, r, 0, PI2, Object.assign({ color: g.c.grid, width: 1.5, dash: [5, 4] }, o)); }
  // 点 p で、向き u と v が直角であることを示す小さな四角（u, v は単位ベクトル、s は図の単位）
  function rightMark(g, p, u, v, s, col) {
    g.poly([[p[0] + s * u[0], p[1] + s * u[1]], [p[0] + s * (u[0] + v[0]), p[1] + s * (u[1] + v[1])], [p[0] + s * v[0], p[1] + s * v[1]]], { color: col, width: 1.5 });
  }
  const unit = (x, y) => { const r = Math.hypot(x, y) || 1; return [x / r, y / r]; };
  // 縦横の縮尺をそろえて、範囲 [x0,x1]×[y0,y1] が全部入るようにする
  function fitEq(plot, x0, x1, y0, y1) {
    if (!plot.w) return;
    const asp = plot.h / plot.w, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    let w = x1 - x0; const h = y1 - y0;
    if (h > w * asp) w = h / asp;
    plot.setView({ xmin: cx - w / 2, xmax: cx + w / 2, ymin: cy - w * asp / 2, ymax: cy + w * asp / 2 });
  }

  /* ==========================================================
     6.6(1) i をかけると 90° 回る
     ========================================================== */
  function initRot() {
    const root = $id('w-rot');
    const st = { a: 2, b: 1, n: 0, rot: null, trail: [] };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -3.2, xmax: 3.2, yc: 0, equal: true, ratio: [0.9, 0.75] });
    plot.addHandle({
      get x() { return st.a; }, get y() { return st.b; }, get color() { return plot.c ? plot.c.primary : '#36c'; }, r: 8,
      hidden() { return !!st.rot; },
      drag(x, y) { st.a = clamp(snap(x, 0.1), -2.2, 2.2); st.b = clamp(snap(y, 0.1), -2.2, 2.2); st.n = 0; st.trail = []; update(); },
    });
    const anim = L.animate(root, function (dt) {
      if (!st.rot) return false;
      st.rot.p = Math.min(1, st.rot.p + dt / 0.7);
      if (st.rot.p >= 1) {
        const ang = st.rot.ang, c = Math.round(Math.cos(ang)), s = Math.round(Math.sin(ang));
        st.trail.push([st.a, st.b]); if (st.trail.length > 4) st.trail.shift();
        const a = st.a * c - st.b * s, b = st.a * s + st.b * c;
        st.a = +a.toFixed(2); st.b = +b.toFixed(2); st.n = (st.n + st.rot.k) % 4; st.rot = null; update();
        return false;
      }
      plot.invalidate();
      return true;
    });
    function go(ang, k) { if (st.rot) return; st.rot = { ang, k, p: 0 }; anim.kick(); }
    R(root, 'mul').addEventListener('click', () => go(PI / 2, 1));
    R(root, 'neg').addEventListener('click', () => go(PI, 2));
    R(root, 'reset').addEventListener('click', () => { st.rot = null; st.a = 2; st.b = 1; st.n = 0; st.trail = []; update(); });
    function update() {
      const a = st.a, b = st.b;
      tex(root, 'z', '\\blue{z=' + cnum(a, b, 1) + '}\\quad(|z|=' + fm(Math.hypot(a, b), 2) + ')');
      tex(root, 'iz', '\\violet{iz}=i(' + cnum(a, b, 1) + ')=\\violet{' + cnum(-b, a, 1) + '}\\quad(\\text{点 }(' + num(a, 1) + ',\\,' + num(b, 1) + ')\\to(' + num(-b || 0, 1) + ',\\,' + num(a, 1) + '))');
      const pw = ['1', 'i', '-1', '-i'][st.n];
      setHTML(R(root, 'how'), '紫の点 $iz$ は、青い点 $z$ を原点のまわりに 90° 左回りに回したもの（長さは同じ）。'
        + (st.n ? '最初の点から見ると、いまは $' + pw + '$ をかけた所（' + (90 * st.n) + '° 回転）。' : '「$\\times i$」を4回押すと1周して戻る。'));
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c;
      cgrid(g, 1);
      let a = st.a, b = st.b;
      st.trail.forEach(function (p, i) { g.dot(p[0], p[1], { r: 4, color: c.muted, stroke: false }); });
      if (st.rot) {
        const t = st.rot.ang * (1 - Math.pow(1 - st.rot.p, 2)), r = Math.hypot(a, b), a0 = Math.atan2(b, a);
        arc(g, 0, 0, r, a0, a0 + t, { color: c.violet, width: 1.5, dash: [4, 4] });
        a = r * Math.cos(a0 + t); b = r * Math.sin(a0 + t);
        g.arrow(0, 0, a, b, { color: c.primary, width: 3 });
        g.dot(a, b, { r: 7, color: c.primary });
        return;
      }
      const r = Math.hypot(a, b);
      if (r > 0.05) {
        circle(g, r, { color: c.grid });
        // iz（90° 回した点）
        g.arrow(0, 0, -b, a, { color: c.violet, width: 2.5 });
        const a0 = Math.atan2(b, a);
        arc(g, 0, 0, Math.min(0.6, r * 0.4), a0, a0 + PI / 2, { color: c.violet, width: 1.5 });
        rightMark(g, [0, 0], unit(a, b), unit(-b, a), Math.min(0.25, r * 0.2), c.violet);
        g.tex('\\violet{iz}', -b, a, { size: 14, dx: -b >= 0 ? 10 : -10, dy: -12, align: -b >= 0 ? 'left' : 'right' });
        g.arrow(0, 0, a, b, { color: c.primary, width: 3 });
        g.tex('\\blue{z}', a, b, { size: 14, dx: a >= 0 ? 12 : -12, dy: 12, align: a >= 0 ? 'left' : 'right' });
      }
    };
    plot.onResize = () => plot.invalidate();
    update();
  }

  /* ==========================================================
     6.6(1) かけ算は「伸ばして回す」
     ========================================================== */
  function initMult() {
    const root = $id('w-mult');
    const st = { z: [1.5, 0.5], w: [0.8, 1.2] };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -3.6, xmax: 3.6, yc: 0, equal: true, ratio: [1, 0.8] });
    const lim = (p) => { const r = Math.hypot(p[0], p[1]); return r > 1.8 ? [p[0] * 1.8 / r, p[1] * 1.8 / r] : p; };
    [['z', 'primary', '\\blue{z}'], ['w', 'violet', '\\violet{w}']].forEach(function (h) {
      plot.addHandle({
        get x() { return st[h[0]][0]; }, get y() { return st[h[0]][1]; }, get color() { return plot.c ? plot.c[h[1]] : '#36c'; }, r: 8,
        drag(x, y) { const p = lim([x, y]); st[h[0]] = [snap(p[0], 0.1), snap(p[1], 0.1)]; update(); },
      });
    });
    const prod = () => { const z = st.z, w = st.w; return [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]]; };
    function update() {
      const z = st.z, w = st.w, p = prod();
      const rz = Math.hypot(z[0], z[1]), rw = Math.hypot(w[0], w[1]);
      const az = Math.atan2(z[1], z[0]), aw = Math.atan2(w[1], w[0]), ap = Math.atan2(p[1], p[0]);
      tex(root, 'zw', '\\blue{z=' + cnum(z[0], z[1], 1) + '},\\ \\ \\violet{w=' + cnum(w[0], w[1], 1) + '}');
      tex(root, 'prod', 'zw=(' + cnum(z[0], z[1], 1) + ')(' + cnum(w[0], w[1], 1) + ')=\\teal{' + cnum(p[0], p[1], 2) + '}');
      tex(root, 'len', '|z|\\,|w|\\approx' + fm(rz, 2) + '\\times' + fm(rw, 2) + '\\approx\\teal{' + fm(rz * rw, 2) + '}=|zw|');
      const s = deg(az) + deg(aw), wrap = s > 180 ? s - 360 : s <= -180 ? s + 360 : s;
      tex(root, 'ang', '\\blue{' + deg(az) + '^\\circ}+\\violet{(' + deg(aw) + '^\\circ)}=\\teal{' + s + '^\\circ}' + (wrap !== s ? '\\ (=' + wrap + '^\\circ\\text{ と同じ向き})' : ''));
      plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, z = st.z, w = st.w, p = prod();
      cgrid(g, 1);
      circle(g, 1, { color: c.grid });
      const az = Math.atan2(z[1], z[0]), aw = Math.atan2(w[1], w[0]);
      // 角度の弧：z の角（青）、そこから w の角を足す（紫）、合計（緑）
      arc(g, 0, 0, 0.55, 0, az, { color: c.primary, width: 2 });
      arc(g, 0, 0, 0.8, az, az + aw, { color: c.violet, width: 2 });
      arc(g, 0, 0, 1.05, 0, az + aw, { color: c.teal, width: 1.5, dash: [4, 3] });
      g.arrow(0, 0, p[0], p[1], { color: c.teal, width: 3 });
      g.arrow(0, 0, w[0], w[1], { color: c.violet, width: 2.5 });
      g.arrow(0, 0, z[0], z[1], { color: c.primary, width: 2.5 });
      g.tex('\\teal{zw}', p[0], p[1], { size: 14, dx: p[0] >= 0 ? 10 : -10, dy: -12, align: p[0] >= 0 ? 'left' : 'right' });
      g.tex('\\blue{z}', z[0], z[1], { size: 14, dx: 12, dy: 12, align: 'left' });
      g.tex('\\violet{w}', w[0], w[1], { size: 14, dx: 12, dy: -12, align: 'left' });
    };
    update();
  }

  /* ==========================================================
     6.6(2) z'=iz：速度は位置を 90° 回したもの
     ========================================================== */
  function initMove() {
    const root = $id('w-move');
    const st = { th: 1, run: false };
    const pic = new Plot(root.querySelector('canvas.pic'), { xmin: -1.9, xmax: 1.9, yc: 0, equal: true, ratio: [0.85, 0.85] });
    const plot = new Plot(root.querySelector('canvas.graph'), { xmin: -0.3, xmax: 6.7, ymin: -1.35, ymax: 1.35, ratio: [0.85, 0.85] });
    const ctl = root.querySelector('.controls');
    const sT = slider(ctl, { tex: '\\theta', min: 0, max: 6.28, step: 0.01, value: st.th, color: 'primary', aria: '角 θ', fmt: (v) => v.toFixed(2) + '（' + deg(v) + '°）' });
    sT.on((v) => { st.th = v; st.run = false; bP.textContent = '▶ 動かす'; update(); });
    const bP = R(root, 'play');
    const anim = L.animate(root, function (dt) {
      if (!st.run) return false;
      st.th = Math.min(PI2, st.th + dt * 0.9);
      if (st.th >= PI2) { st.run = false; bP.textContent = '▶ 動かす'; }
      sT.set(+st.th.toFixed(2)); update();
      return st.run;
    });
    bP.addEventListener('click', function () { if (st.th >= PI2 - 0.01) st.th = 0; st.run = !st.run; bP.textContent = st.run ? '⏸ 止める' : '▶ つづける'; anim.kick(); });
    R(root, 'reset').addEventListener('click', function () { st.th = 0; st.run = false; bP.textContent = '▶ 動かす'; sT.set(0); update(); });
    function update() {
      const t = st.th, cs = Math.cos(t), sn = Math.sin(t);
      tex(root, 'pos', '\\blue{z}=e^{i\\cdot' + fm(t, 2) + '}=\\red{\\cos' + fm(t, 2) + '}+i\\,\\violet{\\sin' + fm(t, 2) + '}\\approx ' + cnum(cs, sn, 2));
      tex(root, 'vel', '\\amber{z\'}=iz\\approx ' + cnum(-sn, cs, 2) + '\\quad(\\text{長さ }1)');
      pic.invalidate(); plot.invalidate();
    }
    pic.draw = function (g) {
      const c = g.c, t = st.th, cs = Math.cos(t), sn = Math.sin(t);
      cgrid(g, 1);
      circle(g, 1, { color: c.grid });
      // 進んだ弧（長さ θ）
      arc(g, 0, 0, 1, 0, t, { color: c.teal, width: 4, alpha: 0.75 });
      if (t > 0.35) g.tex('\\teal{\\theta}', 1.15 * Math.cos(t / 2), 1.15 * Math.sin(t / 2), { size: 14, align: 'center' });
      // 実部・虚部への影
      g.line(cs, 0, cs, sn, { color: c.violet, width: 1.5, dash: [4, 4] });
      g.line(0, sn, cs, sn, { color: c.accent, width: 1.5, dash: [4, 4] });
      g.line(0, 0, cs, 0, { color: c.accent, width: 4, alpha: 0.8 });
      g.line(0, 0, 0, sn, { color: c.violet, width: 4, alpha: 0.8 });
      g.arrow(0, 0, cs, sn, { color: c.primary, width: 3 });
      g.arrow(cs, sn, cs - sn, sn + cs, { color: c.amber, width: 3 });
      rightMark(g, [cs, sn], [-cs, -sn], [-sn, cs], 0.13, c.amber);
      g.dot(cs, sn, { r: 6, color: c.primary });
      g.tex('\\amber{z\'=iz}', cs - sn, sn + cs, { size: 13, dx: (cs - sn) >= 0 ? 8 : -8, dy: -10, align: (cs - sn) >= 0 ? 'left' : 'right' });
      g.dot(1, 0, { r: 4, color: c.accent });
    };
    plot.draw = function (g) {
      const c = g.c, t = st.th;
      g.grid({ step: 1, stepY: 0.5, xlabel: '\\theta', ylabel: '' });
      [[PI / 2, '\\tfrac{\\pi}{2}'], [PI, '\\pi'], [3 * PI / 2, '\\tfrac{3\\pi}{2}'], [PI2, '2\\pi']].forEach(function (p) {
        g.line(p[0], g.ymin, p[0], g.ymax, { color: c.grid, width: 1, dash: [3, 4] });
        g.tex(p[1], p[0], g.ymax, { size: 12, align: 'center', dy: 10, color: c.muted });
      });
      D.curve(g, Math.cos, { x0: 0, x1: PI2, color: c.accent, width: 1.5, alpha: 0.35 });
      D.curve(g, Math.sin, { x0: 0, x1: PI2, color: c.violet, width: 1.5, alpha: 0.35 });
      if (t > 0) { D.curve(g, Math.cos, { x0: 0, x1: t, color: c.accent, width: 3 }); D.curve(g, Math.sin, { x0: 0, x1: t, color: c.violet, width: 3 }); }
      g.dot(t, Math.cos(t), { r: 5, color: c.accent });
      g.dot(t, Math.sin(t), { r: 5, color: c.violet });
      g.texPx('\\red{\\text{実部 }\\cos\\theta}\\quad\\violet{\\text{虚部 }\\sin\\theta}', g.w - 6, g.h - 4, { align: 'right', valign: 'bottom', size: 12 });
    };
    update();
  }

  /* ==========================================================
     6.6(3) テイラー展開の項を足していく
     ========================================================== */
  function fact(n) { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; }
  function initTaylor() {
    const root = $id('w-taylor');
    const st = { th: PI, n: 4 };
    const plot = new Plot(root.querySelector('canvas'), { xmin: -6, xmax: 6, ymin: -6, ymax: 6, ratio: [0.9, 0.62] });
    const ctl = root.querySelector('.controls');
    const piStr = (v) => { const k = Math.round(v / PI * 12); if (!k) return '0'; const g = (a, b) => b ? g(b, a % b) : a, d = g(k, 12); const p = k / d, q = 12 / d; return (p === 1 ? '' : p) + 'π' + (q === 1 ? '' : '/' + q); };
    const sT = slider(ctl, { tex: '\\theta', min: 0, max: PI, step: PI / 12, value: st.th, color: 'primary', aria: '角 θ', fmt: piStr });
    const sN = slider(ctl, { tex: 'n', min: 0, max: 18, step: 1, value: st.n, color: 'accent', aria: '項の数 n', fmt: (v) => v + ' 次' });
    sT.on((v) => { st.th = v; update(); });
    sN.on((v) => { st.n = v; update(); });
    // 部分和 S_0, S_1, …, S_n（S_k = Σ_{j≤k} (iθ)^j / j!）
    function sums() {
      const pts = [[0, 0]]; let x = 0, y = 0;
      for (let k = 0; k <= st.n; k++) {
        const m = Math.pow(st.th, k) / fact(k), q = k % 4;
        x += [m, 0, -m, 0][q]; y += [0, m, 0, -m][q]; pts.push([x, y]);
      }
      return pts;
    }
    function fit() {
      const pts = sums(); let x0 = -1.3, x1 = 1.3, y0 = -1.3, y1 = 1.3;
      pts.forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      const m = Math.max(x1 - x0, y1 - y0) * 0.1;
      fitEq(plot, x0 - m, x1 + m, y0 - m, y1 + 2.5 * m);
    }
    plot.onResize = fit;
    function update() {
      const pts = sums(), S = pts[pts.length - 1], cs = Math.cos(st.th), sn = Math.sin(st.th);
      tex(root, 'sum', '\\displaystyle\\sum_{k=0}^{' + st.n + '}\\frac{(i\\theta)^k}{k!}\\approx ' + cnum(S[0], S[1], 3));
      tex(root, 'goal', '\\blue{e^{i\\theta}=\\cos\\theta+i\\sin\\theta\\approx ' + cnum(cs, sn, 3) + '}');
      const err = Math.hypot(S[0] - cs, S[1] - sn);
      setHTML(R(root, 'how'), '矢印1本が1つの項。$i$ をかけるので 90° ずつ左に曲がり、長さ $\\dfrac{\\theta^n}{n!}$ はやがて急に短くなる。'
        + (err < 0.01 ? 'いまは青い点とほぼ重なっている（ずれ ' + fm(err, 3) + '）。' : '青い点までのずれは ' + fm(err, 2) + '。$n$ を増やすと近づく。')
        + (Math.abs(st.th - PI) < 1e-6 ? '　$\\theta=\\pi$ では $-1$ に近づく（$e^{i\\pi}=-1$）。' : ''));
      fit(); plot.invalidate();
    }
    plot.draw = function (g) {
      const c = g.c, pts = sums(), span = g.xmax - g.xmin;
      cgrid(g, span > 16 ? 2 : 1);
      circle(g, 1, { color: c.muted, width: 1.5 });
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1], b = pts[k], col = (k - 1) % 2 ? c.violet : c.accent;
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) * g.pxPerX < 3) continue;
        g.arrow(a[0], a[1], b[0], b[1], { color: col, width: 2.5, head: 12 });
      }
      const S = pts[pts.length - 1];
      g.dot(Math.cos(st.th), Math.sin(st.th), { r: 7, color: c.primary });
      g.dot(S[0], S[1], { r: 4, color: c.text });
      g.texPx('\\red{\\text{実部の項}}\\quad\\violet{\\text{虚部の項}}\\quad\\blue{\\bullet\\ e^{i\\theta}}', g.w - 6, 4, { align: 'right', valign: 'top', size: 12 });
    };
    update();
  }

  /* ==========================================================
     6.6(6) チャレンジ：回転させろ
     ========================================================== */
  const S3 = Math.sqrt(3);
  const ROT = [
    { name: 'i をかける', z: [2, 0], T: [0, 2],
      text: '青い点 $z=2$ を、赤い目標 $2i$ に移す $w$ は？',
      hint: '長さは $2$ のまま。角度は 0° から 90° に増える。',
      answer: '<b>$w=i$</b>（長さ $1$、角度 90°）。$2\\times i=2i$。' },
    { name: '半回転', z: [1, 2], T: [-1, -2],
      text: '$z=1+2i$ を、原点の反対側の $-1-2i$ に移す。',
      hint: '長さは同じで、向きが反対。何度回せばよい？',
      answer: '<b>$w=-1$</b>（長さ $1$、角度 180°）。$-1$ をかけるのは 180° 回転。' },
    { name: '回して伸ばす', z: [1, 1], T: [0, 2],
      text: '$z=1+i$ を $2i$ に移す。長さも角度も変わる。',
      hint: '$|z|=\\sqrt2$、偏角 45°。目標は長さ $2$、偏角 90°。長さは何倍？角度は何度増える？',
      answer: '<b>長さ $\\sqrt2\\approx1.41$、角度 45°</b>（$w=1+i$）。$\\sqrt2\\times\\sqrt2=2$、$45^\\circ+45^\\circ=90^\\circ$。確かめ：$(1+i)^2=1+2i+i^2=2i$。' },
    { name: '右回り', z: [0, 3], T: [3, 0],
      text: '$z=3i$ を $3$ に移す。',
      hint: '偏角 90° を 0° にしたい。角度はマイナスにもできる。',
      answer: '<b>$w=-i$</b>（長さ $1$、角度 $-90^\\circ$）。$3i\\times(-i)=-3i^2=3$。' },
    { name: '長さも角度も', z: [S3, 1], T: [0, 3],
      text: '$z=\\sqrt3+i$ を $3i$ に移す。',
      hint: '$|z|=\\sqrt{3+1}=2$、偏角 30°。目標は長さ $3$、偏角 90°。',
      answer: '<b>長さ $1.5$、角度 60°</b>。$2\\times1.5=3$、$30^\\circ+60^\\circ=90^\\circ$。$w=1.5(\\cos60^\\circ+i\\sin60^\\circ)=0.75+1.3i$。' },
  ];
  function initGameRot() {
    const root = $id('w-game-rot');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -4, xmax: 4, yc: 0.2, equal: true, ratio: [0.9, 0.72] });
    const st = { r: 1, ph: 0, shot: null, p: 0 };
    let game = null;
    const S = () => ROT[game ? game.k : 0];
    const ctl = root.querySelector('.controls');
    const sR = slider(ctl, { tex: '|w|', min: 0.1, max: 3, step: 0.05, value: st.r, color: 'violet', aria: 'w の長さ', fmt: (v) => v.toFixed(2) });
    const sP = slider(ctl, { tex: '\\text{角度}', min: -180, max: 180, step: 5, value: st.ph, color: 'violet', aria: 'w の角度', fmt: (v) => v + '°' });
    sR.on((v) => { st.r = v; game.formula(); });
    sP.on((v) => { st.ph = v; game.formula(); });
    const B = L.game.gameButtons(ctl, '✓ かける');
    const conf = L.game.Confetti(root, plot);
    const W = () => { const a = st.ph * PI / 180; return [st.r * Math.cos(a), st.r * Math.sin(a)]; };
    const mul = (z, w) => [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]];
    const anim = L.animate(root, function (dt) {
      if (!st.shot || st.p >= 1) return false;
      st.p = Math.min(1, st.p + dt / 0.9);
      plot.invalidate();
      if (st.p >= 1) st.shot.fin();
      return st.p < 1;
    });
    game = L.game.GameShell(root, { key: '6-6:game', stages: ROT, idle: '$|w|$ と角度を決めて「かける」',
      formula: function () {
        const w = W();
        return '\\violet{w=' + num(st.r, 2) + '(\\cos' + st.ph + '^\\circ+i\\sin' + st.ph + '^\\circ)\\approx ' + cnum(w[0], w[1], 2) + '}';
      },
      onStage(k, s) {
        st.shot = null; st.p = 0;
        B.bMain.disabled = false; B.bNext.hidden = true;
        typeset(R(root, 'mission'));
        plot.invalidate();
      } });
    B.bMain.addEventListener('click', function () {
      if (game.done || (st.shot && st.p < 1)) return;
      const s = S(), w = W(), out = mul(s.z, w);
      game.used++; game.renderThrows();
      st.p = 0;
      st.shot = { r: st.r, ph: st.ph * PI / 180, out, fin() {
        const d = Math.hypot(out[0] - s.T[0], out[1] - s.T[1]);
        if (d <= 0.12) {
          const n = 4 - game.used; game.award(n); game.done = true;
          game.result('🎉 成功！ ' + L.game.starStr(n) + '（' + game.used + ' 回目）　$zw\\approx ' + cnum(out[0], out[1], 2) + '$', 'hit');
          B.bMain.disabled = true; B.bNext.hidden = game.k >= ROT.length - 1;
          conf.fire(plot.X(s.T[0]), plot.Y(s.T[1]));
        } else {
          const lz = Math.hypot(s.z[0], s.z[1]) * st.shot.r, lt = Math.hypot(s.T[0], s.T[1]);
          let msg = '✗ $zw\\approx ' + cnum(out[0], out[1], 2) + '$。';
          msg += Math.abs(lz - lt) > 0.08 ? '長さが' + (lz > lt ? '長すぎる' : '短すぎる') + '。' : '長さはOK。';
          const da = Math.atan2(out[1], out[0]) - Math.atan2(s.T[1], s.T[0]), dd = deg(Math.atan2(Math.sin(da), Math.cos(da)));
          msg += Math.abs(dd) >= 3 ? '角度が ' + Math.abs(dd) + '° ' + (dd > 0 ? '回りすぎ' : '足りない') + '。' : '角度はOK。';
          if (game.used >= 3) { msg += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; }
          game.result(msg, 'miss');
        }
      } };
      anim.kick();
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, ROT.length - 1)));
    plot.draw = function (g) {
      const c = g.c, s = S();
      cgrid(g, 1);
      circle(g, 1, { color: c.grid });
      g.dot(s.T[0], s.T[1], { r: 9, color: c.accent, ring: true });
      g.tex('\\red{\\text{目標}}', s.T[0], s.T[1], { size: 13, dx: 14, dy: -12, align: 'left' });
      g.arrow(0, 0, s.z[0], s.z[1], { color: c.primary, width: 2.5 });
      g.tex('\\blue{z}', s.z[0], s.z[1], { size: 14, dx: 10, dy: 12, align: 'left' });
      if (st.shot) {
        // z に r^p e^{iφp} をかけながら動く道すじ
        const sh = st.shot, pts = [], r0 = Math.hypot(s.z[0], s.z[1]), a0 = Math.atan2(s.z[1], s.z[0]);
        for (let i = 0; i <= 60; i++) { const q = st.p * i / 60; pts.push([r0 * Math.pow(sh.r, q) * Math.cos(a0 + sh.ph * q), r0 * Math.pow(sh.r, q) * Math.sin(a0 + sh.ph * q)]); }
        g.poly(pts, { color: c.teal, width: 2, dash: [5, 4] });
        const e = pts[pts.length - 1];
        g.arrow(0, 0, e[0], e[1], { color: c.teal, width: 3 });
        if (st.p >= 1) g.tex('\\teal{zw}', e[0], e[1], { size: 14, dx: -10, dy: 12, align: 'right' });
      }
      conf.draw(g);
    };
    game.setStage(0);
  }

  /* ==========================================================
     確認問題の答えの図
     ========================================================== */
  function initQuizFigs() {
    document.querySelectorAll('#check canvas[data-q]').forEach(function (cv) {
      const plot = new Plot(cv, { xmin: -3, xmax: 3, yc: 1, equal: true, height: (w) => clamp(w * 0.55, 180, 260) });
      plot.draw = function (g) {
        const c = g.c;
        cgrid(g, 1);
        g.arrow(0, 0, 1, 2, { color: c.primary, width: 3 });
        g.arrow(0, 0, -2, 1, { color: c.violet, width: 3 });
        rightMark(g, [0, 0], unit(1, 2), unit(-2, 1), 0.25, c.text);
        g.tex('\\blue{z=1+2i}', 1, 2, { size: 13, dx: 8, dy: 0, align: 'left' });
        g.tex('\\violet{iz=-2+i}', -2, 1, { size: 13, dx: 0, dy: -14, align: 'center' });
      };
      plot.invalidate();
    });
  }

  D.boot([
    [initRot, 'w-rot'],
    [initMult, 'w-mult'],
    [initMove, 'w-move'],
    [initTaylor, 'w-taylor'],
    [initGameRot, 'w-game-rot'],
    [initQuizFigs, 'check'],
  ]);
})();
