# Amwal · أموال

Formerly Mishwar (مشوار) and Addad (عدّاد).

Works out travel allowances (بدلات المرور) from the inspection-visits Excel sheet and produces visit-activity reports. Plain JS, no libraries, runs entirely in the browser.

## Offline edition · settings 14

Open `index.html` directly with the entire folder present. All fonts (Rubik, IBM Plex Sans Arabic, Readex Pro; OFL), scripts and images are local. On HTTPS, `offline.js` caches the application after a successful first visit. Bump its version on each release (currently 17.1). If the cache is unavailable it uses the network, and an uncached page opened offline falls back to the app. Nothing is sent to a server for processing. Existing storage keys below are retained. No new public URL.

- `js/worker.js` reads Excel and CSV files in a background worker. If the worker cannot start (for example when `index.html` is opened directly from disk), fails, or takes over 30 seconds, `js/io.js` reads the file on the page instead.
- `css/identity.css` provides screen styles inside `@media screen`; print styles live in `css/style.css`. The price appendix now gives dated return fares alongside dated one-way fares.
- The default Damanhour service fare is 6.5 through 2026-12-09 and 7 from 2026-12-10. `سنترال دمنهور` is a default zero-cost entity. Settings and backups older than version 14 that still hold the old 6.5 default are upgraded and gain that entity; other fares are kept.
- `js/stats.js`: Alt+5 opens monthly car use. The numerator for days per car visit is the calendar span selected (default: first through last uploaded visit, clipped to selected months). Mixed visits count once if a matching car activity remains. The gap statistic averages elapsed days between distinct usage dates in each month. No vehicle identity is present in the source. Alt+6 compares current counts and competition ranks with the whole upload including excluded activities. Both tables export XLSX.
- All 23 built-in city fares use the previous rate through 2026-12-09 and the revised rate from 2026-12-10 (10 December is the first day at the new rate). Existing or legacy workbook scalar fares equal to the previous defaults are upgraded; other custom prices and timelines remain authoritative. New backup workbooks mark the settings version to preserve intentional single-rate overrides.
- Arabic matching normalizes presentation forms, diacritics, digits and spacing. Search supports reordered terms and small typos. Entity labels are not rewritten. Building identifiers preserve known shared sites.
- Before release, run both test scripts below and check a real workbook across the cutoff and A4 print preview. No server build required.

## Activity report
- Concise, neutral wording throughout; section headings ruled, KPIs in a single strip, totals bolded with tabular figures.
- Optional charts toggle (`رسوم بيانية`, saved in `addad3.act`, off by default). Only two, and each one appears only when it has enough data to say something:
  - Monthly trend: individual activities per month, split by car / no car, with the peak and the monthly average. Shown when there are 2+ months.
  - Weekday distribution: visits per weekday, with the busiest day and its share. Shown when there are 5+ working days.
- Charts are print-only HTML/CSS, so they paginate with the same engine as the tables.

## Counting model
- **Activity (نشاط فردي):** one person on one sheet row. Every row produces one activity per person in it, even when the place, day and purpose repeat. Amounts, car use and exclusions are tracked per activity.
- **Visit (زيارة):**
  - `خطة المرور` rows at the **same location on the same day** form one visit, even when entity names, participants, or car use differ. Locations in different cities are distinct. Selecting only `له مبلغ` counts only visits with a positive priced activity in the current view; matching zero-cost activities remain visible within those visits.
  - Any other purpose: every row is its own visit.
  - Car use stays per activity. A visit is "mixed" when only part of the team or part of its rows used the car.
- **Saving by car:** the difference between the actual and no-car day plans. The dashboard reports the net saving and counts each visit with any car activity once, including mixed visits.

## Cost rules for a person's day (v3.2, display options v3.3)

All costing is done per person per day by `dayPlans()` in `js/engine.js`; stops are taken in sheet order.

