# Goli Football

A 3D street football game set in Bangladesh, for one player against the computer or two players online. Every match is 4 v 4: three outfield players and a goalkeeper on each side. The players are the kids of the neighbourhood, twelve boys and thirteen girls.

There are four pitches, chosen with the picture cards on the title screen: a lane in Old Dhaka (পুরান ঢাকা), the riverbank (নদীর পাড়), the neighbourhood field, Para Field (পাড়ার মাঠ), and the Workbench (কাঠের মাঠ), a stadium of felt, wood and toys on a carpenter's table. Every pitch has day and night. The pitch is 36.4 by 18.8 metres. The gear opens match length, difficulty, graphics and camera settings. A match lasts 1, 3 or 5 minutes of active play. Goal celebrations and restarts pause the clock.

## Play

Open **Goli Football.html** in a WebGL 2 browser such as Chrome or Edge. The file includes all runtime code, art and fonts. You can play offline. Only the films that open the title screen lie beside it; on its own the file begins with the title picture.

You control Shobuj, the green team. Who plays is dealt out at random for every match; of the four on each side two are girls and two are boys. Attack the goal on the right. Follow the yellow triangle and ring. The bar under the player's name shows remaining stamina. The ball rebounds from the edges. There are no throw-ins or offsides. If it is a draw when the time is up, the next goal wins.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move and aim | Arrow keys | Left stick |
| Sprint | Shift | RT or LT |
| Pass. Without the ball: another player | A or X | A |
| Shoot. Without the ball: tackle, or run after it | S or Space | B |
| Skill: take on an opponent, or a street trick. Without the ball: slide | D or F | X, LB or RB |
| Lob | Q or W | Y |
| The one press in a slow-motion scene | Any letter, Space, Enter or a click | A, B, X, Y, LB or RB |
| Celebrate after your goal: one of the five on offer | 1 to 5 | X, Y, B, LB, RB |
| Change camera | B | Pause menu |
| Pause | Esc or P | Start |

One press is enough for everything. Only sprinting is held down.

**Change the keys.** On a computer, open **Controls** from the title screen or the pause menu. Every action has two key slots. Click one, then press the key you want; Backspace clears the slot and Esc cancels. A key that another action already uses swaps places with the one it replaces. **Default keys** puts everything back. The keys are saved in the browser with your other settings, so they are still there next time on the same device. The hints at the bottom of the screen always show your own keys.

**Camera.** There are four views. **Live** is the one new players start with: it sits low by the near touchline, glides with the ball and your player, looks a little ahead, turns gently toward the goal you are near, and pulls back when players are spread out or the ball is in the air. **Street** follows the ball at a low angle and pulls back on aerial passes. **Follow** gives you a higher view. **Wide** is the far view and shows more teammates. Change views in settings or the pause menu, or press B during a match. The browser remembers your choice, and a choice saved before Live existed is kept.

**Graphics.** Auto, Low, Medium or High, in the settings and in the pause menu, where you see the difference at once. Auto starts with what your device is likely to manage and steps down by itself when the frame rate falls. A picture you choose stays: only its sharpness gives way on a slow device. Low has a smaller crowd, less grass and simpler shadows. The choice is saved on the device and does not affect an online opponent.

Live never turns more than about 14 degrees, so up, down, left and right on the stick always mean the same directions on the pitch and are not rotated with the camera. On an upright phone it stands further back and higher, with a wider lens. The settings are at the top of `camera.mjs`.

**Every tackle, shot and save is a scene.** There are no others. The camera goes in close, the match slows down, and a bar lies at the bottom of the screen. A football rolls along it, over the marks 3, 2 and 1 and into a green field with a flag over it that says **Tap!** or shows your key. Press once while the ball is in the green, best in the gold in the middle of it: any letter, Space, a click, a tap anywhere on the screen or a button of the controller. The ball stays where you pressed, with a word for it, and then the bar goes away. It is your own timing; nothing shows how the other one timed his.

