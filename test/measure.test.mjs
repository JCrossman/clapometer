import assert from 'node:assert/strict';
import test from 'node:test';
import { clapScore, createMeter, levelPercent, rankReadings, rmsDbfs, savedReading, teamName } from '../site/measure.mjs';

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
  assert.equal(messages.at(-1).dbfs, 'silence');
  assert.deepEqual(result, { type: 'result', dbfs: 'silence', clipped: false, seconds: 12 });
  assert.equal(run([]).result.type, 'error');
});

test('compares average energy, independent of recording duration', () => {
  const even = run(fill(800, 0.1)).result;
  const burst = run([...fill(200, 0.1), ...fill(600, 0)]).result;
  assert.equal(even.dbfs, -20);
  assert.equal(run(fill(43, 0.1)).result.dbfs, even.dbfs);
  assert.equal(burst.dbfs, -26);
  assert.equal(run(fill(80, 0.5)).messages[0].dbfs, -6);
  assert.equal(rmsDbfs(1e-20, 1), -200);
  assert.equal(levelPercent(-200), 0);
  assert.equal(levelPercent(-45), 50);
});

test('flags clipped input without discarding the score', () => {
  const { result } = run(fill(250, -1));
  assert.deepEqual(result, { type: 'result', dbfs: 0, clipped: true, seconds: 2.5 });
});

test('maps dBFS to bounded rounded Clap Scores without changing rank order', () => {
  for (const [dbfs, score] of [['silence', 0], [-200, 0], [-60, 0], [-59.7, 1], [-59.6, 1], [-30, 50], [-0.3, 100], [0, 100], [5, 100], [undefined, undefined]]) {
    assert.equal(clapScore(dbfs), score);
  }
  const rows = rankReadings([{ dbfs: -30.1 }, { dbfs: -30 }, { dbfs: -30 }, { dbfs: 'silence' }]);
  assert.deepEqual(rows.map(row => [clapScore(row.dbfs), row.rank]), [[50, 1], [50, 1], [50, 3], [0, 4]]);
});

test('validates names and uses shared ranks for equal displayed scores', () => {
  assert.equal(teamName('  Team  Orbit  '), 'Team Orbit');
  assert.equal(teamName(' '.repeat(5)), '');
  assert.equal(teamName('x'.repeat(49)), '');
});

test('preserves legacy values without ranking them; ranks displayed dBFS with silence last', () => {
  const legacy = savedReading({ score: 100, clipped: true });
  assert.deepEqual(legacy, { dbfs: undefined, score: 100, clipped: true });
  const silence = savedReading(JSON.parse(JSON.stringify({ dbfs: 'silence', score: null })));
  const rows = rankReadings([{ name: 'Legacy', ...legacy }, { name: 'Silent', ...silence },
    { name: 'A', dbfs: rmsDbfs(0.25, 1) }, { name: 'B', dbfs: rmsDbfs(0.251, 1) }, { name: 'C', dbfs: -200 }]);
  assert.deepEqual(rows.map(({ name, rank }) => [name, rank]), [['A', 1], ['B', 1], ['C', 3], ['Silent', 4]]);
});
