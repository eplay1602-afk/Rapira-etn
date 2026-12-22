import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAPS,
  initialMatch,
  matchReducer,
  remainingMaps,
  selectedMaps,
  validMatch,
} from './engine.ts';

const toggle = (index) => ({ type: 'toggle', index });
const map = (name) => ({ type: 'map', map: name });
const side = (value) => ({ type: 'side', side: value });
const lock = { type: 'lock' };
const ready = { type: 'ready' };
const reset = { type: 'reset' };

function play(state, action) {
  const previous = structuredClone(state);
  const next = matchReducer(state, action);
  assert.deepEqual(state, previous);
  assert.equal(validMatch(JSON.parse(JSON.stringify(next))), true);
  return next;
}

function reject(state, ...actions) {
  for (const action of actions) assert.strictEqual(play(state, action), state);
}

test('Four starters from five players, no substitutions after lock', () => {
  const start = initialMatch();
  reject(start, toggle(-1), toggle(5), toggle(1.5), toggle(4), ready, map('PALACE'), side('T'));
  const incomplete = play(start, toggle(1));
  assert.deepEqual(incomplete.mains, [0, 2, 3]);
  reject(incomplete, lock, ready);
  const changed = play(incomplete, toggle(4));
  assert.deepEqual(changed.mains, [0, 2, 3, 4]);
  const locked = play(changed, lock);
  assert.equal(locked.phase, 'ready');
  reject(locked, toggle(2), toggle(1), lock, map('MIRAMASH'));
  assert.equal(play(locked, ready).phase, 'ban');
  assert.deepEqual(play(locked, reset), start);
});

test('ETN BO3 order, opponent side selection, no side for the decider', () => {
  const opened = [lock, ready].reduce(play, initialMatch());
  reject(opened, map('UNKNOWN'), side('T'), toggle(2), ready);
  const bans = play(opened, map('ALMERO'));
  assert.deepEqual(bans.history, [
    { team: 'A', kind: 'ban', map: 'ALMERO' },
    { team: 'B', kind: 'ban', map: 'MIRAGE' },
  ]);
  assert.equal(bans.phase, 'pick');
  reject(bans, map('ALMERO'), map('MIRAGE'), side('CT'));
  const picks = play(bans, map('PALACE'));
  assert.equal(picks.phase, 'side');
  assert.deepEqual(selectedMaps(picks), [
    { team: 'A', kind: 'pick', map: 'PALACE', sideA: 'CT', sideB: 'T' },
    { team: 'B', kind: 'pick', map: 'MIRAMASH' },
  ]);
  reject(picks, side('invalid'), map('DUST II'), ready);
  const finalBan = play(picks, side('T'));
  assert.equal(finalBan.phase, 'ban');
  reject(finalBan, side('CT'), map('PALACE'), map('MIRAMASH'));
  const done = play(finalBan, map('DUST II'));
  assert.equal(done.phase, 'done');
  assert.deepEqual(selectedMaps(done), [
    { team: 'A', kind: 'pick', map: 'PALACE', sideA: 'CT', sideB: 'T' },
    { team: 'B', kind: 'pick', map: 'MIRAMASH', sideA: 'T', sideB: 'CT' },
    { team: null, kind: 'decider', map: 'MIRAGE FPS' },
  ]);
  reject(done, side('T'), map('MIRAGE FPS'), toggle(1), lock, ready);
  assert.deepEqual(play(done, reset), initialMatch());
});

test('All 96 legal veto paths yield three maps, two side assignments and three bans', () => {
  const start = [lock, ready].reduce(play, initialMatch());
  let paths = 0;
  for (const first of MAPS) {
    const pick = play(start, map(first));
    for (const own of remainingMaps(pick)) {
      const choice = play(pick, map(own));
      for (const chosen of ['T', 'CT']) {
        const last = play(choice, side(chosen));
        for (const final of remainingMaps(last)) {
          const result = play(last, map(final));
          assert.equal(result.phase, 'done');
          assert.deepEqual(remainingMaps(result), []);
          assert.deepEqual(
            result.history.map((x) => x.kind),
            ['ban', 'ban', 'pick', 'pick', 'ban', 'decider'],
          );
          assert.deepEqual(new Set(result.history.map((x) => x.map)), new Set(MAPS));
          const [a, b, decider] = selectedMaps(result);
          assert.equal(a.map, own);
          assert.equal(b.sideA, chosen);
          assert.notEqual(a.sideA, a.sideB);
          assert.notEqual(b.sideA, b.sideB);
          assert.equal(decider.sideA, undefined);
          assert.equal(decider.sideB, undefined);
          paths++;
        }
      }
    }
  }
  assert.equal(paths, 96);
});

test('Corrupt persisted states are rejected', () => {
  const state = [lock, ready, map('DUST II'), map('MIRAMASH'), side('CT')].reduce(play, initialMatch());
  for (const invalid of [
    null,
    undefined,
    {},
    true,
    1,
    'match',
    { ...state, phase: 'done' },
    { ...state, mains: [0, 0, 1, 2] },
    { ...state, mains: [0, 1, 2, 5] },
    { ...state, mains: [] },
    { ...state, history: [null] },
    { ...state, history: [state.history[0]] },
    { ...state, history: [...state.history, ...state.history] },
  ])
    assert.equal(validMatch(invalid), false);
  for (const [step, mutation] of [
    [0, { map: 'UNKNOWN' }],
    [1, { map: 'DUST II' }],
    [1, { team: 'A' }],
    [2, { kind: 'ban' }],
    [3, { sideA: undefined }],
    [3, { sideB: 'CT' }],
  ]) {
    const edited = structuredClone(state);
    Object.assign(edited.history[step], mutation);
    assert.equal(validMatch(edited), false);
  }
});
