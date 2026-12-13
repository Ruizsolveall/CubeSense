# CubeSense

A bilingual 3×3 cube coach with mirrored webcam capture, color calibration, step-by-step 3D lessons and a short-solution mode.

Open `index.html` in a modern browser. For camera access, use HTTPS or serve this folder locally with `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000. The camera is optional. Try the demo or enter the stickers manually.

Video frames are processed locally. The browser stores color calibration and progress. Press Space after completing each turn. Rescan if you lose track. Performance mode favors shorter solutions without guaranteeing the shortest path.

## Development

Edit the files under `src/`. Run `node build.mjs` to assemble the standalone app. Run `node build.mjs --check` and `node test.cjs` before committing. These checks use Node.js without third-party packages. They exercise orientation recovery, simulated capture, solver replay and mode changes with a DOM stub. For release checks on real devices see [the handoff plan](PLAN.md).
