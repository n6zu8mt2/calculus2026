/* 第5章 積分 — 複数の節で使う部品（window.Int）
 * 依存: assets/common.js (Lab), assets/plot.js, diff/js/diff-common.js (Diff: R, tex, boot, curve, tangent, fmt)
 *
 * 色の約束: 積分する関数 f = 青(primary)、面積の塗り = 青のうす塗り（負の部分は赤のうす塗り）、
 *           細い長方形・Δx = 赤(accent)、原始関数・面積関数 F, S = オレンジ(violet)、接線 = 緑(teal)、置換した変数 t = 茶(amber)
 *
 *   Int.integrate(f, a, b, n)          … シンプソン則による数値積分（n は偶数の分割数、既定 2000）
 *   Int.sum(f, a, b, n, mode)          … 長方形の和（mode: 'left' | 'right' | 'mid' | 'trap'）
 *   Int.fill(g, f, a, b, o)            … y=f(x) と x 軸（o.lower があれば y=o.lower(x)）の間を塗る。正は青、負は赤
 *   Int.rects(g, f, a, b, n, mode, o)  … 長方形（台形）を描き、その和を返す
 *   Int.vline(g, x, y, o)              … x 軸から高さ y までの縦線
 */
(function () {
  'use strict';
  const D = window.Diff;
  const I = {};

  I.integrate = function (f, a, b, n) {
    n = n || 2000; if (n % 2) n++;
    const h = (b - a) / n;
    let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
    return s * h / 3;
  };

  I.sum = function (f, a, b, n, mode) {
    const dx = (b - a) / n;
    let s = 0;
    for (let k = 0; k < n; k++) {
      const x0 = a + k * dx, x1 = x0 + dx;
      if (mode === 'right') s += f(x1);
      else if (mode === 'mid') s += f((x0 + x1) / 2);
      else if (mode === 'trap') s += (f(x0) + f(x1)) / 2;
      else s += f(x0);
    }
    return s * dx;
  };

  // 塗り（符号で色を変える）。o.alpha（既定 0.22）、o.lower（下の関数）、o.color / o.negColor
  I.fill = function (g, f, a, b, o) {
    o = o || {};
    const c = g.c, ctx = g.ctx, lo = o.lower || (() => 0);
    const n = o.n || Math.max(120, Math.round(Math.abs(g.X(b) - g.X(a))));
    [1, -1].forEach(function (sg) {
      ctx.save();
      ctx.globalAlpha = o.alpha == null ? 0.22 : o.alpha;
      ctx.fillStyle = sg > 0 ? (o.color || c.primary) : (o.negColor || c.accent);
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const x = a + (b - a) * i / n, y0 = lo(x), y = f(x), d = y - y0;
        const yy = sg > 0 ? (d > 0 ? y : y0) : (d < 0 ? y : y0);
        const px = g.X(x), py = g.Y(yy);
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      for (let i = n; i >= 0; i--) { const x = a + (b - a) * i / n; ctx.lineTo(g.X(x), g.Y(lo(x))); }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    });
  };

  // 長方形（mode='trap' なら台形）。o.color（線）、o.alpha（塗り）、o.dots（高さを決めた点を描く）
  I.rects = function (g, f, a, b, n, mode, o) {
    o = o || {};
    const c = g.c, ctx = g.ctx, col = o.color || c.accent, dx = (b - a) / n;
    let s = 0;
    for (let k = 0; k < n; k++) {
      const x0 = a + k * dx, x1 = x0 + dx;
      let y0, y1, xs;
      if (mode === 'trap') { y0 = f(x0); y1 = f(x1); s += (y0 + y1) / 2 * dx; }
      else {
        xs = mode === 'right' ? x1 : mode === 'mid' ? (x0 + x1) / 2 : x0;
        y0 = y1 = f(xs); s += y0 * dx;
      }
      const P = [[g.X(x0), g.Y(0)], [g.X(x0), g.Y(y0)], [g.X(x1), g.Y(y1)], [g.X(x1), g.Y(0)]];
      ctx.save();
      ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
      ctx.globalAlpha = o.alpha == null ? 0.16 : o.alpha;
      ctx.fillStyle = (y0 + y1) >= 0 ? (o.fill || col) : (o.negFill || col);
      ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = n > 80 ? 0.6 : n > 30 ? 1 : 1.5;
      ctx.stroke();
      ctx.restore();
      if (o.dots && mode !== 'trap' && n <= 40) g.dot(xs, y0, { r: 3, color: col, stroke: false });
    }
    return s;
  };

  I.vline = function (g, x, y, o) {
    o = o || {};
    g.line(x, 0, x, y, { color: o.color || g.c.muted, width: o.width || 1.2, dash: o.dash || [4, 4] });
  };

  I.fmt = D.fmt;
  window.Int = I;
})();
