# Goli Football

Play four-a-side football in Bangladesh against the computer or a friend online. Each side has three outfield players and a goalkeeper. Start on the grass at Para Field, play in a lane in Old Dhaka or head to the sandy riverbank.

New players start with the Real look and the Live camera. Use the sun or moon button to change the light. Watch the grass and leaves for gusts that can carry a high lob: they blow hardest on Para Field and the riverbank, and more lightly in Old Dhaka. The ball rolls ahead between touches and stays with you when you turn or stop. Hold **C** for shorter touches in a tight space.

**[Download the offline game](https://github.com/Fazle-Rabbi-Tusher/streetfootball/raw/refs/heads/main/outputs/Goli%20Football.html)** · [Watch the slow-motion preview](outputs/Footwork.mp4) · [Controls and development guide](work/README.md)

![A player in green dribbles past a rickshaw and shops in Old Dhaka](outputs/Old%20Dhaka.jpg)

## Play

Open the downloaded HTML file in Chrome or Edge with WebGL 2 enabled. Everything needed to play is in that one file. Choose a pitch with the arrows on the title screen and select **Kick off**.

Attack to the right. Move with the **arrow keys**. Hold **Shift** for a longer sprint touch or **C** to keep the ball close. Use **A** to pass or switch players and **S** to shoot or tackle. Hold **S** to build power and release to strike. Without the ball, press **S** twice or **F** for a slide tackle. Every key can be changed under **Controls**, and phones can choose between four button layouts under **Button layout**.

Try **W** followed by **S** for a flick and volley. While a lob or flick is in the air, **S** volleys, **Q** heads and **D** attempts a bicycle kick. Press **B** to cycle through the four camera angles. Touch and standard gamepad controls are also supported.

## Play online

Two players can play each other, each on their own device. The match needs the small room server in `work/server.mjs`, which has no dependencies.

```sh
cd work
node server.mjs
```

Open `http://localhost:8787` on both devices (or the server's public address once you host it), choose **Online**, then create a room and share the four-letter code, or use **Quick match**. The server only pairs players and relays their messages, so one instance carries many matches. See the [source guide](work/README.md) for hosting and limits.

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
