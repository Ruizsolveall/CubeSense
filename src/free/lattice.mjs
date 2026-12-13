// From sticker blobs to faces. A face is a 3x3 grid in the image, described by a model
// that maps grid coordinates (i, j) to pixels and back. The grid starts as a straight
// (affine) lattice through nearby blobs and is upgraded to a perspective one when enough
// blobs support it, because a cube held close to the camera is visibly larger at the near end.
// Reading the nine cells row by row gives the face as seen from outside, up to a quarter turn.
const cross = (a, b) => a[0] * b[1] - a[1] * b[0]

export const tune = {
  reach: 2.7,          // neighbor search radius, in units of sqrt(blob area)
  cell: [1.05, 2.1],   // grid cell area / sticker blob area
  tol: .2,             // how far off a grid point a blob may sit, in cells
  grow: .34,           // same, for a blob next to one already on the grid (before perspective is fitted)
  size: [.4, 2.3],     // blob area relative to the seed blob
  farSize: [.25, 3.2], // same, once perspective is fitted
  shape: .2,           // how different a blob's outline may be from the seed's (0 same, ~.6 another face)
  farShape: .32,
  minBlobs: 4,         // colored blobs needed before a grid is considered at all
  perspective: 6,      // blobs needed before perspective is fitted
  patch: .24,          // sampling radius for cells without a blob, in cells
  logo: .4,            // same for the center cell, wide enough to see around a logo
  cover: .6            // share of a sampled patch that must agree
}

// ---- grid models ----
function affine(o, u, v) {
  const det = cross(u, v)
  return {
    o, u, v, flat: true,
    pos: (i, j) => [o[0] + i * u[0] + j * v[0], o[1] + i * u[1] + j * v[1]],
    at: (x, y) => { const d = [x - o[0], y - o[1]]; return [cross(d, v) / det, cross(u, d) / det] }
  }
}
function solve(A, b) {   // Gaussian elimination with pivoting; A is n x n
  const n = b.length, M = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    if (Math.abs(M[p][c]) < 1e-10) return null
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let r = 0; r < n; r++) if (r != c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k] }
  }
  return M.map((r, i) => r[n] / r[i])
}
// Least squares fit to points { i, j, x, y }. Straight lattice: 6 numbers.
function fitAffine(pts) {
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bx = [0, 0, 0], by = [0, 0, 0]
  for (const p of pts) { const r = [1, p.i, p.j]; for (let a = 0; a < 3; a++) { bx[a] += r[a] * p.x; by[a] += r[a] * p.y; for (let b = 0; b < 3; b++) A[a][b] += r[a] * r[b] } }
  const X = solve(A, bx), Y = solve(A, by)
  return X && Y ? affine([X[0], Y[0]], [X[1], Y[1]], [X[2], Y[2]]) : null
}
// Perspective grid: 8 numbers. Pixels are centered and scaled first to keep the solve stable.
function fitPerspective(pts) {
  const n = pts.length, mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n
  const sc = Math.sqrt(pts.reduce((s, p) => s + (p.x - mx) ** 2 + (p.y - my) ** 2, 0) / n) || 1
  const A = Array.from({ length: 8 }, () => Array(8).fill(0)), b = Array(8).fill(0)
  for (const p of pts) {
    const x = (p.x - mx) / sc, y = (p.y - my) / sc
    for (const [row, rhs] of [[[p.i, p.j, 1, 0, 0, 0, -p.i * x, -p.j * x], x], [[0, 0, 0, p.i, p.j, 1, -p.i * y, -p.j * y], y]])
      for (let a = 0; a < 8; a++) { b[a] += row[a] * rhs; for (let c = 0; c < 8; c++) A[a][c] += row[a] * row[c] }
  }
  const h = solve(A, b)
  if (!h) return null
  // The far end may shrink, but a grid that folds over or explodes within reach is not a face.
  for (const [i, j] of [[-3, -3], [-3, 3], [3, -3], [3, 3]]) { const w = h[6] * i + h[7] * j + 1; if (w < .45 || w > 2.2) return null }
  const m = [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1]
  const det = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6])
  if (Math.abs(det) < 1e-12) return null
  const inv = [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]].map(v => v / det)
  const pos = (i, j) => { const w = m[6] * i + m[7] * j + 1; return [(m[0] * i + m[1] * j + m[2]) / w * sc + mx, (m[3] * i + m[4] * j + m[5]) / w * sc + my] }
  const at = (px, py) => { const x = (px - mx) / sc, y = (py - my) / sc, w = inv[6] * x + inv[7] * y + inv[8]; return [(inv[0] * x + inv[1] * y + inv[2]) / w, (inv[3] * x + inv[4] * y + inv[5]) / w] }
  return { pos, at, flat: false }
}

