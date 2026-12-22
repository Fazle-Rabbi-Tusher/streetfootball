# Goli Football

Play three-a-side street football in Bangladesh. Take the green team through a match on a lane in Old Dhaka or on a sandy riverbank at sunset.

**[Download the offline game](https://github.com/Fazle-Rabbi-Tusher/streetfootball/raw/refs/heads/main/outputs/Goli%20Football.html)** · [Watch the slow-motion preview](outputs/Footwork.mp4) · [Controls and development guide](work/README.md)

![A player in green dribbles past a rickshaw and shops in Old Dhaka](outputs/Old%20Dhaka.jpg)

## Play

Open the downloaded HTML file in Chrome or Edge with WebGL 2 enabled. Everything needed to play is in that one file. Choose a pitch with the arrows on the title screen and select **Kick off**.

Attack to the right. Move with **WASD** or the arrow keys. Hold **Shift** for a longer sprint touch or **C** to keep the ball close. Use **J** to pass or switch players and **K** to shoot or tackle. Hold **K** to build power and release to strike.

Try **I** followed by **K** for a flick and volley, or **U** followed by **K** for a teammate's volley. Press **B** to cycle through the three camera angles. Touch and standard gamepad controls are also supported.

## Build and test

With Node.js and npm installed, run these commands from the repository root.

```sh
cd work
npm ci
npm test
npm run build
```

Open `work/dist/Goli Football.html` from the repository root to try your build. The checked-in game in `outputs/` is the standalone release. To refresh it after a successful build, copy the new HTML file into `outputs/`.

The [source guide](work/README.md) describes the animation, ball physics, artwork and offline browser test. The first-party artwork prompts are in [art-direction.txt](work/art-direction.txt).