- **One costed stop per building per person per day:** edit `أرقام المواقع` in Settings or the `رقم الموقع` column of the `الجهات` Excel sheet. Give entities in the same city the same number to share a building, and different numbers to separate them. The seed list has reserved building numbers 101–103; other built-in numbers are based on the list order, so append new entries rather than reordering it. An unknown entity without a number is treated as its own location. `دمنهور الشاملة` and `دمنهور قوي عاملة` retain separate labels at location 103.
- **Departure service:** `من الفرع الي الموقف` is off by default. It adds one unit of the applicable service fare per person per day when travelling outside Damanhour without the authority car. It is also included in the no-car comparison.
- **One internal fee per day (بدل داخلي):** a person gets at most one internal fee per day, whatever the number of places or whether they are in the same city. Setting: *بدل داخلي واحد فقط لكل فرد في اليوم* (on by default). Damanhour service and car allowances are not affected.
- **One route for several cities (خط سير واحد):** stops outside Damanhour that the person did without the car form one trip: Damanhour → A → B → Damanhour, priced as `fare(A) + hop(A→B) + fare(B)`.
  * Two places in the **same city** need no hop (0), so the day costs one round trip.
  * The hop between **two different cities** uses the price you typed for that pair. Until it is typed, it is estimated with the Damanhour → B fare and **flagged** (تقدير) in the visits table, the statements, the dashboard and the printed reports.
  * Setting: *أكثر من مدينة في اليوم: خط سير واحد* (on by default). Turn it off for the old per-place round trips.
- **Line prices (الخطوط بين المدن):** the Settings tab lists every city pair that appears in the file, flagged ones first. Type only the empty ones; prices are stored once per pair, in one direction for both ways, and reused for every day. A price above going via Damanhour is marked *راجعه*.
- **Route in one line (دمج خط السير في بند واحد):** a chained day shows a single line, `من دمنهور إلى A ثم B ثم C والعودة`, with the whole route fare and a note listing the parts (`18 + 10 + 18`). It is attached to the first stop of the route; the other stops keep only their own lines. Totals, savings and flags do not change. Setting `mergeTrips` (on by default); turn it off to see the per-leg lines again.
- **Hide zero lines (إخفاء البنود التي قيمتها صفر):** lines worth 0 (same-city hops, the repeated internal fee, zero-cost entities, car trips without allowance) are shown by default. On paper they have a grey background, a hatched amount cell and a dashed box around 0.00, with a key above the signatures, so they stay distinct in black and white. Turning on `hideZero` leaves them out of the statements, the ledger, the printed reports and the Excel lines sheet; an activity left with no lines is skipped there. Lines with no price are never hidden. Upgrading from settings 12 or earlier, or importing an older backup, resets this switch to off once; later choices are kept. Filters by item kind still see every line.
- Stops with the car, zero-cost entities, Damanhour entities, unknown cities and cities without a price stay outside the trip and are costed as before.
- "If no car" savings are computed on the whole day, so they always reconcile with the totals.

## Report cost sections (all marked "بالأسعار الحالية", for transparency only)
- **ملخص التكلفة والتوفير:** total, breakdown, cost of car vs no-car activities, the cost if no car had been used, and the total saved.
- **تكلفة كل فرد:** per-person cost split by allowance type, share of the total, and average per activity.
- **الأكثر استخداماً للسيارة:** people ranked by car activities, with their actual cost, cost without the car, saving, and saving per activity.
- Optional: cost by purpose, cost by month, and the table of prices used.

## What's new (v3)
- **Unified filter board:** replaces the people tabs and the lenses. Every category appears as a row of chips: الغرض · الانتقال · النطاق · الأفراد · المبلغ · نوع البند · نوع الجهة · المسافة · المدينة · الجهة.
  - Within a group, picks combine as **any of** (OR). Across groups they combine as **all of** (AND). You can pick one category, several, or some of each.
  - Each chip shows a live facet count: how many visits you would get if you added it. Chips that would give no results are dimmed.
  - Large groups show the top 8 and a "+N" button that opens a search list.
  - The search box (`/`), active chips, and clear/undo all work the same way.
