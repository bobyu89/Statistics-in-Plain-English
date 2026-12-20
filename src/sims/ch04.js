// CH04 常態分布:收縮壓的常態曲線,拉桿改平均數與 SD,塗出 68/95/99.7%;拖曳切點看「≥ 切點」的面積。
// 切到「右偏資料」:500 位病人的虛構收縮壓(右偏),用常態分布估計的比例和實際比例差多少。
// 資料全部是虛構的練習數字;寫法照 src/sims/ch02.js(見 docs/SIMS.md)。
const CH04_LO = 60, CH04_HI = 200, CH04_N = 500;
const CH04_CALC = {
  // 右偏的收縮壓:98 + 12 × Gamma(2)(兩個指數分布相加),取到小數一位
  skewData(r) {
    return Array.from({ length: CH04_N }, () => {
      const g = -Math.log((1 - r()) * (1 - r()));
      return Math.round((98 + 12 * g) * 10) / 10;
    });
  },
  // 常態估計 P(X ≥ c) 與實際比例
  compare(C, xs, c) {
    const m = C.stats.mean(xs), s = C.stats.sd(xs);
    const actual = xs.filter(x => x >= c).length / xs.length;
    const normal = C.dist.normSf((c - m) / s);
    const in2 = xs.filter(x => Math.abs(x - m) <= 2 * s).length / xs.length;
    const low2 = xs.filter(x => x <= m - 2 * s).length / xs.length;
    return { m, s, actual, normal, in2, low2 };
  },
};

