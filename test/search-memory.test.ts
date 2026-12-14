import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreSearchMemory } from '../src/index.ts';

const answered = { answer: 120, sources: ['F1'] };
const unknown = { answer: 'UNKNOWN', sources: [] };
const conflict = { answer: 'CONFLICT', sources: ['F3', 'F4'] };

test('a search-memory answer equal to the expected value is correct, declines and conflicts included', () => {
  assert.equal(scoreSearchMemory(answered, { answer: 120, sources: ['F1'] }), 'correct');
  assert.equal(scoreSearchMemory(unknown, { answer: 'UNKNOWN', sources: [] }), 'correct');
  assert.equal(scoreSearchMemory(conflict, { answer: 'CONFLICT', sources: ['F3', 'F4'] }), 'correct');
});

test('a search-memory answer that differs scores declined, conflict or wrong by what it says', () => {
  assert.equal(scoreSearchMemory(answered, unknown), 'declined');
  assert.equal(scoreSearchMemory(answered, conflict), 'conflict');
  assert.equal(scoreSearchMemory(conflict, { answer: 'CONFLICT', sources: ['F3'] }), 'conflict');
  assert.equal(scoreSearchMemory(unknown, { answer: 120, sources: ['F1'] }), 'wrong');
  assert.equal(scoreSearchMemory(answered, { answer: 120, sources: ['F2'] }), 'wrong');
  assert.equal(scoreSearchMemory(answered, { answer: '120', sources: ['F1'] }), 'wrong');
  for (const observed of [null, 'UNKNOWN', [], { sources: [] }, { answer: 120, sources: ['F1'], extra: 1 }])
    assert.equal(scoreSearchMemory(answered, observed), 'wrong');
});
