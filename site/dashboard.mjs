import { clapScore, levelPercent, rankReadings, savedReading, teamName } from './measure.mjs?v=4';
import { connectMicrophone } from './microphone.mjs?v=3';
import { clearReading, validateTeamName } from './teams.mjs?v=1';

const $ = id => document.getElementById(id);
// Keep the original storage keys so saved results survive the app rename.
const storageKey = 'applausometer-room-roster-v1';
const importedKey = 'applausometer-solo-imported-v2';
const hasScore = value => Number.isInteger(value) && value >= 0 && value <= 100;
const freshId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
const phaseLabels = { idle: 'Ready', arming: 'Starting mic', live: 'Measuring', saving: 'Saving', error: 'Not scored', done: 'Score saved' };

let teams = [];
let savedRoster;
let selectedId, active, microphone, pendingConfirmation, editingTeam;
let nextReadout = 0, roundId = 0;
let lit = 0;
const segments = Array.from({ length: 20 }, () => {
  const bar = document.createElement('span');
  bar.className = 'segment';
  return bar;
});
$('segments').replaceChildren(...segments);

function save() {
  try {
    if (localStorage.getItem(storageKey) !== savedRoster) {
      $('storage-warning').textContent = 'Another tab changed the saved roster. This change is only on this page. Reload to use the saved roster.';
      return false;
    }
    const roster = JSON.stringify(teams);
    localStorage.setItem(storageKey, roster);
    savedRoster = roster;
    $('save-note').textContent = 'Teams and scores saved in this browser.';
    $('storage-warning').textContent = '';
    return true;
  } catch {
    $('storage-warning').textContent = 'Could not save changes in this browser. Keep this page open.';
    return false;
  }
}

function load() {
  try {
    savedRoster = localStorage.getItem(storageKey);
    const saved = JSON.parse(savedRoster ?? '[]');
    if (!Array.isArray(saved)) throw new Error('Invalid roster');
    const ids = new Set(), names = new Set();
    teams = saved.filter(team => {
      if (!team || typeof team.id !== 'string' || !/^[0-9a-f]{32}$/.test(team.id) || !teamName(team.name) || teamName(team.name) !== team.name) return false;
      const key = team.name.toLowerCase();
      if (ids.has(team.id) || names.has(key)) return false;
      ids.add(team.id);
      names.add(key);
      return true;
    }).map(team => ({ id: team.id, name: team.name, ...savedReading(team) }));
    $('save-note').textContent = 'Teams and scores stay in this browser.';
    if (localStorage.getItem(importedKey)) return;
    const solo = JSON.parse(localStorage.getItem('applausometer.solo.v1') ?? '[]');
    if (!Array.isArray(solo)) throw new Error('Invalid standalone results');
    let imported = false;
    for (const row of solo) {
      const original = teamName(row?.name);
      if (!original || !hasScore(row.score)) continue;
      let name = original;
      for (let n = 2; names.has(name.toLowerCase()); n++) {
        const suffix = ` (${n})`;
        name = original.slice(0, 48 - suffix.length).trimEnd() + suffix;
      }
      names.add(name.toLowerCase());
      teams.push({ id: freshId(), name, score: row.score, clipped: row.clipped === true });
      imported = true;
    }
    if (!imported || save()) localStorage.setItem(importedKey, '1');
  } catch {
    $('save-note').textContent = 'Could not load or import all saved scores.';
  }
}

function show(phase, cue, name = '', detail = '') {
  $('stage').dataset.phase = $('round-state').dataset.phase = phase;
  $('round-state').textContent = phaseLabels[phase];
  $('stage-team').hidden = !name;
  $('stage-team').textContent = name;
  $('cue').textContent = cue;
  if (detail) {
    const secondary = document.createElement('span');
    secondary.className = 'result-detail';
    secondary.textContent = ` ${detail}`;
    $('cue').append(secondary);
  }
}

