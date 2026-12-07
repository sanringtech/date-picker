---
schema_version: 1
constitution_id: date-picker
constitution_name: Sanring Headless Date/Calendar Engine
status: active           # draft | active | superseded | archived
owner: jack755051
last_updated: 2026-12-07  # Decision 16 追加（日粒度文字格式化／解析 helper、opt-in min/max 邊界 API；修訂 §1 字串排除項與 §9 Zero Opinion）
scope: date-picker-engine     # Angular headless calendar/date-picker 核心引擎
related_prds: [date-picker, date-picker-widget]
supersedes:
---

> ⚠️ 此文件由 `/supervisor:constitution` 訪談模式產出，內容逐字來自業務 owner 訪談問答（T1 verbatim），未經使用者選/改的 AI 提案一律未寫入。詳見文末「訪談紀錄審查清單」。

# Business Constitution: Sanring Headless Date/Calendar Engine

> 這份文件**不是 PRD**（不寫 user story / tech stack / API / 頁面 / 部署）。
> 這份文件**不是 Charter**（不寫範圍邊界 / 分批計畫 / 停止條件）。
> 它**只回答一件事**：**這個業務領域的規矩是什麼**——即使換掉所有技術棧、改寫所有程式，這些規則仍然成立。

---

## 1. 業務目的 (Business Purpose)

- **這個領域服務的對象**：打造一個專為 sanring-ui 及其企業專案服務的 Angular Headless 日曆核心引擎，服務對象是「上層開發者」（消費此套件的工程師）以及「終端使用者」（含依賴輔助技術者）。
- **這個領域要解決的核心問題**：將複雜的曆法運算、狀態機與無障礙導航完全封裝，讓上層開發者能以 Tailwind CSS 自由且無痛地組合出具備極致彈性的 Calendar 與 DatePicker 元件。
- **服務範圍的時間粒度**（AI 提案・使用者拍板，T2，見 §7 Decision 12，2026-07-15 delta）：本引擎服務範圍不僅限於「日期選取」，而是涵蓋任意時間粒度的選取（日 / 月 / 季 / 年），Single、Range、Multi 三種選取模式對所有粒度一體適用。
- **時/分作為附加於日期選取之上的複合維度**（AI 提案・使用者拍板，T2 + 使用者親口理由，T1，見 §7 Decision 15，2026-07-22 delta）：本引擎服務範圍額外涵蓋「時/分（Time-of-Day）」，作為附加在日期選取結果之上的第二軸——使用者先完成日期選取，再對已選定的 `selectedDate` 補上時/分，兩者合成一個完整 `Date`。時/分**不是** `Granularity` 的新成員，不取代、不混入日/月/季/年既有的粒度定義（見上一條）。此需求的實際消費端是 sanring-ui 本身（憲法一開始即點名的服務對象，見上方「這個領域服務的對象」），非假設性的未來需求。
- **明確不在這個領域內的問題**：
  - **非公曆曆法系統**：本引擎專注於標準公曆（Gregorian calendar），明確排除農曆、伊斯蘭曆、佛曆等多重曆法的轉換與渲染支援。
  - **字串解析與格式化 (String Parsing & Formatting)**：本引擎的輸入與輸出只接受且只吐出標準 JavaScript `Date` 物件。將後端 `YYYY-MM-DD` 字串轉為 `Date`，或將選取結果格式化顯示在 Input 上的職責，明確歸屬於外層應用與狀態容器，引擎內部不包裝任何字串處理邏輯。
    > **⚠️ 2026-12-07 更新（見 §7 Decision 16）**：本條**部分修訂**。引擎（`CalendarEngine` 狀態機）的輸入輸出仍只認 `Date`，不接受字串；但套件額外提供兩個**獨立、opt-in 的純函式** `formatDateText(date, pattern)` 與 `parseDateText(text, pattern, { min, max, disabled })`，只處理數字型日期 pattern（`yyyy`／`MM`／`M`／`dd`／`d` 加字面分隔符），供打字型日期欄位使用。月名／星期名等語系文字格式化、時間 token、時區處理仍不在範圍內。原文保留供歷史追溯，**現況以 Decision 16 為準**。
  - **跨時區動態換算**：引擎不負責時區偏移量的計算。引擎永遠信任並依賴傳入 `Date` 物件所帶有的本地系統時區（Local Timezone），不做任何 UTC 強制轉換。
  - **年份 / 十年層級高階曆法檢視**（AI 提案・使用者拍板延伸，T2，見 §7 Decision 8）：Year View（12 個月總覽）與 Decade View 的曆法運算與狀態機不在本引擎服務範圍內。多月並排網格輸出（同時渲染多個相鄰月份）則明確在服務範圍內，屬於業務剛需（如 Range 模式下常見的雙月並排場景）。
    > **⚠️ 2026-07-15 更新（見 §7 Decision 12）**：本條「年份/十年層級高階曆法檢視不在服務範圍內」的**永久排除判斷已被 Decision 12 推翻**——Month-picker / Year-picker / Quarter-picker 三項已重新拍板納入服務範圍（見 Decision 12）。原文保留供歷史追溯，**現況以 Decision 12 為準**。

## 2. 領域角色 (Domain Roles)

| 角色 | 業務職責（這個角色「做什麼業務動作」）|
|---|---|
| 上層開發者 (UI Developer) | 消費本 Headless 套件的工程師。關注 API 的可預期性、狀態的解耦，以及能否輕易覆寫 CSS 樣式與注入多國語系設定。 |
| 終端使用者 (End User) | 直接與網格互動的人。不僅是「點擊滑鼠的人」，更是「依賴輔助技術（螢幕閱讀器、純鍵盤）的人」。終端使用者的互動模式直接驅動了引擎內部的「焦點轉移（Focus Management）」狀態。 |

## 3. 核心業務規則 (Core Business Rules)

- **R1**：引擎與外殼嚴格解耦：底層只提供純視覺的網格積木（Calendar），彈出容器（DatePicker）由應用層自行組合。
- **R2**：時間零點與全維度分離：網格基準（viewDate）強制歸零，使用者選取值（selectedDate）保留時分秒。
- **R3**：網格視覺恆定：無論月份天數，強制固定輸出 42 天（6 週）的網格陣列，溢出日期以相鄰月份補齊。**（⚠️ 2026-07-15 更新，見 R6/Decision 12）：本條僅適用於「日」粒度網格；月/年/季粒度的網格尺寸規則見新增 R6。**
- **R4**（AI 提案・使用者拍板延伸，T2，見 §7 Decision 5）：禁用日期（Disabled Dates）的判斷邏輯必須能同時支援單日、日期陣列、日期區間、以及自訂條件函式四種輸入形式，以涵蓋業務上任意複雜度的禁用規則。
- **R5**（AI 提案・使用者拍板延伸為正式 Rule，T2 + 使用者親口理由 T1，見 §7 Decision 9）：無論 Composed Widget 層或任何應用層，都只能透過 engine 對外公開的 public API 消費 engine，不得存取未公開的內部實作，不享有任何特權後門——即使該應用層由同一團隊發布。
- **R6**（AI 提案・使用者拍板，T2，見 §7 Decision 12，2026-07-15 delta）：網格尺寸依選取粒度而定，不強制套用 R3 的「42 天」規則：月粒度網格固定輸出 12 格（對應一年 12 個月）；季粒度網格固定輸出 4 格（對應一年 4 季）；年粒度網格輸出 N 格，N 的範圍由消費端決定，不由引擎內建固定值。
- **R7**（AI 提案・使用者拍板，T2，見 §7 Decision 13，2026-07-16 delta）：程式化寫值（如外部直接設定選取值，而非透過使用者互動觸發）與使用者互動路徑必須遵守完全相同的合法性規則：命中 Disabled 規則時一律靜默拒絕、不寫入（呼應 I2），且必須通過與使用者互動路徑相同的 §4 狀態機合法轉換檢查；不存在任何繞過既有業務規則的特權寫入路徑。
- **R8**（AI 提案・使用者拍板，T2，見 §7 Decision 14，2026-07-16 delta）：Range 選取支援可注入的天數上下限限制（例如「最多選 30 天」），此參數比照 I4 `weekStartsOn` 的 Zero-default 精神，預設無限制，需消費端明確注入才生效；使用者於 Draft 狀態（起點已定、終點未定）選擇超出限制的終點時，該次選取一律被拒絕、終點不提交，Draft 維持在原有起點、等待使用者重新選擇合法終點。
- **R9**（AI 提案・使用者拍板，T2 + 使用者親口理由，T1，見 §7 Decision 15，2026-07-22 delta）：時/分調整採獨立於日期選取的 Draft/Confirm 機制，並擁有自己獨立的 guard hook（與日期層級的 Disabled Dates 機制 R4 平行、互不合併）；guard hook 命中時比照既有一致性原則（呼應 I2、R7、Decision 13），一律靜默拒絕、時間 Draft 維持原狀不寫入。此機制對 Single/Range/Multi 三種選取模式一體適用：Range 模式起訖點、Multi 模式集合中每一筆日期，各自獨立管理自己的時/分 Draft/Confirm 生命週期，不共用；「多筆選取共用同一時/分」的批次邏輯不屬於 engine 職責，委派給上層應用（呼應 R1）。時/分調整介面須提供與既有日期網格對等的無障礙/鍵盤操作保證；顆粒度精度（如僅小時、或小時+分鐘）須可配置，不得由引擎寫死單一層級。

## 4. 業務狀態機 (State Machines)

### 單一日期選取 (Single Selection)

```
[未選取 Unselected] ──觸發有效選取──> [已選取 Selected]
                                          │
                                   觸發相同日期
                                          │
                     依開發者配置 → 切換回 [未選取]（允許取消）
                                    或 → 強制維持 [已選取]
```

**合法轉換**：
- 未選取 → 已選取：觸發有效選取
- 已選取 → 未選取：觸發相同日期，且開發者配置允許取消

**備註**：
- 鍵盤游標的「聚焦 / Focused」是一個獨立運行的平行狀態機，與「選取 / Selected」狀態互不干涉。
- 引擎不追蹤「Hover」或「選取中」等過渡態（這些純屬 CSS 視覺呈現）。

