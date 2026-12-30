// Coins, drawn as SVG and coloured by CSS variables so they follow the theme.
// The total card stacks them from the real amounts: one stack per month (or day), oldest on the right.
const COINS = (() => {
  const TOP = 12, COLS = 9;
  let before = [];

  // y is the centre of the coin's face; the edge hangs th below it.
  const coin = (x, y, rx, ry, th, cls, delay) =>
    '<g class="cn ' + cls + '"' + (delay == null ? "" : ' style="--d:' + Math.round(delay) + 'ms"') + '><path class="cn-s" d="M' + (x - rx) + " " + y + "v" + th + "a" + rx + " " + ry + " 0 0 0 " + rx * 2 + " 0v" + -th + 'z"/><ellipse class="cn-r" cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"/><ellipse class="cn-f" cx="' + x + '" cy="' + y + '" rx="' + rx * .68 + '" ry="' + ry * .64 + '"/></g>';

  const pile = (x, floor, n, rx, ry, th, cls, from, wait) => {
    let h = "";
    for (let j = 0; j < n; j++) h += coin(x, floor - ry - th * (j + 1), rx, ry, th, cls + (j < from ? "" : " drop"), j < from ? null : wait + (j - from) * 32);
    return h;
  };

  // Only coins that were not there before fall in, so a filter change adds to the stacks instead of restarting them.
  function stacks(values) {
    const a = (values || []).map(Number).filter(n => isFinite(n) && n >= 0).slice(-COLS), max = Math.max(0, ...a);
    if (!max) { before = []; return ""; }
    const step = 62, W = a.length * step, H = TOP * 11 + 34, top = a.indexOf(max);
    const n = a.map(v => v ? Math.max(1, Math.round(v / max * TOP)) : 0), old = before.length === n.length ? before : [];
    before = n;
    return '<svg class="stacks" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMinYMax meet" aria-hidden="true" focusable="false">' +
      n.map((c, i) => pile(W - step * (i + .5), H - 2, c, 27, 9, 11, i === top ? "rose" : "gold", old[i] || 0, i * 40)).join("") + "</svg>";
  }

  // Start screen: three counted stacks, and one millime rolling in to join them.
  function scene() {
    const f = 540;
    return '<svg class="scene" viewBox="0 112 560 476" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">' +
      '<rect class="tray" x="8" y="' + (f - 12) + '" width="544" height="34" rx="17"/>' +
      pile(84, f, 14, 56, 18, 22, "gold", 0, 0) + pile(198, f, 7, 56, 18, 22, "rose", 0, 160) + pile(306, f, 3, 56, 18, 22, "pale", 0, 300) +
      '<g class="hover">' + coin(198, 292, 56, 18, 22, "gold") + "</g>" +
      '<g class="roll"><circle class="big-s" cx="426" cy="412" r="122"/><circle class="big-r" cx="426" cy="412" r="115"/><circle class="big-f" cx="426" cy="412" r="83"/>' +
      '<text class="big-n" x="426" y="424" text-anchor="middle">1</text><text class="big-t" x="426" y="459" text-anchor="middle">مليم</text></g></svg>';
  }

  const empty = () => '<svg class="empty-art" viewBox="0 0 160 84" aria-hidden="true" focusable="false"><rect class="tray" x="6" y="58" width="148" height="18" rx="9"/>' + coin(80, 42, 32, 10, 13, "pale") + "</svg>";

  // The same person always gets the same coin.
  function tone(key) {
    let h = 0;
    for (const c of String(key)) h = (h * 31 + c.codePointAt(0)) >>> 0;
    return "t" + h % 4;
  }
  return { stacks, scene, empty, tone };
})();
