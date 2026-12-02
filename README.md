# Clapometer

Compare crowd reactions at a hackathon with one dashboard. It uses the microphone on the device you open it on. No account, audio files, or uploads.

## Use the hosted app

Open [Clapometer](https://jcrossman.github.io/clapometer/) on your laptop or phone. Add teams, then click **Start applause for [team]** and allow microphone access if asked. Cue the crowd at **Go!** and click **Stop & save score** when the applause is done. The leaderboard sorts automatically, and the next unmeasured team is selected. Use **Presentation view** when screensharing; Start and Stop stay available.

Teams and scores stay in this browser; they are not shared with teammates who open the link. Run the event in one tab. The old `/room.html` bookmark opens the same dashboard. Data from a localhost preview stays in that preview’s separate browser storage.

Use **Edit** in the team roster to rename a team without changing its score. **Reset reading** clears only that team's saved result; **Remove** deletes the team. **Clear scores** resets the leaderboard without removing the roster. Leave Presentation view to manage teams.

The GitHub Pages link is public. Publishing the source repository is a separate decision.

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

The leaderboard shows a **Clap Score** from 0 to 100: higher is louder. It converts the average microphone level between Start and Stop, excluding the microphone check: −60 dBFS or quieter scores 0, and 0 dBFS scores 100, with a linear scale in between. The score is device-relative, not calibrated room dB SPL. The live meter still shows dBFS from −90 to 0; 0 dBFS is full scale, not silence. Use similar durations for fair comparisons. Ranks use the average dBFS shown beneath each score, so different readings can have the same rounded Clap Score but different ranks. Equal dBFS readings tie; silence scores 0 and is distinct from no measurement.

Old 0–100 scores are retained as unranked legacy scores. Select a team to remeasure it in dBFS. Cancelling, closing, or hiding the page during a measurement discards that attempt without replacing the previous result.

Keep the same device, browser, microphone, and location for the entire vote. This measures crowd noise, including cheering and speech, not just applause. The app asks the browser to disable gain control, noise suppression, and echo cancellation, but devices may still process the input. A clipping flag means the signal hit the microphone's upper limit often enough that a loud result may be less reliable.

If the saved roster cannot be read safely, the app leaves it untouched and does not save changes in that tab. Restore a valid roster in browser storage before reloading. Browser storage can be lost when site data is cleared, so do not rely on it as a long-term backup.

## Tests

Run the scoring tests with a current Node.js release:

```sh
node --test
```

## License and brand assets

The original project code is available under the [MIT License](LICENSE). Third-party branding is not covered by that license.

The [GitHub Invertocat](https://brand.github.com/GitHub_Logos.zip) is a third-party brand asset. Its inclusion does not grant permission to reuse it; see [GitHub's logo guidance](https://brand.github.com/foundations/logo). Previous Git history contains other third-party branding that is not covered by the MIT License.
