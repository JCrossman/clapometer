import { COUNTDOWN_SECONDS, ROUND_SECONDS, rankScores, teamName } from './measure.mjs';
import { captureRound } from './microphone.mjs';
import { hostRoom, newRoomCode } from './pair.mjs';

const $ = id => document.getElementById(id);
const storageKey = 'applausometer-room-roster-v1';
const formatTime = seconds => String(Math.ceil(seconds)).padStart(2, '0');
const roundIsActive = phase => ['arming', 'countdown', 'live'].includes(phase);
const inRange = (value, max = 100) => Number.isFinite(value) && value >= 0 && value <= max;
const freshId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
const connectionLabels = { closed: 'Room closed', connecting: 'Opening room', waiting: 'Waiting for phone', connected: 'Phone connected', disconnected: 'Phone disconnected', error: 'Room unavailable' };
const phaseLabels = { idle: 'Standby', queued: 'Team queued', arming: 'Starting mic', countdown: 'Get ready', live: 'Measuring', error: 'Not scored', done: 'Round complete' };

let room, code, pairing = 'closed';
let selection, phase = 'idle', displayedName = 'No team queued';
let pendingConfirmation, clearTimer, localCapture;
let lit = 0;
const segments = Array.from({ length: 20 }, () => {
  const bar = document.createElement('span');
  bar.className = 'segment';
  return bar;
});
$('segments').replaceChildren(...segments);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (!Array.isArray(saved)) throw new Error('Invalid roster');
    const ids = new Set(), names = new Set();
    const roster = saved.filter(team => {
      if (!team || typeof team.id !== 'string' || !/^[0-9a-f]{32}$/.test(team.id) || !teamName(team.name) || teamName(team.name) !== team.name) return false;
      const key = team.name.toLowerCase();
      if (ids.has(team.id) || names.has(key)) return false;
      ids.add(team.id);
      names.add(key);
      return true;
    }).map(({ id, name, score, clipped }) => ({ id, name, score: inRange(score) ? score : null, clipped: clipped === true }));
    $('save-note').textContent = 'Teams and scores are saved in this browser when changed.';
    return roster;
  } catch {
    $('save-note').textContent = 'Could not load saved teams and scores.';
    return [];
  }
}

let teams = load();

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(teams));
    $('save-note').textContent = 'Teams and scores saved in this browser.';
  } catch {
    $('save-note').textContent = 'Could not save changes. Keep this page open.';
  }
}

function showRound(nextPhase, cue, name = 'No team queued', seconds = ROUND_SECONDS) {
  phase = nextPhase;
  displayedName = name;
  $('stage').dataset.phase = $('round-state').dataset.phase = phase;
  $('round-state').textContent = phaseLabels[phase];
  $('stage-team').textContent = name;
  $('clock-label').textContent = phase === 'countdown' ? 'Starts in' : 'Round time';
  $('clock-value').textContent = formatTime(seconds);
  $('cue').textContent = cue;
  if (phase !== 'live') paintMeter(0);
}

function paintMeter(level) {
  const count = Math.round(level / 5);
  if (count === lit) return;
  segments.forEach((bar, index) => bar.classList.toggle('on', index < count));
  lit = count;
}

function renderScores() {
  const ranked = rankScores(teams.filter(team => team.score !== null));
  $('score-count').textContent = `${ranked.length} scored`;
  $('empty').hidden = ranked.length > 0;
  $('standings').hidden = !ranked.length;
  if (!ranked.length) {
    $('results').replaceChildren();
    $('leader-callout').textContent = '';
    return;
  }
  const leaders = ranked.filter(team => team.rank === 1).length;
  $('leader-callout').textContent = leaders > 1 ? `${leaders} teams tied for first` : `Leading: ${ranked[0].name}`;
  const rankCounts = new Map();
  for (const { rank } of ranked) rankCounts.set(rank, (rankCounts.get(rank) ?? 0) + 1);
  $('results').replaceChildren(...ranked.map(({ rank, name, score, clipped }) => {
    const row = document.createElement('tr');
    row.classList.toggle('leading', rank === 1);
    row.insertCell().textContent = rankCounts.get(rank) > 1 ? `T-${rank}` : rank;
    row.insertCell().textContent = name;
    const scoreCell = row.insertCell();
    scoreCell.textContent = score;
    if (clipped) {
      const note = document.createElement('span');
      note.className = 'clip-note';
      note.textContent = 'Clipped';
      scoreCell.append(note);
    }
    return row;
  }));
}

