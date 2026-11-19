import { COUNTDOWN_SECONDS, ROUND_SECONDS, rankScores, teamName } from './measure.mjs';

const $ = id => document.getElementById(id);
const form = $('round-form');
const team = $('team');
const cue = $('cue');
const start = $('start');
const cancel = $('cancel');
const reset = $('reset');
const dialog = $('reset-dialog');
const state = $('round-state');
const consolePanel = state.closest('section');
const clock = $('clock-value');
const clockLabel = $('clock-label');
const storageKey = 'applausometer.solo.v1';
const bars = Array.from({ length: 20 }, () => {
  const element = document.createElement('span');
  element.className = 'segment';
  return $('segments').appendChild(element);
});
const readyCue = 'Start a round, then cue the crowd at “Go!”';
const roomCode = new URLSearchParams(location.hash.slice(1)).get('room');
let round;
let results = [];
let connection;
let connectionReady = false;
let selection;
let visibleLevel = 0;
let paintedLevel = -1;

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (!Array.isArray(saved) || !saved.every(row => row && teamName(row.name)
    && Number.isInteger(row.score) && row.score >= 0 && row.score <= 100 && typeof row.clipped === 'boolean')) {
    throw new Error('Invalid saved results');
  }
  results = saved;
} catch {
  $('save-note').textContent = 'Could not load scores from this browser.';
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(results));
    $('save-note').textContent = 'Results stay in this browser.';
  } catch {
    $('save-note').textContent = 'Could not save. Scores may be lost on reload.';
  }
}

