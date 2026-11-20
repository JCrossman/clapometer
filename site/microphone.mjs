function micError(error) {
  switch (error.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Microphone access was blocked. Allow it in your browser’s site settings, then try again.';
    case 'NotFoundError':
      return 'No microphone found. Connect a microphone and try again.';
    case 'NotReadableError':
    case 'AbortError':
      return 'Could not use the microphone. Check whether another app is using it and try again.';
    default:
      return 'Could not start the meter. Try again in a current browser over HTTPS.';
  }
}

export async function connectMicrophone(signal, notify) {
  if (signal.aborted) return;
  if (!isSecureContext) {
    notify({ type: 'error', message: 'The microphone needs a secure connection. Open this site over HTTPS.' });
    return null;
  }
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context || !navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) {
    notify({ type: 'error', message: 'This browser does not support the live meter. Try a current browser.' });
    return null;
  }

  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let context, stream, source, node, watchdog, finished = false;
  function stop() {
    finished = true;
    listeners.abort();
    clearTimeout(watchdog);
    if (node) {
      node.port.close();
      node.disconnect();
    }
    source?.disconnect();
    stream?.getTracks().forEach(track => track.stop());
    if (context && context.state !== 'closed') context.close().catch(error => console.warn(error));
  }
  function finish(data) {
    if (finished) return;
    stop();
    notify(data);
  }
  const fail = message => finish({ type: 'error', message });
  const interrupted = () => fail('The microphone was interrupted. Check your input and enable it again.');
  const hidden = () => fail('The microphone was turned off because the page was hidden.');
  function watch(message, timeout = 8_000) {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => fail(message), timeout);
  }

  signal.addEventListener('abort', stop, options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hidden(); }, options);
  window.addEventListener('pagehide', hidden, options);
  if (document.hidden) {
    hidden();
    return;
  }

  try {
    context = new Context();
    const resumed = context.resume().then(() => null, error => error);
    const input = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, autoGainControl: false, echoCancellation: false, noiseSuppression: false },
      video: false,
    });
    if (finished) {
      input.getTracks().forEach(track => track.stop());
      return;
    }
    stream = input;
    watch('The microphone did not start. Check your audio input and try again.');
    for (const track of stream.getAudioTracks()) {
      track.addEventListener('ended', interrupted, options);
      track.addEventListener('mute', interrupted, options);
      if (track.readyState !== 'live' || track.muted) {
        interrupted();
        return;
      }
    }
    const resumeError = await resumed;
    if (finished) return;
    if (resumeError) throw resumeError;
    await context.audioWorklet.addModule(new URL('./meter-worklet.mjs?v=3', import.meta.url));
    if (finished) return;
    source = context.createMediaStreamSource(stream);
    node = new AudioWorkletNode(context, 'crowd-meter', { channelCount: 1, channelCountMode: 'explicit' });
    node.port.onmessage = ({ data }) => {
      if (finished) return;
      if (document.hidden) hidden();
      else {
        if (data.type === 'level') watch('The microphone stopped sending audio. Check your input and try again.');
        notify(data);
      }
    };
    node.addEventListener('processorerror', () => fail('The meter stopped. Try the round again.'), options);
    context.addEventListener('statechange', () => { if (context.state !== 'running') interrupted(); }, options);
    if (context.state !== 'running') {
      interrupted();
      return;
    }
    // The worklet connects to the audio graph but does not play back the microphone.
    source.connect(node).connect(context.destination);
    return (type, id) => {
      if (!finished) node.port.postMessage({ type, id });
    };
  } catch (error) {
    fail(micError(error));
  }
}
