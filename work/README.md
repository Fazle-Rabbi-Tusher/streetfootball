# Goli Football

A 3D street football game set in Bangladesh, for one player against the computer or two players online. Every match is 4 v 4: three outfield players and a goalkeeper on each side. The players are the kids of the neighbourhood.

There are four pitches, chosen with the picture cards on the title screen: a lane in Old Dhaka (পুরান ঢাকা), the riverbank (নদীর পাড়), the neighbourhood field, Para Field (পাড়ার মাঠ), and the Workbench (কাঠের মাঠ), a stadium of felt, wood and toys on a carpenter's table. Every pitch has day and night. The pitch is 36.4 by 18.8 metres. The gear opens match length, difficulty, duels, graphics and camera settings. A match lasts 1, 3 or 5 minutes of active play. Goal celebrations and restarts pause the clock.

## Play

Open **Goli Football.html** in a WebGL 2 browser such as Chrome or Edge. The file includes all runtime code, art and fonts. You can play offline. Only the films that open the title screen lie beside it; on its own the file begins with the title picture.

You control Shobuj, the green team. The player names are dealt out at random for every match. Attack the goal on the right. Follow the yellow triangle and ring. The bar under the player's name shows remaining stamina. The ball rebounds from the edges. There are no throw-ins or offsides.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move and aim | Arrow keys | Left stick |
| Sprint | Shift | RT |
| Keep the ball close | C | LT |
| Pass or switch defender | A | A |
| Shoot or tackle | S or Space | B |
| Slide tackle | S twice, or F | B twice, or LB |
| Feint. With the ball and nobody near: a street trick | D | X |
| Lob pass (hold for distance) | Q | Y |
| Flick up | W | RB |
| Volley during a lob or flick | S or Space | B |
| Header during a lob or flick | Q | Y |
| Bicycle kick during a lob or flick | D | X |
| Ball roll | E | LB |
| Celebrate after your goal: one of the five on offer | 1 to 5 | X, Y, B, LB, RB |
| Change camera | B | Pause menu |
| Pause | Esc or P | Start |

**Change the keys.** On a computer, open **Controls** from the title screen or the pause menu. Every action has two key slots. Click one, then press the key you want; Backspace clears the slot and Esc cancels. A key that another action already uses swaps places with the one it replaces. **Default keys** puts everything back. The keys are saved in the browser with your other settings, so they are still there next time on the same device. The hints at the bottom of the screen always show your own keys.

**Camera.** There are four views. **Live** is the one new players start with: it sits low by the near touchline, glides with the ball and your player, looks a little ahead, turns gently toward the goal you are near, and pulls back when players are spread out or the ball is in the air. **Street** follows the ball at a low angle and pulls back on aerial passes. **Follow** gives you a higher view. **Wide** is the far view and shows more teammates. Change views in settings or the pause menu, or press B during a match. The browser remembers your choice, and a choice saved before Live existed is kept.

**Graphics.** Auto, Low, Medium or High, in the settings and in the pause menu, where you see the difference at once. Auto starts with what your device is likely to manage and steps down by itself when the frame rate falls. A picture you choose stays: only its sharpness gives way on a slow device. Low has a smaller crowd, less grass and simpler shadows. The choice is saved on the device and does not affect an online opponent.

Live never turns more than about 14 degrees, so up, down, left and right on the stick always mean the same directions on the pitch and are not rotated with the camera. On an upright phone it stands further back and higher, with a wider lens. The settings are at the top of `camera.mjs`.

Hold the shot button, aim up or down, then release. Use short taps for quick finishes. Let go inside the green band of the power bar for a perfect shot (see below). Hold the lob button in the same way: the direction picks who gets the ball and the power picks how far, so a tap goes to the nearest teammate in that direction and a full hold to the furthest. With no aim held, the lob goes the way your player faces. Aim toward a teammate and press pass to switch to the receiver. Use a feint just before a defender reaches the ball. When defending, switch to a player ahead of the attacker and time a tackle as the ball comes within reach.

**Slide tackle** — When defending, aim toward the ball and press **F**, tap **Slide** on a phone, or press **LB** on a controller. A double tap on Tackle also works. Try to meet the ball with the extended boot. A clean tackle can leave it close enough to collect as you stand. A glancing hit can send it rolling free. The slide and recovery take 1.3 seconds, so a miss leaves space behind you.

