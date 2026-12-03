# Clapometer

**Let the crowd have its say.** Clapometer turns your device's microphone into an applause meter and leaderboard for hackathons, demos, and other friendly showdowns.

No account. No audio files. No uploads.

![Clapometer dashboard showing the applause meter and an empty leaderboard](docs/clapometer-dashboard.png)

[Open Clapometer](https://jcrossman.github.io/clapometer/)

## Ready, set, applaud

1. Open Clapometer on your laptop or phone and add your teams.
2. Select a team, choose **Start applause for [team]**, and allow microphone access if asked.
3. Cue the crowd at **Go!** When the applause is done, choose **Stop & save score**.
4. Repeat for each team. The leaderboard sorts itself, and the next unmeasured team is selected automatically.

Sharing the big screen? Switch to **Presentation view**. Start and Stop stay available, so you can keep the show moving.

Use **Enable microphone** to check the room level without scoring. **Turn off microphone** releases it when you're done. Test with your intended screensharing setup: Teams and other calling apps may also use the microphone or process its input.

## Your teams, your browser

Teams and scores stay in the browser on the device running the app; they aren't shared with others who open the link. Run the event in one tab. The old `/room.html` bookmark opens the same dashboard. A localhost preview has its own separate browser storage.

Leave Presentation view to manage teams. **Edit** renames a team without changing its score; **Reset reading** clears just that team's result; and **Remove** deletes the team. **Clear scores** resets the leaderboard but keeps the roster.

Browser storage can disappear when site data is cleared, so don't rely on it as a long-term backup. If a saved roster cannot be read safely, the app leaves it untouched and doesn't save changes in that tab. Restore a valid roster in browser storage before reloading.

## What makes a fair clap-off?

The leaderboard shows a **Clap Score** from 0 to 100: higher means louder. It's calculated from the average microphone level between Start and Stop, excluding the microphone check. The score is device-relative, not calibrated room dB SPL.

- Use the same device, browser, microphone, and placement for every team, and aim for similar measurement durations.
- Clapometer measures crowd noise, including cheers and speech, not applause alone. It asks the browser to disable gain control, noise suppression, and echo cancellation, but devices may still process the input.
- A clipping flag means the signal hit the microphone's upper limit often enough that a loud result may be less reliable.

Under the hood, −60 dBFS or quieter scores 0 and 0 dBFS scores 100, with a linear scale in between. The live meter shows −90 to 0 dBFS; 0 dBFS is full scale, not silence. Ranks use the average dBFS shown beneath each score, so different readings can share a rounded Clap Score but have different ranks. Equal dBFS readings tie; silence scores 0 and is distinct from no measurement.

Old 0–100 scores are retained as unranked legacy scores. Select a team to remeasure it in dBFS. Cancelling, closing, or hiding the page during a measurement discards that attempt without replacing the previous result.

## Run locally

From the repository root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```

Open [the local preview](http://127.0.0.1:8765/) on the computer running the server. On a separate phone, open the hosted HTTPS app instead.

GitHub Pages publishes only `site/`. If you host it elsewhere, use HTTPS and serve `.mjs` files as JavaScript. An unencrypted HTTP LAN address won't allow phone microphone access.

The public link-preview image is `site/share-card.png`. To update it, render `artwork/share-card.html` at 1200 × 630 CSS pixels at 1× scale and check that the image and Open Graph metadata in `site/index.html` agree.

## Tests

Run the tests with a current Node.js release:

```sh
node --test
```

## License and brand assets

The original project code is available under the [MIT License](LICENSE). Third-party branding is not covered by that license.

The [GitHub Invertocat](https://brand.github.com/GitHub_Logos.zip) is a third-party brand asset. Its inclusion does not grant permission to reuse it; see [GitHub's logo guidance](https://brand.github.com/foundations/logo). Previous Git history contains references to other third-party branding that is not covered by the MIT License.
