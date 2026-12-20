// CH09 t 檢定:兩組術後疼痛分數的分布,拉桿改平均差、SD、每組人數;即時顯示重疊、SE、t、df、p。
// 用合併變異數(pooled)的獨立樣本 t 檢定:兩組人數與 SD 相同,所以 Welch 版的 t、df 也一樣。
// 拉桿設定的是「觀察到的」樣本統計量,沒有亂數。資料全部是虛構的練習數字。
SIMS[9] = {
  title: '兩組疼痛分數:差多少、多分散、幾個人,t 才夠大?',
  hint: '拉三條拉桿看重疊和 t(pooled 獨立樣本 t 檢定)',
  predict: {
    q: '兩組病人的平均疼痛分數差 1 分(虛構資料)。平均差和人數都不變,只把兩組的 SD 變成原來的兩倍,t 值會怎樣?',
    choices: ['變成兩倍', '變成一半', '不變', '變成四分之一'],
    answer: 1,
    why: 't = 平均差 ÷ 差異的標準誤,而標準誤 = SD × √(1/n₁ + 1/n₂)。SD 變兩倍,分母就變兩倍,t 剛好變一半。',
  },
  takeaway: 't = 兩組平均數的差 ÷ 差異的標準誤;差越大、SD 越小、人數越多,t 越大,p 越小。',

  mount(el, ctx) {
    const C = ctx.C, D = C.dist, { INK, BLUE, PINK, YEL, LILAC, GREY } = C.COL;
    const BASE = 6.0; // 常規照護組平均疼痛分數(0–10)
    let diff = 1.0, sd = 1.5, n = 20;
    // 三種版面:手機窄版(上下疊)、講義寬版(上下疊)、簡報寬版(左右並排,比較矮,一頁才放得下)
    let W = 520, H = 262, fs = 12, sx, st, top, base1, tTop, tBase, tTitle, tLo, side = false;
    const geom = narrow => {
      side = !narrow && ctx.mode === 'slide';
      if (side) {
        W = 760; H = 182; fs = 15; top = 32; base1 = 140; tTitle = 18; tTop = 64; tBase = 140; tLo = 400;
        sx = C.scale(0, 10, 22, 360); st = C.scale(-6, 6, 400, 740);
        return;
      }
      W = narrow ? 360 : 520; H = narrow ? 340 : 262; fs = narrow ? 15 : 12;
      sx = C.scale(0, 10, narrow ? 18 : 24, W - (narrow ? 18 : 24));
      top = 30; base1 = narrow ? 168 : 118; tTitle = base1 + (narrow ? 44 : 38);
      tTop = base1 + (narrow ? 78 : 70); tBase = H - (narrow ? 34 : 28); tLo = W * 0.45;
      st = C.scale(-6, 6, narrow ? 18 : 24, W - (narrow ? 18 : 24));
    };
    geom(false);

    const calc = () => {
      const se = sd * Math.sqrt(1 / n + 1 / n), t = diff / se, df = 2 * n - 2;
      const p = D.pT2(t, df), crit = D.tInv(0.975, df), d = diff / sd, ovl = 2 * D.normCdf(-Math.abs(d) / 2);
      return { se, t, df, p, crit, d, ovl };
    };

    el.innerHTML = C.svg({ w: W, h: H, label: '上:兩組疼痛分數的分布曲線與重疊區;下:t 分布、臨界值與觀察到的 t' });
    const svg = el.querySelector('svg');
    const sl1 = C.slider({ label: '平均差(分)', min: 0, max: 3, step: 0.1, value: diff, fmt: v => v.toFixed(1), onInput: v => { diff = v; update(); } });
    const sl2 = C.slider({ label: '兩組的 SD(分)', min: 0.5, max: 3, step: 0.1, value: sd, fmt: v => v.toFixed(1), onInput: v => { sd = v; update(); } });
    const sl3 = C.slider({ label: '每組人數 n', min: 5, max: 100, step: 1, value: n, fmt: v => v + ' 人', onInput: v => { n = v; update(); } });
    el.append(sl1.el, sl2.el, sl3.el);
    const dbl = C.btn('SD × 2', () => sl2.set(C.round(sd * 2, 1)), { cls: 'sim-btn-ghost' });
    const half = C.btn('SD ÷ 2', () => sl2.set(C.round(Math.max(0.5, sd / 2), 1)), { cls: 'sim-btn-ghost' });
    if (ctx.mode !== 'slide') ctx.tools.append(dbl, half); // 簡報頁省掉這兩顆(拉桿一樣能做),橫式一頁才放得下

    function render() {
      const k = calc(), mA = BASE, mB = BASE - diff;
      const peak = D.normPdf(0, 0, sd), sy = C.scale(0, peak, base1, top + 28);
      const fA = x => D.normPdf(x, mA, sd), fB = x => D.normPdf(x, mB, sd);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      let g = C.T(sx(0) - 2, 16, '術後疼痛分數的分布(每條曲線是一組病人)', { size: fs, a: 'start', fill: '#444' });
      g += C.P(C.curve(x => Math.min(fA(x), fB(x)), sx, sy, 0, 10, 160, true), { fill: LILAC, c: 'none', w: 0 });
      g += C.P(C.curve(fA, sx, sy, 0, 10, 160), { c: INK, w: 2 }) + C.P(C.curve(fB, sx, sy, 0, 10, 160), { c: INK, w: 2, dash: '6 4' });
      g += C.L(+sx(mA).toFixed(1), sy(peak), +sx(mA).toFixed(1), base1, { c: GREY, w: 1.2 }) + C.L(+sx(mB).toFixed(1), sy(peak), +sx(mB).toFixed(1), base1, { c: GREY, w: 1.2, dash: '3 3' });
      // 兩個平均數的標籤:靠太近時上下錯開
      // 兩個平均數的標籤:靠太近時左右排開(新方案在左)
      const lb = '新方案 ' + mB.toFixed(1), la = '常規 ' + mA.toFixed(1), wB = [...lb].length * fs * 0.95 + 18, wA = [...la].length * fs * 0.95 + 18;
      let xB = sx(mB), xA = sx(mA);
      if (xA - xB < (wA + wB) / 2 + 4) { const mid = (xA + xB) / 2; xB = mid - wB / 2 - 2; xA = mid + wA / 2 + 2; }
      if (xB - wB / 2 < 2) { const k = 2 - (xB - wB / 2); xB += k; xA = Math.max(xA, xB + (wA + wB) / 2 + 4); }
      g += C.pill(xB, top - 2, lb, BLUE, { size: fs, within: [2, W - 2] }) + C.pill(xA, top - 2, la, YEL, { size: fs, within: [2, W - 2] });
      g += C.axisX(sx, base1, C.ticks(0, 10, W < 400 || side ? 5 : 10), { size: fs });
      // 下:t 分布(df),兩側拒絕區、觀察到的 t
      const tpk = D.tPdf(0, k.df), ty = C.scale(0, tpk, tBase, tTop);
      g += C.T(st(-6) - 2, tTitle, `t 分布(df = ${k.df})`, { size: fs, a: 'start', fill: '#444' }) + C.T(st(6) + 2, tTitle, '粉紅區:p < .05', { size: fs, a: 'end', fill: '#444' });
      g += C.P(C.curve(x => D.tPdf(x, k.df), st, ty, k.crit, 6, 60, true), { fill: PINK, c: 'none', w: 0 }) + C.P(C.curve(x => D.tPdf(x, k.df), st, ty, -6, -k.crit, 60, true), { fill: PINK, c: 'none', w: 0 });
      g += C.P(C.curve(x => D.tPdf(x, k.df), st, ty, -6, 6, 120), { c: INK, w: 1.6 });
      g += C.L(st(-6), tBase, st(6), tBase);
      [-k.crit, k.crit].forEach(c => { g += C.L(+st(c).toFixed(1), tBase, +st(c).toFixed(1), tBase + 5) + C.T(+st(c).toFixed(1), tBase + 7 + fs, (c < 0 ? '−' : '') + Math.abs(c).toFixed(2), { size: fs, fill: '#333' }); });
      g += C.T(+st(0).toFixed(1), tBase + 7 + fs, '0', { size: fs, fill: '#333' });
      const tc = C.clamp(k.t, -6, 6), xt = +st(tc).toFixed(1), off = k.t > 6;
      g += C.L(xt, tTop - 4, xt, tBase, { c: INK, w: 2.4 });
      g += C.pill(xt, tTop - 26, 't = ' + C.fmt(k.t, 2) + (off ? ' →' : ''), PINK, { size: fs, within: [tLo, W - 2] });
      svg.innerHTML = g;
    }
    function results() {
      const k = calc(), sig = k.p < 0.05, SL = ctx.mode === 'slide';
      let html = C.nums([['t', C.fmt(k.t, 2), 'pink'], ['df', String(k.df)], ['顯著性', C.fmtP(k.p), sig ? 'grn' : ''], ['兩組重疊', Math.round(k.ovl * 100) + '%', 'lilac']]);
      html += `<p>t = 平均差 ÷ SE = ${diff.toFixed(1)} ÷ ${C.fmt(k.se, 3)} = <b>${C.fmt(k.t, 2)}</b>(SE = SD × √(2/n) = ${sd.toFixed(1)} × √(2/${n}))</p>`;
      let why = diff === 0 ? '兩組平均數一樣,t = 0,完全沒有證據說有差。' :
        `觀察到的差是「純抽樣就會出現的差距(SE)」的 ${C.fmt(k.t, 2)} 倍;臨界值 ±${C.fmt(k.crit, 2)},雙尾 ${C.fmtP(k.p)},${sig ? '在 α = .05 下達顯著' : '沒有達顯著'}。`;
      if (!SL && diff > 0) why += ` 兩組分數重疊約 ${Math.round(k.ovl * 100)}%(d = ${C.fmt(k.d, 2)}),${k.ovl > 0.5 ? (sig ? '顯著不代表每個人都有差:很多新方案病人仍和常規組一樣痛。' : '兩組的分數大半疊在一起。') : '兩組分數分得很開。'}`;
      html += C.plain(why);
      if (!SL) html += '<p>本頁用合併變異數(pooled)的獨立樣本 t 檢定;兩組人數和 SD 相同,Welch 版的 t、df 也一樣。</p>';
      ctx.result(html);
    }
    function update() { dbl.disabled = sd * 2 > 3.0001; half.disabled = sd / 2 < 0.4999; render(); results(); }

    ctx.onResize(w => { const nar = w < 460; if (nar !== (W < 400)) { geom(nar); render(); } });
    update();
  },
};