**Duels.** A tackle on the player with the ball and a shot at the goalkeeper become a short scene in slow motion. The camera goes in close, and beside your player a rickshaw wheel comes up with a needle running round it. Press once, just as the needle is in the green: any action key, Space, a click, a tap anywhere on the screen or a button of the controller. Green is perfect. The yellow on both sides of it is good, and beside that it is too early or too late. Whoever is nearer to the perfect moment wins the ball, gets past, scores or saves. Both sides have the same windows, whether you attack or defend. The wheel is yours alone: the needle stays where you pressed, with a word for it, and nothing shows how the other one timed his.

No two wheels are the same, so the moment cannot be learned by heart. Every scene takes another time to get there, and the green lies in another place. The needle goes one way round or the other, fast or slow. It may speed up, slow down or swing back first, and sometimes the green comes to meet it or jumps to another place. The needle is quick, so that not every press is a perfect one. What you see is what counts: the green covers exactly the part of its way that is perfect, and the yellow the part that is good. The first three wheels of a new player are simple ones with a line of help, and at the very first the match waits until he has read it.

| Off by up to | Grade |
| --- | --- |
| 0.03 s | Perfect: the green |
| 0.12 s | Good: the yellow beside it |
| 0.22 s | Early or late: it still counts, but the ball is hit or held badly |
| more, or no press | Missed |

If both are equally near, the player with the ball gets past, or the shot goes in. If both miss a tackle, he keeps the ball; if both miss a shot, the goalkeeper usually has it. The computer presses too, and can be early or late like a person: against a good press of yours it loses about 86 of 100 duels on Easy, 70 on Normal and 55 on Hard. In a shot the shooter presses first, for the strike, and the goalkeeper when the ball arrives. Scenes that follow soon after each other are shorter. A tackle in the 4.5 seconds after a scene is settled at once, without a new one. The goalkeeper gets his scene all the same, for a shot and when you run the ball at him. A shot that would go wide, that has a defender right in front of it or that is struck within a metre of the goalkeeper stays an ordinary shot. The match clock runs slowly during a scene, so a match of three minutes takes about five. **Slow-motion duels** in the settings switches the scenes off; tackles and saves then work as described below.

**What a perfect press is worth.** A person's perfect press always beats the computer, however near it was itself; between two people the nearer one wins. It fills the energy of the whole team. Whoever wins a tackle with one is about a sixth faster with the ball for 2.2 seconds, 3 seconds with the second perfect press in a row and 4 from the third on: he has a brush stroke at his heels and a golden energy bar. A shot that you held and let go in the green band of the power bar gets a green field 1.7 times as wide in the scene.

**Skill moves.** Whoever wins a tackle or gets away from one does a street skill move, 36 in all. A perfect press brings one of the great ones: rainbow flick, panna, roulette, sombrero, seal dribble, leapfrog, around the world, a scoop and cartwheel over a sliding boot, or, for the one who goes in, a pickpocket spin, a flick over the shoulder, a scissor steal. A good press brings quick feet such as the elastico, the croqueta, the V-pull or the fake shot, and a poor one that wins all the same something clumsy. They are dealt like a pack of cards, so the same one never comes twice running. The one who was beaten falls for each of them in his own way, and the better the press that beat him, the longer he is out of the match.

**Street tricks on the run.** Press Feint with the ball and nobody within 2.6 metres, and your player shows one of twelve of these moves at full speed, without a scene. It costs a little stamina, and nobody can go in on him before it is over. With somebody near, and without the ball, Feint is the body feint.

**Shots and saves.** There are twenty-one ways to strike the ball: twelve from the ground (thunderbolt, banana curl, rabona, outside of the boot, spinning back-heel, no-look shot, chip, flick-up volley, knuckleball, toe punt, sliding shot and tornado volley) and nine that meet it on its way. The curl really bends, and the chip goes over the goalkeeper. The goalkeeper stretches full length, tips the ball away with his fingertips, kicks it out in the air, does the splits, punches with both fists, takes it safely or kicks it over his own back like a scorpion. A ball he cannot hold goes to a free team-mate after a perfect press.

**A man in the way.** A defender who stands near the line of your shot throws himself down in front of it. After a perfect or a good press the ball goes past him all the same; after any other he blocks it.

