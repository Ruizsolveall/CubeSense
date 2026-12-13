# CubeSense

A bilingual 3×3 cube coach with free camera scanning, step-by-step 3D lessons and a short-solution mode. Version 1.1.

Open `index.html` in a modern browser. For camera access, use HTTPS or serve this folder locally with `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000. The camera is optional. Try the demo or enter the stickers manually.

## Scanning

Free scan is the default. Turn the cube in front of the camera in any way until every face has shown. There is no frame to fill and no need to hold still. Faces are read as they appear and readings are combined across frames. Cells that were never read are filled in once only one legal cube fits, and the scan then ends by itself. If the six faces fit together in more than one way, the app asks about one sticker.

Face by face scan remains available from the free scan dialog. It calibrates the six colors once, captures one face at a time inside a guide frame, and offers manual entry. The app falls back to it when the camera cannot be opened.

Free scan uses fixed color thresholds tuned on one stickerless cube under indoor light. Use face by face scan if your cube or lighting reads poorly.

## Use

The interface opens in English. The language button switches to Chinese and the choice is remembered.

Video frames are processed locally. The browser stores color calibration and progress. Press Space after completing each turn. Rescan if you lose track. Performance mode favors shorter solutions without guaranteeing the shortest path.

## Development

Edit the files under `src/`. The free scan reader lives in `src/free/` as ES modules, with its dialog in `src/free.js`. Run `node build.mjs` to assemble the standalone app. Run `node build.mjs --check` and `node test.cjs` before committing. These checks use Node.js without third-party packages. They exercise orientation recovery, simulated capture, solver replay, mode changes and free scan on drawn faces with a DOM stub. For release checks on real devices see [the handoff plan](PLAN.md).
