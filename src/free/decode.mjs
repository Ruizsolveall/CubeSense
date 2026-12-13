// From six partly read faces to whole cube states. A cube is 8 corner pieces and 12 edge
// pieces with fixed color combinations, so cells that were never read can often be worked
// out from the ones that were. Input: six faces indexed by center color (0..5 = U R F D L B),
// each nine color indices or -1, each in an unknown quarter turn. Output: every legal state
// that agrees with the input, as 54-letter strings in the app's own format.
const letters = 'URFDLB', turn = [6, 3, 0, 7, 4, 1, 8, 5, 2]
const norm = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d]

// Facelet geometry, the same construction the app uses.
const tiles = []
for (let f = 0; f < 6; f++) for (let k = 0; k < 9; k++) {
  const n = norm[f], up = f == 0 ? norm[5] : f == 3 ? norm[2] : norm[0], r = cross(up, n)
  tiles.push({ f, n, p: n.map((x, q) => x + r[q] * (k % 3 - 1) + up[q] * (1 - Math.floor(k / 3))) })
}
// Slots: the facelets of each corner (3) and edge (2), in a fixed order.
// Corners start on U/D and go round with one handedness; edges start on U/D, else F/B.
const slots = { 3: [], 2: [] }
const byPlace = new Map()
tiles.forEach((t, i) => { const k = t.p.join(); byPlace.set(k, [...(byPlace.get(k) || []), i]) })
for (const group of byPlace.values()) {
  if (group.length < 2) continue
  const a = group.slice().sort((x, y) => 'UDFBRL'.indexOf(letters[tiles[x].f]) - 'UDFBRL'.indexOf(letters[tiles[y].f]))
  if (a.length == 3 && dot(cross(tiles[a[0]].n, tiles[a[1]].n), tiles[a[2]].n) < 0) [a[1], a[2]] = [a[2], a[1]]
  slots[a.length].push(a)
}
// Pieces: the colors a slot shows on a solved cube.
const pieces = { 3: slots[3].map(s => s.map(i => tiles[i].f)), 2: slots[2].map(s => s.map(i => tiles[i].f)) }

const spin = (cells, k) => { let c = cells; for (; k > 0; k--) c = turn.map(i => c[i]); return c }

function solveFacelets(seen, limit, out) {
  // Candidates for each slot: [piece, twist] pairs that agree with what was seen there.
  const items = []
  for (const size of [3, 2]) for (let s = 0; s < slots[size].length; s++) {
    const want = slots[size][s].map(i => seen[i]), options = []
    for (let p = 0; p < pieces[size].length; p++) for (let t = 0; t < size; t++) {
      if (want.every((c, k) => c < 0 || c == pieces[size][p][(k + t) % size])) options.push([p, t])
    }
    if (!options.length) return
    items.push({ size, s, options })
  }
  items.sort((a, b) => a.options.length - b.options.length)
  const used = { 3: new Array(8).fill(false), 2: new Array(12).fill(false) }, place = { 3: new Array(8), 2: new Array(12) }
  const twist = { 3: 0, 2: 0 }
  const parity = perm => { let p = 0; for (let i = 0; i < perm.length; i++) for (let j = i + 1; j < perm.length; j++) if (perm[i] > perm[j]) p ^= 1; return p }
  function walk(k) {
    if (out.size >= limit) return
    if (k == items.length) {
      if (twist[3] % 3 || twist[2] % 2 || parity(place[3].map(x => x[0])) != parity(place[2].map(x => x[0]))) return
      const full = seen.slice()
      for (const size of [3, 2]) slots[size].forEach((slot, s) => slot.forEach((i, q) => full[i] = pieces[size][place[size][s][0]][(q + place[size][s][1]) % size]))
      out.add(full.map(c => letters[c]).join(''))
      return
    }
    const { size, s, options } = items[k]
    for (const [p, t] of options) {
      if (used[size][p]) continue
      used[size][p] = true; place[size][s] = [p, t]; twist[size] += t
      walk(k + 1)
      used[size][p] = false; twist[size] -= t
    }
  }
  walk(0)
}

export function decode(faces, limit = 6) {
  const out = new Set()
  // A face that reads the same after a turn does not need that turn tried again.
  const turns = faces.map(f => { const seenKeys = new Set(), list = []; for (let k = 0; k < 4; k++) { const c = spin(f, k), key = c.join(); if (!seenKeys.has(key)) { seenKeys.add(key); list.push(c) } } return list })
  const pick = new Array(6)
  function choose(f) {
    if (out.size >= limit) return
    if (f == 6) {
      const seen = new Array(54)
      for (let q = 0; q < 6; q++) for (let k = 0; k < 9; k++) seen[q * 9 + k] = k == 4 ? q : pick[q][k]
      return solveFacelets(seen, limit, out)
    }
    for (const c of turns[f]) { pick[f] = c; if (compatible(pick, f)) choose(f + 1) }
  }
  choose(0)
  return [...out]
}

// Cheap early test while faces are still being chosen: every slot whose facelets all lie on
// faces chosen so far must match some piece.
const slotList = [...slots[3].map(s => ({ s, size: 3 })), ...slots[2].map(s => ({ s, size: 2 }))]
function compatible(pick, upTo) {
  for (const { s, size } of slotList) {
    if (!s.some(i => tiles[i].f == upTo) || s.some(i => tiles[i].f > upTo)) continue
    const want = s.map(i => pick[tiles[i].f][i % 9])
    if (want.includes(-1)) continue
    let ok = false
    for (let p = 0; p < pieces[size].length && !ok; p++) for (let t = 0; t < size && !ok; t++) ok = want.every((c, k) => c == pieces[size][p][(k + t) % size])
    if (!ok) return false
  }
  return true
}