**Straight on.** Whoever wins a duel within eleven metres of the goal he attacks strikes at once: the scene of the shot follows on the one of the duel. Pull the stick back while the move runs, and you keep the ball instead. The computer does the same near your goal, not quite as often (`ONTO` in `duel.mjs`).

**Openings.** Every other shot of a person begins with one of twelve street moves: a stepover, an elastico, a croqueta or a roulette along the ground, or a move that throws the ball up, and then he takes it out of the air. The wheel comes up when the move is over. Which moves there are, and when the shot takes over from them, is in `openings.mjs`.

**Second shots.** A save is not always the end, and neither is a man who throws himself in the way. Six times in ten the ball goes up, and the nearest friend strikes it once more, while the goalkeeper is only just getting up. It can happen twice in a row. After a shot of the computer it is three times in ten, and you have to save it again (`REBOUND`).

**Into the net.** Now and then a perfect shot flies straight at the goalkeeper, and he goes with it into the net (`TAKEN`).

**A shot is a film.** The camera does not stay in one place. A shot is cut together from many views, seven on average for one of your own: the move, the eyes or the boots or the goalkeeper through the net, the strike, the ball on its way, the glove, the net, the joy. There are 68 views in thirteen parts. They are dealt like cards, so no two shots look alike, and one that has no room here is put back. What has to be pressed is never cut up: from about a second and a half before the moment of your press the picture stays, behind your shooter or beside your goalkeeper. Whoever has asked the system for less motion gets three or four calm pictures instead. A new view is one entry in `VIEWS` in `montage.mjs`; the text above it says what it may use.

**Once more.** A goal of yours that was perfect or struck out of the air is shown again in one long look, and of those in the yellow every second. The best three of a match are kept, and when it is over they are shown one after the other from two sides each, the finest last. Only against the computer. A replay (`replay.mjs`) is not a video: it keeps the skeletons and the ball of the scene, so it can be seen from anywhere.

**Nobody has to wait.** After the press of a shot another press runs on to the end of it. A press also ends a replay, a celebration and the film of the best goals. Online nothing is cut short, because there are two who watch.

**The collection.** When a move, a shot or a save of yours was worth it, its name comes up in the lower corner with one to five stars and with how many of the 64 you have done so far. The browser remembers them.

**When there is a chance.** A sign over your player says **Shoot!** when a shot from here would be a duel with the goalkeeper, and **Tackle!** when the ball is within reach. After a kick that was let go outside the green the ball stays on the power bar for a moment, with **Early!** or **Late!**, so you can see by how much.

**Try a volley at kickoff.** Press W to flick up the ball and tap S while it is airborne. Your player will try to hit it as it drops. For a teammate's volley, aim at the teammate and hold and release Q to lob the ball. Tap S before it comes down and aim up or down to pick a side of the goal. The broken yellow ring predicts the landing spot.

**Beat a defender** — Hold Shift for a longer touch into space, or C for short touches. The ball rolls ahead between touches, and an extra touch brings it round with you when you turn or stop. Use E to roll it sideways: roll just as a defender lunges in or is about to reach you and he stumbles past while you get a moment of extra pace ("Beat him!"). Roll too early and he is still in front of you. The stick chooses the side. D is a body feint: a step over the ball one way and a burst the other way. In wet patches the ball loses speed and bounce. A glancing shot can hit a post or the crossbar and come back into play. The whole ball must cross the line for a goal.

**Goalkeepers and shooting.** Each team has a goalkeeper the computer controls. He stands on the line between the ball and the middle of the goal, side-steps to stay there, comes out to narrow the angle and sets himself when the ball is close. He dives at full stretch and takes a moment to get back up, so the far corner can be out of his reach. He holds soft shots at the chest and parries hard ones.

**Your goalkeeper with the ball.** When your goalkeeper catches the ball, he holds it and waits for you; a line on screen and the button labels show the choices. **Pass** throws it to the team-mate you aim at, or to the most open one if you aim nowhere. **Lob** is a long kick out of his hands. **Shoot** puts the ball down at his feet, where Pass plays it short and Shoot or Lob kicks it long. If you do nothing he plays it out himself after four seconds, and a ball he has put down goes at once if an opponent closes in. The computer's goalkeeper puts the ball down and passes out after about a second. A shot goes where you aim: the further you push up or down, the closer to the post it goes, and pushed all the way it can hit the post or go wide, more so with full power. With no aim held, the shot stays fairly central and leans a little to the side the goalkeeper has left open. Harder shots are less accurate.

