---
'@sanring/date-picker-core': minor
---

日粒度（`granularity: 'day'`）補齊打字型日期欄位所需的上游能力，全部向下相容，既有 month／quarter／year 行為與 API 不變：

- 語系預設：`CALENDAR_LOCALE_ZH_HANT_TW`（週日起始、日一二三四五六、1月…12月）、`CALENDAR_LOCALE_EN`（Sun…Sat、January…December）、`calendarLocaleFor(tag)`（不認得的語系回傳 `null`，不偷偷套預設）、`withWeekStartsOn(locale, day)`。`CALENDAR_LOCALE` token 仍然沒有預設值。
- 可選範圍：`CalendarEngine.setMinDate()` / `setMaxDate()`（含頭尾、日粒度），範圍外的日期 `isDisabled = true`（與 `setDisabled()` matcher OR 合併，維持 I2：既有選取落在範圍外會被清除）；鍵盤焦點（方向鍵、PageUp/PageDown、Home/End）會停在邊界。另新增 `minDate` / `maxDate` / `canGoPrevMonth` / `canGoNextMonth` signals、`setFocusedDate()`，以及純函式 `isWithinBounds()` / `clampToBounds()`。
- 文字格式化／解析：`formatDateText(date, pattern = 'yyyy/MM/dd')`、`parseDateText(text, pattern, { min, max, disabled })` 回傳 `{ date, error: null | 'invalid' | 'min' | 'max' | 'disabled' }`；支援 `yyyy`、`MM`、`M`、`dd`、`d` 與任意字面分隔符，拒絕不存在的日期（2026/02/30），`yyyy/MM/dd` 也接受 `2026/2/3`。
