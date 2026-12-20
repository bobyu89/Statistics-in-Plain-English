# 互動模擬(動手玩)與情境小測驗

每一章可以有一個「動手玩」互動模擬和三題「情境小測驗」。它們會出現在:

- `index.html` 的章節講義(抽屜)裡,放在「想看更多」前面:先「動手玩」,再「情境小測驗」。
- `slides.html`(全書簡報)和 `slides/chNN.html`(單章簡報):每章多一頁「動手玩」,放在該章最後一頁「今天帶走」之前。簡報裡只有動手玩,沒有情境小測驗。
- 白板(`whiteboard.html`)不放。

所有東西都由 `node scripts/build.mjs` 內嵌進產生的 HTML。**不要手改產生的檔案**,只改下面這些來源檔。

## 目前 15 章都有

| 章 | 動手玩 |
|---|---|
| 01 | 病房抽樣:樣本加大,能不能修好偏誤? |
| 02 | 病房住院天數:一位久住的病人,會把誰拉走? |
| 03 | 兩個病房的疼痛分數:平均一樣,分散不一樣 |
| 04 | 收縮壓的常態曲線:面積就是比例 |
| 05 | 國考模擬考 vs. OSCE:哪一科考得「相對」比較好? |
| 06 | 抽 100 次平均住院天數:樣本越大,平均數晃得越少 |
| 07 | 衛教能降焦慮嗎?p value、效應量、信賴區間三個一起看 |
| 08 | 運動和血壓:拖一拖圓點,r 怎麼變? |
| 09 | 兩組疼痛分數:差多少、多分散、幾個人,t 才夠大? |
| 10 | 三種衛教方式的滿意度:組間差距 vs 組內雜訊 |
| 11 | 衛教方式 × 年齡層:兩條線交叉代表什麼? |
| 12 | 同一群病人量三次:把個別差異拿掉,F 會怎樣? |
| 13 | 自己畫一條預測線:能贏過最小平方線嗎? |
| 14 | 跌倒和防跌措施有關嗎?看觀察次數離期望次數多遠 |
| 15 | 工作滿意度量表:題數和題間相關,怎麼決定 α? |

每章的 `content/quiz/chNN.json` 都是三題情境小測驗。

## 檔案

| 檔案 | 內容 |
|---|---|
| `src/sims/core.js` | 共用核心 `SIMCORE`:亂數、統計與機率分布、SVG 畫圖、拉桿、先猜卡、小測驗、框架。各章不要改它 |
| `src/sims/sims.css` | 共用樣式(講義、全書簡報、單章簡報共用) |
| `src/sims/chNN.js` | 第 NN 章的互動模組(`ch02.js` 是參考範例) |
| `content/quiz/chNN.json` | 第 NN 章的三題情境小測驗(資料放 JSON,不放 JS) |
| `scripts/test-sims.mjs` | 自我檢查:數學對照統計表、模組與小測驗格式、用字 |

少了哪一章的 `chNN.js` 或 `chNN.json`,那一章就不顯示對應區塊,其他章不受影響。某一章的模組載入失敗(語法錯、沒登記)時,build 會印出警告並跳過那一章;每章的程式在頁面上是獨立的 `<script>`,一章壞掉不會拖垮其他章。

## 每一章的流程

框架(`SIMCORE.mount`)會自動排好四步,模組只要負責第 2 步的舞台:

1. **先猜**:2–4 個選項,一定要先選才會打開第 3 步。選完立刻顯示對錯和 `predict.why`。
2. **動手玩**:拉桿、拖曳、按鈕。
3. **看結果**:即時數字加「白話」解釋(模組用 `ctx.result(html)` 更新;猜之前先暫存,猜完才顯示,區塊是 `aria-live`)。
4. **一句話帶走**:`takeaway`,猜完後顯示。

## 模組 API(`src/sims/chNN.js`)

```js
SIMS[2] = {
  title: '病房住院天數:一位久住的病人,會把誰拉走?', // 講義的小標、簡報頁的大標
  hint: '拖曳圓點改天數,或用按鈕加入病人',           // 選填,顯示在「動手玩」旁
  predict: {
    q: '……誰變得比較多?',
    choices: ['平均數變得比較多', '中位數變得比較多', '兩個變得差不多'], // 2–4 個
    answer: 0,                                                         // 正確選項的索引
    why: '猜完後顯示的一兩句解釋',
  },
  takeaway: '一句話帶走',
  mount(el, ctx) {            // el = 舞台容器(空的 div)
    // 畫圖、加控制項;回傳 { destroy() } 可選
  },
};
```

規則:

- 檔案只做一件事:`SIMS[NN] = { … }`。build 會把檔案包進 `(function(){ … })()`,所以可以宣告區域變數,但**不可依賴全域變數**,也不可在載入時碰 `document`(測試會在沒有 DOM 的環境載入;DOM 只能在 `mount` 裡用)。
- 不用外部函式庫、CDN、圖片;只用 vanilla JS + inline SVG。
- 不要用 `Math.random`,用 `ctx.rng`(可重現,截圖穩定)。要「重新抽」就呼叫 `ctx.reroll(rng => …)`。
- 不要自己碰 `localStorage`。
- 資料一律是**虛構的**護理/健康數字(住院天數、疼痛分數、血壓、跌倒次數、滿意度…),不可能辨識出病人;不抄原書文字與例子。
- 介面用台灣繁體中文;統計術語保留英文(p value、SD、ANOVA…)。不使用禁用詞(見 scripts/test-sims.mjs 的禁用詞檢查)。

### `ctx`

| 成員 | 說明 |
|---|---|
| `ctx.C` | 就是 `SIMCORE`(見下) |
| `ctx.n`、`ctx.mode` | 章號;`'page'`(講義)或 `'slide'`(簡報) |
| `ctx.rng` | 種子亂數(`ctx.rng()`、`.int(a,b)`、`.normal(m,s)`、`.pick()`、`.shuffle()`) |
| `ctx.reroll(fn, label?)` | 在工具列加「重新抽」按鈕;按一次換下一個種子並呼叫 `fn(rng, seed)` |
| `ctx.tools` | 工具列(`div`),各章的按鈕請 append 到這裡,和「重新抽」同一排 |
| `ctx.result(html)` | 更新「看結果」:即時數字 + `C.plain('白話…')` |
| `ctx.isRevealed()`、`ctx.onReveal(fn)` | 猜過沒;猜完時呼叫。會洩漏答案的標記(例如平均數線)請等猜完再畫 |
| `ctx.onResize(fn)` | 舞台寬度(CSS px)改變時呼叫 `fn(width)`;簡報頁隱藏時寬度是 0,會等顯示再叫。手機窄版可換一個較窄的 viewBox、字放大 |

### `SIMCORE`(`C`)常用工具

- 數字:`C.fmt(x, 位數)`(負號用 −)、`C.fmtP(p)`(APA:`p < .001`、`p = .034`)、`C.fmtR(r)`(`.52`)、`C.clamp`、`C.round`。
- 描述統計 `C.stats`:`sum mean median modes quantile range ss variance sd sem z cov r regression`(`variance/sd` 預設分母 n − 1,第二個參數 `true` 為母體)。`modes()` 回傳 `{ values, count }`,每個值都只出現一次時 `values` 是空陣列。
- 機率分布 `C.dist`(正規化不完全 beta/gamma,精度約 1e-10):
  `normPdf normCdf normSf normInv`、`tPdf tCdf tSf tInv`、`fPdf fCdf fSf fInv`、`chi2Pdf chi2Cdf chi2Sf chi2Inv`、
  p 值 `pZ2(z) pT2(t, df) pF(F, d1, d2) pChi2(x, k) pR(r, n)`,以及 `lnGamma gammaP gammaQ betaI`。
- SVG(和 `src/figs.js` 同一種畫法:墨線 1.6、粉彩填色、圓角膠囊標籤):
  `C.COL`(`INK BLUE LILAC YEL GRN PINK GREY`)、`C.svg({ w, h, label, body, cls, arrowId })`、`C.T`、`C.L`、`C.R`、`C.Cc`、`C.P`、
  `C.pill(x, y, 文字, 顏色, { size, within: [x0, x1] })`、`C.scale(d0, d1, r0, r1)`(含 `.inv`)、`C.ticks`、`C.axisX`、`C.axisY`、`C.curve(fn, sx, sy, from, to, n, close)`。
  可拖曳的 SVG 加 class `sim-drag`(`C.svg({ cls: 'sim-drag' })`),觸控拖曳就不會變成翻頁。
  `C.hit(cx, cy, r = 22)`:放在 `<g class="sim-dot">` 裡的隱形觸控範圍,手指不用剛好按中小圓點(見下面「手機觸控」)。
- 控制項:`C.slider({ label, min, max, step, value, fmt, onInput, hint })`(原生 range,鍵盤方向鍵可用,拇指 30px、可點高度 44px)、`C.btn(文字, onClick, { cls, pressed })`、`C.seg(選項, 值, onChange)`、`C.h(tag, attrs, ...children)`。
- 結果:`C.nums([[標籤, 值, 'pink'|'yel'|'grn'|'blue'|'lilac'], …])`、`C.plain(html)`。
- 動畫:`C.tween(from, to, ms, step, done)`;`C.reducedMotion()`。使用者設定「減少動態」時 tween 直接跳到終點。