Against the computer that is the whole rule: in the green you win, whatever the computer does. How hard a scene is shows in the length of the green and in nothing else. It is long on Easy and short on Hard. It is shorter for a shot from far out, with an opponent in the way, for a slide and against a hard shot, a little longer after a scene you have lost or when you are behind, and a little shorter after one you have won or when you are well ahead. Who presses beside the green has lost, unless he is lucky. Two people online have the same green, and whoever is nearer to its middle wins. If both miss a tackle, the player with the ball keeps it; if both miss a shot, the goalkeeper usually has it.

The ball always rolls the same way, at one speed, so everybody understands the bar at the first look. The moment cannot be learned by heart all the same: every scene takes another time to get there, the ball sets off at another moment and rolls faster or slower, and the green lies in another place. The first four bars of a new player are easier, with a line of help, and the very first one waits with the ball in the green until he has pressed.

| On Normal, off by up to | Grade |
| --- | --- |
| 0.05 s | Perfect: the gold |
| 0.15 s | Good: the green |
| 0.25 s | Too early or too late: only luck helps |
| more, or no press | Missed |

In a shot the shooter presses first, for the strike, and the goalkeeper when the ball arrives. Scenes that follow soon after each other are shorter. After a scene nobody can go in for a second, and the computer waits a few seconds longer before it tries again, less long on Hard. The match clock runs slowly during a scene, so a match of three minutes takes about six.

**Shoot.** Anywhere in the other half one press starts the scene of a shot. The nearer you are to the goal, the longer the green. An opponent who stands near the line of the shot throws himself in front of the ball; in the green it goes past him all the same, beside it he blocks it. From your own half Shoot plays the ball long and forward.

**Straight on.** Whoever wins a duel within eleven metres of the goal he attacks strikes at once: the scene of the shot follows on the one of the duel. Pull the stick back while the move runs, and you keep the ball instead. The computer does the same near your goal, not quite as often (`ONTO` in `duel.mjs`).

**Openings.** Every other shot of a person, and every super shot, begins with one of twelve street moves: a stepover, an elastico, a croqueta or a roulette along the ground, or a move that throws the ball up, and then he takes it out of the air. The bar begins when the move is over. Which moves there are, and when the shot takes over from them, is in `openings.mjs`.

**Second shots.** A save is not always the end, and neither is a man who throws himself in the way. Six times in ten the ball goes up, and the nearest friend strikes it once more, while the goalkeeper is only just getting up; the green is longer then. It can happen twice in a row. After a shot of the computer it is three times in ten, and you have to save it again (`REBOUND`).

**Into the net.** A super shot, and now and then a perfect one, flies straight at the goalkeeper, and he goes with it into the net (`TAKEN`).

**First-time shots and crosses.** Press Shoot while a pass is on its way to you, and he strikes it first time. A lob to a friend within 13 metres of the goal line does it by itself: he meets it in the air, with a volley, a header, a diving header, a bicycle kick, a scissors kick, a scorpion kick, a flying side kick or a flying back-heel. The broken yellow ring shows where it comes down. Both have a somewhat longer green than a shot from the ground, so run down the wing and cross.

**Skill.** With an opponent within 2.7 metres in front of you, you take him on: a scene, in which your timing decides. So does running the ball at the goalkeeper; whoever gets past him finds the goal empty and rolls the ball in. With nobody near you your player shows a street trick on the run. It costs a little stamina and fires your team up, more for a trick with more stars.

**Win the ball.** Without the ball Shoot goes in on whoever has it: on his feet within 2 metres, sliding within 3. From further away your player runs after the ball and goes in as soon as he can. Skill always slides, which has a shorter green. Pass takes the player nearest to the ball. The computer's players go in on you in the same way.

**The flame (জোশ, josh).** The flame under a team's name shows how fired up it is. A perfect press fills nearly a third of it, a good one half as much, and tricks and passes add a little. A goal against it fills half: the side that is behind gets angry. When it is full, the next press of Shoot is a super shot, from anywhere on the pitch, even from your own goal line. Nobody can throw himself in its way, the green is long, the goalkeeper's is short, and the ball flies in painted flames. At a draw when the time is up both teams get a full flame.