function teamFeedback(text, error = false) {
  $('team-feedback').textContent = text;
  $('team-feedback').toggleAttribute('data-error', error);
}

function action(label, team, css, callback, disabled = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = css;
  button.textContent = label;
  button.setAttribute('aria-label', `${label} ${team.name}`);
  button.disabled = disabled;
  button.addEventListener('click', callback);
  return button;
}

function renderTeams() {
  const chooser = $('stage-next');
  const remaining = teams.filter(team => team.score === null);
  chooser.replaceChildren(new Option(remaining.length ? 'Choose a team to queue' : 'No unscored teams', ''));
  remaining.forEach(team => chooser.add(new Option(team.name, team.id)));
  chooser.value = selection?.teamId ?? '';
  chooser.disabled = !remaining.length || roundIsActive(phase) || Boolean(room && selection);
  $('stage-start').hidden = Boolean(room) || Boolean(localCapture);
  $('stage-start').disabled = !selection || roundIsActive(phase);
  $('stage-cancel').hidden = !localCapture;
  $('stage-mic').textContent = room ? 'Paired phone microphone' : 'Laptop microphone';
  $('open-room').disabled = Boolean(localCapture) || pairing === 'connecting';
  $('team-count').textContent = `${teams.length} ${teams.length === 1 ? 'team' : 'teams'}`;
  $('reset').disabled = Boolean(selection) || !teams.some(team => team.score !== null);
  $('teams').replaceChildren(...teams.map(team => {
    const row = document.createElement('li');
    const name = document.createElement('span');
    name.className = 'roster-name';
    name.textContent = team.name;
    const controls = document.createElement('span');
    controls.className = 'roster-actions';
    if (team.score !== null) {
      controls.classList.add('count');
      controls.textContent = 'Scored';
    } else if (selection?.teamId === team.id) {
      const active = roundIsActive(phase), clearing = selection.clearing;
      const button = action(active ? 'Round in progress' : clearing ? 'Deselecting…' : 'Deselect', team, 'secondary', deselect, active || clearing);
      button.id = 'deselect';
      controls.append(button);
    } else {
      controls.append(
        action('Queue', team, 'secondary', () => queue(team), Boolean(selection)),
        action('Remove', team, 'text-button', () => remove(team)),
      );
    }
    row.append(name, controls);
    return row;
  }));
}

function setPairing(state, detail = '') {
  pairing = state;
  $('pair-state').textContent = connectionLabels[state];
  $('pair-state').dataset.phase = ['disconnected', 'error'].includes(state) ? 'error' : 'idle';
  $('pair-feedback').textContent = detail;
  $('pair-feedback').toggleAttribute('data-error', ['disconnected', 'error'].includes(state));
  $('pair-sharing').hidden = !code || !['waiting', 'connected', 'disconnected'].includes(state);
  $('open-room').disabled = state === 'connecting';
  $('open-room').textContent = state === 'closed' ? 'Open room' : state === 'error' ? 'Try a new room' : 'New link';
  $('end-room').hidden = !room;
  if ($('pair-sharing').hidden) {
    $('room-code').textContent = '';
    $('pair-link').value = '';
  } else {
    $('room-code').textContent = code;
    const link = new URL('./index.html', location.href);
    link.hash = `room=${code}`;
    $('pair-link').value = link.href;
  }
}

function invalidateDelivery() {
  clearTimeout(clearTimer);
  if (!selection) return;
  selection.id = freshId();
  selection.offered = false;
  selection.clearing = false;
}

function offer() {
  if (!selection || pairing !== 'connected') return;
  const current = selection;
  current.offered = room.send({ type: 'team', id: current.id, name: current.name });
  if (pairing === 'connected' && !current.offered) {
    showRound('error', 'Could not send this team. Reconnect the phone or create a new link.', current.name);
  }
}

function showQueue() {
  const cue = room
    ? pairing === 'connected' ? 'Tap Start round on the phone.' : 'Pair the phone to start this round, or end the room to use the laptop.'
    : 'Start round, then cue the crowd at “Go!”';
  showRound('queued', cue, selection.name);
}

function queue(team, fromStage = false) {
  if (selection || team.score !== null) return;
  selection = { teamId: team.id, name: team.name, id: freshId(), offered: false, clearing: false };
  showQueue();
  offer();
  renderTeams();
  const focus = fromStage && !room ? $('stage-start') : $('deselect');
  if (focus?.getClientRects().length) focus.focus({ preventScroll: true });
}

