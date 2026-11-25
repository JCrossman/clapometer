# Clapometer

Compare crowd reactions at a hackathon with one dashboard. It uses the microphone on the device you open it on. No account, audio files, or uploads.

## Use the hosted app

Open [Clapometer](https://jcrossman.github.io/clapometer/) on your laptop or phone. Add teams, then click **Start applause for [team]** and allow microphone access if asked. Cue the crowd at **Go!** and click **Stop & save score** when the applause is done. The leaderboard sorts automatically, and the next unmeasured team is selected. Use **Presentation view** when screensharing; Start and Stop stay available.

Teams and scores stay in this browser; they are not shared with teammates who open the link. Run the event in one tab. The old `/room.html` bookmark opens the same dashboard. Data from a localhost preview stays in that preview’s separate browser storage.

Use **Edit** in the team roster to rename a team without changing its score. **Reset reading** clears only that team's saved result; **Remove** deletes the team. **Clear scores** resets the leaderboard without removing the roster. Leave Presentation view to manage teams.

The GitHub Pages link is public even though the source repository is private.

The public link-preview image is `site/share-card.png`. To update it, render `artwork/share-card.html` at 1200 × 630 CSS pixels at 1× scale and check that the image and Open Graph metadata in `site/index.html` agree.

Use **Enable microphone** to check the input before scoring. The idle meter shows room sound without scoring; **Turn off microphone** releases it when you're done. Use the same microphone, browser, and placement for every team. Test with your intended screensharing setup: Teams and other calling apps may also use the microphone or process its input.

## Run locally

From the repository root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```

Open [the local preview](http://127.0.0.1:8765/) on the computer running the server. On a separate phone, open the hosted HTTPS app instead.

GitHub Pages publishes only `site/`. If you host it elsewhere, use HTTPS and serve `.mjs` files as JavaScript. An unencrypted HTTP LAN address won't allow phone microphone access.

## Scoring and fairness

The live meter and leaderboard show **dBFS**: decibels relative to the microphone's digital full scale, not calibrated room dB SPL. Closer to 0 is louder; 0 dBFS is full scale, not silence. The round result uses average squared sample amplitude between Start and Stop and excludes the microphone check. Use similar durations for fair comparisons. The shared bars span −90 to 0 dBFS; weaker signals still show the actual number. Equal displayed readings tie, and silence is distinct from no measurement.

Old 0–100 scores are retained as unranked legacy scores. Select a team to remeasure it in dBFS. Cancelling, closing, or hiding the page during a measurement discards that attempt without replacing the previous result.

Keep the same device, browser, microphone, and location for the entire vote. This measures crowd noise, including cheering and speech, not just applause. The app asks the browser to disable gain control, noise suppression, and echo cancellation, but devices may still process the input. A clipping flag means the signal hit the microphone's upper limit often enough that a loud result may be less reliable.

## Tests

Run the scoring tests with a current Node.js release:

```sh
node --test
```
