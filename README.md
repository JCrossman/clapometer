# Applausometer

Compare crowd reactions at a hackathon. Use your laptop microphone while you screenshare, or measure on a phone. No account or audio uploads.

## Use the hosted app

Open the [room display](https://jcrossman.github.io/applausometer/room.html) on your laptop. Add teams, enter **Presentation view** to screenshare, select **Next team**, and click **Start round**. Allow microphone access when asked. After the three-second countdown, cue the crowd at **Go!**. You can select and start the next team without leaving presentation view. Teams and scores stay in that browser.

Use the same microphone, browser, and placement for every team. Test with your intended screensharing setup: Teams and other calling apps may also use the microphone or process its input.

## Run locally

From the repository root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```

Open [the phone meter](http://127.0.0.1:8765/) or [the room display](http://127.0.0.1:8765/room.html). Localhost is a secure context on the computer running the server; this preview URL is not usable from a separate phone.

## Use a phone instead

- **Phone only:** Open the [standalone meter](https://jcrossman.github.io/applausometer/) in Safari or Chrome, enter a team name, tap **Start round**, and allow microphone access. Cue the crowd at **Go!**, after the three-second countdown. Repeat from the same phone position. The scoreboard stays in that browser.
- **Optional paired phone:** On the laptop room display, choose **Open room** under **Measuring phone**. Open the private pairing link on the phone or enter its code on the standalone page. Queue a team on the laptop, then tap **Start round** on the phone. The laptop saves the completed score. End the room to switch back to the laptop microphone.

Paired mode needs both devices online and uses a public PeerJS signaling server to broker a WebRTC data channel. The channel carries the selected team, the live level, and the score, not audio. Pair before screensharing and keep the link private. Networks that block peer-to-peer connections can prevent pairing; rehearse on the venue network or use the laptop microphone. Closing or hiding the measuring page during a round discards that round.

GitHub Pages publishes only `site/`. If you host it elsewhere, use HTTPS and serve `.mjs` files as JavaScript. An unencrypted HTTP LAN address won't allow phone microphone access.

## Scoring and fairness

Each round measures eight seconds of input. The score is a fixed 0–100 mapping of the average squared sample amplitude (a broad, logarithmic loudness scale). Quiet input can score zero; the loudest instant alone does not determine the result. Scores are not calibrated decibels, and equal displayed scores tie.

Keep the same device, browser, microphone, and location for the entire vote. This measures crowd noise, including cheering and speech, not just applause. The app asks the browser to disable gain control, noise suppression, and echo cancellation, but devices may still process the input. A clipping flag means the signal hit the microphone's upper limit often enough that a loud result may be less reliable.

## Tests

Run the scoring tests with a current Node.js release:

```sh
node --test
```
