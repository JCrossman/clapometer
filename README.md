# Applausometer

Compare crowd reactions at a hackathon with one dashboard. It uses the microphone on the device you open it on. No account, audio files, or uploads.

## Use the hosted app

Open [Applausometer](https://jcrossman.github.io/applausometer/) on your laptop or phone. Add teams, then click **Start applause for [team]** and allow microphone access if asked. Cue the crowd at **Go!** and click **Stop & save score** when the applause is done. The leaderboard sorts automatically, and the next unmeasured team is selected. Use **Presentation view** when screensharing; Start and Stop stay available.

Teams and scores stay in this browser. The old `/room.html` bookmark opens the same dashboard. Data from a localhost preview stays in that preview’s separate browser storage.

Use **Enable microphone** to check the input before scoring. The idle meter shows room sound without scoring; **Turn off microphone** releases it when you're done. Use the same microphone, browser, and placement for every team. Test with your intended screensharing setup: Teams and other calling apps may also use the microphone or process its input.

## Run locally

From the repository root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```

Open [the local preview](http://127.0.0.1:8765/) on the computer running the server. On a separate phone, open the hosted HTTPS app instead.

GitHub Pages publishes only `site/`. If you host it elsewhere, use HTTPS and serve `.mjs` files as JavaScript. An unencrypted HTTP LAN address won't allow phone microphone access.

## Scoring and fairness

Each round measures from microphone activation to **Stop & save score**. The score is a fixed 0–100 mapping of the average squared sample amplitude (a logarithmic loudness scale). A longer round does not earn extra points; use similar durations for fair comparisons. Quiet input can score zero, which is distinct from an unmeasured team. Scores are not calibrated decibels, and equal displayed scores tie. Cancelling, closing, or hiding the page during a measurement discards it.

Keep the same device, browser, microphone, and location for the entire vote. This measures crowd noise, including cheering and speech, not just applause. The app asks the browser to disable gain control, noise suppression, and echo cancellation, but devices may still process the input. A clipping flag means the signal hit the microphone's upper limit often enough that a loud result may be less reliable.

## Tests

Run the scoring tests with a current Node.js release:

```sh
node --test
```
