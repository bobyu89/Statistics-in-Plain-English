// CH15 因素分析與信度:工作滿意度量表的題間相關熱圖 + Cronbach's α。
// 拉桿改題數 k 與題間平均相關 r̄,α = k·r̄ / (1 + (k − 1)·r̄) 即時變化;切到「兩個因素」看熱圖分成兩塊。
// 資料全部是虛構的練習設定。

// 標準化 α(Spearman-Brown 形式)
const alphaStd = (k, rbar) => k * rbar / (1 + (k - 1) * rbar);

// 對稱矩陣特徵值(Jacobi 旋轉),由大到小
function eigSym(M) {
  const n = M.length, A = M.map(r => r.slice());
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-300) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
      const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
      for (let k = 0; k < n; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
    }
  }
  return A.map((r, i) => r[i]).sort((a, b) => b - a);
}

// 純計算(測試也用):fac[i] = 第 i 題屬於哪個因素(0/1);two=false 時全部同一個因素
function relCalc(k, r, rb, two, fac) {
  const f = i => two ? fac[i] : 0;
  const M = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => i === j ? 1 : f(i) === f(j) ? r : rb));
  let s = 0; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (i !== j) s += M[i][j];
  const rbar = s / (k * (k - 1));
  const alpha = alphaStd(k, rbar);
  const kA = two ? fac.slice(0, k).filter(x => x === 0).length : k, kB = k - kA;
  const ev = eigSym(M);
  return { M, rbar, alpha, kA, kB, aA: kA > 1 ? alphaStd(kA, r) : null, aB: kB > 1 ? alphaStd(kB, r) : null, ev, nBig: ev.filter(x => x > 1 + 1e-9).length };
}

