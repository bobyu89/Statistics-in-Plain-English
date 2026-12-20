// CH06 標準誤:從右偏的「住院天數」母體(1000 位虛構病人)抽出放回,每次抽 n 位算平均數,
// 抽 100 次把平均數疊成直方圖(平均數的抽樣分布)。拉 n,看 SE = σ/√n 和直方圖寬度一起變。
// 資料全部是虛構的練習數字。
SIMS[6] = {
  title: '抽 100 次平均住院天數:樣本越大,平均數晃得越少',
  hint: '拉 n 換樣本大小,按「抽 100 次」累積',
  predict: {
    q: '每次從病房母體抽 n 位病人,算平均住院天數。n 從 25 人增加到 100 人(4 倍),平均數的標準誤(SE)會變成原來的多少?',
    choices: ['四分之一', '一半', '差不多不變', '變成 2 倍'],
    answer: 1,
    why: 'SE = σ ÷ √n。n 變 4 倍,分母 √n 只變 2 倍,所以 SE 剩一半:要讓 SE 減半,樣本要變 4 倍。',
  },
  takeaway: 'SE = σ ÷ √n 是「樣本平均數」的 SD:n 越大,平均數越不會晃;但 n 要變 4 倍,SE 才減半。',

  mount(el, ctx) {
    const C = ctx.C, D = C.dist, S = C.stats, { INK, BLUE, PINK, YEL, GRN, LILAC } = C.COL;
    // 虛構母體:1000 位病人的住院天數(1–20 天,右偏)。μ = 5.368、σ = 3.2586(母體 SD,分母 N)
    const COUNTS = [40, 120, 170, 160, 130, 100, 75, 55, 40, 30, 22, 16, 12, 9, 7, 5, 4, 2, 2, 1];
    const N = COUNTS.reduce((a, b) => a + b, 0);
    const MU = COUNTS.reduce((a, f, i) => a + f * (i + 1), 0) / N;
    const SIG = Math.sqrt(COUNTS.reduce((a, f, i) => a + f * (i + 1 - MU) ** 2, 0) / N);
    const CUM = []; COUNTS.reduce((a, f, i) => (CUM[i] = a + f), 0);
    const draw1 = r => { const u = r() * N; let i = 0; while (CUM[i] <= u) i++; return i + 1; }; // 抽出放回
    const XMAX = 20.5, MAXK = 2000;
    // 平均數只可能是 1/n 的整數倍:每組放整數個可能值(約 0.25 天寬),直方圖才不會一格高一格低
    const perBin = () => Math.max(1, Math.round(0.25 * n));

    let W = 520, H = 240, fs = 12, narrow = false;
    let n = 25, means = [], shownK = 0, cancel = () => {}, seed = ctx.seed;
    let runRng = ctx.rng;
    const sampleMean = (r, m) => { let s = 0; for (let j = 0; j < m; j++) s += draw1(r); return s / m; };
    const fresh = () => { cancel(); const r = C.rng(seed * 1009 + n); runRng = r; means = Array.from({ length: 100 }, () => sampleMean(r, n)); shownK = means.length; };

    el.innerHTML = C.svg({ w: W, h: H, label: '上:母體住院天數直方圖;下:抽出的樣本平均數直方圖' });
    const svg = el.querySelector('svg');
    const sl = C.slider({ label: '每次抽幾位病人 n', min: 1, max: 100, step: 1, value: n, fmt: v => v + ' 人', onInput: v => { n = v; fresh(); update(); } });
    el.append(sl.el);
    const more = C.btn('抽 100 次', () => addMore(100));
    const clr = C.btn('清空', () => { cancel(); means = []; shownK = 0; update(); }, { cls: 'sim-btn-ghost' });
    ctx.tools.append(more, clr);
    ctx.reroll((r, s) => { seed = s; fresh(); update(); }, '重新抽');

    function addMore(k) {
      cancel();
      means = means.slice(0, shownK);
      const add = Math.min(k, MAXK - means.length); if (add <= 0) return;
      const from = means.length;
      for (let j = 0; j < add; j++) means.push(sampleMean(runRng, n));
      cancel = C.tween(from, means.length, 900, v => { shownK = Math.round(v); update(); });
    }

    const geom = () => { W = narrow ? 360 : ctx.mode === 'slide' ? 580 : 520; H = narrow ? 312 : 240; fs = narrow ? 15 : 12; };
    function render() {
      const show = ctx.isRevealed(), L = narrow ? 14 : 18, R = W - (narrow ? 12 : 16);
      const sx = C.scale(0, XMAX, L, R);
      const popTop = narrow ? 34 : 28, popBase = narrow ? 92 : 76;
      const mTop = narrow ? 152 : 118, mBase = H - (narrow ? 44 : 38);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      let g = '';
      // 母體
      const cmax = Math.max(...COUNTS), bw = sx(1) - sx(0);
      g += C.T(L, popTop - 12, `母體:${N} 位病人(右偏) μ = ${C.fmt(MU, 2)}、σ = ${C.fmt(SIG, 2)} 天`, { size: fs, a: 'start', w: 700 });
      COUNTS.forEach((f, i) => { const h = (popBase - popTop) * f / cmax; g += C.R(+(sx(i + 1) - bw * 0.42).toFixed(1), +(popBase - h).toFixed(1), +(bw * 0.84).toFixed(1), +h.toFixed(1), { fill: BLUE, w: 1.1 }); });
      g += C.L(L, popBase, R, popBase);
      g += C.L(+sx(MU).toFixed(1), popTop - 4, +sx(MU).toFixed(1), popBase, { dash: '4 3', w: 1.4 });
      // 抽出的平均數
      const list = means.slice(0, shownK), k = list.length;
      const j = perBin(), BIN = j / n, bins = new Map(); list.forEach(m => { const b = Math.floor(Math.round(m * n) / j); bins.set(b, (bins.get(b) || 0) + 1); });
      const bmax = Math.max(8, ...bins.values());
      const sy = c => mBase - (mBase - mTop - 6) * c / bmax;
      g += C.T(L, mTop - 8, k ? `抽了 ${k} 次,每次 n = ${n} 位的平均數` : `按「抽 100 次」:每次抽 n = ${n} 位算平均數`, { size: fs, a: 'start', w: 700 });
      bins.forEach((c, b) => { const x0 = sx((b * j - 0.5) / n), x1 = sx(((b + 1) * j - 0.5) / n); g += C.R(+x0.toFixed(1), +sy(c).toFixed(1), +(x1 - x0).toFixed(2), +(mBase - sy(c)).toFixed(1), { fill: PINK, w: 0.9 }); });
      const se = SIG / Math.sqrt(n);
      if (show && k) {
        // 理論抽樣分布 N(μ, SE²) 換成次數:k × 組距 × 密度
        g += C.P(C.curve(x => k * BIN * D.normPdf(x, MU, se), sx, sy, Math.max(0, MU - 4.2 * se), Math.min(XMAX, MU + 4.2 * se), 160), { w: 2, c: INK });
        g += C.R(+sx(MU - se).toFixed(1), mTop - 2, +(sx(MU + se) - sx(MU - se)).toFixed(1), +(mBase - mTop + 2).toFixed(1), { fill: YEL, w: 0, op: 0.35 });
        g += C.pill(W, narrow ? mTop - 2 : mTop - 24, `±1 SE = ±${C.fmt(se, 2)}`, YEL, { size: fs, within: [2, W - 2] });
      }
      g += C.L(+sx(MU).toFixed(1), mTop - 2, +sx(MU).toFixed(1), mBase, { dash: '4 3', w: 1.4 });
      g += C.axisX(sx, mBase, C.ticks(0, 20, narrow ? 4 : 10), { size: fs, lsize: fs, label: '住院天數(天)', x0: L, x1: R });
      svg.innerHTML = g;
    }
    function results() {
      const list = means.slice(0, shownK), k = list.length, se = SIG / Math.sqrt(n);
      const obs = k > 1 ? S.sd(list) : NaN, mm = k ? S.mean(list) : NaN;
      let html = C.nums([['SE = σ ÷ √n', C.fmt(se, 2) + ' 天', 'pink'], ['實際的 SD', k > 1 ? C.fmt(obs, 2) + ' 天' : '—', 'yel'], ['平均數的平均', k ? C.fmt(mm, 2) + ' 天' : '—', 'blue']]);
      const se25 = SIG / 5, se100 = SIG / 10;
      const inside = k ? list.filter(m => Math.abs(m - MU) <= se).length / k : 0;
      html += C.plain(k > 1
        ? `每次抽 ${n} 位,平均數大多落在 ${C.fmt(MU, 2)} ± ${C.fmt(se, 2)} 天(這 ${k} 次有 ${C.fmt(100 * inside, 0)}%),實際 SD ${C.fmt(obs, 2)} 和 SE 很接近。n = 25 時 SE ${C.fmt(se25, 2)},n = 100 時 ${C.fmt(se100, 2)}:人數 4 倍,SE 剩一半。${n >= 25 ? '母體右偏,平均數卻接近鐘形(中央極限定理)。' : 'n 很小時還看得出母體的右偏。'}`
        : `SE = ${C.fmt(SIG, 2)} ÷ √${n} = ${C.fmt(se, 2)} 天。按「抽 100 次」,看抽出來的平均數散得多開。`);
      ctx.result(html);
    }
    function update() { more.disabled = means.length >= MAXK && shownK >= means.length; render(); results(); }

    fresh();
    geom();
    ctx.onResize(w => { const nar = w < 460; if (nar !== narrow) { narrow = nar; geom(); render(); } });
    ctx.onReveal(() => update());
    update();
    return { destroy() { cancel(); } };
  },
};
