// CH10 單因子 ANOVA:三種衛教方式的滿意度(每組 8 人)。拉桿改「組間差距」和「組內分散」,
// 即時顯示 SS 組間/組內、MS、F、p、η²,以及總變異被拆成兩塊的長條。資料全部是虛構的練習數字。
// 每組的個別分數先置中(組平均數剛好等於設定值),再整體縮放成合併組內 SD 剛好等於拉桿值。
SIMS[10] = {
  title: '三種衛教方式的滿意度:組間差距 vs 組內雜訊',
  hint: '拉兩條拉桿,看 SS 長條和 F 怎麼變',
  predict: {
    q: '三種衛教方式的平均滿意度本來就有一些差距(虛構資料)。平均數不動,只讓每一組裡病人的分數更分散(組內 SD 變大),F 值會怎樣?',
    choices: ['變大', '變小', '不變'],
    answer: 1,
    why: 'F = 組間均方 ÷ 組內均方。組平均數沒動,分子不變;組內越分散,分母越大,F 就變小。組平均數的差距被組內雜訊淹沒了。',
  },
  takeaway: 'F = 組間變異 ÷ 組內變異;F 顯著只說「至少有一對不同」,要靠事後比較才知道是哪幾組。',

  mount(el, ctx) {
    const C = ctx.C, S = C.stats, D = C.dist, { INK, BLUE, PINK, YEL, GRN, LILAC, GREY } = C.COL;
    const NG = 8, K = 3, G0 = 55, OFF = [-1, 0.35, 0.65];
    const NAMES = ['口頭', '單張', '影片'], FILLS = [YEL, GRN, LILAC];
    let spread = 6, wsd = 8, z = [], jit = [];
    let W = 520, H = 256, fs = 12, sy, colX, narrow = false, BY1 = 214, BX = 440;
    const YMIN = 0, YMAX = 100; // 總平均 55:組間差距、組內 SD 都拉到最大時,分數仍落在 0–100 之內
    const geom = nar => {
      narrow = nar; W = nar ? 360 : 520; H = nar ? 340 : 256; fs = nar ? 15 : 12;
      const sl = !nar && ctx.mode === 'slide'; // 簡報寬版:比較扁,一頁才放得下
      if (sl) { W = 680; H = 212; fs = 14; }
      BY1 = nar ? 238 : sl ? 170 : 214; BX = sl ? 560 : 440;
      sy = C.scale(YMIN, YMAX, BY1, nar ? 44 : 40);
      const x0 = nar ? 62 : 70, x1 = nar ? W - 20 : sl ? 470 : 344;
      colX = [0, 1, 2].map(i => x0 + (i + 0.5) * (x1 - x0) / 3);
    };
    geom(false);

    // 每組 8 個標準化離差:先置中,再讓合併組內變異數剛好是 1
    const sample = r => {
      z = []; jit = [];
      for (let k = 0; k < K; k++) { const a = Array.from({ length: NG }, () => C.clamp(r.normal(0, 1), -2.2, 2.2)), m = S.mean(a); z.push(a.map(v => v - m)); jit.push(a.map(() => r() * 2 - 1)); }
      const ss = z.reduce((s, a) => s + a.reduce((t, v) => t + v * v, 0), 0), f = Math.sqrt((K * NG - K) / ss);
      z = z.map(a => a.map(v => v * f));
    };
    sample(ctx.rng);
    const groups = () => z.map((a, k) => a.map(v => G0 + OFF[k] * spread + v * wsd));
    const anova = gs => {
      const all = gs.flat(), N = all.length, gm = +S.mean(all).toFixed(10), means = gs.map(a => +S.mean(a).toFixed(10)); // 去掉浮點尾數,64.55 才會顯示成 64.6
      const ssb = gs.reduce((s, a, k) => s + a.length * (means[k] - gm) ** 2, 0);
      const ssw = gs.reduce((s, a) => s + S.ss(a), 0), sst = S.ss(all);
      const dfb = gs.length - 1, dfw = N - gs.length, msb = ssb / dfb, msw = ssw / dfw, F = msb / msw;
      return { N, gm, means, ssb, ssw, sst, dfb, dfw, msb, msw, F, p: D.pF(F, dfb, dfw), eta2: ssb / sst, sds: gs.map(a => S.sd(a)) };
    };

    el.innerHTML = C.svg({ w: W, h: H, label: '三組滿意度的點圖,每組的平均數與總平均數;旁邊的長條把總平方和拆成組間與組內' });
    const svg = el.querySelector('svg');
    const sl1 = C.slider({ label: '組間差距(組平均數拉開多少)', min: 0, max: 12, step: 1, value: spread, fmt: v => v + ' 分', onInput: v => { spread = v; update(); } });
    const sl2 = C.slider({ label: '組內分散(組內 SD)', min: 2, max: 12, step: 1, value: wsd, fmt: v => v + ' 分', onInput: v => { wsd = v; update(); } });
    el.append(sl1.el, sl2.el);
    ctx.reroll(r => { sample(r); update(); }, '換一批病人');

    function render() {
      const gs = groups(), a = anova(gs);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const xL = colX[0] - (colX[1] - colX[0]) / 2, xR = colX[2] + (colX[1] - colX[0]) / 2;
      const ym = +((sy(YMIN) + sy(YMAX)) / 2).toFixed(1);
      let g = C.T(14, ym, '滿意度(0–100 分)', { size: fs, fill: '#444', attr: `transform="rotate(-90 14 ${ym})"` });
      g += C.axisY(sy, xL, C.ticks(YMIN, YMAX, 4), { size: fs });
      g += C.L(xL, sy(YMIN), xR, sy(YMIN));
      // 總平均數
      g += C.L(xL, +sy(a.gm).toFixed(1), xR, +sy(a.gm).toFixed(1), { c: GREY, dash: '5 4', w: 1.4 });
      if (!narrow) g += C.T(xR + 4, +sy(a.gm).toFixed(1) - 4, '總平均', { size: fs, a: 'start', fill: '#555' }) + C.T(xR + 4, +sy(a.gm).toFixed(1) + 4 + fs, C.fmt(a.gm, 1), { size: fs, a: 'start', fill: '#555' });
      const cw = (colX[1] - colX[0]) * 0.34;
      gs.forEach((arr, k) => {
        const cx = colX[k], m = a.means[k];
        // 組平均數離總平均多遠(組間離差)
        g += C.R(cx - 5, +Math.min(sy(m), sy(a.gm)).toFixed(1), 10, +Math.abs(sy(m) - sy(a.gm)).toFixed(1), { fill: PINK, w: 1, op: 0.9 });
        arr.forEach((v, i) => { g += C.Cc((cx + jit[k][i] * cw * 0.8).toFixed(1), sy(C.clamp(v, YMIN + 1, YMAX)).toFixed(1), narrow ? 5.5 : 4.6, { fill: FILLS[k], w: 1.3 }); });
        g += C.L(+(cx - cw).toFixed(1), +sy(m).toFixed(1), +(cx + cw).toFixed(1), +sy(m).toFixed(1), { w: 3 });
        g += C.T(cx, sy(YMIN) + 7 + fs, NAMES[k] + '衛教', { size: fs, w: 700 });
        g += C.pill(cx, 4, C.fmt(m, 1), FILLS[k], { size: fs, width: narrow ? 58 : 52 });
      });
      // 總平方和拆成兩塊
      const sst = a.sst || 1, pb = a.ssb / sst;
      if (!narrow) {
        const bx = BX, bw = 52, by0 = 40, by1 = BY1, bh = by1 - by0, hb = bh * pb;
        g += C.T(bx + bw / 2, 18, 'SS 總和', { size: fs, w: 700 });
        g += C.R(bx, by0, bw, bh - hb, { fill: BLUE }) + C.R(bx, by0 + bh - hb, bw, hb, { fill: PINK });
        g += C.T(bx + bw / 2, by0 + (bh - hb) / 2 + 4, '組內', { size: fs, w: 700 });
        if (hb > 18) g += C.T(bx + bw / 2, by1 - hb / 2 + 4, '組間', { size: fs, w: 700 });
        g += C.T(bx + bw / 2, by1 + 7 + fs, 'η² ' + C.fmtR(a.eta2), { size: fs, w: 700 });
      } else {
        const bx0 = 20, bx1 = W - 20, by = 298, bw = bx1 - bx0, wb = bw * pb;
        g += C.T(bx0, by - 8, `虛線 = 總平均 ${C.fmt(a.gm, 1)};SS 總和拆兩塊,η² = ${C.fmtR(a.eta2)}`, { size: fs, a: 'start', fill: '#444' });
        g += C.R(bx0, by, wb, 26, { fill: PINK }) + C.R(bx0 + wb, by, bw - wb, 26, { fill: BLUE });
        if (wb > 50) g += C.T(bx0 + wb / 2, by + 18, '組間', { size: fs, w: 700 });
        g += C.T(bx0 + wb + (bw - wb) / 2, by + 18, '組內', { size: fs, w: 700 });
      }
      svg.innerHTML = g;
    }
    function results() {
      const a = anova(groups()), sig = a.p < 0.05, SL = ctx.mode === 'slide';
      const rows = [['SS 組間', C.fmt(a.ssb, 1), 'pink'], ['SS 組內', C.fmt(a.ssw, 1), 'blue'], ['F(' + a.dfb + ', ' + a.dfw + ')', C.fmt(a.F, 2), 'yel'], ['顯著性', C.fmtP(a.p), sig ? 'grn' : '']];
      if (!SL) rows.push(['η²', C.fmtR(a.eta2), 'lilac']); // 簡報頁:η² 已畫在長條下方
      let html = C.nums(rows);
      html += `<p>F = MS 組間 ÷ MS 組內 = (${C.fmt(a.ssb, 1)} ÷ ${a.dfb}) ÷ (${C.fmt(a.ssw, 1)} ÷ ${a.dfw}) = ${C.fmt(a.msb, 1)} ÷ ${C.fmt(a.msw, 1)} = <b>${C.fmt(a.F, 2)}</b></p>`;
      const ms = a.means.map(m => C.fmt(m, 1)).join('、');
      html += C.plain(spread === 0 ? '三組平均數一樣,組間平方和是 0,F = 0:看不出衛教方式有差。' : sig
        ? (SL ? `F 達顯著:組平均數之間的差距比組內雜訊大得多。但 F 只說「至少有一對不同」,哪幾對不同要做事後比較(例如 Tukey HSD)。`
          : `F 達顯著(${C.fmtP(a.p)}):組平均數(${ms})之間的差距,比組內病人彼此的差異大得多。但 F 只說「至少有一對不同」,口頭、單張、影片到底哪幾對不同,要再做事後比較(例如 Tukey HSD)。分組解釋了 ${Math.round(a.eta2 * 100)}% 的變異。`)
        : (SL ? `F 沒有達顯著:組平均數的差距被組內雜訊淹沒,可能只是抽樣造成的,不做事後比較。`
          : `F 沒有達顯著(${C.fmtP(a.p)}):組平均數(${ms})看起來有差,但和組內病人彼此的差異比起來不夠大,可能只是抽樣造成的。這時不做事後比較。`));
      ctx.result(html);
    }
    function update() { render(); results(); }

    ctx.onResize(w => { const nar = w < 460; if (nar !== narrow) { geom(nar); render(); } });
    update();
  },
};
