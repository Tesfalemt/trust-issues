# Trust Issues

**Play: https://tesfalemt.github.io/trust-issues/**

A free browser platformer that lies to you. Just walk to the door: the floor vanishes,
spikes move, walls shove you and the door runs away.

- **31 levels in 8 chapters**: Firm Ground, Pointy, Rude Walls, Shiny, Wires Crossed, Boing & Bend, Exit Strategy, Everything Lies.
- **Race a friend on one keyboard**: split screen, best of five, each player can drop 2 traps a round on the other (S / ↓).
- **Race a friend online**: create a room, send the 4-letter code or link, and see your friend as a ghost. Uses PeerJS, so no server of our own.
- Progress is saved in the browser. After 6 deaths on a level you can skip it (K).

One file (`index.html`), no build step. To play locally:

```
python3 -m http.server 8765
```

then open http://localhost:8765.

## Tests

The game engine sits between `/* engine:start */` and `/* engine:end */` and is deterministic.
`tests/levels.test.mjs` loads it in Node, replays a winning input script for every level, and
checks that just holding right fails on the trap levels.

```
node --test tests/levels.test.mjs
```

`node tests/sim.mjs 2-3 "R110 RJ20 R30" 4` traces one attempt (R/L/J held for N frames, N = nothing).
