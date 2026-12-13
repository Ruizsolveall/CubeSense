// Free-form cube reading, prototype. Pure functions over RGBA pixels, so the same
// code runs in Node (offline scoring) and in the browser.
// Colors are indexed like the app's faces string 'URFDLB':
// 0 yellow, 1 orange, 2 green, 3 white, 4 red, 5 blue.

export const params = {
  // Per color: least saturation and brightness of a sticker pixel. Warm colors are strict
  // because skin is orange-red too, only duller and darker.
  minSat: [.55, .7, .5, 0, .7, .5], minVal: [.42, .42, .25, 0, .42, .25],
  deepSat: .8, deepVal: .24,         // a warm sticker in shadow: darker than skin ever gets at this saturation
  whiteSat: .2, whiteVal: .4,                 // a white sticker pixel, including one in shadow
  hue: [[36, 76], [11, 36], [76, 172], null, [335, 371], [186, 262]],   // degrees; red wraps past 360
  gap: .84, gapRadius: 3,            // a pixel darker than this share of its neighborhood's brightest is a seam
  minArea: 120, maxAreaShare: .06,   // blob size limits (pixels, share of the frame)
  solid: [.8, 1.16]                  // area / area of the matching parallelogram
}

export function hsv(r, g, b) {
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b)
  let h = !d ? 0 : max == r ? (g - b) / d : max == g ? 2 + (b - r) / d : 4 + (r - g) / d
  h = (h * 60 + 360) % 360
  return [h, max ? d / max : 0, max / 255]
}
export function colorOf(r, g, b, p = params) {
  const [h, s, v] = hsv(r, g, b)
  if (s < p.whiteSat && v > p.whiteVal) return 3
  for (let c = 0; c < 6; c++) {
    const range = p.hue[c]
    if (range && ((h >= range[0] && h < range[1]) || (h + 360 >= range[0] && h + 360 < range[1]))) return (s >= p.minSat[c] && v >= p.minVal[c]) || (s >= p.deepSat && v >= p.deepVal) ? c : -1
  }
  return -1
}

// Label every pixel, then group same-colored neighbors into blobs.
export function blobs(img, p = params) {
  const { data, width: w, height: h } = img, n = w * h
  const label = new Int8Array(n), seen = new Int32Array(n).fill(-1), stack = new Int32Array(n), out = []
  // Seams between stickers are thin dark lines. Cutting them keeps neighbors of one color apart.
  const val = new Uint8Array(n), rowMax = new Uint8Array(n), r = p.gapRadius
  for (let i = 0; i < n; i++) val[i] = Math.max(data[4 * i], data[4 * i + 1], data[4 * i + 2])
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let m = 0
    for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) if (val[y * w + k] > m) m = val[y * w + k]
    rowMax[y * w + x] = m
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let m = 0
    for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) if (rowMax[k * w + x] > m) m = rowMax[k * w + x]
    const i = y * w + x
    label[i] = val[i] < p.gap * m ? -1 : colorOf(data[4 * i], data[4 * i + 1], data[4 * i + 2], p)
  }
  for (let start = 0; start < n; start++) {
    const c = label[start]
    if (c < 0 || seen[start] >= 0) continue
    let top = 0, area = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, x0 = w, x1 = 0, y0 = h, y1 = 0
    stack[top++] = start; seen[start] = out.length
    while (top) {
      const i = stack[--top], x = i % w, y = (i - x) / w
      area++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
      if (x > 0 && label[i - 1] == c && seen[i - 1] < 0) { seen[i - 1] = out.length; stack[top++] = i - 1 }
      if (x < w - 1 && label[i + 1] == c && seen[i + 1] < 0) { seen[i + 1] = out.length; stack[top++] = i + 1 }
      if (y > 0 && label[i - w] == c && seen[i - w] < 0) { seen[i - w] = out.length; stack[top++] = i - w }
      if (y < h - 1 && label[i + w] == c && seen[i + w] < 0) { seen[i + w] = out.length; stack[top++] = i + w }
    }
    const x = sx / area, y = sy / area, vxx = sxx / area - x * x, vyy = syy / area - y * y, vxy = sxy / area - x * y
    // A parallelogram with this covariance has area 12 * sqrt(det). Stickers are close to that.
    const solid = area / (12 * Math.sqrt(Math.max(1e-9, vxx * vyy - vxy * vxy)))
    out.push({ id: out.length, c, area, x, y, vxx, vyy, vxy, solid, box: [x0, y0, x1, y1], edge: x0 == 0 || y0 == 0 || x1 == w - 1 || y1 == h - 1 })
  }
  const good = b => b.area >= p.minArea && b.area <= p.maxAreaShare * n && b.solid >= p.solid[0] && b.solid <= p.solid[1] && !b.edge
  return { all: out, stickers: out.filter(good), label, owner: seen }
}
