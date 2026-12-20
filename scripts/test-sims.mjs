#!/usr/bin/env node
// 互動模擬的自我檢查:數學函式對照統計表、各章模組與情境小測驗格式、用字。
// 用法:node scripts/test-sims.mjs            (全部章)
//       node scripts/test-sims.mjs 2 9 14    (只檢查這幾章的模組;數學一定跑)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const R = (...p) => path.join(root, ...p);
const only = process.argv.slice(2).map(Number).filter(Boolean);
let fails = 0, passes = 0, warns = 0;
const ok = (cond, msg) => { if (cond) passes++; else { fails++; console.log('  ✗ ' + msg); } };
const warn = msg => { warns++; console.log('  ! ' + msg); };
const near = (a, b, tol, msg) => ok(Math.abs(a - b) <= tol, `${msg}: 得到 ${a},應為 ${b}(容許 ±${tol})`);

// ---------------------------------------------------------------- 載入 core.js(沒有 DOM)
const sandbox = { console, Math, JSON, Number, String, Array, Object, Map, Set };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
const coreSrc = fs.readFileSync(R('src/sims/core.js'), 'utf8');
vm.runInContext(coreSrc, sandbox, { filename: 'src/sims/core.js' });
const C = sandbox.SIMCORE, D = C.dist, S = C.stats;

