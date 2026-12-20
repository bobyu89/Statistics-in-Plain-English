// CH05 z 分數:同一位學員的國考模擬考與 OSCE 臨床技能考,平均數和 SD 不同。
// 拖曳(或拉桿)改原始分數,看 z 分數與百分位;切到「z 分數軸」時兩條曲線疊成同一條標準常態。
// 資料全部是虛構的練習數字;百分位假設成績近似常態。
SIMS[5] = {
  title: '國考模擬考 vs. OSCE:哪一科考得「相對」比較好?',
  hint: '拖曳圓點或拉桿改分數;切換橫軸看標準化',
  predict: {
    q: '學員在國考模擬考得 74 分(全班平均 62、SD 8),OSCE 臨床技能考得 82 分(平均 75、SD 5)。跟同學比,哪一科相對表現比較好?',
    choices: ['國考模擬考', 'OSCE(原始分數比較高)', '兩科一樣好'],
    answer: 0,
    why: '國考高出平均 12 分 = 1.50 個 SD;OSCE 只高出 7 分 = 1.40 個 SD。原始分數高不代表名次前面,要除以各自的 SD 才能比。',
  },
  takeaway: 'z = (原始分數 − 平均數) ÷ SD:換成「離平均幾個 SD」,不同量尺的分數才能放在一起比。',

  mount(el, ctx) {
    const C = ctx.C, D = C.dist, { INK, BLUE, PINK, YEL, GRN, LILAC } = C.COL;
    // 兩科(虛構):國考模擬考 平均 62、SD 8;OSCE 平均 75、SD 5
    const EX = [
      { key: 'a', name: '國考模擬考', short: '國考', m: 62, s: 8, fill: BLUE, x: 74 },
      { key: 'b', name: 'OSCE', short: 'OSCE', m: 75, s: 5, fill: LILAC, x: 82 },
    ];
    const RAW0 = 30, RAW1 = 100, Z0 = -3.6, Z1 = 3.6;
    let W = 520, H = 234, fs = 12, narrow = false;
    let k = 0, mode = 0, cancel = () => {}, focusKey = null, dragKey = null;
    const zOf = e => (e.x - e.m) / e.s;
    const pct = e => 100 * D.normCdf(zOf(e));
    const sgn = (v, d) => (v > 0 ? '+' : '') + C.fmt(v, d);

    el.innerHTML = C.svg({ w: W, h: H, label: '兩科成績的常態曲線,圓點是學員的分數,可以左右拖曳', cls: 'sim-drag' });
    const svg = el.querySelector('svg');
    // 兩根拉桿(寬版並排,窄版上下排)
    const sls = EX.map(e => C.slider({ label: e.name, min: RAW0 + 10, max: RAW1, step: 1, value: e.x, fmt: v => v + ' 分', onInput: v => { e.x = v; update(); } }));
    const row = C.h('div', { class: 'sim-row ch05-sls' }, sls.map(s => s.el));
    sls.forEach(s => { s.el.style.flex = '1 1 220px'; s.el.style.marginTop = '0'; });
    row.style.alignItems = 'stretch'; row.style.gap = '0 18px'; row.style.marginTop = '6px';
    el.append(row);
    const seg = C.seg([{ v: 0, label: '原始分數軸' }, { v: 1, label: 'z 分數軸' }], 0, v => setMode(v), { label: '橫軸' });
    ctx.tools.append(seg.el);
    ctx.reroll(r => {
      EX.forEach((e, i) => { e.x = C.clamp(Math.round(r.normal(e.m, e.s)), RAW0 + 10, RAW1); sls[i].set(e.x, true); });
      update();
    }, '換一位學員');

    // ---- 座標:k = 0 原始分數軸、k = 1 z 分數軸,中間補間
    const geom = () => {
      W = narrow ? 360 : ctx.mode === 'slide' ? 580 : 520; H = narrow ? 306 : 234; fs = narrow ? 15 : 12;
    };
    const L = () => narrow ? 14 : 18, Rr = () => W - (narrow ? 14 : 18);
    const sxRaw = v => C.scale(RAW0, RAW1, L(), Rr())(v);
    const sxZ = z => C.scale(Z0, Z1, L(), Rr())(z);
    const xOf = (e, v) => (1 - k) * sxRaw(v) + k * sxZ((v - e.m) / e.s);
    const vOf = (e, px) => { // 反推:x 是 v 的線性函數
      const a = xOf(e, 0), b = xOf(e, 1) - a; return (px - a) / b;
    };
    // 每一列:標題(窄版自己一行)、分數膠囊、曲線、刻度
    const rowBase = i => narrow ? [116, 260][i] : [86, 194][i];
    const pillY = i => narrow ? [26, 170][i] : [4, 112][i];
    const titleY = i => narrow ? [18, 162][i] : [20, 128][i];
    const peakH = () => narrow ? 60 : 52;
    const minS = Math.min(...EX.map(e => e.s));
    const yAmp = e => peakH() * ((1 - k) * (minS / e.s) + k); // 原始軸:面積相同 → SD 小的比較高
    const yOf = (e, v, i) => rowBase(i) - yAmp(e) * Math.exp(-0.5 * ((v - e.m) / e.s) ** 2);

    function curvePath(e, i, upTo) {
      const zs = [], n = 90, z1 = upTo === undefined ? Z1 : Math.min(Z1, upTo);
      if (z1 <= Z0) return '';
      for (let j = 0; j <= n; j++) zs.push(Z0 + (z1 - Z0) * j / n);
      const pts = zs.map(z => { const v = e.m + z * e.s; return `${xOf(e, v).toFixed(1)} ${yOf(e, v, i).toFixed(1)}`; });
      if (upTo === undefined) return 'M' + pts.join(' L');
      const v0 = e.m + Z0 * e.s, v1 = e.m + z1 * e.s;
      return `M${xOf(e, v0).toFixed(1)} ${rowBase(i)} L${pts.join(' L')} L${xOf(e, v1).toFixed(1)} ${rowBase(i)} Z`;
    }

    function render() {
      const show = ctx.isRevealed();
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      let g = '';
      EX.forEach((e, i) => {
        const base = rowBase(i), z = zOf(e), x = xOf(e, e.x), on = focusKey === e.key || dragKey === e.key;
        // 百分位面積(猜完才畫)
        if (show) g += C.P(curvePath(e, i, z), { fill: YEL, c: 'none', w: 0 });
        g += C.P(curvePath(e, i), { w: 1.8 });
        // 平均數虛線
        g += C.L(+xOf(e, e.m).toFixed(1), base, +xOf(e, e.m).toFixed(1), base - yAmp(e) - 2, { dash: '4 3', c: '#555', w: 1.2 });
        // 橫軸與刻度:k < .5 標原始分數,k ≥ .5 標 z
        g += C.L(L(), base, Rr(), base);
        if (k < 0.5) C.ticks(RAW0, RAW1, narrow ? 7 : 7).forEach(t => { const tx = +xOf(e, t).toFixed(1); if (tx < L() - 1 || tx > Rr() + 1) return; g += C.L(tx, base, tx, base + 4) + C.T(tx, base + 6 + fs, t, { size: fs, fill: '#333' }); });
        else [-3, -2, -1, 0, 1, 2, 3].forEach(t => { const tx = +xOf(e, e.m + t * e.s).toFixed(1); g += C.L(tx, base, tx, base + 4) + C.T(tx, base + 6 + fs, (t > 0 ? '+' : '') + C.fmt(t, 0), { size: fs, fill: '#333' }); });
        // 學員分數:直線 + 圓點(role=slider)+ 膠囊;寬版標題和膠囊同一行、分站兩邊
        const yTop = yOf(e, e.x, i), title = `${e.name}:平均 ${e.m}、SD ${e.s}`, tw = [...title].length * fs * 0.98;
        const lab = show ? `${e.x} 分 · z ${sgn(z, 2)} · ${pct(e) > 99.5 ? '>99' : pct(e) < 0.5 ? '<1' : C.fmt(pct(e), 0)}%` : `${e.x} 分`;
        let within = [2, W - 2], tx = L(), ta = 'start';
        if (!narrow) { if (x > W / 2) within = [L() + tw + 8, W - 2]; else { tx = Rr(); ta = 'end'; within = [2, Rr() - tw - 8]; } }
        g += C.T(+tx.toFixed(1), titleY(i), title, { size: fs, w: 700, a: ta });
        g += C.L(+x.toFixed(1), pillY(i) + 22, +x.toFixed(1), +(yTop - 3).toFixed(1), { dash: '2 3', c: '#777', w: 1.1 });
        g += C.L(+x.toFixed(1), base, +x.toFixed(1), +(yTop - 1).toFixed(1), { w: 2.2, c: INK });
        g += C.pill(x, pillY(i), lab, show ? e.fill : '#fff', { size: fs, within });
        g += `<g class="sim-dot${on ? ' is-focus' : ''}" data-k="${e.key}" tabindex="0" role="slider" aria-label="${e.name}的原始分數" aria-valuemin="${RAW0 + 10}" aria-valuemax="${RAW1}" aria-valuenow="${e.x}" aria-valuetext="${e.x} 分">${C.Cc(x.toFixed(1), base, narrow ? 8 : 7, { fill: PINK, w: 1.8 })}</g>`;
      });
      g += C.T(W / 2, H - 5, k < 0.5 ? '原始分數(分)' : 'z 分數(離平均幾個 SD)', { size: fs, fill: '#444' });
      svg.innerHTML = g;
      if (focusKey) { const f = svg.querySelector(`[data-k="${focusKey}"]`); if (f && document.activeElement !== f) f.focus({ preventScroll: true }); }
    }

    function results() {
      const [a, b] = EX, za = zOf(a), zb = zOf(b), pa = pct(a), pb = pct(b);
      const p1 = p => p >= 99.95 ? '>99.9' : p < 0.05 ? '<0.1' : C.fmt(p, 1); // 不要顯示成 100.0 或 0.0
      let html = C.nums([
        [`${a.short} z`, sgn(za, 2), 'blue'], [`${a.short} 百分位`, p1(pa), 'blue'],
        [`${b.short} z`, sgn(zb, 2), 'lilac'], [`${b.short} 百分位`, p1(pb), 'lilac'],
      ]);
      const d = (e, z) => e.x === e.m ? `${e.name} ${e.x} 分剛好等於平均,z = 0` : `${e.name} ${e.x} 分${e.x > e.m ? '高' : '低'}於平均 ${Math.abs(e.x - e.m)} 分 = ${C.fmt(Math.abs(z), 2)} 個 SD`;
      const gap = Math.abs(za - zb);
      const win = gap < 0.005 ? '兩科相對位置一樣' : `${za > zb ? a.name : b.name}相對比較好`;
      const rawHi = a.x === b.x ? '' : `(雖然原始分數是 ${a.x > b.x ? a.name : b.name} 比較高)`;
      const pt = p => p > 99.5 ? '超過 99%' : p < 0.5 ? '不到 1%' : `約 ${C.fmt(p, 0)}%`;
      html += C.plain(`${d(a, za)};${d(b, zb)}。所以${win}${gap < 0.005 || (za > zb) === (a.x > b.x) ? '' : rawHi}。百分位假設成績近似常態:${a.name}贏過${pt(pa)}的同學,${b.name} ${pt(pb)}。`);
      ctx.result(html);
    }
    function update() { render(); results(); }
    function setMode(v) {
      mode = v; cancel();
      cancel = C.tween(k, v, 550, t => { k = t; render(); });
    }

    // ---- 拖曳:抓最近的圓點(或點在哪一列就抓那一列)
    const toPt = e => { const m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m.inverse()); };
    const setScore = (e, v) => { e.x = C.clamp(Math.round(v), RAW0 + 10, RAW1); sls[EX.indexOf(e)].set(e.x, true); };
    // 手機:直向滑動照樣捲頁(touch-action: pan-y),只有橫向拖曳或點一下才改分數
    svg.style.touchAction = 'pan-y';
    let grab = 0, pend = null;
    const startDrag = (e, ev, off) => { dragKey = e.key; focusKey = e.key; grab = off; try { svg.setPointerCapture(ev.pointerId); } catch (_) {} };
    svg.addEventListener('pointerdown', ev => {
      const p = toPt(ev); if (!p) return;
      let best = null, bd = 40;
      EX.forEach((e, i) => { const d = Math.hypot(xOf(e, e.x) - p.x, (rowBase(i) - 16) - p.y) * 0.6; if (d < bd) { bd = d; best = e; } });
      if (best) { ev.preventDefault(); startDrag(best, ev, xOf(best, best.x) - p.x); render(); return; } // 抓住圓點:分數先不動
      // 點在曲線那一列:滑鼠直接跳過去;觸控等確定是橫向拖曳或點一下才跳
      const row = EX[p.y < (rowBase(0) + rowBase(1) - peakH()) / 2 ? 0 : 1];
      if (ev.pointerType === 'mouse') { ev.preventDefault(); startDrag(row, ev, 0); setScore(row, vOf(row, p.x)); update(); }
      else pend = { e: row, x: p.x, y: p.y, id: ev.pointerId };
    });
    svg.addEventListener('pointermove', ev => {
      const p = toPt(ev); if (!p) return;
      if (pend && ev.pointerId === pend.id && Math.abs(p.x - pend.x) > 8 && Math.abs(p.x - pend.x) > Math.abs(p.y - pend.y)) { const e = pend.e; pend = null; startDrag(e, ev, 0); }
      if (!dragKey) return; const e = EX.find(q => q.key === dragKey); setScore(e, vOf(e, p.x + grab)); update();
    });
    const end = () => { if (!dragKey) return; dragKey = null; update(); };
    svg.addEventListener('pointerup', ev => { if (pend && ev.pointerId === pend.id) { const e = pend.e, x = pend.x; pend = null; focusKey = e.key; setScore(e, vOf(e, x)); update(); return; } end(); });
    svg.addEventListener('pointercancel', () => { pend = null; end(); });
    svg.addEventListener('keydown', ev => {
      const t = ev.target.closest && ev.target.closest('.sim-dot'); if (!t) return;
      const e = EX.find(q => q.key === t.dataset.k); if (!e) return;
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[ev.key];
      if (step === undefined && ev.key !== 'Home' && ev.key !== 'End') return;
      ev.preventDefault(); focusKey = e.key;
      setScore(e, ev.key === 'Home' ? RAW0 + 10 : ev.key === 'End' ? RAW1 : e.x + step); update();
    });
    svg.addEventListener('focusin', ev => { const t = ev.target.closest && ev.target.closest('.sim-dot'); if (t && focusKey !== t.dataset.k) { focusKey = t.dataset.k; render(); } });
    svg.addEventListener('focusout', () => setTimeout(() => { if (focusKey && !dragKey && !svg.contains(document.activeElement)) { focusKey = null; render(); } }, 0));

    geom();
    ctx.onResize(w => { const nar = w < 460; if (nar !== narrow) { narrow = nar; geom(); render(); } });
    ctx.onReveal(() => update());
    update();
    return { destroy() { cancel(); } };
  },
};