function renderResults() {
  $('empty').hidden = results.length > 0;
  $('standings').hidden = !results.length;
  $('count').textContent = `${results.length} ${results.length === 1 ? 'team' : 'teams'}`;
  reset.disabled = !results.length || Boolean(round);
  const rows = rankScores(results);
  const leaders = rows.filter(row => row.rank === 1);
  $('leader-callout').textContent = leaders.length > 1 ? `${leaders.length} teams tied for first`
    : leaders.length ? `Leading: ${leaders[0].name}` : '';
  $('results').replaceChildren(...rows.map(({ rank, name, score, clipped }) => {
    const row = document.createElement('tr');
    row.classList.toggle('leading', rank === 1);
    row.insertCell().textContent = rank;
    const nameCell = row.insertCell();
    nameCell.textContent = name;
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

function meter(level) {
  const lit = Math.round(level / 5);
  if (lit === paintedLevel) return;
  paintedLevel = lit;
  bars.forEach((bar, i) => bar.classList.toggle('on', i < lit));
}

function show(phase, label, seconds, message, activeRound = round) {
  consolePanel.dataset.phase = state.dataset.phase = phase;
  state.textContent = label;
  clockLabel.textContent = phase === 'countdown' ? 'Starts in' : 'Round time';
  clock.textContent = String(seconds).padStart(2, '0');
  cue.textContent = message;
  if (activeRound?.id) connection?.send({ type: 'phase', id: activeRound.id, phase, seconds, cue: message });
}

function controls() {
  const active = Boolean(round);
  start.hidden = active;
  start.disabled = roomCode !== null && (!connectionReady || !selection);
  cancel.hidden = !active;
  team.readOnly = active || roomCode !== null;
  reset.disabled = active || !results.length;
}

function dispose(active) {
  clearTimeout(active.watchdog);
  if (active.node) {
    active.node.port.onmessage = null;
    active.node.port.close();
    active.node.disconnect();
  }
  active.source?.disconnect();
  active.stream?.getTracks().forEach(track => track.stop());
  if (active.context && active.context.state !== 'closed') active.context.close().catch(error => console.warn(error));
}

function release(active) {
  if (round !== active) return false;
  round = null;
  dispose(active);
  visibleLevel = 0;
  meter(0);
  controls();
  return true;
}

function interrupt(active, text, cancelled = false) {
  const wasFocused = document.activeElement === cancel;
  if (!release(active)) return;
  show(cancelled ? 'idle' : 'error', cancelled ? 'Ready' : 'Not saved', ROUND_SECONDS, text, active);
  if (wasFocused && !document.hidden && !start.disabled) start.focus({ preventScroll: true });
}

function micError(error) {
  switch (error.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Microphone access was blocked. Allow it in your browser’s site settings, then try again.';
    case 'NotFoundError':
      return 'No microphone found. Connect a microphone and try again.';
    case 'NotReadableError':
    case 'AbortError':
      return 'Could not use the microphone. Close other apps using it and try again.';
    default:
      return 'Could not start the meter. Try again in Safari or Chrome over HTTPS.';
  }
}

function update(active, data) {
  if (round !== active) return;
  if (document.hidden) {
    interrupt(active, 'The page was hidden. Keep it open and try the round again.');
    return;
  }
  if (data.type === 'countdown') {
    show('countdown', 'Get ready', data.seconds, `Get ready: ${active.name}`);
  } else if (data.type === 'live') {
    show('live', 'Measuring', data.seconds, `Go! Applause for ${active.name}`);
  } else if (data.type === 'level') {
    visibleLevel = Math.max(data.level, visibleLevel * 0.8);
    meter(visibleLevel);
    clock.textContent = String(data.seconds).padStart(2, '0');
    if (active.id) connection?.send({ type: 'level', id: active.id, level: visibleLevel, seconds: data.seconds });
  } else if (data.type === 'result') {
    const wasFocused = document.activeElement === cancel;
    release(active);
    const warning = data.clipped ? ' The mic clipped; treat this result with caution.' : '';
    if (active.id) {
      const sent = connection?.send({ type: 'result', id: active.id, score: data.score, clipped: data.clipped });
      selection = null;
      team.value = '';
      controls();
      show(sent === false ? 'error' : 'idle', sent === false ? 'Not sent' : 'Done', ROUND_SECONDS,
        `${active.name} scored ${data.score}.${warning}${sent === false ? ' The room display disconnected; run the round again.' : ''}`, null);
    } else {
      results.push({ name: active.name, score: data.score, clipped: data.clipped });
      save();
      renderResults();
      team.value = '';
      show('idle', 'Done', ROUND_SECONDS, `${active.name} scored ${data.score}.${warning}`);
      if (wasFocused) team.focus({ preventScroll: true });
    }
  }
}

async function begin(name, id) {
  const active = { name, id };
  round = active;
  controls();
  show('arming', 'Starting mic', ROUND_SECONDS, 'Allow microphone access if your browser asks.');
  try {
    if (!isSecureContext) {
      interrupt(active, 'The microphone needs HTTPS. Open the secure site on this phone.');
      return;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || !navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) {
      interrupt(active, 'This browser does not support the live meter. Try Safari or Chrome.');
      return;
    }
    active.context = new Context();
    const resumed = active.context.resume().then(() => null, error => error);
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, autoGainControl: false, echoCancellation: false, noiseSuppression: false },
      video: false,
    });
    if (round !== active) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    active.stream = stream;
    active.watchdog = setTimeout(() => {
      interrupt(active, 'The microphone did not finish in time. Keep this page open and try again.');
    }, (ROUND_SECONDS + COUNTDOWN_SECONDS + 4) * 1000);
    for (const track of stream.getAudioTracks()) {
      for (const event of ['ended', 'mute']) {
        track.addEventListener(event, () => interrupt(active, 'The microphone was interrupted. Try the round again.'), { once: true });
      }
    }
    const resumeError = await resumed;
    if (round !== active) return;
    if (resumeError) throw resumeError;
    await active.context.audioWorklet.addModule(new URL('./meter-worklet.mjs', import.meta.url));
    if (round !== active) return;
    active.source = active.context.createMediaStreamSource(stream);
    // The node never copies input to output; connecting its silent output keeps the graph running.
    active.node = new AudioWorkletNode(active.context, 'crowd-meter', { channelCount: 1, channelCountMode: 'explicit' });
    active.node.port.onmessage = ({ data }) => update(active, data);
    active.node.addEventListener('processorerror', () => interrupt(active, 'The meter stopped. Try the round again.'), { once: true });
    active.context.addEventListener('statechange', () => {
      if (active.context.state !== 'running') interrupt(active, 'Audio was interrupted. Try the round again.');
    });
    show('countdown', 'Get ready', COUNTDOWN_SECONDS, `Get ready: ${name}`);
    active.source.connect(active.node).connect(active.context.destination);
  } catch (error) {
    interrupt(active, micError(error));
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (round || start.disabled) return;
  const name = roomCode === null ? teamName(team.value) : selection?.name;
  if (!name || (roomCode === null && results.some(result => result.name.toLowerCase() === name.toLowerCase()))) {
    show('error', 'Check team', ROUND_SECONDS, name ? 'That team already has a score. Use a different name.' : 'Enter a valid team name to start.');
    team.setAttribute('aria-invalid', 'true');
    team.focus();
    return;
  }
  team.removeAttribute('aria-invalid');
  team.blur();
  void begin(name, selection?.id);
  if (round) cancel.focus({ preventScroll: true });
});

team.addEventListener('input', () => {
  if (team.hasAttribute('aria-invalid')) {
    team.removeAttribute('aria-invalid');
    show('idle', 'Ready', ROUND_SECONDS, readyCue);
  }
});
cancel.addEventListener('click', () => {
  if (round) interrupt(round, 'Round cancelled. No score was saved.', true);
  if (!start.disabled) start.focus();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && round) interrupt(round, 'The page was hidden. Keep it open and try the round again.');
});
window.addEventListener('pagehide', () => {
  if (round) interrupt(round, 'The page was closed during the round. Try again.');
});
reset.addEventListener('click', () => {
  dialog.returnValue = 'keep';
  dialog.showModal();
});
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'clear' || round) return;
  results = [];
  save();
  renderResults();
  show('idle', 'Ready', ROUND_SECONDS, 'Scores cleared. Start a new round when you’re ready.');
  team.focus();
});

