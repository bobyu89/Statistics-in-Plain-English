// CH01 抽樣:1000 位虛構住院病人(白天班入院 600 人、夜間入院 400 人),比較隨機抽樣與便利抽樣(只抽白天班)。
// 拉桿改樣本數 n;每個設定都抽 20 次樣本,看樣本平均數「偏在哪裡」(偏誤)和「散得多開」(雜訊)。
// 資料全部是虛構的練習數字;寫法照 src/sims/ch02.js(見 docs/SIMS.md)。
const CH01_N = 1000, CH01_DAY = 600, CH01_REPS = 20;
// 純計算(沒有 DOM),也給 node 的數字核對用
const CH01_CALC = {
  // 母體:種子固定,所以每次打開都是同一群病人。前 600 人白天班入院,後 400 人夜間入院(通常病情較重、住較久)
  population(C) {
    const r = C.rng(1101), out = [];
    for (let i = 0; i < CH01_N; i++) {
      const night = i >= CH01_DAY;
      out.push(C.clamp(Math.round(Math.exp(r.normal(Math.log(night ? 7.2 : 4.5), 0.42))), 1, 25));
    }
    return out;
  },
  // 抽一個大小 n 的樣本(不放回):隨機 = 1000 人都可能;便利 = 只從前 600 人(白天班)抽
  sample(r, n, conv) {
    const pool = Array.from({ length: conv ? CH01_DAY : CH01_N }, (_, i) => i);
    for (let i = 0; i < n; i++) { const j = i + Math.floor(r() * (pool.length - i)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    return pool.slice(0, n);
  },
  // 一個設定的 20 次樣本:種子由 (底種子, n, 抽樣方式) 決定,拉回同一個 n 會看到同一組結果
  reps(C, pop, base, n, conv) {
    const r = C.rng(base + n * 31 + (conv ? 7919 : 0)), S = C.stats, list = [];
    for (let k = 0; k < CH01_REPS; k++) { const idx = CH01_CALC.sample(r, n, conv); list.push({ idx, mean: S.mean(idx.map(i => pop[i])) }); }
    const means = list.map(x => x.mean);
    return { list, avg: S.mean(means), sd: S.sd(means) };
  },
};

SIMS[1] = {
  title: '病房抽樣:樣本加大,能不能修好偏誤?',
  hint: '切換抽樣方式,拉動樣本數 n',
  predict: {
    q: '1000 位住院病人(虛構),夜間入院的人通常住比較久。只抽白天班入院的病人(便利抽樣),樣本從 20 人加到 500 人,平均住院天數的偏誤會怎樣?',
    choices: ['會修好:樣本越大越接近真正的平均', '修不好:樣本變大只是更穩定地偏在同一邊', '超過 100 人以後偏誤就消失'],
    answer: 1,
    why: '偏誤來自「誰有機會被抽到」:夜間入院的病人一個都抽不到,抽再多人平均數還是偏低。樣本變大只會讓雜訊變小。',
  },
  takeaway: '樣本數管雜訊,抽樣方式管偏誤:便利樣本抽得再多,也修不好「有人沒機會被抽到」造成的偏誤。',
  _calc: CH01_CALC,

  mount(el, ctx) {
    const C = ctx.C, S = C.stats, { INK, PINK, YEL, LILAC, GRN, GREY } = C.COL;
    const pop = CH01_CALC.population(C);
    const mu = S.mean(pop), muDay = S.mean(pop.slice(0, CH01_DAY)), muNight = S.mean(pop.slice(CH01_DAY));
    let n = 20, conv = false, base = ctx.seed * 1000, cur = null;
    // 寬版 520;手機窄版 360(格子 40 欄、字放大)
    let W, H, cols, cw, chh, gx, gy, sx, fs, rr;
    const LO = 3, HI = 10; // n = 10 的隨機樣本平均數偶爾超過 9 天,上限放到 10 才不會被壓在邊上
    const geom = narrow => {
      // 簡報頁比較矮:寬版改成更扁的 560 寬、列距 5.6
      const sl = !narrow && ctx.mode === 'slide';
      W = narrow ? 360 : sl ? 560 : 520; cols = narrow ? 40 : 50; fs = narrow ? 15 : 12;
      gx = narrow ? 18 : 20; gy = narrow ? 30 : 24; cw = (W - 2 * gx) / cols; chh = narrow ? 6.4 : sl ? 5.6 : 6.6; rr = narrow ? 2.7 : 2.8;
      const rows = CH01_N / cols; H = Math.round(gy + rows * chh + (narrow ? 132 : 108));
      sx = C.scale(LO, HI, narrow ? 24 : 34, W - (narrow ? 18 : 30));
    };
    geom(false);

    el.innerHTML = C.svg({ w: W, h: H, label: '上半部:1000 位病人,深色是這次抽到的人;下半部:20 次樣本平均數的位置' });
    const svg = el.querySelector('svg');
    const seg = C.seg([{ v: false, label: '隨機抽樣' }, { v: true, label: '便利抽樣(只抽白天班)' }], conv, v => { conv = v; update(); }, { label: '抽樣方式' });
    ctx.tools.append(seg.el);
    const sl = C.slider({ label: '樣本數 n', min: 10, max: 500, step: 10, value: n, fmt: v => v + ' 人', onInput: v => { n = v; update(); } });
    el.append(sl.el);
    ctx.reroll((r, seed) => { base = seed * 1000; update(); }, '重新抽 20 次');

    function render() {
      if (!cur) return;
      const show = ctx.isRevealed(), rows = CH01_N / cols, picked = new Set(cur.list[0].idx);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      // 圖例(窄版用短標籤)
      const nar = W < 400, items = [[YEL, nar ? `白天班 ${CH01_DAY}` : `白天班入院 ${CH01_DAY}`], [LILAC, nar ? `夜間 ${CH01_N - CH01_DAY}` : `夜間入院 ${CH01_N - CH01_DAY}`], [INK, '抽到']];
      let g = '', lx = gx + 5;
      items.forEach(([fill, label]) => { g += C.Cc(lx, 12, 5, { fill, w: 1.2 }) + C.T(lx + 9, 12 + fs * 0.35, label, { size: fs, a: 'start' }); lx += 22 + [...label].reduce((w, ch) => w + (ch.charCodeAt(0) > 255 ? fs : fs * 0.6), 0); });
      // 1000 位病人(未抽到:淡色;抽到:深色)
      let dots = '', hit = '';
      for (let i = 0; i < CH01_N; i++) {
        const x = (gx + (i % cols + 0.5) * cw).toFixed(1), y = (gy + (Math.floor(i / cols) + 0.5) * chh).toFixed(1);
        if (picked.has(i)) hit += `<circle cx="${x}" cy="${y}" r="${rr}"/>`;
        else dots += `<circle cx="${x}" cy="${y}" r="${rr}" fill="${i < CH01_DAY ? YEL : LILAC}"/>`;
      }
      g += `<g stroke="none">${dots}</g><g fill="${INK}" stroke="none">${hit}</g>`;
      // 白天班/夜間分界線
      const yb = gy + (CH01_DAY / cols) * chh;
      g += C.L(gx - 4, yb.toFixed(1), W - gx + 4, yb.toFixed(1), { c: GREY, w: 1, dash: '3 3' });
      // 下半部:20 次樣本平均數
      const by = gy + rows * chh + (W < 400 ? 86 : 70);
      g += C.axisX(sx, by, C.ticks(LO, HI, 7), { label: '', size: fs, x0: sx(LO) - 6, x1: sx(HI) + 6 });
      g += C.T(W / 2, by + 2 * fs + 12, '每個點 = 一次樣本的平均住院天數(天)', { size: fs, fill: '#333' });
      const vline = (v, label, fill, y) => C.L(+sx(v).toFixed(1), y + 10, +sx(v).toFixed(1), by, { dash: '4 3' }) + C.pill(sx(v), y, label, fill, { size: fs, within: [2, W - 2] });
      const topY = gy + rows * chh + 6;
      if (show) g += vline(muDay, `白天班平均 ${C.fmt(muDay, 1)}`, YEL, topY + fs + 10);
      g += vline(mu, `母體 μ = ${C.fmt(mu, 1)}`, GRN, topY);
      // 20 個樣本平均數疊成點圖(疊太高時壓縮間距,不蓋到上面的標籤)
      const bin = s => Math.round(C.clamp(sx(s.mean), sx(LO), sx(HI)) / 7), cnt = new Map();
      cur.list.forEach(s => cnt.set(bin(s), (cnt.get(bin(s)) || 0) + 1));
      const gap = Math.min(7, 20 / Math.max(1, Math.max(...cnt.values()) - 1)), stack = new Map();
      cur.list.forEach((s, k) => {
        const x = C.clamp(sx(s.mean), sx(LO), sx(HI)), b = bin(s), h = stack.get(b) || 0; stack.set(b, h + 1);
        g += C.Cc(x.toFixed(1), (by - 5 - h * gap).toFixed(1), 3.6, { fill: k === 0 ? INK : PINK, w: 1.2 });
      });
      svg.innerHTML = g;
    }
    function results() {
      // 20 次平均 = 整數和 ÷ (20n),常剛好落在 .xx5;加一點點再四捨五入,和 μ 一樣「五入」
      const last = cur.list[0].mean, bias = cur.avg - mu, f2 = x => C.fmt(x + 1e-9, 2);
      let html = C.nums([
        ['母體 μ', C.fmt(mu, 2) + ' 天', 'grn'],
        ['20 次 X̄ 平均', f2(cur.avg) + ' 天', 'pink'],
        ['偏誤', (bias >= 0 ? '+' : '') + f2(bias) + ' 天', 'yel'],
        ['雜訊 SD', C.fmt(cur.sd, 2) + ' 天', 'blue'],
      ]);
      html += `<p>深色那次 X̄ = ${f2(last)} 天;偏誤 = 20 次平均 − μ。</p>`;
      html += conv
        ? C.plain(`夜間入院的人(平均 ${C.fmt(muNight, 1)} 天)抽不到,20 次 X̄ 都擠在白天班平均 ${C.fmt(muDay, 1)} 天附近。n 加大只讓點更集中,整群還是偏低 ${C.fmt(Math.abs(bias), 1)} 天。`)
        : C.plain(`每個人被抽到的機會相等,20 次 X̄ 圍在 μ 兩邊(偏誤只有 ${f2(bias)} 天)。n 越大點越集中:隨機抽樣的誤差只是雜訊,樣本加大就變小。`);
      ctx.result(html);
    }
    function update() { cur = CH01_CALC.reps(C, pop, base, n, conv); render(); results(); }

    ctx.onResize(w => { const nar = w < 460; if (nar !== (W < 400)) { geom(nar); render(); } });
    ctx.onReveal(() => update());
    update();
  },
};