console.log('數學:對照統計表');
// 常態
near(D.normInv(0.975), 1.959964, 1e-6, 'z(.975)');
near(D.normInv(0.95), 1.644854, 1e-6, 'z(.95)');
near(D.normInv(0.995), 2.575829, 1e-6, 'z(.995)');
near(D.normInv(0.025), -1.959964, 1e-6, 'z(.025)');
near(D.normCdf(1.96), 0.9750021, 1e-7, 'Φ(1.96)');
near(D.normCdf(-1), 0.1586553, 1e-7, 'Φ(−1)');
near(D.normCdf(0), 0.5, 1e-12, 'Φ(0)');
near(D.normSf(3), 0.0013499, 1e-7, 'P(Z>3)');
near(D.pZ2(2.58), 0.009880, 1e-6, '雙尾 p(z=2.58)');
near(D.normPdf(0), 0.3989423, 1e-7, 'φ(0)');
// t
near(D.tInv(0.975, 10), 2.228139, 1e-5, 't(.975, 10)');
near(D.tInv(0.975, 1), 12.7062, 1e-3, 't(.975, 1)');
near(D.tInv(0.975, 30), 2.042272, 1e-5, 't(.975, 30)');
near(D.tInv(0.95, 20), 1.724718, 1e-5, 't(.95, 20)');
near(D.tInv(0.995, 5), 4.032143, 1e-5, 't(.995, 5)');
near(D.tInv(0.975, 1000), 1.962339, 1e-5, 't(.975, 1000)');
near(D.tCdf(2.228139, 10), 0.975, 1e-6, 'T₁₀(2.228)');
near(D.pT2(2.0, 15), 0.063945, 1e-5, '雙尾 p(t=2, df=15)');
near(D.tCdf(-1.5, 7), 0.088657, 1e-5, 'T₇(−1.5)');
// F
near(D.fInv(0.95, 2, 27), 3.354131, 1e-4, 'F(.95; 2, 27)');
near(D.fInv(0.95, 1, 10), 4.964603, 1e-4, 'F(.95; 1, 10)');
near(D.fInv(0.95, 3, 36), 2.866266, 1e-4, 'F(.95; 3, 36)');
near(D.fInv(0.99, 2, 20), 5.848932, 1e-4, 'F(.99; 2, 20)');
near(D.pF(3.354131, 2, 27), 0.05, 1e-6, 'p(F=3.354; 2, 27)');
near(D.pF(4.5, 2, 12), 1 / 1.75 ** 6, 1e-9, 'p(F=4.5; 2, 12)(閉式解 (1+2F/12)^−6)');
// 卡方
near(D.chi2Inv(0.95, 1), 3.841459, 1e-5, 'χ²(.95, 1)');
near(D.chi2Inv(0.95, 2), 5.991465, 1e-5, 'χ²(.95, 2)');
near(D.chi2Inv(0.95, 4), 9.487729, 1e-5, 'χ²(.95, 4)');
near(D.chi2Inv(0.99, 10), 23.209251, 1e-4, 'χ²(.99, 10)');
near(D.pChi2(3.841459, 1), 0.05, 1e-6, 'p(χ²=3.841, 1)');
near(D.pChi2(10, 3), 0.018566, 1e-5, 'p(χ²=10, 3)');
// pdf 積分應為 1(梯形法)
const integ = (f, a, b, n = 20000) => { let s = 0; const h = (b - a) / n; for (let i = 0; i <= n; i++) s += (i === 0 || i === n ? 0.5 : 1) * f(a + i * h); return s * h; };
near(integ(x => D.tPdf(x, 5), -60, 60), 1, 2e-3, '∫ t₅ pdf');
near(integ(x => D.fPdf(x, 3, 20), 1e-9, 60), 1, 2e-3, '∫ F(3,20) pdf');
near(integ(x => D.chi2Pdf(x, 4), 0, 80), 1, 1e-4, '∫ χ²₄ pdf');
// 描述統計
const xs = [2, 4, 4, 4, 5, 5, 7, 9];
near(S.mean(xs), 5, 1e-12, 'mean');
near(S.median(xs), 4.5, 1e-12, 'median(偶數)');
near(S.median([3, 1, 2]), 2, 1e-12, 'median(奇數)');
ok(JSON.stringify(S.modes(xs).values) === '[4]' && S.modes(xs).count === 3, 'modes');
ok(S.modes([1, 2, 3]).values.length === 0, '每個值只出現一次 → 沒有眾數');
ok(JSON.stringify(S.modes([1, 1, 2, 2, 3]).values) === '[1,2]', '雙峰');
near(S.sd(xs, true), 2, 1e-12, 'SD(母體)');
near(S.sd(xs), 2.138090, 1e-6, 'SD(樣本 n−1)');
near(S.quantile([1, 2, 3, 4], 0.25), 1.75, 1e-12, 'quantile type 7');
const X = [1, 2, 3, 4, 5], Y = [2, 4, 5, 4, 5];
near(S.r(X, Y), 0.774597, 1e-6, 'pearson r');
const reg = S.regression(X, Y);
near(reg.b, 0.6, 1e-12, '迴歸斜率'); near(reg.a, 2.2, 1e-12, '迴歸截距');
near(D.pR(0.5, 30), 0.0048999, 1e-6, 'p(r=.5, n=30)(t=3.055, df=28,數值積分交叉驗證)');
// 亂數可重現
const r1 = C.rng(5), r2 = C.rng(5);
ok([1, 2, 3].map(() => r1()).join() === [1, 2, 3].map(() => r2()).join(), 'rng 同種子同序列');
ok(C.fmt(-0.001, 2) === '0.00' && C.fmt(-1.5, 1) === '−1.5', 'fmt 負號與 −0');
ok(C.fmtP(0.0004) === 'p < .001' && C.fmtP(0.0342) === 'p = .034', 'fmtP');

// ---------------------------------------------------------------- 用字檢查
const SIMPLIFIED = '统计数样标准误检验变关显个们这为说对时会过还进动问题区间与么应该级图线点将结实际组别绝质处测试读写页预设输选择项确错览记录观响较减压达随释';
const MAINLAND = ['信息', '视频', '默认', '屏幕', '鼠标', '质量', '數據', '屏幕', '軟件', '渠道', '優化', '水平']; // 「水平」只警告(α 水準)
function wording(text, where) {
  ok(!text.includes('\u6d0b\u6d41'), `${where}:不可出現禁用詞`);
  const bad = [...new Set([...text].filter(ch => SIMPLIFIED.includes(ch)))];
  ok(!bad.length, `${where}:疑似簡體字 ${bad.join(' ')}`);
  MAINLAND.filter(w => text.includes(w)).forEach(w => warn(`${where}:「${w}」可能是大陸用語,請確認`));
}
wording(coreSrc.replace(/const SIMPLIFIED[^\n]*/, ''), 'src/sims/core.js');

