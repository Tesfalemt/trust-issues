// Every level can be finished, and the obvious approach (hold right) is punished where a level has a trap.
// Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { run, World, LEVELS, DUEL_POOL } from './sim.mjs';

const flaps = (n, gap) => Array.from({ length: n }, () => `RJ2 R${gap}`).join(' ');

/** One known winning input script per level (R/L/J held for N frames; N = nothing). */
const SOLUTIONS = {
  '1-1': 'R78 RJ20 R200',
  '1-2': 'R60 RJ20 R200',
  '1-3': 'R180 RJ20 R200',
  '1-4': 'R96 J14 RJ6 R10 RJ16 R40 RJ30 R80',
  '2-1': 'R70 RJ5 R14 N20 RJ20 R200',
  '2-2': 'R76 L8 N26 R200',
  '2-3': 'R110 RJ20 R30 RJ20 R30 RJ20 R40',
  '2-4': 'R100 RJ16 R20 N50 R12 RJ20 R22 RJ20 R40',
  '3-1': 'R100 J3 N60 RJ20 R100',
  '3-2': 'R54 RJ14 R14 RJ14 R4 N90 RJ14 R12 N4 RJ14 R80',
  '3-3': 'R300',
  '3-4': 'R38 RJ16 R46 RJ16 R24 RJ7 R20 RJ16 R60',
  '4-1': 'R96 RJ20 R200',
  '4-2': 'R58 RJ14 R60 RJ18 R80',
  '4-3': 'R80 RJ20 R80 RJ20 R60',
  '4-4': 'R104 RJ20 R100',
  '5-1': 'R56 L30 LJ20 L48 R16 RJ20 R60',
  '5-2': 'R90 RJ8 R30 RJ8 R100',
  '5-3': 'R76 RJ20 R60 RJ20 R60',
  '5-4': 'R40 RJ1 LJ19 L40 LJ1 RJ19 R40 RJ1 LJ19 L60',
  '6-1': 'R100 RJ20 R100',
  '6-2': 'R50 RJ20 R100',
  '6-3': 'R200',
  '6-4': 'R98 RJ20 R16 RJ20 R100',
  '7-1': 'R200 RJ14 R10 RJ20 R60',
  '7-2': 'R180 L32 LJ14 L28 LJ14 L36 LJ14 L120',
  '7-3': 'R60 RJ14 R20 RJ14 R8 RJ14 R80',
  '7-4': 'R214 N100',
  '8-1': 'R28 RJ14 R76 RJ14 R40 RJ14 R200',
  '8-2': flaps(25, 26),
  '8-3': 'R20 RJ14 R20 RJ14 R32 L20 LJ14 L35 R30 RJ14 R80',
};
/** Levels where running straight at the door is the answer: the trick is that nothing else works. */
const HOLD_RIGHT_OK = new Set(['3-3', '6-2', '6-3']);

test('there are 31 levels with unique ids and a solution for each', () => {
  assert.equal(LEVELS.length, 31);
  assert.equal(new Set(LEVELS.map(l => l.id)).size, LEVELS.length);
  assert.deepEqual(Object.keys(SOLUTIONS).sort(), [...LEVELS.map(l => l.id)].sort());
});

for (const l of LEVELS) {
  test(`${l.id} "${l.title}" can be finished`, () => {
    const r = run(l.id, SOLUTIONS[l.id]);
    assert.ok(r.won, `did not win: ${JSON.stringify(r)}`);
  });
  if (!HOLD_RIGHT_OK.has(l.id)) test(`${l.id} punishes just holding right`, () => {
    assert.equal(run(l.id, 'R900', { tail: 0 }).won, false);
  });
}

test('every level builds with a start, a door and no unknown tiles', () => {
  for (const l of LEVELS) {
    const w = new World(l);
    assert.ok(w.order.some(b => b.t === 'D'), `${l.id} has no door`);
    assert.ok(w.start, `${l.id} has no start`);
  }
});

test('the same script gives the same result every time (needed for online races)', () => {
  const a = run('8-3', SOLUTIONS['8-3']), b = run('8-3', SOLUTIONS['8-3']);
  assert.deepEqual(a, b);
});

test('race levels avoid reversed controls and flipped gravity', () => {
  for (const i of DUEL_POOL) {
    const l = LEVELS[i];
    assert.ok(!(l.trolls || []).some(t => t.do === 'reverse' || t.do === 'gravity'), l.id);
    assert.ok(!(l.flags && (l.flags.flipOnJump || l.flags.flap || l.flags.wrap)), l.id);
  }
  assert.ok(DUEL_POOL.length >= 5);
});

test('race traps are warned about before they can hurt', () => {
  const lvl = LEVELS.find(l => l.id === '1-1');
  const idle = { l: false, r: false, j: false };
  // spike: shows a warning, appears only after 30 frames
  let w = new World(lvl); w.step(idle); w.sabotage('spike');
  const spike = w.order[w.order.length - 1];
  assert.equal(spike.t, '^'); assert.equal(spike.visible, false); assert.equal(w.warn.length, 1);
  for (let i = 0; i < 29; i++) w.step(idle);
  assert.equal(spike.visible, false);
  w.step(idle); assert.equal(spike.visible, true);
  // drop: shakes for 40 frames before falling; standing still under it kills
  w = new World(lvl); w.step(idle); w.sabotage('drop');
  const rock = w.order[w.order.length - 1];
  for (let i = 0; i < 39; i++) w.step(idle);
  assert.equal(rock.oy, 0);
  for (let i = 0; i < 120 && !w.dead; i++) w.step(idle);
  assert.equal(w.dead, true);
  // and stepping aside in time survives
  w = new World(lvl); w.step(idle); w.sabotage('drop');
  for (let i = 0; i < 40; i++) w.step({ l: false, r: true, j: false });
  for (let i = 0; i < 120; i++) w.step(idle);
  assert.equal(w.dead, false);
  // flip: reverses controls for a while, then returns them
  w = new World(lvl); const x0 = w.p.x; w.sabotage('flip');
  for (let i = 0; i < 10; i++) w.step({ l: false, r: true, j: false });
  assert.ok(w.p.x < x0, 'pressing right moves left while flipped');
  for (let i = 0; i < 160; i++) w.step(idle);
  const x1 = w.p.x;
  for (let i = 0; i < 10; i++) w.step({ l: false, r: true, j: false });
  assert.ok(w.p.x > x1, 'controls come back');
});