async function pair() {
  $('phone-leaderboard').hidden = true;
  $('join-room').hidden = true;
  $('pair-note').hidden = false;
  controls();
  show('idle', 'Connecting', ROUND_SECONDS, 'Connecting to the room display…');
  try {
    const { connectPhone } = await import('./pair.mjs');
    connection = connectPhone(roomCode, {
      status(status, detail) {
        connectionReady = status === 'connected';
        if (!connectionReady) {
          selection = null;
          team.value = '';
          if (round) interrupt(round, 'The room display disconnected. No score was sent.');
        }
        controls();
        if (status === 'connected') {
          show('idle', 'Connected', ROUND_SECONDS, 'Choose a team on the room display.');
        } else if (status !== 'connecting') {
          show('error', 'Disconnected', ROUND_SECONDS, detail || 'Reconnect with the link from the room display.');
        }
      },
      message(data) {
        if (data?.type !== 'team' || round) return;
        if (data.id === null) {
          selection = null;
          team.value = '';
          if (state.textContent !== 'Done') show('idle', 'Connected', ROUND_SECONDS, 'Choose a team on the room display.');
        } else {
          const name = teamName(data.name);
          if (!name || typeof data.id !== 'string' || !data.id || data.id.length > 80) return;
          selection = { id: data.id, name };
          team.value = name;
          show('idle', 'Ready', ROUND_SECONDS, `Start the round for ${name}.`);
        }
        controls();
      },
    });
  } catch {
    show('error', 'Disconnected', ROUND_SECONDS, 'Could not connect. Reopen the link from the room display.');
  }
}

renderResults();
controls();
if (roomCode !== null) void pair();
else {
  $('join-form').addEventListener('submit', event => {
    event.preventDefault();
    const input = $('join-code');
    const code = input.value.toUpperCase().replace(/[\s-]/g, '');
    if (!/^[A-HJ-NP-Z2-9]{12}$/.test(code)) {
      input.setAttribute('aria-invalid', 'true');
      $('join-feedback').textContent = 'Enter the 12-character code shown on the room display.';
      input.focus();
      return;
    }
    // Explicit index path works for deployments mounted under a subdirectory.
    const target = new URL('./index.html', location.href);
    target.hash = `room=${code}`;
    if (location.pathname === target.pathname) {
      history.replaceState(null, '', target);
      location.reload();
    } else {
      location.href = target;
    }
  });
  $('join-code').addEventListener('input', event => {
    if (!event.currentTarget.hasAttribute('aria-invalid')) return;
    event.currentTarget.removeAttribute('aria-invalid');
    $('join-feedback').textContent = 'Enter the code shown on the laptop before sharing its screen.';
  });
}
