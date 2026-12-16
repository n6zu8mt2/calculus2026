/* 第6章 微分方程式 — 複数の節で使う部品（window.Ode）
 * 依存: assets/common.js (Lab), assets/plot.js, diff/js/diff-common.js (Diff: R, tex, boot, curve, fmt)
 *
 * 色の約束: 解の曲線 y(t) = 青(primary)、傾きの場の矢印・右辺 f = 緑(teal)、初期条件の点 = 赤(accent)、
 *           速度 v・2つめの量 = オレンジ(violet。ode.css で上書き)、数値解の折れ線 = 赤
 *
 *   Ode.rk4(f, t0, y0, t1, n, o)     … y'=f(t,y) をルンゲ＝クッタ法で t0→t1 まで n 歩。[[t,y], …] を返す
 *                                      o.stop(t,y) が true か、値が発散したらそこで打ち切る
 *   Ode.through(g, f, t0, y0, o)     … 点 (t0,y0) を通る解を、図の左端から右端まで（前後に）計算して返す
 *   Ode.field(g, f, o)               … 傾きの場（短い線分）を描く。o.step（ピクセル間隔、既定 30）、o.color、o.alpha、o.arrow
 *   Ode.path(g, pts, o)              … 点の列を折れ線で描く（図から大きくはみ出す所で線を切る）
 */
(function () {
  'use strict';
  const D = window.Diff;
  const O = {};

  O.rk4 = function (f, t0, y0, t1, n, o) {
    o = o || {};
    const h = (t1 - t0) / n, big = o.big || 1e6, pts = [[t0, y0]];
    let t = t0, y = y0;
    for (let i = 0; i < n; i++) {
      const k1 = f(t, y), k2 = f(t + h / 2, y + h * k1 / 2), k3 = f(t + h / 2, y + h * k2 / 2), k4 = f(t + h, y + h * k3);
      const yn = y + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
      if (!isFinite(yn) || Math.abs(yn) > big) break;
      if (o.stop && o.stop(t + h, yn, y)) break;
      t += h; y = yn; pts.push([t, y]);
    }
    return pts;
  };

  O.through = function (g, f, t0, y0, o) {
    o = o || {};
    const span = g.ymax - g.ymin, big = Math.max(Math.abs(g.ymax), Math.abs(g.ymin)) + span * 2;
    const per = o.n || 500, W = g.xmax - g.xmin;
    const opt = { big, stop: o.stop };
    const nR = Math.max(1, Math.round(per * (g.xmax - t0) / W)), nL = Math.max(1, Math.round(per * (t0 - g.xmin) / W));
    const right = g.xmax > t0 ? O.rk4(f, t0, y0, g.xmax, nR, opt) : [[t0, y0]];
    const left = g.xmin < t0 ? O.rk4(f, t0, y0, g.xmin, nL, opt) : [[t0, y0]];
    return left.reverse().concat(right.slice(1));
  };

  O.field = function (g, f, o) {
    o = o || {};
    const c = g.c, ctx = g.ctx, step = o.step || 30, len = o.len || step * 0.62;
    const sx = g.w / (g.xmax - g.xmin), sy = g.h / (g.ymax - g.ymin);
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = o.color || c.teal;
    ctx.globalAlpha = o.alpha == null ? 0.55 : o.alpha;
    ctx.lineWidth = o.width || 1.6; ctx.lineCap = 'round';
    const nx = Math.floor(g.w / step), ny = Math.floor(g.h / step);
    const ox = (g.w - nx * step) / 2 + step / 2, oy = (g.h - ny * step) / 2 + step / 2;
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        const px = ox + i * step, py = oy + j * step, t = g.ix(px), y = g.iy(py), m = f(t, y);
        if (!isFinite(m)) continue;
        // 画面上の向き（縦横の縮尺の違いを考える）
        let dx = sx, dy = -m * sy;
        const d = Math.hypot(dx, dy); dx *= len / 2 / d; dy *= len / 2 / d;
        ctx.beginPath(); ctx.moveTo(px - dx, py - dy); ctx.lineTo(px + dx, py + dy); ctx.stroke();
        if (o.arrow) {
          const a = Math.atan2(dy, dx), hs = 5;
          ctx.beginPath(); ctx.moveTo(px + dx, py + dy);
          ctx.lineTo(px + dx - hs * Math.cos(a - 0.5), py + dy - hs * Math.sin(a - 0.5));
          ctx.lineTo(px + dx - hs * Math.cos(a + 0.5), py + dy - hs * Math.sin(a + 0.5));
          ctx.closePath(); ctx.fill();
        }
      }
    }
    ctx.restore();
  };

  O.path = function (g, pts, o) {
    o = o || {};
    const lim = (g.ymax - g.ymin) * 2;
    let seg = [];
    const flush = () => { if (seg.length > 1) g.poly(seg, { color: o.color || g.c.primary, width: o.width || 3, dash: o.dash, alpha: o.alpha }); seg = []; };
    pts.forEach(function (p) {
      if (!isFinite(p[1]) || p[1] > g.ymax + lim || p[1] < g.ymin - lim) { flush(); return; }
      seg.push(p);
    });
    flush();
  };

  O.fmt = D.fmt;
  window.Ode = O;
})();
