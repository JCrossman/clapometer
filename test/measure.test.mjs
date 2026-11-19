import assert from 'node:assert/strict';
import test from 'node:test';
import { loudness, meterWindow, rankScores, teamName } from '../site/measure.mjs';

function runWindow(countdown, round, tail, rate = 100) {
  const samples = Float32Array.from([...countdown, ...round, ...tail]);
  const consume = meterWindow(rate);
  const messages = [];
  let ended = false;
  for (let offset = 0; offset < samples.length && !ended; offset += 13) {
    ended = consume(samples.subarray(offset, offset + 13), message => messages.push(message));
  }
  return { ended, messages, result: messages.at(-1) };
}
const fill = (length, sample) => Array(length).fill(sample);

test('scores exactly eight seconds, ignoring loud samples before and after the window', () => {
  const { ended, messages, result } = runWindow(fill(300, 1), fill(800, 0), fill(13, 1));
  assert.equal(ended, true);
  assert.deepEqual(result, { type: 'result', score: 0, clipped: false });
  assert.deepEqual(messages.filter(({ type }) => ['countdown', 'live'].includes(type)), [
    { type: 'countdown', seconds: 2 },
    { type: 'countdown', seconds: 1 },
    { type: 'live', seconds: 8 },
  ]);
  assert.equal(runWindow(fill(300, 0), fill(799, 0), []).ended, false);
});

test('compares total energy over the fixed window, not just the loudest sample', () => {
  const even = runWindow(fill(300, 0), fill(800, 0.1), []).result;
  const burst = runWindow(fill(300, 0), [...fill(200, 0.1), ...fill(600, 0)], []).result;
  assert.equal(even.score, 67);
  assert.equal(burst.score, 57);
  assert.equal(loudness(0.0001, 100), 0);
});

test('flags clipped input without discarding the score', () => {
  const { result } = runWindow(fill(300, 0), fill(800, -1), []);
  assert.deepEqual(result, { type: 'result', score: 100, clipped: true });
});

test('validates names and uses shared ranks for equal displayed scores', () => {
  assert.equal(teamName('  Team  Orbit  '), 'Team Orbit');
  assert.equal(teamName(' '.repeat(5)), '');
  assert.equal(teamName('x'.repeat(49)), '');
  const rows = rankScores([{ name: 'C', score: 20 }, { name: 'A', score: 50 }, { name: 'B', score: 50 }]);
  assert.deepEqual(rows.map(({ name, rank }) => [name, rank]), [['A', 1], ['B', 1], ['C', 3]]);
});