SIMS[15] = {
  title: '工作滿意度量表:題數和題間相關,怎麼決定 α?',
  hint: '拉桿改題數與題間相關,切換一個/兩個因素',
  predict: {
    q: '一份工作滿意度量表 6 題,題間平均相關 r̄ = .30,α 約 .72。再加 6 題、平均相關一樣是 .30,α 會?',
    choices: ['變高', '不變,因為相關沒變', '變低,題目越多越亂'],
    answer: 0,
    why: 'α = k·r̄ / (1 + (k − 1)·r̄)。r̄ 不變時,k 從 6 變 12,α 從 1.8/2.5 = .72 升到 3.6/4.3 ≈ .84。題目多,個別題目的雜訊互相抵消,總分就更穩定。',
  },
  takeaway: '題目多,α 就升高;α 高不代表只量一件事,要先用因素分析看題目分幾群。',
  _calc: relCalc, _alpha: alphaStd, _eig: eigSym,

  mount(el, ctx) {
    const C = ctx.C, { BLUE, PINK, YEL, GRN, LILAC, INK, GREY } = C.COL;
    let k = 6, r = 0.30, rb = 0.05, two = false, grouped = false, narrow = false;
    let fac = [], hist = null;
    // 每題屬於哪個因素:前一半薪資福利(0)、後一半主管支持(1),用種子亂數決定是哪幾題
    const assign = rng => { const ids = rng.shuffle(Array.from({ length: 12 }, (_, i) => i)); fac = Array(12).fill(1); ids.slice(0, 6).forEach(i => { fac[i] = 0; }); };
    assign(ctx.rng);
    // 題數 k 時,前 k 題各屬哪個因素:讓兩群人數盡量一樣
    const facK = () => { const out = [], cnt = [0, 0], cap = [Math.ceil(k / 2), Math.floor(k / 2)]; for (let i = 0; i < k; i++) { let f = fac[i]; if (cnt[f] >= cap[f]) f = 1 - f; out.push(f); cnt[f]++; } return out; };

    const svgBox = C.h('div', {});
    el.append(svgBox);
    const slK = C.slider({ label: '題數 k', min: 2, max: 12, step: 1, value: k, fmt: v => v + ' 題', onInput: v => { k = v; update(); } });
    const slR = C.slider({ label: '題間相關 r̄', min: 0, max: 0.9, step: 0.05, value: r, fmt: v => C.fmtR(v, 2), onInput: v => { r = v; if (rb > r) { rb = r; slB.set(rb, true); } update(); } });
    const slB = C.slider({ label: '跨因素相關', min: 0, max: 0.9, step: 0.05, value: rb, fmt: v => C.fmtR(v, 2), onInput: v => { if (v > r) { v = r; slB.set(v, true); } rb = v; update(); } });
    slB.el.style.display = 'none'; // 不能用 hidden:簡報版 .sim-slider 有 display:grid 會蓋掉
    // 簡報寬版:拉桿兩欄並排,省高度
    const sliders = C.h('div', { style: ctx.mode === 'slide' ? 'display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:0 18px' : '' }, slK.el, slR.el, slB.el);
    el.append(sliders);
    const seg = C.seg([{ v: false, label: '一個因素' }, { v: true, label: '兩個因素' }], false, v => { two = v; if (!v) grouped = false; update(); }, { label: '題目結構' });
    const grpBtn = C.btn('依因素排列題目', () => { grouped = !grouped; update(); }, { pressed: false });
    ctx.tools.append(seg.el, grpBtn);
    ctx.reroll(rng => { assign(rng); update(); }, '重新抽題目順序');
    const rerollBtn = ctx.tools.querySelector('.sim-reroll'); // 只在「兩個因素」有用

    const heat = v => { // 0 → 白,1 → 深藍(和 BLUE 同色系)
      const a = [255, 255, 255], b = [42, 123, 228], t = C.clamp(v, 0, 1) ** 0.9;
      return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`;
    };

    function draw(st, fk) {
      const W = narrow ? 360 : 560, H = narrow ? 560 : 196, fs = narrow ? 16 : 13;
      const order = Array.from({ length: k }, (_, i) => i);
      if (two && grouped) order.sort((a, b) => fk[a] - fk[b] || a - b);
      // 熱圖
      const hx = narrow ? 44 : 40, hy = narrow ? 50 : 40, size = narrow ? 300 : 144, cs = size / k;
      let g = C.T(narrow ? 16 : 10, narrow ? 22 : 18, `題間相關(${k} × ${k})`, { size: fs, w: 700, a: 'start' });
      order.forEach((ii, a) => {
        order.forEach((jj, b) => {
          const v = st.M[ii][jj], x = hx + b * cs, y = hy + a * cs;
          g += C.R(+x.toFixed(1), +y.toFixed(1), +cs.toFixed(1), +cs.toFixed(1), { fill: ii === jj ? '#e7e7e4' : heat(v), w: 0.8, c: '#fff' });
          if (cs * 0.42 >= fs - 1 && ii !== jj) g += C.T(+(x + cs / 2).toFixed(1), +(y + cs / 2 + 5).toFixed(1), C.fmtR(v, 2), { size: Math.min(fs, cs * 0.42), fill: v > 0.55 ? '#fff' : INK });
        });
        // 題號:格子夠大才寫字(字至少 13 單位,約 14px);太擠時只留顏色條
        const chip = two && grouped ? (fk[ii] ? BLUE : PINK) : '#fff';
        const lab = String(ii + 1), cy = hy + a * cs + cs / 2, showLab = cs >= 16, ch = Math.min(18, cs - 2);
        g += C.R(hx - 26, +(cy - ch / 2).toFixed(1), 22, +ch.toFixed(1), { fill: chip, rx: Math.min(5, ch / 3), w: 1 });
        if (showLab) g += C.T(hx - 15, +(cy + 5).toFixed(1), lab, { size: fs, w: 700 }) + C.T(+(hx + a * cs + cs / 2).toFixed(1), hy - 6, lab, { size: fs, fill: '#333' });
      });
      g += C.R(hx, hy, size, size, { w: 1.6 });
      if (two && grouped) { // 兩塊框起來
        const nA = fk.filter(x => x === 0).length;
        g += C.R(hx, hy, nA * cs, nA * cs, { w: 2.6 }) + C.R(hx + nA * cs, hy + nA * cs, (k - nA) * cs, (k - nA) * cs, { w: 2.6 });
      }
      // 右邊(手機在下面):α 隨題數變化的曲線,猜完才畫
      const ax0 = narrow ? 50 : 268, ax1 = W - 16, ay0 = narrow ? 510 : 146, ay1 = narrow ? 400 : 34;
      const sx = C.scale(2, 20, ax0, ax1), sy = C.scale(0, 1, ay0, ay1);
      g += C.T(ax0 - 30, ay1 - 14, 'α 隨題數變化(r̄ 固定)', { size: fs, w: 700, a: 'start' });
      g += C.axisX(sx, ay0, [2, 5, 10, 15, 20], { size: fs, label: '題數 k', lsize: fs });
      g += C.axisY(sy, ax0, [0, 0.5, 0.7, 1], { size: fs, fmt: v => v ? C.fmtR(v, 1) : '0' });
      g += C.L(ax0, +sy(0.7).toFixed(1), ax1, +sy(0.7).toFixed(1), { dash: '3 4', c: GREY });
      if (ctx.isRevealed()) {
        const f = x => alphaStd(x, st.rbar);
        g += C.P(C.curve(f, sx, sy, 2, 20, 72), { w: 2 });
        const px = +sx(k).toFixed(1), py = +sy(st.alpha).toFixed(1);
        g += C.Cc(px, py, narrow ? 7 : 6, { fill: PINK });
        g += C.pill(px, Math.max(ay1 - 2, py - 32), `α = ${C.fmtR(st.alpha, 2)}`, YEL, { size: fs - 1, within: [ax0, ax1] });
      } else {
        g += C.T((ax0 + ax1) / 2, (ay0 + ay1) / 2, '先猜,再看曲線', { size: fs, fill: '#666' });
      }
      svgBox.innerHTML = C.svg({ w: W, h: H, label: `題間相關熱圖(${k} 題)${two ? ',兩個因素' : ''};右邊是 α 隨題數變化的曲線`, body: g });
    }

    function results(st, fk) {
      const rows = [['題數 k', k + ' 題'], ['平均相關 r̄', C.fmtR(st.rbar, 3), 'blue'], ['標準化 α', C.fmtR(st.alpha, 2), 'pink'], ['特徵值 > 1', st.nBig + ' 個', 'lilac']];
      let html = C.nums(rows);
      html += `<p>α = ${k} × ${C.fmtR(st.rbar, 3)} ÷ (1 + ${k - 1} × ${C.fmtR(st.rbar, 3)}) = <b>${C.fmtR(st.alpha, 3)}</b>。前兩個特徵值 ${C.fmt(st.ev[0], 2)}、${C.fmt(st.ev[1] ?? 0, 2)}。</p>`;
      if (two) html += `<p>分開算:薪資福利 ${st.kA} 題 α = ${st.aA === null ? '—' : C.fmtR(st.aA, 2)},主管支持 ${st.kB} 題 α = ${st.aB === null ? '—' : C.fmtR(st.aB, 2)}。</p>`;
      let plain;
      const grew = hist && hist.k !== k && Math.abs(hist.r - r) < 1e-9 && st.rbar > 0;
      if (two && (st.kA < 2 || st.kB < 2)) plain = `題數太少:每個因素至少要 2 題,才看得出分成兩群。把題數拉到 4 題以上再看。`;
      else if (two && st.nBig >= 2) plain = `熱圖分成兩塊:同一群的題目彼此相關 ${C.fmtR(r, 2)},跨群只有 ${C.fmtR(rb, 2)}。特徵值 > 1 的有 ${st.nBig} 個,依 Kaiser 準則會建議 2 個因素;實際還要看陡坡圖和題目內容合不合理。整份量表 α = ${C.fmtR(st.alpha, 2)}${st.alpha >= 0.7 ? ' 看起來還不錯,但它其實混了兩件事' : ''};分量表各自算 α 才合理。`;
      else if (two && st.nBig === 1) plain = `同群相關 ${C.fmtR(r, 2)} 和跨群 ${C.fmtR(rb, 2)} 差不多,熱圖看不出兩塊;第二個特徵值只有 ${C.fmt(st.ev[1], 2)},沒超過 1,資料看起來比較像一個因素。整份 α = ${C.fmtR(st.alpha, 2)}。`;
      else if (st.nBig === 0) plain = `題目彼此${r > 0 ? '只有很弱的相關' : '完全不相關'},沒有特徵值 > 1 的因素:這些題目沒有共同在量一件事,α = ${C.fmtR(st.alpha, 2)}。`;
      else plain = `所有題目彼此相關都是 ${C.fmtR(r, 2)},只有一個因素。${k} 題的 α = ${C.fmtR(st.alpha, 2)}${st.alpha >= 0.7 ? ',達到常用的 .70' : ',還不到常用的 .70'}。${grew ? `題數 ${hist.k} → ${k}、r̄ 沒變,α ${C.fmtR(hist.a, 2)} → ${C.fmtR(st.alpha, 2)}:題目越多,α 越高。` : '試著只拉題數,看 α 怎麼變。'}`;
      html += C.plain(plain);
      ctx.result(html);
    }

    function update() {
      const fk = facK(), st = relCalc(k, r, rb, two, fk);
      if (!hist) hist = { k, r, a: st.alpha };
      slB.el.style.display = two ? '' : 'none'; seg.set(two);
      slR.el.querySelector('.sim-sl-lab').textContent = two ? '同因素相關' : '題間相關 r̄';
      if (rerollBtn) rerollBtn.hidden = !two;
      grpBtn.hidden = !two; grpBtn.setAttribute('aria-pressed', String(grouped)); grpBtn.textContent = grouped ? '打散題目順序' : '依因素排列題目';
      draw(st, fk); results(st, fk);
      if (Math.abs(hist.r - r) > 1e-9 || hist.two !== two) hist = { k, r, a: st.alpha, two };
    }

    ctx.onResize(w => { const n = w < 460; if (n !== narrow) { narrow = n; update(); } });
    ctx.onReveal(() => update());
    update();
  },
};