**跨月焦點轉移（Cross-month Focus Transfer，AI 提案・使用者拍板延伸，T2，見 §7 Decision 6）**：
- 當鍵盤焦點於視圖邊界（月初/月底）持續往邊界外方向移動時，引擎必須自動觸發翻頁（`viewDate` 前進/後退一個月），且焦點自動落於新視圖中對應的邏輯日期（例如月底往右移動 → 焦點落在下個月 1 號）。
- 即使該日期被標記為禁用，焦點依然移動到該日——「禁用」只影響「是否可選取」，不阻擋焦點抵達。

### 區間選擇 (Range Selection)

```
[穩定狀態：selectedRange 舊值] ──選擇起點──> [Draft：起點已定，終點未定]
[Draft：起點已定，終點未定] ──選擇終點──> [穩定狀態：selectedRange 新值提交]
[Draft：起點已定，終點未定] ──中止(Escape/Click Outside)──> [穩定狀態：回溯到中止前的 selectedRange 舊值，Draft 銷毀]
```

**合法轉換**：
- 穩定狀態 → Draft（起點已定，終點未定）：選擇起點
- Draft → 穩定狀態（selectedRange 新值提交）：選擇終點
- Draft → 穩定狀態（回溯舊值）：中止事件（Escape / Click Outside）

**禁止轉換**：
- ❌ Draft 狀態保留為跨開關的「幽靈草稿」：中止事件必須立即銷毀 Draft，不允許下次打開面板時接續未完成的起點選擇。

**業務理由**（AI 提案・使用者拍板，T2，見 §7 Decision 3）：區間選擇在業務語意上是一個不可分割的單一交易（起點+終點）。若在完成整筆交易前中止，交易視為從未發生，系統必須立刻銷毀草稿並回溯到上一個穩定狀態；保留草稿會產生無法預期的「幽靈狀態」，對 UX 有極大傷害。

**天數上下限限制（AI 提案・使用者拍板，T2，見 §7 Decision 14，2026-07-16 delta，見 R8）**：Draft 狀態下選擇的終點若超出消費端注入的天數上下限，該次選取被拒絕，終點不提交、Draft 維持在原有起點，等待使用者重新選擇合法終點——此行為與命中 Disabled 規則時的拒絕邏輯一致，不引入新的行為模式（例如自動 clamp 或視為新起點）。

### 多選日期 (Multi-dates Selection，AI 提案・使用者拍板，T2，見 §7 Decision 11)

```
[已選取 N 個（含 0）] ──點擊未選中日期──> [已選取 N+1 個]（集合無上限）
[已選取 N 個] ──點擊集合中已選中日期──> [已選取 N-1 個]（永遠觸發移除）
```

**合法轉換**：
- 點擊任一未選中日期：加入選取集合（集合大小無上限）
- 點擊集合中任一已選中日期：永遠從集合移除該日期——此 toggle 行為與 Single 模式的 `allowDeselect` 開關無關，屬於 Multi 模式定義本身固有的語意，不受該開關控制

**備註**：
- Multi 模式的選取集合語意上是一個 Set（無序、無重複），不是 List——見 §5 I6。
- `clearSelection()` 在 Multi 模式下的語意與 Single/Range 模式一致：清空整個集合。「移除集合中某一項」被視為業務上必須存在的能力，但屬於獨立於 `clearSelection()` 之外的操作；其具體方法命名/簽章屬於技術實作細節，留待 PRD 階段定義，不寫入憲法。
- 切換選取模式進入或離開 Multi 模式時，比照現有 Single/Range 模式的行為：一律重置所有選取狀態，不嘗試保留跨模式可轉換的資料。

### 粒度選取 (Granularity Selection: Month / Year / Quarter，AI 提案・使用者拍板，T2，見 §7 Decision 12，2026-07-15 delta)

**業務語意**：Month-picker、Year-picker、Quarter-picker 三項功能共用**同一套**選取狀態機——與日粒度完全相同的 Single / Range / Multi 語意（見上方三節），差別僅在於「選取值的最小單位」從一天換成一個月 / 一季 / 一年，以及網格尺寸不同（見 R6）。

**合法轉換**：與 Single Selection、Range Selection、Multi-dates Selection 三節定義的合法轉換規則**逐條適用**，只是把「日期」替換為「月份／季度／年份」值。例如：Range 模式下「選擇起點 → Draft → 選擇終點 → 提交」的狀態轉換，在月粒度下就是「選一個起始月 → Draft → 選一個結束月 → 提交一段連續月份區間」。

**季度定義的可注入參數**（業務理由，使用者原話延伸，T2）：由於「第幾季從哪個月開始」在不同業務情境下可能不同（例如公曆季度 vs 財年季度），本引擎需要一個比照 `weekStartsOn`（I4 在地化不變量）的可注入參數，讓消費端明確指定季度的起始月，引擎不內建任何特定季度劃分慣例。

**備註**：
- 不新增獨立的 Rule/狀態機來分別描述 Month/Year/Quarter 三者——三者是同一套通用規則的三種粒度實例，避免重複規則造成維護負擔。
- 這套通用狀態機是否透過同一個 `CalendarEngine` 擴充參數實現，或需要獨立的 Injectable/子類，屬於技術架構決策，留待 PRD 階段定義，不寫入憲法。

### 程式化寫值 (Programmatic Value Setting，AI 提案・使用者拍板，T2，見 §7 Decision 13，2026-07-16 delta)

**業務語意**：無論選取值是透過使用者互動（如點擊網格細胞）觸發，或由消費端透過 API 直接程式化寫入（例如表單載入既有資料時綁定初始選取值），兩條路徑必須遵守完全相同的合法性規則，不存在任何特權旁路（見 R7）。

**合法轉換**：
- 程式化寫值命中 Disabled 規則：拒絕寫入，選取值維持原狀——與使用者互動路徑命中 Disabled 規則時的行為完全一致（呼應 I2）
- 程式化寫值必須通過與 Single/Range/Multi 三節定義相同的合法轉換檢查，不允許繞過狀態機直接灌值

**備註**：
- 此節規則對 Single / Range / Multi / 粒度選取（Month/Quarter/Year）一體適用，不分別另立規則。
- I2（Selected ∩ Disabled = Ø）在此路徑下同樣視為全域恆等式，不因寫值來源不同而放寬（見 §5 I2 更新註記）。

### 時間調整 (Time Adjustment，AI 提案・使用者拍板，T2 + 使用者親口理由，T1，見 §7 Decision 15，2026-07-22 delta)

```
[已選取日期，時間分量 = 00:00:00 或前次 committed 值] ──調整時/分──> [時間 Draft：暫定新值，尚未提交]
[時間 Draft] ──confirm──> [已選取日期，時間分量更新為 Draft 值（committed）]
[時間 Draft] ──中止（未 confirm 即離開）──> [已選取日期，時間分量回溯到 Draft 產生前的 committed 舊值，Draft 銷毀]
```

**合法轉換**：
- 已選取日期 → 時間 Draft：使用者開始調整時/分
- 時間 Draft → 已選取日期（新值提交）：confirm
- 時間 Draft → 已選取日期（回溯舊值）：中止事件——比照 §4 Range Selection、§7 Decision 3 既有「未完成交易視為從未發生」精神

**業務語意**：
- 時/分是複合於日期選取之上的第二軸，不是獨立於日期存在的選取值；沒有日期被選取時，時/分調整不適用（無從產生 Draft）。
- 時/分調整（示意用語 `updateTime`，非最終方法名）是獨立於 `selectDate()` 的合法轉換，不等同重新觸發一次日期選取，不影響已選定的日期本身（見 R9）。
- 時/分 guard hook 命中時，一律靜默拒絕、時間 Draft 維持原狀，等待使用者重新調整合法值——與命中 Disabled Dates 規則時的拒絕邏輯一致（呼應 I2、R7、Decision 13）。

**適用範圍與模式差異**：
- Single 模式：`selectedDate` 的時/分即為上述狀態機描述的唯一實體。
- Range 模式：起點與終點的時/分各自獨立，各自擁有獨立的 Draft/Confirm 生命週期，互不影響。
- Multi 模式：選取集合中每一筆日期各自獨立擁有自己的時/分 Draft/Confirm 生命週期，不共用。
- 「多筆選取共用同一時/分」（例如批次套用同一時段）不在 engine 職責範圍內，委派給上層應用自行實作（呼應 R1）。

**備註**：
- 精度顆粒度（僅小時 / 小時+分鐘 / 是否含秒）須可配置，engine 不得寫死單一精度層級（使用者親口追加要求，見 R9）。
- 時/分調整介面須提供與既有日期網格對等的無障礙/鍵盤操作保證，不因為是新軸線而降低無障礙水準（使用者親口追加要求，呼應 §7 Decision 6 既有無障礙精神）。
- 時/分不做任何時區猜測或 UTC 強制轉換，比照 §1 既有「跨時區動態換算不在服務範圍內」原則延伸適用（使用者親口追加要求，另見 §9）。
- 具體方法命名（`updateTime()`/`confirmTime()`/`abortTimeDraft()` 等）、guard hook 型別簽章、精度參數形狀（enum vs numeric step）、engine 架構落地方式（併入既有 `CalendarEngine`/`GranularityPickerEngine` 或獨立模組，比照 Decision 12 先例）——皆屬技術實作細節，留待 PRD/ADR 階段定義，不寫入憲法。

## 5. 不可變約束 (Invariants)