SIMS[4] = {
  title: '收縮壓的常態曲線:面積就是比例',
  hint: '拉動平均數和 SD,拖曳粉紅切點;再切到「右偏資料」',
  predict: {
    q: '500 位病人的收縮壓右偏(少數人特別高,虛構)。照常態分布,「≥ 平均數 + 2 SD」約占 2.3%。實際比例比較可能是?',
    choices: ['差不多 2.3%', '比 2.3% 多', '比 2.3% 少'],
    answer: 1,
    why: '右偏的長尾在高血壓那端,遠端的人比常態預期的多;另一端相反:低於平均數 − 2 SD 的人幾乎沒有,常態卻說有 2.3%。',
  },
  takeaway: '常態曲線下的面積就是比例;資料偏態時照常態算,長尾那端會低估、另一端會高估。',
  _calc: CH04_CALC,

  mount(el, ctx) {
    const C = ctx.C, S = C.stats, D = C.dist, { INK, PINK, YEL, BLUE, GRN, LILAC, GREY } = C.COL;
    let mode = 'norm', mu = 120, sd = 12, cut = 140, cutSkew = null, data = CH04_CALC.skewData(ctx.rng), dragging = false, kb = false;
    let W = 520, H = 236, fs = 12, narrow = false, sx = null;
    // 簡報頁比較矮:寬版用更扁的 580 × 204
    const geom = nar => { narrow = nar; W = nar ? 360 : ctx.mode === 'slide' ? 580 : 520; H = nar ? 282 : ctx.mode === 'slide' ? 204 : 236; fs = nar ? 15 : 12; sx = C.scale(CH04_LO, CH04_HI, nar ? 18 : 24, W - (nar ? 18 : 24)); };
    geom(false);

    el.innerHTML = C.svg({ w: W, h: H, label: '收縮壓的常態曲線,可以左右拖曳粉紅色切點', cls: 'sim-drag' });
    const svg = el.querySelector('svg');
    // 切點只會左右移:讓手機上下滑過圖時照常捲動頁面(.sim-drag 預設已是 pan-y;這裡再寫一次,明示這張圖不需要上下拖)
    svg.style.touchAction = 'pan-y';
    const seg = C.seg([{ v: 'norm', label: '常態曲線' }, { v: 'skew', label: '右偏資料' }], mode, v => { mode = v; update(); }, { label: '切換資料' });
    ctx.tools.append(seg.el);
    const slM = C.slider({ label: '平均數 μ', min: 100, max: 140, step: 1, value: mu, fmt: v => v + ' mmHg', onInput: v => { mu = v; update(); } });
    const slS = C.slider({ label: '標準差 SD', min: 5, max: 25, step: 1, value: sd, fmt: v => v + ' mmHg', onInput: v => { sd = v; update(); } });
    el.append(slM.el, slS.el);
    ctx.reroll(r => { data = CH04_CALC.skewData(r); cutSkew = null; update(); }, '重新抽資料');
    const reroll = ctx.tools.querySelector('.sim-reroll');

    const stats = () => { const m = S.mean(data), s = S.sd(data); return { m, s }; };
    const curCut = () => mode === 'norm' ? cut : cutSkew;
    const setCut = v => { v = C.clamp(Math.round(v), 80, 190); if (mode === 'norm') cut = v; else cutSkew = v; };

    function render() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const show = ctx.isRevealed(), axY = H - (narrow ? 54 : 46), topY = narrow ? 76 : 52, c = curCut();
      let m, s, ymax, g = '';
      if (mode === 'norm') { m = mu; s = sd; ymax = D.normPdf(0, 0, Math.min(s, 14)) * 1.08; }
      else { ({ m, s } = stats()); }
      // 右偏資料的直方圖(每 5 mmHg 一格,高度 = 密度)
      let bins = [];
      if (mode === 'skew') {
        const wb = 5; bins = Array.from({ length: (CH04_HI - CH04_LO) / wb }, (_, i) => ({ a: CH04_LO + i * wb, k: 0 }));
        data.forEach(x => { const i = Math.floor((x - CH04_LO) / wb); if (i >= 0 && i < bins.length) bins[i].k++; });
        ymax = Math.max(...bins.map(b => b.k / (data.length * wb)), D.normPdf(0, 0, s)) * 1.08;
      }
      const sy = C.scale(0, ymax, axY, topY), pdf = x => D.normPdf(x, m, s), lo = CH04_LO, hi = CH04_HI;
      if (mode === 'norm') {
        // 68/95/99.7 三層塗色
        [[3, GRN], [2, YEL], [1, BLUE]].forEach(([k, fill]) => { const a = Math.max(lo, m - k * s), b = Math.min(hi, m + k * s); g += C.P(C.curve(pdf, sx, sy, a, b, 80, true), { fill, w: 0 }); });
        // 切點右邊的面積
        if (c < hi) g += C.P(C.curve(pdf, sx, sy, Math.max(c, lo), hi, 80, true), { fill: PINK, w: 0, op: 0.9 });
        g += C.P(C.curve(pdf, sx, sy, lo, hi, 200));
        // 上方三條括號:±1/±2/±3 SD 內的比例
        [[1, '68%'], [2, '95%'], [3, '99.7%']].forEach(([k, lab], i) => {
          const y = (narrow ? 16 : 12) + i * (narrow ? 17 : 13), a = Math.max(lo, m - k * s), b = Math.min(hi, m + k * s);
          // 超出橫軸範圍的那端不畫端點短線(括號其實還沒結束)
          g += C.L(sx(a).toFixed(1), y, sx(b).toFixed(1), y, { w: 1.4 });
          if (m - k * s >= lo) g += C.L(sx(a).toFixed(1), y - 3, sx(a).toFixed(1), y + 3, { w: 1.4 });
          if (m + k * s <= hi) g += C.L(sx(b).toFixed(1), y - 3, sx(b).toFixed(1), y + 3, { w: 1.4 });
          g += C.T(sx(m).toFixed(1), y - 2, lab, { size: narrow ? fs : fs - 1, w: 700, attr: 'paint-order="stroke" stroke="#fcfcfa" stroke-width="4"' });
        });
      } else {
        bins.forEach(b => { if (b.k) g += C.R(sx(b.a).toFixed(1), sy(b.k / (data.length * 5)).toFixed(1), (sx(b.a + 5) - sx(b.a)).toFixed(1), (axY - sy(b.k / (data.length * 5))).toFixed(1), { fill: b.a + 5 <= c ? LILAC : PINK, w: 1 }); });
        g += `<path d="${C.curve(pdf, sx, sy, lo, hi, 200)}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-dasharray="6 4"/>`;
        g += C.pill(W - 150, narrow ? 16 : 14, show ? '虛線 = 用 X̄ 和 SD 畫的常態曲線' : '虛線 = 常態曲線', '#fff', { size: fs, within: [2, W - 2] });
      }
      g += C.axisX(sx, axY, C.ticks(lo, hi, narrow ? 5 : 7), { size: fs, x0: sx(lo), x1: sx(hi) });
      g += C.T(W / 2, H - 6, '收縮壓(mmHg)', { size: fs, fill: '#333' });
      // 平均數虛線
      g += C.L(sx(m).toFixed(1), axY, sx(m).toFixed(1), (mode === 'norm' ? sy(pdf(m)) : topY - 8).toFixed(1), { dash: '3 3', w: 1.2 });
      // 可拖曳的切點
      const cx = sx(c).toFixed(1), pct = mode === 'norm' ? D.normSf((c - m) / s) : data.filter(x => x >= c).length / data.length;
      g += C.L(cx, topY - 6, cx, axY, { w: 2.4 });
      g += `<g class="sim-dot${dragging || kb ? ' is-focus' : ''}" data-cut="1" tabindex="0" role="slider" aria-label="切點(收縮壓)" aria-valuemin="80" aria-valuemax="190" aria-valuenow="${c}" aria-valuetext="${c} mmHg,${C.fmt(pct * 100, 1)}% 在切點以上">${C.hit(cx, topY - 6, 22)}${C.Cc(cx, topY - 6, narrow ? 9 : 8, { fill: PINK, w: 2 })}</g>`;
      g += C.pill(sx(c) + (sx(c) > W * 0.6 ? -1 : 1) * (narrow ? 70 : 66), topY - 6, `≥ ${c}:${C.fmt(pct * 100, 1)}%`, PINK, { size: fs, within: [2, W - 2] });
      svg.innerHTML = g;
      if (dragging || kb) { const f = svg.querySelector('[data-cut]'); if (f && document.activeElement !== f) f.focus({ preventScroll: true }); }
    }
    function results() {
      const c = curCut();
      let html;
      if (mode === 'norm') {
        const z = (c - mu) / sd, p = D.normSf(z);
        html = C.nums([['μ / SD', `${mu} / ${sd}`, 'blue'], ['切點的 z', C.fmt(z, 2)], [`≥ ${c} 比例`, C.fmt(p * 100, 1) + '%', 'pink'], ['1000 人約', Math.round(p * 1000) + ' 人', 'pink']]);
        html += C.plain(`切點 ${c} mmHg 比平均數${z >= 0 ? '高' : '低'} ${C.fmt(Math.abs(z), 2)} 個 SD,粉紅面積就是 ≥ ${c} 的比例。${mu - sd}–${mu + sd} 內約 68%,${mu - 2 * sd}–${mu + 2 * sd} 內約 95%。`);
      } else {
        const r = CH04_CALC.compare(C, data, c), diff = r.actual - r.normal;
        html = C.nums([['X̄ / SD', `${C.fmt(r.m, 1)}/${C.fmt(r.s, 1)}`, 'lilac'], [`≥ ${c} 實際`, C.fmt(r.actual * 100, 1) + '%', 'pink'], [`≥ ${c} 常態算`, C.fmt(r.normal * 100, 1) + '%'], ['±2 SD 內實際', C.fmt(r.in2 * 100, 1) + '%', 'yel']]);
        const zc = (c - r.m) / r.s;
        let txt = `切點 = X̄ ${zc >= 0 ? '+' : '−'} ${C.fmt(Math.abs(zc), 1)} SD。500 人裡實際 ${Math.round(r.actual * CH04_N)} 人 ≥ ${c},常態算約 ${Math.round(r.normal * CH04_N)} 人${Math.abs(diff) < 0.005 ? ',差不多' : diff > 0 ? ',低估了' : ',高估了'}。`;
        txt += `另一端:常態說 ≤ X̄ − 2 SD 有 2.3%,實際 ${C.fmt(r.low2 * 100, 1)}%。`;
        html += C.plain(txt);
      }
      ctx.result(html);
    }
    function update() {
      if (mode === 'skew' && cutSkew === null) { const st = stats(); cutSkew = Math.round(st.m + 2 * st.s); }
      const n = mode === 'norm';
      slM.el.style.display = n ? '' : 'none'; slS.el.style.display = n ? '' : 'none'; if (reroll) reroll.style.display = n ? 'none' : '';
      render(); results();
    }

    // ---- 拖曳切點:滑鼠在圖上任何地方按下就把切點移過去
    const toX = e => { const m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m.inverse()).x; };
    // 手機:手指按在切點上就直接拖;按在空白處要等確定是「點一下」或「左右拖」才移切點,上下滑只捲頁、不動切點
    let pend = null;
    svg.addEventListener('pointerdown', e => {
      const x = toX(e); if (x === null) return;
      if (e.pointerType === 'touch' && !(e.target.closest && e.target.closest('[data-cut]'))) { pend = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x }; return; }
      e.preventDefault(); dragging = true; svg.setPointerCapture(e.pointerId); setCut(sx.inv(x)); update();
    });
    svg.addEventListener('pointermove', e => {
      if (pend && pend.id === e.pointerId) {
        const dx = Math.abs(e.clientX - pend.x0), dy = Math.abs(e.clientY - pend.y0);
        if (dy > 8 && dy >= dx) { pend = null; return; }
        if (dx > 8 && dx > dy) { pend = null; dragging = true; try { svg.setPointerCapture(e.pointerId); } catch (er) { /* 已放開 */ } }
        else return;
      }
      if (!dragging) return; const x = toX(e); if (x === null) return; setCut(sx.inv(x)); update();
    });
    const end = e => {
      if (pend && e && pend.id === e.pointerId) { const tap = e.type === 'pointerup'; const x = pend.x; pend = null; if (tap) { setCut(sx.inv(x)); update(); } return; }
      if (!dragging) return; dragging = false; render();
    };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    // ---- 鍵盤:Tab 到切點,← → 改 1 mmHg,PageUp/PageDown 改 5
    svg.addEventListener('keydown', e => {
      if (!(e.target.closest && e.target.closest('[data-cut]'))) return;
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key];
      if (step === undefined && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault(); kb = true; setCut(e.key === 'Home' ? 80 : e.key === 'End' ? 190 : curCut() + step); update();
    });

    svg.addEventListener('focusin', e => { if (e.target.closest && e.target.closest('[data-cut]')) kb = true; });
    svg.addEventListener('focusout', () => setTimeout(() => { if (!svg.contains(document.activeElement)) kb = false; }, 0));

    ctx.onResize(w => { const nar = w < 460; if (nar !== narrow) { geom(nar); render(); } });
    ctx.onReveal(() => update());
    update();
  },
};