**Signs.** A sign over your player says what one press would do now: **Shoot!** near the goal, **Skill!** with an opponent in front of you, **Tackle!** when the ball is within reach and **Super shot!** when the flame is full. The key or the round button for it lights up.

**Skill moves.** Whoever wins a tackle or gets away from one does a street skill move, 36 in all. A perfect press brings one of the great ones: rainbow flick, panna, roulette, sombrero, seal dribble, leapfrog, around the world, a scoop and cartwheel over a sliding boot, or, for the one who goes in, a pickpocket spin, a flick over the shoulder, a scissor steal. A good press brings quick feet such as the elastico, the croqueta, the V-pull or the fake shot, and a lucky one something clumsy. They are dealt like a pack of cards, so the same one never comes twice running. The one who was beaten falls for each of them in his own way, and the better the press that beat him, the longer he is out of the match.

**Shots and saves.** There are twenty-one ways to strike the ball: twelve from the ground (thunderbolt, banana curl, rabona, outside of the boot, spinning back-heel, no-look shot, chip, flick-up volley, knuckleball, toe punt, sliding shot and tornado volley) and nine that meet it on its way. The curl really bends, and the chip goes over the goalkeeper. The goalkeeper stretches full length, tips the ball away with his fingertips, kicks it out in the air, does the splits, punches with both fists, takes it safely or kicks it over his own back like a scorpion. A ball he cannot hold goes to a free team-mate after a perfect press.

**The collection.** When a move, a shot or a save of yours was worth it, its name comes up in the lower corner with one to five stars and with how many of the 64 you have done so far. The browser remembers them.

**A shot is a film.** The camera does not stay in one place. A shot is cut together from many views, seven on average for one of your own: the move, the eyes or the boots or the goalkeeper through the net, the strike, the ball on its way, the glove, the net, the joy. There are 68 views in thirteen parts. They are dealt like cards, so no two shots look alike, and one that has no room here is put back. What has to be pressed is never cut up: from about a second before the moment of your press the picture stays, behind your shooter or beside your goalkeeper. Whoever has asked the system for less motion gets three or four calm pictures instead. A new view is one entry in `VIEWS` in `montage.mjs`; the text above it says what it may use.

**Once more.** A goal of yours that was perfect, a super shot or struck out of the air is shown again in one long look, and of those in the green every second. The best three of a match are kept, and when it is over they are shown one after the other from two sides each, the finest last. Only against the computer. A replay (`replay.mjs`) is not a video: it keeps the skeletons and the ball of the scene, so it can be seen from anywhere.

**Nobody has to wait.** After the press of a shot another press runs on to the end of it. A press also ends a replay, a celebration, the computer's celebration and the film of the best goals. Online nothing is cut short, because there are two who watch.

**What a perfect press is worth.** It fills the energy of the whole team. Whoever wins a tackle with one is about a sixth faster with the ball for 2.2 seconds, 3 seconds with the second perfect press in a row and 4 from the third on: he has a brush stroke at his heels and a golden energy bar. The ball draws a golden ribbon behind it, and the people round the pitch jump up.

**Passes.** Pass goes to the friend you aim at, or to the one with the freest way if you aim nowhere, and you control the one who gets it. To somebody behind or beside him your player passes with the heel, with the outside of the boot or without looking. Lob goes over everybody's head, rather to a friend in front of the goal. Whoever gets a pass lets it come to his feet before he takes it. In wet patches the ball loses speed and bounce, and a high ball drifts with the wind.

**Pressing a moment early.** A press does not have to wait. One that comes while the ball is still on its way is done with the first touch, to where the stick points then. One that comes while your player still stumbles or kicks is kept for 0.4 seconds, and one during a trick until the trick is over.

**Goalkeepers.** Each team has a goalkeeper the computer moves. He stands on the line between the ball and the middle of the goal, side-steps to stay there, comes out to narrow the angle and sets himself when the ball is close. When somebody shoots at your goal, the press of the save is yours.

