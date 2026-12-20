// CH08 相關:每週運動分鐘 vs 收縮壓的散布圖。拖曳圓點、加入離群值,看 r、r² 即時變化;
// 「第三變項」按鈕依年齡層上色,看整體的負相關有多少是年齡造成的。資料全部是虛構的練習數字。
SIMS[8] = {
  title: '運動和血壓:拖一拖圓點,r 怎麼變?',
  hint: '拖曳圓點,或 Tab 選點後用方向鍵(← → 改運動、↑ ↓ 改血壓)',
  predict: {
    q: '14 位社區民眾(虛構資料):運動越多,收縮壓大致越低,r 約 −.8。現在加入一位每週運動 285 分鐘、收縮壓卻有 168 mmHg 的人,r 會怎樣?',
    choices: ['更接近 −1(關係變更強)', '更接近 0(關係變弱)', '幾乎不變'],
    answer: 1,
    why: '這個人和整體趨勢反方向:運動很多、血壓也很高。r 是每個人 z 分數交乘積的平均,他的交乘積是一個很大的正數,把負的 r 往 0 拉。只多一個人,r 就可能差很多。',
  },
  takeaway: 'r 看方向和強度、r² 看共享多少變異;一個離群值就能改變 r,而且相關不等於因果,可能是第三變項在背後。',

  mount(el, ctx) {
    const C = ctx.C, S = C.stats, D = C.dist, { INK, BLUE, PINK, YEL, GRN, GREY } = C.COL;
    const XMIN = 0, XMAX = 300, YMIN = 100, YMAX = 180;
    const OUT = { id: 'out', x: 285, y: 168, g: 'out' };
    let W = 520, H = 250, fs = 12, R0 = 6, sx, sy, PL, PR, PT, PB;
    const geom = narrow => {
      W = narrow ? 360 : 520; H = narrow ? 330 : 250; fs = narrow ? 15 : 12; R0 = narrow ? 7 : 6;
      PL = narrow ? 50 : 54; PR = W - (narrow ? 14 : 16); PT = 34; PB = H - (narrow ? 52 : 44);
      sx = C.scale(XMIN, XMAX, PL, PR); sy = C.scale(YMIN, YMAX, PB, PT);
    };
    geom(false);
    let pts = [], hasOut = false, third = false, focusId = null, dragId = null;

    // 虛構資料:年輕組運動多、血壓低;年長組運動少、血壓高。組內只有很弱的負相關:
    // 每組的隨機誤差先扣掉和運動分鐘的直線關係、再縮放成固定 SD,所以不管怎麼重新抽,
    // 組內 r 都很小(約 −.1 到 −.3),整體 r 約 −.6 到 −.9,第三變項的效果每次都看得到。
    const sample = r => {
      pts = []; let id = 1;
      const grp = (g, mx, sdx, lo, hi, my, sde) => {
        const xs = Array.from({ length: 7 }, () => C.clamp(Math.round(r.normal(mx, sdx) / 5) * 5, lo, hi));
        let e = xs.map(() => r.normal(0, 1)); const xm = S.mean(xs), em = S.mean(e);
        const sxx = xs.reduce((s, x) => s + (x - xm) ** 2, 0), sxe = xs.reduce((s, x, i) => s + (x - xm) * (e[i] - em), 0);
        e = e.map((v, i) => v - em - (sxx > 0 ? sxe / sxx * (xs[i] - xm) : 0));
        const k = sde / (Math.sqrt(e.reduce((s, v) => s + v * v, 0) / (xs.length - 1)) || 1);
        xs.forEach((x, i) => pts.push({ id: id++, g, x, y: C.clamp(Math.round(my - 0.03 * (x - mx) + e[i] * k), 102, 178) }));
      };
      grp('young', 190, 45, 60, 295, 122, 6); grp('old', 70, 35, 0, 200, 146, 7);
    };
    sample(ctx.rng);
    const all = () => hasOut ? pts.concat(OUT) : pts;
    const rOf = list => { if (list.length < 3) return NaN; const r = S.r(list.map(p => p.x), list.map(p => p.y)); return Number.isFinite(r) ? r : NaN; };
    const strength = r => { const a = Math.abs(r); return a < 0.2 ? '弱' : a < 0.5 ? '中等' : '強'; };
    const dir = r => Math.abs(r) < 0.05 ? '幾乎沒有直線關係' : r > 0 ? '正相關' : '負相關';

    el.innerHTML = C.svg({ w: W, h: H, label: '散布圖:橫軸每週運動分鐘,縱軸收縮壓,每個圓點是一位民眾,可以拖曳', cls: 'sim-drag' });
    const svg = el.querySelector('svg');
    svg.setAttribute('role', 'group'); // 裡面的圓點是可操作的 role=slider,外層不能是 role=img(img 的子元素會被輔助科技忽略)
    const outBtn = C.btn('加入離群值', () => { hasOut = !hasOut; if (!hasOut && focusId === 'out') focusId = null; update(); }, { pressed: false });
    const thirdBtn = C.btn('第三變項:年齡', () => { third = !third; update(); }, { pressed: false, cls: 'sim-btn-ghost' });
    ctx.tools.append(outBtn, thirdBtn);
    ctx.reroll(r => { sample(r); update(); }, '重新抽');

    function render() {
      const list = all(), xs = list.map(p => p.x), ys = list.map(p => p.y), mx = S.mean(xs), my = S.mean(ys);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      let g = C.R(PL, PT, PR - PL, PB - PT, { fill: '#fff', c: '#d8d8d6', w: 1 });
      // 平均數十字線:右上、左下的人交乘積為正(+),左上、右下為負(−)
      g += C.L(+sx(mx).toFixed(1), PT, +sx(mx).toFixed(1), PB, { c: GREY, dash: '4 4', w: 1.2 }) + C.L(PL, +sy(my).toFixed(1), PR, +sy(my).toFixed(1), { c: GREY, dash: '4 4', w: 1.2 });
      const q = (x, y, s) => C.T(x, y, s, { size: fs + 2, w: 800, fill: '#9a9ca0' });
      g += q(PR - 12, PT + fs + 4, '+') + q(PL + 12, PB - 6, '+') + q(PL + 12, PT + fs + 4, '−') + q(PR - 12, PB - 6, '−');
      g += C.axisX(sx, PB, C.ticks(XMIN, XMAX, W < 400 ? 3 : 6), { label: '每週運動(分鐘)', size: fs, lsize: fs, x0: PL, x1: PR });
      g += C.axisY(sy, PL, C.ticks(YMIN, YMAX, 4), { size: fs });
      g += C.T(PL - 4, PT - 12, '收縮壓 mmHg', { size: fs, a: 'start', fill: '#444' });
      if (third) {
        g += C.pill(PR - 132, 4, '年輕組', GRN, { size: fs, width: 84 }) + C.pill(PR - 42, 4, '年長組', YEL, { size: fs, width: 84 });
      }
      list.forEach(p => {
        const isOut = p.id === 'out', on = p.id === focusId || p.id === dragId;
        const fill = isOut ? PINK : third ? (p.g === 'young' ? GRN : YEL) : BLUE;
        const who = isOut ? '離群值' : '民眾 ' + p.id;
        g += `<g class="sim-dot${on ? ' is-focus' : ''}" data-id="${p.id}" tabindex="0" role="slider" aria-label="${who}:左右鍵改運動分鐘,上下鍵改收縮壓" aria-valuemin="${XMIN}" aria-valuemax="${XMAX}" aria-valuenow="${p.x}" aria-valuetext="運動 ${p.x} 分鐘,收縮壓 ${p.y} mmHg">${C.hit(sx(p.x).toFixed(1), sy(p.y).toFixed(1), R0 + 9)}${C.Cc(sx(p.x).toFixed(1), sy(p.y).toFixed(1), isOut ? R0 + 1 : R0, { fill, w: 1.6 })}</g>`;
      });
      svg.innerHTML = g;
      if (focusId !== null) { const f = svg.querySelector(`[data-id="${focusId}"]`); if (f && document.activeElement !== f) f.focus({ preventScroll: true }); }
    }
    function results() {
      const list = all(), r = rOf(list), n = list.length, p = Number.isFinite(r) ? D.pR(r, n) : NaN;
      let html = C.nums([['人數', n + ' 人'], ['r', C.fmtR(r), 'pink'], ['r²', C.fmtR(r * r), 'yel'], ['顯著性(df = ' + (n - 2) + ')', C.fmtP(p), 'blue']]);
      if (!Number.isFinite(r)) { ctx.result(html + C.plain('圓點排成一直線(橫的或直的)時 r 算不出來,拖開一點再看。')); return; }
      const pct = Math.round(r * r * 100);
      let txt = `r = ${C.fmtR(r)}:${dir(r)},強度${strength(r)}。r² = ${C.fmtR(r * r)},運動分鐘數和收縮壓共享約 ${pct}% 的變異,其餘 ${100 - pct}% 無法用這條直線關係說明。`;
      if (hasOut) {
        const r0 = rOf(pts);
        txt += ` 加入離群值前 r = ${C.fmtR(r0)},加入後 ${C.fmtR(r)}:只多 1 個人,r 就${Math.abs(r) < Math.abs(r0) ? '往 0 靠近' : '變了'} ${C.fmt(Math.abs(r - r0), 2)}。`;
      }
      if (third) {
        const ry = rOf(pts.filter(q => q.g === 'young')), ro = rOf(pts.filter(q => q.g === 'old'));
        html += `<p>年輕組內 r = <b>${C.fmtR(ry)}</b>,年長組內 r = <b>${C.fmtR(ro)}</b>${hasOut ? '(不含離群值)' : ''}。</p>`;
        const r0 = rOf(pts), wMax = Math.max(Math.abs(ry), Math.abs(ro));
        txt = `不分年齡時 r = ${C.fmtR(r0)}${hasOut ? '(不含離群值)' : ''};`;
        txt += Number.isFinite(wMax) && wMax < Math.abs(r0) * 0.6
          ? '分開看每個年齡層,r 小很多。年長者運動少、血壓也偏高,年齡同時影響兩個變項,讓整體看起來關係很強。這就是第三變項:相關不等於「運動降低了這麼多血壓」。'
          : '分開看每個年齡層,把組內 r 和整體 r 比一比:組內 r 比整體小越多,整體的關係就有越大一部分是年齡造成的(第三變項)。每組只有 7 人,組內 r 很容易被拖動的點左右。';
      }
      ctx.result(html + C.plain(txt));
    }
    function update() {
      outBtn.setAttribute('aria-pressed', String(hasOut)); outBtn.textContent = hasOut ? '移除離群值' : '加入離群值';
      thirdBtn.setAttribute('aria-pressed', String(third));
      render(); results();
    }

    // ---- 拖曳
    const toPt = e => { const m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m.inverse()); };
    const find = id => all().find(q => String(q.id) === String(id));
    const setXY = (p, x, y) => { p.x = C.clamp(Math.round(x / 5) * 5, XMIN, XMAX); p.y = C.clamp(Math.round(y), YMIN + 2, YMAX - 2); };
    svg.addEventListener('pointerdown', e => {
      const p = toPt(e); if (!p) return;
      let best = null, bd = 26;
      all().forEach(q => { const d = Math.hypot(sx(q.x) - p.x, sy(q.y) - p.y); if (d < bd) { bd = d; best = q.id; } });
      if (best === null) return;
      e.preventDefault(); dragId = best; focusId = best; svg.setPointerCapture(e.pointerId); render();
    });
    svg.addEventListener('pointermove', e => { if (dragId === null) return; const p = toPt(e); if (!p) return; const q = find(dragId); if (q) { setXY(q, sx.inv(p.x), sy.inv(p.y)); update(); } });
    const end = () => { if (dragId === null) return; dragId = null; update(); };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    // ---- 鍵盤:← → 運動 ±5 分鐘、↑ ↓ 收縮壓 ±1;PageUp/PageDown 運動 ±30
    svg.addEventListener('keydown', e => {
      const t = e.target.closest && e.target.closest('.sim-dot'); if (!t) return;
      const q = find(t.dataset.id); if (!q) return;
      const m = { ArrowRight: [5, 0], ArrowLeft: [-5, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], PageUp: [30, 0], PageDown: [-30, 0] }[e.key];
      if (!m) return;
      e.preventDefault(); focusId = q.id; setXY(q, q.x + m[0], q.y + m[1]); update();
    });
    svg.addEventListener('focusin', e => { const t = e.target.closest && e.target.closest('.sim-dot'); if (t) { const q = find(t.dataset.id); if (q && focusId !== q.id) { focusId = q.id; render(); } } });
    svg.addEventListener('focusout', () => setTimeout(() => { if (focusId !== null && dragId === null && !svg.contains(document.activeElement)) { focusId = null; render(); } }, 0));

    ctx.onResize(w => { const nar = w < 460; if (nar !== (W < 400)) { geom(nar); render(); } });
    ctx.onReveal(() => update());
    update();
  },
};
