import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAP, COLORS, STACKS, MIN_PAR,
  canMove, generate, isSolved, move, replay, score, shareText, solve,
} from '../src/shared/puzzle.ts';

const seeds = Array.from({ length: 40 }, (_, i) => 20500 + i * 37);

test('same seed gives the same puzzle and par', () => {
  for (const s of seeds.slice(0, 10)) assert.deepEqual(generate(s), generate(s));
});

test('puzzles have the right shape, are unsolved, and par is at least the minimum', () => {
  for (const s of seeds) {
    const { state, par } = generate(s);
    assert.equal(state.length, STACKS);
    assert.equal(state.flat().length, CAP * COLORS.length);
    assert.ok(state.every((st) => st.length <= CAP));
    assert.equal(isSolved(state), false);
    assert.ok(par >= MIN_PAR);
    assert.equal(solve(state), par);
  }
});

test('moves never lose or invent containers and illegal moves change nothing', () => {
  for (const s of seeds.slice(0, 20)) {
    let st = generate(s).state;
    for (let i = 0; i < 40; i++) {
      const f = (i * 3 + 1) % STACKS;
      const t = (i * 5 + 2) % STACKS;
      const before = st.flat().slice().sort().join('');
      const ok = canMove(st, f, t);
      const nx = move(st, f, t);
      assert.equal(nx.flat().slice().sort().join(''), before);
      if (!ok) assert.equal(nx, st);
      st = nx;
    }
  }
});

test('replay rejects illegal move lists', () => {
  const { state } = generate(20500);
  assert.equal(replay(state, [[0, 0]]), null);
});

test('score never rises with more moves', () => {
  for (let par = 10; par < 25; par++) {
    let prev = Infinity;
    for (let m = par; m < par + 60; m++) {
      const v = score(m, par);
      assert.ok(v <= prev && v >= 0 && v <= 1000);
      prev = v;
    }
  }
});

test('share text carries moves and par', () => {
  const t = shareText(5, 20, 16);
  assert.match(t, /20 moves/);
  assert.match(t, /par 16/);
});
