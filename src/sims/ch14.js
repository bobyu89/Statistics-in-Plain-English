// CH14 卡方獨立性檢定:跌倒 × 防跌措施的列聯表。按 + / − 改觀察次數,即時看期望次數、每格貢獻、χ²、df、p。
// 資料全部是虛構的練習數字。
const ROWS = ['有防跌措施', '沒有防跌措施'];
const COLS = {
  2: ['跌倒', '沒跌倒'],
  3: ['沒跌倒', '跌倒未受傷', '跌倒受傷'],
};
const START = {
  2: [[6, 54], [15, 45]],
  3: [[54, 4, 2], [45, 9, 6]],
};
const MAXC = 400;

// 純計算(測試也用這個):O 是 R×K 的觀察次數
function chiCalc(O, D) {
  const R = O.length, K = O[0].length;
  const rowT = O.map(r => r.reduce((a, b) => a + b, 0));
  const colT = O[0].map((_, j) => O.reduce((a, r) => a + r[j], 0));
  const N = rowT.reduce((a, b) => a + b, 0);
  const df = (R - 1) * (K - 1);
  if (!N || rowT.some(t => t === 0) || colT.some(t => t === 0)) return { R, K, rowT, colT, N, df, ok: false };
  const E = O.map((r, i) => r.map((_, j) => rowT[i] * colT[j] / N));
  const part = O.map((r, i) => r.map((o, j) => (o - E[i][j]) ** 2 / E[i][j]));
  const chi2 = part.flat().reduce((a, b) => a + b, 0);
  const p = D.pChi2(chi2, df), crit = D.chi2Inv(0.95, df);
  const V = Math.sqrt(chi2 / (N * (Math.min(R, K) - 1)));
  const small = E.flat().filter(e => e < 5).length;
  return { R, K, rowT, colT, N, df, ok: true, E, part, chi2, p, crit, V, small };
}