function clearSelection() {
  clearTimeout(clearTimer);
  selection = undefined;
}

function completeDeselect() {
  clearSelection();
  showRound('idle', 'Queue another team when you’re ready.');
  renderTeams();
  if (!document.body.classList.contains('presenting')) $('teams').querySelector('button')?.focus();
}

function deselect() {
  if (!selection || roundIsActive(phase) || selection.clearing) return;
  if (!selection.offered || pairing !== 'connected') {
    completeDeselect();
    return;
  }
  const current = selection;
  current.clearing = true;
  if (room.send({ type: 'team', id: null })) {
    showRound('queued', 'Waiting for the phone to confirm deselection.', current.name);
    clearTimer = setTimeout(() => {
      if (selection === current && current.clearing) {
        $('cue').textContent = 'The phone hasn’t confirmed. Reconnect it or create a new link before changing teams.';
      }
    }, 5000);
  }
  renderTeams();
}

function onMessage(data) {
  if (pairing !== 'connected' || !selection?.offered || data?.id !== selection.id) return;
  const { name } = selection;
  if (data.type === 'team-cleared' && selection.clearing && !roundIsActive(phase)) {
    completeDeselect();
  } else if (data.type === 'phase' && ['arming', 'countdown', 'live', 'idle', 'error'].includes(data.phase)) {
    if (!inRange(data.seconds, data.phase === 'countdown' ? COUNTDOWN_SECONDS : ROUND_SECONDS)) return;
    if (roundIsActive(data.phase) && selection.clearing) {
      clearTimeout(clearTimer);
      selection.clearing = false;
    }
    const cue = typeof data.cue === 'string' && data.cue.length <= 240 ? data.cue : '';
    if (data.phase === 'error' || data.phase === 'idle') {
      showRound(data.phase === 'idle' ? 'queued' : 'error', cue || 'No score saved. Try again on the phone.', name, data.seconds);
    } else {
      showRound(data.phase, cue || phaseLabels[data.phase], name, data.seconds);
    }
    renderTeams();
  } else if (data.type === 'level' && phase === 'live' && inRange(data.level) && inRange(data.seconds, ROUND_SECONDS)) {
    paintMeter(data.level);
    $('clock-value').textContent = formatTime(data.seconds);
  } else if (data.type === 'result' && phase === 'live' && inRange(data.score) && typeof data.clipped === 'boolean') {
    completeRound(data);
  }
}

function completeRound({ score, clipped }) {
  const team = teams.find(team => team.id === selection?.teamId);
  if (!team || team.score !== null) return;
  team.score = score;
  team.clipped = clipped;
  clearSelection();
  showRound('done', `Score: ${score} / 100.${clipped ? ' The microphone clipped.' : ''}`, team.name, 0);
  room?.send({ type: 'team', id: null });
  save();
  renderScores();
  renderTeams();
}

$('stage-next').addEventListener('change', event => {
  const team = teams.find(team => team.id === event.target.value);
  if (!room && selection && !roundIsActive(phase)) {
    if (!team) {
      completeDeselect();
      $('stage-next').focus({ preventScroll: true });
      return;
    }
    clearSelection();
  }
  if (team) queue(team, true);
});

$('stage-start').addEventListener('click', () => {
  if (room || localCapture || !selection || roundIsActive(phase)) return;
  const controller = new AbortController();
  const { name } = selection;
  let visibleLevel = 0;
  localCapture = controller;
  showRound('arming', 'Allow microphone access if your browser asks.', name);
  renderTeams();
  $('stage-cancel').focus({ preventScroll: true });
  void captureRound(controller.signal, data => {
    if (localCapture !== controller) return;
    if (data.type === 'countdown') {
      showRound('countdown', `Get ready: ${name}`, name, data.seconds);
    } else if (data.type === 'live') {
      showRound('live', `Go! Applause for ${name}`, name, data.seconds);
    } else if (data.type === 'level') {
      visibleLevel = Math.max(data.level, visibleLevel * 0.8);
      paintMeter(visibleLevel);
      $('clock-value').textContent = formatTime(data.seconds);
    } else if (data.type === 'result' || data.type === 'error') {
      const restoreFocus = document.activeElement === $('stage-cancel');
      localCapture = undefined;
      if (data.type === 'result') {
        completeRound(data);
        if (restoreFocus && !$('stage-next').disabled) $('stage-next').focus({ preventScroll: true });
      } else {
        showRound('error', data.message, name);
        renderTeams();
        if (restoreFocus && !document.hidden) $('stage-start').focus({ preventScroll: true });
      }
    }
  });
});
$('stage-cancel').addEventListener('click', () => {
  if (!localCapture) return;
  localCapture.abort();
  localCapture = undefined;
  showRound('queued', 'Round cancelled. No score was saved.', selection.name);
  renderTeams();
  $('stage-start').focus({ preventScroll: true });
});

