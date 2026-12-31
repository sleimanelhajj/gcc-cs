/* Runs beside the page, so unpacking never freezes it. Takes gzip parts, gives
 * back what the game reads: plain bytes, raw meshes or decoded pictures. */
"use strict";
async function plain(parts) {
  const s = new Blob(parts).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
// Reverse of Pipeline/web/squeeze.py.
function columns(A, S) {
  const c = [[0, 0, 8, 2], [0, 2, 8, 2], [0, 4, 8, 2], [8, 0, 4, 2], [8, 2, 4, 2], [0, 6, 8, 2]];
  for (let k = 4; k < A; k += 2) c.push([12, k, A, 2]);
  for (let k = 0; k < 4; k++) c.push([12, k, A, 1]);
  for (let k = 0; k < S; k += 2) c.push([12 + A, k, S, 2]);
  return c;
}
function town(d) {
  const n = new DataView(d.buffer).getUint32(0, true);
  const info = JSON.parse(new TextDecoder().decode(d.subarray(4, 4 + n))), G = info.groups;
  let I = 0, W = 0, L = 0, size = 0; const shapes = new Map();
  for (const g of G) {
    const N = g.vertex_count, A = g.A || 8, S = g.S || 0, key = A + "," + S;
    g.at = size; g.vertex = N * 12; g.attribute = N * A; g.skin = N * S; g.index = g.index_count * g.wide;
    size += (12 + A + S) * N + g.index;
    for (const l of g.lods || []) { size += l[1] * 2; L += l[1]; }
    size += -size & 3; I += g.index_count; if (g.wide === 4) W += g.index_count;
    if (!shapes.has(key)) shapes.set(key, []); shapes.get(key).push(g);
  }
  const out = new Uint8Array(size), un = z => z & 1 ? -((z + 1) >> 1) : z >> 1;
  let o = 4 + n;
  for (const set of shapes.values()) {
    let V = 0; for (const g of set) V += g.vertex_count;
    for (const [base, off, st, wd] of columns(set[0].A || 8, set[0].S || 0)) {
      let a = o, b = o + V;
      for (const g of set) {
        const N = g.vertex_count; let p = g.at + base * N + off, c = 0;
        if (wd === 2) for (let i = 0; i < N; i++, p += st) { c = (c + un(d[a++] | d[b++] << 8)) & 65535; out[p] = c; out[p + 1] = c >> 8; }
        else for (let i = 0; i < N; i++, p += st) { c = (c + un(d[a++])) & 255; out[p] = c; }
      }
      o += V * wd;
    }
  }
  let lo = o, hi = o + I, top = o + 2 * I, la = top + W, lb = la + L;
  for (const g of G) {
    const N = g.vertex_count, big = g.wide === 4; let next = 0, p = g.at + (12 + (g.A || 8) + (g.S || 0)) * N;
    for (let i = 0; i < g.index_count; i++) {
      const x = next - (d[lo++] | d[hi++] << 8 | (big ? d[top++] << 16 : 0)); if (x === next) next++;
      out[p++] = x; out[p++] = x >> 8; if (big) { out[p++] = x >> 16; out[p++] = 0; }
    }
    for (const l of g.lods || []) { let c = 0; for (let i = 0; i < l[1]; i++) { c = (c + un(d[la++] | d[lb++] << 8)) & 65535; out[p++] = c; out[p++] = c >> 8; } l[1] *= 2; }
  }
  const head = new TextEncoder().encode(JSON.stringify(info)), pad = -head.length & 3;
  const all = new Uint8Array(4 + head.length + pad + size);
  new DataView(all.buffer).setUint32(0, head.length + pad, true);
  all.set(head, 4); all.fill(32, 4 + head.length, 4 + head.length + pad); all.set(out, 4 + head.length + pad);
  return all;
}
// Reverse of Pipeline/web/soup.py: corner positions in metres, three per triangle.
function soup(d) {
  const w = new DataView(d.buffer), V = w.getUint32(0, true), N = w.getUint32(4, true), v = new Float32Array(V * 3), out = new Float32Array(N * 3);
  for (let k = 0; k < 3; k++) {
    let c = 0, a = 8 + k * 4 * V;
    for (let i = 0; i < V; i++, a++) { const z = (d[a] | d[a + V] << 8 | d[a + 2 * V] << 16 | d[a + 3 * V] << 24) >>> 0; c += z & 1 ? -((z + 1) / 2) : z / 2; v[i * 3 + k] = c / 1000; }
  }
  let next = 0, a = 8 + 12 * V;
  for (let i = 0; i < N; i++, a++) { const back = d[a] | d[a + N] << 8 | d[a + 2 * N] << 16, x = next - back; if (x === next) next++; out.set(v.subarray(x * 3, x * 3 + 3), i * 3); }
  return new Uint8Array(out.buffer);
}
async function pixels(bytes) {
  const b = await createImageBitmap(new Blob([bytes], {type: "image/webp"}), {colorSpaceConversion: "none", premultiplyAlpha: "none"});
  const c = new OffscreenCanvas(b.width, b.height), x = c.getContext("2d", {willReadFrequently: true});
  x.drawImage(b, 0, 0); b.close();
  return x.getImageData(0, 0, c.width, c.height);
}
function chain(first, n) { // the picture followed by every half-size copy
  let total = 0; for (let k = n; k; k >>= 1) total += k * k * 4;
  const out = new Uint8Array(total); out.set(first);
  let from = 0, to = n * n * 4;
  for (let k = n; k > 1; k >>= 1) {
    const row = k * 4, h = k >> 1; let p = to;
    for (let y = 0; y < h; y++) for (let x = 0, a = from + y * 2 * row; x < h; x++, a += 8)
      for (let c = 0; c < 4; c++, p++) out[p] = (out[a + c] + out[a + 4 + c] + out[a + row + c] + out[a + row + 4 + c] + 2) >> 2;
    from = to; to += h * h * 4;
  }
  return out;
}
async function surfaces(d) {
  const n = new DataView(d.buffer).getUint32(0, true), sizes = JSON.parse(new TextDecoder().decode(d.subarray(4, 4 + n)));
  let at = 4 + n; const parts = sizes.map(s => d.subarray(at, at += s)), half = sizes.length / 2;
  let side = 0;
  const done = await Promise.all(parts.map(async (b, i) => {
    const im = await pixels(b), s = im.data;
    if (i < half) { side = im.width; return chain(s, im.width); }
    const k = im.width >> 1, q = new Uint8Array(k * k * 4), W = im.width * 4, off = [0, k * 4, k * W, k * W + k * 4];
    for (let y = 0, p = 0; y < k; y++) for (let x = 0; x < k; x++) for (let c = 0; c < 4; c++) q[p++] = s[off[c] + y * W + x * 4];
    return chain(q, k);
  }));
  const each = done[0].length, all = new Uint8Array(8 + each * done.length), v = new DataView(all.buffer);
  if (!side || done.some(data => data.length !== each)) throw Error('Texture layer resolution differs');
  v.setUint32(0, side, true); v.setUint32(4, half, true);
  done.forEach((p, i) => all.set(p, 8 + i * each));
  return all;
}
onmessage = async ({data: {id, parts, kind}}) => {
  try {
    let d = await plain(parts);
    if (kind === "town") d = town(d); else if (kind === "soup") d = soup(d); else if (kind === "surfaces") d = await surfaces(d);
    postMessage({id, bytes: d}, [d.buffer]);
  } catch (e) { postMessage({id, error: String(e && e.message || e)}); }
};
