# CubeSense handoff

## Where to resume

Start with the Learn mode demo in index.html. The coach groups turns by the piece or pattern they solve. “Find target” changes the view, “Preview result” shows the group outcome, and Space records a completed turn. Switching to Performance replans from the confirmed state. The camera only runs during capture. Scanning opens in free scan and face by face scan sits behind it.

## Next release

1. Run a live camera pass in Chrome and Safari. Test a printed white cap, mixed lighting, red versus orange, repeated faces, arbitrary rotation and recovery after a wrong turn. Confirm that closing capture stops the stream. Keep camera fixtures synthetic unless their owner explicitly permits publication.
2. Test a complete bilingual lesson on a narrow screen. Confirm that preview, undo, grip changes and language changes preserve the intended physical state. Check the English labels at 200% zoom.
3. Add a prediction prompt before each group. Let the learner guess the destination, then show the piece before and after. Track whether the learner can solve a second example without reading the turn list.
4. Benchmark short solutions on a reproducible set of scrambles. Report search time and length separately. Never label a route optimal without a lower bound that matches its length.
5. Take free scan beyond one cube and one room. Test daylight, dim light, a stickered cube and a dark background. Use the relative position of faces seen in the same frame so that the one sticker question is never needed. Faces seen at a steep angle and a printed white center are still rarely read directly and rely on the legality fill.

The current build is self-contained. Keep instructional mode independent from short-path search. Live-device testing and visual layout checks remain open.
