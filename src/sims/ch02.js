// CH02 集中趨勢:住院天數點圖,拖曳/加入病人(含一位久住的離群病人),平均數、中位數、眾數即時變化。
// 這是參考模組:其他章照這個寫法(見 docs/SIMS.md)。資料全部是虛構的練習數字。
SIMS[2] = {
  title: '病房住院天數:一位久住的病人,會把誰拉走?',
  hint: '拖曳圓點改天數,或用按鈕加入病人',
  predict: {
    q: '病房 11 位病人大多住 2–8 天。現在加入一位住院 40 天的病人,平均數和中位數,誰變得比較多?',
    choices: ['平均數變得比較多', '中位數變得比較多', '兩個變得差不多'],
    answer: 0,
    why: '平均數把每一天都加進總和,40 天會把它往右拉好幾天;中位數只看排在正中間的人,最多挪動半格到一格。',
  },
  takeaway: '平均數會被少數極端值拉走,中位數不會;住院天數這種右偏資料,報「典型病人」用中位數。',

  mount(el, ctx) {
    const C = ctx.C, S = C.stats, { INK, BLUE, PINK, YEL, GRN } = C.COL;
    const H = 214, MAXD = 45, BASE = 158;
    // 寬版 viewBox 520;手機窄版改成 360 寬,字和圓點放大一點(ctx.onResize 依實際寬度切換)
    let W = 520, sx = C.scale(0, MAXD, 30, 500), fs = 12, R0 = 5.8;
    const geom = narrow => { W = narrow ? 360 : 520; sx = C.scale(0, MAXD, narrow ? 22 : 30, W - (narrow ? 16 : 20)); fs = narrow ? 15 : 12; R0 = narrow ? 6.5 : 5.8; };
    const OUT_ID = 'out';
    let pts = [], nextId = 1, hasOut = false, outDays = 40, focusId = null, dragId = null;
    let shown = null, cancel = () => {};

    // 虛構資料:右偏的住院天數(多數 2–8 天)
    const draw1 = r => C.clamp(Math.round(Math.exp(r.normal(1.45, 0.42))), 1, 14);
    const sample = r => { nextId = 1; pts = Array.from({ length: 11 }, () => ({ id: nextId++, d: draw1(r) })); };
    sample(ctx.rng);

    const all = () => hasOut ? pts.concat({ id: OUT_ID, d: outDays }) : pts;
    const calc = list => { const v = list.map(p => p.d); return { n: v.length, mean: S.mean(v), median: S.median(v), mode: S.modes(v) }; };

    // ---- 畫面
    el.innerHTML = C.svg({ w: W, h: H, label: '住院天數點圖:每個圓點是一位病人,可以左右拖曳', cls: 'sim-drag' });
    const svg = el.querySelector('svg');
    const outBtn = C.btn('加入住院 40 天的病人', () => setOut(!hasOut), { pressed: false });
    const addBtn = C.btn('加一位', () => { if (pts.length < 20) { pts.push({ id: nextId++, d: draw1(ctx.rng) }); update(); } }, { cls: 'sim-btn-ghost' });
    const delBtn = C.btn('減一位', () => { if (pts.length > 3) { pts.pop(); update(); } }, { cls: 'sim-btn-ghost' });
    ctx.tools.append(outBtn, addBtn, delBtn); // 按鈕放進框架的工具列(和「重新抽」同一排)
    const sl = C.slider({ label: '久住病人的住院天數', min: 15, max: MAXD, step: 1, value: outDays, fmt: v => v + ' 天', onInput: v => { outDays = v; update(); } });
    sl.el.hidden = true;
    el.append(sl.el);
    ctx.reroll(r => { sample(r); update(true); }, '重新抽');

    function layout(list) {
      const by = new Map(); list.forEach(p => { if (!by.has(p.d)) by.set(p.d, []); by.get(p.d).push(p); });
      const pos = new Map();
      by.forEach(stack => { const gap = Math.min(12, 84 / stack.length); stack.forEach((p, k) => pos.set(p.id, { x: sx(p.d), y: BASE - 8 - k * gap })); });
      return pos;
    }
    function render() {
      const list = all(), pos = layout(list), st = calc(list), show = ctx.isRevealed();
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      let g = C.axisX(sx, BASE + 6, C.ticks(0, MAXD, W < 400 ? 5 : 9), { label: '住院天數(天)', x0: sx(0) - 8, x1: sx(MAXD) + 6, size: fs, lsize: fs });
      if (show && shown) {
        const mk = (v, label, fill, y) => `${C.L(+sx(v).toFixed(1), y + 22, +sx(v).toFixed(1), BASE + 6, { dash: '4 3' })}${C.pill(sx(v), y, label + ' ' + C.fmt(v, Number.isInteger(+v.toFixed(6)) ? 0 : 1), fill, { size: fs, within: [2, W - 2] })}`;
        g += mk(shown.mean, '平均數', PINK, 4) + mk(shown.median, '中位數', YEL, 30);
        const mv = st.mode.values; // 眾數可能不只一個:每個值一條虛線,只畫一個標籤
        if (mv.length) { mv.forEach(v => { g += C.L(+sx(v).toFixed(1), 74, +sx(v).toFixed(1), BASE + 6, { dash: '2 3' }); }); g += C.pill(sx((mv[0] + mv[mv.length - 1]) / 2), 52, '眾數 ' + mv.join('、'), GRN, { size: fs, within: [2, W - 2] }); }
      }
      list.forEach(p => {
        const q = pos.get(p.id), isOut = p.id === OUT_ID, on = p.id === focusId || p.id === dragId;
        g += `<g class="sim-dot${on ? ' is-focus' : ''}" data-id="${p.id}" tabindex="0" role="slider" aria-label="${isOut ? '久住病人' : '病人 ' + p.id}的住院天數" aria-valuemin="1" aria-valuemax="${MAXD}" aria-valuenow="${p.d}" aria-valuetext="${p.d} 天">${C.Cc(q.x.toFixed(1), q.y.toFixed(1), R0, { fill: isOut ? PINK : BLUE, w: 1.6 })}</g>`;
        if (isOut) g += C.T(+Math.min(q.x, W - 22).toFixed(1), q.y - 12, p.d + ' 天', { size: fs, w: 700 });
      });
      svg.innerHTML = g;
      if (focusId !== null) { const f = svg.querySelector(`[data-id="${focusId}"]`); if (f && document.activeElement !== f) f.focus({ preventScroll: true }); }
    }
    function results() {
      const list = all(), st = calc(list), base = calc(pts);
      const mv = st.mode.values, modeLab = mv.length ? `眾數(${mv.length > 1 ? '各 ' : ''}${st.mode.count} 人)` : '眾數', modeTxt = mv.length ? `${mv.join('、')} 天` : '沒有';
      let html = C.nums([['病人數', st.n + ' 人'], ['平均數 X̄', C.fmt(st.mean, 1) + ' 天', 'pink'], ['中位數', C.fmt(st.median, 1) + ' 天', 'yel'], [modeLab, modeTxt, 'grn']]);
      const gap = st.mean - st.median;
      if (hasOut) {
        const dm = st.mean - base.mean, dmed = st.median - base.median;
        html += `<p>加入住 ${outDays} 天的病人:平均數 ${C.fmt(base.mean, 1)} → <b>${C.fmt(st.mean, 1)}</b> 天(${dm >= 0 ? '+' : ''}${C.fmt(dm, 1)}),中位數 ${C.fmt(base.median, 1)} → <b>${C.fmt(st.median, 1)}</b> 天(${dmed >= 0 ? '+' : ''}${C.fmt(dmed, 1)})。</p>`;
        html += C.plain(`只多了 1 個人,平均數就被拉走 ${C.fmt(dm, 1)} 天,中位數只動了 ${C.fmt(dmed, 1)} 天。平均數把每一天都算進總和,中位數只看排在正中間的人。現在 ${st.n} 位病人裡有 ${list.filter(p => p.d < st.mean).length} 位住得比平均數短,所以「平均住院天數」不太像典型病人。`);
      } else {
        html += C.plain(Math.abs(gap) < 0.6
          ? `現在平均數和中位數只差 ${C.fmt(Math.abs(gap), 1)} 天,兩個都能代表「典型病人」。按「加入住院 ${outDays} 天的病人」,看看誰會被拉走。`
          : `平均數比中位數${gap > 0 ? '大' : '小'} ${C.fmt(Math.abs(gap), 1)} 天:有病人住得特別${gap > 0 ? '久' : '短'},把平均數往${gap > 0 ? '右' : '左'}拉(${gap > 0 ? '右' : '左'}偏)。中位數比較不受影響。`);
      }
      ctx.result(html);
    }
    function update(animate) {
      const st = calc(all()), target = { mean: st.mean, median: st.median };
      outBtn.setAttribute('aria-pressed', String(hasOut)); outBtn.textContent = hasOut ? '移除久住的病人' : `加入住院 ${outDays} 天的病人`;
      addBtn.disabled = pts.length >= 20; delBtn.disabled = pts.length <= 3; sl.el.hidden = !hasOut;
      cancel();
      if (animate && shown) {
        const from = { ...shown };
        cancel = C.tween(0, 1, 450, k => { shown = { mean: from.mean + (target.mean - from.mean) * k, median: from.median + (target.median - from.median) * k }; render(); });
      } else { shown = target; render(); }
      results();
    }
    function setOut(v) { hasOut = v; if (!v && focusId === OUT_ID) focusId = null; update(true); }

    // ---- 拖曳(滑鼠/觸控):抓最近的圓點;svg 本身留著,所以 pointer capture 不會因重畫而掉
    const toX = e => { const m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m.inverse()); };
    const setDay = (id, d) => { d = C.clamp(Math.round(d), 1, MAXD); if (id === OUT_ID) { outDays = Math.max(15, d); sl.set(outDays, true); } else { const p = pts.find(q => q.id === id); if (p) p.d = Math.min(d, MAXD); } };
    svg.addEventListener('pointerdown', e => {
      const p = toX(e); if (!p) return;
      const pos = layout(all()); let best = null, bd = 24;
      all().forEach(q => { const o = pos.get(q.id), d = Math.hypot(o.x - p.x, o.y - p.y); if (d < bd) { bd = d; best = q.id; } });
      if (best === null) return;
      e.preventDefault(); dragId = best; focusId = best; svg.setPointerCapture(e.pointerId); render();
    });
    svg.addEventListener('pointermove', e => { if (dragId === null) return; const p = toX(e); if (!p) return; setDay(dragId, sx.inv(p.x)); update(); });
    const end = () => { if (dragId === null) return; dragId = null; update(); };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    // ---- 鍵盤:Tab 到圓點,← → 改 1 天,PageUp/PageDown 改 5 天
    svg.addEventListener('keydown', e => {
      const t = e.target.closest && e.target.closest('.sim-dot'); if (!t) return;
      const id = t.dataset.id === OUT_ID ? OUT_ID : +t.dataset.id, cur = all().find(q => q.id === id); if (!cur) return;
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key];
      if (step === undefined && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault(); focusId = id;
      setDay(id, e.key === 'Home' ? 1 : e.key === 'End' ? MAXD : cur.d + step); update();
    });
    svg.addEventListener('focusin', e => { const t = e.target.closest && e.target.closest('.sim-dot'); if (t) { const id = t.dataset.id === OUT_ID ? OUT_ID : +t.dataset.id; if (focusId !== id) { focusId = id; render(); } } });
    svg.addEventListener('focusout', () => setTimeout(() => { if (focusId !== null && dragId === null && !svg.contains(document.activeElement)) { focusId = null; render(); } }, 0));

    ctx.onResize(w => { const nar = w < 460; if (nar !== (W < 400)) { geom(nar); render(); } });
    ctx.onReveal(() => update());
    update();
    return { destroy() { cancel(); } };
  },
};
