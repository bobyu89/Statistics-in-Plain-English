// CH13 迴歸:年齡 vs 住院天數(虛構)散布圖。拖曳兩個方塊畫出自己的線,和最小平方線比殘差平方和(SSE)。
SIMS[13] = {
  title: '自己畫一條預測線:能贏過最小平方線嗎?',
  hint: '上下拖曳兩個黃色方塊調整你的線;拉桿選要預測的年齡',
  predict: {
    q: '用病人年齡預測住院天數。最小平方法找出的那條迴歸線,一定會通過哪一點?',
    choices: ['平均年齡與平均住院天數的交點 (X̄, Ȳ)', '年紀最大的那位病人', '最多病人擠在一起的地方'],
    answer: 0,
    why: '截距 a = Ȳ − bX̄,把 X̄ 代入 Ŷ = a + bX 剛好得到 Ȳ,所以迴歸線一定穿過 (X̄, Ȳ)。',
  },
  takeaway: '迴歸線是讓殘差平方和最小的那條線;Ŷ = a + bX 把相關變成預測,但預測一定有誤差。',

  mount(el, ctx) {
    const C = ctx.C, S = C.stats, { INK, YEL, GRN, PINK, BLUE, ACC, GREY } = C.COL;
    const CLIP = C.uid('r13c'), NP = 12, XMIN = 40, XMAX = 90, YMIN = 0, YMAX = 14, XL = 45, XR = 85;
    let pts = [], yl = 6, yr = 6, showLS = false, xq = 75;
    let focusId = null, dragId = null;

    // 虛構資料:住院天數約 = −1.5 + 0.11 × 年齡 + 誤差,四捨五入成整數天;挑相關約 .5–.85 的樣本
    function sample(r) {
      for (let k = 0; k < 200; k++) {
        pts = Array.from({ length: NP }, () => { const x = r.int(42, 88); return { x, y: C.clamp(Math.round(-1.5 + 0.11 * x + r.normal(0, 1.5)), 1, 13) }; });
        const rr = S.r(pts.map(p => p.x), pts.map(p => p.y));
        if (rr > 0.5 && rr < 0.85) break;
      }
      const my = S.mean(pts.map(p => p.y));
      yl = yr = Math.round(my * 2) / 2; // 一開始是一條平的線(每個人都猜平均天數)
    }
    sample(ctx.rng);

    let W, H, fs, sx, sy, R0, HS;
    const geom = narrow => {
      W = narrow ? 360 : 520; H = narrow ? 300 : 218; fs = narrow ? 15 : 12.5; R0 = narrow ? 5.5 : 4.8; HS = narrow ? 13 : 11;
      sx = C.scale(XMIN, XMAX, narrow ? 46 : 50, W - 12);
      sy = C.scale(YMIN, YMAX, H - (narrow ? 50 : 42), 12);
    };
    geom(false);

    el.innerHTML = C.svg({ w: W, h: H, label: '年齡與住院天數散布圖:每個圓點是一位病人;兩個黃色方塊可以上下拖曳,改變你的預測線', cls: 'sim-drag' });
    const svg = el.querySelector('svg');
    const sl = C.slider({ label: '代入年齡 X 做預測', min: XMIN, max: XMAX, step: 1, value: xq, fmt: v => v + ' 歲', onInput: v => { xq = v; update(); } });
    el.append(sl.el);
    const lsBtn = C.btn('顯示最小平方線', () => { showLS = !showLS; update(); }, { pressed: false });
    ctx.tools.append(lsBtn);
    ctx.reroll(r => { sample(r); update(); }, '重新抽 12 位病人');

    const mine = () => { const b = (yr - yl) / (XR - XL); return { a: yl - b * XL, b }; };
    const sse = (a, b) => pts.reduce((s, p) => s + (p.y - (a + b * p.x)) ** 2, 0);
    function calc() {
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y), R = S.regression(xs, ys), my = S.mean(ys);
      const sst = ys.reduce((s, y) => s + (y - my) ** 2, 0), u = mine();
      const sseLS = sse(R.a, R.b);
      return { R, mx: S.mean(xs), my, sst, u, sseU: sse(u.a, u.b), sseLS, r2: 1 - sseLS / sst };
    }

    const fy = v => +sy(v).toFixed(1), fx = v => +sx(v).toFixed(1);
    function render() {
      const st = calc(), show = ctx.isRevealed(), { a, b } = st.u;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const narrow = W < 400;
      let g = '';
      const yt = narrow ? [0, 4, 8, 12] : [0, 2, 4, 6, 8, 10, 12, 14];
      yt.forEach(t => { g += C.L(sx(XMIN), fy(t), sx(XMAX), fy(t), { c: '#ececea', w: 1 }); });
      g += C.axisY(sy, sx(XMIN), yt, { size: fs });
      g += C.axisX(sx, sy(YMIN), C.ticks(XMIN, XMAX, narrow ? 5 : 10), { size: fs });
      g += C.T(sx(XMAX), sy(YMIN) - 6, '年齡(歲)', { size: fs, a: 'end', fill: '#444' });
      const my0 = +((sy(YMIN) + sy(YMAX)) / 2).toFixed(1);
      g += C.T(14, my0, '住院天數', { size: fs, fill: '#444', attr: `transform="rotate(-90 14 ${my0})"` });
      // 猜完才畫:(X̄, Ȳ)
      if (show) {
        g += C.L(fx(st.mx), sy(YMIN), fx(st.mx), sy(YMAX), { c: GREY, w: 1.2, dash: '3 4' }) + C.L(sx(XMIN), fy(st.my), sx(XMAX), fy(st.my), { c: GREY, w: 1.2, dash: '3 4' });
      }
      // 殘差(觀察值 − 你的線的預測值)
      pts.forEach(p => { const yh = a + b * p.x; g += C.L(fx(p.x), fy(p.y), fx(p.x), fy(C.clamp(yh, YMIN, YMAX)), { c: ACC, w: 1.8 }); });
      // 最小平方線
      const clipLine = (A, B) => { const y0 = A + B * XMIN, y1 = A + B * XMAX; return [y0, y1]; };
      g += `<clipPath id="${CLIP}"><rect x="${sx(XMIN)}" y="${sy(YMAX)}" width="${sx(XMAX) - sx(XMIN)}" height="${sy(YMIN) - sy(YMAX)}"/></clipPath><g clip-path="url(#${CLIP})">`;
      if (showLS) { const [y0, y1] = clipLine(st.R.a, st.R.b); g += C.L(sx(XMIN), fy(y0), sx(XMAX), fy(y1), { w: 2.4, dash: '8 5', c: '#1f8a3b' }); }
      const [u0, u1] = clipLine(a, b);
      g += C.L(sx(XMIN), fy(u0), sx(XMAX), fy(u1), { w: 2.4 });
      // 預測的年齡
      g += C.L(fx(xq), sy(YMIN), fx(xq), sy(YMAX), { c: '#2a7be4', w: 1.4, dash: '2 3' });
      g += C.Cc(fx(xq), fy(a + b * xq), 5, { fill: YEL, w: 1.6 });
      if (showLS) g += C.Cc(fx(xq), fy(st.R.a + st.R.b * xq), 5, { fill: GRN, w: 1.6 });
      g += '</g>';
      pts.forEach(p => { g += C.Cc(fx(p.x), fy(p.y), R0, { fill: BLUE, w: 1.5 }); });
      if (show) {
        const cx = fx(st.mx), cy = fy(st.my);
        g += `<path d="M${cx - 7} ${cy}L${cx + 7} ${cy}M${cx} ${cy - 7}L${cx} ${cy + 7}" stroke="${INK}" stroke-width="3"/>` + C.Cc(cx, cy, 4, { fill: PINK, w: 1.6 });
        g += C.T(cx + 8, cy - 9, '(X̄, Ȳ)', { size: fs, w: 700, a: 'start', attr: 'paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"' });
      }
      // 兩個可拖曳的方塊
      [[0, XL, yl], [1, XR, yr]].forEach(([id, x, y]) => {
        const on = id === focusId || id === dragId, cx = fx(x), cy = fy(y);
        g += `<g class="sim-dot${on ? ' is-focus' : ''}" data-id="${id}" tabindex="0" role="slider" aria-label="你的線在 ${x} 歲的預測天數" aria-valuemin="${YMIN}" aria-valuemax="${YMAX}" aria-valuenow="${y}" aria-valuetext="${C.fmt(y, 1)} 天">${C.hit(cx, cy, 22)}${C.R(cx - HS / 2, cy - HS / 2, HS, HS, { fill: YEL, w: 1.8, rx: 2 }).replace('<rect', '<rect class="h13"')}</g>`;
      });
      svg.innerHTML = g;
      svg.dataset.pts = JSON.stringify(pts.map(p => [p.x, p.y])); // 給自動檢查核對數字用
      svg.querySelectorAll('.is-focus rect').forEach(r => { r.setAttribute('stroke', '#2a7be4'); r.setAttribute('stroke-width', '3.5'); });
      if (focusId !== null) { const f = svg.querySelector(`[data-id="${focusId}"]`); if (f && document.activeElement !== f) f.focus({ preventScroll: true }); }
    }

    const eq = (a, b) => `Ŷ = ${C.fmt(a, 2)} ${b < 0 ? '−' : '+'} ${C.fmt(Math.abs(b), 3)}X`;
    function results() {
      const st = calc(), { a, b } = st.u, yhU = a + b * xq, yhL = st.R.a + st.R.b * xq;
      let html = C.nums([
        ['你的 SSE', C.fmt(st.sseU, 1), 'yel'],
        ['最小 SSE', C.fmt(st.sseLS, 1), 'grn'],
        ['R²', C.fmtR(st.r2, 2), 'lilac'],
        [`${xq} 歲預測`, `${C.fmt(yhL, 1)} 天<span>你的線 ${C.fmt(yhU, 1)} 天</span>`, 'blue'],
      ]);
      html += `<p>你的線 ${eq(a, b)};最小平方線 <b>${eq(st.R.a, st.R.b)}</b>,代入 ${xq} 歲得 ${C.fmt(yhL, 1)} 天。</p>`;
      const extra = st.sseU - st.sseLS, pct = st.sseLS > 0 ? extra / st.sseLS * 100 : 0;
      let txt;
      if (pct < 1) txt = `你的線幾乎就是最小平方線(SSE 只多 ${C.fmt(extra, 1)}),怎麼拖都不會比 ${C.fmt(st.sseLS, 1)} 更小。年齡可以解釋住院天數 ${C.fmt(st.r2 * 100, 0)}% 的變異(R²)。`;
      else txt = `桃紅色直線是殘差(實際 − 預測)。你的線殘差平方和比最小平方線多 ${C.fmt(pct, 0)}%。最小平方線的斜率表示年齡每多 1 歲,預測多住 ${C.fmt(st.R.b, 2)} 天。`;
      html += C.plain(txt);
      ctx.result(html);
      lsBtn.setAttribute('aria-pressed', String(showLS)); lsBtn.textContent = showLS ? '隱藏最小平方線' : '顯示最小平方線';
    }
    function update() { render(); results(); }

    // ---- 拖曳:點左半邊抓左方塊、右半邊抓右方塊(手機上不用點得很準)
    const toPt = e => { const k = svg.getScreenCTM(); if (!k) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(k.inverse()); };
    const setY = (id, v) => { v = C.clamp(Math.round(v * 10) / 10, YMIN, YMAX); if (id) yr = v; else yl = v; };
    svg.addEventListener('pointerdown', e => {
      const p = toPt(e); if (!p) return;
      // 手機:手指要按在黃色方塊上才拖;按在空白處讓頁面照常上下捲動
      const hitDot = e.target.closest && e.target.closest('.sim-dot');
      if (e.pointerType === 'touch' && !hitDot) return;
      e.preventDefault(); dragId = hitDot ? +hitDot.dataset.id : sx.inv(p.x) < (XL + XR) / 2 ? 0 : 1; focusId = dragId; svg.setPointerCapture(e.pointerId);
      setY(dragId, sy.inv(p.y)); update();
    });
    svg.addEventListener('pointermove', e => { if (dragId === null) return; const p = toPt(e); if (!p) return; setY(dragId, sy.inv(p.y)); update(); });
    const end = () => { if (dragId === null) return; dragId = null; update(); };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    // ---- 鍵盤:↑ → 加 0.1 天、↓ ← 減 0.1 天、PageUp/PageDown 改 1 天
    svg.addEventListener('keydown', e => {
      const t = e.target.closest && e.target.closest('.sim-dot'); if (!t) return;
      const id = +t.dataset.id, cur = id ? yr : yl;
      const step = { ArrowUp: 0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowLeft: -0.1, PageUp: 1, PageDown: -1 }[e.key];
      if (step === undefined && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault(); focusId = id;
      setY(id, e.key === 'Home' ? YMIN : e.key === 'End' ? YMAX : cur + step); update();
    });
    svg.addEventListener('focusin', e => { const t = e.target.closest && e.target.closest('.sim-dot'); if (t && focusId !== +t.dataset.id) { focusId = +t.dataset.id; render(); } });
    svg.addEventListener('focusout', () => setTimeout(() => { if (focusId !== null && dragId === null && !svg.contains(document.activeElement)) { focusId = null; render(); } }, 0));

    ctx.onResize(w => { const nar = w < 460; if (nar !== (W < 400)) { geom(nar); render(); } });
    ctx.onReveal(() => update());
    update();
  },
};
