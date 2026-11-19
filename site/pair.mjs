const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const codePattern = /^[A-HJ-NP-Z2-9]{12}$/;
const connectTimeout = 18_000;
let peerModule;

export function newRoomCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => alphabet[byte & 31]).join('');
}

export function hostRoom(code, callbacks) {
  return pair(code, callbacks, true);
}

export function connectPhone(code, callbacks) {
  return pair(code, callbacks, false);
}

function pair(code, { status, message }, hosting) {
  let peer, connection, registration, handshake, heartbeat, lastHeard;
  let closed = false, ready = false;
  let offeredId = null, recording = false;

  function dispose() {
    if (closed) return;
    closed = true;
    clearTimeout(registration);
    clearTimeout(handshake);
    clearInterval(heartbeat);
    connection?.close();
    peer?.destroy();
  }

  function fail(detail, state = 'error') {
    if (closed) return;
    dispose();
    status(state, detail);
  }

  function lost(channel, timedOut = false) {
    if (closed || channel !== connection) return;
    const wasReady = ready;
    connection = undefined;
    ready = false;
    clearTimeout(handshake);
    clearInterval(heartbeat);
    channel.close();
    const detail = wasReady
      ? 'Connection lost. Reopen the pairing link on the phone.'
      : timedOut
        ? 'Pairing timed out. Try opening the link again on the same Wi-Fi.'
        : 'Could not pair. The room may already have a phone, or the network may block WebRTC.';
    if (hosting) status('disconnected', detail);
    else fail(detail, wasReady ? 'disconnected' : 'error');
  }

  function write(channel, packet) {
    if (closed || channel !== connection || !channel?.open) return false;
    try {
      channel.send(packet);
      return true;
    } catch {
      lost(channel);
      return false;
    }
  }

  function activate(channel) {
    clearTimeout(handshake);
    lastHeard = Date.now();
    ready = true;
    heartbeat = setInterval(() => {
      if (Date.now() - lastHeard >= 20_000) lost(channel, true);
      else write(channel, { control: 'ping' });
    }, 5_000);
    status('connected');
  }

  function receive(channel, packet) {
    if (closed || channel !== connection || !packet || typeof packet !== 'object') return;
    if (!ready) {
      if (!hosting && packet.control === 'accepted') activate(channel);
      return;
    }
    lastHeard = Date.now();
    if (packet.control === 'ping') {
      write(channel, { control: 'pong' });
      return;
    }
    if (hosting && packet.control === 'cleared' && typeof packet.id === 'string') {
      message({ type: 'team-cleared', id: packet.id });
      return;
    }
    const data = packet.data;
    if (!data || typeof data !== 'object') return;
    if (!hosting) {
      if (data.type !== 'team' || recording) return;
      const previous = offeredId;
      offeredId = data.id;
      message(data);
      // Start sends arming synchronously, before requesting the microphone.
      // A clear racing that gesture is ignored until the round actually ends.
      if (data.id === null && previous) write(channel, { control: 'cleared', id: previous });
    } else {
      message(data);
    }
  }

  function attach(channel) {
    connection = channel;
    handshake = setTimeout(() => lost(channel, true), connectTimeout);
    channel.on('open', () => {
      if (hosting && write(channel, { control: 'accepted' })) activate(channel);
    });
    channel.on('data', packet => receive(channel, packet));
    channel.on('close', () => lost(channel));
    channel.on('error', () => lost(channel));
  }

  async function start() {
    if (closed) return;
    if (typeof code !== 'string' || !codePattern.test(code)) {
      fail('Invalid room code. Copy a fresh link from the room display.');
      return;
    }
    if (typeof RTCPeerConnection === 'undefined') {
      fail('WebRTC is not available in this browser. Try a current browser over HTTPS.');
      return;
    }
    status('connecting', 'Connecting to the pairing service…');
    if (closed) return;
    registration = setTimeout(() => fail('The pairing service did not respond. Check your internet connection and try again.'), connectTimeout);
    try {
      peerModule ??= import('https://cdn.jsdelivr.net/npm/peerjs@1.5.5/+esm').catch(error => {
        peerModule = undefined;
        throw error;
      });
      const { Peer } = await peerModule;
      if (closed) return;
      const roomId = `applausometer-room-${code}`;
      peer = new Peer(hosting ? roomId : undefined, {
        host: '0.peerjs.com',
        port: 443,
        path: '/',
        secure: true,
        config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
      });
      peer.on('open', () => {
        if (closed) return;
        clearTimeout(registration);
        if (hosting) status('waiting', 'Open the pairing link on the measuring phone.');
        else attach(peer.connect(roomId, { label: 'applausometer-v1', reliable: true, serialization: 'json' }));
      });
      peer.on('connection', channel => {
        if (closed || !hosting || connection || channel.label !== 'applausometer-v1') channel.close();
        else attach(channel);
      });
      peer.on('disconnected', () => fail('The pairing service disconnected. Open a new room or pairing link.', !hosting && ready ? 'disconnected' : 'error'));
      peer.on('error', error => {
        if (error.type === 'peer-unavailable') {
          fail('Room not found. Make sure the room display is open and use its current link.');
        } else if (error.type === 'unavailable-id') {
          fail('That room code is already in use. Create a new link.');
        } else if (error.type === 'browser-incompatible') {
          fail('This browser does not support WebRTC data channels. Try a current browser.');
        } else if (['network', 'socket-error', 'socket-closed'].includes(error.type)) {
          fail('Could not reach the public pairing server. Check your internet connection and try again.', !hosting && ready ? 'disconnected' : 'error');
        } else if (hosting && connection && error.type === 'webrtc') {
          lost(connection);
        } else {
          fail('Could not connect to the pairing service. Check the network and try again.');
        }
      });
    } catch {
      fail('Could not load pairing. Check your internet connection and try again.');
    }
  }

  queueMicrotask(start);
  return {
    send(data) {
      if (!ready || closed) return false;
      if (!hosting && offeredId && data?.id === offeredId) {
        if (data.type === 'phase' && ['arming', 'countdown', 'live'].includes(data.phase)) recording = true;
        if (data.type === 'phase' && ['idle', 'error'].includes(data.phase)) recording = false;
        if (data.type === 'result') {
          recording = false;
          offeredId = null;
        }
      }
      return write(connection, { data });
    },
    close: dispose,
  };
}