- **I1（ViewDate Validity）**：無論系統處於初始化、清空選取或發生異常錯誤時，推導網格的基準點 `viewDate` 必須永遠是一個合法存在的 `Date` 物件（預設退回「今天」或合法邊界），絕對不允許成為 `null` 或 `Invalid Date`。
- **I2（Selection-Disabled Mutually Exclusive）**：在任何系統穩定狀態下，被標記為「選中（Selected）」的日期集合與「禁用（Disabled）」的日期集合，其交集永遠為空（`Selected ∩ Disabled = Ø` 恆成立）。**（⚠️ 2026-07-16 更新，見 §7 Decision 13）：本不變量對程式化寫值路徑（非使用者互動觸發）同樣適用，不因寫值來源不同而放寬或例外。**
- **I3（Grid Size Constancy）**：無論 `viewDate` 落在何年何月，引擎運算輸出的 `CalendarDay` 陣列長度永遠嚴格等於 42，不存在任何動態增減的合法路徑。**（⚠️ 2026-07-15 更新，見 R6/Decision 12）：本不變量僅適用於日粒度的 `CalendarDay` 網格；月/年/季粒度的網格尺寸不變量見 R6，具體型別/命名留待 PRD 定義。**
- **I4（Localization Neutrality，AI 提案・使用者拍板延伸，T2，見 §7 Decision 7）**：引擎不得在內部寫死任何特定語言或地區的曆法慣例（例如一週起始日、月份/星期名稱）；所有在地化相關的顯示與計算規則必須 100% 由外部注入的語系設定決定。
- **I5（Composed Widget Default Overridability，AI 提案・使用者拍板延伸，T2，見 §7 Decision 9）**：Composed Widget 層允許內建預設樣式與預設格式化，但每一條預設值都必須可被外部 100% 覆寫/替換；不存在任何「使用者無法覆寫」的合法預設決定。此不變量與 §9 Zero Opinion（僅約束 engine 本體）互相獨立，並非其例外。
- **I6（Multi Selection Set Uniqueness，AI 提案・使用者拍板，T2，見 §7 Decision 11）**：Multi-dates 選取集合語意上為 Set，任何時刻集合內不存在重複日期。I2（Selected ∩ Disabled = Ø）與 I3（Grid Size Constancy）在 Multi 模式下原樣成立，不因多選模式而放寬或收緊。

## 6. 業務術語表 (Glossary)

| 術語 | 定義 | 不是 |
|---|---|---|
| `viewDate`（視圖基準日） | 系統內部用來決定「當前網格要渲染哪一個月份」的錨點日期。它的時間分量在引擎運算時會被強制歸零。是「眼睛正在看哪個月」。 | `selectedDate`（「手指實際選了哪一天」）。兩者在底層完全解耦。 |
| `selectedDate`（最終選取值） | 使用者實際選定、且將作為表單值拋出給外部系統的資料實體。會完整保留使用者（或外部系統）賦予的時、分、秒分量。 | `viewDate` |
| `CalendarDay`（日曆細胞） | 42 天網格陣列中的最小運算與渲染單位，封裝了特定日期在當前視圖下的業務狀態（例如：是否為當月、是否為今天、是否處於被禁用狀態）。 | JavaScript 原生的 `Date` 物件——原生 `Date` 只是客觀的時間點，`CalendarDay` 是帶有「UI 與業務上下文」的狀態載體。 |
| `Headless Engine`（無頭引擎） | 僅負責封裝狀態機、曆法數學運算與無障礙鍵盤導航，完全不綁定任何 DOM 結構（如 Popover）或視覺樣式（CSS）的純粹邏輯層。它不提供「長相」，只提供「大腦」。 | 傳統 UI 元件庫的 `<DatePicker>` 元件（外觀由開發者在應用層套用 Tailwind CSS 組合而成）。 |
| `Composed Widget`（組裝元件，AI 提案・使用者拍板，T2，見 §7 Decision 9） | 站在 Headless Engine 之上、以 engine 對外公開的 public API 組裝而成的「開箱即用」產出物（含 input、popover/overlay、預設可覆寫樣式與格式化），可被獨立安裝直接使用。其預設值必須 100% 可被外部覆寫（見 §5 I5），且不享有存取 engine 內部/未公開 API 的特權（見 §3 R5）。 | `Headless Engine` 本身（兩者是分層產出，不是同一個東西，見 §7 Decision 9）；傳統封閉式 `<DatePicker>` 元件（外觀/行為即使有預設值，仍必須可被拆解替換，不會讓開發者卡死在單一長相）。 |

## 7. 業務決策 (Business Decisions)

### Decision 1: R1「引擎與外殼嚴格解耦」

- **決策**：底層只提供純視覺的網格積木，彈出容器由應用層自行組合。
- **理由**：為了確保極致的場景適應性（Adaptability）。如果不強制解耦（例如將日曆網格硬綁定在下拉式 Popover 內），當企業產品線需要「直接嵌在 Dashboard 上的靜態日曆儀表板」，或是需要在日曆旁新增「快捷選項側邊欄」時，開發者將無法拆解這個黑盒子，最終只能無奈放棄套件並重新造輪子。

### Decision 2: R3「強制 42 天網格」

- **決策**：無論月份天數，強制固定輸出 42 天（6 週）的網格陣列。
- **理由**：為了絕對防禦佈局偏移（Layout Shift）。如果不固定網格數量，遇到只需 4 週或 5 週的月份時，日曆高度會劇烈縮水；當使用者快速點擊「下個月」尋找特定日期時，整個日曆彈出框會忽高忽低瘋狂跳動，不僅造成視覺疲勞，更極易導致滑鼠點錯日期或誤觸外部關閉區域，帶來毀滅性的 UX 體驗。

### Decision 3: Range Selection 中斷策略採用「回溯 Discard」（AI 提案・使用者拍板，T2）

- **決策**：Range 模式起點已選、終點未選時若中止（Escape / Click Outside），整組草稿作廢，回溯到中止前的 `selectedRange` 舊值。
- **理由**：區間選擇在業務語意上是一個不可分割的單一交易；未完成的交易視為從未發生。保留草稿（候選選項 B）會產生無法預期的「幽靈狀態」，導致下次打開日曆時出現不明所以的藍色起點，對 UX 有極大傷害。
- **替代方案（拒絕）**：選項 B「保留草稿，下次接續」——拒絕原因：產生幽靈狀態；選項 C「委派外殼裁決」——本次未採用（使用者直接拍板選項 A）。

### Decision 4:「今天」判定以外部注入基準優先、環境時間為後備（AI 提案・使用者拍板，T2，修正 Q11 原始規則）

- **決策**：系統對「今天」的認定，最高優先級為外殼透過 API / 依賴注入所傳入的絕對時間基準；未提供時才退回讀取執行環境的 `new Date()`。引擎不實作任何 SSR 偵測或 Hydration 延遲補償。
- **理由**：Hydration 錯誤不可容忍（淘汰候選選項 A 的容忍短暫跳動），刻意延遲渲染會導致畫面閃爍（淘汰候選選項 B）。此設計維持引擎 Zero Opinion 的純潔性，同時給予外殼絕對控制權，兼顧「即插即用」的便利性與嚴苛 SSR 企業需求的架構逃生口。
- **替代方案（拒絕）**：選項 A「本地優先、允許短暫過渡」——拒絕原因：Hydration 跳動不可接受；選項 B「絕對一致、禁止跳動」——拒絕原因：延遲渲染會造成畫面閃爍。
- **註記**：此決策修正了 Q11 原始拍板的「Fallback Priority」規則（原規則未區分外部注入基準與環境時間的優先順序），已於 §9 更新為最終版本。

### Decision 5: Disabled Dates 判斷邏輯採「統一匹配」原則（AI 提案・使用者拍板延伸，T2）

- **決策**：禁用日期判斷必須同時支援單日、日期陣列、日期區間、以及自訂條件函式四種輸入形式（見 §3 R4）。
- **理由**：能提供極致的開發者體驗——無論是簡單的「週末不可選」還是複雜的「某幾個特定區間不可選」，外殼都能用最直覺的格式傳給引擎。
- **註記**：具體的統一型別命名與 API 綁定方式（如 `Matcher` 型別、`@Input() disabled`）屬技術實作細節，留待 PRD 階段定義，不寫入憲法。

### Decision 6: 跨月焦點轉移採「自動翻頁 + 落於邏輯日」（AI 提案・使用者拍板延伸，T2）

- **決策**：焦點走到視圖邊界並持續往外移動時，自動觸發翻頁，焦點落在新視圖對應的邏輯日期（即使該日被標記為禁用）（見 §4）。
- **理由**：最符合無障礙標準（WAI-ARIA），螢幕閱讀器能正確報讀日期與其禁用狀態，且不會造成視障使用者的空間迷向。

### Decision 7: 在地化承諾採「完全外部注入」原則（AI 提案・使用者拍板延伸，T2）

- **決策**：引擎不內建任何語言/地區的曆法慣例，一週起始日、月份/星期標籤等在地化規則完全由外部注入決定（見 §5 I4）。
- **理由**：核心演算法已依賴外部日期運算能力，直接注入語系設定是最純粹的做法，完美解決「一週第一天是星期幾」的問題，也符合元件隨插即用、不依賴全域設定的解耦精神。
- **註記**：具體注入機制（`@Input() locale` 綁定、語系物件型別）屬技術實作細節，留待 PRD 階段定義，不寫入憲法。

### Decision 8: 多月網格輸出納入服務範圍，年 / 十年檢視排除（AI 提案・使用者拍板延伸，T2）

> **⚠️ 2026-07-15 更新**：本決策「年份/十年層級高階曆法檢視排除」部分已被 **Decision 12** 推翻（Month-picker/Year-picker/Quarter-picker 重新拍板納入服務範圍）。「多月並排網格輸出納入服務範圍」部分未受影響，仍然成立。原文保留供歷史追溯，見 Decision 12 完整 rationale。

- **決策**：多月並排網格輸出在服務範圍內；年份 / 十年層級高階曆法檢視不在服務範圍內（見 §1 Out of Scope）。
- **理由**：多月並排在 Range 模式中是絕對的剛需（例如機票、飯店預訂場景），對 Headless 引擎而言多算一個月的陣列成本極低；年份/十年檢視會引入另一套完全不同的狀態機，留在未來版本再做最穩妥。
- **註記**：「多算幾個月的網格陣列」與「年/十年檢視另一套狀態機」是本引擎服務範圍的業務邊界，已寫入 §1；但「哪個版本交付」屬於 PRD Milestones/Phase 規劃範疇，不寫入憲法。

### Decision 9: 兩層終局願景——Headless Engine 與 Composed Widget 分層產出（AI 提案・使用者拍板，T2 + 使用者親口理由，T1）