**The perfect shot.** While you hold Shoot, a bar fills above your player, with a green band at high but not full power. On a phone the Shoot button fills too and shows the same band. Let go inside the band and the shot is perfect: it says "Perfect!", the ball leaves a bright trail, flies 12% faster and lower, and goes just inside the post on the side you aim at, without ever touching the post. The goalkeeper reacts a little later and reaches a little less far, so from 10 metres a perfect shot goes in about twice as often as an ordinary one. If it comes straight at him he still saves it. The band is 69 to 81% of the charge on Normal, wider on Easy (67 to 83%) and narrower on Hard (71 to 79%), and it moves up by as much as 8% from far out. Let go before it for a softer shot; past it the bar turns red and the shot is hard but risky, as full power always was. Lobs have no band. Computer players hit perfect shots too: rarely on Easy, more often on Hard. Online both players get the Normal band. The guest's bar runs on his own screen without delay, and the charge he let go at is sent along, so the connection does not spoil the timing; the host decides the rest.

**First-time shots.** While a pass or a lob is on its way to you in the attacking half, the same bar fills as the ball comes in. Press Shoot inside the green band to hit it first time: a pass along the ground is shot, a lob is volleyed, or headed with Lob, or taken as a bicycle kick with Feint. A press in the band is a perfect strike. A press too early or too late is a mishit: slower, less accurate and sometimes high, and the game says "Too early!" or "Too late!". The band is 0.09 seconds wide on Normal (about 0.1 to 0.2 seconds before the ball arrives), 0.14 on Easy, 0.07 on Hard, and Normal for both players online. Only the first press counts, so hammering the button does not help. The stick at the moment of contact aims the shot. A strike worth a duel is a scene of its own, in which he meets the ball with a volley, a scissors kick, a flying side kick or a flying back-heel, a header or a diving header, or a bicycle kick. Lobs and crosses fly about 15% quicker than they used to, and the player they are meant for sprints to meet them.

**Pressing a moment early.** A press does not have to wait for the ball. Pass or Lob pressed up to 0.4 seconds before the ball reaches your player is kept: he plays it on with his first touch, to where the stick points then. Shoot on a loose ball near the goal sends him after it, and he shoots with the next step. A slide pressed while he is still stumbling, and a tackle or a trick just after the last one, are done as soon as he can. Whoever gets a pass lets it come to his feet before he takes it.

**Full time.** The page at the end compares both sides: goals, shots, saves, duels won, passes and possession, and street tricks, volleys, headers and bicycle kicks if there were any. How many of your own presses had perfect timing stands there too, with your best move, the stars of this match and how many of the 64 moves you have found.

**Goal celebrations.** There are fourteen, and after each of your goals you are offered five of them: a knee slide, a backflip, cartwheels, the snake dance, a dhol that is not there, a kite whose string gets cut, a ball hit for six, a boat race on dry land, a rickshaw ride, a heart, a hand behind the ear, a spin, a huddle and a team photo. Press 1 to 5 on the keyboard, X, Y, B, LB or RB on a controller, or one of the round buttons on a phone. The fourteen are shuffled for every match, so the next goal brings five others, and after three goals you have seen them all. While one is on you can still change to another. If you press nothing for two seconds, one of the five begins by itself. Team-mates who are near join in: they sit down behind him in the boat, hang on to the rickshaw, close the huddle or line up for the photo. Right in front of a goal or in a corner he first runs out to where there is room for that. The kick-off waits until it is over, at the latest eight seconds after the goal. The computer's teams celebrate by themselves, and more briefly. Online, both players see the same celebration at the same moment, and only the side that has scored gets the buttons.

The celebrations come from ছুটি (Chuti), a street football game by the same author, with thanks: the moves, who stands where and the shouts were first made there.

**On a phone.** Hold the phone sideways. Put your left thumb anywhere on the left half of the screen and the stick appears under it. The right thumb has Shoot and Lob (hold either for power), Pass and Run, with Feint, Flick and Roll in a row above them. Without the ball, Shoot becomes Tackle and Lob becomes Slide; tapping Tackle twice also slides.