- **Purposes expanded:** "أخرى" is gone. Every purpose from the sheet (شكوى، لجنة، متابعة …) is its own filterable value. خطة المرور is still grouped.
- **People tab:** follows the filter board. It has a view switch (ملخص / كشف البنود / حسب الزيارة), exclusions, Excel, and PDF statements. Clicking a name filters to that person.
- **Activity report (تقرير النشاط):** opened from the top bar, from the "تقرير لهذا العرض" link under the filters, from the purposes panel, or with `Ctrl R`.
  - Scope: العرض الحالي / الفترة فقط / كل الفترات.
  - Optional sections: overall summary, with/without car (visits and participations, including mixed visits), by purpose, by person (car/no-car and purpose split), person × purpose, by entity type, city, month, and entity.
  - Cost appears only as a **note**: the estimated total at current prices, a breakdown, and a statement of the calculation basis. It says clearly that prices change and that the note is not a payment document. An optional "prices used" table can be added.
  - Live A4 preview with automatic pagination: tables continue across pages, and short tables are not split. Export to **PDF** (print) or **XLSX** (one sheet per section). Your options are remembered.

## Statement pagination
- `REPORT` lays every statement and summary row out on a real A4 page and breaks where the page is full. It used to assume a fixed number of rows per page, so taller rows pushed the last ones under the footer, where they were hidden while the total still counted them.
- A visit's lines stay together, and each page carries its running balance to the next.
- Visits without a row of their own (merged into a route, or nothing due) are counted in a note above the signatures.
- Open `tests/print.html` in a browser after changing print styles. It checks for missing or cut-off rows, half-empty pages, and that the printed rows add up to the total. Results are in the console.

## Identity (v7)
- Cool pale surfaces, a powder-blue plate for the total, a plum accent, gold and rose coins. Colours for both themes are CSS variables at the top of `css/identity.css`. Headings and large figures use Rubik; everything that is read or compared uses IBM Plex Sans Arabic (both OFL, local woff2 in `fonts/`). Printed reports keep Readex Pro so their page breaks do not move.
- The mark is two stacks of coins with one coin landing on the shorter stack. `UI.logo()` builds it, `index.html` inlines it for the header, `images/logo.svg` is the favicon and the source of the apple-touch icon. Printed reports use it in black and green.
- `js/coins.js` draws the coins as SVG. The total card has one stack per month (per day when the view covers three months or fewer), up to the latest nine, oldest on the right; height follows the amount and the highest stack is rose. Only added coins drop in when a filter changes. Each person has a coin whose colour comes from their name. Everything stays still with reduced motion.

## Finding people (v6)
- `js/people.js`: a one-tap strip of names under the months (Ctrl/⌘ click adds), and "كل الأفراد", a directory sorted by amount, visits or letter. Tap or type a letter to jump to it.
- People tab: a roster stays beside the statements, with previous/next buttons and the `J` / `K` keys.
- Visits: month headings with count and total when sorted by date. Settings: a section index. Car visits: a day calendar; a filled day opens its visits. Ranking: the top three, and movement against the whole file.
- The filter board now starts closed; a saved choice is kept.
- Storage keys, export file names and the `ADD-` reference prefix keep their original names so saved data and references stay compatible.

## Polish & fixes (v3.1)
- The theme-color meta is set before first paint, and localStorage access is guarded (private mode / blocked storage).
- Keyboard shortcuts also work with Arabic keyboard layouts (matched on `e.code`) and are ignored inside contenteditable/select.
- XLSX writer: unique, valid sheet names (no `/ \ ? * [ ] :`, ≤31 chars), and `NaN`/`Infinity` cells are skipped so the file isn't corrupted.
- The prices tab binds only the price inputs (`input[data-city]`), not the confirm buttons that share the attribute.
- Corrupted stored lists (exceptions / zero entities) fall back to the defaults.
- Danger confirm buttons are red again (the accent override had hidden them).
- The Settings notification count uses a soft warning tint with readable text in both themes, even when the tab is selected.
- On mobile, toasts sit above the modal footer while a dialog is open.
- Dropping something that isn't a file no longer blocks the browser's default behaviour.