// ---- which blobs sit on a grid ----
// Stickers on one face share an outline; stickers on another face are skewed differently.
const outline = b => { const tr = b.vxx + b.vyy; return [b.vxx / tr, b.vyy / tr, b.vxy / tr] }
const unlike = (a, b) => { const p = outline(a), q = outline(b); return Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + 2 * (p[2] - q[2]) ** 2) }
function inliers(list, seed, model, t, far = false, reach = 2) {
  const out = [], size = far ? t.farSize : t.size, shape = far ? t.farShape : t.shape
  for (const b of list) {
    if (b.area < size[0] * seed.area || b.area > size[1] * seed.area || unlike(seed, b) > shape) continue
    const [i, j] = model.at(b.x, b.y), ri = Math.round(i), rj = Math.round(j), err = Math.hypot(i - ri, j - rj)
    if (Math.abs(ri) <= reach && Math.abs(rj) <= reach) out.push({ b, i: ri, j: rj, err, x: b.x, y: b.y })
  }
  // One blob per grid point: the closest.
  const byCell = new Map()
  for (const x of out) { const k = x.i + ',' + x.j; if (!byCell.has(k) || byCell.get(k).err > x.err) byCell.set(k, x) }
  const kept = [...byCell.values()], firm = kept.filter(x => x.err < t.tol)
  if (far) return firm
  // Before perspective is known, a blob beside a firm one may sit a little further off.
  const has = (i, j) => firm.some(x => x.i == i && x.j == j)
  return kept.filter(x => x.err < t.tol || (x.err < t.grow && (has(x.i - 1, x.j) || has(x.i + 1, x.j) || has(x.i, x.j - 1) || has(x.i, x.j + 1))))
}
const colored = ins => ins.filter(x => x.b.c != 3).length
const score = ins => ins.reduce((s, x) => s + (x.b.c == 3 ? .5 : 1), 0) - ins.reduce((e, x) => e + x.err, 0) / (ins.length || 1)

// Blob centers alone cannot tell (u, v) from (u, u+v): both describe the same points.
// Sticker outlines can: their edges run along the true u and v.
function trueBasis(g, ins) {
  let m = [0, 0, 0], k = 0
  for (const { b } of ins) if (b.c != 3) { const o = outline(b); m = m.map((x, q) => x + o[q]); k++ }
  if (!k) return g
  m = m.map(x => x / k)
  let u = g.u, v = g.v
  for (let q = 0; q < 8; q++) {   // shorten the basis so the true pair is among the candidates
    if (Math.hypot(...v) < Math.hypot(...u)) [u, v] = [v, u]
    const r = Math.round((u[0] * v[0] + u[1] * v[1]) / (u[0] * u[0] + u[1] * u[1]))
    if (!r) break
    v = [v[0] - r * u[0], v[1] - r * u[1]]
  }
  const sum = [u[0] + v[0], u[1] + v[1]], dif = [u[0] - v[0], u[1] - v[1]]
  let best = null
  for (const [a, b] of [[u, v], [u, sum], [u, dif], [v, sum], [v, dif]]) {
    const xx = a[0] * a[0] + b[0] * b[0], yy = a[1] * a[1] + b[1] * b[1], xy = a[0] * a[1] + b[0] * b[1], tr = xx + yy
    const d = (xx / tr - m[0]) ** 2 + (yy / tr - m[1]) ** 2 + 2 * (xy / tr - m[2]) ** 2
    if (!best || d < best.d) best = { d, a, b }
  }
  return cross(best.a, best.b) < 0 ? affine(g.o, best.b, best.a) : affine(g.o, best.a, best.b)
}

export function faces(img, found, t = tune) {
  const all = found.stickers, chroma = all.filter(b => b.c != 3), used = new Set(), grids = []
  for (let round = 0; round < 3; round++) {
    let best = null
    const pool = all.filter(b => !used.has(b.id))
    for (const s of chroma) {
      if (used.has(s.id)) continue
      const reach = t.reach * Math.sqrt(s.area)
      const near = pool.filter(b => b != s && b.c != 3 && Math.hypot(b.x - s.x, b.y - s.y) < reach && b.area > t.size[0] * s.area && b.area < t.size[1] * s.area && unlike(s, b) <= t.shape)
      for (let a = 0; a < near.length; a++) for (let b = a + 1; b < near.length; b++) {
        const u = [near[a].x - s.x, near[a].y - s.y], v = [near[b].x - s.x, near[b].y - s.y], area = Math.abs(cross(u, v))
        if (area < t.cell[0] * s.area || area > t.cell[1] * s.area || area < .35 * Math.hypot(...u) * Math.hypot(...v)) continue
        const model = affine([s.x, s.y], u, v), ins = inliers(pool, s, model, t), sc = score(ins)
        if (!best || sc > best.sc) best = { sc, s, model, ins }
      }
    }
    if (!best || colored(best.ins) < t.minBlobs) break
    const seed = best.s
    // Straight lattice: refine, settle which pair of directions is the real one, refine again.
    let model = best.model, ins = best.ins
    for (let k = 0; k < 2; k++) { const f = fitAffine(ins); if (!f) break; model = f; ins = inliers(pool, seed, model, t) }
    model = trueBasis(model, ins)
    ins = inliers(pool, seed, model, t)
    for (let k = 0; k < 2; k++) { const f = fitAffine(ins); if (!f) break; model = f; ins = inliers(pool, seed, model, t) }
    // Perspective: refit while it keeps explaining at least as many blobs.
    for (let k = 0; k < 4 && ins.length >= t.perspective; k++) {
      const f = fitPerspective(ins)
      if (!f) break
      const next = inliers(pool, seed, f, t, true, 3)
      if (next.length < ins.length) break
      const grew = next.length > ins.length || model.flat
      model = f; ins = next
      if (!grew) break
    }
    if (colored(ins) < t.minBlobs) break
    for (const x of ins) used.add(x.b.id)
    grids.push({ model, ins, seed })
  }
  return grids.map(g => place(img, found, g, grids.filter(x => x != g), t)).filter(Boolean)
}

