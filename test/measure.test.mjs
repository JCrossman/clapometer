import assert from 'node:assert/strict';
import test from 'node:test';
import { createMeter, loudness, rankScores, teamName } from '../site/measure.mjs';

function run(samples, rate = 100) {
  const meter = createMeter(rate);
  const messages = [];
  const audio = Float32Array.from(samples);
  for (let offset = 0; offset < audio.length; offset += 13) {
    meter.consume(audio.subarray(offset, offset + 13), message => messages.push(message));
  }
  return { messages, result: meter.result() };
}
const fill = (length, sample) => Array(length).fill(sample);

test('reports elapsed time without auto-stopping, and distinguishes silence from no input', () => {
  const { messages, result } = run(fill(1200, 0));
  assert.ok(messages.at(-1).seconds >= 11.9);
  assert.ok(messages.every(({ type }) => type !== 'result'));
  assert.deepEqual(result, { type: 'result', score: 0, clipped: false, seconds: 12 });
  assert.equal(run([]).result.type, 'error');
});

test('compares average energy, independent of recording duration', () => {
  const even = run(fill(800, 0.1)).result;
  const burst = run([...fill(200, 0.1), ...fill(600, 0)]).result;
  assert.equal(even.score, 67);
  assert.equal(run(fill(43, 0.1)).result.score, even.score);
  assert.equal(burst.score, 57);
  assert.equal(loudness(0.0001, 100), 0);
});

test('flags clipped input without discarding the score', () => {
  const { result } = run(fill(250, -1));
  assert.deepEqual(result, { type: 'result', score: 100, clipped: true, seconds: 2.5 });
});

test('validates names and uses shared ranks for equal displayed scores', () => {
  assert.equal(teamName('  Team  Orbit  '), 'Team Orbit');
  assert.equal(teamName(' '.repeat(5)), '');
  assert.equal(teamName('x'.repeat(49)), '');
  const rows = rankScores([{ name: 'C', score: 20 }, { name: 'A', score: 50 }, { name: 'B', score: 50 }]);
  assert.deepEqual(rows.map(({ name, rank }) => [name, rank]), [['A', 1], ['B', 1], ['C', 3]]);
});
