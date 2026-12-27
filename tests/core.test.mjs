import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORIES,
  CLUE_TESTS,
  DeductionGame,
  EVIDENCE,
  EVIDENCE_IDS,
  SAFE_CODE,
  SOLUTION,
  allCandidates,
  isCorrectAnswer,
  optionLabel,
  solveWith
} from '../src/core/puzzle.js';

test('the answer space is exactly 4 x 4 x 4 x 4 = 256 combinations', () => {
  assert.equal(allCandidates().length, 256);
  const unique = new Set(allCandidates().map((a) => JSON.stringify(a)));
  assert.equal(unique.size, 256);
  for (const key of Object.keys(CATEGORIES)) {
    assert.equal(CATEGORIES[key].options.length, 4, `${key} options`);
  }
});

test('all eight evidence clues reduce the answer space to exactly one solution', () => {
  const solutions = solveWith();
  assert.deepEqual(solutions, [{ ...SOLUTION }]);
  assert.equal(isCorrectAnswer(SOLUTION), true);
});

test('the safe is load-bearing: without it two suspects survive', () => {
  const withoutSafe = solveWith(EVIDENCE_IDS.filter((id) => id !== 'safe'));
  assert.equal(withoutSafe.length, 2);
  assert.deepEqual(
    withoutSafe.map((a) => a.suspect).sort(),
    ['archivist', 'conservator']
  );
  assert.ok(withoutSafe.every((a) => a.location === 'workshop'));
  assert.ok(withoutSafe.every((a) => a.time === '2240'));
  assert.ok(withoutSafe.every((a) => a.method === 'seal'));
});

test('the location clue is load-bearing: without access log four rooms survive', () => {
  const withoutAccess = solveWith(EVIDENCE_IDS.filter((id) => id !== 'access'));
  assert.equal(withoutAccess.length, 4);
  assert.deepEqual(
    withoutAccess.map((a) => a.location).sort(),
    ['archive', 'lift', 'loft', 'workshop']
  );
  assert.ok(withoutAccess.every((a) => a.suspect === 'conservator'));
});

test('each evidence record has a title, kind, short summary, body and a predicate', () => {
  assert.equal(EVIDENCE.length, 8);
  for (const item of EVIDENCE) {
    assert.ok(item.id);
    assert.ok(item.title);
    assert.ok(['物证', '记录', '证词'].includes(item.kind));
    assert.ok(item.short.length >= 8);
    assert.ok(item.body.length >= 40);
    assert.equal(typeof CLUE_TESTS[item.id], 'function');
  }
});

test('every evidence id is unique and the safe code is the 22:10 patrol time', () => {
  assert.equal(new Set(EVIDENCE_IDS).size, 8);
  assert.equal(SAFE_CODE, '2210');
  assert.equal(optionLabel('time', '2210'), '22:10');
  assert.equal(optionLabel('time', SAFE_CODE), '22:10');
});

test('a wrong answer is recorded as a contradiction and the case stays open', () => {
  const game = new DeductionGame();
  game.start();
  for (const id of EVIDENCE_IDS) game.collect(id);
  const wrong = { ...SOLUTION, suspect: 'archivist' };
  const result = game.submit(wrong);
  assert.deepEqual(result, { ok: true, correct: false, attempts: 1 });
  assert.equal(game.mode, 'investigating');
  assert.equal(game.attempts, 1);
  assert.equal(game.feedback, 'contradiction');
  assert.equal(game.canAccuse(), true);
});

test('the correct answer solves the case once all eight evidence items are held', () => {
  const game = new DeductionGame();
  game.start();
  assert.equal(game.canAccuse(), false);
  for (const id of EVIDENCE_IDS) assert.equal(game.collect(id), true);
  assert.equal(game.canAccuse(), true);
  const result = game.submit(SOLUTION);
  assert.deepEqual(result, { ok: true, correct: true, attempts: 1 });
  assert.equal(game.mode, 'solved');
  assert.equal(game.feedback, 'solved');
  assert.equal(game.canAccuse(), false);
  assert.deepEqual(game.submit(SOLUTION), { ok: false, reason: 'already-solved' });
});

test('submission is refused until all eight evidence items are collected', () => {
  const game = new DeductionGame();
  game.start();
  game.collect('clock');
  assert.deepEqual(game.submit(SOLUTION), { ok: false, reason: 'evidence-incomplete' });
  assert.equal(game.attempts, 0);
});

test('collect is idempotent and unknown evidence is rejected', () => {
  const game = new DeductionGame();
  game.start();
  assert.equal(game.collect('clock'), true);
  assert.equal(game.collect('clock'), false);
  assert.equal(game.collectedCount, 1);
  assert.throws(() => game.collect('missing'), /Unknown evidence/);
});

test('safe entry accepts exactly 2210 and can be retried after a wrong code', () => {
  const game = new DeductionGame();
  game.start();
  assert.equal(game.openSafe('2211'), false);
  assert.equal(game.safeUnlocked, false);
  assert.equal(game.openSafe('2010'), false);
  assert.equal(game.openSafe(SAFE_CODE), true);
  assert.equal(game.safeUnlocked, true);
  assert.equal(game.collectedCount, 0);
});

test('submission validates all four categories before recording an attempt', () => {
  const game = new DeductionGame();
  game.start();
  for (const id of EVIDENCE_IDS) game.collect(id);
  assert.deepEqual(
    game.submit({ ...SOLUTION, time: 'not-a-time' }),
    { ok: false, reason: 'invalid-time' }
  );
  assert.deepEqual(game.submit({ ...SOLUTION, extra: 'x' }), {
    ok: true,
    correct: true,
    attempts: 1
  });
  assert.equal(game.attempts, 1);
});

test('reset returns to title and clears every collected clue', () => {
  const game = new DeductionGame();
  game.start();
  for (const id of EVIDENCE_IDS) game.collect(id);
  game.openSafe(SAFE_CODE);
  game.submit(SOLUTION);
  const reset = game.reset();
  assert.equal(reset.mode, 'title');
  assert.equal(reset.collectedCount, 0);
  assert.equal(reset.safeUnlocked, false);
  assert.equal(reset.attempts, 0);
  assert.equal(reset.lastAnswer, null);
});

test('the snapshot is a defensive copy of collected evidence', () => {
  const game = new DeductionGame();
  game.start();
  game.collect('clock');
  const snap = game.snapshot();
  snap.collected.push('safe');
  assert.deepEqual(game.collected, ['clock']);
});
