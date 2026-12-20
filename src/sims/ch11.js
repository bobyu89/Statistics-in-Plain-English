// CH11 多因子 ANOVA:2 × 2(衛教方式 × 年齡層)交互作用圖。拖曳 4 個細格平均數,看主要效果與交互作用怎麼變。
// 資料全部是虛構的練習數字;F 值假設每格 20 人、各格 SD = 10 分(平衡設計)。
SIMS[11] = {
  title: '衛教方式 × 年齡層:兩條線交叉代表什麼?',
  hint: '上下拖曳四個圓點(細格平均數),或按按鈕換情境',
  predict: {
    q: '比較兩種衛教(傳統單張、互動影片)在兩個年齡層的自我照顧分數。如果畫出來兩條線交叉成 X 形,代表什麼?',
    choices: ['有交互作用:哪種衛教比較好,要看是哪個年齡層', '兩種衛教都沒有效果,因為平均起來互相抵銷', '只有年齡層的主要效果,衛教方式不重要'],
    answer: 0,
    why: '線交叉表示影片和傳統的差距在兩個年齡層方向相反。主要效果可能接近 0,但不代表衛教方式不重要,而是效果要看年齡層。',
  },
  takeaway: '兩條線不平行就是交互作用;有交互作用時,先看細格平均數,不要只報主要效果。',

  mount(el, ctx) {
    const C = ctx.C, D = C.dist, { INK, BLUE, PINK, YEL, GREY } = C.COL;
    const N = 20, SD = 10, LO = 30, HI = 100; // 每格人數、各格 SD(假設值)、分數範圍
    const GROUPS = ['傳統單張', '互動影片'], AGES = ['65 歲以下', '65 歲以上'];
    const FILL = [BLUE, PINK];
    const PRESETS = {
      par: { label: '平行(無交互作用)', m: [[62, 54], [74, 66]] },
      cross: { label: '交叉', m: [[60, 72], [76, 56]] },
      one: { label: '只有一組有效', m: [[60, 58], [78, 60]] },
    };
    let m = PRESETS.par.m.map(r => r.slice()); // m[衛教][年齡]
    let W, H, sx, sy, fs, R0, X0, X1;
    const geom = narrow => {
      W = narrow ? 360 : 520; H = narrow ? 300 : 236; fs = narrow ? 15 : 12.5; R0 = narrow ? 11 : 9;
      X0 = narrow ? 110 : 170; X1 = narrow ? 290 : 400;
      sy = C.scale(LO, HI, H - (narrow ? 62 : 48), narrow ? 44 : 38);
      sx = j => j ? X1 : X0;
    };
    geom(false);
    let focusId = null, dragId = null;

    el.innerHTML = C.svg({ w: W, h: H, label: '交互作用圖:橫軸是年齡層,兩條線是兩種衛教方式;四個圓點可以上下拖曳', cls: 'sim-drag' });
    const svg = el.querySelector('svg');
    const btns = Object.entries(PRESETS).map(([k, p]) => C.btn(p.label, () => { m = p.m.map(r => r.slice()); update(); }, { cls: 'sim-btn-ghost' }));
    ctx.tools.append(...btns);

    const mean = a => (a[0] + a[1]) / 2;
    function calc() {
      const G = (m[0][0] + m[0][1] + m[1][0] + m[1][1]) / 4;
      const rowM = [mean(m[0]), mean(m[1])], colM = [mean([m[0][0], m[1][0]]), mean([m[0][1], m[1][1]])];
      const gap = [m[1][0] - m[0][0], m[1][1] - m[0][1]]; // 影片 − 傳統,在各年齡層
      const dA = rowM[1] - rowM[0], dB = colM[1] - colM[0], I = gap[0] - gap[1];
      // 平衡 2 × 2:SS_A = n·b·Σ(Ā−G)²、SS_B = n·a·Σ(B̄−G)²、SS_AB = n·ΣΣ(細格 − Ā − B̄ + G)²
      let ssA = 0, ssB = 0, ssAB = 0;
      for (let i = 0; i < 2; i++) ssA += N * 2 * (rowM[i] - G) ** 2;
      for (let j = 0; j < 2; j++) ssB += N * 2 * (colM[j] - G) ** 2;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) ssAB += N * (m[i][j] - rowM[i] - colM[j] + G) ** 2;
      const dfW = 4 * (N - 1), msW = SD * SD; // 各格 SD 都是 10 → 合併組內變異數 = 100
      const F = [ssA / msW, ssB / msW, ssAB / msW];
      return { G, rowM, colM, gap, dA, dB, I, F, p: F.map(f => D.pF(f, 1, dfW)), dfW, cross: gap[0] * gap[1] < 0 };
    }

    function render() {
      const st = calc(), show = ctx.isRevealed();
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const ax = W < 400 ? 54 : 58;
      let g = '';
      // 圖例
      const lw = W < 400 ? 150 : 130;
      [0, 1].forEach(i => { const x = ax + 6 + i * lw; g += C.L(x, 16, x + 34, 16, { w: 2.4, dash: i ? '7 5' : '' }) + C.Cc(x + 17, 16, R0 - 3, { fill: FILL[i] }) + C.T(x + 42, 16 + fs * 0.36, GROUPS[i], { size: fs, w: 700, a: 'start' }); });
      // 座標軸
      const yt = C.ticks(LO, HI, W < 400 ? 4 : 7);
      yt.forEach(t => { g += C.L(ax, +sy(t).toFixed(1), W - 12, +sy(t).toFixed(1), { c: '#e6e6e3', w: 1 }); });
      g += C.axisY(sy, ax, yt, { size: fs });
      g += C.L(ax, sy(LO), W - 12, sy(LO)) + C.L(ax, sy(LO), ax, sy(HI));
      const my = +((sy(LO) + sy(HI)) / 2).toFixed(1), tx = W < 400 ? 17 : 16;
      g += C.T(tx, my, '自我照顧分數', { size: fs, fill: '#444', attr: `transform="rotate(-90 ${tx} ${my})"` });
      AGES.forEach((a, j) => { g += C.T(sx(j), sy(LO) + fs + 10, a, { size: fs, w: 600 }); });
      g += C.T((X0 + X1) / 2, sy(LO) + 2 * fs + 16, '年齡層', { size: fs, fill: '#444' });
      // 兩條線
      [0, 1].forEach(i => { g += C.L(sx(0), +sy(m[i][0]).toFixed(1), sx(1), +sy(m[i][1]).toFixed(1), { w: 2.4, dash: i ? '7 5' : '' }); });
      // 猜完才畫:每個年齡層的差距(影片 − 傳統)
      if (show) {
        [0, 1].forEach(j => {
          const x = sx(j) + (j ? -1 : 1) * (W < 400 ? 30 : 36), y0 = sy(m[0][j]), y1 = sy(m[1][j]);
          if (Math.abs(y1 - y0) > 2) g += C.L(x, +y0.toFixed(1), x, +y1.toFixed(1), { c: GREY, w: 1.4, dash: '3 3' });
          const v = st.gap[j], lab = (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
          g += C.pill(x + (j ? -1 : 1) * (W < 400 ? 28 : 26), (y0 + y1) / 2 - 11, lab, YEL, { size: fs, width: W < 400 ? 46 : 42, within: [2, W - 2] });
        });
      }
      // 四個可拖曳的點
      [0, 1].forEach(i => [0, 1].forEach(j => {
        const id = i * 2 + j, x = sx(j), y = sy(m[i][j]), on = id === focusId || id === dragId;
        g += `<g class="sim-dot${on ? ' is-focus' : ''}" data-id="${id}" tabindex="0" role="slider" aria-label="${GROUPS[i]}、${AGES[j]}的平均分數" aria-valuemin="${LO}" aria-valuemax="${HI}" aria-valuenow="${m[i][j]}" aria-valuetext="${m[i][j]} 分">${C.hit(x, y.toFixed(1), R0 + 12)}${C.Cc(x, y.toFixed(1), R0, { fill: FILL[i], w: 1.8 })}</g>`;
        const tx = x + (j ? 1 : -1) * (R0 + 6);
        g += C.T(+tx.toFixed(1), +(y + fs * 0.36).toFixed(1), String(m[i][j]), { size: fs, w: 700, a: j ? 'start' : 'end' });
      }));
      svg.innerHTML = g;
      if (focusId !== null) { const f = svg.querySelector(`[data-id="${focusId}"]`); if (f && document.activeElement !== f) f.focus({ preventScroll: true }); }
    }

    const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '') + C.fmt(Math.abs(v), 1);
    function results() {
      const st = calc();
      let html = C.nums([
        ['衛教主要效果', `${sgn(st.dA)} 分<span>${C.fmtP(st.p[0])}</span>`, 'pink'],
        ['年齡主要效果', `${sgn(st.dB)} 分<span>${C.fmtP(st.p[1])}</span>`, 'blue'],
        ['交互作用', `${C.fmt(Math.abs(st.I), 1)} 分<span>${C.fmtP(st.p[2])}</span>`, 'yel'],
      ]);
      html += `<p>效果 = 影片 − 傳統、年長 − 年輕;交互作用 = 兩個年齡層的差距相減。F(1, ${st.dfW}) 依序為 ${C.fmt(st.F[0], 2)}、${C.fmt(st.F[1], 2)}、${C.fmt(st.F[2], 2)}(假設每格 ${N} 人、SD ${SD} 分)。</p>`;
      const g0 = st.gap[0], g1 = st.gap[1], better = v => v > 0 ? `影片高 ${C.fmt(v, 0)} 分` : v < 0 ? `傳統高 ${C.fmt(-v, 0)} 分` : '兩種一樣';
      let txt;
      const avg = (g0 + g1) / 2;
      if (Math.abs(st.I) < 2) txt = `兩條線幾乎平行:不管哪個年齡層,${Math.abs(avg) < 0.5 ? '兩種衛教都差不多' : `都是${better(avg)}左右`},沒有明顯交互作用,主要效果可以直接解讀。`;
      else if (st.p[2] >= 0.05) txt = `兩條線有點不平行(兩個差距相差 ${C.fmt(Math.abs(st.I), 0)} 分),但交互作用 ${C.fmtP(st.p[2])},不顯著:這麼小的差別可能只是抽樣誤差,還不能說效果要看年齡層。`;
      else if (st.cross) txt = `兩條線交叉:65 歲以下${better(g0)},65 歲以上卻是${better(g1)}。哪種比較好要看年齡層,只報主要效果會誤導。`;
      else txt = `兩條線不平行:65 歲以下${better(g0)},65 歲以上${better(g1)},差距跟著年齡層變,這就是交互作用。主要效果只是兩個差距的平均。`;
      html += C.plain(txt);
      ctx.result(html);
    }
    function update() { render(); results(); }

    // ---- 拖曳
    const toPt = e => { const k = svg.getScreenCTM(); if (!k) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(k.inverse()); };
    const setVal = (id, v) => { const i = id >> 1, j = id & 1; m[i][j] = C.clamp(Math.round(v), LO, HI); };
    svg.addEventListener('pointerdown', e => {
      const p = toPt(e); if (!p) return;
      let best = null, bd = 40;
      for (let id = 0; id < 4; id++) { const d = Math.hypot(sx(id & 1) - p.x, sy(m[id >> 1][id & 1]) - p.y); if (d < bd) { bd = d; best = id; } }
      if (best === null) return;
      e.preventDefault(); dragId = best; focusId = best; svg.setPointerCapture(e.pointerId); render();
    });
    svg.addEventListener('pointermove', e => { if (dragId === null) return; const p = toPt(e); if (!p) return; setVal(dragId, sy.inv(p.y)); update(); });
    const end = () => { if (dragId === null) return; dragId = null; update(); };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    // ---- 鍵盤:↑ → 加 1 分、↓ ← 減 1 分、PageUp/PageDown 改 5 分
    svg.addEventListener('keydown', e => {
      const t = e.target.closest && e.target.closest('.sim-dot'); if (!t) return;
      const id = +t.dataset.id, cur = m[id >> 1][id & 1];
      const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key];
      if (step === undefined && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault(); focusId = id;
      setVal(id, e.key === 'Home' ? LO : e.key === 'End' ? HI : cur + step); update();
    });
    svg.addEventListener('focusin', e => { const t = e.target.closest && e.target.closest('.sim-dot'); if (t && focusId !== +t.dataset.id) { focusId = +t.dataset.id; render(); } });
    svg.addEventListener('focusout', () => setTimeout(() => { if (focusId !== null && dragId === null && !svg.contains(document.activeElement)) { focusId = null; render(); } }, 0));

    ctx.onResize(w => { const nar = w < 460; if (nar !== (W < 400)) { geom(nar); render(); } });
    ctx.onReveal(() => update());
    update();
  },
};
