# Goli Football

Play four-a-side football in Bangladesh against the computer or a friend online. The players are the kids of the neighbourhood: three in the field and one in goal on each side. Play on the grass of Para Field, in a lane in Old Dhaka, on the sandy riverbank or on the Workbench, a stadium of felt and toys on a carpenter's table. Every pitch has day and night.

The game comes in two looks. The one it starts with is taken from ছুটি (Chuti), a street football game by the same author: flat bright paint, a dark line round everything, hand-painted shop signs and menus out of an exercise book. **Look** in the settings changes to the softer painted one.

Every tackle on the player with the ball and every shot at the goalkeeper turns into a duel in slow motion. A big ring closes round a circle: press once, just as the two meet. Whoever is nearer to the perfect moment wins the ball, gets past, scores or saves. The ring sets off sooner or later, so the moment is a new one every time, and you see your own timing only. A perfect press, in the green, always beats the computer, gives your whole team its energy back and makes the winner of a tackle faster for a while. Running the ball straight at the goalkeeper is such a duel too.

**[Download the offline game](https://github.com/Fazle-Rabbi-Tusher/streetfootball/raw/refs/heads/main/outputs/Goli%20Football.html)** · [Watch a preview](outputs/Footwork.mp4) · [Controls and development guide](work/README.md)

![Two kids fight for the ball in a lane of Old Dhaka](outputs/Old%20Dhaka.jpg)

## Play

Open the downloaded HTML file in Chrome or Edge with WebGL 2 enabled. Everything needed to play is in that one file. Choose a pitch on the title screen, where the kids are just measuring the goal with their feet, and select **Kick off**. The game is in English and Bangla.

Attack to the right. Move with the **arrow keys**. Hold **Shift** to sprint or **C** to keep the ball close. Use **A** to pass or switch players and **S** to shoot or tackle. Hold **S** to build power and release to strike. Without the ball, press **S** twice or **F** for a slide tackle. Every key can be changed under **Controls**, and phones can choose between four button layouts under **Button layout**.

In a duel press once, with any of these keys, **Space**, a click or a tap, just as the ring meets the circle. **Slow-motion duels** in the settings switches the scenes off. **Graphics** sets the picture to Low, Medium or High, or leaves the choice to the game (Auto).

After a goal you are offered five celebrations: press **1** to **5**, or tap one on a phone. There are fourteen, from a rickshaw ride to a boat race on dry land, and the team-mates join in. They were first made for ছুটি, too.

Try **W** followed by **S** for a flick and volley. While a lob or flick is in the air, **S** volleys, **Q** heads and **D** attempts a bicycle kick. Press **B** to cycle through the four camera angles. Touch and standard gamepad controls are also supported. Watch the grass and leaves for gusts that can carry a high lob.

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

The [source guide](work/README.md) describes the engine, the duels, the pitches and the tests. All pitches, players and title pictures are drawn in code; the engine and the Workbench pitch come from Woodwork, and the Chuti look and the goal celebrations from ছুটি, both by the same author. Where the recorded sounds come from is in [CREDITS.md](work/assets/sounds/CREDITS.md).