### 鍵盤與翻頁

框架在每個 `.sim` 上攔下按鍵:焦點在拉桿、文字框或 `role="slider"` 元素時,所有按鍵都留給控制項;在按鈕上只攔 Enter/空白鍵。焦點不在控制項時,← → 照常翻頁。自訂可拖曳的點請做成 `tabindex="0" role="slider"` 並支援方向鍵(見 `ch02.js`),讓不用滑鼠的人也能操作。

### 手機觸控

- `.sim-drag` 整張圖是 `touch-action: pan-y`:手機上**上下滑照常捲頁**,左右拖曳交給模組(pointer 事件)。
- 手指按在拖曳點(`.sim-dot`,包括 `C.hit` 那圈隱形範圍)上時,`C.guard` 會取消這次觸控的捲動,點可以往任何方向拖(第 8、11、13 章要上下拖)。瀏覽器不理 SVG 子元素上的 `touch-action`,所以框架是用 `touchstart`/`touchmove` 的 `preventDefault` 做的;模組在 `pointerdown` 時重畫(`innerHTML`)也沒關係。
- 只能上下拖的點、或點很小時,請在 `<g class="sim-dot">` 裡先放 `C.hit(cx, cy, r)` 再畫看得到的圖形。
- 「按圖上空白處就把值移過去」的設計,觸控時不要在 `pointerdown` 就改值(那可能只是要捲頁):等確定是點一下或左右拖再改(見 `ch04.js`、`ch05.js`),或觸控時只接受按在點上的拖曳(見 `ch13.js`)。滑鼠照舊。

### 版面要求

- 手機直式 390×664:沒有橫向超出,字 ≥ 14px,按鈕/拉桿可點高度 ≥ 40px。窄版(`ctx.onResize` 寬度 < 460)用 360 寬的 viewBox、SVG 字 15 以上;手機上框架會讓圖吃掉卡片左右內距,15 號字畫出來約 14.4px。
- 簡報 1280×720、1366×768、1920×1080:整個動手玩頁不能被切掉、不要頁內捲動(左欄先猜/看結果,右欄動手玩/帶走;SVG 高度上限 `100vh − 440px`)。內容太多就縮短文字或圖。

## 情境小測驗(`content/quiz/chNN.json`)

剛好三題,護理情境、虛構資料、立即回饋:

```json
[
  { "q": "題目(寫明是虛構資料)", "choices": ["A", "B", "C"], "answer": 1, "why": "為什麼" }
]
```

作答存在瀏覽器 `localStorage` 的 `sipe.quiz.v1`(`{ "2": [1, null, 0] }`,每題選了第幾個),重新整理後還在,可按「重做這三題」清掉。讀寫都包在 try/catch 裡,私密模式或資料壞掉時照常顯示。`sipe.done`(學習森林讀的已完成章號陣列)完全不碰。

## 新增一章

1. 複製 `src/sims/ch02.js` 成 `src/sims/chNN.js`,把 `SIMS[2]` 改成 `SIMS[NN]`,改寫內容。
2. 寫 `content/quiz/chNN.json`(三題)。
3. 檢查:

```bash
node scripts/test-sims.mjs NN          # 數學 + 模組/小測驗格式 + 用字(不給章號 = 全部)
node scripts/build.mjs                 # 重建 index.html、slides.html、slides/chNN.html
NODE_PATH=$(npm root -g) node <check-sims.cjs 路徑> NN   # Playwright:四種視窗、互動、截圖
```

4. 打開截圖用眼睛看:講義的動手玩與小測驗、全書簡報和單章簡報的動手玩頁(手機直式與三種橫式解析度)。
5. build 每次都會重寫 `heptabase-cards.zip`;解開內容沒變的話,commit 前 `git checkout heptabase-cards.zip`。

## 已知限制

- **寬版 SVG 字**:講義(桌機)和橫式簡報裡,SVG 內文字畫出來約 11.4–13.9px(1280×720、1366×768;1920×1080 是 17–22px),和 `src/figs.js` 的簡報圖一樣。`check-sims.cjs` 只量 HTML 文字,不量 SVG 文字;要再放大,得各章改字級並重新確認 1280×720 放得下。
- **講義抽屜的 ✕ 按鈕**是 sticky,往下捲時會蓋在內容右上角(全站抽屜都這樣,不是互動模擬特有)。
- 第 4 章右偏資料偶爾有 1–2 筆超過 200 mmHg,畫不進直方圖,但有算進平均數和 SD。

