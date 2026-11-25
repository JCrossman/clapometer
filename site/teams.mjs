import { teamName } from './measure.mjs?v=3';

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