**Your goalkeeper with the ball.** When your goalkeeper catches the ball, he holds it and waits for you; a line on screen and the button labels show the choices. **Pass** throws it to the team-mate you aim at, or to the most open one if you aim nowhere. **Lob** is a long kick out of his hands. **Shoot** puts the ball down at his feet, where Pass plays it short and Shoot or Lob kicks it long. If you do nothing he plays it out himself after four seconds, and a ball he has put down goes at once if an opponent closes in. The computer's goalkeeper puts the ball down and passes out after about a second.

**Full time.** The page at the end compares both sides: goals, shots, saves, duels won, shots out of the air, street tricks, passes and possession.

**Goal celebrations.** There are fourteen, and after each of your goals you are offered five of them: a knee slide, a backflip, cartwheels, the snake dance, a dhol that is not there, a kite whose string gets cut, a ball hit for six, a boat race on dry land, a rickshaw ride, a heart, a hand behind the ear, a spin, a huddle and a team photo. Press 1 to 5 on the keyboard, X, Y, B, LB or RB on a controller, or one of the round buttons on a phone. The fourteen are shuffled for every match, so the next goal brings five others, and after three goals you have seen them all. While one is on you can still change to another. If you press nothing for two seconds, one of the five begins by itself. Team-mates who are near join in: they sit down behind him in the boat, hang on to the rickshaw, close the huddle or line up for the photo. Right in front of a goal or in a corner he first runs out to where there is room for that. The kick-off waits until it is over, at the latest eight seconds after the goal. The computer's teams celebrate by themselves, and more briefly. Online, both players see the same celebration at the same moment, and only the side that has scored gets the buttons.

The celebrations come from ছুটি (Chuti), a street football game by the same author, with thanks: the moves, who stands where and the shouts were first made there.

**On a phone.** Hold the phone sideways. Put your left thumb anywhere on the left half of the screen and the stick appears under it. The right thumb has five round buttons: Shoot, Pass, Lob, Skill and Run. Each acts as soon as it is touched. Without the ball Shoot becomes Tackle, Skill becomes Slide and Pass becomes Switch. In a scene a tap anywhere counts.

**Behind the menu.** On the title screen the kids measure their goal the way it is done before every street match: one walks heel to toe along the line from post to post and counts the feet, a friend leans on the far post, and the goalkeeper sits on the ball until they have finished. They are always the same three (`NAMES` in `moves-menu.mjs`), so that nobody sees where the film ends. First comes a film of it on Para Field, which starts with the first lines of the page, long before the game has loaded. Then the same scene is drawn live on the pitch you have chosen, by day or night, and takes the film's place at a change of the camera, or at the latest after the title picture has had its turn. After each round the title picture shows for eight seconds, then the kids begin again. Where the live scene would be a burden (on a phone for the painted pitches and the Workbench, and on slow devices) the film comes back in its place. People who asked their device for less motion see only the title picture.

There are four films, by day and by night, for wide and for upright screens; a visitor loads the one that fits. They lie in `assets/app/`. Record them again with `node film.mjs menu` when the kids, their clothes or Para Field have changed. A link ending in `?scene=0` keeps the still picture, `?scene=1` asks for the live scene without the film, `?scene=2` for both in any case.

**Live player count.** The title screen and the Online menu show how many players have the game open right now, and how many of them are in a match. Every open game tells the room server "here" every 15 seconds (`/here?id=...`) with a random id made up for that visit; an id that stops answering is dropped after 40 seconds. Nothing about the player is kept. The number is hidden when the server cannot be reached. `/health` on the room server shows the same figures: `online` (games open), `playing` (in a match, alone or online), `players` and `matches` (online play only).

**Install button.** On a phone the title screen has an **Install** button that puts the game on the home screen. On Android (and in Chrome or Edge on a computer) it opens the browser's own install prompt. On an iPhone, where a page cannot open that prompt, it shows three drawn steps: Share, Add to Home Screen, Add. Inside the Facebook, Messenger, Instagram or TikTok browser it explains that the game must first be opened in Safari or Chrome, with a Copy link button. The button is hidden once the game runs from the home screen. The code is in `install.mjs`, `install.css` and `install.html`, which the build joins into the page.

