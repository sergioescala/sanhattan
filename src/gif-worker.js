// Self-contained GIF89a encoder running in a Web Worker.
function gifPalette(rgba) {
  const buckets = new Map();
  for (let i = 0; i < rgba.length; i += 16) {
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    let x = buckets.get(k);
    if (!x) { x = [0, 0, 0, 0]; buckets.set(k, x); }
    x[0] += r; x[1] += g; x[2] += b; x[3]++;
  }
  const cells = Array.from(buckets.values(), ([r, g, b, n]) => [Math.round(r / n), Math.round(g / n), Math.round(b / n), n]);
  const zone = c => {
    const lo = [255, 255, 255];
    const hi = [0, 0, 0];
    let pixels = 0;
    for (const a of c) {
      pixels += a[3];
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], a[k]);
        hi[k] = Math.max(hi[k], a[k]);
      }
    }
    const ranges = hi.map((v, k) => v - lo[k]);
    const axis = ranges.indexOf(Math.max(...ranges));
    return { c, axis, pixels, score: c.length > 1 ? ranges[axis] * Math.pow(pixels, 0.42) : 0 };
  };
  const zones = [zone(cells)];
  while (zones.length < 256) {
    let i = 0;
    for (let j = 1; j < zones.length; j++) if (zones[j].score > zones[i].score) i = j;
    const { c, axis, pixels, score } = zones[i];
    if (!score) break;
    c.sort((a, b) => a[axis] - b[axis]);
    let j = 0;
    let k = 0;
    while (j < c.length - 1 && k < pixels * 0.5) k += c[j++][3];
    if (!j) j = 1;
    zones[i] = zone(c.slice(0, j));
    zones.push(zone(c.slice(j)));
  }
  const palette = new Uint8Array(768);
  zones.forEach(({ c, pixels }, i) => {
    let r = 0, g = 0, b = 0;
    for (const [x, y, z, n] of c) { r += x * n; g += y * n; b += z * n; }
    palette[i * 3] = Math.round(r / pixels);
    palette[i * 3 + 1] = Math.round(g / pixels);
    palette[i * 3 + 2] = Math.round(b / pixels);
  });
  const cache = new Int16Array(32768).fill(-1);
  const indices = frame => {
    const output = new Uint8Array(frame.length / 4);
    for (let i = 0, j = 0; i < frame.length; i += 4, j++) {
      const r = frame[i], g = frame[i + 1], b = frame[i + 2];
      const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      if (cache[k] >= 0) { output[j] = cache[k]; continue; }
      let best = 1e9, index = 0;
      for (let p = 0; p < zones.length; p++) {
        const a = r - palette[p * 3];
        const c = g - palette[p * 3 + 1];
        const d = b - palette[p * 3 + 2];
        const q = a * a * 0.9 + c * c * 1.2 + d * d * 0.96;
        if (q < best) { best = q; index = p; }
      }
      output[j] = cache[k] = index;
    }
    return output;
  };
  return { palette, indices };
}

export function createGifBuilder(w, h, first, delayCs = 17) {
  const { palette, indices } = gifPalette(first);
  const le = n => [n & 255, (n >> 8) & 255];
  const chunks = [];
  const add = (...v) => chunks.push(Uint8Array.from(v));
  add(71, 73, 70, 56, 57, 97, ...le(w), ...le(h), 247, 0, 0);
  chunks.push(palette);
  add(33, 255, 11, 78, 69, 84, 83, 67, 65, 80, 69, 50, 46, 48, 3, 1, 0, 0, 0);
  let ended = false;

  function encode(pixels) {
    const map = new Map();
    const bytes = [];
    let n = 258, bits = 9, acc = 0, used = 0;
    const emit = code => {
      acc |= code << used;
      used += bits;
      while (used >= 8) { bytes.push(acc & 255); acc >>>= 8; used -= 8; }
      if (n > (1 << bits) - 1 && bits < 12) bits++;
    };
    emit(256);
    let prefix = pixels[0];
    for (let i = 1; i < pixels.length; i++) {
      const c = pixels[i];
      const key = prefix * 256 + c;
      const hit = map.get(key);
      if (hit !== undefined) { prefix = hit; continue; }
      emit(prefix);
      if (n < 4096) map.set(key, n++);
      else { emit(256); map.clear(); n = 258; bits = 9; }
      prefix = c;
    }
    emit(prefix);
    emit(257);
    if (used) bytes.push(acc & 255);
    return Uint8Array.from(bytes);
  }

  return {
    frame(rgba) {
      if (ended || rgba.length !== w * h * 4) throw new Error('Invalid GIF frame');
      const body = encode(indices(rgba));
      add(33, 249, 4, 4, ...le(delayCs), 0, 0);
      add(44, 0, 0, 0, 0, ...le(w), ...le(h), 0, 8);
      const data = new Uint8Array(body.length + Math.ceil(body.length / 255) + 1);
      let dest = 0;
      for (let i = 0; i < body.length; i += 255) {
        const part = body.subarray(i, i + 255);
        data[dest++] = part.length;
        data.set(part, dest);
        dest += part.length;
      }
      data[dest] = 0;
      chunks.push(data);
    },
    finish() {
      if (ended) throw new Error('GIF already closed');
      ended = true;
      add(59);
      return new Blob(chunks, { type: 'image/gif' });
    }
  };
}

if (typeof self !== 'undefined' && typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let builder = null;
  let width = 0;
  let height = 0;
  let delayCs = 17;

  self.onmessage = ({ data }) => {
    try {
      if (data.type === 'init') {
        width = data.w;
        height = data.h;
        delayCs = data.delayCs;
        builder = null;
      } else if (data.type === 'frame') {
        const rgba = new Uint8ClampedArray(data.buffer);
        if (!builder) builder = createGifBuilder(width, height, rgba, delayCs);
        builder.frame(rgba);
        self.postMessage({ type: 'ack', index: data.index });
      } else if (data.type === 'finish') {
        const blob = builder.finish();
        builder = null;
        self.postMessage({ type: 'done', blob });
      }
    } catch (error) {
      self.postMessage({ type: 'error', message: error?.message || 'GIF worker error' });
    }
  };
}