// ---------------------------------------------------------------- 各章模組(src/sims/chNN.js)
console.log('各章模組');
const files = fs.readdirSync(R('src/sims')).filter(f => /^ch\d\d\.js$/.test(f)).sort();
const chs = files.map(f => +f.slice(2, 4)).filter(n => !only.length || only.includes(n));
for (const n of chs) {
  const f = `src/sims/ch${C.no(n)}.js`, src = fs.readFileSync(R(f), 'utf8');
  const box = { console, Math, JSON, Number, String, Array, Object, Map, Set };
  box.globalThis = box; vm.createContext(box);
  vm.runInContext(coreSrc, box);
  try { vm.runInContext(`(function () {\n${src}\n})();`, box, { filename: f }); } catch (e) { ok(false, `${f} 載入失敗(沒有 DOM 時不可碰 document):${e.message}`); continue; }
  const keys = Object.keys(box.SIMS);
  ok(keys.length === 1 && +keys[0] === n, `${f} 只能登記 SIMS[${n}](實際:${keys.join(',') || '無'})`);
  const M = box.SIMS[n]; if (!M) continue;
  ok(typeof M.title === 'string' && M.title.length > 0, `${f} title`);
  ok(typeof M.takeaway === 'string' && M.takeaway.length > 0, `${f} takeaway`);
  ok(typeof M.mount === 'function', `${f} mount(el, ctx)`);
  const P = M.predict || {};
  ok(typeof P.q === 'string' && P.q.length > 0, `${f} predict.q`);
  ok(Array.isArray(P.choices) && P.choices.length >= 2 && P.choices.length <= 4, `${f} predict.choices 要 2–4 個`);
  ok(Number.isInteger(P.answer) && P.answer >= 0 && P.answer < (P.choices || []).length, `${f} predict.answer 要是選項索引`);
  ok(typeof P.why === 'string' && P.why.length > 0, `${f} predict.why(猜完的解釋)`);
  ok(!/https?:\/\/(?!www\.w3\.org)/.test(src), `${f} 不可載入外部資源`);
  ok(!/localStorage/.test(src), `${f} 不要自己碰 localStorage(框架處理)`);
  ok(!/Math\.random/.test(src), `${f} 不要用 Math.random,改用 ctx.rng(可重現)`);
  wording(src, f);
}

// ---------------------------------------------------------------- 情境小測驗(content/quiz/chNN.json)
console.log('情境小測驗');
const qdir = R('content/quiz');
const qfiles = fs.existsSync(qdir) ? fs.readdirSync(qdir).filter(f => /^ch\d\d\.json$/.test(f)).sort() : [];
for (const qf of qfiles) {
  const n = +qf.slice(2, 4); if (only.length && !only.includes(n)) continue;
  const where = 'content/quiz/' + qf; let Q;
  try { Q = JSON.parse(fs.readFileSync(path.join(qdir, qf), 'utf8')); } catch (e) { ok(false, `${where} 不是合法 JSON:${e.message}`); continue; }
  ok(Array.isArray(Q) && Q.length === 3, `${where} 要剛好 3 題`);
  (Array.isArray(Q) ? Q : []).forEach((z, i) => {
    ok(typeof z.q === 'string' && z.q.length > 0, `${where} 第 ${i + 1} 題 q`);
    ok(Array.isArray(z.choices) && z.choices.length >= 2 && z.choices.length <= 4 && z.choices.every(c => typeof c === 'string' && c), `${where} 第 ${i + 1} 題 choices 要 2–4 個字串`);
    ok(Number.isInteger(z.answer) && z.answer >= 0 && z.answer < (z.choices || []).length, `${where} 第 ${i + 1} 題 answer 要是選項索引`);
    ok(typeof z.why === 'string' && z.why.length > 0, `${where} 第 ${i + 1} 題 why`);
  });
  wording(JSON.stringify(Q), where);
}
for (const n of chs) if (!qfiles.includes(`ch${C.no(n)}.json`)) warn(`ch${C.no(n)} 有模組但沒有 content/quiz/ch${C.no(n)}.json`);

console.log(`\n${fails ? '失敗' : '全部通過'}:${passes} 項通過,${fails} 項失敗,${warns} 個提醒(模組 ${chs.length} 章,小測驗 ${qfiles.length} 章)`);
process.exit(fails ? 1 : 0);
