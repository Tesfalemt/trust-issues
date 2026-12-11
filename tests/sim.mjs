// Loads the game's engine (between /* engine:start */ and /* engine:end */ in index.html) into Node
// and replays input scripts against it. The engine is deterministic, so a script that wins once always wins.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const html = fs.readFileSync(path.join(here, '..', 'index.html'), 'utf8');
const src = html.slice(html.indexOf('/* engine:start */'), html.indexOf('/* engine:end */'));
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${src}\nthis.out = { World, LEVELS, CHAPTERS, DUEL_POOL, T, P, W, H };`, ctx);
export const { World, LEVELS, CHAPTERS, DUEL_POOL, T } = ctx.out;

/**
 * Script: space-separated steps "<keys><frames>", keys from R L J (N = nothing).
 * "R60 RJ12 R30" = hold right 60 frames, right+jump 12, right 30.
 */
export function parse(script) {
  const out = [];
  for (const tok of script.trim().split(/\s+/)) {
    const m = /^([RLJN]+)(\d+)$/.exec(tok);
    if (!m) throw new Error('bad token ' + tok);
    const inp = { l: m[1].includes('L'), r: m[1].includes('R'), j: m[1].includes('J') };
    for (let i = 0; i < +m[2]; i++) out.push(inp);
  }
  return out;
}

export function run(level, script, { attempt = 0, trace = false, tail = 120 } = {}) {
  const def = typeof level === 'number' ? LEVELS[level] : LEVELS.find(l => l.id === level);
  const w = new World(def, attempt);
  const inputs = parse(script);
  for (let i = 0; i < inputs.length + tail; i++) {
    w.step(inputs[i] || { l: false, r: false, j: false });
    if (trace && (i % trace === 0 || w.dead || w.won)) {
      const p = w.p;
      console.log(`f${w.frame} x=${((p.x + 10) / T).toFixed(2)} y=${((p.y + 13) / T).toFixed(2)} vx=${p.vx.toFixed(1)} vy=${p.vy.toFixed(1)} g=${p.grounded ? 1 : 0}${w.events.length ? ' ' + w.events.join(',') : ''}`);
    }
    if (w.dead || w.won) break;
  }
  return { won: w.won, dead: w.dead, by: w.deathBy, frame: w.frame, x: (w.p.x + 10) / T, y: (w.p.y + 13) / T };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [id, script, every] = process.argv.slice(2);
  console.log(run(id, script, { trace: every ? +every : 0 }));
}
