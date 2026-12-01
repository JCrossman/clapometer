import assert from 'node:assert/strict';
import test from 'node:test';
import { clearReading, readRoster, validateTeamName } from '../site/teams.mjs';

test('rejects invalid saved rosters instead of discarding entries', () => {
  const team = { id: 'a'.repeat(32), name: 'Team A', dbfs: -12, score: null, clipped: true };
  assert.deepEqual(readRoster(JSON.stringify([team])), [team]);
  assert.deepEqual(readRoster(null), []);
  for (const raw of ['{broken', '{}', JSON.stringify([team, { id: 'invalid', name: 'Team B' }]),
    JSON.stringify([team, { ...team, id: 'b'.repeat(32) }]), JSON.stringify([team, { ...team, name: 'Team B' }]),
    JSON.stringify([{ ...team, dbfs: null }]), JSON.stringify([{ ...team, score: '42' }]),
    JSON.stringify([{ ...team, clipped: 'true' }])]) {
    assert.throws(() => readRoster(raw));
  }
});

test('validates names for both editing and adding without treating the team itself as a duplicate', () => {
  const a = { name: 'Team A' }, b = { name: 'Team B' };
  const teams = [a, b];
  assert.deepEqual(validateTeamName('  team   a ', teams, a), { name: 'team a', error: '' });
  assert.ok(validateTeamName(' TEAM B ', teams, a).error);
  assert.ok(validateTeamName('team a', teams).error);
  assert.ok(validateTeamName('   ', teams, a).error);
  assert.ok(validateTeamName('x'.repeat(49), teams, a).error);
  assert.ok(validateTeamName('Bad\u0000name', teams, a).error);
});

test('clearing one reading removes dBFS, silence or legacy score without affecting the team or others', () => {
  const other = { id: 'other', name: 'Other', dbfs: -12, score: null, clipped: true };
  for (const reading of [{ dbfs: -20, score: 70, clipped: true }, { dbfs: 'silence' }, { score: 42 }]) {
    const team = { id: 'one', name: 'Team One', ...reading };
    clearReading(team);
    assert.deepEqual(team, { id: 'one', name: 'Team One', score: null, clipped: false });
    assert.deepEqual(other, { id: 'other', name: 'Other', dbfs: -12, score: null, clipped: true });
  }
});