**Rotate hint.** Held upright, a phone shows an animated icon and "Rotate your phone for the best experience": a small chip on the title screen, and in a match a card for four seconds that then shrinks to a badge until the phone is turned.

**iPhone status bar.** A game saved to the home screen is drawn under the iPhone's status bar, and iOS blurs whatever sits there. The top row of buttons, the score and the menus stay below the status bar, and clear of the notch and the home bar when the phone is sideways.

**No zoom.** On a phone the page never zooms: a double tap, fast taps on the match buttons and a two-finger pinch are all stopped, and if the browser zooms anyway the page puts itself back. Menus still scroll with one finger.

**Button layouts.** Open **Button layout** from the pause menu, the settings or the controls screen. A small picture shows where the buttons will sit. There are four layouts, of the kinds common in mobile football games: **Classic** (Shoot in the corner, Pass beside it, Skill and Lob above them), **Arc** (the buttons fan out around the thumb, Run at the top), **Diamond** (four buttons in a cross like a gamepad) and **Simple** (only Pass, Shoot, Skill and Run). Buttons come in three sizes and can go on the left for left-handed play, which moves the stick to the right. The choice is saved on the device. The game goes full screen when a match starts, and the button at the top right switches it on and off. iPhones cannot go full screen from a web page: in Safari, use Share, then Add to Home Screen, and open the game from its icon. The icon carries the game's logo and name, and it opens the live page, so it always has the latest version; nothing needs reinstalling after an update. Android offers the same through Add to Home screen or Install app. (An icon added before the logo existed keeps its old picture: remove it and add it again.) Control passes to the team-mate nearest the ball when you lose it. Gamepad labels use the standard Xbox layout. In the main menu, A begins a match, Y displays controls and the directional pad changes pitch. Controller support depends on the browser and device.

## Language

The game is in English and Bangla. The round button at the top of the title screen (**বাং** in English, **EN** in Bangla) changes the language of everything at once. So do **Language** in the match settings and the same round button in the pause menu, during a match. The choice is saved in the browser. On a first visit the game is in Bangla if the browser is set to Bangla, and in English otherwise. Add `?lang=bn` or `?lang=en` to the address to share the game in one language; that is not saved, and the button still changes it.

All the texts are in `lang.mjs`: the code is written in English, and `t('Kick off')` looks up the Bangla. To change a translation, change it there. To add a text, write it in English inside `t()` and add its Bangla to the list. Numbers are shown in Bengali digits. Key names, room codes and the lettering on the shirts stay in Latin letters.

## Online play

Run `node server.mjs` in this folder and open `http://localhost:8787` on two devices on the same network, or host the server and use its address. Choose **Online**, then **Quick match**, or **Create room** and give the four-letter code to your friend. The host plays green and the guest plays red, attacking left. The faster device hosts: a computer before a phone, and more processor cores on a tie. The pitch and match length are those of the player who made the room.

The match runs in the host's browser, which sends 30 updates a second. The guest sends its controls and draws a smoothed copy. The guest's own player moves at once from the local controls and is then corrected against the host, so running and turning do not wait for the connection; passes and tricks still do. In a scene everybody sees his own bar run without delay. What counts is where the ball was on his own screen when he pressed, so a slow connection spoils nobody's timing. The match stops for both if either player leaves, and it stalls while the host's tab is hidden.

Once paired, the two browsers try to connect to each other directly (WebRTC), which is usually much quicker than going through the server. If their networks do not allow it, as on many mobile data connections, the match stays on the server. The label at the top left of the match shows **Direct** or **Via server** and the delay in milliseconds. Two players can only meet with the same version of the game: after an update whoever still has the old page is asked to reload it. A direct link shows each player's network address to the other, as in any peer-to-peer game, and uses public STUN servers to find a route. A link ending in `?direct=0` keeps everything on the server.

The server pairs players and relays messages. It needs Node.js 18 or later and no packages. `PORT` sets the port (default 8787) and `MAX_PLAYERS` the connection limit (default 400). `/health` reports current players and matches. A page served over HTTPS needs a `wss://` address, so put the server behind HTTPS when you host it. `LAG_MS=150 node server.mjs` delays every relayed message, to try the game against a distant server. `node loadtest.mjs 100` checks a running server with 100 simulated players. `node online-test.mjs` starts its own servers and plays three short matches between two browsers: one over the direct link, one through a delayed server, and one where a phone makes the room and a computer hosts.

