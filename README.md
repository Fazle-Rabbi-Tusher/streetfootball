# Goli Football

Play four-a-side football in Bangladesh against the computer or a friend online. The players are the kids of the neighbourhood, twelve boys and thirteen girls, each with a face, a build and clothes of their own: three in the field and one in goal on each side. Play on the grass of Para Field, in a lane in Old Dhaka, on the sandy riverbank or on the Workbench, a stadium of felt and toys on a carpenter's table. Every pitch has day and night.

Everything in it looks painted by hand: soft brushwork in warm light, a thin line of ink round the kids, grass that bends in the wind, and menus and signs like the art on the back of a rickshaw.

It is fast, and it is live from one whistle to the other. The kids start, turn and stop in a moment, the ball stays close to their feet, and nobody has to wait for a tackle, a shot or a save. Only what you time perfectly gets a film of its own: a short montage in slow motion, and the match goes on.

**Shooting is the heart of it.** Hold Shoot while you run: a bar fills under your player, and a mark on the goal shows where the ball is going to go. The stick moves the mark into the corner, and the longer you hold, the higher it climbs. Let go in the gold and the shot is perfect: it bends round a defender and beats most goalkeepers. Any other shot is easy for him: too early and it is weak and misses the corner, too late and it flies over the bar. Hold Shoot while a pass or a cross is on its way to you, and your player strikes it first time, along the ground or out of the air, with a volley, a diving header, a scorpion kick or a bicycle kick. Let go of a bicycle kick in the gold and you see it in slow motion: the leap, the strike with a golden arc of tiger stripes behind the boot, and the ball on its way past the goalkeeper.

**Watch for the !** An opponent who is about to tackle has an orange exclamation mark over his head. When it turns gold, press Skill: your player gets past with a street skill move, never the same one twice in a row: a rainbow flick, a panna, a roulette, a seal dribble, an elastico, a jump over a sliding leg and thirty more. You see it in slow motion from close by, in three quick shots: how it begins, the moment in which time all but stands still, and how your player runs away from somebody who sees stars. The cameras change, so the same move looks different the next time.

**Winning the ball works the same way.** Hold Shoot and your player runs after it. Near the ball an orange ring closes in on it, and when the ring is gold, Skill is a perfect tackle, in slow motion as well.

The moment is never quite the same, so nobody learns it by heart, and the game only ever shows you your own. All 51 moves and shots have a name and one to five stars, and the game keeps count of the ones you have done.

**Over the line** the ball is out: a throw-in at the side, a corner kick or a goal kick behind the goal, with small bamboo flags in the corners. Nobody waits long for it. The nearest player runs there, somebody beside the pitch throws the ball back, and one press of Pass sends it in, from a corner high in front of the goal, for a header, a volley or a bicycle kick.

Nobody goes home with a draw: the next goal wins.

**[Download the offline game](https://github.com/Fazle-Rabbi-Tusher/streetfootball/raw/refs/heads/main/outputs/Goli%20Football.html)** · [Watch a preview](outputs/Footwork.mp4) · [Controls and development guide](work/README.md)

![A shot in a lane of Old Dhaka, with the bar under the player in the gold](outputs/Old%20Dhaka.jpg)

## Play

Open the downloaded HTML file in Chrome or Edge with WebGL 2 enabled. Everything needed to play is in that one file. Choose a pitch on the title screen, where the kids are just measuring the goal with their feet, and select **Kick off**. The game is in English and Bangla.

Attack to the right and move with the **arrow keys**. The left hand does the rest:

| Key | With the ball | Without it |
| --- | --- | --- |
| **S** | Hold to shoot, let go in the gold. A quick tap is a low, quick shot | Hold to run at the ball and win it |
| **A** | Pass to the friend with the white ring, also from a throw-in or a corner | Take another player |
| **D** | Beat an opponent, best when the **!** over his head is gold; with nobody near, show a street move | Tackle, best when the ring round the ball is gold |
| **W** | Through ball, ahead of a friend who runs | |
| **Q** | Lob, over everybody's head | |
| **Space** | Dash, with the ball or after it. Hold it (or **Shift**) to run faster | The same |

Every key can be changed under **Controls**. On a phone there are six round buttons, in four layouts to choose from under **Button layout**. Standard gamepads work too. **Graphics** sets the picture to Low, Medium or High, or leaves the choice to the game (Auto).

After your goal it is shown once more; any key goes on. Then you are offered five celebrations: press **1** to **5**, or tap one on a phone. There are fourteen, from a rickshaw ride to a boat race on dry land, and the team-mates join in. They were first made for ছুটি (Chuti), a street football game by the same author.

Press **B** to cycle through the four camera angles. Watch the grass and leaves for gusts that can carry a high ball.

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

The [source guide](work/README.md) describes the engine, the rules, the pitches and the tests. All pitches, players and title pictures are drawn in code; the engine and the Workbench pitch come from Woodwork, and the goal celebrations from ছুটি (Chuti), both by the same author. Where the recorded sounds come from is in [CREDITS.md](work/assets/sounds/CREDITS.md).