**Behind the menu.** On the title screen the kids measure their goal the way it is done before every street match: one walks heel to toe along the line from post to post, counting his feet, while a friend leans on the far post. First comes a film of it on Para Field, which starts with the first lines of the page, long before the game has loaded. Then the same scene is drawn live on the pitch you have chosen, by day or night, and takes the film's place at a change of the camera, or at the latest after the title picture has had its turn. After each round the title picture shows for eight seconds, then the kids begin again. Where the live scene would be a burden (on a phone for the painted pitches and the Workbench, and on slow devices) the film comes back in its place. People who asked their device for less motion see only the title picture.

There are four films, by day and by night, for wide and for upright screens; a visitor loads the one that fits. They lie in `assets/app/`. Record them again with `node film.mjs menu` when the kids, their clothes or Para Field have changed. A link ending in `?scene=0` keeps the still picture, `?scene=1` asks for the live scene without the film, `?scene=2` for both in any case.

**Live player count.** The title screen and the Online menu show how many players have the game open right now, and how many of them are in a match. Every open game tells the room server "here" every 15 seconds (`/here?id=...`) with a random id made up for that visit; an id that stops answering is dropped after 40 seconds. Nothing about the player is kept. The number is hidden when the server cannot be reached. `/health` on the room server shows the same figures: `online` (games open), `playing` (in a match, alone or online), `players` and `matches` (online play only).

**Install button.** On a phone the title screen has an **Install** button that puts the game on the home screen. On Android (and in Chrome or Edge on a computer) it opens the browser's own install prompt. On an iPhone, where a page cannot open that prompt, it shows three drawn steps: Share, Add to Home Screen, Add. Inside the Facebook, Messenger, Instagram or TikTok browser it explains that the game must first be opened in Safari or Chrome, with a Copy link button. The button is hidden once the game runs from the home screen. The code is in `install.mjs`, `install.css` and `install.html`, which the build joins into the page.

**Rotate hint.** Held upright, a phone shows an animated icon and "Rotate your phone for the best experience": for four seconds a small chip on the title screen, and for a second and a half a card at the start of the first match, which any touch takes away at once. After that it does not come back.

**iPhone status bar.** A game saved to the home screen is drawn under the iPhone's status bar, and iOS blurs whatever sits there. The top row of buttons, the score and the menus stay below the status bar, and clear of the notch and the home bar when the phone is sideways.

**No zoom.** On a phone the page never zooms: a double tap, fast taps on the match buttons and a two-finger pinch are all stopped, and if the browser zooms anyway the page puts itself back. Menus still scroll with one finger.

**Button layouts.** Open **Button layout** from the pause menu, the settings or the controls screen. A small picture shows where the buttons will sit. There are four layouts, of the kinds common in mobile football games: **Classic** (Shoot in the corner, Pass beside it, tricks in a row on top), **Arc** (the main buttons fan out around the thumb, Run at the top), **Diamond** (four buttons in a cross like a gamepad) and **Simple** (only Pass, Shoot, Run and Feint; swipe up on Feint to flick, sideways to roll). Buttons come in three sizes and can go on the left for left-handed play, which moves the stick to the right. The choice is saved on the device. The game goes full screen when a match starts, and the button at the top right switches it on and off. iPhones cannot go full screen from a web page: in Safari, use Share, then Add to Home Screen, and open the game from its icon. The icon carries the game's logo and name, and it opens the live page, so it always has the latest version; nothing needs reinstalling after an update. Android offers the same through Add to Home screen or Install app. (An icon added before the logo existed keeps its old picture: remove it and add it again.) When a ball is in the air to you the buttons change to Volley, Header and Bicycle. Control passes to the team-mate nearest the ball when you lose it. Gamepad labels use the standard Xbox layout. In the main menu, A begins a match, Y displays controls and the directional pad changes pitch. Controller support depends on the browser and device.

## Language

The game is in English and Bangla. The round button at the top of the title screen (**বাং** in English, **EN** in Bangla) changes the language of everything at once. So do **Language** in the match settings and the same round button in the pause menu, during a match. The choice is saved in the browser. On a first visit the game is in Bangla if the browser is set to Bangla, and in English otherwise. Add `?lang=bn` or `?lang=en` to the address to share the game in one language; that is not saved, and the button still changes it.

All the texts are in `lang.mjs`: the code is written in English, and `t('Kick off')` looks up the Bangla. To change a translation, change it there. To add a text, write it in English inside `t()` and add its Bangla to the list. Numbers are shown in Bengali digits. Key names, room codes and the lettering on the shirts stay in Latin letters.