- **決策**：本產品最終將產出兩層獨立產出物：
  1. **Headless Engine 層**（現狀，見 §1-§8 既有規則）——供上層開發者（如 sanring/ui）比照 shadcn/vue 消費 headless primitive 的模式，自行組裝出風格化的 DatePicker。
  2. **Composed Widget 層**（新增，定義見 §6 Glossary「Composed Widget」）——比照 vue3-datepicker，開箱即用、含 input + popover/overlay + 預設可覆寫樣式，可被獨立安裝直接使用的產出物。

  Composed Widget 層在架構上屬於 R1「引擎與外殼嚴格解耦」定義的「應用層」的一種官方實作，只是恰好由同一團隊以獨立套件/子路徑發布；不因此取得任何存取 engine 未公開內部 API 的特權，一律只能透過 engine 對外公開的 public API 消費（見新增 R5，§3）。Composed Widget 層允許內建預設樣式與預設格式化，但每一條預設值都必須可被外部 100% 覆寫（見新增 I5，§5）；§9 Zero Opinion 不變量的適用範圍維持僅限 engine 本體，不因 Composed Widget 層存在而放寬或收緊。

- **理由**（使用者原話，T1，回應「Composed 層是否可以碰 engine 內部 API」的訪談提問）：
  > 選項 2（Composed 層可以走內部 API 後門）我會直接建議排除。這條路線的風險在於：一旦「官方參考實作」被允許碰 engine 尚未公開的內部 API，engine 的 public API 邊界就名存實亡——之後 engine 想重構內部實作，會發現「內部」早就被 Composed 層依賴死了，動一下就炸。這正是 R1 當初想避免的「被鎖死、只能重造輪子」問題，只是這次鎖死的是你自己的團隊。而且這也會製造雙重標準：外部消費者被要求走 public API，你自己的官方實作卻走後門，這對第三方消費者觀感也不好（「連官方都要走後門才能用得順」暗示 public API 設計本身有缺陷）。選項 1 和選項 3 的實質結論一致：Composed 層沒有特權，一律走 public API。差別只在於「這條規矩放哪」——選項 1 把它埋進 Decision 9 的附帶說明句，選項 3 把它升格成 §3 的正式 Rule（R5）。我傾向選項 3，因為這條規矩的殺傷力不小：實務上「反正是自己團隊，兩邊都是我寫的」這種心態非常容易誘使工程師偷懶直接 import engine 的私有實作抄捷徑，尤其 Composed 跟 engine 大概率會放在同一個 monorepo/repo 裡，物理上根本沒有邊界擋著。埋在 Decision 的說明文字裡容易被略過，升格成一條明確、可引用、可在 code review 直接拿出來擋人的 Rule（像 R1-R4 那樣），執行力道差很多。

- **替代方案（拒絕）**：
  - 選項「Composed 層享有特權，可直接存取 engine 內部未公開 API」——拒絕原因：會架空 R1 的 public API 邊界，製造「自己團隊可以走後門」的雙重標準，且未來 engine 重構將被 Composed 層的隱性依賴綁死。
  - 選項「兩層願景不寫進憲法，留給 PRD/Roadmap」——拒絕原因：使用者判斷這是會約束 engine public API 邊界、影響 R1 詮釋方式的業務規則，非純交付形態問題。
  - 選項「§1 業務目的段落直接改寫，納入兩層敘述」——拒絕原因：使用者選擇維持 §1 業務目的現狀不動，只在 §7 新增 Decision，避免既有業務目的段落被覆蓋/稀釋。
  - 選項「Composed 層預設樣式/格式化視為 §9 Zero Opinion 的例外」——拒絕原因：使用者選擇不把 Composed 層當作既有不變量的例外個案處理，而是新增一條獨立不變量（I5），讓 §9 Zero Opinion 維持「僅約束 engine 本體」的單純語意。

- **註記**：具體套件拆分方式（NPM package 命名、monorepo 結構、popover library 選型等）屬技術實作細節，留待 PRD 階段定義，不寫入憲法。「standalone 模式」一詞經訪談確認不需要獨立收進 §6 Glossary（使用者判斷其為一般形容詞，非需正式定義的業務術語）。

### Decision 10: Composed Widget 雙消費模式承諾——npm 黑盒安裝 + 所有權轉移複製（AI 提案・使用者拍板延伸，T2 + 使用者親口理由，T1，見 §7 Decision 9 延伸）

- **決策**：Composed Widget 層必須同時支援兩種消費模式：
  1. **npm 黑盒安裝模式**（比照 vue3-datepicker）：使用者直接 `npm install` 官方套件，當作黑盒消費，滿足開箱即用的便利性。
  2. **所有權轉移複製模式**（借用 shadcn CLI 的消費模式當比喻，非字面上與 Vue 生態系 shadcn/vue 互通——Angular 套件無法被 Vue 生態系直接消費；目標讀者是 Angular 生態系，含 sanring-ui）：使用者可透過工具將 Composed Widget 原始碼複製進自己的專案，程式碼所有權完全轉移給使用者，使用者可任意修改。

  兩種模式不是各自獨立的兩個決定，而是同一個核心承諾——「不能讓使用者被鎖死、必須保有完全掌控的退路」——在 Composed 層的兩種具體實現。

- **理由**（使用者原話，T1）：
  > 兩種消費模式不是各自獨立的兩個決定，而是同一個核心承諾——「不能讓使用者被鎖死、必須保有完全掌控的退路」——在 Composed 層的兩種具體實現。黑盒安裝（npm install）滿足「開箱即用」的方便性，這是 Composed Widget 存在的初衷（對標 vue3-datepicker）；但如果只提供黑盒模式，使用者一旦遇到黑盒沒開放的客製化需求，就會被迫放棄整個套件、重造輪子——這正是當初 R1「引擎與外殼嚴格解耦」想避免的問題，只是換了個位置在 Composed 層重演。所以必須同時保留複製所有權轉移模式（比照 shadcn CLI），讓使用者在需要深度客製化時，隨時能拿到完整原始碼、自己接手維護。兩者互補、缺一不可：拿掉黑盒模式會失去「開箱即用」的目標；拿掉複製模式則會讓 Composed 層違背整個產品「不鎖死使用者」的核心精神（呼應已拍板的「100% 可覆寫」不變量）。

- **R5 在複製模式下的適用範圍**（使用者拍板，T2）：R5「Composed Widget 只能透過 engine public API 消費」約束的是**官方發布的那一份原始碼本身**——即官方發布出去的 Composed Widget 程式碼，不能 import engine 未公開的內部實作。使用者複製走之後如何修改，屬於使用者自己的自由，不在憲法管轄範圍內。

- **註記**：具體 CLI 工具實作、npm 套件與複製模式各自的命名/發佈機制，屬技術實作細節，留待 PRD 階段定義，不寫入憲法。

### Decision 11: Multi-dates Selection 核心業務規則拍板（AI 提案・使用者拍板，T2）

- **決策**：
  1. **Toggle 行為**：Multi 模式下點擊已選中日期永遠觸發移除，不受 `allowDeselect` 開關控制（該開關僅適用於 Single 模式）。
  2. **數量上限**：Multi 選取集合無上限。
  3. **不變量**：新增 I6（Set Uniqueness，見 §5）；I2、I3 在 Multi 模式下原樣成立，不變動。
  4. **`clearSelection()` 語意**：維持「清空整個集合」；「移除集合中某一項」是業務上必須存在的能力，但其方法命名/簽章屬於 API 設計的技術細節，不寫入憲法。
  5. **模式切換重置**：切換選取模式進入或離開 Multi 模式時，比照現有 Single/Range 行為，一律重置所有選取狀態。

- **理由**：
  - Toggle 行為與 `allowDeselect` 脫鉤：使用者選擇讓 Multi 模式的 toggle 語意內建於模式定義本身，不與 Single 模式共用開關，避免語意混淆，也不需要新增額外設定面。
  - 無上限：使用者選擇不對集合大小設限，避免額外的拒絕/擠出規則造成不必要的業務複雜度。
  - Set Uniqueness 新不變量：因無數量上限，使用者判斷仍需要一條不變量保證集合語意（無重複）；但因選擇無上限，明確排除任何跟「上限」相關的不變量。
  - `clearSelection()` 語意不變 + 移除單一項留給 PRD：使用者判斷「移除單一項」屬於 API 設計的技術細節，不影響業務語意本身，不需要拉高到憲法層級另立規則。
  - 模式切換重置：使用者選擇維持與既有 Single/Range 模式一致的行為，避免因為新模式引入不一致的例外規則。

- **替代方案（拒絕）**：
  - Toggle 行為選項「沿用 `allowDeselect` 開關」——拒絕，使用者選擇讓 Multi 模式獨立於該開關。
  - Toggle 行為選項「新增獨立開關 `allowDeselectInMulti`」——拒絕，使用者選擇更簡單的「永遠可移除」語意。
  - 數量上限選項「有上限，達上限後拒絕新選取」／「有上限，達上限後 FIFO 自動擠出最早選取」——皆拒絕，使用者選擇無上限。
  - `clearSelection()` 語意選項「升格為憲法層級明確定義的獨立業務動作」——拒絕，使用者判斷這只是 API 命名細節。
  - `clearSelection()` 語意選項「移除單一項不是必要業務需求」——拒絕，使用者仍認為業務上需要這個能力存在，只是命名/簽章不進憲法。
  - 模式切換選項「嘗試保留可轉換資料（如 single→multi 時把原選取值放進新集合）」——拒絕，使用者選擇維持既有「一律重置」的一致行為。

### Decision 12: Supersede Decision 8——開放 Month-picker / Year-picker / Quarter-picker（AI 提案・使用者拍板，T2，2026-07-15 delta）