**Pausing online.** Either player can pause an online match. The match stops for both players for up to 30 seconds, and only the player who paused can resume early. Each player has two pauses a game.

### Hosting

The game page is a static file, so GitHub Pages or Vercel can serve it (`vercel.json` at the repository root copies the release into place). Neither can run the room server: Vercel runs short-lived functions and does not keep WebSocket connections open, so `server.mjs` fails there. Host the room server on a service that runs a long-lived Node process, such as Render, Railway or Fly.io. `render.yaml` at the repository root describes it for Render.

This project's room server runs on Render at `wss://goli-football-rooms.onrender.com`, and that address is set in `package.json`. On Render's free plan the server sleeps when idle, so the first connection after a quiet spell can take up to a minute. With an address built in, the Online dialog does not ask for one. To use another server, put its address in `"roomServer"` in `package.json` (for example `wss://your-app.onrender.com`) and rebuild. The **Online** dialog then uses it by default. A link ending in `?server=wss://your-app.onrender.com` does the same without a rebuild.

## Shouts

Team-mates shout in Bangla, in a bubble over whoever says it. An open team-mate ahead of you calls "পাস দে!" (pass it), one beside you calls "এইদিকে!" (over here) when you are under pressure, and in range of goal you are told "শুট কর!" (shoot). A save gets its own call, and a shot off the frame or the end wall gets a street jeer. **Shouts** in settings switches between Off, Clean (no swearing) and Street. The words are only written; nothing is spoken.

## Engine and look

**Drawing.** The game is drawn with Three.js. `engine/render/pace.mjs` watches the frame times and lowers the resolution when the graphics chip falls behind, and `view.mjs` then goes to a plainer picture (high, mid and low), so the match itself never slows down. With a level chosen under **Graphics** only the resolution changes.

**Buttons that answer at once.** A button looks pressed in the very next frame. With a mouse it acts as soon as it is pressed down. Under a finger the pitch cards and the round buttons at the top do too, and the others act when the finger leaves them. None waits for the browser's click (`press.mjs`), so the light, the sound or the pause can be pressed while the other thumb steers. Long work never stands in the way of a button: a pitch is built in pieces of about a hundredth of a second (`pieces.mjs`), and the scene behind the menu pauses for a quarter of a second after every press. A builder is a generator that says `yield` wherever it may be interrupted. It must draw its random numbers in the same order either way, so that the pitch comes out the same.

**Nothing is left for the middle of a match.** Before the first picture `warm.mjs` has every shader built in the background, also those of the shadows, the footprints and the mirror in the river, and sends every picture sheet to the graphics chip. Give a shader decimal numbers for its vertices, or bytes that are marked as normalized. For a list of whole numbers Windows builds the shader a second time at its first use, and the picture stands still for it.

**The look.** The whole game is painted, by day and by night. Every frame goes through the camera lens in `engine/render/stage.mjs`: depth of field, glow, a thin ink line round the figures, a film curve, vignette and grain. Old Dhaka, the riverbank and Para Field are modelled and painted in code; there are no photographs. They share one light (`paint.mjs`): a warm sun, a cool shade and a brushed edge between them. Ground, grass, leaves, walls, water, people and the ball all use it. One gust of wind moves grass, leaves, washing, bunting and sails, and the same wind carries a high lob. Feet and ball press the grass down. Puddles mirror the houses and the sky, slow the ball and splash. By day the sun is warm, not white, and nothing gets near white but what is white. A scene that lies in the shade opens the lens by itself, as a photographer would (`open` in `worlds.mjs`); in the sun it stays as it is.

**The Workbench.** The felt pitch, the wooden stands with their toy crowd, the bench lamp and the workshop behind it come from Woodwork, by the same author.

