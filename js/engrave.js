// Banknote line engraving, drawn live on canvas.
// The rosette takes its outline from real amounts, so every period and every person has its own figure.
const ENGRAVE = (() => {
  const TAU = Math.PI * 2, STEPS = 288, SLOTS = 48, FRAME = 33;
  const COS = new Float32Array(STEPS + 1), SIN = new Float32Array(STEPS + 1);
  for (let i = 0; i <= STEPS; i++) { COS[i] = Math.cos(i / STEPS * TAU); SIN[i] = Math.sin(i / STEPS * TAU); }
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const live = new Map(), memory = {};
  let raf = 0, last = 0, seen = null, sized = null;

  // Any list of amounts becomes a closed, smooth outline between .3 and 1.
  function outline(list) {
    const a = (list || []).map(Number).filter(n => isFinite(n) && n >= 0);
    if (a.length < 2) return new Float32Array(SLOTS).fill(.7);
    const max = Math.max(...a) || 1, out = new Float32Array(SLOTS);
    for (let i = 0; i < SLOTS; i++) {
      const x = i / SLOTS * a.length, k = Math.floor(x), f = (1 - Math.cos((x - k) * Math.PI)) / 2;
      out[i] = .3 + .7 * (a[k % a.length] * (1 - f) + a[(k + 1) % a.length] * f) / max;
    }
    return out;
  }
  const env = new Float32Array(STEPS + 1);
  function spread(cur) {
    for (let i = 0; i <= STEPS; i++) {
      const x = i / STEPS * SLOTS, k = Math.floor(x), f = x - k;
      env[i] = cur[k % SLOTS] * (1 - f) + cur[(k + 1) % SLOTS] * f;
    }
  }

  function rosette(g, cx, cy, R, t, lines, petals, step) {
    for (let way = -1; way <= 1; way += 2) for (let k = 0; k < lines; k++) {
      const u = k / (lines - 1), base = R * (.16 + .68 * u), amp = R * .15 * (.3 + .7 * Math.sin(Math.PI * u));
      g.beginPath();
      for (let i = 0; i <= STEPS; i += step) {
        const e = env[i], r = base * (.8 + .2 * e) + amp * e * Math.sin(petals * i / STEPS * TAU + way * (u * 4.2 + t));
        i ? g.lineTo(cx + r * COS[i], cy + r * SIN[i]) : g.moveTo(cx + r, cy);
      }
      g.stroke();
    }
  }
  function ribbon(g, w, h, t, lines) {
    for (let k = 0; k < lines; k++) {
      const u = k / (lines - 1);
      g.beginPath();
      for (let x = -10; x <= w + 10; x += 9) {
        const a = x / Math.max(w, 420) * TAU;
        const y = h * .5 + h * .4 * Math.sin(a * .8 + t * .5 + u * 1.5) * Math.cos(a * .45 - t * .3 + u) + (u - .5) * h * .22 * Math.cos(a * .9 + t * .2);
        x > -10 ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
  }

  // Colour-shifting ink: verdigris, brass and slate trade places slowly.
  function ink(g, w, h, t) {
    const s = Math.sin(t * .35) * .16, p = g.createLinearGradient(0, h, w, 0);
    p.addColorStop(0, "#7fb5c4");
    p.addColorStop(.42 + s, "#9fd3c4");
    p.addColorStop(.78 + s, "#d9c08e");
    p.addColorStop(1, "#8fc4b6");
    return p;
  }

  function draw(o) {
    const { cv, g, kind, mem } = o, w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    spread(mem.cur);
    const t = mem.t + mem.lean;
    if (kind === "seal") {
      g.strokeStyle = getComputedStyle(cv).color;
      g.lineWidth = .7; g.globalAlpha = .75;
      rosette(g, w / 2, h / 2, Math.min(w, h) * .53, .6, w > 100 ? 11 : 7, 12, 2);
      return;
    }
    g.strokeStyle = ink(g, w, h, t);
    g.lineWidth = .75;
    const start = kind === "start";
    g.globalAlpha = start ? .34 : .24;
    ribbon(g, w, h, t, start ? 30 : 22);
    g.globalAlpha = start ? .62 : .55;
    if (start) rosette(g, w * .5, h * .5, Math.min(w, h) * (.5 + .05 * mem.lift), t, 21, 16, 1);
    else {
      const small = w < 620, R = small ? h * .62 : Math.min(h * .82, w * .27);
      rosette(g, small ? w * .1 : Math.max(R * .86, w * .2), h * .5, R, t, 19, 14, 1);
    }
  }

  function tick(now) {
    raf = 0;
    let moving = false;
    const due = now - last >= FRAME, dt = Math.min(.1, (now - last) / 1000);
    for (const [cv, o] of live) {
      if (!cv.isConnected) { live.delete(cv); seen.unobserve(cv); sized.unobserve(cv); continue; }
      if (o.kind === "seal" || !o.visible || calm.matches) continue;
      moving = true;
      if (!due) continue;
      const m = o.mem, lift = document.body.classList.contains("dragging") ? 1 : 0;
      m.t += dt * (.11 + .3 * m.lift);
      m.lift += (lift - m.lift) * .08;
      m.lean += (m.aim - m.lean) * .05;
      for (let i = 0; i < SLOTS; i++) m.cur[i] += (o.want[i] - m.cur[i]) * .09;
      draw(o);
    }
    if (due) last = now;
    if (moving) wake();
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

  function mount(cv) {
    let g = null;
    try { g = cv.getContext("2d"); } catch (e) {}
    if (!g) { cv.dataset.off = "1"; return; }
    if (!seen) {
      seen = new IntersectionObserver(es => { for (const e of es) { const o = live.get(e.target); if (o) o.visible = e.isIntersecting; } wake(); });
      sized = new ResizeObserver(es => { for (const e of es) { const o = live.get(e.target); if (o) draw(o); } });
    }
    const kind = cv.dataset.eng, want = outline((cv.dataset.v || "").split(","));
    // The figure survives a re-render, so a filter change reshapes it instead of restarting it.
    const mem = kind === "seal" ? { cur: want, t: 0, lean: 0, aim: 0, lift: 0 } : memory[kind] || (memory[kind] = { cur: want.slice(), t: 2, lean: 0, aim: 0, lift: 0 });
    if (calm.matches) mem.cur = want.slice();
    const o = { cv, g, kind, want, mem, visible: true };
    live.set(cv, o);
    draw(o);
    seen.observe(cv);
    sized.observe(cv);
    wake();
  }
  const scan = () => document.querySelectorAll("canvas[data-eng]:not([data-off])").forEach(cv => { if (!live.has(cv)) mount(cv); });
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });

  addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    for (const k in memory) memory[k].aim = (e.clientX / innerWidth - .5) * .9;
  }, { passive: true });

  const canvas = (kind, values, cls) => '<canvas class="' + (cls || kind) + '" data-eng="' + kind + '" data-v="' + (values || []).map(n => Math.round(n)).join(",") + '" aria-hidden="true"></canvas>';
  const redraw = () => requestAnimationFrame(() => { for (const o of live.values()) draw(o); });
  return { canvas, redraw };
})();
