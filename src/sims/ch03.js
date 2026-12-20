// CH03 變異量數:兩個病房平均疼痛分數都是 5 分,分散程度不同 → 全距、變異數、SD 怎麼變;
// 第二個畫面:從 200 人的母體反覆抽小樣本,比較變異數分母用 n 和 n − 1,哪個平均起來會低估母體變異數。
// 資料全部是虛構的練習數字;寫法照 src/sims/ch02.js(見 docs/SIMS.md)。
const CH03_DEV = [-4, -3, -2, -1, -1, 0, 0, 1, 1, 2, 3, 4]; // A 病房的離均差樣式(對稱,所以平均數永遠是 5)
// 200 人的疼痛分數母體(0–10 分各幾人)
const CH03_POP_COUNT = [6, 10, 16, 24, 30, 32, 28, 22, 16, 10, 6];
const CH03_CALC = {
  // A 病房:分散程度 level 0–5,每位病人 = 5 ± round(|離均差| × level/4)
  wardA: level => CH03_DEV.map(d => 5 + Math.sign(d) * Math.round(Math.abs(d) * level / 4)),
  // B 病房:k 對病人在兩端(0 分與 10 分),其餘 12 − 2k 人都是 5 分
  wardB: k => Array.from({ length: 12 }, (_, i) => (i < k ? 0 : i >= 12 - k ? 10 : 5)),
  population: () => CH03_POP_COUNT.flatMap((c, v) => Array(c).fill(v)),
  // 抽 K 次大小 n 的樣本(抽出放回),每次記下分母 n 與 n − 1 的變異數
  draws(C, pop, r, n, K) {
    const out = [];
    for (let k = 0; k < K; k++) {
      const xs = Array.from({ length: n }, () => pop[Math.floor(r() * pop.length)]);
      const ss = C.stats.ss(xs); out.push({ vn: ss / n, vn1: ss / (n - 1) });
    }
    return out;
  },
};