SIMS[14] = {
  title: '跌倒和防跌措施有關嗎?看觀察次數離期望次數多遠',
  hint: '按 + / − 改每一格的人數',
  predict: {
    q: '把列聯表每一格的人數都加倍(比例完全不變,只是人數變兩倍),χ² 會怎樣?',
    choices: ['不變,因為比例一樣', '變成兩倍', '變成四倍', '變小'],
    answer: 1,
    why: 'χ² = Σ(O − E)² / E。每格的 O 和 E 都變兩倍:分子 (O − E)² 變四倍、分母 E 變兩倍,所以每格貢獻和 χ² 都剛好變兩倍,p 也跟著變小。',
  },
  takeaway: '比例不變、人數變多,χ² 就變大、p 變小;顯著不等於關聯很強,還要看效果量。',
  _calc: chiCalc,

  mount(el, ctx) {
    const C = ctx.C, D = C.dist, { BLUE, PINK, YEL, GRN, LILAC, INK, GREY } = C.COL;
    let K = 2, O = START[2].map(r => r.slice()), before = null, narrow = false, focusKey = null;

    // 本章自己的小樣式(框架沒有每章 CSS 的掛勾,只加一次)
    if (!document.getElementById('sim-c14-css')) {
      const st = document.createElement('style'); st.id = 'sim-c14-css';
      st.textContent = `
.c14-tab{display:grid;gap:4px;font-variant-numeric:tabular-nums;margin-bottom:8px}
.c14-h{font-size:14px;font-weight:700;text-align:center;align-self:end;line-height:1.25;padding:0 2px}
.c14-rl{font-size:14px;font-weight:700;line-height:1.3;align-self:center}
.c14-rl small{display:block;font-weight:500;color:#4a4c52;font-size:14px}
.c14-rl small span{display:block}
.c14-e span{white-space:nowrap}
.c14-cell{border:2px solid #111;border-radius:10px;background:#fff;padding:3px 4px;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0}
.c14-cell.is-warn{background:#fff3c4;border-style:dashed}
.c14-cell.is-row{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:2px 8px}
.c14-o{display:flex;align-items:center;justify-content:center;gap:4px}
.c14-cell.is-row .c14-e span{display:block;text-align:left}
.c14-note{font-size:14px;line-height:1.25;color:#4a4c52;align-self:end;background:#fff3c4;border:1.5px dashed #111;border-radius:8px;padding:1px 4px}
.c14-h small{display:block;font-weight:500;color:#4a4c52;font-size:14px}
.c14-tab .c14-pm{min-height:40px;min-width:40px;width:40px;padding:0;font-size:20px;line-height:1;box-shadow:1px 1px 0 #111;background:#fff}
.c14-n{min-width:46px;min-height:40px;display:inline-grid;place-items:center;font-size:1.25em;font-weight:800;border-radius:8px;cursor:default}
.c14-n:focus-visible{outline:3px solid #2a7be4;outline-offset:1px}
.c14-e{font-size:14px;color:#333;text-align:center;line-height:1.3}
.c14-e b{font-weight:800}
.c14-k{display:inline-block;border:1.5px solid #111;border-radius:999px;padding:0 6px;margin-left:2px}
.c14-ft{font-size:14px;color:#4a4c52;text-align:center;font-weight:600}
.c14-tab.is-narrow .c14-o{flex-direction:column-reverse;gap:2px}
.c14-tab.is-narrow .c14-e span{display:block;white-space:normal}
.c14-tab.is-narrow .c14-k{margin-left:0;padding:0 4px}
.c14-warn{font-size:14px;background:#fff3c4;border:1.5px dashed #111;border-radius:8px;padding:2px 8px;margin:0 0 6px}
.c14-warn[hidden]{display:none}
.sim[data-mode=slide] .sim-stage .sim-svg.c14-flat{min-height:0}`;
      document.head.append(st);
    }

    const tab = C.h('div', { class: 'c14-tab', role: 'group', 'aria-label': '列聯表:防跌措施 × 跌倒,每格可以加減人數' });
    const warn = C.h('p', { class: 'c14-warn', hidden: true });
    const svgBox = C.h('div', {});
    el.append(tab, warn, svgBox);

    const seg = C.seg([{ v: 2, label: '2 × 2' }, { v: 3, label: '2 × 3' }], 2, v => { K = v; O = START[v].map(r => r.slice()); before = null; build(); update(); }, { label: '表格大小' });
    const dblBtn = C.btn('每格人數 × 2', () => {
      if (O.flat().some(x => x * 2 > MAXC)) return;
      const c = chiCalc(O, D); before = c.ok ? { chi2: c.chi2, p: c.p, V: c.V, N: c.N } : null;
      O = O.map(r => r.map(x => x * 2)); update(true);
    });
    const resetBtn = C.btn('還原', () => { O = START[K].map(r => r.slice()); before = null; update(); }, { cls: 'sim-btn-ghost' });
    ctx.tools.append(seg.el, dblBtn, resetBtn);
    ctx.reroll(r => {
      // 虛構的一個病房:兩組各 40–80 人,跌倒率不同
      const n = [r.int(40, 80), r.int(40, 80)], base = 0.06 + r() * 0.08, lift = r() * 0.16;
      O = n.map((ni, i) => {
        const pf = C.clamp(base + (i ? lift : 0) + r.normal(0, 0.015), 0.02, 0.6);
        const f = C.clamp(Math.round(ni * pf), 1, ni - 1);
        if (K === 2) return [f, ni - f];
        const hurt = C.clamp(Math.round(f * (0.25 + r() * 0.3)), 0, f);
        return [ni - f, f - hurt, hurt];
      });
      before = null; update();
    }, '重新抽');

    const key = (i, j) => i + '-' + j;
    function build() {
      const cols = COLS[K];
      tab.style.gridTemplateColumns = narrow ? `minmax(64px, .9fr) repeat(${K}, minmax(0, 1fr))` : `minmax(96px, max-content) repeat(${K}, minmax(0, 1fr))`;
      tab.classList.toggle('is-narrow', narrow);
      let cells = [C.h('div', { class: 'c14-corner' })];
      cols.forEach((c, j) => cells.push(C.h('div', { class: 'c14-h' }, c, C.h('small', { 'data-ct': j }))));
      ROWS.forEach((rn, i) => {
        cells.push(C.h('div', { class: 'c14-rl', 'data-rl': i }, rn, C.h('small', {})));
        cols.forEach((cn, j) => {
          const lab = `${rn}、${cn}`;
          const minus = C.btn('−', () => step(i, j, -1), { cls: 'c14-pm', aria: `${lab}:減 1 人` });
          const plus = C.btn('+', () => step(i, j, 1), { cls: 'c14-pm', aria: `${lab}:加 1 人` });
          const num = C.h('span', { class: 'c14-n', tabindex: '0', role: 'slider', 'aria-label': `${lab}的觀察次數`, 'aria-valuemin': '0', 'aria-valuemax': String(MAXC), 'data-k': key(i, j) });
          num.addEventListener('keydown', e => {
            const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
            if (d === undefined) return; e.preventDefault(); focusKey = key(i, j); step(i, j, d);
          });
          cells.push(C.h('div', { class: 'c14-cell' + (narrow || K === 3 ? '' : ' is-row'), 'data-c': key(i, j) }, C.h('div', { class: 'c14-o' }, minus, num, plus), C.h('div', { class: 'c14-e' })));
        });
      });
      tab.innerHTML = ''; tab.append(...cells);
      seg.set(K);
    }
    function step(i, j, d) { O[i][j] = C.clamp(O[i][j] + d, 0, MAXC); before = null; update(); }

    function paintTable(c) {
      ROWS.forEach((_, i) => { const t = c.rowT[i], fall = K === 2 ? O[i][0] : O[i][1] + O[i][2]; tab.querySelector(`[data-rl="${i}"] small`).innerHTML = `<span>共 ${t} 人</span><span>跌倒 ${t ? C.fmt(fall / t * 100, 0) : '—'}%</span>`; });
      c.colT.forEach((t, j) => { tab.querySelector(`[data-ct="${j}"]`).textContent = `共 ${t} 人`; });
      const corner = tab.querySelector('.c14-corner'), nw = c.ok ? c.small : 0;
      corner.className = 'c14-corner' + (nw ? ' c14-note' : ''); corner.textContent = nw ? '虛線格:期望 < 5' : '';
      const maxPart = c.ok ? Math.max(...c.part.flat(), 1e-9) : 1;
      for (let i = 0; i < 2; i++) for (let j = 0; j < K; j++) {
        const cell = tab.querySelector(`[data-c="${key(i, j)}"]`), num = cell.querySelector('.c14-n'), o = O[i][j];
        num.textContent = o; num.setAttribute('aria-valuenow', o); num.setAttribute('aria-valuetext', o + ' 人');
        cell.querySelector('.c14-pm').disabled = o <= 0; cell.querySelectorAll('.c14-pm')[1].disabled = o >= MAXC;
        const e = cell.querySelector('.c14-e');
        if (!c.ok) { e.textContent = '期望 —'; cell.classList.remove('is-warn'); continue; }
        const E = c.E[i][j], part = c.part[i][j], hot = part / maxPart;
        const fill = hot > 0.66 ? PINK : hot > 0.33 ? YEL : '#fff';
        e.innerHTML = `<span>期望 <b>${C.fmt(E, 1)}</b></span> <span>貢獻<i class="c14-k" style="background:${fill};font-style:normal">${C.fmt(part, 2)}</i></span>`;
        cell.classList.toggle('is-warn', E < 5);
      }
      if (focusKey) { const f = tab.querySelector(`[data-k="${focusKey}"]`); if (f && document.activeElement !== f) f.focus({ preventScroll: true }); }
    }

    // ---- 圖:左邊各列的組成比例(100% 長條),右邊 χ² 分布(猜完才標出 χ² 和 p)
    function draw(c) {
      const bars = narrow || ctx.mode === 'page'; // 簡報寬版只畫 χ² 分布,省高度(比例已寫在列標題)
      const W = narrow ? 360 : 560, H = narrow ? 300 : bars ? 128 : 96, fs = narrow ? 16 : 13;
      const cols = COLS[K], fills = K === 2 ? [PINK, BLUE] : [BLUE, YEL, PINK];
      let g = '';
      // 比例長條
      const bx0 = narrow ? 16 : 10, bx1 = narrow ? W - 16 : 210, by = narrow ? 24 : 22, bh = narrow ? 22 : 18;
      if (bars) g += C.T(bx0, by - 8, '各列的比例', { size: fs, w: 700, a: 'start' });
      if (bars) ROWS.forEach((rn, i) => {
        const y = by + 2 + i * (bh + 20), tot = c.rowT[i] || 1;
        let x = bx0;
        O[i].forEach((o, j) => { const w = (bx1 - bx0) * o / tot; if (w > 0) g += C.R(+x.toFixed(1), y + 14, +w.toFixed(1), bh, { fill: fills[j], w: 1.2 }); x += w; });
        const share = K === 2 ? O[i][0] / tot : (O[i][1] + O[i][2]) / tot;
        g += C.T(bx0, y + 10, `${rn}:跌倒 ${c.rowT[i] ? C.fmt(share * 100, 0) : '—'}%`, { size: fs - 1, a: 'start', fill: '#333' });
      });
      // 圖例
      const ly = by + 2 + 2 * (bh + 20) + 6;
      let lx = bx0;
      if (bars) cols.forEach((cn, j) => { g += C.R(lx, ly, 12, 12, { fill: fills[j], w: 1.2 }) + C.T(lx + 16, ly + 11, cn, { size: fs - 1, a: 'start', fill: '#333' }); lx += 22 + [...cn].length * (fs - 1); });
      // χ² 分布
      const cx0 = narrow ? 24 : bars ? 250 : 24, cx1 = W - 14, cyTop = narrow ? 168 : bars ? 22 : 24, cyBase = narrow ? 262 : bars ? 98 : 70;
      if (c.ok) {
        const df = c.df, show = ctx.isRevealed();
        const xmax = Math.max(c.crit * 2, show ? Math.min(c.chi2 * 1.15, 60) : 0, 8);
        const sx = C.scale(0, xmax, cx0, cx1);
        const ymax = df === 1 ? 0.5 : D.chi2Pdf(Math.max(df - 2, 0.0001), df) * 1.15;
        const sy = C.scale(0, ymax, cyBase, cyTop);
        const pdf = x => Math.min(D.chi2Pdf(Math.max(x, 1e-6), df), ymax);
        g += C.T(cx0, cyTop - 6, `χ² 分布(df = ${df})`, { size: fs, w: 700, a: 'start' });
        if (show) { const x0 = Math.min(c.chi2, xmax); if (x0 < xmax) g += C.P(C.curve(pdf, sx, sy, x0, xmax, 60, true), { fill: PINK, w: 0 }); }
        g += C.P(C.curve(pdf, sx, sy, 0.02, xmax, 140), { w: 1.8 });
        g += C.axisX(sx, cyBase, C.ticks(0, xmax, narrow ? 4 : 5), { size: fs - 1, x0: cx0, x1: cx1 });
        const xc = +sx(c.crit).toFixed(1);
        // 臨界值標籤避開 χ² 標籤:有長條(手機/講義)時放在 χ² 標籤上方;簡報扁圖時放到 χ² 直線的另一側
        const right = show && c.chi2 >= c.crit && !bars;
        g += C.L(xc, cyTop + 14, xc, cyBase, { dash: '4 3', c: GREY }) + C.T(right ? xc - 4 : xc + 4, bars ? cyTop + 10 : cyTop + 26, `臨界值 ${C.fmt(c.crit, 2)}`, { size: fs - 1, a: right ? 'end' : 'start', fill: '#444' });
        if (show) {
          const xo = +sx(Math.min(c.chi2, xmax)).toFixed(1);
          const py = bars ? cyTop + 28 : cyTop - 2;
          g += C.L(xo, py + 2, xo, cyBase, { w: 2.2 }) + C.pill(xo, py, `χ² = ${C.fmt(c.chi2, 2)}`, c.p < 0.05 ? PINK : GRN, { size: fs - 1, within: [cx0 - 10, cx1 + 10] });
        }
      } else {
        g += C.T((cx0 + cx1) / 2, (cyTop + cyBase) / 2, '有一列或一欄合計是 0,算不出 χ²', { size: fs, fill: '#444' });
      }
      svgBox.innerHTML = C.svg({ cls: bars ? '' : 'c14-flat', w: W, h: H, label: (bars ? '兩組病人的跌倒比例長條;' : '') + 'χ² 分布與臨界值' + (ctx.isRevealed() ? '、這次算出的 χ²' : ''), body: g });
    }

    function results(c) {
      if (!c.ok) { ctx.result(`<p>有一列或一欄的合計是 0:沒有人可以比較,期望次數算不出來。先在那一列/欄加幾個人。</p>`); return; }
      const sig = c.p < 0.05, P = C.fmtP(c.p);
      let html = C.nums([['χ²', C.fmt(c.chi2, 2), 'pink'], ['df', `(${c.R}−1)(${c.K}−1) = ${c.df}`], ['p', P.replace(/^p = /, '').replace(/^p /, ''), sig ? 'yel' : 'grn'], [c.K === 2 ? 'φ(效果量)' : 'Cramér’s V', C.fmtR(c.V, 2), 'lilac']]);
      if (before) html += `<p>加倍前 χ² = ${C.fmt(before.chi2, 2)}(${C.fmtP(before.p)})→ 加倍後 <b>${C.fmt(c.chi2, 2)}</b>(${P}),${before.chi2 > 1e-12 ? `剛好 × ${C.fmt(c.chi2 / before.chi2, 2)}` : '0 的兩倍還是 0'};效果量 ${C.fmtR(before.V, 2)} → ${C.fmtR(c.V, 2)} 沒變。</p>`;
      else html += `<p>N = ${c.N}。期望 = 列合計 × 欄合計 ÷ N;χ² = 每格 (O − E)² ÷ E 加總。臨界值 χ²(.05, ${c.df}) = ${C.fmt(c.crit, 2)}。</p>`;
      let plain = sig
        ? `χ² 超過臨界值(${P}):如果兩者真的無關,很少會看到差這麼多的表,所以說防跌措施和跌倒「有關聯」。`
        : `χ² 沒超過臨界值(${P}):觀察次數和「無關聯」時的期望次數差不多,證據不足以說兩者有關。`;
      if (before) plain = `比例一模一樣,只是人數加倍,χ² 就加倍、p 變小;效果量沒變,所以顯著不代表關聯變強。`;
      if (c.small) plain += ` 有 ${c.small} 格期望次數 < 5(虛線格),卡方近似不準:要收更多人、合併類別,或改用 Fisher 精確檢定。`;
      html += C.plain(plain);
      ctx.result(html);
    }

    function update() {
      const c = chiCalc(O, D);
      paintTable(c); draw(c); results(c);
      warn.hidden = !(c.ok && c.small) || ctx.mode === 'slide'; // 簡報版只用表格左上角的提示,省高度
      if (c.ok && c.small) warn.textContent = `注意:有 ${c.small} 格期望次數 < 5:卡方的近似會不準。`;
      dblBtn.disabled = O.flat().some(x => x * 2 > MAXC);
    }

    tab.addEventListener('focusout', () => setTimeout(() => { if (!tab.contains(document.activeElement)) focusKey = null; }, 0));
    build();
    ctx.onResize(w => { const n = w < 520; if (n !== narrow) { narrow = n; build(); update(); } });
    ctx.onReveal(() => update());
    update();
  },
};