- **決策**：
  1. **推翻 Decision 8 的永久排除判斷**：Decision 8 對「年份/十年層級高階曆法檢視」的永久排除不再成立，理由是市場對標情境變了（現在要正面對標 vue3-datepicker 的完整功能集，Decision 8 拍板當下未以此為比較基準）**且**原始工程量評估過於悲觀（Decision 8 原文稱「會引入另一套完全不同的狀態機」，但實際盤點後月/年/季網格的狀態機與現有日網格結構相似，工程量與 Multi-dates 同等級）。
  2. **§1 業務目的擴大服務範圍**：新增一句說明服務範圍涵蓋任意時間粒度選取（日/月/季/年），不逐字重寫既有段落（見 §1）。
  3. **新增 R6**：網格尺寸依粒度而定（月=12格、季=4格、年=N格由消費端決定），R3「42天網格」保留但加註僅適用於日粒度（見 §3）。
  4. **共用單一狀態機**：Month/Year/Quarter 三項功能不各自訂立獨立規則，共用與日粒度相同的 Single/Range/Multi 選取語意，只是選取值單位換成月/季/年（見 §4 粒度選取）。
  5. **新增季度起始月可注入參數**：比照 `weekStartsOn`（I4），新增一個可注入參數讓消費端指定季度從哪個月開始，引擎不內建任何季度劃分慣例（見 §4 粒度選取）。
  6. **架構決策留待 PRD**：新粒度是否透過同一個 `CalendarEngine` 擴充 `selectionGranularity` 參數實現，或需要獨立 Injectable/子類——包括 I1-I4/I6 是否需要重新表述為「對任意粒度都成立」——屬於技術架構決策，憲法只表達業務意圖「新粒度必須與既有不變量相容」，具體實現方式不寫入憲法。
  7. **Decision 8 原文處理**：保留 Decision 8 原文供歷史追溯，不刪除、不改寫；本 Decision 12 於文中明確標注取代了 Decision 8 的哪個部分（見上方 Decision 8 段落開頭的更新註記）。frontmatter `supersedes:` 欄位維持不動——該欄位語意是「整份憲法檔案被另一份取代」（cross-file），不適用於「同檔案內單條 Decision 被部分取代」的情境，本次採用「新 Decision 文中注明取代範圍」的方式處理，不誤用該欄位。

- **理由**：
  - 永久排除判斷不成立：使用者判斷 Decision 8 當初「留在未來版本再做最穩妥」這句話被定調為永久排除而非延後，但現在業務目標明確要對標 vue3-datepicker 完整功能集，這是決策情境本身的變化；同時原始「另一套完全不同的狀態機」的工程量評估，經重新盤點後發現言過其實，兩個理由共同支撐「不成立」的判斷。
  - §1 只新增說明句：使用者選擇不重寫既有業務目的段落，避免稀釋既有內容，僅新增一句話反映服務範圍擴大。
  - R6 而非直接改寫 R3：使用者選擇新增獨立 Rule 而非修改 R3 本文，因為 R3「42天」對日粒度仍然完全成立，不應該被稀釋成模糊的通用敘述；新粒度的網格尺寸規則另立門戶更清楚。
  - 共用單一狀態機：使用者主動指出三項功能「網格大小不同，但選取語意本質相同」，比起拆成三條重複規則，共用一套規則加一個粒度參數更精簡；但使用者也主動補充季度定義有業務歧義（起始月不同慣例），需要額外一個可注入參數處理，不能簡單套用「純粹只是網格大小不同」的假設。
  - 架構決策留待 PRD：使用者判斷「同一 CalendarEngine 擴充參數」vs「獨立 Injectable」是技術實作選擇，不是業務規則，憲法不需要越俎代庖拍板技術架構。
  - Decision 8 原文保留：使用者選擇維持歷史記錄可追溯，而非抹除既有決策軌跡；同時確認 frontmatter `supersedes:` 欄位的既有語意（cross-file）不適用於本次同檔案內的部分取代情境，避免誤用欄位語意。

- **替代方案（拒絕）**：
  - 「Decision 8 不成立」原因選項「只因為業務 owner 想做」——拒絕，使用者要求具體理由而非同義反覆，最終選擇市場情境+工程量評估雙重理由。
  - §1 選項「直接改寫服務對象/核心問題描述段落」——拒絕，使用者選擇只新增說明句，不動既有段落。
  - §1 選項「不改 §1，只改 Out of Scope 清單」——拒絕，使用者判斷這是服務範圍的擴大，值得在業務目的層級留下說明，而不只是清單增減。
  - R3/R6 選項「直接修改 R3 本文成通用敘述」——拒絕，使用者選擇新增獨立 R6，保留 R3 對日粒度的明確性。
  - 狀態機選項「三項功能各自訂立獨立規則」——拒絕，使用者選擇共用單一通用狀態機，但額外補充季度起始月參數處理業務歧義。
  - 選取模式選項「新粒度只有單選一種模式，不支援 Range/Multi」——拒絕，使用者選擇三種模式對所有粒度一體適用，與日粒度共用同一套 `selectionMode` 語意。
  - 架構選項「憲法直接拍板單一 Engine 擴充參數 vs 獨立子類」——拒絕，使用者選擇把此技術架構問題留給 PRD 階段，憲法只表達業務意圖。
  - Decision 8 處理選項「直接修改/刪除 Decision 8 被推翻的部分」——拒絕，使用者選擇保留原文、新 Decision 注明取代範圍，維持歷史可追溯性。
  - Glossary 選項「新增 selectionGranularity 等新粒度術語」——拒絕（本次不寫入），使用者選擇留到 PRD 階段再定義正式術語，憲法層級不需要。

- **註記**：具體型別命名（如 `selectionGranularity`、月/季/年網格的 Cell 型別命名）、CalendarEngine 架構（單一擴充 vs 獨立子類）、I1-I4/I6 不變量在新粒度下的具體型別層級表述方式，皆屬技術實作細節，留待 PRD 階段定義，不寫入憲法。

### Decision 13: 程式化寫值須與使用者互動路徑同規則（AI 提案・使用者拍板，T2，2026-07-16 delta）

- **決策**：
  1. 程式化寫值（如外部直接設定選取值）命中 Disabled 規則時，一律靜默拒絕、不寫入，選取值維持原狀——與使用者互動路徑（如點擊網格細胞）命中 Disabled 規則時的行為完全一致。
  2. 程式化寫值必須通過與使用者互動路徑相同的 §4 狀態機合法轉換檢查，不允許繞過狀態機直接灌值。
  3. I2（`Selected ∩ Disabled = Ø`）對此路徑同樣是全域恆等式，不因寫值來源不同而放寬或例外（見 §5 I2 更新註記）。
  4. 新增 R7（見 §3）將此規則升格為正式 Rule。

- **理由**：
  - 命中 Disabled 靜默拒絕：使用者選擇讓程式化寫值與既有 `selectDate()` 的既定行為完全對稱，不引入第二套「特權寫值」邏輯，避免同一個業務語意（選取合法性）在不同觸發來源下產生不一致行為，造成消費端難以預期的 bug。
  - 通過相同狀態機檢查：使用者選擇讓觸發來源（程式呼叫 vs 使用者點擊）僅影響「誰觸發」，不影響「合法性怎麼判斷」，避免兩條路徑分裂維護。
  - I2 全域恆等式不放寬：使用者選擇維持 I2 原有「在任何系統穩定狀態下」的全域語意，不因為程式化寫值是「外部權威灌值」就開特例；若消費端真的需要載入一筆「不符合目前 Disabled 規則」的舊資料，那屬於不合法狀態，應由消費端自行先解決規則衝突（例如先呼叫 `setDisabled()` 移除衝突規則），而非讓 engine 破例接受。

- **替代方案（拒絕）**：
  - 命中 Disabled 選項「允許寫入但同時清空該筆 Disabled 規則」（比照 M2 `setDisabled()` 反向清空選取的既有慣例）——拒絕，使用者選擇更簡單、行為更一致的「靜默拒絕」，不引入「新值優先、舊規則讓步」的反向邏輯。
  - 命中 Disabled 選項「拋出錯誤」——拒絕，使用者選擇與既有 `selectDate()` 命中 disabled 時的靜默 no-op 行為一致，不無故產生新的錯誤處理路徑。
  - 狀態機檢查選項「允許繞過合法轉換檢查（外部權威灌值）」——拒絕，使用者選擇統一路徑，不開特權後門。
  - 狀態機檢查選項「視情境而定（初始化 vs 執行期間分開處理）」——拒絕，使用者選擇單一規則，不增加額外的情境分岔複雜度。
  - I2 適用範圍選項「只約束使用者互動路徑，程式化寫值不受拘束」——拒絕，使用者選擇維持 I2 全域恆等式語意不變。

- **註記**：`setSelectedDate()`/`setSelectedRange()` 等具體方法命名/簽章屬於技術實作細節，留待 PRD 階段定義，不寫入憲法。

### Decision 14: Range 選取新增可注入天數上下限限制（AI 提案・使用者拍板，T2，2026-07-16 delta）

- **決策**：
  1. 新增獨立 R8（見 §3）：Range 選取支援可注入的天數上下限限制，不透過 Disabled Dates 機制的組合表達。
  2. 此參數比照 I4 `weekStartsOn` 的 Zero-default 精神，預設無限制，需消費端明確注入才生效。
  3. 使用者於 Draft 狀態選擇超出限制的終點時，該次選取一律被拒絕、終點不提交，Draft 維持在原有起點（見 §4 Range Selection 新增備註）。

- **理由**：
  - 開獨立新 Rule 而非套用 Disabled Dates 機制：使用者判斷天數限制是「區間長度合法性」，跟 Disabled matcher 的「單一日期是否可選」屬於不同語意層級——Disabled matcher 是 per-date 的靜態判斷，天數限制需要知道 Draft 起點才能動態計算，硬塞進 disabled matcher 的介面定義會很牽強，也會混淆 R4 既有定義的邊界。
  - 預設無限制：使用者選擇延續 §9 Zero Opinion 哲學——引擎不擁有自己的業務邊界意志，未注入時視同無限制，由外殼決定是否需要此限制。
  - 拒絕終點提交：使用者選擇讓超限行為與命中 Disabled 規則時的拒絕邏輯一致（呼應 Decision 13 的一致性原則），不引入「自動 clamp」或「視為新起點」等額外行為模式，避免消費端需要處理更多分岔情境。

- **替代方案（拒絕）**：
  - Rule 歸屬選項「用 Disabled Dates 機制的組合表達（動態計算超出範圍的日期皆算 disabled）」——拒絕，使用者判斷語意層級不同，硬套用會牽強。
  - 預設值選項「強制注入（比照 `CALENDAR_LOCALE`）」——拒絕，使用者選擇不強制，多數消費場景不需要此限制，強制注入會增加無謂的整合門檻。
  - 超限行為選項「自動 clamp 到上限對應的日期」——拒絕，使用者選擇更簡單、與既有 Disabled 拒絕邏輯一致的「拒絕提交」，不引入自動修正行為。
  - 超限行為選項「視為新的起點，重新開始 Draft」——拒絕，使用者選擇維持原有起點不變，避免使用者的原始選擇意圖被靜默丟棄。