SIMS[3] = {
  title: '兩個病房的疼痛分數:平均一樣,分散不一樣',
  hint: '拉動兩個病房的分散程度;再切到「÷n 還是 ÷(n−1)」',
  predict: {
    q: '兩病房各 12 人,平均疼痛分數都是 5 分(虛構)。A 從 1 分到 9 分散開;B 有 1 人 0 分、1 人 10 分,其餘都是 5 分。哪個說法對?',
    choices: ['B 的全距和 SD 都比較大', 'B 的全距比較大,但 A 的 SD 比較大', '平均數一樣,所以兩病房的 SD 也一樣'],
    answer: 1,
    why: '全距只看最高和最低兩個人(B 10、A 8);SD 看每個人離平均多遠。B 有 10 人剛好 5 分,A 大多不在 5 分,所以 A 的 SD 反而比較大。',
  },
  takeaway: '平均數要配 SD:全距只看兩個極端,SD 看每個人;樣本變異數除以 n − 1,才不會低估母體。',
  _calc: CH03_CALC,

  mount(el, ctx) {
    const C = ctx.C, S = C.stats, { INK, PINK, YEL, BLUE, GRN, LILAC, GREY } = C.COL;
    const pop = CH03_CALC.population(), sigma2 = S.variance(pop, true);
    let view = 'ward', lvA = 4, kB = 1, n = 3, draws = [], r = null, base = ctx.seed * 1000;
    let W = 520, H = 220, fs = 12, R0 = 5.5, narrow = false;
    // 簡報頁比較矮:寬版用更扁的 560 × 200
    const geom = nar => { narrow = nar; W = nar ? 360 : ctx.mode === 'slide' ? 560 : 520; H = nar ? 250 : ctx.mode === 'slide' ? 200 : 220; fs = nar ? 15 : 12; R0 = nar ? 6 : 5.5; };
    geom(false);

    el.innerHTML = C.svg({ w: W, h: H, label: '兩個病房的疼痛分數點圖' });
    const svg = el.querySelector('svg');
    const seg = C.seg([{ v: 'ward', label: '兩個病房' }, { v: 'n1', label: '÷n 還是 ÷(n−1)' }], view, v => { view = v; update(); }, { label: '切換畫面' });
    const more = C.btn('再抽 100 次', () => { if (draws.length < 2000) { draws = draws.concat(CH03_CALC.draws(C, pop, r, n, 100)); update(); } }, { cls: 'sim-btn-ghost' });
    ctx.tools.append(seg.el, more);
    const slA = C.slider({ label: 'A 病房的分散程度', min: 0, max: 5, step: 1, value: lvA, fmt: v => `${v} / 5`, onInput: v => { lvA = v; update(); } });
    const slB = C.slider({ label: 'B 病房在兩端的人數', min: 0, max: 6, step: 1, value: kB, fmt: v => `${2 * v} 人`, onInput: v => { kB = v; update(); } });
    const slN = C.slider({ label: '每次抽幾位病人 n', min: 2, max: 10, step: 1, value: n, fmt: v => v + ' 人', onInput: v => { n = v; resetDraws(); update(); } });
    el.append(slA.el, slB.el, slN.el);
    // 種子由 (底種子, n) 決定:拉回同一個 n 會看到同一組樣本;「再抽 100 次」接著同一串亂數往下抽
    const resetDraws = () => { r = C.rng(base + n * 101); draws = CH03_CALC.draws(C, pop, r, n, 100); };
    ctx.reroll((rng, seed) => { base = seed * 1000; resetDraws(); update(); }, '重新抽');
    const reroll = ctx.tools.querySelector('.sim-reroll');
    resetDraws();

    const sx = () => C.scale(0, 10, narrow ? 64 : 80, W - (narrow ? 16 : 24));
    function wardStats(xs) { return { range: S.range(xs), v: S.variance(xs), sd: S.sd(xs), mean: S.mean(xs) }; }

    function renderWard() {
      const A = CH03_CALC.wardA(lvA), B = CH03_CALC.wardB(kB), X = sx(), show = ctx.isRevealed();
      const axY = H - (narrow ? 50 : 40), rowH = (axY - 6) / 2, base = [rowH + 2, 2 * rowH + 2];
      let g = C.axisX(X, axY, C.ticks(0, 10, 10), { size: fs, x0: X(0) - 8, x1: X(10) + 8 });
      g += C.T(X(5), H - 6, '疼痛分數(0–10 分)', { size: fs, fill: '#333' });
      [[A, 'A 病房', BLUE], [B, 'B 病房', LILAC]].forEach(([xs, name, fill], ri) => {
        const y0 = base[ri] - 8, st = wardStats(xs);
        g += C.T(8, y0 - 4, name, { size: fs + 1, w: 700, a: 'start' });
        if (ri === 0) g += C.L(X(0) - 8, base[0] + 4, X(10) + 8, base[0] + 4, { c: '#ddd', w: 1 });
        const cnt = new Map();
        xs.forEach(v => { const k = cnt.get(v) || 0; cnt.set(v, k + 1); });
        cnt.forEach((c, v) => { const gap = Math.min(R0 * 2 + 1, (rowH - 30) / c); for (let k = 0; k < c; k++) g += C.Cc(X(v).toFixed(1), (y0 - k * gap).toFixed(1), R0, { fill, w: 1.4 }); });
        if (show) {
          // 平均數線與 ±1 SD 橫條(猜完才畫)
          const yb = base[ri] - rowH + 10;
          g += C.L(X(st.mean), yb + 4, X(st.mean), y0 + R0, { dash: '4 3' });
          if (st.sd > 0) g += C.R(X(st.mean - st.sd).toFixed(1), yb - 2, (X(st.mean + st.sd) - X(st.mean - st.sd)).toFixed(1), 8, { fill: PINK, rx: 4, w: 1.2 });
          const lab = `±1 SD = ${C.fmt(st.sd, 2)}`, lw = lab.length * fs * 0.6, lx = X(st.mean + st.sd) + 6;
          g += lx + lw > W - 4 ? C.T(W - 4, yb + fs + 8, lab, { size: fs, a: 'end' }) : C.T(lx, yb + 6, lab, { size: fs, a: 'start' });
        }
      });
      return g;
    }
    function renderN1() {
      const K = draws.length, kMax = Math.max(100, K), pad = narrow ? 44 : 50;
      const axY = H - (narrow ? 50 : 40), X = C.scale(0, kMax, pad, W - (narrow ? 14 : 20)), top = sigma2 * 1.7, Y = C.scale(0, top, axY, 14);
      let g = C.axisX(X, axY, C.ticks(0, kMax, narrow ? 4 : 5), { size: fs }) + C.axisY(Y, pad, C.ticks(0, top, 4), { size: fs, fmt: t => t });
      g += C.T((pad + W) / 2, H - 6, '已抽幾次樣本', { size: fs, fill: '#333' });
      g += C.L(pad, Y(sigma2).toFixed(1), W - 14, Y(sigma2).toFixed(1), { dash: '5 4' }) + C.pill(pad + (narrow ? 96 : 110), Y(top) + 10, `虛線 = 母體 σ² ${C.fmt(sigma2, 2)}`, GRN, { size: fs, within: [pad, W - 4] });
      // 逐次累積平均(最多畫 200 個點)
      const step = Math.max(1, Math.ceil(K / 200)), pn = [], pn1 = [];
      let an = 0, an1 = 0;
      draws.forEach((d, i) => { an += d.vn; an1 += d.vn1; if ((i + 1) % step === 0 || i === K - 1) { pn.push(`${X(i + 1).toFixed(1)} ${Y(C.clamp(an / (i + 1), 0, top)).toFixed(1)}`); pn1.push(`${X(i + 1).toFixed(1)} ${Y(C.clamp(an1 / (i + 1), 0, top)).toFixed(1)}`); } });
      g += `<path d="M${pn1.join(' L')}" fill="none" stroke="${INK}" stroke-width="2"/>`;
      g += `<path d="M${pn.join(' L')}" fill="none" stroke="${INK}" stroke-width="5.5"/><path d="M${pn.join(' L')}" fill="none" stroke="${PINK}" stroke-width="3.2"/>`;
      const mn = an / K, mn1 = an1 / K, xe = X(K);
      const yA = Y(C.clamp(mn1, 0, top)), yB = Y(C.clamp(mn, 0, top)), sep = Math.max(yB, yA + fs + 10);
      g += C.pill(xe - 60, yA - 14, `÷(n−1) ${C.fmt(mn1, 2)}`, BLUE, { size: fs, within: [pad, W - 4] });
      g += C.pill(xe - 60, sep + 14, `÷n ${C.fmt(mn, 2)}`, PINK, { size: fs, within: [pad, W - 4] });
      return g;
    }
    function render() {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('aria-label', view === 'ward' ? '兩個病房的疼痛分數點圖,猜完會畫出平均數與 ±1 SD' : '反覆抽樣時,分母用 n 與 n − 1 的變異數累積平均,和母體變異數比較');
      svg.innerHTML = view === 'ward' ? renderWard() : renderN1();
    }
    function results() {
      let html;
      if (view === 'ward') {
        const a = wardStats(CH03_CALC.wardA(lvA)), b = wardStats(CH03_CALC.wardB(kB));
        html = C.nums([['A 全距', C.fmt(a.range, 0) + ' 分', 'blue'], ['A 變異數 / SD', C.fmt(a.v, 2) + ' / ' + C.fmt(a.sd, 2), 'blue'],
          ['B 全距', C.fmt(b.range, 0) + ' 分', 'lilac'], ['B 變異數 / SD', C.fmt(b.v, 2) + ' / ' + C.fmt(b.sd, 2), 'lilac']]);
        const rBig = a.range === b.range ? 0 : a.range > b.range ? 1 : -1, sBig = Math.abs(a.sd - b.sd) < 0.005 ? 0 : a.sd > b.sd ? 1 : -1;
        let txt = `平均都是 ${C.fmt(a.mean, 1)} 分。`;
        if (rBig !== 0 && sBig !== 0 && rBig !== sBig) txt += `全距說 ${rBig > 0 ? 'A' : 'B'} 比較分散,SD 卻說 ${sBig > 0 ? 'A' : 'B'}:全距只看最高和最低兩人,SD 算進每個人。`;
        else if (sBig === 0) txt += 'SD 一樣大:兩病房的人離平均的典型距離相同。';
        else txt += `${sBig > 0 ? 'A' : 'B'} 病房的人離 5 分比較遠,所以 SD 比較大。`;
        txt += '變異數(分母 n − 1)單位是「分²」,描述資料用 SD。';
        html += C.plain(txt);
      } else {
        const K = draws.length, mn = S.mean(draws.map(d => d.vn)), mn1 = S.mean(draws.map(d => d.vn1)), th = sigma2 * (n - 1) / n;
        html = C.nums([['母體 σ²', C.fmt(sigma2, 2), 'grn'], ['÷n 平均', C.fmt(mn, 2), 'pink'], ['÷(n−1) 平均', C.fmt(mn1, 2), 'blue'], ['÷n 理論值', C.fmt(th, 2)]]);
        html += `<p>每次從 200 人隨機抽 ${n} 人(抽出放回),已抽 ${K} 次。</p>`;
        const d1 = Math.abs(100 * (mn1 / sigma2 - 1));
        html += C.plain(`分母用 n,平均比母體${mn <= sigma2 ? '少' : '多'}約 ${C.fmt(Math.abs(100 * (1 - mn / sigma2)), 0)}%(理論值 σ² × (n − 1)/n);用 n − 1 ${d1 < 3 ? '就貼近母體' : `還差 ${C.fmt(d1, 0)}%,是隨機誤差,多抽會更貼近`}。n 越小,低估越多。`);
      }
      ctx.result(html);
    }
    function update() {
      const w = view === 'ward';
      slA.el.style.display = w ? '' : 'none'; slB.el.style.display = w ? '' : 'none'; slN.el.style.display = w ? 'none' : '';
      more.style.display = w ? 'none' : ''; if (reroll) reroll.style.display = w ? 'none' : '';
      more.disabled = draws.length >= 2000;
      render(); results();
    }

    ctx.onResize(w => { const nar = w < 460; if (nar !== narrow) { geom(nar); render(); } });
    ctx.onReveal(() => update());
    update();
  },
};
