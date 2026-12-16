/* 解析学 2026 — 共通スクリプト
 * ヘッダー / 目次 / テーマ切替 / 数式(MathJax) / スライダー / アニメーション管理
 * 依存: MathJax 3 (CDN)。読み込めなくても操作部は動作する。
 */
(function () {
  'use strict';
  const Lab = (window.Lab = {});

  /* ---------- DOM ---------- */
  Lab.el = function (tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  Lab.$ = (sel, root) => (root || document).querySelector(sel);
  Lab.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------- 数の整形 ---------- */
  // 小数 d 桁に丸め、"-0" を避ける
  Lab.num = function (v, d) {
    d = d == null ? 2 : d;
    const k = Math.pow(10, d);
    let r = Math.round(v * k) / k;
    if (Object.is(r, -0) || r === 0) r = 0;
    return String(r);
  };
  // TeX 用: " + 3" / " - 3" (0 は空文字)
  Lab.signed = function (v, d) {
    const s = Lab.num(Math.abs(v), d);
    if (s === '0') return '';
    return (v < 0 ? ' - ' : ' + ') + s;
  };
  // 表示用マイナス記号
  Lab.minus = (s) => String(s).replace(/-/g, '−');

  /* ---------- 数式 (MathJax) ---------- */
  let mjReady = false;
  const pending = new Set();
  function renderTex(node) {
    try {
      node.replaceChildren(window.MathJax.tex2chtml(node._tex, { display: !!node._display }));
    } catch (e) {
      node.textContent = node._tex;
    }
    node._rendered = true;
  }
  let flushQueued = false;
  function queueFlush() {
    if (flushQueued) return;
    flushQueued = true;
    requestAnimationFrame(function () {
      flushQueued = false;
      try {
        window.MathJax.startup.document.clear();
        window.MathJax.startup.document.updateDocument();
      } catch (e) { /* noop */ }
    });
  }
  // node の中身を TeX で置き換える(変化がなければ何もしない)
  Lab.setTex = function (node, tex, display) {
    if (node._tex === tex && node._rendered) return;
    node._tex = tex;
    node._display = !!display;
    node._rendered = false;
    if (mjReady) { renderTex(node); queueFlush(); } else pending.add(node);
  };
  document.addEventListener('mathjax-ready', function () {
    mjReady = true;
    pending.forEach(renderTex);
    pending.clear();
    queueFlush();
  });
  // MathJax が読み込めなかった場合の保険
  setTimeout(function () {
    if (!mjReady) pending.forEach(function (n) { n.textContent = n._tex; });
  }, 8000);

  /* ---------- スライダー ---------- */
  Lab.slider = function (parent, o) {
    const row = Lab.el('div', 'ctrl');
    const lab = Lab.el('span', 'ctrl-label c-' + (o.color || 'primary'));
    const input = document.createElement('input');
    const out = Lab.el('output', 'ctrl-val');
    input.type = 'range';
    input.min = o.min; input.max = o.max; input.step = o.step; input.value = o.value;
    input.setAttribute('aria-label', o.aria || o.tex);
    row.append(lab, input, out);
    parent.append(row);
    // バー(塗り・つまみ)と右の数値を、パラメータの色にそろえる
    row.style.setProperty('--sl', 'var(--' + (o.color || 'primary') + ')');
    Lab.setTex(lab, o.tex);
    const dec = (String(o.step).split('.')[1] || '').length;
    const get = () => +(+input.value).toFixed(dec);
    const show = function () {
      const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
      input.style.setProperty('--pct', pct + '%');
      out.textContent = Lab.minus(o.fmt ? o.fmt(get()) : get().toFixed(dec));
    };
    show();
    // 値の表示は常に追従させる(on() で処理を登録していなくても数字が動くように)
    input.addEventListener('input', show);
    return {
      row, input, get,
      set(v) { input.value = v; show(); },
      on(fn) { input.addEventListener('input', function () { show(); fn(get()); }); },
    };
  };

  /* ---------- アニメーション管理 ---------- */
  // fn(dt) が false を返すと停止。kick() で再開。画面外・非表示タブでは止まる。
  Lab.reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  Lab.animate = function (target, fn) {
    let vis = true, raf = 0, last = 0;
    function loop(ts) {
      raf = 0;
      if (!vis || document.hidden) { last = 0; return; }
      const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
      last = ts;
      if (fn(dt) !== false) raf = requestAnimationFrame(loop);
      else last = 0;
    }
    function kick() { if (!raf && vis) raf = requestAnimationFrame(loop); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { vis = es[0].isIntersecting; kick(); }).observe(target);
    }
    document.addEventListener('visibilitychange', kick);
    return { kick };
  };

  /* ---------- 進み具合(★)の記録 ---------- */
  // ブラウザに保存する。キーは「章:課題」(例 '1-3:game')、値は {ステージ番号: ★の数}
  const PROG = 'calc2026-progress';
  Lab.progress = {
    all() { try { return JSON.parse(localStorage.getItem(PROG) || '{}'); } catch (e) { return {}; } },
    get(key) { return this.all()[key]; },
    set(key, val) {
      const a = this.all(); a[key] = val;
      try { localStorage.setItem(PROG, JSON.stringify(a)); } catch (e) { /* noop */ }
      document.dispatchEvent(new Event('progress'));
    },
  };
  // 節の一覧・章カードに、その章で取った★の数を表示する
  function renderStars() {
    const all = Lab.progress.all();
    Lab.$$('.chapnav a, a.chap-card').forEach(function (a) {
      const m = (a.getAttribute('href') || '').match(/(\d+-\d+)\.html$/);
      if (!m) return;
      let n = 0;
      Object.keys(all).forEach(function (k) {
        if (k.indexOf(m[1] + ':') === 0) Object.values(all[k] || {}).forEach(function (v) { n += +v || 0; });
      });
      let b = a.querySelector('.stars');
      if (n > 0) { if (!b) { b = Lab.el('span', 'stars'); a.append(b); } b.textContent = '★' + n; }
      else if (b) b.remove();
    });
  }
  document.addEventListener('progress', renderStars);

  /* ---------- テーマ ---------- */
  const root = document.documentElement;
  function isDark() {
    const t = root.dataset.theme;
    if (t) return t === 'dark';
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function applyThemeIcon(btn) { btn.textContent = isDark() ? '☀' : '☾'; btn.setAttribute('aria-label', isDark() ? 'ライトモードにする' : 'ダークモードにする'); }

  /* ---------- ヘッダー ---------- */
  function buildHeader() {
    const host = document.getElementById('site-header');
    if (!host) return;
    const base = document.currentScript ? '' : '';
    const rootPath = host.dataset.root || './';
    const cur = host.dataset.current || '';
    const pages = [
      { id: 'home', href: rootPath + 'index.html', title: 'トップ' },
      { id: 'polynomial', href: rootPath + 'polynomial/index.html', title: '多項式' },
      { id: 'explog', href: rootPath + 'explog/index.html', title: '指数・対数' },
      { id: 'trig', href: rootPath + 'trig/index.html', title: '三角関数' },
      { id: 'diff', href: rootPath + 'diff/index.html', title: '微分' },
      { id: 'integral', href: rootPath + 'integral/index.html', title: '積分' },
      { id: 'ode', href: rootPath + 'ode/index.html', title: '微分方程式' },
    ];
    host.className = 'site-header';
    host.innerHTML =
      '<div class="site-header-inner">' +
      '<a class="brand" href="' + rootPath + 'index.html"><span class="brand-mark">∫</span><span>解析学 2026</span></a>' +
      '<nav class="site-nav" aria-label="サイト内ナビゲーション"></nav>' +
      '</div>';
    const nav = host.querySelector('.site-nav');
    pages.forEach(function (p) {
      const a = Lab.el('a', '', p.title);
      a.href = p.href;
      if (p.id === cur) a.setAttribute('aria-current', 'page');
      nav.append(a);
    });
    const btn = Lab.el('button', 'icon-btn');
    btn.type = 'button';
    applyThemeIcon(btn);
    btn.addEventListener('click', function () {
      const next = isDark() ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) { /* noop */ }
      applyThemeIcon(btn);
      document.dispatchEvent(new Event('themechange'));
    });
    nav.append(btn);
    if (window.matchMedia) {
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
        applyThemeIcon(btn);
        document.dispatchEvent(new Event('themechange'));
      });
    }
  }

  /* ---------- 目次 + スクロール連動 ---------- */
  function buildToc() {
    const toc = document.getElementById('toc');
    if (!toc) return;
    const secs = Lab.$$('main section[data-toc]');
    toc.append(Lab.el('div', 'toc-title', 'このページの内容'));
    const links = secs.map(function (s) {
      const a = Lab.el('a', '', s.dataset.toc);
      a.href = '#' + s.id;
      toc.append(a);
      return a;
    });
    if (!('IntersectionObserver' in window)) return;
    const visible = new Map();
    const io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { visible.set(e.target, e.isIntersecting); });
      let idx = -1;
      secs.forEach(function (s, i) { if (visible.get(s) && idx < 0) idx = i; });
      if (idx < 0) return;
      links.forEach(function (a, i) { a.classList.toggle('active', i === idx); });
      const a = links[idx];
      if (toc.scrollWidth > toc.clientWidth && getComputedStyle(toc).flexDirection === 'row') {
        toc.scrollTo({ left: a.offsetLeft - toc.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' });
      }
    }, { rootMargin: '-25% 0px -60% 0px' });
    secs.forEach(function (s) { io.observe(s); });
  }

  // 節の一覧が横スクロール(スマホ)のとき、いまの章が見える位置まで送る
  function revealChapter() {
    const nav = document.querySelector('.chapnav'), a = nav && nav.querySelector('a.active');
    if (!a || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = a.offsetLeft - nav.clientWidth / 2 + a.clientWidth / 2;
  }

  /* 横にはみ出す表には「横にスクロールできます」の目印をつける */
  function markScrollables() {
    document.querySelectorAll('.table-wrap, .pow-table-wrap').forEach(function (w) {
      const over = w.scrollWidth > w.clientWidth + 2;
      w.classList.toggle('can-scroll', over);
      let hint = w.previousElementSibling;
      if (!hint || !hint.classList.contains('scroll-hint')) {
        if (!over) return;
        hint = document.createElement('div');
        hint.className = 'scroll-hint';
        hint.textContent = '← 表は横にスクロールできます →';
        w.parentNode.insertBefore(hint, w);
        w.addEventListener('scroll', function () { w.classList.toggle('at-end', w.scrollLeft + w.clientWidth >= w.scrollWidth - 4); }, { passive: true });
      }
      hint.hidden = !over;
    });
  }
  let scrollTimer = 0;
  function queueMarkScrollables() { clearTimeout(scrollTimer); scrollTimer = setTimeout(markScrollables, 250); }

  /* 章ページに「この節の『覚える』だけ印刷」ボタン */
  function addPrintButton() {
    const goal = document.querySelector('.goal');
    if (!goal || !document.querySelector('.sec .key')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn small print-keys-btn';
    b.textContent = '🖨 この節の「覚える」だけ印刷';
    b.addEventListener('click', function () {
      document.body.classList.add('print-keys');
      window.print();
    });
    window.addEventListener('afterprint', function () { document.body.classList.remove('print-keys'); });
    const meta = goal.querySelector('.goal-meta');
    (meta || goal).appendChild(b);
  }

  function init() {
    buildHeader();
    buildToc();
    revealChapter();
    renderStars();
    addPrintButton();
    window.addEventListener('load', revealChapter);
    window.addEventListener('load', markScrollables);
    window.addEventListener('resize', queueMarkScrollables);
    document.addEventListener('mathjax-ready', queueMarkScrollables);
    setTimeout(markScrollables, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
