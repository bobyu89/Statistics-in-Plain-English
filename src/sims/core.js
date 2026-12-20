// 互動模擬共用核心(scripts/build.mjs 會把它內嵌進 index.html、slides.html、slides/chNN.html)。
// 規格與寫法見 docs/SIMS.md。這個檔案載入時不碰 DOM,所以 node(scripts/test-sims.mjs)也能直接跑數學函式。
// 對外:window.SIMCORE(工具箱)、window.SIMS(各章模組登記處,SIMS[n] = {...})。
(function (G) {
  'use strict';
  const SIMS = G.SIMS = G.SIMS || {};
  const C = {};

  // ------------------------------------------------------------ 顏色(和 src/figs.js 同一組)
  C.COL = { INK: '#111', BLUE: '#bfe6ff', LILAC: '#e8c6ff', YEL: '#ffe08a', GRN: '#b9f0b4', PINK: '#ffc2d6', GREY: '#8d8f94', SOFT: '#444', ACC: '#e0379c', PAPER: '#fcfcfa' };
  const { INK, GREY } = C.COL;

  // ------------------------------------------------------------ 小工具
  C.esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  C.no = n => String(n).padStart(2, '0');
  C.clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  C.round = (x, d = 2) => { const k = 10 ** d; return Math.round((x + Number.EPSILON) * k) / k; };
  // 顯示用數字:固定小數位、負號用 −、去掉 -0
  C.fmt = (x, d = 2) => {
    if (x === null || x === undefined || Number.isNaN(x)) return '—';
    if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
    let s = C.round(x, d).toFixed(d);
    if (/^-0(\.0+)?$/.test(s)) s = s.slice(1);
    return s.replace('-', '−');
  };
  // APA 風格 p 值:p < .001 / p = .034(不寫前導 0)
  C.fmtP = p => {
    if (p === null || p === undefined || Number.isNaN(p)) return 'p = —';
    if (p < 0.001) return 'p < .001';
    if (p > 0.999) return 'p > .999';
    // 四捨五入成 .050 時多寫一位,避免「p = .050 卻說顯著」的誤會
    if (p.toFixed(3) === '0.050') return 'p = ' + p.toFixed(4).replace(/^0/, '');
    return 'p = ' + p.toFixed(3).replace(/^0/, '');
  };
  // 不寫前導 0 的係數(r、R² 這類不會超過 1 的數)
  C.fmtR = (x, d = 2) => C.fmt(x, d).replace(/^(−?)0\./, '$1.');

  // ------------------------------------------------------------ 可重現的亂數(mulberry32)
  // const r = C.rng(42); r() → [0,1);r.int(1, 6);r.normal(m, s);r.pick(arr);r.shuffle(arr)
  C.rng = seed => {
    let a = (seed >>> 0) || 1;
    const r = () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    let spare = null;
    r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
    r.normal = (m = 0, s = 1) => {
      if (spare !== null) { const z = spare; spare = null; return m + s * z; }
      let u = 0, v = 0; while (u === 0) u = r(); v = r();
      const R = Math.sqrt(-2 * Math.log(u)); spare = R * Math.sin(2 * Math.PI * v);
      return m + s * R * Math.cos(2 * Math.PI * v);
    };
    r.pick = arr => arr[Math.floor(r() * arr.length)];
    r.shuffle = arr => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    return r;
  };

  // ------------------------------------------------------------ 描述統計
  const S = C.stats = {};
  S.sum = xs => xs.reduce((a, b) => a + b, 0);
  S.mean = xs => xs.length ? S.sum(xs) / xs.length : NaN;
  S.sorted = xs => xs.slice().sort((a, b) => a - b);
  S.median = xs => { if (!xs.length) return NaN; const s = S.sorted(xs), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  // 眾數:{ values:[…], count };每個值都只出現一次時 values 為 [](沒有眾數)
  S.modes = xs => {
    const f = new Map(); xs.forEach(x => f.set(x, (f.get(x) || 0) + 1));
    let max = 0; f.forEach(c => { if (c > max) max = c; });
    if (max <= 1 && xs.length > 1) return { values: [], count: 1 };
    return { values: [...f].filter(([, c]) => c === max).map(([v]) => v).sort((a, b) => a - b), count: max };
  };
  // 百分位數(線性內插,R type 7 / Excel PERCENTILE.INC)
  S.quantile = (xs, p) => { const s = S.sorted(xs); if (!s.length) return NaN; const h = (s.length - 1) * p, lo = Math.floor(h); return s[lo] + (h - lo) * ((s[lo + 1] ?? s[lo]) - s[lo]); };
  S.range = xs => xs.length ? Math.max(...xs) - Math.min(...xs) : NaN;
  S.ss = xs => { const m = S.mean(xs); return xs.reduce((a, x) => a + (x - m) ** 2, 0); };
  // 樣本變異數(分母 n−1);population=true 時分母 n
  S.variance = (xs, population = false) => S.ss(xs) / (xs.length - (population ? 0 : 1));
  S.sd = (xs, population = false) => Math.sqrt(S.variance(xs, population));
  S.sem = xs => S.sd(xs) / Math.sqrt(xs.length);
  S.z = (x, m, s) => (x - m) / s;
  S.cov = (xs, ys) => { const mx = S.mean(xs), my = S.mean(ys); return xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / (xs.length - 1); };
  S.r = (xs, ys) => { const mx = S.mean(xs), my = S.mean(ys); let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, i) => { const dx = x - mx, dy = ys[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }); return sxy / Math.sqrt(sxx * syy); };
  // 簡單迴歸 Ŷ = a + bX
  S.regression = (xs, ys) => {
    const mx = S.mean(xs), my = S.mean(ys); let sxy = 0, sxx = 0;
    xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; });
    const b = sxy / sxx, a = my - b * mx, r = S.r(xs, ys);
    const resid = ys.map((y, i) => y - (a + b * xs[i])), sse = resid.reduce((s, e) => s + e * e, 0);
    return { a, b, r, r2: r * r, see: Math.sqrt(sse / (xs.length - 2)), predict: x => a + b * x, resid };
  };

  // ------------------------------------------------------------ 機率分布(數值精確版)
  // lnΓ:Lanczos(g = 7, n = 9),相對誤差約 1e-15
  const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  const lnGamma = x => {
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lnGamma(1 - x);
    x -= 1; let a = LG[0]; const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += LG[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  };
  // 正規化不完全 gamma:P(a, x) 與 Q(a, x) = 1 − P
  function gammaPQ(a, x) {
    if (x <= 0) return [0, 1];
    const lead = -x + a * Math.log(x) - lnGamma(a);
    if (x < a + 1) { // 級數
      let ap = a, sum = 1 / a, del = sum;
      for (let n = 0; n < 1000; n++) { ap += 1; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-16) break; }
      const p = sum * Math.exp(lead); return [p, 1 - p];
    }
    // 連分數(modified Lentz)
    let b = x + 1 - a, c = 1 / 1e-300, d = 1 / b, h = d;
    for (let i = 1; i < 1000; i++) {
      const an = -i * (i - a); b += 2;
      d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
      c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break;
    }
    const q = Math.exp(lead) * h; return [1 - q, q];
  }
  // 正規化不完全 beta I_x(a, b)
  function betacf(x, a, b) {
    const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-300) d = 1e-300; d = 1 / d; let h = d;
    for (let m = 1; m <= 1000; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break;
    }
    return h;
  }
  function betaI(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(x, a, b) / a : 1 - bt * betacf(1 - x, b, a) / b;
  }
  // 單調 CDF 的反函數:先擴張區間,再二分到 1e-13
  function invert(cdf, p, lo, hi) {
    if (!(p > 0 && p < 1)) return p <= 0 ? lo : Infinity;
    let k = 0; while (cdf(hi) < p && k++ < 200) { lo = hi; hi *= 2; }
    for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (cdf(m) < p) lo = m; else hi = m; if (hi - lo < 1e-13 * Math.max(1, Math.abs(m))) break; }
    return (lo + hi) / 2;
  }

  const D = C.dist = { lnGamma, gammaP: (a, x) => gammaPQ(a, x)[0], gammaQ: (a, x) => gammaPQ(a, x)[1], betaI };
  // 常態
  D.normPdf = (x, m = 0, s = 1) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
  D.normSf = z => z >= 0 ? 0.5 * gammaPQ(0.5, z * z / 2)[1] : 1 - D.normSf(-z); // 右尾 P(Z > z)
  D.normCdf = z => z >= 0 ? 1 - D.normSf(z) : D.normSf(-z);
  D.normInv = p => { // Acklam 近似 + 一步 Halley 修正
    if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
    const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
    const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
    const pl = 0.02425; let x;
    if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    else if (p <= 1 - pl) { const q = p - 0.5, r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
    else { const q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    const e = D.normCdf(x) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2);
    return x - u / (1 + x * u / 2);
  };
  // t
  D.tPdf = (t, df) => Math.exp(lnGamma((df + 1) / 2) - lnGamma(df / 2)) / Math.sqrt(df * Math.PI) * (1 + t * t / df) ** (-(df + 1) / 2);
  D.tSf = (t, df) => { const tail = 0.5 * betaI(df / (df + t * t), df / 2, 0.5); return t >= 0 ? tail : 1 - tail; }; // 右尾
  D.tCdf = (t, df) => { const tail = 0.5 * betaI(df / (df + t * t), df / 2, 0.5); return t >= 0 ? 1 - tail : tail; };
  D.tInv = (p, df) => p === 0.5 ? 0 : p < 0.5 ? -D.tInv(1 - p, df) : invert(x => D.tCdf(x, df), p, 0, 8);
  // F
  D.fPdf = (x, d1, d2) => x <= 0 ? 0 : Math.exp(lnGamma((d1 + d2) / 2) - lnGamma(d1 / 2) - lnGamma(d2 / 2) + (d1 / 2) * Math.log(d1 / d2) + (d1 / 2 - 1) * Math.log(x) - ((d1 + d2) / 2) * Math.log(1 + d1 * x / d2));
  D.fCdf = (x, d1, d2) => x <= 0 ? 0 : betaI(d1 * x / (d1 * x + d2), d1 / 2, d2 / 2);
  D.fSf = (x, d1, d2) => x <= 0 ? 1 : betaI(d2 / (d2 + d1 * x), d2 / 2, d1 / 2);
  D.fInv = (p, d1, d2) => invert(x => D.fCdf(x, d1, d2), p, 0, 10);
  // 卡方
  D.chi2Pdf = (x, k) => x <= 0 ? 0 : Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.log(2) - lnGamma(k / 2));
  D.chi2Cdf = (x, k) => x <= 0 ? 0 : gammaPQ(k / 2, x / 2)[0];
  D.chi2Sf = (x, k) => x <= 0 ? 1 : gammaPQ(k / 2, x / 2)[1];
  D.chi2Inv = (p, k) => invert(x => D.chi2Cdf(x, k), p, 0, Math.max(10, 2 * k));
  // 常用 p 值
  D.pZ2 = z => 2 * D.normSf(Math.abs(z));
  D.pT2 = (t, df) => 2 * D.tSf(Math.abs(t), df);
  D.pF = (f, d1, d2) => D.fSf(f, d1, d2);
  D.pChi2 = (x, k) => D.chi2Sf(x, k);
  // 皮爾森 r 的 t 檢定(df = n − 2)
  D.pR = (r, n) => D.pT2(r * Math.sqrt((n - 2) / (1 - r * r)), n - 2);

  // ------------------------------------------------------------ SVG(和 figs.js 同一種畫法:墨線 1.6、粉彩填色、圓角標籤)
  let uid = 0;
  C.uid = (p = 'sim') => p + '-' + (++uid);
  C.FONT = "Outfit,'Noto Sans TC',system-ui,sans-serif";
  // 完整 <svg>:C.svg({ w, h, label, body, cls })。箭頭請用 C.L(..., { arrow: id }),id 來自回傳前的 C.uid()
  C.svg = ({ w = 520, h = 240, label = '', body = '', cls = '', arrowId = '' }) =>
    `<svg class="sim-svg ${cls}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${C.esc(label)}" font-family="${C.FONT}">${arrowId ? `<defs><marker id="${arrowId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${INK}"/></marker></defs>` : ''}${body}</svg>`;
  C.T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 13}" font-weight="${o.w || 500}" text-anchor="${o.a || 'middle'}" fill="${o.fill || INK}"${o.attr ? ' ' + o.attr : ''}>${o.raw ? s : C.esc(s)}</text>`;
  C.L = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.c || INK}" stroke-width="${o.w || 1.6}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.arrow ? ` marker-end="url(#${o.arrow})"` : ''}${o.arrow2 ? ` marker-start="url(#${o.arrow2})" marker-end="url(#${o.arrow2})"` : ''}${o.op ? ` opacity="${o.op}"` : ''}/>`;
  C.R = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" rx="${o.rx || 0}" fill="${o.fill || 'none'}" stroke="${o.c || INK}" stroke-width="${o.w ?? 1.6}"${o.op ? ` opacity="${o.op}"` : ''}${o.attr ? ' ' + o.attr : ''}/>`;
  C.Cc = (cx, cy, r, o = {}) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${o.fill || INK}" stroke="${o.c || INK}" stroke-width="${o.w ?? 1.6}"${o.op ? ` opacity="${o.op}"` : ''}${o.attr ? ' ' + o.attr : ''}/>`;
  // 拖曳點的隱形觸控範圍:放在 <g class="sim-dot"> 裡,讓手指不用剛好按中小圓點。
  // .sim-drag 整張圖上下滑照常捲頁;按在點(含這圈隱形範圍)上才由模組接手拖曳(見 C.guard)。
  C.hit = (cx, cy, r = 22) => `<circle class="sim-hit" cx="${cx}" cy="${cy}" r="${r}" fill="transparent" stroke="none" pointer-events="all"/>`;
  C.P = (d, o = {}) => `<path d="${d}" fill="${o.fill || 'none'}" stroke="${o.c || INK}" stroke-width="${o.w ?? 1.6}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.op ? ` opacity="${o.op}"` : ''}/>`;
  // 圓角標籤(figs.js 第 2 章「平均數/中位數」那種膠囊)
  // o.within = [x0, x1]:整個膠囊留在這段範圍內(靠邊時自動往內挪)
  C.pill = (x, y, label, fill, o = {}) => { const w = o.width || Math.max(44, [...String(label)].length * (o.size || 13) * 0.95 + 18); if (o.within) x = Math.min(o.within[1] - w / 2, Math.max(o.within[0] + w / 2, x)); return `<rect x="${(x - w / 2).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="22" rx="11" fill="${fill}" stroke="${INK}" stroke-width="1.4"/>${C.T(x.toFixed ? +x.toFixed(1) : x, y + 16, label, { w: 700, size: o.size || 13 })}`; };
  // 線性比例尺:const sx = C.scale(0, 45, 30, 500); sx(10); sx.inv(px)
  C.scale = (d0, d1, r0, r1) => { const f = v => r0 + (v - d0) / (d1 - d0) * (r1 - r0); f.inv = p => d0 + (p - r0) / (r1 - r0) * (d1 - d0); return f; };
  // 好看的刻度
  C.ticks = (lo, hi, n = 5) => {
    const span = hi - lo, step0 = span / Math.max(1, n), mag = 10 ** Math.floor(Math.log10(step0)), err = step0 / mag;
    const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag, out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  };
  // 橫軸:C.axisX(sx, y, ticks, { label, fmt, x0, x1 })
  // o.size:刻度字級(預設 12);o.lsize:軸標題字級
  C.axisX = (sx, y, ticks, o = {}) => { const z = o.size || 12; return `${C.L(o.x0 ?? sx(ticks[0]), y, o.x1 ?? sx(ticks[ticks.length - 1]), y)}${ticks.map(t => C.L(sx(t), y, sx(t), y + 5) + C.T(sx(t), y + 7 + z, o.fmt ? o.fmt(t) : t, { size: z, fill: '#333' })).join('')}${o.label ? C.T(o.lx ?? (sx(ticks[0]) + sx(ticks[ticks.length - 1])) / 2, y + 12 + z + (o.lsize || 12), o.label, { size: o.lsize || 12, fill: '#444' }) : ''}`; };
  C.axisY = (sy, x, ticks, o = {}) => `${C.L(x, sy(ticks[0]), x, sy(ticks[ticks.length - 1]))}${ticks.map(t => C.L(x - 5, sy(t), x, sy(t)) + C.T(x - 8, sy(t) + 4, o.fmt ? o.fmt(t) : t, { size: o.size || 12, a: 'end', fill: '#333' })).join('')}`;
  // 函數曲線路徑:C.curve(x => D.normPdf(x), sx, sy, -4, 4, 120, close?)
  C.curve = (fn, sx, sy, from, to, n = 120, close = false) => {
    const pts = []; for (let i = 0; i <= n; i++) { const x = from + (to - from) * i / n, y = fn(x); pts.push(`${sx(x).toFixed(1)} ${sy(Number.isFinite(y) ? y : 0).toFixed(1)}`); }
    return close ? `M${sx(from).toFixed(1)} ${sy(0).toFixed(1)} L${pts.join(' L')} L${sx(to).toFixed(1)} ${sy(0).toFixed(1)} Z` : `M${pts.join(' L')}`;
  };

  // ------------------------------------------------------------ 動畫與無障礙
  C.reducedMotion = () => { try { return !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  // 補間:C.tween(0, 1, 400, v => draw(v));使用者偏好減少動態時直接跳到終點。回傳 cancel()
  C.tween = (from, to, ms, step, done) => {
    if (C.reducedMotion() || !G.requestAnimationFrame || ms <= 0) { step(to); done && done(); return () => {}; }
    let stop = false; const t0 = (G.performance || Date).now();
    const tick = () => { if (stop) return; const k = Math.min(1, ((G.performance || Date).now() - t0) / ms), e = 1 - (1 - k) ** 3; step(from + (to - from) * e); if (k < 1) G.requestAnimationFrame(tick); else done && done(); };
    G.requestAnimationFrame(tick); return () => { stop = true; };
  };

  // ------------------------------------------------------------ DOM 工具(只在瀏覽器裡呼叫)
  // C.h('button', { class: 'sim-btn', onclick: fn, 'aria-pressed': 'false' }, '文字', childNode)
  C.h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(k => { if (k !== null && k !== undefined && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k))); });
    return el;
  };
  C.btn = (label, onClick, o = {}) => C.h('button', { type: 'button', class: 'sim-btn' + (o.cls ? ' ' + o.cls : ''), onclick: onClick, 'aria-pressed': o.pressed === undefined ? null : String(!!o.pressed), 'aria-label': o.aria || null }, label);
  // 一排互斥按鈕:C.seg([{ v: 0, label: '…' }, …], 0, v => …) → { el, set(v) }
  C.seg = (opts, value, onChange, o = {}) => {
    const el = C.h('div', { class: 'sim-seg', role: 'group', 'aria-label': o.label || null });
    const set = v => { value = v; [...el.children].forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i].v === v))); };
    opts.forEach(x => el.append(C.btn(x.label, () => { set(x.v); onChange(x.v); })));
    set(value); return { el, set, get value() { return value; } };
  };
  // 拉桿:標籤 + 即時數值,鍵盤方向鍵可操作(原生 range)
  // C.slider({ label, min, max, step, value, fmt: v => v + ' 天', onInput: v => … }) → { el, input, value, set(v, silent) }
  C.slider = o => {
    const id = C.uid('sl'), fmt = o.fmt || (v => String(v));
    const out = C.h('output', { class: 'sim-sl-val', for: id });
    const input = C.h('input', { type: 'range', id, min: o.min, max: o.max, step: o.step || 1, value: o.value, 'aria-describedby': o.hint ? id + '-h' : null });
    const el = C.h('div', { class: 'sim-slider' }, C.h('label', { class: 'sim-sl-top', for: id }, C.h('span', { class: 'sim-sl-lab' }, o.label), out), input, o.hint ? C.h('div', { class: 'sim-sl-hint', id: id + '-h' }, o.hint) : null);
    const sync = () => { const v = +input.value; out.textContent = fmt(v); input.setAttribute('aria-valuetext', fmt(v)); return v; };
    input.addEventListener('input', () => { const v = sync(); o.onInput && o.onInput(v); });
    sync();
    return { el, input, get value() { return +input.value; }, set(v, silent) { input.value = v; const x = sync(); if (!silent && o.onInput) o.onInput(x); } };
  };
  // 白話說明段落(放在看結果裡)
  C.plain = html => `<p class="sim-plain"><b>白話</b>${html}</p>`;
  // 數字格子:C.nums([['平均數', '5.2 天', 'pink'], …])
  C.nums = rows => `<div class="sim-nums">${rows.map(([k, v, tone]) => `<div class="sim-num${tone ? ' t-' + tone : ''}"><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;

  // 互動元件不要觸發翻頁:拉桿、文字框、自訂 role=slider 吃掉所有按鍵;按鈕只吃 Enter / 空白鍵。
  // 焦點不在控制項時,← → 照常翻頁。觸控拖曳(拉桿、.sim-drag)不要變成左右滑動翻頁。
  C.guard = root => {
    root.addEventListener('keydown', e => {
      if (e.key === 'Escape') return; // Esc 照常關抽屜/選單
      const t = e.target; if (!t || !t.matches) return;
      if (t.matches('input, select, textarea, [role="slider"], [contenteditable="true"]')) e.stopPropagation();
      else if (t.matches('button, [role="button"], a, summary') && (e.key === ' ' || e.key === 'Enter')) e.stopPropagation();
    });
    ['touchstart', 'touchend', 'touchmove'].forEach(ev => root.addEventListener(ev, e => { if (e.target.closest && e.target.closest('input, .sim-drag')) e.stopPropagation(); }, { passive: true }));
    // 手機:.sim-drag 整張圖是 touch-action: pan-y,上下滑照常捲頁。手指按在拖曳點(.sim-dot,含 C.hit 隱形範圍)上時,
    // 取消這次觸控的捲動,點就能往任何方向拖。SVG 子元素的 touch-action 瀏覽器不理,所以用 touchstart/touchmove 的 preventDefault。
    // 模組常在 pointerdown 時重畫(innerHTML),被按的元素會離開 DOM、之後的 touch 事件不會冒泡上來,
    // 所以在 pointerdown(捕獲階段,模組重畫之前)直接把攔截器掛在被按的元素上。
    const onDot = t => t && t.closest && t.closest('.sim-drag .sim-dot');
    const stop = ev => { if (ev.cancelable) ev.preventDefault(); };
    root.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' || !onDot(e.target)) return;
      const t = e.target;
      t.addEventListener('touchstart', stop, { passive: false, once: true });
      t.addEventListener('touchmove', stop, { passive: false });
      const done = () => { t.removeEventListener('touchmove', stop); t.removeEventListener('touchend', done); t.removeEventListener('touchcancel', done); };
      t.addEventListener('touchend', done); t.addEventListener('touchcancel', done);
    }, true);
    root.addEventListener('touchstart', e => { if (e.target.isConnected && onDot(e.target)) stop(e); }, { passive: false });
  };

  // ------------------------------------------------------------ 本機儲存(只存情境小測驗;壞掉也不影響)
  const QKEY = 'sipe.quiz.v1';
  C.store = {
    get() { try { const v = JSON.parse(G.localStorage.getItem(QKEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } },
    set(obj) { try { G.localStorage.setItem(QKEY, JSON.stringify(obj)); } catch (e) { /* 私密模式或被封鎖:略過 */ } },
    quiz(n) { const a = this.get()[n]; return Array.isArray(a) ? a : []; },
    saveQuiz(n, arr) { const all = this.get(); all[n] = arr; this.set(all); },
  };

  // ------------------------------------------------------------ 先猜卡
  // C.predict(container, { q, choices, answer, why }, (i, correct) => …)
  C.predict = (box, P, onAnswer) => {
    const fb = C.h('div', { class: 'sim-fb', 'aria-live': 'polite' });
    const choices = C.h('div', { class: 'sim-choices', role: 'group', 'aria-label': '先猜:選一個答案' });
    const card = C.h('div', { class: 'sim-card sim-predict' }, C.h('div', { class: 'sim-step' }, C.h('i', {}, '1'), '先猜'), C.h('p', { class: 'sim-q' }, P.q), choices, fb);
    let done = false;
    P.choices.forEach((label, i) => choices.append(C.h('button', {
      type: 'button', class: 'sim-choice', 'aria-pressed': 'false',
      onclick: () => {
        if (done) return; done = true;
        const ok = i === P.answer;
        [...choices.children].forEach((b, k) => { b.setAttribute('aria-pressed', String(k === i)); b.classList.toggle('is-right', k === P.answer); b.classList.toggle('is-wrong', k === i && !ok); b.setAttribute('aria-disabled', 'true'); });
        card.classList.add('is-done');
        fb.innerHTML = `<b>${ok ? '猜對了!' : '跟你想的不一樣。'}</b>${P.why ? ' ' + C.esc(P.why) : ''} <span class="sim-fb-go">下面的「看結果」打開了,動手驗證看看。</span>`;
        onAnswer && onAnswer(i, ok);
      },
    }, C.h('span', { class: 'sim-ck' }, String.fromCharCode(65 + i)), label)));
    box.append(card);
    return card;
  };

  // ------------------------------------------------------------ 情境小測驗
  // C.quiz(container, n, [{ q, choices, answer, why }, …]);作答存在 localStorage 'sipe.quiz.v1' → { "2": [0, null, 1] }
  C.quiz = (box, n, items) => {
    const wrap = C.h('div', { class: 'sim-quiz' }); box.append(wrap);
    const score = C.h('p', { class: 'sim-qz-score', 'aria-live': 'polite' });
    let ans = C.store.quiz(n).slice(0, items.length);
    const render = () => {
      wrap.innerHTML = '';
      items.forEach((it, qi) => {
        const chosen = Number.isInteger(ans[qi]) ? ans[qi] : null;
        const fb = C.h('div', { class: 'sim-fb', 'aria-live': 'polite' });
        const list = C.h('div', { class: 'sim-choices', role: 'group', 'aria-label': `第 ${qi + 1} 題選項` });
        const paint = () => {
          const c = Number.isInteger(ans[qi]) ? ans[qi] : null;
          [...list.children].forEach((b, k) => { b.setAttribute('aria-pressed', String(k === c)); b.classList.toggle('is-right', c !== null && k === it.answer); b.classList.toggle('is-wrong', c !== null && k === c && c !== it.answer); if (c !== null) b.setAttribute('aria-disabled', 'true'); });
          fb.innerHTML = c === null ? '' : `<b>${c === it.answer ? '答對了!' : '再想想:正確答案是 ' + String.fromCharCode(65 + it.answer) + '。'}</b> ${C.esc(it.why)}`;
        };
        it.choices.forEach((label, k) => list.append(C.h('button', {
          type: 'button', class: 'sim-choice', 'aria-pressed': 'false',
          onclick: () => { if (Number.isInteger(ans[qi])) return; ans[qi] = k; C.store.saveQuiz(n, ans.map(x => Number.isInteger(x) ? x : null)); paint(); tally(); },
        }, C.h('span', { class: 'sim-ck' }, String.fromCharCode(65 + k)), label)));
        wrap.append(C.h('div', { class: 'sim-card sim-qz' }, C.h('div', { class: 'sim-step' }, C.h('i', {}, 'Q' + (qi + 1)), '情境題'), C.h('p', { class: 'sim-q' }, it.q), list, fb));
        if (chosen !== null) paint();
      });
      wrap.append(C.h('div', { class: 'sim-qz-foot' }, score, C.btn('重做這三題', () => { ans = []; C.store.saveQuiz(n, []); render(); }, { cls: 'sim-btn-ghost' })));
      tally();
    };
    const tally = () => { const k = ans.filter(x => Number.isInteger(x)).length, ok = items.filter((it, i) => ans[i] === it.answer).length; score.textContent = k ? `已作答 ${k} / ${items.length} 題,答對 ${ok} 題` : `共 ${items.length} 題,點選項立刻看解析`; };
    render();
    return wrap;
  };

  // ------------------------------------------------------------ 一章的互動框架:先猜 → 動手玩 → 看結果 → 一句話帶走
  // host: <div data-sim-mount="2" data-sim-mode="page|slide">;回傳 { destroy() } 或 null
  C.mount = (host, n, opts = {}) => {
    const M = SIMS[n]; if (!M || host.dataset.simMounted) return null;
    host.dataset.simMounted = '1';
    const mode = opts.mode || host.dataset.simMode || 'page';
    const root = C.h('div', { class: 'sim', 'data-mode': mode, 'data-sim-ch': String(n) }); // 不可用 data-ch:index.html 把 [data-ch] 當章節連結
    const side = C.h('div', { class: 'sim-side' }), main = C.h('div', { class: 'sim-main' });
    const stage = C.h('div', { class: 'sim-stage' });
    const tools = C.h('div', { class: 'sim-tools' });
    const live = C.h('div', { class: 'sim-live', 'aria-live': 'polite' });
    const result = C.h('div', { class: 'sim-card sim-result is-locked' }, C.h('div', { class: 'sim-step' }, C.h('i', {}, '3'), '看結果'), C.h('p', { class: 'sim-lock' }, '先在「先猜」選一個答案,這裡才會打開。'), live);
    const take = C.h('div', { class: 'sim-take', hidden: true }, C.h('div', { class: 'sim-step' }, C.h('i', {}, '4'), '一句話帶走'), C.h('p', {}, M.takeaway || ''));
    main.append(C.h('div', { class: 'sim-card sim-play' }, C.h('div', { class: 'sim-step' }, C.h('i', {}, '2'), '動手玩', M.hint ? C.h('span', { class: 'sim-hint' }, M.hint) : null), stage, tools));
    root.append(side, main); host.innerHTML = ''; host.append(root);
    C.guard(root);

    let revealed = false; const revealFns = [];
    let seed = opts.seed ?? (n * 1000 + 7);
    let lastHTML = '';
    const resizeFns = []; let lastW = 0, ro = null;
    if (G.ResizeObserver) { ro = new G.ResizeObserver(() => { const w = Math.round(stage.clientWidth); if (w > 0 && w !== lastW) { lastW = w; resizeFns.forEach(f => { try { f(w); } catch (e) { console.error(e); } }); } }); ro.observe(stage); }
    const ctx = {
      n, mode, C, root, stage, tools,
      get seed() { return seed; },
      rng: C.rng(seed),
      isRevealed: () => revealed,
      onReveal: fn => { revealFns.push(fn); if (revealed) fn(); },
      // 更新「看結果」的內容(即時數字 + 白話);猜之前先存著,猜完才顯示
      result: html => { if (html === lastHTML) return; lastHTML = html; if (revealed) live.innerHTML = html; },
      // 有亂數的模組呼叫 ctx.reroll(rng => …),框架會加一顆「重新抽」按鈕,每按一次換下一個種子
      // 舞台寬度(CSS px)改變時呼叫 fn(width);寬度 0(隱藏中的簡報頁)會略過,等顯示出來再叫
      onResize: fn => { resizeFns.push(fn); const w = stage.clientWidth; if (w > 0) fn(w); },
      reroll: (fn, label = '重新抽') => { tools.append(C.btn(label, () => { seed += 1; ctx.rng = C.rng(seed); fn(ctx.rng, seed); }, { cls: 'sim-btn-ghost sim-reroll' })); },
    };
    C.predict(side, M.predict, (i, ok) => {
      revealed = true; result.classList.remove('is-locked'); take.hidden = false; live.innerHTML = lastHTML;
      revealFns.forEach(f => { try { f(i, ok); } catch (e) { console.error(e); } });
    });
    side.append(result, take);
    let api = null;
    try { api = M.mount(stage, ctx) || null; } catch (e) { console.error('sim ch' + n, e); stage.innerHTML = '<p class="sim-err">這個互動暫時無法載入。</p>'; }
    return { root, ctx, destroy() { try { ro && ro.disconnect(); api && api.destroy && api.destroy(); } catch (e) { } host.innerHTML = ''; delete host.dataset.simMounted; } };
  };

  // 頁面上所有 [data-sim-mount] / [data-quiz] 一次掛上(簡報用)
  C.mountAll = (scope = document) => {
    scope.querySelectorAll('[data-sim-mount]').forEach(h => C.mount(h, +h.dataset.simMount));
    scope.querySelectorAll('[data-quiz]').forEach(h => { if (h.dataset.quizMounted) return; const q = (C.QUIZ || {})[+h.dataset.quiz]; if (q) { h.dataset.quizMounted = '1'; C.quiz(h, +h.dataset.quiz, q); } });
  };
  C.has = n => !!(SIMS[n] || (C.QUIZ || {})[n]);

  // 講義抽屜(index.html):在「想看更多」前面插入「動手玩」與「情境小測驗」兩段;沒有這章的模組就什麼都不做
  C.chapterSections = (dz, n) => {
    const sim = SIMS[n], quiz = (C.QUIZ || {})[n];
    if (!sim && !quiz) return;
    const frag = document.createDocumentFragment();
    if (sim) frag.append(C.h('h4', { id: 'sim-' + n }, '動手玩'), C.h('p', { class: 'sim-intro' }, sim.title || ''), C.h('div', { class: 'sim-host', 'data-sim-mount': String(n), 'data-sim-mode': 'page' }));
    if (quiz) frag.append(C.h('h4', { id: 'quiz-' + n }, '情境小測驗'), C.h('div', { class: 'sim-host', 'data-quiz': String(n) }));
    const anchor = [...dz.querySelectorAll('h4')].find(h => h.textContent.trim() === '想看更多') || dz.querySelector('.chips');
    anchor ? anchor.before(frag) : dz.append(frag);
    C.mountAll(dz);
  };

  G.SIMCORE = C;
})(typeof window !== 'undefined' ? window : globalThis);
