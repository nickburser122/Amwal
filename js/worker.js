importScripts("xlsx.js");

onmessage = async e => {
  const { f, isCsv } = e.data;
  try {
    postMessage({ sheets: isCsv ? XL.csv(await f.text()) : await XL.read(await f.arrayBuffer()) });
  } catch (err) {
    postMessage({ error: String(err && err.message || err) });
  }
};