## Online play

Run `node server.mjs` in this folder and open `http://localhost:8787` on two devices on the same network, or host the server and use its address. Choose **Online**, then **Quick match**, or **Create room** and give the four-letter code to your friend. The host plays green and the guest plays red, attacking left. The faster device hosts: a computer before a phone, and more processor cores on a tie. The pitch and match length are those of the player who made the room.

The match runs in the host's browser, which sends 30 updates a second. The guest sends its controls and draws a smoothed copy. The guest's own player moves at once from the local controls and is then corrected against the host, so running and turning do not wait for the connection; passes, shots and tackles still do. The match stops for both if either player leaves, and it stalls while the host's tab is hidden.

Once paired, the two browsers try to connect to each other directly (WebRTC), which is usually much quicker than going through the server. If their networks do not allow it, as on many mobile data connections, the match stays on the server. The label at the top left of the match shows **Direct** or **Via server** and the delay in milliseconds. Two players can only meet with the same version of the game: after an update whoever still has the old page is asked to reload it. A direct link shows each player's network address to the other, as in any peer-to-peer game, and uses public STUN servers to find a route. A link ending in `?direct=0` keeps everything on the server.

The server pairs players and relays messages. It needs Node.js 18 or later and no packages. `PORT` sets the port (default 8787) and `MAX_PLAYERS` the connection limit (default 400). `/health` reports current players and matches. A page served over HTTPS needs a `wss://` address, so put the server behind HTTPS when you host it. `LAG_MS=150 node server.mjs` delays every relayed message, to try the game against a distant server. `node loadtest.mjs 100` checks a running server with 100 simulated players. `node online-test.mjs` starts its own servers and plays three short matches between two browsers: one over the direct link, one through a delayed server, and one where a phone makes the room and a computer hosts. It also checks that two different versions do not start a match.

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

**The players** (`kids.mjs`, `head.mjs`, `hair.mjs`) are eight kids with their own faces, hair and clothes. A head has a drawn face whose mood follows the match. A body (`bodies.mjs`) is one skin over a rig of 15 joints (`engine/doll/`).

**Movement.** `actor.mjs` turns what the match says about a player into movement: the stride follows the distance he covers, a foot that is down stays where it is, and a boot, a head or a glove is brought to the ball at the moment of contact. The moves themselves are keyed clips: runs, kicks, headers and tricks in `engine/doll/clips.mjs`, goalkeeping in `moves-keeper.mjs`, duels in `moves-duel.mjs` and the files it joins, and how a goal is taken by everybody but the scorer in `moves-party.mjs`. The celebrations are calculated instead of keyed: `moves-joy.mjs` says for every moment where the hips, the hands and the feet are, so hands find a friend's shoulder and feet stay on the ground.

**A new skill move** is one entry in the `MOVES` and `SKILLS` of a `moves-*.mjs` file that `skills.mjs` joins: a number that no other has, its name in both languages, its stars, where both players and the ball are at every moment, the poses of the two, and a plan for their feet (`footwork.mjs`), which puts the boots on the ground and on the ball. A new shot goes into `moves-shots.mjs`, one that meets the ball in the air into `moves-leaps.mjs`, and a new save into `moves-saves.mjs`. The number is what an online guest is told, so it never changes.

**A new celebration** needs a number, a name and a time in `CELEBRATIONS` and the places of the friends in `spot()` (both in `celebrate.mjs`, with its sounds in `CUES`), a pose with the same number in `moves-joy.mjs`, how far away the camera stands in `PARTY` in `director.mjs`, and its Bangla name in `lang.mjs`. A page that does not know the number shows nothing for it.

