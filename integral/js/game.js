/* 第5章 積分 — ミニゲーム「積分のダム」
 * 依存: assets/common.js (Lab), assets/plot.js, assets/game.js, diff/js/diff-common.js (Diff), integral/js/int-common.js (Int)
 * 色の約束: 関数 f = 青、面積の塗り = 青のうす塗り、置換した変数 = 金
 *
 *   1. 川とダムの地図：各節のチャレンジ（'5-1:game' … '5-10:game'）の★を読んで表示。★の合計でダムの水位が上がる
 *   2. 総合ステージ「ダムを満たせ」（'5-range:game'、5ステージ）
 *   3. 章のバッジ「積分マスター」（'5-badge' に { master: 1 } を記録）
 */
(function () {
  'use strict';
  const L = window.Lab, D = window.Diff, I = window.Int;
  const { el, num, Plot } = L;
  const { starStr, GameShell, gameButtons, Confetti } = L.game;
  const R = D.R, $id = (id) => document.getElementById(id);
  const typeset = (node) => { if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function () {}); };

  /* ==========================================================
     1. 川とダムの地図
     ========================================================== */
  const MKEY = '5-range:game', BKEY = '5-badge', NSTAGE = 5;
  // id はその節のチャレンジの widget（まだないときは null → 節のページへ）
  const SPOTS = [
    { key: '5-1:game', no: '5.1', name: '電車をぴったり止めろ', skill: '速度のグラフの面積＝距離', id: 'w-game-train', x: 60, y: 64 },
    { key: '5-2:game', no: '5.2', name: '面積のグラフを選べ', skill: '微分積分学の基本定理', id: 'w-game-area', x: 140, y: 112 },
    { key: '5-3:game', no: '5.3', name: '原始関数タイムアタック', skill: '不定積分の公式', id: 'w-game-ta', x: 82, y: 184 },
    { key: '5-4:game', no: '5.4', name: '置き換えを見抜け', skill: '置換積分', id: 'w-game-sub', x: 150, y: 262 },
    { key: '5-5:game', no: '5.5', name: 'どちらを微分する？', skill: '部分積分', id: 'w-game-parts', x: 250, y: 310 },
    { key: '5-6:game', no: '5.6', name: '分解せよ', skill: '部分分数分解', id: 'w-game-pf', x: 318, y: 236 },
    { key: '5-7:game', no: '5.7', name: 'どのパターン？', skill: '三角関数の積分', id: 'w-game-pat', x: 262, y: 160 },
    { key: '5-8:game', no: '5.8', name: 'ワイングラスを作れ', skill: '回転体の体積', id: 'w-game-glass', x: 330, y: 92 },
    { key: '5-9:game', no: '5.9', name: '有限か無限か', skill: '広義積分', id: 'w-game-imp', x: 410, y: 162 },
    { key: '5-10:game', no: '5.10', name: '近似値を当てろ', skill: '数値積分', id: 'w-game-nint', x: 480, y: 68 },
  ];
  SPOTS.forEach((s) => { s.href = s.key.split(':')[0] + '.html' + (s.id ? '#' + s.id : ''); });
  const MAXS = SPOTS.length * 15;
  const sumStars = (v) => Object.values(v || {}).reduce((a, b) => a + (+b || 0), 0);
  const clearedAll = (v) => { for (let i = 1; i <= NSTAGE; i++) if (!((v || {})[i] > 0)) return false; return true; };

  function initMap() {
    const map = $id('dm-map'), pinBox = R(map, 'pins'), spotBox = $id('dm-spots'), meter = $id('dm-meter'), water = R(map, 'water');
    const pins = SPOTS.map(function (s) {
      const a = el('a', 'isl-pin', '<b>' + s.no + '</b><span></span>');
      a.href = s.href;
      a.style.left = (s.x / 600 * 100) + '%'; a.style.top = (s.y / 380 * 100) + '%';
      pinBox.append(a);
      return a;
    });
    const dam = el('a', 'isl-pin isl-pin-fort', '<b>総合</b><span></span>');
    dam.href = '#w-game-dam'; dam.style.left = (538 / 600 * 100) + '%'; dam.style.top = (150 / 380 * 100) + '%';
    pinBox.append(dam);
    const cards = SPOTS.map(function (s) {
      const a = el('a', 'isl-spot', '<span class="isl-no">' + s.no + '</span><span class="isl-nm"><b>' + s.name + '</b><small>' + s.skill + '</small></span><span class="isl-st"></span>');
      a.href = s.href;
      spotBox.append(a);
      return a;
    });
    const fcard = el('a', 'isl-spot isl-spot-fort', '<span class="isl-no">総合</span><span class="isl-nm"><b>ダムを満たせ</b><small>面積・体積・たまる水の量を計算する</small></span><span class="isl-st"></span>');
    fcard.href = '#w-game-dam';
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
      dam.querySelector('span').textContent = fc ? 'クリア' : '★' + fn;
      dam.classList.toggle('got', fc);
      dam.setAttribute('aria-label', '総合ステージ ダムを満たせ　★' + fn + ' / 15');
      fcard.querySelector('.isl-st').innerHTML = '★ ' + fn + '<small> / 15</small>';
      fcard.classList.toggle('got', fc);
      R(meter, 'total').textContent = '★ ' + tot + ' / ' + MAXS;
      R(meter, 'bar').style.width = (tot / MAXS * 100) + '%';
      // ダムの水位（湖の底 y=354 から 満水 y=202 まで）。★0 でも少しだけ水がある
      const top = 354 - (0.06 + 0.94 * tot / MAXS) * (354 - 202);
      water.setAttribute('y', top.toFixed(1)); water.setAttribute('height', (360 - top).toFixed(1));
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
    // 条件を満たしたら記録する（あとで★が消えてもバッジは残る）
    if (meets && !stored) { L.progress.set(BKEY, { master: 1 }); return; }
    const got = meets || stored;
    box.classList.toggle('got', got);
    R(box, 'bst').textContent = got ? '獲得！ おめでとう。ダムは満水です。第5章の積分をすべて使いこなしました。' : 'まだです（下の条件をすべて満たすともらえます）';
    let h = '';
    SPOTS.forEach(function (s, i) { h += '<li class="' + (okSec[i] ? 'ok' : '') + '"><a href="' + s.href + '">' + s.no + ' ' + s.name + '</a>で★1つ以上</li>'; });
    h += '<li class="' + (okFin ? 'ok' : '') + '"><a href="#w-game-dam">総合ステージ「ダムを満たせ」</a>の5ステージをすべてクリア</li>';
    R(box, 'blist').innerHTML = h;
  }

  /* ==========================================================
     2. 総合ステージ「ダムを満たせ」
     ========================================================== */
  // 数の入力（分数・かっこ・pi・π も可。∞ や inf は Infinity）
  function parseNum(str) {
    let s = String(str || '').trim().replace(/[０-９．]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
      .replace(/[−ー－]/g, '-').replace(/[／]/g, '/').replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/\s+/g, '');
    if (!s) return NaN;
    if (/^\+?(∞|inf|infinity|無限|無限大)$/i.test(s)) return Infinity;
    s = s.replace(/π|pi/gi, 'P').replace(/(\d|\))P/g, '$1*P').replace(/P(\d|\()/g, 'P*$1').replace(/P/g, '(' + Math.PI + ')');
    if (!/^[0-9.+\-*/()e]*$/.test(s)) return NaN;
    let v;
    try { v = Function('"use strict";return (' + s + ');')(); } catch (e) { return NaN; }
    return typeof v === 'number' && isFinite(v) ? v : NaN;
  }
  const near = (v, a, t) => Math.abs(v - a) <= t;

  // 各ステージの関数
  const R1 = (t) => (t < 2 ? 2 * t : t < 6 ? 4 : t < 8 ? 4 - 2 * (t - 6) : 0);   // 流れこむ速さ（台形）
  const R3 = (t) => 2 * t * Math.pow(t * t + 1, 3);
  const R4 = (t) => t * Math.exp(-t);
  const PI8 = 8 * Math.PI;

  const STAGES = [
    { name: '流れこむ雨水', unit: 'm³', ph: '例：30', view: { xmin: -0.8, xmax: 9.4, ymin: -0.7, ymax: 5.4 },
      ans: 24, tol: 0.05,
      skills: ['5.1 面積＝たまった量'],
      text: '雨が降り出すと、川からダムに水が流れこみます。流れこむ速さ $r(t)$（$\\mathrm{m^3}$/分）は図のように、$2$ 分で $4$ まで増え、$6$ 分まで一定、そのあと $2$ 分で $0$ にもどりました。<b>$8$ 分間にたまった水の量</b>は何 $\\mathrm{m^3}$？',
      hint: '速さのグラフの下の面積が、たまった量（5.1節の「距離＝速度のグラフの面積」と同じ）。三角形・長方形・三角形に分けよう。',
      answer: '<b>$24\\ \\mathrm{m^3}$</b><br>たまった量 $=\\displaystyle\\int_0^8r(t)\\,dt$ ＝ グラフの下の面積。<br>$\\dfrac12\\times2\\times4+4\\times4+\\dfrac12\\times2\\times4=4+16+4=24$<br>（台形の公式 $\\dfrac{(4+8)\\times4}{2}=24$ でもよい）',
      judge(v) {
        if (near(v, 24, this.tol)) return [true, '💧 水が流れこんだ！'];
        if (near(v, 32, 0.05)) return [false, '$4\\times8=32$ は、ずっと速さ $4$ だったときの量。はじめと終わりは速さが小さいので、三角形の部分を考えよう。'];
        if (near(v, 16, 0.05)) return [false, 'それは真ん中の長方形だけ。両側の三角形（増えるとき・減るとき）にも水は流れこんでいます。'];
        if (near(v, 4, 0.05)) return [false, '$4$ は流れこむ<b>速さ</b>（1分あたり）。たまった<b>量</b>は、グラフの面積です。'];
        return [false, v > 24 ? '多すぎる！ グラフの面積を計算し直そう。' : '少なすぎる！ グラフの面積を計算し直そう。'];
      } },
    { name: '放水路の断面', unit: 'm²', ph: '例：1/2', view: { xmin: -1.6, xmax: 1.6, ymin: -0.35, ymax: 1.45 },
      ans: 4 / 3, tol: 0.005,
      skills: ['5.1 区分求積 $\\int_0^1x^2dx$', '5.2 基本定理', '5.8 2曲線の間の面積'],
      text: 'ダムの水を流す放水路の断面は、放物線 $y=x^2$ の形の溝です（単位は m）。この溝に、高さ $y=1$ まで水が流れています。<b>水の部分の断面積</b>（$y=x^2$ と $y=1$ で囲まれた部分）は何 $\\mathrm{m^2}$？',
      hint: '水の部分は、上の線 $y=1$ と下の線 $y=x^2$ の間。$\\displaystyle\\int_{-1}^{1}(1-x^2)\\,dx$ を計算しよう。',
      answer: '<b>$\\dfrac43\\ \\mathrm{m^2}$</b>（$\\approx1.333$）<br>$y=x^2$ と $y=1$ の交点は $x=\\pm1$。<br>$\\displaystyle\\int_{-1}^{1}(1-x^2)\\,dx=\\left[x-\\frac{x^3}{3}\\right]_{-1}^{1}$<br>$=\\left(1-\\dfrac13\\right)-\\left(-1+\\dfrac13\\right)=\\dfrac23+\\dfrac23=\\dfrac43$<br>（たて $1$・横 $2$ の長方形 $2$ から、放物線の下の面積 $2\\times\\frac13=\\frac23$ を引いても $\\frac43$）',
      judge(v) {
        if (near(v, 4 / 3, this.tol)) return [true, '🌊 放水路の大きさが決まった！'];
        if (near(v, 2 / 3, 0.005)) return [false, '$\\dfrac23$ は、放物線の<b>下</b>（土の部分）の面積か、水の<b>右半分</b>だけの面積。水は放物線の上で、$-1\\leqq x\\leqq1$ 全体です。'];
        if (near(v, 1 / 3, 0.005)) return [false, '$\\displaystyle\\int_0^1x^2dx=\\frac13$ は、放物線の下の右半分だけ。水の部分は $\\displaystyle\\int_{-1}^1(1-x^2)\\,dx$。'];
        if (near(v, 2, 0.005)) return [false, '$2$ は長方形（たて $1$・横 $2$）全体。放物線の下の部分を引こう。'];
        return [false, v > 4 / 3 ? '大きすぎる。' : '小さすぎる。'];
      } },
    { name: 'ポンプで給水', unit: 'm³', ph: '例：2.5', view: { xmin: -0.12, xmax: 1.2, ymin: -1.5, ymax: 17.5 },
      ans: 15 / 4, tol: 0.01,
      skills: ['5.4 置換積分', '5.2 定積分'],
      text: 'ポンプで水を送ります。送る速さは $r(t)=2t(t^2+1)^3$（$\\mathrm{m^3}$/分）。<b>$0\\leqq t\\leqq1$ の1分間に送った水の量</b> $\\displaystyle\\int_0^1 2t(t^2+1)^3\\,dt$ は何 $\\mathrm{m^3}$？',
      hint: '$\\amber{u}=t^2+1$ とおくと $d\\amber{u}=2t\\,dt$。$t$ が $0\\to1$ のとき、$\\amber{u}$ は $1\\to2$ に変わる（積分範囲も変える）。',
      answer: '<b>$\\dfrac{15}{4}=3.75\\ \\mathrm{m^3}$</b><br>$\\amber{u}=t^2+1$ とおくと $d\\amber{u}=2t\\,dt$。$t:0\\to1$ のとき $\\amber{u}:1\\to2$。<br>$\\displaystyle\\int_0^12t(t^2+1)^3\\,dt=\\int_1^2\\amber{u}^3\\,d\\amber{u}=\\left[\\frac{\\amber{u}^4}{4}\\right]_1^2$<br>$=\\dfrac{16}{4}-\\dfrac14=\\dfrac{15}{4}$',
      judge(v) {
        if (near(v, 15 / 4, this.tol)) return [true, '⛽ ポンプの給水量ぴったり！'];
        if (near(v, 1 / 4, 0.005)) return [false, '積分範囲を $\\amber{u}$ に合わせて変えた？ $t:0\\to1$ のとき、$\\amber{u}=t^2+1$ は $1\\to2$ です。'];
        if (near(v, 4, 0.01)) return [false, '$\\left[\\dfrac{\\amber{u}^4}{4}\\right]$ の下端の値 $\\dfrac14$ を引き忘れていない？'];
        if (near(v, 15 / 8, 0.01) || near(v, 15 / 2, 0.01)) return [false, '$d\\amber{u}=2t\\,dt$ なので、$2t\\,dt$ はそのまま $d\\amber{u}$ になります（$2$ でわったりかけたりしない）。'];
        return [false, v > 15 / 4 ? '多すぎる。' : '少なすぎる。'];
      } },
    { name: '降りやまない雨', unit: '千m³', ph: '例：0.5', view: { xmin: -0.6, xmax: 10.5, ymin: -0.06, ymax: 0.46 },
      ans: 1, tol: 0.005,
      skills: ['5.5 部分積分', '5.9 広義積分'],
      text: '長雨で、$t$ 時間後に流れこむ速さは $r(t)=te^{-t}$（千 $\\mathrm{m^3}$/時）。雨は弱まりながらも<b>いつまでも</b>降りやみません。それでも、たまる水の合計 $\\displaystyle\\int_0^\\infty te^{-t}\\,dt$ は有限でしょうか？ 有限なら何千 $\\mathrm{m^3}$？（無限なら <code>inf</code> と入力）',
      hint: '部分積分：$t$ を微分、$e^{-t}$ を積分。$\\displaystyle\\int te^{-t}dt=-te^{-t}-\\int(-e^{-t})\\,dt$。最後に上端を $b$ にして $b\\to\\infty$（$be^{-b}\\to0$）。',
      answer: '<b>$1$ 千 $\\mathrm{m^3}$</b>（有限）<br>部分積分で $\\displaystyle\\int te^{-t}\\,dt=-te^{-t}+\\int e^{-t}\\,dt=-te^{-t}-e^{-t}+C$（$C$ は積分定数）。<br>$\\displaystyle\\int_0^bte^{-t}\\,dt=\\Bigl[-(t+1)e^{-t}\\Bigr]_0^b=1-(b+1)e^{-b}$<br>$b\\to\\infty$ で $(b+1)e^{-b}\\to0$（$e^{b}$ のほうがずっと速く大きくなる）なので、合計は $1$。',
      judge(v) {
        if (v === Infinity) return [false, 'いつまでも降るけれど、$e^{-t}$ が速く $0$ に近づくので、合計は<b>有限</b>です（5.9節）。部分積分で計算してみよう。'];
        if (near(v, 1, this.tol)) return [true, '☔ 降りやまない雨でも、ダムはあふれない！'];
        if (near(v, 0, 0.005)) return [false, '$\\bigl[-te^{-t}\\bigr]_0^\\infty=0$ だけで終わっていない？ 部分積分の後ろの項 $\\displaystyle\\int_0^\\infty e^{-t}\\,dt$ を忘れずに。'];
        if (near(v, -1, 0.005)) return [false, '符号が逆。$r(t)\\geqq0$ なので、たまる量は正です。$-\\displaystyle\\int(-e^{-t})\\,dt=+\\int e^{-t}\\,dt$。'];
        if (near(v, 2, 0.005)) return [false, '$\\displaystyle\\int_0^\\infty e^{-t}\\,dt=1$ を2回足していない？ $\\bigl[-te^{-t}\\bigr]_0^\\infty$ は $0$ です。'];
        return [false, v > 1 ? '多すぎる。' : '少なすぎる。'];
      } },
    { name: '貯水タンク', unit: 'm³', ph: '例：3pi', view: { xmin: -0.7, xmax: 5, ymin: -2.7, ymax: 2.7 },
      ans: PI8, tol: 0.05,
      skills: ['5.8 回転体の体積', '5.3 不定積分の公式'],
      text: '予備の貯水タンクは、曲線 $y=\\sqrt x$（$0\\leqq x\\leqq4$、単位は m）を $x$ 軸のまわりに1回転させた形です。<b>タンクの容積</b>は何 $\\mathrm{m^3}$？（<code>8pi</code> のように $\\pi$ を使って入れてもよい）',
      hint: '回転体の体積は $V=\\pi\\displaystyle\\int_a^b\\{f(x)\\}^2\\,dx$。断面は半径 $\\sqrt x$ の円なので、面積は $\\pi(\\sqrt x)^2=\\pi x$。',
      answer: '<b>$8\\pi\\approx25.13\\ \\mathrm{m^3}$</b><br>$x$ での断面は半径 $\\sqrt x$ の円で、面積 $\\pi(\\sqrt x)^2=\\pi x$。<br>$V=\\displaystyle\\int_0^4\\pi x\\,dx=\\pi\\left[\\frac{x^2}{2}\\right]_0^4=\\pi\\cdot\\frac{16}{2}=8\\pi$',
      judge(v) {
        if (near(v, PI8, this.tol)) return [true, '🛢 タンクの容積ぴったり！'];
        if (near(v, 8, 0.01)) return [false, '$\\pi$ を忘れていない？ 断面は円なので、面積は $\\pi r^2$。'];
        if (near(v, 16 * Math.PI / 3, 0.05) || near(v, 16 / 3, 0.01)) return [false, '$\\pi\\displaystyle\\int\\sqrt x\\,dx$ になっていない？ 断面の円の面積は $\\pi(\\sqrt x)^2$、つまり<b>2乗</b>します。'];
        if (near(v, 16 * Math.PI, 0.05)) return [false, '$\\displaystyle\\int_0^4x\\,dx=\\left[\\frac{x^2}{2}\\right]_0^4=8$。$\\frac12$ を忘れていない？'];
        return [false, v > PI8 ? '大きすぎる。' : '小さすぎる。'];
      } },
  ];

  function initGameDam() {
    const root = $id('w-game-dam'), ctl = root.querySelector('.controls');
    const plot = new Plot(root.querySelector('canvas'), { xmin: -1, xmax: 9, ymin: -1, ymax: 5, ratio: [0.85, 0.52] });

    const box = el('div', 'ang-row');
    const lab = el('label', 'ang-lab', '答え');
    const inp = document.createElement('input');
    inp.type = 'text'; inp.className = 'ang-in'; inp.id = 'dam-ans'; lab.htmlFor = inp.id;
    inp.setAttribute('autocomplete', 'off');
    const unit = el('span', 'ang-lab', '');
    box.append(lab, inp, unit);
    ctl.append(box);
    const B = gameButtons(ctl, '✔ 決定');
    const conf = Confetti(root, plot);

    const st = { tries: [] };
    const S = () => STAGES[game.k];
    const game = GameShell(root, { key: MKEY, stages: STAGES, idle: '紙と電卓で計算して、答えを入れよう',
      formula: function () {
        const v = parseNum(inp.value);
        return v === Infinity ? '\\text{答え}=\\infty' : isFinite(v) ? '\\text{答え}=' + num(v, 4) : '\\text{答え}=\\ ?';
      },
      onStage(k, s) {
        st.tries = [];
        inp.value = ''; inp.disabled = false; inp.placeholder = s.ph;
        unit.textContent = s.unit;
        B.bMain.disabled = false; B.bNext.hidden = true;
        R(root, 'skills').innerHTML = '<span class="lbl-sm">使う道具</span>' + s.skills.map((x) => '<span class="isl-skill">' + x + '</span>').join('');
        typeset(R(root, 'skills')); typeset(R(root, 'mission'));
        plot.setView(s.view);
      } });
    inp.addEventListener('input', () => game.formula());
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });

    function go() {
      const s = S();
      if (game.done || game.used >= game.max) return;
      const v = parseNum(inp.value);
      if (!(isFinite(v) || v === Infinity)) { game.result('数を入れてください（例：1.25、4/3、8pi）。', 'miss'); return; }
      game.used++; game.renderThrows();
      st.tries.push(v);
      const r = s.judge(v);
      if (r[0]) {
        const n = 4 - game.used; game.award(n); game.done = true; B.bMain.disabled = true; inp.disabled = true;
        B.bNext.hidden = game.k >= STAGES.length - 1;
        let m = r[1] + ' ' + starStr(n) + '（' + game.used + ' 回目）';
        if (clearedAll(L.progress.get(MKEY))) m += '　🏞 ダムが満たされた！ 下の「章のバッジ」を見てみよう。';
        game.result(m, 'hit');
        plot.invalidate();
        const p = goal(game.k);
        conf.fire(plot.X(p[0]), plot.Y(p[1]));
      } else {
        let m = r[1];
        if (game.used >= game.max) { m += '　― 3回使い切りました。「答えと解説」を見てから「やり直す」！'; B.bMain.disabled = true; inp.disabled = true; }
        else inp.focus({ preventScroll: true });
        game.result(m, 'miss');
        plot.invalidate();
      }
    }
    B.bMain.addEventListener('click', go);
    B.bRetry.addEventListener('click', () => game.setStage(game.k));
    B.bNext.addEventListener('click', () => game.setStage(Math.min(game.k + 1, STAGES.length - 1)));

    // クリアしたときの紙吹雪の場所
    const goal = (k) => [[4, 2], [0, 0.6], [0.7, 6], [1.5, 0.15], [2, 0]][k];
    // 最後に入れた答え（右上に表示）
    function lastTry(g) {
      if (!st.tries.length) return;
      const v = st.tries[st.tries.length - 1], s = S();
      const vs = v === Infinity ? '\\infty' : num(v, 4);
      g.texPx('\\text{あなたの答え：}' + vs + '\\text{ ' + s.unit.replace('³', '').replace('²', '') + '}' + (s.unit.indexOf('³') >= 0 ? '^3' : s.unit.indexOf('²') >= 0 ? '^2' : ''),
        g.w - 8, 8, { align: 'right', valign: 'top', size: 13, color: game.done ? g.c.teal : g.c.accent });
    }
    function areaLabel(g, s, x, y) { g.tex(s, x, y, { align: 'center', size: 16, color: g.c.primary }); }

    function draw1(g) {
      g.grid({ step: 1, stepY: 1, xlabel: 't\\ (分)', ylabel: 'r' });
      I.fill(g, R1, 0, 8, { alpha: game.done ? 0.35 : 0.16 });
      D.curve(g, R1, { x0: 0, x1: 9, color: g.c.primary, width: 3 });
      g.tex('r(t)', 6.6, R1(6.6), { color: g.c.primary, size: 14, align: 'left', dx: 8, dy: -8 });
      if (game.done) { areaLabel(g, '24\\ \\mathrm{m^3}', 4, 2); [2, 6].forEach((x) => g.line(x, 0, x, 4, { color: g.c.muted, width: 1, dash: [4, 4] })); }
      else areaLabel(g, '\\text{たまった量}=\\ ?', 4, 2);
      lastTry(g);
    }
    function draw2(g) {
      const c = g.c, ctx = g.ctx, f = (x) => x * x;
      // 土（溝のまわり）
      ctx.save(); ctx.beginPath(); ctx.moveTo(g.X(g.xmin), g.h); ctx.lineTo(g.X(g.xmin), g.Y(1.25));
      for (let i = 0; i <= 80; i++) { const x = -1.12 + 2.24 * i / 80; ctx.lineTo(g.X(x), g.Y(Math.min(1.25, f(x)))); }
      ctx.lineTo(g.X(g.xmax), g.Y(1.25)); ctx.lineTo(g.X(g.xmax), g.h); ctx.closePath();
      ctx.fillStyle = c.brown; ctx.globalAlpha = 0.25; ctx.fill(); ctx.restore();
      g.grid({ step: 0.5, stepY: 0.5, xlabel: 'x', ylabel: 'y' });
      I.fill(g, () => 1, -1, 1, { lower: f, alpha: game.done ? 0.4 : 0.22 });
      g.line(-1, 1, 1, 1, { color: c.primary, width: 2, dash: [6, 4] });
      D.curve(g, f, { x0: -1.12, x1: 1.12, color: c.brown, width: 3 });
      g.tex('y=x^2', -1.1, f(1.1), { color: c.brown, size: 14, align: 'right', dx: -6 });
      g.tex('y=1', 1, 1, { color: c.primary, size: 14, align: 'left', dx: 8, dy: 10 });
      areaLabel(g, game.done ? '\\dfrac43\\ \\mathrm{m^2}' : '\\text{水の面積}=\\ ?', 0.3, 0.72);
      lastTry(g);
    }
    function draw3(g) {
      const c = g.c;
      g.grid({ step: 0.25, stepY: 4, xlabel: 't\\ (分)', ylabel: 'r' });
      I.fill(g, R3, 0, 1, { alpha: game.done ? 0.35 : 0.16 });
      D.curve(g, R3, { x0: 0, x1: 1.08, color: c.primary, width: 3 });
      g.tex('r(t)=2t(t^2+1)^3', 0.96, R3(0.96), { color: c.primary, size: 14, align: 'right', dx: -10, dy: -4, avoid: true });
      if (game.done) {
        areaLabel(g, '\\dfrac{15}{4}\\ \\mathrm{m^3}', 0.87, 3);
        g.tex('\\amber{u=t^2+1:\\ 1\\to2}', 0.05, 12, { size: 14, align: 'left' });
      } else areaLabel(g, '\\text{送った量}=\\ ?', 0.72, 11);
      lastTry(g);
    }
    function draw4(g) {
      const c = g.c;
      g.grid({ step: 1, stepY: 0.1, xlabel: 't\\ (時間)', ylabel: 'r' });
      I.fill(g, R4, 0, g.xmax, { alpha: game.done ? 0.35 : 0.16 });
      D.curve(g, R4, { x0: 0, x1: g.xmax, color: c.primary, width: 3 });
      g.tex('r(t)=te^{-t}', 1.7, R4(1.7), { color: c.primary, size: 14, align: 'left', dx: 10, dy: -6 });
      g.arrow(7.6, 0.08, 10.1, 0.08, { color: c.muted, width: 2, head: 10 });
      g.tex('\\text{いつまでも}\\ \\to\\infty', 8.8, 0.08, { color: c.muted, size: 13, align: 'center', dy: -14 });
      areaLabel(g, game.done ? '\\text{合計 }1\\text{ 千}\\mathrm{m^3}' : '\\text{合計}=\\ ?', 2.6, 0.2);
      lastTry(g);
    }
    function draw5(g) {
      const c = g.c, ctx = g.ctx, f = Math.sqrt;
      g.grid({ step: 1, stepY: 1, xlabel: 'x', ylabel: 'y' });
      // タンクの影（回転体）
      ctx.save(); ctx.beginPath();
      for (let i = 0; i <= 80; i++) { const x = 4 * i / 80; const px = g.X(x), py = g.Y(f(x)); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      for (let i = 80; i >= 0; i--) { const x = 4 * i / 80; ctx.lineTo(g.X(x), g.Y(-f(x))); }
      ctx.closePath(); ctx.fillStyle = c.primary; ctx.globalAlpha = game.done ? 0.32 : 0.14; ctx.fill(); ctx.restore();
      // 断面の円（だ円で描く）
      [1, 2, 3, 4].forEach(function (x) {
        const ry = g.Y(0) - g.Y(f(x)), rx = Math.max(4, ry * 0.28);
        ctx.save(); ctx.strokeStyle = x === 4 ? c.primary : c.muted; ctx.lineWidth = x === 4 ? 2 : 1; if (x < 4) ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.ellipse(g.X(x), g.Y(0), rx, ry, 0, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
      });
      D.curve(g, f, { x0: 0, x1: 4, color: c.primary, width: 3 });
      D.curve(g, (x) => -f(x), { x0: 0, x1: 4, color: c.primary, width: 1.6, dash: [6, 4] });
      g.tex('y=\\sqrt x', 1.4, f(1.4), { color: c.primary, size: 14, align: 'right', dx: -4, dy: -14 });
      if (game.done) {
        g.line(2, 0, 2, f(2), { color: c.accent, width: 2 });
        g.tex('\\red{r=\\sqrt x}', 2, f(2) / 2, { size: 13, align: 'left', dx: 6 });
        g.tex('V=8\\pi\\ \\mathrm{m^3}', 2.5, -2.3, { color: c.primary, size: 16, align: 'center' });
      }
      lastTry(g);
    }
    const DRAW = [draw1, draw2, draw3, draw4, draw5];
    plot.draw = function (g) { DRAW[game.k](g); conf.draw(g); };
    game.setStage(0);
  }

  D.boot([
    [initMap, 'dm-map'],
    [initGameDam, 'w-game-dam'],
  ]);
})();