- **註記**：此參數的具體命名（如 `minRangeDays`/`maxRangeDays`）、注入機制（Signal input vs setter 方法）屬於技術實作細節，留待 PRD 階段定義，不寫入憲法。

### Decision 15: 新增時/分（Time-of-Day）作為附加於日期選取之上的複合維度（AI 提案・使用者拍板，T2 + 使用者親口理由，T1，2026-07-22 delta）

- **決策**：
  1. **定位為複合維度，非新粒度**：時/分是附加在日期選取之上的第二軸，不是 `Granularity` 的新成員——使用者先完成日期選取（日粒度），再對已選定的 `selectedDate` 補上時/分，兩者合成一個完整 `Date`（見 §1、§7 Decision 12 對照）。
  2. **預設值**：時/分調整前，`selectedDate` 的時間分量預設為 `00:00:00`。
  3. **Draft/Confirm 機制**：時/分調整先寫入獨立的時間 Draft，只有明確 confirm 後才提交、覆寫 `selectedDate` 的時間分量；未 confirm 前中止，比照 §4 Range Selection、§7 Decision 3 既有精神，時間 Draft 一律作廢，回到中止前的 committed 舊值（見新增 §4 時間調整）。
  4. **獨立合法轉換**：時/分調整是獨立於 `selectDate()` 之外的合法狀態轉換，不等同重新觸發一次日期選取。
  5. **獨立 guard hook**：時/分擁有自己獨立的禁用判斷（guard hook），與日期層級的 Disabled Dates 機制（R4）平行、互不合併；engine 不在此 guard hook 內建任何商業規則（例如「不能選過去時段」），比照 §9 Zero Opinion 精神完全委派給外殼。guard hook 命中時，比照 I2/R7/Decision 13 既有一致性原則，一律靜默拒絕、時間 Draft 不變。
  6. **模式適用範圍**：Single/Range/Multi 三種選取模式一體適用；Range 模式起訖點的時/分各自獨立管理；Multi 模式選取集合中每一筆日期各自獨立擁有自己的時/分，不共用。
  7. **共用時間不進 engine core**：「多筆選取共用同一時/分」（例如 Multi 模式批次套用同一時段）不屬於 engine 職責，委派給上層應用自行實作批次邏輯（呼應 R1）。
  8. **追加業務要求**（使用者親口列出）：
     - 時/分調整介面須提供與既有日期網格對等的無障礙/鍵盤操作保證，不因為是新軸線而降低無障礙水準。
     - 時/分的顆粒度精度須可配置（例如僅到小時、或到小時+分鐘），engine 不得寫死單一精度層級。
     - 時/分同樣不做任何時區猜測或 UTC 強制轉換，比照 §1 既有「跨時區動態換算不在服務範圍內」原則延伸適用。
  9. **新增 R9**（見 §3）將本決策核心規則升格為正式 Rule。

- **理由**（使用者原話，T1，回應本輪對話中「engine 是否該補上時/分」的訪談提問）：
  > sanring/ui 是憲法 §1 點名的服務對象本人，不是假設性的第二消費者，這個需求現在就存在，不是預先設計。

  補充脈絡：本輪訪談前段一度把「Composed Widget 層」（`@sanring/date-picker-widget`，服務於 sanring-ui 之外的獨立消費者，見 §7 Decision 9）與 sanring-ui 本身（憲法 §1 開宗明義點名的服務對象，透過 headless primitive 直接消費 engine 組裝自己的 DatePicker/Calendar）混為一談，AI 一度誤判時/分需求屬於「沒有具體消費者的預先設計」。使用者澄清後，時/分需求的實際消費端確認是 sanring-ui 本身——這是憲法從一開始就承諾服務的既有對象（呼應 §1「這個領域服務的對象」原文），不是需要額外驗證的假設性未來需求，因此判斷理由與 Decision 12（比照 vue3-datepicker 完整功能集）性質相通：目標消費者的真實需求變化支撐服務範圍擴大。

- **替代方案（拒絕）**：
  - 選項「時/分作為 `Granularity` 的新成員（獨立粒度，比照 day/month/quarter/year）」——拒絕，使用者選擇複合維度模式，日期與時/分是分開但可組合的兩軸，不是取代或並列日期粒度的第五種選項。
  - 選項「時/分共用日期層級既有的 Disabled Dates guard」——拒絕，使用者選擇時/分擁有獨立 guard hook，與 R4 機制平行存在，不合併判斷邏輯。
  - 選項「時/分中止行為與日期 Draft 不同（例如保留未確認的草稿供下次接續）」——拒絕，使用者選擇比照既有 Decision 3 Range Draft 精神，未 confirm 一律作廢回溯舊值，維持行為一致性、避免幽靈草稿。
  - 選項「Range/Multi 模式下時/分共用單一值」——拒絕，使用者選擇 Range 起訖點各自獨立、Multi 集合中每筆各自獨立；「共用」邏輯留給上層批次功能自行實作，不進 engine core。
  - 選項「時/分放 Composed Widget 層而非 engine」（本輪訪談前段的初始方向）——拒絕，使用者澄清實際消費端是 sanring-ui 本身，需要 engine 層提供可重用的狀態機，Widget 層路徑無法滿足「多個 headless 組件重用同一套時/分邏輯」的需求。

- **註記**：Draft/Confirm 機制與 guard hook 的具體型別命名、precision granularity 參數形狀（enum vs numeric step）、engine 架構落地方式（併入既有 `CalendarEngine`/`GranularityPickerEngine` 或獨立模組，比照 Decision 12 `GranularityPickerEngine` 先例）、時/分是否新增 Glossary 正式術語——皆屬技術實作細節，留待 PRD/ADR 階段定義，不寫入憲法（比照 Decision 12 先例，本次不新增 Glossary 術語）。

### Decision 16: 日粒度補齊打字型日期欄位所需能力——文字格式化／解析 helper 與 opt-in min/max 邊界（使用者拍板，T1，2026-12-07 delta）

- **決策**：
  1. **文字格式化／解析 helper**：套件提供獨立純函式 `formatDateText(date, pattern = 'yyyy/MM/dd')` 與 `parseDateText(text, pattern, { min?, max?, disabled? })`，回傳 `{ date, error: null | 'invalid' | 'min' | 'max' | 'disabled' }`。只支援數字型 token（`yyyy`、`MM`、`M`、`dd`、`d`），其他字元為字面分隔符；拒絕不存在的日期（如 2026/02/30）；無 DOM 依賴。
  2. **引擎本體不變**：`CalendarEngine` 的輸入輸出仍只認 `Date`；helper 不被引擎內部呼叫，消費端自行選用（opt-in）。
  3. **opt-in min/max**：`CalendarEngine.setMinDate()`／`setMaxDate()`（含頭尾、日粒度）；未設定時行為與先前完全相同（零立場）。範圍外日期 `isDisabled = true`，與 Disabled Dates matcher OR 合併；既有選取落在範圍外即清除（I2）；鍵盤焦點夾在邊界內；新增 `minDate`／`maxDate`／`canGoPrevMonth`／`canGoNextMonth` 狀態、`setFocusedDate()`，以及純函式 `isWithinBounds()`／`clampToBounds()`。
  4. **語系預設**：提供 `CALENDAR_LOCALE_ZH_HANT_TW`、`CALENDAR_LOCALE_EN`、`calendarLocaleFor(tag)`（不認得的語系回傳 `null`）與 `withWeekStartsOn()`，皆為 opt-in 常數；`CALENDAR_LOCALE` token 仍然沒有預設值，I4／Decision 7「完全外部注入」原則不變。
  5. 月／季／年粒度與時/分（Decision 12、15）的行為與 API 不受影響。

- **理由**（使用者決策，T1，2026-12-07）：
  > 到 sanring-ui 上游補日粒度與輸入框後再換。

  補充脈絡：sanring-ui 的服務對象（§1 點名）需要可打字的 docked 日期輸入框（`sanring-date-field`）。若字串解析與邊界判斷各自散落在每個消費端，會重複實作且難以保證與引擎 Disabled 判斷一致（R7／Decision 13 一致性精神）；集中在上游以 opt-in 形式提供，既不改變引擎「只認 `Date`」的核心契約，也不讓引擎擁有自己的邊界意志。

- **替代方案（拒絕）**：
  - 選項「維持原 §1／§9，由每個消費端自行處理字串與 min/max」——拒絕，理由同上：重複實作、與 Disabled 判斷不一致的風險。
  - 選項「引擎直接接受字串輸入／輸出」——拒絕，引擎契約仍只認 `Date`，字串處理以獨立 helper 提供。

- **註記**：具體型別與 API 表見 README 與 `.changeset/calendar-day-field-helpers.md`；本決策對應 `@sanring/date-picker-core` 0.6.0（minor，向下相容）。

## 8. 取消 / 沖銷 / 退回的規矩 (Reversal Semantics)

- **清空選取（Clear Selection）**：屬於完全合法的業務事件。系統必須允許使用者（或外部 API）觸發清空指令，這會將 `selectedDate` 重置為 `null` 或未選取狀態。**核心約束**：清空選取絕對不能連帶重置 `viewDate`（即日曆畫面不能因為清空而擅自跳回預設月份或今天）。
- **Range 模式的中止（Escape / Click Outside）**：整組草稿（Draft）作廢，回溯到中止前的 `selectedRange` 舊值（完全不變）。完整狀態機與拍板理由見 §4 Range Selection、§7 Decision 3。

## 9. 時間 / 期間 / 截止規矩 (Temporal Rules)

- **「今天」的判定優先順序（AI 提案・使用者拍板，T2，修正自 Q11 原始 Fallback Priority 規則，見 §7 Decision 4）**：
  - 系統對「今天」的認定，最高優先級為外殼透過 API / 依賴注入（Injection Token）所傳入的絕對時間基準。引擎將 100% 信任此基準來渲染「今天」的視覺標記。
  - 後備機制：只有在外殼未明確提供此基準時，引擎才會退而求其次，讀取當前執行環境的 `new Date()` 作為「今天」。
  - 引擎邊界（免責聲明）：引擎內部絕對不實作任何 SSR 偵測或 Hydration 延遲補償機制。解決伺服器與客戶端時區不一致的職責，完全歸屬於呼叫端（應用程式開發者）。