**The match** (`match.mjs`) knows nothing about any of this. It advances at 120 fixed steps per second and can run without a screen, which is how the tests and the online host use it. In a duel (`duel.mjs`) it runs at about a fifth of the speed.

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
| match.mjs | Team names, movement, touches, shooting, goalkeepers, lob passes, volleys, headers, bicycle kicks and the computer's play |
| duel.mjs, wheel.mjs | Duels: the timing windows, how well the computer presses, how the scenes run and end; how the needle and the green move, another way every time |
| openings.mjs | The street moves that a shot can begin with |
| skills.mjs, footwork.mjs, poses.mjs | The skill moves: which there are and which one comes next; where the feet go; poses that several of them share |
| moves-air.mjs, moves-basic.mjs, moves-flair.mjs, moves-ground.mjs, moves-quick.mjs, moves-slide.mjs, moves-steal.mjs, moves-floor.mjs, moves-grab.mjs, moves-falls.mjs | The 36 moves themselves, and how the beaten one falls |
| moves-shots.mjs, moves-leaps.mjs, moves-saves.mjs | The ways to shoot from the ground, to strike a ball on its way, and to save |
| physics.mjs | Pitch dimensions, rolling resistance, gravity and collisions |
| net.mjs, server.mjs | Online snapshots, guest smoothing and the connection; the room server |
| main.mjs | Input, settings, pause, scoreboard and match flow |
| index.html, ui.css, ink.mjs | Menus and layout; the paper, ink and lettering of the interface, drawn in code |
| duel-hud.mjs | What the player sees of a duel: his wheel, the bands and the words, the name and the stars of his move |
| menu-scene.mjs, moves-menu.mjs | The scene behind the menu: what shows when, its camera and words; how the kids measure the goal |
| first.mjs, menu-film.mjs, menu-words.mjs | The film that opens the title screen: what starts it with the first lines of the page; the film itself; where its words belong, written by film.mjs |
| press.mjs | When a button acts, and how it shows that it is pressed |
| pieces.mjs, warm.mjs | Long work in small pieces; the first picture of a pitch, drawn behind the curtain |
| menu.mjs | Title lettering and the sounds of the match: short recordings from `assets/sounds/`, with a synthesized version of each as a spare |
| lang.mjs | English and Bangla: the word list, Bengali digits, player names in Bangla |
| shouts.mjs | Bangla shouts for the bubbles over the players |
| view.mjs, director.mjs, camera.mjs | What is drawn each frame; the cameras of duels and celebrations; the Live camera |
| montage.mjs | How a shot is filmed: all the views, and how they are cut together |
| replay.mjs, reel.mjs | A goal once more; the film of the best three |
| worlds.mjs | Which pitch is which, its light and its lens |
| paint.mjs, sky.mjs | The painted light; day and night, the sky, lamps, birds and tree shade |
| lane.mjs, lane-art.mjs | Old Dhaka: the street; its painted house fronts and signs |
| bank.mjs, bank-art.mjs, water.mjs | The riverbank, its paintings and the river |
| field.mjs, field-art.mjs, meadow.mjs | Para Field, its paintings and the grass |
| nature.mjs, folk.mjs, life.mjs, scenery.mjs, murals.mjs | Trees and plants; spectators and how they move; stalls, rickshaws and other things; painted ornaments |
| table.mjs, engine/render/ | The Workbench, and the renderer |
| goals.mjs, football.mjs, ground.mjs, trail.mjs, burst.mjs | Bamboo goals and nets, the ball, dust and footprints, the trail of a perfect shot or move, the rings behind a hard one |
| kids.mjs, kid-kit.mjs, bodies.mjs, head.mjs, hair.mjs | The players: bodies and clothes, faces, hair |
| actor.mjs, moves-*.mjs, engine/doll/ | How the players move |
| celebrate.mjs, moves-joy.mjs | The goal celebrations: which there are, which five are on offer, who goes where and what there is to hear; the moves themselves |
| assets/ | Title pictures, icons and sounds; `assets/app/` is what lies beside the page on a web server |
| film.mjs | Pictures, film strips and videos of the running match, for looking at moves, cameras and pitches: `node film.mjs strip strip.jpg pitch=1 night=1`. With `menu=1` the scene behind the menu. `node film.mjs menu` records the films that open the title screen |
| title.mjs | Draws the title pictures `assets/title-*.webp` from the game itself |
| sound-sheet.mjs, sound-cut.mjs | Every sound of the match in one file, with checks; how the recordings were cut |
| verify.mjs, duel-test.mjs, lag-test.mjs | Tests of the match, of the duels and of whole online matches over a slow connection, without a browser. `npm test` runs all three; `node duel-test.mjs shots` only one part |
| simulate.mjs | How hard the computer is to beat and how much happens in a match: `node simulate.mjs duels 12` plays twelve matches for a weak, an average and a strong player on every level |
| test.mjs, *-test.mjs, action-tests.mjs, mobile.mjs | Tests in a real browser. Each file says at the top which page to build first |
| online-test.mjs and loadtest.mjs | Two-browser online match and server load check |
