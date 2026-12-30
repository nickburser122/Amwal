const REPORT = (() => {
  const { esc, fm2, icons } = UI;
  const ONES = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
  const TENS = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
  const HUND = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];
  const CLS = ["", "الأولى", "الثانية", "الثالثة"];

  function under1000(n) {
    const h = Math.floor(n / 100), r = n % 100, parts = [];
    if (h) parts.push(HUND[h]);
    if (r) {
      if (r < 20) parts.push(ONES[r]);
      else { const o = r % 10, t = Math.floor(r / 10); parts.push(o ? ONES[o] + " و" + TENS[t] : TENS[t]); }
    }
    return parts.join(" و");
  }
  function scale(n, one, two, few, many) {
    if (!n) return "";
    if (n === 1) return one;
    if (n === 2) return two;
    if (n <= 10) return under1000(n) + " " + few;
    return under1000(n) + " " + many;
  }
  function words(n) {
    n = Math.floor(n);
    if (!n) return "صفر";
    const mil = Math.floor(n / 1e6), th = Math.floor(n % 1e6 / 1000), rest = n % 1000;
    return [scale(mil, "مليون", "مليونان", "ملايين", "مليون"), scale(th, "ألف", "ألفان", "آلاف", "ألف"), rest ? under1000(rest) : ""].filter(Boolean).join(" و");
  }
  function tafqit(v) {
    const cents = Math.round(v * 100), pounds = Math.floor(cents / 100), pi = cents % 100;
    let s = "فقط " + words(pounds) + " جنيهاً";
    if (pi) s += " و" + words(pi) + " قرشاً";
    return s + " لا غير";
  }

  const SAFE = 14;
  const full = body => !!body.clientHeight && !!body.lastElementChild && body.lastElementChild.getBoundingClientRect().bottom > body.getBoundingClientRect().bottom - SAFE;
  const isZero = l => l.a === 0;
  const zeroBox = '<span class="r-z">' + fm2(0) + "</span>";
  const amt = a => a == null ? '<span class="r-nil">غير محدد</span>' : a === 0 ? zeroBox : fm2(a);

  function refNo(R) {
    let h = 0;
    for (const it of R.items) { const s = it.v.id + it.p.key; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; }
    return "ADD-" + UI.today().slice(0, 7).replace("-", "") + "-" + (h % 46656).toString(36).toUpperCase().padStart(3, "0");
  }

  function header(st, title, sub, ref) {
    return '<header class="r-head"><div class="r-org">' + UI.logo() + '<div><b>' + esc(st.org.name) + "</b><span>" + esc(st.org.branch) + '</span></div></div><div class="r-title"><h1>' + esc(title) + "</h1><p>" + esc(sub) + '</p></div><div class="r-meta"><div><span>رقم المرجع</span><b class="r-ref-latin">' + esc(ref) + '</b></div><div><span>تاريخ الإصدار</span><b>' + UI.dlabel(UI.today()) + "</b></div></div></header>";
  }
  const footer = (st, n, tot) => '<footer class="r-foot"><span>' + esc(st.org.name) + " · " + esc(st.org.branch) + "</span><span>صفحة " + n + " من " + tot + "</span></footer>";
  const signs = (list, extra) => '<div class="r-signs">' + [...(extra ? [extra] : []), ...list.filter(Boolean)].map(s => '<div><span>' + esc(s) + "</span><i></i><small>الاسم: ............................</small></div>").join("") + "</div>";

  async function fontsReady() {
    if (!document.fonts || !document.fonts.load) return;
    await Promise.all([400, 500, 600, 700].map(w => document.fonts.load(w + ' 12px "Readex Pro"', "أب12").catch(() => {})));
    await document.fonts.ready;
  }

  function measureHost() {
    let h = document.getElementById("act-measure");
    if (!h) { h = document.createElement("div"); h.id = "act-measure"; document.body.appendChild(h); }
    return h;
  }

  function paginate(st, arabic, o) {
    const host = measureHost(), pages = [];
    host.innerHTML = "";
    let body, tb, tf, n;
    const digits = el => { if (arabic) arabicDigits(el); };
    const over = () => full(body);
    const newPage = () => {
      const page = document.createElement("section");
      page.className = "r-page";
      page.innerHTML = o.head(pages.length > 0) + '<div class="r-body"></div>' + footer(st, 888, 888);
      host.appendChild(page);
      digits(page);
      body = page.querySelector(".r-body");
      pages.push(page);
    };
    const append = html => { body.insertAdjacentHTML("beforeend", html); digits(body.lastElementChild); };
    const openTable = i => {
      append('<table class="r-tbl ' + o.cls + '">' + o.thead + "<tbody>" + (i ? o.carry(i) : "") + "</tbody><tfoot></tfoot></table>");
      tb = body.querySelector("tbody"); tf = body.querySelector("tfoot"); n = 0;
    };
    const setFoot = (html, sub) => { tf.className = sub ? "sub" : ""; tf.innerHTML = html; digits(tf); };
    const add = i => {
      const from = tb.children.length;
      tb.insertAdjacentHTML("beforeend", o.groups[i]);
      const rows = [...tb.children].slice(from);
      rows.forEach(digits);
      if (i === o.groups.length - 1) setFoot(o.foot); else setFoot(o.sub(i + 1), true);
      return rows;
    };
    newPage();
    append(o.intro);
    openTable(0);
    if (!o.groups.length) setFoot(o.foot);
    for (let i = 0; i < o.groups.length; i++) {
      const rows = add(i);
      if (over() && n) {
        rows.forEach(r => r.remove());
        setFoot(o.sub(i), true);
        newPage();
        openTable(i);
        add(i);
      }
      n++;
    }
    append(o.closing);
    if (over()) { body.lastElementChild.remove(); newPage(); append(o.closing); }
    host.innerHTML = "";
    return pages;
  }

  function summaryPages(R, st, period, ref, arabic) {
    const t = R.persons.reduce((o, p) => { for (const k in p.k) o[k] += p.k[k]; o.n += p.items.length; o.car += p.car; o.miss += p.miss; o.est += p.est; return o; }, { travel: 0, class: 0, service: 0, allow: 0, n: 0, car: 0, miss: 0, est: 0 });
    const thead = '<thead><tr><th class="c-n">م</th><th>الاسم</th><th>الدرجة</th><th class="c-r">الزيارات</th><th class="c-r">انتقال</th><th class="c-r">داخلي</th><th class="c-r">سيرفيس</th><th class="c-r">بدل سفر</th><th class="c-r">الإجمالي</th><th class="c-sig">التوقيع</th></tr></thead>';
    const foot = '<tr><td colspan="3">الإجمالي العام</td><td class="c-r">' + t.n + '</td><td class="c-r">' + fm2(t.travel) + '</td><td class="c-r">' + fm2(t.class) + '</td><td class="c-r">' + fm2(t.service) + '</td><td class="c-r">' + fm2(t.allow) + '</td><td class="c-r">' + fm2(R.total) + "</td><td></td></tr>";
    const closing = '<div class="r-close"><div class="r-words"><span>المبلغ الإجمالي</span><b>' + fm2(R.total) + " جنيه</b><p>" + tafqit(R.total) + "</p></div>" + (t.miss ? '<p class="r-warn">ملاحظة: يوجد ' + t.miss + " بند بلا سعر محدد ولم يُحتسب ضمن الإجمالي.</p>" : "") + (t.est ? '<p class="r-warn">ملاحظة: يوجد ' + t.est + " بند انتقال بين جهتين في مدينتين محسوب بسعر تقديري إلى أن يُحدَّد سعر الخط.</p>" : "") + signs(st.org.signs) + "</div>";
    const intro = '<div><div class="r-kpis"><div><span>عدد الزيارات</span><b>' + R.visits.length + "</b></div><div><span>عدد الأفراد</span><b>" + R.persons.length + "</b></div><div><span>مشاركات بالسيارة</span><b>" + t.car + " <small>من " + t.n + '</small></b></div><div class="hero"><span>إجمالي المستحق</span><b>' + fm2(R.total) + " <small>جنيه</small></b></div></div>" + '<div class="r-break">' + [["انتقال ذهاب وعودة", t.travel], ["بدل داخلي", t.class], ["سيرفيس دمنهور", t.service], ["بدل سفر بالسيارة", t.allow]].map(([l, a]) => "<div><span>" + l + "</span><b>" + fm2(a) + '</b><i style="--w:' + (R.total ? Math.round(a / R.total * 100) : 0) + '%"></i></div>').join("") + "</div></div>";
    const groups = R.persons.map((p, i) => '<tr' + (p.sum === 0 && !p.miss ? ' class="r-zero"' : "") + '><td class="c-n">' + (i + 1) + "</td><td><b>" + esc(p.name) + "</b></td><td>" + ENG.clsLabel(p, CLS) + '</td><td class="c-r">' + p.items.length + '</td><td class="c-r">' + fm2(p.k.travel) + '</td><td class="c-r">' + fm2(p.k.class) + '</td><td class="c-r">' + fm2(p.k.service) + '</td><td class="c-r">' + fm2(p.k.allow) + '</td><td class="c-r r-tot"><b>' + (p.sum === 0 && !p.miss ? zeroBox : fm2(p.sum)) + "</b>" + (p.miss ? '<small class="r-nil">+' + p.miss + " بلا سعر</small>" : "") + '</td><td class="c-sig"></td></tr>');
    return paginate(st, arabic, { cls: "r-sum", head: cont => header(st, st.org.title, period + (cont ? " · تابع" : ""), ref), intro, thead, groups, foot, closing, carry: () => "", sub: () => "" });
  }

  function personPages(P, st, period, ref, arabic) {
    const all = [...P.items].sort((a, b) => a.v.d < b.v.d ? -1 : a.v.d > b.v.d ? 1 : a.v.ent.localeCompare(b.v.ent, "ar"));
    const items = all.filter(it => it.ls.length);
    const unlisted = all.filter(it => !it.ls.length), inRoute = unlisted.filter(it => it.route).length, noDue = unlisted.length - inRoute;
    const nLines = items.reduce((s, it) => s + it.ls.length, 0), nZero = items.reduce((s, it) => s + it.ls.filter(isZero).length, 0);
    const before = [0];
    for (const it of items) before.push(before[before.length - 1] + it.sum);
    const thead = '<thead><tr><th class="c-n">م</th><th class="c-date">التاريخ</th><th>البيان</th><th>التفصيل</th><th class="c-r">المبلغ</th></tr></thead>';
    const closing = '<div class="r-close"><div class="r-words"><span>صافي المستحق</span><b>' + fm2(P.sum) + " جنيه</b><p>" + tafqit(P.sum) + "</p></div>" + (nZero ? '<p class="r-decl"><i class="r-key"></i>الصفوف المظللة: بنود بلا مبلغ مستحق (' + nZero + ").</p>" : "") + (P.miss ? '<p class="r-warn">ملاحظة: ' + P.miss + " بند بلا سعر محدد ولم يُحتسب.</p>" : "") + (P.est ? '<p class="r-warn">ملاحظة: يوجد ' + P.est + " بند انتقال بين جهتين في مدينتين محسوب بسعر تقديري إلى أن يُحدَّد سعر الخط.</p>" : "") + (unlisted.length ? '<p class="r-decl">زيارات بلا صف مستقل: ' + [inRoute ? inRoute + " ضمن خط سير مجمّع" : "", noDue ? noDue + " بلا مبلغ مستحق" : ""].filter(Boolean).join(" · ") + ".</p>" : "") + '<p class="r-decl">أقر بصحة البيانات الواردة أعلاه وأن الانتقالات تمت فعلياً لأداء أعمال رسمية.</p>' + signs(st.org.signs, "توقيع المستحق") + "</div>";
    const intro = '<div class="r-person"><div class="big"><span>الاسم</span><b>' + esc(P.name) + "</b></div><div><span>الدرجة</span><b>" + ENG.clsLabel(P, CLS) + "</b></div><div><span>الزيارات</span><b>" + all.length + "</b></div><div><span>بسيارة الهيئة</span><b>" + P.car + "</b></div><div><span>المسافة</span><b>" + UI.fm(P.km) + " <small>كم</small></b></div></div>";
    const groups = items.map((it, gi) => it.ls.map((l, i) => '<tr class="' + (i ? "cont" : "first") + (isZero(l) ? " r-zero" : "") + (it.ls.every(isZero) ? " r-zero-all" : "") + '">' + (i === 0 ? '<td class="c-n" rowspan="' + it.ls.length + '">' + (gi + 1) + '</td><td class="c-date" rowspan="' + it.ls.length + '"><b>' + UI.dlabel(it.v.d) + "</b><small>" + UI.wday(it.v.d) + (it.v.g ? " · " + esc(it.v.g) : "") + "</small></td>" : "") + '<td class="c-t">' + esc(l.t) + '</td><td class="r-note">' + esc(l.note || "") + '</td><td class="c-r">' + amt(l.a) + "</td></tr>").join(""));
    return paginate(st, arabic, {
      cls: "r-stmt", head: cont => header(st, "كشف بدل انتقال · " + P.name, period + (cont ? " · تابع" : ""), ref), intro, thead, groups, closing,
      carry: i => '<tr class="r-carry"><td colspan="4">رصيد منقول من الصفحة السابقة</td><td class="c-r">' + fm2(before[i]) + "</td></tr>",
      sub: i => '<tr><td colspan="4">يُنقل إلى الصفحة التالية</td><td class="c-r">' + fm2(before[i]) + "</td></tr>",
      foot: '<tr><td colspan="4">الإجمالي · ' + all.length + " زيارة · " + nLines + ' بند</td><td class="c-r">' + fm2(P.sum) + "</td></tr>"
    });
  }

  const AR_DIG = "٠١٢٣٤٥٦٧٨٩";
  function arabicDigits(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (n.parentElement && n.parentElement.closest(".r-ref-latin")) continue;
      n.nodeValue = n.nodeValue.replace(/(\d),(\d)/g, "$1٬$2").replace(/(\d)\.(\d)/g, "$1٫$2").replace(/\d/g, d => AR_DIG[d]);
    }
  }

  function build(R, opts) {
    const st = S.settings, scope = IO.scopeLabel(), period = IO.periodLabel() + (scope ? " · " + scope : "");
    const people = opts.people.length ? R.persons.filter(p => opts.people.includes(p.key)) : R.persons;
    const vs = new Set(), items = [];
    for (const p of people) for (const it of p.items) { vs.add(it.v); items.push(it); }
    const R2 = { ...R, persons: people, visits: [...vs], items, total: people.reduce((s, p) => s + p.sum, 0) };
    const ref = refNo(R2);
    let pages = [];
    if (opts.summary) pages = pages.concat(summaryPages(R2, st, period, ref, opts.arabic));
    if (opts.statements) for (const p of people) pages = pages.concat(personPages(p, st, period, ref, opts.arabic));
    const tot = pages.length;
    return { html: pages.map((p, i) => { p.querySelector(".r-foot").outerHTML = footer(st, i + 1, tot); return p.outerHTML; }).join(""), pages: tot, ref };
  }

  function render(host, R, opts) {
    const out = build(R, opts);
    host.innerHTML = out.html;
    if (opts.arabic) arabicDigits(host);
    return out;
  }

  async function printReport(opts) {
    const R = currentResult();
    let host = document.getElementById("report");
    if (!host) { host = document.createElement("div"); host.id = "report"; document.body.appendChild(host); }
    const o = { summary: true, statements: true, people: [], arabic: !!S.settings.org.arabicDigits, ...opts };
    await fontsReady();
    const out = render(host, R, o);
    document.body.classList.add("printing");
    const prevTitle = document.title;
    document.title = (S.settings.org.title || "report") + " - " + IO.periodName();
    const done = () => { document.body.classList.remove("printing"); host.innerHTML = ""; document.title = prevTitle; removeEventListener("afterprint", done); };
    addEventListener("afterprint", done);
    const imgs = [...host.querySelectorAll("img")];
    await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    setTimeout(() => print(), 60);
    return out;
  }

  function dialog(preset = {}) {
    const R = currentResult();
    if (!R.persons.length) return UI.toast("لا توجد بيانات في التصفية الحالية", { error: true });
    const st = S.settings;
    const o = { summary: preset.summary ?? true, statements: preset.statements ?? true, people: preset.people || [], arabic: !!st.org.arabicDigits };
    const m = UI.modal("PDF", '<div class="rp"><aside class="rp-side">' +
      '<div class="rp-sec"><h4>المحتوى</h4><label class="toggle"><input type="checkbox" id="rp-sum"' + (o.summary ? " checked" : "") + '><span class="sw"></span>الملخص</label><label class="toggle"><input type="checkbox" id="rp-stm"' + (o.statements ? " checked" : "") + '><span class="sw"></span>كشف لكل فرد</label><label class="toggle"><input type="checkbox" id="rp-ar"' + (o.arabic ? " checked" : "") + '><span class="sw"></span>أرقام عربية (١٢٣)</label></div>' +
      '<div class="rp-sec"><h4>الأفراد</h4><div id="rp-people"></div></div>' +
      '<div class="rp-sec"><h4>الترويسة</h4><label class="fl"><span>الجهة</span><input class="txt" id="rp-org" value="' + esc(st.org.name) + '"></label><label class="fl"><span>الفرع / الإدارة</span><input class="txt" id="rp-br" value="' + esc(st.org.branch) + '"></label><label class="fl"><span>عنوان الكشف</span><input class="txt" id="rp-title" value="' + esc(st.org.title) + '"></label><label class="fl"><span>التوقيعات (مفصولة بفاصلة)</span><input class="txt" id="rp-signs" value="' + esc(st.org.signs.join("، ")) + '"></label></div>' +
      '</aside><div class="rp-prev"><div class="rp-bar"><span id="rp-info" class="mut sm"></span><span class="row"><button type="button" class="icon-btn sm" data-z="-1" aria-label="تصغير">−</button><button type="button" class="icon-btn sm" data-z="1" aria-label="تكبير">+</button></span></div><div class="rp-scroll"><div id="rp-pages" class="rp-pages"></div></div></div></div>',
      '<button class="btn" id="rp-xl">' + icons.sheet + 'Excel</button><button class="btn solid" id="rp-go">' + icons.print + "طباعة / PDF</button>", { cls: "xl", onClose: () => removeEventListener("resize", fit), sub: esc(IO.periodLabel()) + (IO.scopeLabel() ? " · " + esc(IO.scopeLabel()) : "") + " · " + R.visits.length + " زيارة · " + R.items.length + " مشاركة · " + R.persons.length + " فرد" });
    const pagesEl = m.querySelector("#rp-pages");
    let zoom = UI.mobile() ? .42 : .62;
    const fit = () => { const w = m.querySelector(".rp-scroll").clientWidth - 24; const base = w / (210 * 3.78); zoom = Math.max(.3, Math.min(1, base)); pagesEl.style.setProperty("--z", zoom); };
    const refresh = UI.debounce(async () => {
      await fontsReady();
      const out = render(pagesEl, R, o);
      m.querySelector("#rp-info").textContent = out.pages + " صفحة · A4";
      m.querySelector("#rp-go").disabled = !o.summary && !o.statements;
    }, 60);
    m.querySelector("#rp-people").appendChild(UI.multi({ label: "", allLabel: "كل الأفراد (" + R.persons.length + ")", value: o.people, cls: "block", options: () => R.persons.map(p => ({ v: p.key, l: p.name, sub: UI.fm(p.sum) })), onChange: v => { o.people = v; refresh(); } }));
    const saveOrg = () => {
      st.org = { ...st.org, name: m.querySelector("#rp-org").value.trim(), branch: m.querySelector("#rp-br").value.trim(), title: m.querySelector("#rp-title").value.trim() || "كشف بدلات الانتقال والسفر", signs: m.querySelector("#rp-signs").value.split(/[،,]/).map(s => s.trim()).filter(Boolean), arabicDigits: o.arabic };
      saveSettings();
    };
    m.querySelector(".rp-side").addEventListener("input", UI.debounce(() => { saveOrg(); refresh(); }, 200));
    m.querySelector("#rp-sum").onchange = e => { o.summary = e.target.checked; refresh(); };
    m.querySelector("#rp-stm").onchange = e => { o.statements = e.target.checked; refresh(); };
    m.querySelector("#rp-ar").onchange = e => { o.arabic = e.target.checked; saveOrg(); refresh(); };
    m.querySelector(".rp-bar").onclick = e => { const b = e.target.closest("[data-z]"); if (!b) return; zoom = Math.max(.25, Math.min(1.4, zoom + +b.dataset.z * .1)); pagesEl.style.setProperty("--z", zoom); };
    m.querySelector("#rp-go").onclick = () => { saveOrg(); if (!o.summary && !o.statements) return UI.toast("اختر صفحة واحدة على الأقل", { error: true }); m.close(); printReport({ ...o }); };
    m.querySelector("#rp-xl").onclick = () => { saveOrg(); const r = currentResult(); if (o.people.length) r.persons = r.persons.filter(p => o.people.includes(p.key)); IO.exportExcel(r); };
    requestAnimationFrame(() => { fit(); refresh(); });
    addEventListener("resize", fit);
  }

  return { dialog, printReport, tafqit, header, footer, arabicDigits, fontsReady, measureHost, full };
})();