// What is at grid point (i, j)? A blob if one sits there, else a vote over a small patch.
function cell(found, width, height, g, i, j, t, center = false) {
  const hit = g.ins.find(x => x.i == i && x.j == j)
  if (hit) return { c: hit.b.c, strong: true }
  const [x0, y0] = g.model.pos(i, j), [xa, ya] = g.model.pos(i + .5, j), [xb, yb] = g.model.pos(i, j + .5)
  const step = 2 * Math.min(Math.hypot(xa - x0, ya - y0), Math.hypot(xb - x0, yb - y0))
  const r = Math.max(2, Math.round((center ? t.logo : t.patch) * step)), votes = [0, 0, 0, 0, 0, 0]
  let n = 0, none = 0
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (dx * dx + dy * dy > r * r) continue
    const x = Math.round(x0 + dx), y = Math.round(y0 + dy)
    n++
    if (x < 0 || y < 0 || x >= width || y >= height) { none++; continue }
    const c = found.label[y * width + x]
    if (c < 0) none++; else votes[c]++
  }
  const top = votes.indexOf(Math.max(...votes))
  if (votes[top] >= t.cover * n) return { c: top, strong: false }
  // A printed logo on the white center: mostly white with a colored mark, never skin or shadow.
  if (center && votes[3] >= .3 * n && votes[3] + votes[5] >= .72 * n) return { c: 3, strong: false }
  return { c: -1, strong: false, empty: none >= t.cover * n }
}

// How well do the pixels agree with a placed grid? In a correct grid the inside of every
// cell is one color (or hidden); in a shifted or skewed one, cells straddle two stickers.
function purity(found, width, height, model, i0, j0) {
  let pure = 0, mixed = 0
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const votes = [0, 0, 0, 0, 0, 0]
    let n = 0
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      const [x, y] = model.pos(i0 + i + a * .1, j0 + j + b * .1), px = Math.round(x), py = Math.round(y)
      n++
      if (px < 0 || py < 0 || px >= width || py >= height) continue
      const c = found.label[py * width + px]
      if (c >= 0) votes[c]++
    }
    const order = votes.map((v, c) => [v, c]).sort((p, q) => q[0] - p[0])
    const logo = i == 1 && j == 1 && (order[0][1] == 3 || order[1][1] == 3)   // white center with a printed mark
    if (order[0][0] >= .8 * n) pure++
    else if (order[1][0] >= .14 * n && !logo) mixed++
  }
  return { pure, mixed }
}

// Choose which 3x3 window of the grid is the face, then read it.
function place(img, found, g, others, t) {
  const is = g.ins.map(x => x.i), js = g.ins.map(x => x.j)
  const lo = [Math.min(...is), Math.min(...js)], hi = [Math.max(...is), Math.max(...js)]
  if (hi[0] - lo[0] > 2 || hi[1] - lo[1] > 2) return null
  const foreign = others.flatMap(o => o.ins.map(x => g.model.at(x.b.x, x.b.y)))
  const options = []
  for (let i0 = hi[0] - 2; i0 <= lo[0]; i0++) for (let j0 = hi[1] - 2; j0 <= lo[1]; j0++) {
    // Another face's stickers cannot lie inside this face.
    if (foreign.some(([i, j]) => i > i0 - .25 && i < i0 + 2.25 && j > j0 - .25 && j < j0 + 2.25)) continue
    const cells = []
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) cells.push(cell(found, img.width, img.height, g, i0 + i, j0 + j, t, i == 1 && j == 1))
    options.push({ i0, j0, cells, known: cells.filter(c => c.c >= 0).length })
  }
  if (!options.length) return null
  options.sort((a, b) => b.known - a.known)
  const pick = options[0], unsure = options.length > 1 && options[1].known == pick.known
  const pts = []
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) pts.push(g.model.pos(pick.i0 + i, pick.j0 + j))
  return { pts, cells: pick.cells.map(c => c.c), strong: pick.cells.map(c => c.strong), blobs: g.ins.length, unsure, perspective: !g.model.flat, ...purity(found, img.width, img.height, g.model, pick.i0, pick.j0) }
}
