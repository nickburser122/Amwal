// Finding people without typing: the quick strip, the A–Z directory, the roster beside the statements, and previous/next.
const PEOPLE = (() => {
  const { esc, fm, icons } = UI;
  const SORT = { sum: "المبلغ", visits: "الزيارات", name: "أبجدي" };
  let sort = "sum", cache = { k: "", v: [] }, sig = { items: null, map: new Map() };

  // Everyone under the current filters, ignoring the people filter itself, so choices stay visible after picking one.
  function all() {
    const f = { ...S.filters, people: [] }, k = ver + "|" + JSON.stringify(f) + "|" + S.excl.join(",");
    if (cache.k !== k) {
      const got = ENG.filter(f).persons.map(p => ({ key: p.key, name: p.name, sum: p.sum, miss: p.miss, visits: p.visits }));
      const have = new Set(got.map(p => p.key));
      for (const [key, o] of Object.entries(ENG.M.meta.people)) if (!have.has(key)) got.push({ key, name: o.l, sum: 0, miss: 0, visits: 0 });
      cache = { k, v: got };
    }
    return cache.v;
  }
  const byName = (a, b) => ENG.personKey(a.name).localeCompare(ENG.personKey(b.name), "ar");
  const sorted = by => [...all()].sort((a, b) => by === "name" ? byName(a, b) : b[by] - a[by] || byName(a, b));
  const letter = p => ENG.personKey(p.name).charAt(0).toUpperCase() || "؟";

  // A person's seal is drawn from their own amounts across the whole file, so it stays the same under any filter.
  function signature(key) {
    if (sig.items !== ENG.M.items) {
      const b = bounds(), a = Date.parse(b.a), span = Date.parse(b.z) - a + 864e5;
      sig = { items: ENG.M.items, map: new Map() };
      for (const it of ENG.M.items) {
        let s = sig.map.get(it.p.key);
        if (!s) sig.map.set(it.p.key, s = Array(9).fill(0));
        s[Math.min(8, Math.floor((Date.parse(it.v.d) - a) / span * 9))] += it.sum;
      }
    }
    return sig.map.get(key) || [];
  }
  const seal = (key, name, cls) => '<span class="seal' + (cls ? " " + cls : "") + '" aria-hidden="true">' + ENGRAVE.canvas("seal", signature(key), "seal-c") + "<b>" + esc(String(name).trim().charAt(0)) + "</b></span>";

  function pick(key, add) {
    const cur = S.filters.people;
    if (!key) return setFilter("people", []);
    if (add) return toggleFilter("people", key);
    setFilter("people", cur.length === 1 && cur[0] === key ? [] : [key]);
  }

  function neighbours() {
    const key = S.filters.people.length === 1 ? S.filters.people[0] : null;
    const list = sorted(sort).filter(p => p.visits || p.key === key), i = list.findIndex(p => p.key === key);
    return i < 0 ? null : { i, n: list.length, prev: list[i - 1], next: list[i + 1] };
  }
  function step(dir) {
    const N = neighbours(), to = N && (dir > 0 ? N.next : N.prev);
    if (!to) return false;
    setFilter("people", [to.key]);
    return true;
  }
  function stepper() {
    const N = neighbours();
    if (!N || N.n < 2) return "";
    const b = (d, p, ic, l) => '<button type="button" class="icon-btn sm" data-step="' + d + '"' + (p ? ' title="' + esc(p.name) + '"' : " disabled") + ' aria-label="' + l + (p ? ": " + esc(p.name) : "") + '">' + ic + "</button>";
    return '<span class="stepper">' + b(-1, N.prev, icons.chevR, "الفرد السابق") + '<span class="mut sm">' + (N.i + 1) + " من " + N.n + "</span>" + b(1, N.next, icons.chevL, "الفرد التالي") + "</span>";
  }

  const sortSeg = attr => '<div class="seg sm" role="group" aria-label="ترتيب الأفراد">' + Object.entries(SORT).map(([k, l]) => '<button type="button" ' + attr + '="' + k + '" aria-pressed="' + (sort === k) + '">' + l + "</button>").join("") + "</div>";

  function roster() {
    const list = sorted(sort), sel = new Set(S.filters.people), max = Math.max(1, ...list.map(p => p.sum));
    return '<aside class="roster" aria-label="قائمة الأفراد"><header>' + sortSeg("data-rs") + '</header><div class="ro-list">' +
      '<button type="button" class="ro-it ro-all" data-ro="" aria-pressed="' + !sel.size + '"><span class="ro-n">كل الأفراد</span><span class="ro-v">' + fm(list.reduce((s, p) => s + p.sum, 0)) + "</span></button>" +
      list.map(p => '<button type="button" class="ro-it' + (p.visits ? "" : " zero") + '" data-ro="' + esc(p.key) + '" aria-pressed="' + sel.has(p.key) + '">' + seal(p.key, p.name, "s") + '<span class="ro-n">' + esc(p.name) + "<small>" + p.visits + ' زيارة</small></span><span class="ro-v">' + fm(p.sum) + '</span><i style="--w:' + (p.sum / max * 100).toFixed(1) + '%"></i></button>').join("") + "</div></aside>";
  }
  // Returns true when the click belonged to the roster or the stepper.
  function click(e, redraw) {
    const r = e.target.closest("[data-ro]");
    if (r) { pick(r.dataset.ro, e.ctrlKey || e.metaKey); toTop(); return true; }
    const s = e.target.closest("[data-step]");
    if (s) { step(+s.dataset.step); toTop(); return true; }
    const o = e.target.closest("[data-rs]");
    if (o) { sort = o.dataset.rs; redraw(); return true; }
    return false;
  }
  function toTop() {
    const el = document.querySelector(".p-split");
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  }

  function directory(anchor) {
    const p = UI.open(anchor, "", { cls: "dir-pop", min: 320, title: "الأفراد" });
    if (!p) return;
    p.tabIndex = -1;
    const draw = () => {
      const old = p.querySelector(".dir-list"), top = old ? old.scrollTop : 0;
      const list = sorted(sort), sel = new Set(S.filters.people);
      const it = o => '<button type="button" class="dir-it' + (o.visits ? "" : " zero") + '" data-dp="' + esc(o.key) + '" aria-pressed="' + sel.has(o.key) + '"><span class="tick">' + icons.check + '</span><span class="dir-n">' + esc(o.name) + "</span><small>" + o.visits + " زيارة · " + fm(o.sum) + "</small></button>";
      const names = [...list].sort(byName), letters = [...new Set(names.map(letter))];
      const body = sort === "name"
        ? letters.map(l => '<section data-l="' + esc(l) + '"><h3>' + esc(l) + '</h3><div class="dir-g">' + names.filter(o => letter(o) === l).map(it).join("") + "</div></section>").join("")
        : '<div class="dir-g">' + list.map(it).join("") + "</div>";
      p.innerHTML = '<div class="dir-hd">' + sortSeg("data-ds") + (sel.size ? '<button type="button" class="lnk" data-dc>إلغاء التحديد (' + sel.size + ")</button>" : "") + '</div><div class="dir-letters" role="group" aria-label="انتقال إلى حرف">' + letters.map(l => '<button type="button" data-dl="' + esc(l) + '">' + esc(l) + "</button>").join("") + '</div><div class="dir-list">' + body + "</div>" + (UI.mobile() ? '<div class="dd-foot"><span></span><button type="button" class="btn sm solid" data-sheet-x>تم</button></div>' : "");
      p.querySelector(".dir-list").scrollTop = top;
    };
    const jump = l => {
      if (sort !== "name") { sort = "name"; draw(); }
      const s = [...p.querySelectorAll("section[data-l]")].find(x => x.dataset.l === l), box = p.querySelector(".dir-list");
      if (!s) return;
      box.scrollTop += s.getBoundingClientRect().top - box.getBoundingClientRect().top;
      s.querySelector("[data-dp]").focus({ preventScroll: true });
    };
    draw();
    UI.place();
    p.focus({ preventScroll: true });
    p.onclick = e => {
      const o = e.target.closest("[data-dp]"), l = e.target.closest("[data-dl]"), s = e.target.closest("[data-ds]");
      if (l) return jump(l.dataset.dl);
      if (s) { sort = s.dataset.ds; draw(); p.querySelector(".dir-list").scrollTop = 0; }
      else if (o) { const k = o.dataset.dp; toggleFilter("people", k); draw(); [...p.querySelectorAll("[data-dp]")].find(x => x.dataset.dp === k)?.focus({ preventScroll: true }); }
      else if (e.target.closest("[data-dc]")) { setFilter("people", []); draw(); p.focus({ preventScroll: true }); }
      else return;
      UI.place();
    };
    // Typing a letter jumps to it, like any contacts list.
    p.onkeydown = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || e.key === " ") return;
      const l = NZ(e.key).charAt(0).toUpperCase();
      if (l) { e.preventDefault(); jump(l); }
    };
  }

  function strip() {
    const row = document.createElement("div");
    row.className = "f-row f-crew";
    row.innerHTML = '<div class="mstrip-wrap"><div class="mstrip crew" role="group" aria-label="الأفراد"></div></div><button type="button" class="btn sm crew-all" aria-haspopup="dialog">' + icons.user + "<span>كل الأفراد</span></button>";
    const el = row.querySelector(".crew"), wrap = el.parentElement;
    const edge = () => {
      const max = el.scrollWidth - el.clientWidth, pos = Math.abs(el.scrollLeft);
      wrap.classList.toggle("more", max > 4 && pos < max - 4);
      wrap.classList.toggle("s", max > 4 && pos > 4);
    };
    el.addEventListener("scroll", edge, { passive: true });
    new ResizeObserver(edge).observe(el);
    el.onclick = e => { const b = e.target.closest("[data-cp]"); if (b) pick(b.dataset.cp, e.ctrlKey || e.metaKey || S.filters.people.length > 1); };
    const dir = row.querySelector(".crew-all");
    dir.onclick = () => directory(dir);
    row.sync = () => {
      const now = new Map(all().map(p => [p.key, p])), sel = new Set(S.filters.people), at = el.scrollLeft;
      // The order follows the whole file, so names keep their place while filters change.
      el.innerHTML = Object.entries(ENG.M.meta.people).sort((a, b) => b[1].n - a[1].n).map(([k, o]) => { const n = now.get(k)?.visits || 0; return '<button type="button" class="cchip' + (n ? "" : " zero") + '" data-cp="' + esc(k) + '" aria-pressed="' + sel.has(k) + '">' + esc(o.l) + "<small>" + n + "</small></button>"; }).join("");
      el.scrollLeft = at;
      edge();
    };
    return row;
  }

  document.addEventListener("keydown", e => {
    if (S.tab !== "people" || e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".modal") || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const d = e.code === "KeyJ" ? 1 : e.code === "KeyK" ? -1 : 0;
    if (d && step(d)) { e.preventDefault(); toTop(); }
  });

  return { strip, roster, stepper, click, seal, all };
})();