function stopRoom() {
  const old = room;
  room = undefined;
  old?.close();
  code = undefined;
  const interrupted = roundIsActive(phase);
  invalidateDelivery();
  setPairing('closed', 'This link no longer works. Open a room to pair again.');
  $('copy-feedback').textContent = '';
  if (interrupted) showRound('error', 'Room ended before the round finished. No score saved.', displayedName);
  else if (selection) showQueue();
  renderTeams();
}

function openRoom() {
  if (localCapture) return;
  if (room) stopRoom();
  $('copy-feedback').textContent = '';
  code = newRoomCode();
  const next = hostRoom(code, {
    status(state, detail) {
      if (room !== next) return;
      if (state === 'connected') {
        setPairing(state, 'One phone paired. Start the round on that phone.');
        if (selection) {
          showQueue();
          offer();
        } else if (phase !== 'done') {
          showRound('idle', 'Queue a team to begin.');
        }
      } else {
        if (state === 'error') room = undefined;
        setPairing(state, detail);
        if (state === 'disconnected' || state === 'error') {
          const interrupted = roundIsActive(phase);
          invalidateDelivery();
          if (interrupted) showRound('error', 'Phone disconnected during the round. No score saved.', displayedName);
          else if (selection) showQueue();
        }
      }
      renderTeams();
    },
    message(data) {
      if (room === next) onMessage(data);
    },
  });
  room = next;
  setPairing('connecting', 'Connecting to the pairing service…');
  if (selection) showQueue();
  renderTeams();
}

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
  if (dialog.returnValue === 'confirm') callback?.();
});

function remove(team) {
  confirmAction('Remove team?', `${team.name} will be removed from this roster.`, 'Remove team', () => {
    if (team.score !== null || selection?.teamId === team.id) return;
    teams = teams.filter(item => item !== team);
    save();
    renderTeams();
    teamFeedback(`${team.name} removed.`);
    $('team-name').focus();
  });
}

$('team-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = $('team-name');
  const name = teamName(input.value);
  if (!name || teams.some(team => team.name.toLowerCase() === name.toLowerCase())) {
    input.setAttribute('aria-invalid', 'true');
    teamFeedback(name ? 'That team is already on the roster.' : 'Enter a valid team name, up to 48 characters.', true);
    input.focus();
    return;
  }
  teams.push({ id: freshId(), name, score: null, clipped: false });
  input.value = '';
  input.removeAttribute('aria-invalid');
  save();
  renderTeams();
  teamFeedback(`${name} added.`);
  input.focus();
});
$('team-name').addEventListener('input', () => $('team-name').removeAttribute('aria-invalid'));

$('reset').addEventListener('click', () => {
  confirmAction('Clear all scores?', 'This resets the leaderboard and keeps the team roster. It cannot be undone.', 'Clear scores', () => {
    if (selection) return;
    for (const team of teams) {
      team.score = null;
      team.clipped = false;
    }
    save();
    renderScores();
    renderTeams();
    showRound('idle', 'Scores cleared. Queue a team when you’re ready.');
  });
});

$('open-room').addEventListener('click', () => {
  if (room) confirmAction('Create a new link?', 'The old link will stop working and any unfinished round will not be scored.', 'Create new link', openRoom);
  else openRoom();
});
$('end-room').addEventListener('click', () => {
  confirmAction('End this room?', 'This disconnects the phone and invalidates the link. Teams and completed scores stay on this display.', 'End room', stopRoom);
});

$('copy-link').addEventListener('click', async () => {
  const link = $('pair-link');
  const value = link.value;
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
    if (value === link.value) $('copy-feedback').textContent = 'Link copied.';
  } catch {
    if (value !== link.value) return;
    link.focus();
    link.select();
    $('copy-feedback').textContent = 'Link selected. Copy it using your browser or keyboard.';
  }
});

$('present').addEventListener('click', () => {
  const presenting = document.body.classList.toggle('presenting');
  $('present').setAttribute('aria-pressed', String(presenting));
  $('present').textContent = presenting ? 'Exit presentation' : 'Presentation view';
});

window.addEventListener('pagehide', () => { if (room) stopRoom(); });
renderTeams();
renderScores();
