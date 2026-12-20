// CH07 顯著、效應量、信賴區間:衛教組 vs. 對照組的焦慮分數(獨立兩組,SD 10 分)。
// 拉「真實差異」和「每組人數」,同一個研究重複做 20 次:看 p value、Cohen d、95% CI,
// 以及 20 條 CI 有幾條蓋住真實差異(長期約 95%)。資料全部是虛構的練習數字。
SIMS[7] = {
  title: '衛教能降焦慮嗎?p value、效應量、信賴區間三個一起看',
  hint: '拉真實差異與人數;按「重複實驗 20 次」看 CI 怎麼跳',
  predict: {
    q: '衛教研究每組 5000 人,衛教組焦慮分數只比對照組低 1 分(SD 10,d = 0.1)。結果最可能是?',
    choices: ['顯著,而且臨床上很有意義', '顯著,但差異小到臨床上意義不大', '不顯著,因為差異太小', '不顯著,因為人數太多'],
    answer: 1,
    why: 'SE 只有 0.2 分,差 1 分就是 t ≈ 5、p < .001;但 d = 0.1 很小,病人幾乎感覺不到。顯著不等於重要。',
  },
  takeaway: 'p value 看是不是巧合,Cohen d 看差多大,95% CI 看真實差異可能落在哪:三個一起看。',

  mount(el, ctx) {
    const C = ctx.C, D = C.dist, { INK, BLUE, PINK, YEL, GRN, LILAC, GREY } = C.COL;
    const SD = 10, REPS = 20;
    const NS = [5, 8, 10, 15, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1000, 2000, 5000];
    let delta = 5, ni = NS.indexOf(20), seed = ctx.seed;
    let W = 520, H = 222, fs = 12, narrow = false;
    let reps = [], cum = { k: 0, cover: 0, sig: 0 };
    // 每次實驗只存標準化資料的摘要(z 分數的平均數與離均差平方和);改 Δ 只是平移,改 n 才重抽
    const simulate = r => {
      const n = NS[ni];
      reps = Array.from({ length: REPS }, () => {
        let sc = 0, se = 0; const c = new Float64Array(n), e = new Float64Array(n);
        for (let j = 0; j < n; j++) { c[j] = r.normal(); e[j] = r.normal(); sc += c[j]; se += e[j]; }
        const mc = sc / n, me = se / n; let ssc = 0, sse = 0;
        for (let j = 0; j < n; j++) { ssc += (c[j] - mc) ** 2; sse += (e[j] - me) ** 2; }
        return { mc, me, ssc, sse };
      });
    };
    // 一次實驗的結果:對照組 μ = 50、衛教組 μ = 50 − Δ;差異 = 對照組 − 衛教組(正值 = 衛教後焦慮較低)
    const stat = q => {
      const n = NS[ni], df = 2 * n - 2;
      const mC = 50 + SD * q.mc, mE = 50 - delta + SD * q.me;
      const sp = SD * Math.sqrt((q.ssc + q.sse) / df);
      const diff = mC - mE, se = sp * Math.sqrt(2 / n), t = diff / se, tc = D.tInv(0.975, df);
      return { n, df, mC, mE, sp, diff, se, t, p: D.pT2(t, df), d: diff / sp, lo: diff - tc * se, hi: diff + tc * se };
    };
    const fresh = () => { simulate(C.rng(seed * 7919 + NS[ni])); cum = { k: 0, cover: 0, sig: 0 }; tally(); };
    const tally = () => { reps.map(stat).forEach(s => { cum.k++; if (s.lo <= delta && delta <= s.hi) cum.cover++; if (s.p < 0.05) cum.sig++; }); };

    el.innerHTML = C.svg({ w: W, h: H, label: '20 次重複實驗的 95% 信賴區間;綠線是真實差異,虛線是 0' });
    const svg = el.querySelector('svg');
    const sD = C.slider({ label: '真實差異', min: 0, max: 10, step: 0.5, value: delta, fmt: v => `${C.fmt(v, 1)} 分`, onInput: v => { delta = v; cum = { k: 0, cover: 0, sig: 0 }; tally(); update(); } });
    const sN = C.slider({ label: '每組人數 n', min: 0, max: NS.length - 1, step: 1, value: ni, fmt: i => NS[i] + ' 人', onInput: i => { ni = i; fresh(); update(); } });
    const row = C.h('div', { class: 'sim-row ch07-sls' }, sD.el, sN.el);
    [sD, sN].forEach(s => { s.el.style.flex = '1 1 220px'; s.el.style.marginTop = '0'; });
    row.style.alignItems = 'stretch'; row.style.gap = '0 18px'; row.style.marginTop = '6px';
    el.append(row);
    ctx.reroll((r, s) => { seed = s; simulate(C.rng(seed * 7919 + NS[ni])); tally(); update(); }, '重複實驗 20 次');
    const preset = (n, dl) => () => { delta = dl; sD.set(dl, true); ni = NS.indexOf(n); sN.set(ni, true); fresh(); update(); };
    ctx.tools.append(C.btn('大樣本、小差異', preset(5000, 1), { cls: 'sim-btn-ghost' }), C.btn('小樣本、中等差異', preset(8, 6), { cls: 'sim-btn-ghost' }));

    const geom = () => { W = narrow ? 360 : ctx.mode === 'slide' ? 580 : 520; H = narrow ? 274 : 226; fs = narrow ? 15 : 12; };
    const size = d => { const a = Math.abs(d); return a < 0.2 ? '很小' : a < 0.5 ? '小' : a < 0.8 ? '中' : '大'; };

    function render() {
      const show = ctx.isRevealed(), ss = reps.map(stat);
      const L = narrow ? 14 : 18, R = W - (narrow ? 14 : 18);
      const top = narrow ? 40 : 30, axisY = H - (narrow ? 48 : 40), gap = (axisY - top - 8) / REPS;
      let lo = Math.min(0, delta, ...ss.map(s => s.lo)), hi = Math.max(0, delta, ...ss.map(s => s.hi));
      const pad = (hi - lo) * 0.06 || 1; lo -= pad; hi += pad;
      const sx = C.scale(lo, hi, L + 6, R - 6);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      let g = '';
      const x0 = +sx(0).toFixed(1), xt = +sx(delta).toFixed(1);
      g += C.L(x0, top - 6, x0, axisY, { dash: '4 3', c: GREY, w: 1.4 });
      g += C.R(xt - 1.5, top - 6, 3, axisY - top + 6, { fill: GRN, w: 0 });
      // 兩條參考線的標籤:靠太近時,「0」往左、「真實差異」往右各自錯開
      const pw = t => [...t].length * fs * 0.95 + 18, t0 = '0 = 沒差', t1 = `真實差異 ${C.fmt(delta, 1)}(d ${C.fmtR(delta / SD)})`;
      if (delta === 0) g += C.pill(xt, top - 28, '真實差異 0(沒差)', GRN, { size: fs, within: [2, W - 2] });
      else {
        const sep = xt - x0 < (pw(t0) + pw(t1)) / 2 + 6;
        g += C.pill(sep ? x0 + 6 - pw(t0) / 2 : x0, top - 28, t0, '#fff', { size: fs, within: [2, W - 2 - pw(t1) - 4] });
        g += C.pill(sep ? xt - 6 + pw(t1) / 2 : xt, top - 28, t1, GRN, { size: fs, within: [2 + pw(t0) + 4, W - 2] });
      }
      ss.forEach((s, i) => {
        const y = +(top + gap * (i + 0.5)).toFixed(1), cover = s.lo <= delta && delta <= s.hi, first = i === 0;
        const c = cover ? INK : '#d0306e';
        g += C.L(+sx(s.lo).toFixed(1), y, +sx(s.hi).toFixed(1), y, { c, w: first ? 3.2 : cover ? 1.8 : 2.6 });
        const sig = s.p < 0.05;
        g += C.Cc(+sx(s.diff).toFixed(1), y, first ? 4.2 : 3.2, { fill: show ? (sig ? INK : '#fff') : '#fff', c, w: 1.4 });
      });
      // 「第 1 次」放在第一條 CI 左邊;左邊放不下就改放右邊。白邊讓它壓到別條線時也讀得到
      const lw = fs * 3.4, y1 = +(top + gap * 0.5 + 4).toFixed(1), a0 = sx(ss[0].lo) - 5, b0 = sx(ss[0].hi) + 5;
      const lab1 = a0 - lw >= 2 ? [a0, 'end'] : b0 + lw <= W - 2 ? [b0, 'start'] : [2 + lw, 'end'];
      g += C.T(+lab1[0].toFixed(1), y1, '第 1 次', { size: fs, a: lab1[1], w: 700, attr: 'stroke="#fcfcfa" stroke-width="4" stroke-linejoin="round" paint-order="stroke"' });
      g += C.axisX(sx, axisY, C.ticks(lo, hi, narrow ? 4 : 7), { size: fs, lsize: fs, label: '焦慮分數差異:對照組 − 衛教組(分)', x0: L, x1: R, fmt: v => C.fmt(v, Math.abs(hi - lo) < 4 ? 1 : 0) });
      svg.innerHTML = g;
    }
    // 三位小數剛好是 .050 時多給一位,免得「p = .050」卻被算成顯著(或不顯著)
    const pTxt = p => { const t = C.fmtP(p).replace('p ', ''); return t === '= .050' ? '= ' + p.toFixed(4).replace(/^0/, '') : t; };
    function results() {
      const ss = reps.map(stat), s = ss[0];
      const cover = ss.filter(q => q.lo <= delta && delta <= q.hi).length, sig = ss.filter(q => q.p < 0.05).length;
      let html = C.nums([
        ['p value', pTxt(s.p), s.p < 0.05 ? 'pink' : ''],
        ['Cohen d', `${C.fmt(s.d, 2)}(${size(s.d)})`, 'yel'],
        ['95% CI', `${C.fmt(s.lo, 1)} ~ ${C.fmt(s.hi, 1)}`, 'blue'],
        [`CI 蓋住真值`, `${cover} / ${REPS}`, 'grn'],
      ]);
      html += `<p>第 1 次:t(${s.df}) = ${C.fmt(s.t, 2)};20 次有 ${sig} 次顯著(實心點)。${cum.k > REPS ? `累計 ${cum.k} 次,CI 蓋住真值 ${C.fmt(100 * cum.cover / cum.k, 1)}%(長期約 95%)。` : '長期約 95% 的 CI 會蓋住綠線。'}</p>`;
      let msg;
      const sg = s.p < 0.05, n = s.n;
      if (sg && delta === 0) msg = `這次顯著,但真實差異是 0:這就是型一錯誤,α = .05 時長期約 5% 的研究會這樣。`;
      else if (sg && s.diff < 0) msg = `這次顯著但方向相反(衛教組焦慮反而較高),是抽樣巧合;真實差異其實是 ${C.fmt(delta, 1)} 分。`;
      else if (sg && Math.abs(s.d) < 0.2) msg = `顯著,但 d 只有 ${C.fmt(s.d, 2)}:每組 ${n} 人,SE 只有 ${C.fmt(s.se, 2)} 分,差 ${C.fmt(s.diff, 1)} 分也不像巧合。焦慮只少這一點,臨床上值不值得,要另外判斷。`;
      else if (sg) msg = `顯著,d = ${C.fmt(s.d, 2)}(${size(s.d)}),CI 整條在 0 右邊:衛教組焦慮較低不太像巧合,差距也有一定大小。`;
      else if (delta >= 4) msg = `不顯著,不代表衛教沒用:每組只有 ${n} 人,CI 寬到蓋住 0${s.hi >= delta ? ',也蓋住真實差異' : ''}。真的有差,只是人太少沒驗出來。`;
      else if (delta === 0) msg = '不顯著:CI 蓋住 0。真實差異就是 0,不顯著正是應該的。';
      else msg = `不顯著:CI 蓋住 0。真實差異只有 ${C.fmt(delta, 1)} 分,每組 ${n} 人不容易看出來。`;
      html += C.plain(msg);
      ctx.result(html);
    }
    function update() { render(); results(); }

    fresh();
    geom();
    ctx.onResize(w => { const nar = w < 460; if (nar !== narrow) { narrow = nar; geom(); render(); } });
    ctx.onReveal(() => update());
    update();
    return {};
  },
};
