/* 第6章 微分方程式 — ミニゲーム「軌道の宇宙」
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff)
 *
 *   1. 航路の地図：各節のチャレンジ（'6-1:game' … '6-10:game'）の★を読んで表示。★の合計で探査機が航路を進む
 *   2. 総合ステージ「探査機を届けろ」（'6-probe:game'、5ステージ）
 *   3. 章のバッジ「微分方程式マスター」（'6-badge' に { master: 1 } を記録）
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff;
  const { el, num, slider, Plot } = L;
  const { starStr, GameShell, gameButtons, Confetti } = L.game;
  const R = D.R, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };
  const fm = (v, d) => D.fmt(v, d == null ? 2 : d);

  /* ==========================================================
     1. 航路の地図
     ========================================================== */
  const MKEY = '6-probe:game', BKEY = '6-badge', NSTAGE = 5;
  const SPOTS = [
    { key: '6-1:game', no: '6.1', name: '解はどれ？', skill: '代入して確かめる', id: 'w-game-which', x: 70, y: 330 },
    { key: '6-2:game', no: '6.2', name: '何年前の化石？', skill: '半減期と $y\'=ky$', id: 'w-game-fossil', x: 150, y: 300 },
    { key: '6-3:game', no: '6.3', name: '点滴の量をねらえ', skill: '1階線形と定常状態', id: 'w-game-drip', x: 230, y: 285 },
    { key: '6-4:game', no: '6.4', name: '分けて積分せよ', skill: '変数分離形', id: 'w-game-sep', x: 330, y: 280 },
    { key: '6-5:game', no: '6.5', name: '周期をそろえろ', skill: '単振動の周期', id: 'w-game-period', x: 410, y: 250 },
    { key: '6-6:game', no: '6.6', name: '回転させろ', skill: '複素数のかけ算', id: 'w-game-rot', x: 405, y: 170 },
    { key: '6-7:game', no: '6.7', name: 'ドアを静かに閉めろ', skill: '臨界減衰', id: 'w-game-door', x: 340, y: 120 },
    { key: '6-8:game', no: '6.8', name: 'ブランコをこげ', skill: '共振', id: 'w-game-swing', x: 240, y: 115 },
    { key: '6-9:game', no: '6.9', name: '流行のピークを下げろ', skill: 'SIR モデル', id: 'w-game-sir', x: 160, y: 150 },
    { key: '6-10:game', no: '6.10', name: '探査機を基地に帰せ', skill: '数値解法の精度', id: 'w-game-orbit', x: 110, y: 80 },
  ];
  SPOTS.forEach((s) => { s.href = s.key.split(':')[0] + '.html#' + s.id; });
  const FIN = { x: 520, y: 70 };
  const MAXS = SPOTS.length * 15;
  const sumStars = (v) => Object.values(v || {}).reduce((a, b) => a + (+b || 0), 0);
  const clearedAll = (v) => { for (let i = 1; i <= NSTAGE; i++) if (!((v || {})[i] > 0)) return false; return true; };

  function initMap() {
    const map = $id('sp-map'), pinBox = R(map, 'pins'), spotBox = $id('sp-spots'), meter = $id('sp-meter');
    const route = R(map, 'route'), probe = R(map, 'probe');
    const pins = SPOTS.map(function (s) {
      const a = el('a', 'isl-pin', '<b>' + s.no + '</b><span></span>');
      a.href = s.href;
      a.style.left = (s.x / 600 * 100) + '%'; a.style.top = (s.y / 380 * 100) + '%';
      pinBox.append(a);
      return a;
    });
    const fin = el('a', 'isl-pin isl-pin-fort', '<b>総合</b><span></span>');
    fin.href = '#w-game-probe'; fin.style.left = (FIN.x / 600 * 100) + '%'; fin.style.top = (FIN.y / 380 * 100) + '%';
    pinBox.append(fin);
    const cards = SPOTS.map(function (s) {
      const a = el('a', 'isl-spot', '<span class="isl-no">' + s.no + '</span><span class="isl-nm"><b>' + s.name + '</b><small>' + s.skill + '</small></span><span class="isl-st"></span>');
      a.href = s.href;
      spotBox.append(a);
      return a;
    });
    typeset(spotBox);
    const fcard = el('a', 'isl-spot isl-spot-fort', '<span class="isl-no">総合</span><span class="isl-nm"><b>探査機を届けろ</b><small>速さと向きを決めて、軌道を計算する</small></span><span class="isl-st"></span>');
    fcard.href = '#w-game-probe';
    spotBox.append(fcard);

    function render() {
      const all = L.progress.all();
      let tot = 0;
      SPOTS.forEach(function (s, i) {
        const n = sumStars(all[s.key]);
        tot += n;
        pins[i].querySelector('span').textContent = '★' + n;
        pins[i].classList.toggle('got', n > 0);
        pins[i].setAttribute('aria-label', s.no + ' ' + s.name + '　★' + n + ' / 15');
        cards[i].querySelector('.isl-st').innerHTML = '★ ' + n + '<small> / 15</small>';
        cards[i].classList.toggle('got', n > 0);
      });
      const fi = all[MKEY], fn = sumStars(fi), fc = clearedAll(fi);
      fin.querySelector('span').textContent = fc ? 'クリア' : '★' + fn;
      fin.classList.toggle('got', fc);
      fin.setAttribute('aria-label', '総合ステージ 探査機を届けろ　★' + fn + ' / 15');
      fcard.querySelector('.isl-st').innerHTML = '★ ' + fn + '<small> / 15</small>';
      fcard.classList.toggle('got', fc);
      R(meter, 'total').textContent = '★ ' + tot + ' / ' + MAXS;
      R(meter, 'bar').style.width = (tot / MAXS * 100) + '%';
      // 探査機の位置：航路の長さ × ★の割合
      if (route.getTotalLength) {
        const len = route.getTotalLength(), d = len * Math.min(1, tot / MAXS), p = route.getPointAtLength(d), q = route.getPointAtLength(Math.min(len, d + 1));
        const ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
        probe.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
      }
      renderBadge(all);
    }
    document.addEventListener('progress', render);
    render();
  }

  /* ---------- 章のバッジ ---------- */
  function renderBadge(all) {
    const box = document.querySelector('.isl-badge');
    if (!box) return;
    const okSec = SPOTS.map((s) => sumStars(all[s.key]) > 0), okFin = clearedAll(all[MKEY]);
    const meets = okSec.every(Boolean) && okFin;
    const stored = !!(all[BKEY] && all[BKEY].master);
    if (meets && !stored) { L.progress.set(BKEY, { master: 1 }); return; }
    const got = meets || stored;
    box.classList.toggle('got', got);
    R(box, 'bst').textContent = got ? '獲得！ おめでとう。探査機は目標の惑星に着きました。第6章の微分方程式をすべて使いこなしました。' : 'まだです（下の条件をすべて満たすともらえます）';
    let h = '';
    SPOTS.forEach(function (s, i) { h += '<li class="' + (okSec[i] ? 'ok' : '') + '"><a href="' + s.href + '">' + s.no + ' ' + s.name + '</a>で★1つ以上</li>'; });
    h += '<li class="' + (okFin ? 'ok' : '') + '"><a href="#w-game-probe">総合ステージ「探査機を届けろ」</a>の5ステージをすべてクリア</li>';
    R(box, 'blist').innerHTML = h;
  }

  /* ==========================================================
     2. 総合ステージ「探査機を届けろ」
     ========================================================== */
  // 基地 (1,0) から速さ v0・向き deg（外向き 0°、真上 90°）で打ち出し、RK4 で飛ばす
  function fly(v0, deg) {
    const h = 0.004, T = 40, a = deg * Math.PI / 180;
    let s = [1, 0, v0 * Math.cos(a), v0 * Math.sin(a)];
    const F = (s) => { const r3 = Math.pow(s[0] * s[0] + s[1] * s[1], 1.5); return [s[2], s[3], -s[0] / r3, -s[1] / r3]; };
    const add = (p, q, k) => p.map((v, i) => v + k * q[i]);
    const pts = [[1, 0]]; let end = 'time';
    for (let t = 0; t < T; t += h) {
      const k1 = F(s), k2 = F(add(s, k1, h / 2)), k3 = F(add(s, k2, h / 2)), k4 = F(add(s, k3, h));
      s = s.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
      pts.push([s[0], s[1]]);
      const r = Math.hypot(s[0], s[1]);
      if (r < 0.12) { end = 'crash'; break; }
      if (r > 8) { end = 'away'; break; }
    }
    return { pts, end };
  }
  const STAGES = [
    { name: '反対側の基地', T: [-1, 0],
      skills: ['6.5 円運動', '6.10 ルンゲ＝クッタ法'],
      text: '惑星の軌道の<b>反対側</b> $(-1,\\ 0)$ にある基地へ。基地の惑星と同じ円軌道に乗せよう。',
      hint: '円軌道では、引力 $\\dfrac1{r^2}$ が向心力 $\\dfrac{v^2}{r}$ になる。$r=1$ なら $v=?$ 向きは進行方向（90°）。',
      answer: '<b>速さ $1$、向き 90°</b>。$r=1$ の円軌道では $v^2=\\dfrac1r=1$。半周（時間 $\\pi$）で反対側に着く。' },
    { name: '内側の基地', T: [-0.5, 0],
      skills: ['エネルギー保存', '面積速度一定'],
      text: '恒星に近い軌道の基地 $(-0.5,\\ 0)$ へ。少し<b>減速</b>して、内側に落ちていく楕円に乗せる。',
      hint: '90° で打ち出すと、反対側（距離 $R$）での速さは $\\dfrac{v_0}{R}$。エネルギー保存 $\\dfrac12v_0^2-1=\\dfrac12\\left(\\dfrac{v_0}{R}\\right)^2-\\dfrac1R$ を解くと $v_0^2=\\dfrac{2R}{R+1}$。',
      answer: '<b>速さ約 $0.82$、向き 90°</b>。$v_0^2=\\dfrac{2\\times0.5}{1.5}=\\dfrac23$、$v_0\\approx0.816$。' },
    { name: '外側の基地', T: [-2, 0],
      skills: ['エネルギー保存', '面積速度一定'],
      text: '外側の軌道の基地 $(-2,\\ 0)$ へ。<b>加速</b>して、外へふくらむ楕円に乗せる（ホーマン軌道）。',
      hint: 'ステージ2 と同じ式 $v_0^2=\\dfrac{2R}{R+1}$ で、$R=2$。',
      answer: '<b>速さ約 $1.15$、向き 90°</b>。$v_0^2=\\dfrac43$、$v_0\\approx1.155$。実際の探査機も、この形の楕円で外側の惑星へ向かう。' },
    { name: '真上の基地', T: [0, 2],
      skills: ['脱出速度', '軌道の式（楕円・放物線）'],
      text: '基地の真上、恒星から距離 $2$ の点 $(0,\\ 2)$ にある宇宙ステーションへ。',
      hint: '90° で打ち出したとき、4分の1周した所（真上）の距離は $v_0^2$ になる（軌道の式 $r=\\dfrac{v_0^2}{1+e\\cos\\theta}$ で $\\theta=90^\\circ$）。',
      answer: '<b>速さ約 $1.41$（$=\\sqrt2$）、向き 90°</b>。これは<b>脱出速度</b>：$\\dfrac12v_0^2-1=0$ なので、二度と戻らない放物線の軌道。' },
    { name: '遠い基地', T: [-3, 0],
      skills: ['エネルギー保存', '6.10 誤差の小さい計算'],
      text: '遠い軌道の基地 $(-3,\\ 0)$ へ。ほんの少しのずれで外れる。計算してからぴったり合わせよう。',
      hint: '$v_0^2=\\dfrac{2R}{R+1}$ で $R=3$。小数第2位まで合わせる。',
      answer: '<b>速さ約 $1.22$、向き 90°</b>。$v_0^2=\\dfrac64=1.5$、$v_0\\approx1.2247$。遠くへ行くほど、速さの小さなずれが大きく効く。' },
  ];

  function initGameProbe() {
    const root = $id('w-game-probe'), ctl = root.querySelector('.controls');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -3.6, xmax: 1.8, yc: 0.2, equal: true, ratio: [0.9, 0.6] });
    const st = { v: 0.9, a: 90, shot: null, p: 0 };
    const sv = slider(ctl, { tex: 'v_0', min: 0.5, max: 1.6, step: 0.01, value: st.v, color: 'accent', aria: 'はじめの速さ', fmt: (v) => v.toFixed(2) });
    const sa = slider(ctl, { tex: '\\text{向き}', min: 0, max: 180, step: 1, value: st.a, color: 'violet', aria: '打ち出す向き', fmt: (v) => v + '°' });
    sv.on((v) => { st.v = +v.toFixed(2); game.formula(); plot.invalidate(); });
    sa.on((v) => { st.a = v; game.formula(); plot.invalidate(); });
    const B = gameButtons(ctl, '🚀 打ち出す');
    const conf = Confetti(root, plot);
    const S = () => STAGES[game.k];
    const anim = L.animate(root, function (dt) {
      if (!st.shot || st.p >= 1) return false;
      st.p = Math.min(1, st.p + dt / 3);
      plot.invalidate();
      if (st.p >= 1) st.shot.fin();
      return st.p < 1;
    });
    const game = GameShell(root, { key: MKEY, stages: STAGES, idle: '速さと向きを決めて「打ち出す」',
      formula: () => 'v_0=' + num(st.v, 2) + ',\\ \\ \\text{向き }' + st.a + '^\\circ,\\ \\ \\tfrac12v_0^2-1=' + fm(st.v * st.v / 2 - 1, 3),
      onStage(k, s) {
        st.shot = null; st.p = 0;
        B.bMain.disabled = false; B.bNext.hidden = true;
        R(root, 'skills').innerHTML = '<span class="lbl-sm">使う道具</span>' + s.skills.map((x) => '<span class="isl-skill">' + x + '</span>').join('');
        typeset(R(root, 'skills')); typeset(R(root, 'mission'));
        plot.invalidate();
      } });
    B.bMain.addEventListener('click', function () {
      if (game.done || (st.shot && st.p < 1)) return;
      const s = S(), f = fly(st.v, st.a);
      // 目標にいちばん近づいた所（そこで止める）
      let best = Infinity, bi = f.pts.length - 1;
      f.pts.forEach(function (q, i) { const d = Math.hypot(q[0] - s.T[0], q[1] - s.T[1]); if (d < best) { best = d; bi = i; } });
      const hit = best <= 0.15;
      game.used++; game.renderThrows();
      st.p = 0;
      st.shot = { pts: hit ? f.pts.slice(0, bi + 1) : f.pts, fin() {
        if (hit) {
          const n = 4 - game.used; game.award(n); game.done = true;
          let m = '🎉 到着！ ' + starStr(n) + '（' + game.used + ' 回目）　目標とのずれ ' + fm(best, 3);
          if (clearedAll(L.progress.get(MKEY))) m += '　🪐 すべての基地に届けた！ 下の「章のバッジ」を見てみよう。';
          game.result(m, 'hit');
          B.bMain.disabled = true; B.bNext.hidden = game.k >= STAGES.length - 1;
          conf.fire(plot.X(s.T[0]), plot.Y(s.T[1]));
        } else {
          let m = '✗ ' + (f.end === 'crash' ? '恒星に落ちてしまった。' : f.end === 'away' ? '遠くへ飛び去ってしまった。' : '') + 'いちばん近づいたときのずれ ' + fm(best, 2) + '（0.15 以内で成功）。';
          if (game.used >= game.max) { m += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; game.done = true; }
          game.result(m, 'miss');
        }
      } };
      anim.kick();
    });
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, STAGES.length - 1)));
    plot.draw = function (g) {
      const c = g.c, ctx = g.ctx, s = S();
      g.grid({ step: 1, labels: false });
      // 惑星の円軌道
      ctx.save(); ctx.strokeStyle = c.muted; ctx.setLineDash([4, 5]); ctx.lineWidth = 1.2;
      [1, Math.hypot(s.T[0], s.T[1])].forEach((r) => { ctx.beginPath(); ctx.arc(g.X(0), g.Y(0), r * g.pxPerX, 0, 2 * Math.PI); ctx.stroke(); });
      ctx.setLineDash([]); ctx.fillStyle = c.amber; ctx.beginPath(); ctx.arc(g.X(0), g.Y(0), 13, 0, 2 * Math.PI); ctx.fill();
      ctx.restore();
      g.dot(1, 0, { r: 6, color: c.accent });
      g.dot(s.T[0], s.T[1], { r: 0.15 * g.pxPerX, color: c.teal, ring: true });
      g.tex('\\teal{\\text{目標}}', s.T[0], s.T[1], { size: 12, align: 'center', dy: -0.15 * g.pxPerX - 10 });
      // 打ち出す向きの矢印
      const a = st.a * Math.PI / 180;
      g.arrow(1, 0, 1 + 0.5 * st.v * Math.cos(a), 0.5 * st.v * Math.sin(a), { color: c.violet, width: 2.5 });
      if (st.shot) {
        const pts = st.shot.pts, n = Math.max(1, Math.round((pts.length - 1) * st.p));
        const sub = []; for (let i = 0; i <= n; i += 3) sub.push(pts[i]); sub.push(pts[n]);
        g.poly(sub, { color: c.primary, width: 2.5 });
        g.dot(pts[n][0], pts[n][1], { r: 5, color: c.primary });
      }
      conf.draw(g);
    };
    game.setStage(0);
  }

  D.boot([
    [initMap, 'sp-map'],
    [initGameProbe, 'w-game-probe'],
  ]);
})();
