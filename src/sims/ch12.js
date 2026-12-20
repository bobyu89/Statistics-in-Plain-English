// CH12 重複量數 ANOVA:同一群 10 位病人(虛構)術後三天的疼痛分數。
// 拉桿調「病人之間的個別差異」,比較兩種算法的 F:
//   把 30 個分數當三組不同的人(單因子獨立樣本 ANOVA):個別差異留在誤差裡 → F 變小
//   重複量數 ANOVA:先把個別差異(受試者間變異)拿掉,誤差只剩受試者 × 時間 → F 不受影響
SIMS[12] = {
  title: '同一群病人量三次:把個別差異拿掉,F 會怎樣?',
  hint: '拉動「個別差異」拉桿,看兩種 F 怎麼變',
  predict: {
    q: '10 位病人術後第 1、2、3 天各量一次疼痛分數。如果病人之間的個別差異變大(有人本來就比較怕痛),哪一種分析的 F 會被拖垮?',
    choices: ['把 30 個分數當成三組不同的人(獨立樣本 ANOVA)', '重複量數 ANOVA', '兩種一樣,都會變小'],
    answer: 0,
    why: '獨立樣本 ANOVA 把「每個人本來就不一樣」也算進誤差,分母變大、F 變小。重複量數 ANOVA 每個人跟自己比,先把個別差異拿掉,F 不受影響。',
  },
  takeaway: '同一群人重複測量,個別差異可以從誤差裡拿掉;誤差變小,同樣的時間變化更容易被看見。',

  mount(el, ctx) {
    const C = ctx.C, S = C.stats, D = C.dist, { INK, BLUE, PINK, LILAC, GREY } = C.COL;
    const NP = 10, NT = 3, MU = [5.6, 4.7, 3.9], ERR = 0.7, TMAX = 1.6;
    const DAYS = ['術後第 1 天', '第 2 天', '第 3 天'];
    let tau = 1.2, z = [], e = [];

    // 虛構資料:分數 = 該天平均 + 個別差異(τ × z_i) + 隨機誤差。z 標準化成平均 0、SD 1。
    // 重抽到:個別差異拉到最大時分數仍在 0–10,且示範效果清楚(最大個別差異時獨立樣本 p > .05、重複量數 p < .05)
    function sample(r) {
      for (let k = 0; k < 200; k++) {
        const z0 = Array.from({ length: NP }, () => r.normal(0, 1)), mz = S.mean(z0), sz = S.sd(z0);
        z = z0.map(v => (v - mz) / sz);
        e = Array.from({ length: NP }, () => Array.from({ length: NT }, () => r.normal(0, ERR)));
        const hi = scores(TMAX).flat(), lo = scores(0);
        if (Math.min(...hi) < 0 || Math.max(...hi) > 10) continue;
        const a = anova(scores(TMAX)), b = anova(lo);
        if (a.pInd > 0.05 && a.pRM < 0.05 && b.pInd < 0.05) return;
      }
    }
    const scores = t => z.map((zi, i) => MU.map((mu, j) => mu + t * zi + e[i][j]));
    function anova(Y) {
      const all = Y.flat(), G = S.mean(all);
      const tM = MU.map((_, j) => S.mean(Y.map(r => r[j]))), pM = Y.map(r => S.mean(r));
      const ssT = all.reduce((s, y) => s + (y - G) ** 2, 0);
      const ssTime = NP * tM.reduce((s, v) => s + (v - G) ** 2, 0);
      const ssSubj = NT * pM.reduce((s, v) => s + (v - G) ** 2, 0);
      const ssErr = ssT - ssTime - ssSubj, ssWithin = ssT - ssTime;
      const dfTime = NT - 1, dfErr = (NT - 1) * (NP - 1), dfW = NT * (NP - 1);
      const Fi = (ssTime / dfTime) / (ssWithin / dfW), Fr = (ssTime / dfTime) / (ssErr / dfErr);
      return { G, tM, ssT, ssTime, ssSubj, ssErr, ssWithin, dfTime, dfErr, dfW, Fi, Fr, pInd: D.pF(Fi, dfTime, dfW), pRM: D.pF(Fr, dfTime, dfErr) };
    }
    sample(ctx.rng);

    let W, H, fs, sx, sy, BY, LW;
    const geom = narrow => {
      W = narrow ? 360 : 520; H = narrow ? 262 : 214; fs = narrow ? 15 : 12.5;
      const top = 12, bot = narrow ? 150 : 116;
      sy = C.scale(0, 10, bot, top);
      const x0 = narrow ? 70 : 92, x1 = narrow ? 300 : 430;
      sx = j => x0 + (x1 - x0) * j / (NT - 1);
      BY = narrow ? 186 : 150; LW = narrow ? 74 : 76;
    };
    geom(false);

    el.innerHTML = C.svg({ w: W, h: H, label: '10 位病人三天的疼痛分數折線(細線),粗線是每天平均;下方長條是兩種分析怎麼切變異' });
    const svg = el.querySelector('svg');
    const sl = C.slider({ label: '病人之間的個別差異(SD)', min: 0, max: TMAX, step: 0.1, value: tau, fmt: v => C.fmt(v, 1) + ' 分', onInput: v => { tau = v; update(); } });
    el.append(sl.el);
    ctx.reroll(r => { sample(r); update(); }, '重新抽 10 位病人');

    function render() {
      const Y = scores(tau), A = anova(Y), show = ctx.isRevealed();
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const ax = W < 400 ? 40 : 44;
      let g = '';
      [0, 5, 10].forEach(t => { g += C.L(ax, sy(t), W - 10, sy(t), { c: '#e6e6e3', w: 1 }); });
      g += C.axisY(sy, ax, [0, 2, 4, 6, 8, 10], { size: fs });
      const my = +((sy(0) + sy(10)) / 2).toFixed(1);
      g += C.T(14, my, '疼痛分數', { size: fs, fill: '#444', attr: `transform="rotate(-90 14 ${my})"` });
      DAYS.forEach((d, j) => { g += C.T(sx(j), sy(0) + fs + 8, d, { size: fs, w: 600 }); });
      // 每位病人一條細線
      Y.forEach(r => { g += C.P('M' + r.map((y, j) => `${sx(j).toFixed(1)} ${sy(y).toFixed(1)}`).join(' L'), { c: INK, w: 1.1, op: 0.45 }); });
      Y.forEach(r => r.forEach((y, j) => { g += C.Cc(sx(j).toFixed(1), sy(y).toFixed(1), 2.6, { fill: BLUE, w: 1 }); }));
      // 每天平均(粗線)
      g += C.P('M' + A.tM.map((y, j) => `${sx(j).toFixed(1)} ${sy(y).toFixed(1)}`).join(' L'), { c: INK, w: 3 });
      A.tM.forEach((y, j) => { g += C.Cc(sx(j).toFixed(1), sy(y).toFixed(1), 6, { fill: PINK, w: 1.8 }); g += C.T(+(sx(j) + 10).toFixed(1), +(sy(y) - 8).toFixed(1), C.fmt(y, 1), { size: fs, w: 700, a: 'start' }); });
      // 變異怎麼切:兩條同長的長條(總平方和)
      const bx = LW + 8, bw = W - 10 - bx, k = bw / A.ssT, bh = W < 400 ? 26 : 22;
      const seg = (x, w, fill, y, txt, o = {}) => C.R(x.toFixed(1), y, w, bh, { fill, w: 1.4, attr: o.dash ? 'stroke-dasharray="4 3"' : '', op: o.op }) + (txt && w > [...txt].length * fs + 6 ? C.T(+(x + w / 2).toFixed(1), y + bh / 2 + fs * 0.36, txt, { size: fs, w: 700 }) : '');
      const wT = A.ssTime * k, wS = A.ssSubj * k, wE = A.ssErr * k;
      const y1 = BY, y2 = BY + bh + (W < 400 ? 12 : 10);
      g += C.T(4, y1 + bh / 2 + fs * 0.36, '獨立樣本', { size: fs, w: 700, a: 'start' });
      g += C.T(4, y2 + bh / 2 + fs * 0.36, '重複量數', { size: fs, w: 700, a: 'start' });
      g += seg(bx, wT, PINK, y1, '時間') + seg(bx + wT, wS + wE, BLUE, y1, '誤差(含個別差異)');
      g += seg(bx, wT, PINK, y2, '時間') + seg(bx + wT, wS, LILAC, y2, show ? '個別差異(拿掉)' : '個別差異', { dash: 1 }) + seg(bx + wT + wS, wE, BLUE, y2, '誤差');
      svg.innerHTML = g;
      svg.dataset.scores = JSON.stringify(Y); // 給自動檢查核對數字用
      return A;
    }

    function results() {
      const A = anova(scores(tau)), pct = A.ssSubj / A.ssT * 100;
      let html = C.nums([
        [`獨立樣本 F(${A.dfTime}, ${A.dfW})`, `${C.fmt(A.Fi, 2)}<span>${C.fmtP(A.pInd)}</span>`, 'blue'],
        [`重複量數 F(${A.dfTime}, ${A.dfErr})`, `${C.fmt(A.Fr, 2)}<span>${C.fmtP(A.pRM)}</span>`, 'pink'],
        ['個別差異佔全部變異', `${C.fmt(pct, 0)}%`, 'lilac'],
      ]);
      html += `<p>F 的分子都是時間的均方 ${C.fmt(A.ssTime / A.dfTime, 2)};分母(誤差均方)獨立樣本 ${C.fmt(A.ssWithin / A.dfW, 2)},重複量數 ${C.fmt(A.ssErr / A.dfErr, 2)}。</p>`;
      const sigI = A.pInd < 0.05, F0 = anova(scores(0)).Fi, drop = A.Fi < F0 * 0.95;
      let txt;
      if (tau < 0.15) txt = `病人之間幾乎一樣時,兩種算法差不多(F ${C.fmt(A.Fi, 1)} 對 ${C.fmt(A.Fr, 1)})。把拉桿往右拉,讓個別差異變大看看。`;
      else txt = `每天的平均沒變,只是病人之間差得比較多。獨立樣本把個別差異當成誤差,F ${drop ? '從 ' + C.fmt(F0, 1) + ' 掉到' : '是'} ${C.fmt(A.Fi, 1)}${sigI ? '' : ',不顯著了'};重複量數每個人跟自己比,F 還是 ${C.fmt(A.Fr, 1)}。`;
      html += C.plain(txt);
      ctx.result(html);
    }
    function update() { render(); results(); }

    ctx.onResize(w => { const nar = w < 460; if (nar !== (W < 400)) { geom(nar); render(); } });
    ctx.onReveal(() => update());
    update();
  },
};
