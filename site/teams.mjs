import { savedReading, teamName } from './measure.mjs?v=3';

export function readRoster(raw) {
  const saved = JSON.parse(raw ?? '[]');
  if (!Array.isArray(saved)) throw new Error('Invalid roster');
  const ids = new Set(), names = new Set();
  return saved.map(team => {
    if (!team || typeof team.id !== 'string' || !/^[0-9a-f]{32}$/.test(team.id) || !teamName(team.name) || teamName(team.name) !== team.name) {
      throw new Error('Invalid team');
    }
    if ((team.dbfs !== undefined && team.dbfs !== 'silence' && !Number.isFinite(team.dbfs)) ||
        (team.score !== undefined && team.score !== null && (!Number.isInteger(team.score) || team.score < 0 || team.score > 100)) ||
        (team.clipped !== undefined && typeof team.clipped !== 'boolean')) {
      throw new Error('Invalid reading');
    }
    const key = team.name.toLowerCase();
    if (ids.has(team.id) || names.has(key)) throw new Error('Duplicate team');
    ids.add(team.id);
    names.add(key);
    return { id: team.id, name: team.name, ...savedReading(team) };
  });
}

export function validateTeamName(value, teams, currentTeam) {
  const name = teamName(value);
  if (!name) return { name, error: 'Enter a valid team name, up to 48 characters.' };
  if (teams.some(team => team !== currentTeam && team.name.toLowerCase() === name.toLowerCase())) {
    return { name, error: 'That team is already on the roster.' };
  }
  return { name, error: '' };
}

export function clearReading(team) {
  team.score = null;
  delete team.dbfs;
  team.clipped = false;
}