**The players** are twenty-five kids. `cast.mjs` says who they are: name, face, build, skin, hair and what they wear of their own, all as plain numbers, so a new one needs no code unless the hair is cut in a new way. `kids.mjs` builds them, with `kid-kit.mjs` (clothes), `head.mjs` and the `hair` files. A head has a drawn face whose mood follows the match. A body (`bodies.mjs`) is one skin over a rig of 15 joints (`engine/doll/`). All moves are made for one body; `stature.mjs` then gives everybody his own height and limbs, and keeps feet on the ground and boots on the ball. How somebody is built changes nothing in the rules. New kids go at the end of the list. A match deals out some of the names: on one device nobody plays a second time before all the others have had their turn, and somebody new begins in your team.

**Movement.** `actor.mjs` turns what the match says about a player into movement: the stride follows the distance he covers, a foot that is down stays where it is, and a boot, a head or a glove is brought to the ball at the moment of contact. The moves themselves are keyed clips: runs, kicks, headers and tricks in `engine/doll/clips.mjs`, goalkeeping in `moves-keeper.mjs`, the scenes in `moves-duel.mjs` and the files it joins, and how a goal is taken by everybody but the scorer in `moves-party.mjs`. The celebrations are calculated instead of keyed: `moves-joy.mjs` says for every moment where the hips, the hands and the feet are, so hands find a friend's shoulder and feet stay on the ground.

**A new skill move** is one entry in the `MOVES` and `SKILLS` of a `moves-*.mjs` file that `skills.mjs` joins: a number that no other has, its name in both languages, its stars, where both players and the ball are at every moment, the poses of the two, and a plan for their feet (`footwork.mjs`), which puts the boots on the ground and on the ball. A new shot goes into `moves-shots.mjs`, one that meets the ball in the air into `moves-leaps.mjs`, and a new save into `moves-saves.mjs`. The number is what an online guest is told, so it never changes.

**A new celebration** needs a number, a name and a time in `CELEBRATIONS` and the places of the friends in `spot()` (both in `celebrate.mjs`, with its sounds in `CUES`), a pose with the same number in `moves-joy.mjs`, how far away the camera stands in `PARTY` in `director.mjs`, and its Bangla name in `lang.mjs`. A page that does not know the number shows nothing for it.

**The match** (`match.mjs`) knows nothing about any of this. It advances at 120 fixed steps per second and can run without a screen, which is how the tests and the online host use it. In a scene (`duel.mjs`; the code calls it a duel) it runs at about a fifth of the speed.

**The nets** are cloth: a ball in the goal pushes them out, and they swing back.

## Edit and rebuild

The source uses plain JavaScript modules, Three.js and a small esbuild script. With Node.js and npm installed, open a terminal in the extracted directory and run the following commands.

```sh
npm ci
npm test
npm run build
```

Open `dist/Goli Football.html`. The build step embeds the scripts, artwork, fonts and license notices. The unbuilt index file is a template. To run the optional offline browser smoke test on Windows with Chrome installed in its default location, use `node test.mjs --prod` after building. It saves screenshots in `snapshots`.