## Entry points
- `index.html`: the app. `index.html?demo` loads demo data, `#open=report` opens the report dialog, `#open=filters` expands the filter board.

The source is [nickburser122/Addad](https://github.com/nickburser122/Addad). No new public deployment was published with these changes. Browser storage does not transfer across site origins; use `تصدير الكل` from the original app and import the workbook in the new copy if needed.

## Input format
One sheet with the header row `اليوم | جهة المرور | الغرض من المرور | القائم بالمرور | سيارة الهيئة`, one row per day. Settings sheets (المدن، الافراد، خطوط المدن، …) are read when present; the backup writes the pending pairs with an empty price so they can be filled in Excel and re-imported. Fuzzy column detection is used as a fallback.

## Storage
localStorage only: `addad2.settings` (now also `internalOnce`, `chainTrips`, `mergeTrips`, `hideZero`, `pairs`, `branchService`, and entity location IDs), `addad2.data`, `addad3.ui` (filters, view, exclusions), `addad3.act` (report options), `addad2.theme`. Old `sel` people tabs are migrated into the people filter.

## Files
`index.html` · `css/style.css` · `js/{data,xlsx,worker,ui,coins,timeline,engine,picker,people,filters,io,report,activity,views,stats,app}.js` · `images/` · `tests/sanity.js` (`node tests/sanity.js`: real-tariff scenarios and invariants for the cost rules) · `tests/ui.js` (`npm i --no-save jsdom` then `node tests/ui.js`: boots the real app and drives settings, editor, import/export, reports) · `tests/print.html` (print layout, runs in a browser) · `tests/worker.html` (file reading with and without the worker, runs in a browser over HTTP)

## Not yet
- Old `.xls` format (save as xlsx).
- Saved named filter presets.
- Charts inside the PDF activity report (tables and bars only).


## Dated prices and grades (v3.4)

Every price and every grade can stay a single value (nothing changes) or carry periods. A period is `{ from?, to?, v }` with ISO dates; no `from` means since the beginning, no `to` means open-ended. The visit date picks the period; on overlap the latest `from` wins; a date outside all periods is unpriced (grades fall back to `defaultClass`). `TL` in `data.js` holds the pure rules (`at`, `clean`, `sanitize`, `label`); the engine only calls `TL.at(value, visit.d)`.

- Covered values: city prices, city-pair prices, internal fee and car allowance per grade, the Damanhour service price, each person's grade, and each city's distance (`km`) and travel-allowance flag.
- Editing: the calendar button beside any of those values opens the period editor (`js/timeline.js`); a dated value shows a chip with the period count. "قيمة واحدة" flattens it back.
- Excel: the sheets المدن، الافراد، الدرجات، خطوط المدن take optional `من` / `إلى` columns (several rows per key; in المدن the price, distance and allowance columns each keep their own periods, and a blank cell in a dated row is ignored); new sheets `سعر السيرفيس` and `خيارات` (the calculation and display switches). Files without those columns import exactly as before; rows with an unreadable date are skipped and counted in the import summary.
- Reports: a person whose grade changed in the period shows `الثالثة ثم الأولى`; the prices table lists every period.

## Statements display

- Merged route lines expand to their legs («الأجزاء»); excluding any stop of a merged route in edit mode excludes the whole route.
- A «إظهار N بند صفري» button (statement and ledger views) appears when zero lines are hidden and reveals them for the session without changing the saved setting.
- Settings: a «العرض» panel holds the merge and hide-zero switches; an «أسعار مطلوبة» panel lists unpriced cities and city pairs with inline entry.
