# Applausometer

Compare crowd reactions at a hackathon. Use a phone on its own, or put the meter and standings on a laptop to screenshare with the room. No account or audio uploads.

## Run locally

From the repository root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```

Open [the phone meter](http://127.0.0.1:8765/) or [the room display](http://127.0.0.1:8765/room.html). Localhost is a secure context on the computer running the server; this preview URL is not usable from a separate phone.

## Use on an iPhone or Android phone

Serve only `site/` over HTTPS using an existing static host you control (or use a local HTTPS server with a certificate trusted by both devices). The repository can stay private. Plain HTTP at a LAN address such as `http://192.168.1.10:8765` will not give a separate phone microphone access. Serve `.mjs` files with a JavaScript MIME type such as `text/javascript`.

- **Phone only:** Open the site in Safari or Chrome, enter a team name, tap **Start round**, and allow microphone access. Cue the crowd at **Go!**, after the three-second countdown. Repeat from the same phone position. The scoreboard stays in that browser.
- **Room display:** Open `/room.html` on the laptop and choose **Open room**. Open the private pairing link on the phone, or open the same site on the phone and enter the room code under **Pair with a room display**. Add the teams on the laptop and queue one, then tap **Start round** on the phone. The dashboard receives the live meter and saves completed scores in the laptop browser. Use presentation mode to hide setup controls when sharing. Exit presentation mode to queue the next team.

Paired mode needs both devices online and uses a public PeerJS signaling server to broker a WebRTC data channel. The channel carries the selected team, the live level, and the score, not audio. Pair before screensharing and keep the link private. Networks that block peer-to-peer connections can prevent pairing; rehearse on the venue network and use phone-only mode as the fallback. Closing or hiding the phone page during a round discards that round.

## Scoring and fairness

Each round measures eight seconds of input. The score is a fixed 0–100 mapping of the average squared sample amplitude (a broad, logarithmic loudness scale). Quiet input can score zero; the loudest instant alone does not determine the result. Scores are not calibrated decibels, and equal displayed scores tie.

Keep the same device, browser, microphone, and location for the entire vote. This measures crowd noise, including cheering and speech, not just applause. The app asks the browser to disable gain control, noise suppression, and echo cancellation, but devices may still process the input. A clipping flag means the signal hit the microphone's upper limit often enough that a loud result may be less reliable.

## Tests

Run the scoring tests with a current Node.js release:

```sh
node --test
```