| File | What to change |
| --- | --- |
| match.mjs | What each button does, movement, touches, passes, lobs, the flame, goalkeepers and the computer's play. The distances and times are at the top |
| duel.mjs, bar.mjs | The scenes: the timing windows, how long the green is, how well the computer presses, how they run and end, what follows on them; how the ball rolls along the bar, another way every time |
| openings.mjs | The street moves that a shot can begin with |
| skills.mjs, footwork.mjs, poses.mjs | The skill moves: which there are and which one comes next; where the feet go; poses that several of them share |
| moves-air.mjs, moves-basic.mjs, moves-flair.mjs, moves-ground.mjs, moves-quick.mjs, moves-slide.mjs, moves-steal.mjs, moves-floor.mjs, moves-grab.mjs, moves-falls.mjs | The 36 moves themselves, and how the beaten one falls |
| moves-shots.mjs, moves-leaps.mjs, moves-saves.mjs | The ways to shoot from the ground, to strike a ball on its way, and to save |
| physics.mjs | Pitch dimensions, rolling resistance, gravity and collisions |
| net.mjs, server.mjs | Online snapshots, guest smoothing and the connection; the room server |
| main.mjs | Input, settings, pause, scoreboard and match flow |
| index.html, ui.css, ink.mjs | Menus and layout; the paper, ink and lettering of the interface, drawn in code |
| duel-hud.mjs | What the player sees of a scene: his bar, the bands and the words, the name and the stars of his move |
| menu-scene.mjs, moves-menu.mjs | The scene behind the menu: what shows when, its camera and words; how the kids measure the goal |
| first.mjs, menu-film.mjs, menu-words.mjs | The film that opens the title screen: what starts it with the first lines of the page; the film itself; where its words belong, written by film.mjs |
| press.mjs | When a button acts, and how it shows that it is pressed |
| pieces.mjs, warm.mjs | Long work in small pieces; the first picture of a pitch, drawn behind the curtain |
| menu.mjs | Title lettering and the sounds of the match: short recordings from `assets/sounds/`, with a synthesized version of each as a spare |
| lang.mjs | English and Bangla: the word list, Bengali digits, player names in Bangla |
| shouts.mjs | Bangla shouts for the bubbles over the players |
| view.mjs, director.mjs, camera.mjs | What is drawn each frame; the cameras of the duels and celebrations; the Live camera |
| montage.mjs | How a shot is filmed: all the views, and how they are cut together |
| replay.mjs, reel.mjs | A goal once more; the film of the best three |
| worlds.mjs | Which pitch is which, its light and its lens |
| paint.mjs, sky.mjs | The painted light; day and night, the sky, lamps, birds and tree shade |
| lane.mjs, lane-art.mjs | Old Dhaka: the street; its painted house fronts and signs |
| bank.mjs, bank-art.mjs, water.mjs | The riverbank, its paintings and the river |
| field.mjs, field-art.mjs, meadow.mjs | Para Field, its paintings and the grass |
| nature.mjs, folk.mjs, life.mjs, scenery.mjs, murals.mjs | Trees and plants; spectators and how they move; stalls, rickshaws and other things; painted ornaments |
| table.mjs, engine/render/ | The Workbench, and the renderer |
| goals.mjs, football.mjs, ground.mjs, trail.mjs, burst.mjs | Bamboo goals and nets, the ball, dust and footprints, the trail of a perfect shot or move, the flames of a super shot, the rings behind a hard one |
| cast.mjs, stature.mjs | Who plays: names, faces, builds, hair and clothes of the 25 kids; how a body of another size does the same moves |
| kids.mjs, kid-kit.mjs, bodies.mjs, head.mjs, hair.mjs, hair-*.mjs | The players: bodies and clothes, faces, hair and what is worn on it |
| actor.mjs, moves-*.mjs, engine/doll/ | How the players move |
| celebrate.mjs, moves-joy.mjs | The goal celebrations: which there are, which five are on offer, who goes where and what there is to hear; the moves themselves |
| assets/ | Title pictures, icons and sounds; `assets/app/` is what lies beside the page on a web server |
| film.mjs | Pictures, film strips and videos of the running match, for looking at moves, cameras and pitches: `node film.mjs strip strip.jpg pitch=1 night=1`. With `menu=1` the scene behind the menu. `node film.mjs menu` records the films that open the title screen |
| title.mjs | Draws the title pictures `assets/title-*.webp` from the game itself |
| sound-sheet.mjs, sound-cut.mjs | Every sound of the match in one file, with checks; how the recordings were cut |
| verify.mjs, duel-test.mjs, lag-test.mjs | Tests of the match, of the scenes and of whole online matches over a slow connection, without a browser. `npm test` runs all three; `node verify.mjs keeper` or `node duel-test.mjs shots` only one part |
| simulate.mjs | How hard the computer is to beat and how much happens in a match: `node simulate.mjs 12` plays twelve matches for a weak, an average and a strong player on every level |
| test.mjs, *-test.mjs, action-tests.mjs, mobile.mjs | Tests in a real browser. Each file says at the top which page to build first |
| online-test.mjs and loadtest.mjs | Two-browser online match and server load check |