function elapsed(seconds) {
  const whole = Math.floor(seconds);
  $('clock-value').textContent = `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
}

function formatDbfs(dbfs) {
  return dbfs === 'silence' ? 'Silence' : dbfs === undefined ? '—' : dbfs.toFixed(1).replace('-', '−');
}

function paintMeter(dbfs) {
  const count = Math.round(levelPercent(dbfs) / 5);
  if (count === lit) return;
  segments.forEach((bar, index) => bar.classList.toggle('on', index < count));
  lit = count;
}

function showLevel(dbfs) {
  paintMeter(dbfs);
  const now = performance.now();
  if (now < nextReadout) return;
  nextReadout = now + 200;
  $('live-dbfs').textContent = formatDbfs(dbfs);
}

function renderScores() {
  const ranked = rankReadings(teams);
  $('score-count').textContent = `${ranked.length} of ${teams.length} scored`;
  $('empty').hidden = teams.length > 0;
  $('standings').hidden = !teams.length;
  const leaders = ranked.filter(team => team.rank === 1).length;
  const final = ranked.length === teams.length;
  const pending = teams.filter(team => team.dbfs === undefined);
  $('legacy-note').hidden = !pending.some(team => team.score !== null);
  $('leader-callout').textContent = !leaders ? 'No Clap Scores yet' : ranked[0].dbfs === 'silence'
    ? '0/100 · No signal in measured rounds' : leaders > 1
    ? `${final ? 'Final tie' : 'Tie for the lead'}: ${ranked.filter(team => team.rank === 1).map(team => team.name).join(', ')} · ${clapScore(ranked[0].dbfs)}/100`
    : `${final ? 'Winner' : 'Current leader'}: ${ranked[0].name} · ${clapScore(ranked[0].dbfs)}/100`;
  const scoreRanks = new Map();
  let roundedRanks = false;
  for (const team of ranked) {
    const score = clapScore(team.dbfs);
    if (scoreRanks.has(score) && scoreRanks.get(score) !== team.rank) roundedRanks = true;
    scoreRanks.set(score, team.rank);
  }
  $('rounding-note').hidden = !roundedRanks;
  const rankCounts = new Map();
  for (const { rank } of ranked) rankCounts.set(rank, (rankCounts.get(rank) ?? 0) + 1);
  $('results').replaceChildren(...[...ranked, ...pending].map(({ rank, name, dbfs, score, clipped }) => {
    const row = document.createElement('tr');
    row.classList.toggle('leading', rank === 1);
    row.insertCell().textContent = rankCounts.get(rank) > 1 ? `T-${rank}` : rank ?? '—';
    const teamCell = row.insertCell();
    teamCell.textContent = name;
    const scoreCell = row.insertCell();
    if (dbfs === undefined) {
      scoreCell.className = 'unmeasured';
      scoreCell.textContent = score === null ? 'Not measured' : `${score}/100 · Legacy`;
    } else {
      const scoreValue = clapScore(dbfs);
      scoreCell.textContent = `${scoreValue}/100`;
      const detail = document.createElement('span');
      detail.className = 'result-detail';
      detail.textContent = dbfs === 'silence' ? 'Silence' : `${formatDbfs(dbfs)} dBFS`;
      scoreCell.append(detail);
      const track = document.createElement('span');
      const fill = document.createElement('span');
      track.className = 'score-track';
      track.setAttribute('aria-hidden', 'true');
      fill.style.width = `${scoreValue}%`;
      track.append(fill);
      teamCell.append(track);
    }
    if (clipped) {
      const note = document.createElement('span');
      note.className = 'clip-note';
      note.textContent = 'Clipped';
      scoreCell.append(note);
    }
    return row;
  }));
}

const selectedTeam = () => teams.find(team => team.id === selectedId);
const hasResult = team => team.dbfs !== undefined || team.score !== null;

function renderTeams() {
  const remaining = teams.filter(team => team.dbfs === undefined);
  const measured = teams.filter(team => team.dbfs !== undefined);
  const team = selectedTeam() ?? remaining[0];
  selectedId = team?.id;
  const chooser = $('stage-next');
  chooser.replaceChildren(new Option('Choose a team to measure', ''),
    ...remaining.map(item => new Option(item.score === null ? item.name : `${item.name} (legacy)`, item.id)),
    ...measured.map(item => new Option(`${item.name} (remeasure)`, item.id)));
  chooser.options[0].disabled = true;
  chooser.value = selectedId ?? '';
  chooser.disabled = Boolean(active) || !teams.length;
  $('stage-picker').hidden = !teams.length || Boolean(active);
  $('stage-start').hidden = !team || Boolean(active);
  $('stage-start').textContent = team ? `${hasResult(team) ? 'Remeasure' : 'Start applause for'} ${team.name}` : 'Start applause';
  $('stage-stop').hidden = !active || active.phase === 'arming';
  $('stage-stop').setAttribute('aria-disabled', String(active?.phase === 'saving'));
  $('stage-stop').textContent = active?.phase === 'saving' ? 'Saving score…' : 'Stop & save score';
  $('stage-cancel').hidden = !active || active.phase === 'saving';
  $('mic-toggle').disabled = Boolean(active);
  $('team-add').disabled = $('team-name').readOnly = Boolean(active);
  $('team-count').textContent = `${teams.length} ${teams.length === 1 ? 'team' : 'teams'}`;
  $('roster-empty').hidden = teams.length > 0;
  $('reset').disabled = Boolean(active) || !teams.some(hasResult);
  $('teams').replaceChildren(...teams.map(item => {
    const row = document.createElement('li');
    row.dataset.teamId = item.id;
    const name = document.createElement('span');
    name.className = 'roster-name';
    name.textContent = item.name;
    const actions = document.createElement('div');
    actions.className = 'team-actions';
    for (const [label, action, disabled] of [
      ['Edit', editTeam, false],
      ['Reset reading', resetTeam, !hasResult(item)],
      ['Remove', remove, false],
    ]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'text-button';
      button.textContent = label;
      button.setAttribute('aria-label', `${label} ${item.name}`);
      button.disabled = Boolean(active) || disabled;
      button.addEventListener('click', () => action(item));
      actions.append(button);
    }
    row.append(name, actions);
    return row;
  }));
}

$('stage-next').addEventListener('change', event => {
  selectedId = event.target.value;
  renderTeams();
});

function restoreFocus() {
  if (!document.hidden) ($(selectedTeam() ? 'stage-start' : teams.length ? 'stage-next' : 'team-name')).focus({ preventScroll: true });
}

function micStatus(text, error = false) {
  const status = $('mic-status');
  if (status.textContent !== text) status.textContent = text;
  status.toggleAttribute('data-error', error);
  $('mic-toggle').textContent = microphone ? 'Turn off microphone' : 'Enable microphone';
}

function resetMeter() {
  nextReadout = 0;
  showLevel(undefined);
}

function closeMic(message, error = false) {
  microphone?.controller.abort();
  microphone = undefined;
  resetMeter();
  micStatus(message, error);
}

function finishRound(message, error = false, focus = true) {
  if (!active) return;
  clearTimeout(active.wait);
  const { team } = active;
  active = undefined;
  if (error) elapsed(0);
  show(error ? 'error' : 'idle', message, error ? team.name : '');
  renderTeams();
  if (focus) restoreFocus();
}

function beginScoring() {
  if (!active || !microphone?.ready || !microphone.send || active.sent) return;
  active.sent = true;
  resetMeter();
  microphone.send('start', active.id);
  active.wait = setTimeout(() => {
    const message = 'No microphone input arrived. Check your input and try again.';
    closeMic(message, true);
    finishRound('No score was saved. Check the microphone and try again.', true);
  }, 3_000);
}

async function enableMic() {
  const device = { controller: new AbortController(), ready: false };
  microphone = device;
  micStatus('Starting microphone… Allow access if asked.');
  device.send = await connectMicrophone(device.controller.signal, data => {
    if (microphone !== device) return;
    if (data.type === 'error' && data.id === undefined) {
      closeMic(data.message, true);
      finishRound('No score was saved. Check the microphone and try again.', true);
      return;
    }
    if (data.type === 'level' && data.id === null) {
      device.ready = true;
      if (active) {
        beginScoring();
        return;
      }
      showLevel(data.dbfs);
      micStatus(Number.isFinite(data.dbfs) ? 'Input detected · Not scoring' : 'No signal · Speak or clap to check. Not scoring.');
      return;
    }
    if (!active || data.id !== active.id) return;
    const { team } = active;
    if (data.type === 'live') {
      clearTimeout(active.wait);
      active.phase = 'live';
      show('live', 'Go! Cue the crowd, then stop to save the score.', team.name);
      micStatus('On · Scoring this team');
      renderTeams();
      if (document.activeElement === $('stage-cancel')) $('stage-stop').focus({ preventScroll: true });
    } else if (data.type === 'level' && active.phase === 'live') {
      showLevel(data.dbfs);
      elapsed(data.seconds);
    } else if (data.type === 'result' && active.phase === 'saving') {
      const restore = document.activeElement === $('stage-stop');
      clearTimeout(active.wait);
      active = undefined;
      resetMeter();
      team.dbfs = data.dbfs;
      team.clipped = data.clipped;
      selectedId = undefined;
      const saved = save();
      elapsed(data.seconds);
      const detail = data.dbfs === 'silence' ? 'No signal (digital silence).' : `${formatDbfs(data.dbfs)} dBFS average.`;
      show('done', `${team.name}: Clap Score ${clapScore(data.dbfs)}/100.${data.clipped ? ' The microphone clipped.' : ''}${saved ? '' : ' Result is only on this page.'}`, '', detail);
      micStatus('On · Not scoring');
      renderScores();
      renderTeams();
      if (restore) restoreFocus();
    } else if (data.type === 'error') {
      micStatus('On · Not scoring');
      finishRound(data.message, true);
    }
  });
  if (microphone === device) beginScoring();
}

$('mic-toggle').addEventListener('click', () => {
  if (active) return;
  if (microphone) closeMic('Off · Enable to check the level without scoring.');
  else void enableMic();
});

$('stage-start').addEventListener('click', () => {
  const team = selectedTeam();
  if (active || !team) return;
  active = { id: ++roundId, team, phase: 'arming' };
  elapsed(0);
  show('arming', microphone?.ready ? 'Starting measurement…' : 'Allow microphone access if your browser asks.', team.name);
  renderTeams();
  $('stage-cancel').focus({ preventScroll: true });
  if (!microphone) void enableMic();
  else beginScoring();
});

$('stage-stop').addEventListener('click', () => {
  if (active?.phase !== 'live') return;
  active.phase = 'saving';
  show('saving', 'Finishing measurement…', selectedTeam().name);
  renderTeams();
  microphone.send('stop', active.id);
  active.wait = setTimeout(() => {
    closeMic('Microphone stopped responding. Enable it and try again.', true);
    finishRound('Could not save this measurement. Try again.', true);
  }, 3_000);
});

$('stage-cancel').addEventListener('click', () => {
  if (!active || active.phase === 'saving') return;
  if (microphone?.ready) {
    microphone.send('cancel', active.id);
    micStatus('On · Not scoring');
  } else closeMic('Off · Enable to check the level without scoring.');
  resetMeter();
  elapsed(0);
  finishRound('Measurement cancelled. No score was saved.');
});

const dialog = $('confirm-dialog');
function confirmAction(title, body, label, callback) {
  pendingConfirmation = callback;
  $('confirm-title').textContent = title;
  $('confirm-body').textContent = body;
  $('confirm-action').textContent = label;
  dialog.returnValue = 'cancel';
  dialog.showModal();
}

dialog.addEventListener('close', () => {
  const callback = pendingConfirmation;
  pendingConfirmation = undefined;
  if (dialog.returnValue === 'confirm' && !active) callback?.();
});

function focusTeamEdit(team) {
  document.querySelector(`[data-team-id="${team.id}"] .team-actions button`)?.focus({ preventScroll: true });
}

function editTeam(team) {
  editingTeam = team;
  $('edit-name').value = team.name;
  $('edit-name').removeAttribute('aria-invalid');
  $('edit-feedback').textContent = '';
  $('edit-feedback').removeAttribute('data-error');
  $('edit-dialog').showModal();
  $('edit-name').focus();
  $('edit-name').select();
}

$('edit-cancel').addEventListener('click', () => $('edit-dialog').close());
$('edit-dialog').addEventListener('close', () => { editingTeam = undefined; });
$('edit-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!editingTeam || active) return;
  const input = $('edit-name');
  const { name, error } = validateTeamName(input.value, teams, editingTeam);
  if (error) {
    input.setAttribute('aria-invalid', 'true');
    $('edit-feedback').textContent = error;
    $('edit-feedback').setAttribute('data-error', '');
    input.focus();
    return;
  }
  const team = editingTeam;
  team.name = name;
  save();
  $('edit-dialog').close();
  renderScores();
  renderTeams();
  show('idle', `Team name updated to ${name}.`);
  focusTeamEdit(team);
});

function resetTeam(team) {
  confirmAction('Reset reading?', `Clear the saved reading for ${team.name}? This cannot be undone.`, 'Reset reading', () => {
    clearReading(team);
    save();
    renderScores();
    renderTeams();
    elapsed(0);
    show('idle', `Reading cleared for ${team.name}.`);
    focusTeamEdit(team);
  });
}

function remove(team) {
  confirmAction('Remove team?', `Remove ${team.name}${hasResult(team) ? ' and their result' : ''}?`, 'Remove team', () => {
    teams = teams.filter(item => item !== team);
    save();
    renderScores();
    renderTeams();
    show('idle', teams.length ? `${team.name} was removed.` : 'Add a team to measure applause using this device.');
    elapsed(0);
    $('team-name').focus();
  });
}

$('team-form').addEventListener('submit', event => {
  event.preventDefault();
  if (active) return;
  const input = $('team-name');
  const { name, error } = validateTeamName(input.value, teams);
  const feedback = $('team-feedback');
  if (error) {
    input.setAttribute('aria-invalid', 'true');
    feedback.textContent = error;
    feedback.setAttribute('data-error', '');
    input.focus();
    return;
  }
  teams.push({ id: freshId(), name, score: null, clipped: false });
  input.value = '';
  input.removeAttribute('aria-invalid');
  feedback.textContent = `${name} added.`;
  feedback.removeAttribute('data-error');
  save();
  renderScores();
  renderTeams();
  show('idle', 'Start when the crowd is ready.');
  elapsed(0);
  if (input.getClientRects().length) input.focus();
  else restoreFocus();
});

$('reset').addEventListener('click', () => {
  confirmAction('Clear all scores?', 'This resets the leaderboard and keeps the team roster. It cannot be undone.', 'Clear scores', () => {
    for (const team of teams) clearReading(team);
    save();
    renderScores();
    renderTeams();
    elapsed(0);
    show('idle', 'Scores cleared. Start when the crowd is ready.');
    restoreFocus();
  });
});

$('present').addEventListener('click', () => {
  const presenting = document.body.classList.toggle('presenting');
  $('present').setAttribute('aria-pressed', String(presenting));
  $('present').textContent = presenting ? 'Exit presentation' : 'Presentation view';
});

load();
renderTeams();
renderScores();
if (teams.length) show('idle', selectedTeam() ? 'Start when the crowd is ready.' : 'All teams measured. Choose a team to remeasure.');