- **預設邊界的「零立場」（Zero Opinion）**：本引擎內建零業務立場。預設情況下，時間軸是無限的，沒有「不能選取過去」或「不能選取週末」的內建規則。系統將所有的時效性判斷與邊界限制（如 `minDate`、`maxDate`）100% 委派給外殼透過 Disabled Dates API 來決定。引擎只負責執行「判斷該日期是否落在傳入的禁用規則中」，不擁有自己的時間邊界意志。
  > **⚠️ 2026-12-07 更新（見 §7 Decision 16）**：本條**部分修訂**。「零立場」仍成立——預設沒有任何邊界、沒有「不能選過去」等內建規則；但 `minDate`／`maxDate` 不再「100% 只能」透過 Disabled Dates API 表達：`CalendarEngine` 新增 **opt-in** 的 `setMinDate()`／`setMaxDate()`（含頭尾、日粒度），由外殼明確傳入才生效。範圍外的日期 `isDisabled = true`，與 Disabled Dates matcher 以 OR 合併（R4 統一匹配精神不變）；既有選取落在範圍外會被清除（I2）；鍵盤焦點停在邊界；並提供 `minDate`／`maxDate`／`canGoPrevMonth`／`canGoNextMonth` 狀態與純函式 `isWithinBounds()`／`clampToBounds()`。邊界的值仍 100% 由外殼決定，引擎不擁有自己的邊界意志。原文保留供歷史追溯，**現況以 Decision 16 為準**。
- **時/分同樣不做時區猜測（AI 提案・使用者拍板，T2，見 §7 Decision 15，2026-07-22 delta）**：時/分調整的輸出值比照日期分量的本地時區信任原則（見 §1 跨時區動態換算排除項）——不做任何時區猜測或 UTC 強制轉換，永遠信任傳入 `Date` 物件所帶有的本地系統時區。

## 10. 開放問題 (Open Questions)

本輪訪談的 6 條 TODO 已全數拍板完成，無剩餘未決業務規則。

> ✅ 已拍板解決：
> - Range Selection 中斷策略 → §4 / §7 Decision 3 / §8
> - SSR/Hydration「今天」時區衝突 → §7 Decision 4 / §9
> - Disabled Dates 判斷邏輯 → §3 R4 / §7 Decision 5
> - 跨月焦點轉移 (A11y) → §4 / §7 Decision 6
> - 在地化 (i18n) 承諾 → §5 I4 / §7 Decision 7
> - 多月聯動與高階視圖服務範圍 → §1 Out of Scope / §7 Decision 8
> - 程式化寫值與 Disabled/狀態機的合法性一致性（2026-07-16 delta）→ §3 R7 / §4 程式化寫值 / §7 Decision 13
> - Range 天數上下限限制（2026-07-16 delta）→ §3 R8 / §4 Range Selection / §7 Decision 14
> - 時/分（Time-of-Day）作為複合維度、Draft/Confirm 機制、獨立 guard hook（2026-07-22 delta）→ §1 / §3 R9 / §4 時間調整 / §7 Decision 15 / §9
> - 日粒度文字格式化／解析 helper、opt-in min/max 邊界（2026-12-07 delta）→ §1 / §7 Decision 16 / §9
>
> 若後續實作或 PRD 階段浮現新的業務規則問題，回來這個章節新增 TODO。

---

## 寫完後該做什麼

1. 業務 owner 審查文末「訪談紀錄審查清單」
2. 補答 §10 Open Questions（若有時間）
3. frontmatter `status` 由業務 owner 親自拍板改成 `active`
4. 觸發 `/supervisor:prd date-picker`，讓 supervisor 讀入這份憲法當約束來源，並在 PRD 中收攏本次訪談中明確排除於憲法外的技術棧內容（@sanring/date-picker NPM 套件、Angular Standalone Components + Signals + date-fns）

---

## 訪談紀錄審查清單

### ✅ 使用者親口答案（verbatim, T1）
- §1 業務目的：「打造一個專為 sanring-ui 及其企業專案服務的 Angular Headless 日曆核心引擎…」（Q2 原話）
- §1 Out of Scope：非公曆曆法系統 / 字串解析與格式化 / 跨時區動態換算（Q4 原話）
- §2 領域角色：上層開發者 / 終端使用者 兩條定義（Q5 原話）
- §3 R1-R3：引擎外殼解耦 / 時間零點分離 / 42天網格恆定（Q3 拍板清單原話）
- §4 單一選取狀態機（Q6 原話）
- §5 I1-I3：ViewDate Validity / Selection-Disabled Mutually Exclusive / Grid Size Constancy（Q7 原話）
- §6 術語表 4 條：viewDate / selectedDate / CalendarDay / Headless Engine（Q8 原話）
- §7 Decision 1、Decision 2 rationale（Q9 原話）
- §8 清空選取語意（Q10 原話）
- §9 今天的後備地位 / 預設邊界零立場（Q11 原話）
- §10 TODO 1-4（Q3 拍板清單中的 TODO 項）+ TODO 5-6（使用者主動追加的 SSR/Hydration 時區衝突、多月聯動與高階視圖支援）
- §7 Decision 9 理由段落：使用者針對「Composed 層是否可碰 engine 內部 API」的完整原話論證（拒絕特權後門、拒絕雙重標準、要求升格為正式 Rule R5 的理由）
- §7 Decision 10 理由段落：使用者針對「為何 Composed Widget 需同時支援 npm 黑盒與 shadcn 複製所有權轉移兩種消費模式」的完整原話論證（兩模式同源於「不鎖死使用者」核心承諾，呼應 R1 與 I5）
- §4/§7 Decision 12 季度起始月參數：使用者主動補充「額外在這套通用規則裡加一個像 weekStartsOn 那樣的可注入參數（例如『季度起始月』），專門處理季度定義的歧義，而不是為了這一個小差異就把整套規則拆成三份重複的東西」（原話）
- §1/§7 Decision 15 拍板理由：「sanring/ui 是憲法 §1 點名的服務對象本人，不是假設性的第二消費者，這個需求現在就存在，不是預先設計」（原話，回應時/分需求該放 engine 還是 Widget 的訪談澄清）
- §4/§7 Decision 15 時間調整細節：使用者親口回答「預設時間 00:00:00；寫入機制為 draft 先變、confirm 才 commit；時分有獨立 guard hook、engine 不內建商業規則；`updateTime` 是獨立的合法 transition，不等同重新呼叫 `selectDate()`」（原話）
- §4/§7 Decision 15 模式適用範圍：使用者親口回答「Single/Range/Multi 全部適用；Range 的 start/end 各自獨立；Multi 集合中每個 item 各自獨立；未 confirm 的 time draft 一律作廢、回到 committed 舊值；多筆共用同一時間的批次邏輯不放 engine core，交給上層」（原話）

### ⚠️ AI 改寫成 invariant 形式（內容對應使用者原話）
- 無——使用者本次回答已直接以斷言式（assertive）業務規則格式提供，AI 僅做章節歸位，未改寫用詞。

