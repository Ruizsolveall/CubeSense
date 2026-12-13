// Combine face readings from many frames into six faces, then into one cube state.
// `decode` (lib/decode.mjs) fills unread cells from what a legal cube allows.
// A reading is { cells: nine color indices or -1 }, already known to be a rotation of the
// real face. Readings of the same face (same center) are turned to agree, then voted.
const turn = [6, 3, 0, 7, 4, 1, 8, 5, 2], letters = 'URFDLB'
const spin = (cells, k) => { let c = cells; for (; k > 0; k--) c = turn.map(i => c[i]); return c }

export const rule = { minVotes: 2, share: .7, minCells: 36 }

export function fuse(frames, decode, r = rule) {
  const votes = Array.from({ length: 6 }, () => Array.from({ length: 9 }, () => [0, 0, 0, 0, 0, 0])), reads = [0, 0, 0, 0, 0, 0]
  const top = v => { const m = Math.max(...v); return m ? v.indexOf(m) : -1 }
  for (const faces of frames) for (const f of faces) {
    const c = f.cells[4], seen = votes[c].map(top)
    let best = 0, bestScore = -Infinity
    for (let k = 0; k < 4; k++) {
      const t = spin(f.cells, k)
      const score = t.reduce((s, x, i) => s + (x < 0 || seen[i] < 0 ? 0 : x == seen[i] ? 1 : -1), 0)
      if (score > bestScore) { bestScore = score; best = k }
    }
    spin(f.cells, best).forEach((x, i) => { if (x >= 0) votes[c][i][x]++ })
    reads[c]++
  }
  const faces = votes.map(face => face.map(v => {
    const n = v.reduce((a, b) => a + b, 0), m = Math.max(...v)
    return m >= r.minVotes && m >= r.share * n ? v.indexOf(m) : -1
  }))
  const done = faces.map(f => !f.includes(-1)), known = faces.reduce((n, f) => n + f.filter(x => x >= 0).length, 0)
  let state = null, note = done.filter(Boolean).length + '/6 faces complete, ' + known + '/54 cells read'
  // Let the cube's own rules fill what was not read. Worth trying once most of it is known.
  if (decode && known >= r.minCells) {
    const options = decode(faces.map((f, c) => f.map((x, k) => k == 4 ? c : x)))
    note += ', ' + (options.length >= 6 ? 'many' : options.length) + ' legal state' + (options.length == 1 ? '' : 's')
    if (options.length == 1) state = options[0]
    else if (options.length) state = options
  }
  return { faces, reads, done, state, note }
}
