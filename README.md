# Goli Football

Play four-a-side football in Bangladesh against the computer or a friend online. The players are the kids of the neighbourhood, twelve boys and thirteen girls, each with a face, a build and clothes of their own: three in the field and one in goal on each side. Play on the grass of Para Field, in a lane in Old Dhaka, on the sandy riverbank or on the Workbench, a stadium of felt and toys on a carpenter's table. Every pitch has day and night.

Everything in it looks painted by hand: soft brushwork in warm light, a thin line of ink round the kids, grass that bends in the wind, and menus and signs like the art on the back of a rickshaw.

There are no ordinary tackles and shots here. Every tackle, every opponent you take on, every shot and every save is a short scene in slow motion. A football rolls along a bar at the bottom of the screen, over 3, 2 and 1 and into the green. Press once while it is in the green and you win; in the gold, in the middle, your timing is perfect. You see your own timing only, and it is another moment every time.

Shooting is the heart of it. A shot is cut together like a film: the eyes, the boots, the goalkeeper through the net, the strike, the ball on its way, the glove, the net, the joy. There are more than sixty camera views, dealt out anew every time, so no two shots look the same. Every other shot begins with a street move: a roulette and then a knuckleball, a rainbow flick and then a bicycle kick. Win the ball near the goal and the shot follows at once. A save is not always the end: the ball goes up, and a friend strikes it once more. A perfect shot may take the goalkeeper along into the net. Your finest goals are shown again, and at the end of a match there is a film of the best three.

Whoever wins a duel does a street skill move, and never the same one twice in a row: a rainbow flick, a panna, a roulette, a seal dribble, an elastico, a scissor steal and thirty more. The better the timing, the greater the move. A cross is struck out of the air, with a bicycle kick, a diving header or a flying side kick. All 64 moves, shots and saves have a name and one to five stars, and the game keeps count of the ones you have done. Get past the goalkeeper with the ball, and the goal is empty.

Good timing, street tricks and passes fire your team up. When the flame under its name is full, you have a super shot, from anywhere on the pitch. A goal against you fills half of it at once. And nobody goes home with a draw: the next goal wins.

**[Download the offline game](https://github.com/Fazle-Rabbi-Tusher/streetfootball/raw/refs/heads/main/outputs/Goli%20Football.html)** · [Watch a preview](outputs/Footwork.mp4) · [Controls and development guide](work/README.md)

![Two kids fight for the ball in a lane of Old Dhaka](outputs/Old%20Dhaka.jpg)

## Play

Open the downloaded HTML file in Chrome or Edge with WebGL 2 enabled. Everything needed to play is in that one file. Choose a pitch on the title screen, where the kids are just measuring the goal with their feet, and select **Kick off**. The game is in English and Bangla.

Attack to the right. Move with the **arrow keys** and hold **Shift** to sprint. There are only four more keys, and one press is enough for each of them:

| Key | With the ball | Without it |
| --- | --- | --- |
| **A** | Pass | Take another player |
| **S** | Shoot, from anywhere in the other half | Go in on the ball, or run after it |
| **D** | Take on the opponent in front of you; with nobody near, a street trick | Slide |
| **Q** | Lob: near the goal a friend strikes it out of the air | |

In a slow-motion scene press any letter, **Space**, the mouse or the screen once while the football on the bar is in the green.

Every key can be changed under **Controls**. On a phone there are five round buttons, in four layouts to choose from under **Button layout**. Standard gamepads work too. **Graphics** sets the picture to Low, Medium or High, or leaves the choice to the game (Auto).

After a goal you are offered five celebrations: press **1** to **5**, or tap one on a phone. There are fourteen, from a rickshaw ride to a boat race on dry land, and the team-mates join in. They were first made for ছুটি (Chuti), a street football game by the same author.

After the press of a shot, press again to see the end of it sooner. The same goes for a replay and a celebration.

Press **S** while a pass is on its way to you for a first-time shot. Press **B** to cycle through the four camera angles. Watch the grass and leaves for gusts that can carry a high ball.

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

The [source guide](work/README.md) describes the engine, the scenes, the pitches and the tests. All pitches, players and title pictures are drawn in code; the engine and the Workbench pitch come from Woodwork, and the goal celebrations from ছুটি (Chuti), both by the same author. Where the recorded sounds come from is in [CREDITS.md](work/assets/sounds/CREDITS.md).