### 🔷 AI 提案・使用者拍板（propose-and-ratify, T2）
- §4/§7 Decision 3/§8：Range Selection 中斷策略——AI 提出 A（回溯 Discard）/ B（保留草稿）/ C（委派外殼）三個候選 + 推薦 A，使用者明確選擇「選項 A」並補充拍板理由（業務交易完整性、避免幽靈狀態）
- §7 Decision 4/§9：SSR/Hydration「今天」判定優先順序——AI 提出 A（本地優先容忍跳動）/ B（絕對一致禁止跳動）/ C（外部注入基準）三個候選 + 推薦 C，使用者選擇「C 的改良版」並自行補充後備機制（外部基準優先 → 環境 `new Date()` 後備）與引擎邊界免責聲明，同時明確裁決此決策修正 Q11 原始 Fallback Priority 規則
- §7 Decision 9（兩層願景收錄形式）：AI 提出 4 個候選（§1+Decision / 只 Decision / 只 §1 / 不寫入）+ 推薦「§1+Decision」，使用者選擇「只加 §7 新 Decision 9，不動 §1」
- §5 I5（Zero Opinion 與 Composed 層預設值的關係）：AI 提出 4 個候選（Zero Opinion 只約束 engine / Zero Opinion 全域適用 / 新增獨立不變量 / TODO）+ 隱含比較，使用者選擇「新增獨立不變量：有預設但必須 100% 可覆寫」
- §3 R5（Composed 層與 R1 應用層的關係）：AI 提出 4 個候選（理解正確不需特權 / 理解需修正給特權 / 理解大致對但升格為正式 Rule / TODO），使用者選擇「理解大致對，但升格為新 Rule R5」，並附上完整原話論證（見上方 T1 段落）
- §6 Glossary「Composed Widget」：AI 提出 4 個候選（採用 AI 草稿定義 / 自寫定義 / 不列入 / TODO），使用者選擇「採用 AI 草稿定義」原文照收
- §6 Glossary「standalone 模式」：因使用者回答與「Composed Widget」題重複疑似貼錯，AI 主動重新提問確認，使用者最終選擇「不需要單獨列入 Glossary」
- §7 Decision 10（「Composed Widget 雙消費模式」是否寫入憲法）：AI 提出 3 個候選（寫進憲法新 Decision / 只寫進 PRD / 兩邊都寫），使用者選擇「兩邊都寫：憲法寫承諾，PRD 寫實現」
- §7 Decision 10（R5 在 shadcn 複製模式下是否仍適用）：AI 提出 3 個候選（仍成立、需補註說明、TODO），使用者選擇「仍然成立」，並補充理由：R5 約束的是官方發布的原始碼本身，使用者複製走之後如何修改不在憲法管轄範圍
- §4/§7 Decision 11（Multi 模式 toggle 行為）：AI 提出 4 個候選（永遠移除不受 allowDeselect 控制 / 沿用 allowDeselect / 新增獨立開關 / TODO），使用者選擇「永遠觸發移除，不受 allowDeselect 控制」
- §4/§7 Decision 11（Multi 模式數量上限）：AI 提出 4 個候選（無上限 / 有上限拒絕新選取 / 有上限 FIFO 擠出 / TODO），使用者選擇「無上限」
- §5 I6/§7 Decision 11（I2/I3 是否原樣成立、是否需要新不變量）：AI 提出 4 個候選（原樣成立+新增無重複不變量 / 原樣成立不需新不變量 / 使用者自寫其他不變量 / TODO），使用者選擇「I2/I3 原樣成立，且新增『無重複』不變量」
- §4/§7 Decision 11（clearSelection 語意、移除單一項歸屬）：AI 提出 4 個候選（clearSelection 不變+移除單項屬 API 細節 / 升格為憲法層級新業務動作 / 移除單項非必要需求 / TODO），使用者選擇「clearSelection 仍然是清空全部；移除單一項只是 API 命名細節不進憲法」
- §4/§7 Decision 11（setSelectionMode 切換 multi 是否重置）：AI 提出 4 個候選（比照現有一律重置 / 嘗試保留可轉換資料 / 視方向而定 / TODO），使用者選擇「是，比照現有行為——一律重置」
- §7 Decision 12（Decision 8 永久排除判斷是否仍成立）：AI 提出 4 個候選（不成立-市場情境變 / 不成立-工程量評估有誤 / 不成立-兩者皆是 / 自己寫），使用者選擇「不成立：兩者都有」
- §1/§7 Decision 12（§1 業務目的是否重新定義服務範圍）：AI 提出 4 個候選（重寫段落 / 只改 Out of Scope 清單 / 新增一句不改既有段落 / TODO），使用者選擇「新增一句說明，不改既有段落」
- §4/§7 Decision 12（三項功能是否共用同一套狀態機）：AI 提出 2 個候選（共用/各自獨立）+ 使用者主動補充「共用但需加季度起始月可注入參數處理歧義」，超越二選一選項本身
- §3/§7 Decision 12（R3 42天網格如何處理新粒度網格尺寸）：AI 提出 4 個候選（新增 R6 / 只加不變量不拉高 Rule 層級 / 直接改寫 R3 本文 / TODO），使用者選擇「新增 R6，R3 保留並加註僅適用日粒度」
- §7 Decision 12（單一 Engine 擴充 vs 獨立子類）：AI 提出 4 個候選（單一 Engine 擴充 selectionGranularity / 獨立 Injectable / 留待 PRD 階段 / TODO），使用者選擇「留待 PRD 階段，憲法只寫業務意圖」
- §7 Decision 12（Decision 8 原文與 supersedes 欄位處理方式）：AI 提出 3 個候選（保留原文+新 Decision 注明 / 直接修改刪除 / TODO），使用者選擇「保留 Decision 8 原文，新 Decision 文中注明 supersede 部分內容」
- §1/§7 Decision 12（§1 Out of Scope 中 Year/Decade View 排除條文如何改）：AI 提出 3 個候選（移除整條 / 保留但標註已取代 / TODO），使用者選擇「保留但標註已被取代」
- §4/§7 Decision 12（新粒度是否支援 Single/Range/Multi 三種模式）：AI 提出 4 個候選（也支援三模式共用語意 / 新粒度天生只有選一個值 / 自己寫其他情況 / TODO），使用者選擇「也支援 Single/Range/Multi，與日粒度共用同一套 selectionMode 語意」
- §6/§7 Decision 12（新粒度概念是否新增 Glossary）：AI 提出 3 個候選（新增 selectionGranularity 術語 / 不需要留到 PRD / TODO），使用者選擇「不需要新增，留到 PRD 階段定義」
- §7 Decision 12（新 Decision 編號）：AI 提出「Decision 12（順序編號）」與「自訂編號」兩個候選，使用者選擇「Decision 12」
- §3/§4/§7 Decision 13（程式化寫值命中 Disabled 規則時的處理）：AI 提出 3 個候選（靜默拒絕不寫入 / 允許寫入並清空該筆 Disabled 規則 / 拋出錯誤）+ 推薦「靜默拒絕」，使用者選擇推薦選項
- §7 Decision 13（程式化寫值是否走與 selectDate() 相同的狀態機合法轉換檢查）：AI 提出 3 個候選（完全比照 selectDate() / 允許繞過合法轉換檢查 / 視情境而定）+ 推薦「完全比照」，使用者選擇推薦選項
- §5 I2/§7 Decision 13（I2 在程式化寫值路徑下是否同樣是全域恆等式）：AI 提出 2 個候選（是,全域恆等式不放寬 / 否,I2 只約束使用者互動路徑）+ 推薦「是」，使用者選擇推薦選項
- §3/§7 Decision 14（Range 天數限制應開新 Rule 或套用 Disabled Dates 機制）：AI 提出 2 個候選（開獨立新 Rule / 用 Disabled Dates 機制組合表達）+ 推薦「開獨立新 Rule」，使用者選擇推薦選項
- §3/§7 Decision 14（天數限制參數是否強制注入或有預設）：AI 提出 2 個候選（預設無限制,需要才注入 / 強制注入比照 CALENDAR_LOCALE）+ 推薦「預設無限制」，使用者選擇推薦選項
- §4/§7 Decision 14（Draft 狀態下終點超出天數限制時的處理）：AI 提出 3 個候選（拒絕該次選取,終點不提交 / 自動 clamp 到上限對應日期 / 視為新起點重新開始 Draft）+ 推薦「拒絕該次選取」，使用者選擇推薦選項
- §1/§7 Decision 15（時/分在 engine 裡的定位）：AI 提出 3 個候選（獨立粒度，比照 day/month/quarter/year / 複合維度，附加於日期之上 / 兩者都要）+ 未特別推薦，使用者選擇「選項 2：複合維度」
- §3/§4/§7 Decision 15（時/分 guard hook 命中時的拒絕行為）：AI 提出「比照既有 I2/R7/Decision 13 一致性原則，靜默拒絕」作為對照選項，使用者確認採用「靜默拒絕，draft 不變」
- §4/§7 Decision 15（時/分 Draft 中止行為）：AI 提出「是否比照 Decision 3 Range Draft 中止即作廢的既有精神」作為對照問題，使用者確認採用「未 confirm 的 time draft 一律作廢，回到 committed 舊值」

### 🔶 AI 依使用者關鍵字展開為條文（需使用者最終覆核字句，非逐字提案選擇）
- §3 R9/§4/§7 Decision 15「a11y keyboard」：使用者親口列出關鍵字「a11y keyboard」，AI 展開為「時/分調整介面須提供與既有日期網格對等的無障礙/鍵盤操作保證，不因為是新軸線而降低無障礙水準」，具體鍵盤互動對應表留待 PRD 定義
- §3 R9/§4/§7 Decision 15「precision granularity」：使用者親口列出關鍵字「precision granularity」，AI 展開為「顆粒度精度（如僅小時、或小時+分鐘）須可配置，engine 不得寫死單一精度層級」，具體參數形狀（enum vs numeric step）留待 PRD 定義
- §4/§7/§9 Decision 15「timezone no-guessing」：使用者親口列出關鍵字「timezone no-guessing」，AI 展開為「時/分不做任何時區猜測或 UTC 強制轉換，比照 §1 既有跨時區動態換算排除項延伸適用」，並同步加註 §9
- **審查提醒**：以上三條字句由 AI 展開、使用者尚未逐字覆核最終文字，性質介於 T2（有具體關鍵字錨定，非憑空生成）與需要業務 owner 二次確認之間；若展開後的措辭與原意有落差，請直接修改對應段落。

### ✅ 使用者自擬決策（自行提出「選項 + 決策 + 理由」，AI 僅拆分業務本質與技術細節後歸位，T1）
- §3 R4 / §7 Decision 5：Disabled Dates 統一匹配原則（使用者原話提出「選項 B：萬能匹配器」並自行寫出決策與理由；`Matcher` 型別/`@Input()` 綁定等技術命名已拆出，留給 PRD）
- §4 跨月焦點轉移 / §7 Decision 6：自動翻頁 + 落於邏輯日（使用者原話提出「選項 A」並自行寫出決策與理由）
- §5 I4 / §7 Decision 7：在地化完全外部注入原則（使用者原話提出「選項 B」並自行寫出決策與理由；`@Input() locale` 綁定、語系物件型別已拆出，留給 PRD）
- §1 Out of Scope / §7 Decision 8：多月網格輸出納入範圍、年/十年檢視排除（使用者原話提出「選項 B」並自行寫出決策與理由；「v1.0/v2.0」版本分期語言已拆出，留給 PRD Milestones）

### ⚠️ AI Gap-finder 提問（未替使用者回答）
- 無額外 Gap-finder 提問——除 Range/SSR 兩則 propose-and-ratify 案例外，其餘內容（含最後 4 條）皆由使用者主動提出「選項 + 決策 + 理由」，AI 未自行創造候選規則，僅拆分業務本質與技術細節。

### 📌 訪談中標 TODO 的章節
- 無——本輪訪談的 6 條 TODO 已全數拍板完成，見 §10。

### ❌ AI 確定未做
- 未替任何 TODO 拍板——最後 4 條雖以「選項 A/B/C」呈現，但選項與決策皆由使用者自行提出撰寫，AI 未創造候選、未替使用者選擇
- 未自創使用者未提到的業務規則——propose-and-ratify 提案僅供選擇，未經使用者選/改一律未寫入
- 未靜默套用 sanring 預設技術棧——技術選型內容（@sanring/date-picker NPM 套件、Angular Standalone Components + Signals + date-fns、Matcher 型別、`@Input()` 綁定命名、date-fns Locale 物件、版本分期）已在訪談中明確識別為 PRD 範疇並排除於本憲法之外，未寫入，且已在對話中明確告知使用者
- 未靜默將 frontmatter `status` 從 `draft` 改為 `active`——此變更由業務 owner 本人於本輪對話中明確拍板後才執行
- 未把疑似貼錯的重複回答（「standalone 模式」題答案與「Composed Widget」題完全相同）直接寫入 Glossary——偵測到異常後主動停下重新提問，取得使用者明確裁決（不列入）後才處理，未腦補使用者原意
