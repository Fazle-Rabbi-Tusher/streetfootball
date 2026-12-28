# Goli Football

A 3D street football game set in Bangladesh, for one player against the computer or two players online. Every match is 4 v 4: three outfield players and a goalkeeper on each side. The players are the kids of the neighbourhood, twelve boys and thirteen girls.

There are four pitches, chosen with the picture cards on the title screen: a lane in Old Dhaka (পুরান ঢাকা), the riverbank (নদীর পাড়), the neighbourhood field, Para Field (পাড়ার মাঠ), and the Workbench (কাঠের মাঠ), a stadium of felt, wood and toys on a carpenter's table. Every pitch has day and night. The pitch is 36.4 by 18.8 metres. The gear opens match length, difficulty, graphics and camera settings. A match lasts 1, 3 or 5 minutes of active play. Goal celebrations and restarts pause the clock.

## Play

Open **Goli Football.html** in a WebGL 2 browser such as Chrome or Edge. The file includes all runtime code, art and fonts. You can play offline. Only the films that open the title screen lie beside it; on its own the file begins with the title picture.

You control Shobuj, the green team. Who plays is dealt out at random for every match; of the four on each side two are girls and two are boys. Attack the goal on the right. Follow the yellow triangle and ring. The bar under the player's name shows how much breath he has left. There is no offside. If it is a draw when the time is up, the next goal wins.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move and aim | Arrow keys | Left stick |
| Dash. Hold it to run faster | Space or left Shift | RT or LT |
| Shoot: hold, and let go in the gold. Without the ball: hold to run at it and win it | S | B |
| Move the mark on the goal, and bend the ball after the shot | Up and down | Left stick |
| Pass. Without the ball: another player | A or X | A |
| Through ball | W or E | LB or RB |
| Lob | Q | Y |
| Skill: a street move, perfect when the **!** over an opponent is gold. Without the ball: tackle, perfect when the ring round it is gold | D or F | X |
| Go on from the replay of a goal | Any key or a click | Any button |
| Celebrate after your goal: one of the five on offer | 1 to 5 | X, Y, B, LB, RB |
| Change camera | B | Pause menu |
| Pause | Esc or P | Start |

**Change the keys.** On a computer, open **Controls** from the title screen or the pause menu. Every action has two key slots. Click one, then press the key you want; Backspace clears the slot and Esc cancels. A key that another action already uses swaps places with the one it replaces. **Default keys** puts everything back. The keys are saved in the browser with your other settings, so they are still there next time on the same device. The hints at the bottom of the screen always show your own keys.

**Camera.** There are four views. **Live** is the one new players start with: it sits low by the near touchline, glides with the ball and your player, looks a little ahead, turns gently toward the goal you are near, and pulls back when players are spread out or the ball is in the air. **Street** follows the ball at a low angle and pulls back on aerial passes. **Follow** gives you a higher view. **Wide** is the far view and shows more teammates. Change views in settings or the pause menu, or press B during a match. The browser remembers your choice.

Live never turns more than about 14 degrees, so up, down, left and right on the stick always mean the same directions on the pitch and are not rotated with the camera. On an upright phone it stands further back and higher, with a wider lens. The settings are at the top of `camera.mjs`.

**Graphics.** Auto, Low, Medium or High, in the settings and in the pause menu, where you see the difference at once. Auto starts with what your device is likely to manage and steps down by itself when the frame rate falls. A picture you choose stays: only its sharpness gives way on a slow device. Low has a smaller crowd, less grass and simpler shadows. The choice is saved on the device and does not affect an online opponent.

**Everything is live.** Nothing stops for a tackle, a street move, a shot or a save, and the camera stays where it is. Only a ball that goes out makes a short break, of about a second and a half. Two things are a film. What you have timed perfectly is shown in slow motion (see **The right moment**). And a goal: the ball goes into the net in slow motion, your own goal is shown once more, and somebody celebrates.

**Running.** A player is at full speed, turned round or standing within about an eighth of a second. The ball stays half a metre in front of his feet, and nearer when an opponent is close. **Dash** is a short burst of speed, with the ball or after it; held down, he goes on running faster. Both cost breath, and whoever has none left has to get it back first, which takes a little more than a second.

**Shoot.** Hold Shoot while you run. A football rolls along a bar under your player, and a mark on the goal shows where the ball is going to go. Up and down move the mark from post to post, and the longer you hold, the higher it climbs. Let go while the football is in the gold and the shot is perfect: hard and exactly on the mark. It is your own bar only; nothing shows what the other one is doing.

| Let go | What comes of it |
| --- | --- |
| Within 0.13 s, a tap | A quick, low shot |
| Before the gold | Weak, and off the mark. The goalkeeper holds most of them |
| In the gold | Perfect: hard, exactly on the mark, and round an opponent who stands in the way. On Easy the gold is 0.3 s long, on Normal 0.25 s, on Hard 0.2 s |
| Up to 0.08 s after it | Good: a hard shot, but not exactly where you want it |
| Later | Over the bar. If you hold on until the end of the red, the ball leaves by itself |

It pays to wait for the gold. In matches on Normal nearly every second perfect shot goes in, a good one about once in eight, and any other about once in thirty (`simulate.mjs`).

The gold begins between 0.45 and 0.6 seconds after the press, not always at the same moment, so it cannot be learned by heart. Near a post the mark is worth the most and may miss the goal: then it turns red. When the goal is out of the picture, a small panel at the edge of the screen shows it with the mark. After the strike Up and Down bend the ball a little in the air. An opponent in the way blocks most shots that are not perfect, and one at your heels makes them less exact.

**First-time shots and crosses.** Hold Shoot while a pass or a lob is on its way to you, and your player strikes the ball without taking it down first: along the ground, or out of the air with a volley, a header, a diving header, a scissors kick or a scorpion kick. If you steer away from the goal, it is a bicycle kick. The bar works in the same way, and in the air nobody is too late, only not perfect. Once you have let go in the gold the ball is yours: neither a defender nor the goalkeeper gets to it before you. A lob shows a broken yellow ring where it comes down: run down the wing and cross.

**Orange means get ready, gold means now.** These two colours tell you when to press Skill, with the ball and without it. The time it takes is never the same, so it has to be watched and cannot be learned by heart. It is your own moment only; nothing shows what an opponent has to press.

**Skill.** An opponent who is about to go in on you has an orange **!** over his head. He makes up his mind for 0.4 to 0.95 seconds, then he comes, and the **!** turns into a golden star. Press Skill now and your player gets past him with one of the great street moves. After the gold you have at least 0.55 seconds on Easy, 0.46 on Normal and 0.38 on Hard before he can have the ball, and no outfield player of the computer takes it off your foot without this sign. At any other moment Skill gets you past an opponent within 2.5 metres in front of you as well, but the move is the plainer the further he is from the ball, and it costs about a quarter of your breath. With nobody near your player shows one for the fun of it.

**Win the ball.** Hold Shoot without the ball: your player runs after it by himself and takes it when he gets there, with a stab of the foot on the way. Near the ball an orange ring with four arrows closes in on it. When it has got there it is a golden sun: press **Skill** now for a perfect tackle, from up to 3.4 metres. It is gold for about half a second, and whoever misses it gets another one a little later. Letting go of Shoot and pressing it again does the same. At any other time Skill is only a slide, which finds a ball within about four metres by itself and takes him 1.3 seconds to get up from, or, within 1.45 metres and in front of the opponent, a simple steal. From behind there is no ring.

**The right moment** pays, for a move and for a tackle alike: you see it as a montage in slow motion. That is two or three shots from close by, a little more than two and a half seconds in all: how it begins, the best moment, in which time all but stands still while the camera swings round the two, and how your player gets away. There are 16 cameras for it, dealt like cards, so the same move looks different the next time. The whole match runs slower meanwhile, the clock and the opponents as well, so nobody gains or loses anything by it, and there is nothing to press: at the end your player has the ball at his feet. On average it comes about every half a minute. The one who was beaten sits there with stars round his head for longer than otherwise. It costs no breath but gives all of it back, and your player runs away faster. For those who have asked their device for reduced motion every shot is a view that stands still. Online both see it at the same time. **Pass** takes the player nearest to the ball; a thin ring shows which one that would be. The computer's players come at you in the same ways.

**Passes.** The friend with the pulsing white ring gets the ball; if he is outside the picture, an arrow at the edge points at him. Steer to choose another one. You control the one who gets it from the moment of the kick. To somebody behind or beside him your player passes with the heel, with the outside of the boot or without looking. A **through ball** goes into the space ahead of a friend who runs. A **lob** goes over everybody's head, rather to a friend in front of the goal. Whoever gets a pass lets it come to his feet before he takes it. In wet patches the ball loses speed and bounce, and a high ball drifts with the wind.

**Throw-ins, corners and goal kicks.** Over a touchline it is a throw-in for the side that has not touched the ball last. Over a goal line it is a corner kick when one of those who defend this goal has touched it last, and otherwise a goal kick. Whoever is nearest takes it, and when it is your ball you go on with that player. Somebody beside the pitch throws the ball back to him. Meanwhile his friends come free, the opponents keep about three metres away from a throw and four from a corner, and the clock stands still. Press **Pass**, or any other button for a kick, as soon as you like: a press that comes too early counts as well. A throw goes to the friend with the white ring, and the stick chooses another one. A corner comes down in front of the goal, high enough for a header or a volley: hold Shoot while it is on its way. Now and then the goalkeeper comes out and takes it out of the air. When you press nothing, your player plays it by himself after three or four seconds. At a goal kick the goalkeeper has the ball in his hands after about a second. The rules and the times are in `outs.mjs`.

**The replay.** Your own goal is shown once more, unless you have only just seen it in slow motion, for about two and a half seconds, slowly where the ball is struck. Any key, a click or a tap goes on. Online there is no replay: the other one would have to wait for it.

**Signs.** As soon as the **!** or the ring is gold a bell rings, and **Skill!** or **Tackle!** stands over your player's head with the key for it. The button that is worth pressing lights up: Skill then, Shoot near the goal, Press when the ball is within reach. On a phone the Skill button itself is gold for as long as the moment lasts. In the first matches a line under the score explains shooting, winning the ball, the **!**, the ring and passing, each until you have done it three times.

**Skill moves.** There are 36: rainbow flick, panna, roulette, sombrero, seal dribble, leapfrog, around the world, elastico, croqueta, V-pull, a scoop and cartwheel over a sliding boot, or, for the one who goes in, a pickpocket spin, a flick over the shoulder, a scissor steal. The best moment brings one of the great ones, a good one quick feet, and a lucky one something clumsy. They are dealt like a pack of cards, so the same one never comes twice running. The one who was beaten falls for each of them in his own way.

**Shots and saves.** There are fifteen ways to strike the ball: eight from the ground (thunderbolt, banana curl, rabona, outside of the boot, spinning back-heel, no-look shot, chip and flick-up volley) and seven that meet it on its way. The curl really bends, and the chip goes over the goalkeeper. From the ground they come with a perfect shot.

**The collection.** When you do a street move, or a perfect shot that is one of the fifteen, its name comes up in the lower corner with one to five stars and with how many of the 51 you have done so far. The browser remembers them.

**What a perfect shot looks like.** The ball draws a golden ribbon behind it, or painted flames when it was struck out of the air. Rings of paint spread on its way, and the people round the pitch jump up. A bicycle kick that you let go in the gold is a montage in slow motion as well: the leap, the strike, for which the boot draws a golden arc with the stripes of a tiger, and the ball on its way past the goalkeeper. A goal from it is not shown a second time. A good one, let go just after the gold, gets a small, pale arc and no slow motion.

**Pressing a moment early.** A press does not have to wait. One that comes while the ball is still on its way is done with the first touch, to where the stick points then. One that comes while your player still stumbles or kicks is kept for half a second, and one during a street move until the move is over.

**Goalkeepers.** Each team has a goalkeeper the computer moves. He stands on the line between the ball and the middle of the goal, side-steps to stay there, comes out to narrow the angle and sets himself when the ball is close. He sees where a shot is going and dives for it. A perfect shot into the corner beats him about four times in five, a weak one hardly ever. He holds most weak shots. A hard one he can only parry with a flat hand, a fist or a foot, and the rebound is anybody's ball, or a corner.

**Your goalkeeper with the ball.** When your goalkeeper catches the ball, he holds it and waits for you; a line on screen and the button labels show the choices. **Pass** throws it to the team-mate you aim at, or to the most open one if you aim nowhere. **Lob** is a long kick out of his hands. **Shoot** puts the ball down at his feet, where Pass plays it short and Shoot or Lob kicks it long. If you do nothing he plays it out himself after four seconds, and a ball he has put down goes at once if an opponent closes in. The computer's goalkeeper puts the ball down and passes out after about a second.

**The computer.** On Easy its players run more slowly than yours, shoot from nearer, come at you less often and mistime more shots; on Hard they are a little faster than you and miss little. All the numbers are at the top of `match.mjs`.

**Full time.** The page at the end compares both sides: goals, shots, perfect shots, saves, balls won, shots out of the air, street tricks, passes and possession.

**Goal celebrations.** There are fourteen, and after each of your goals you are offered five of them: a knee slide, a backflip, cartwheels, the snake dance, a dhol that is not there, a kite whose string gets cut, a ball hit for six, a boat race on dry land, a rickshaw ride, a heart, a hand behind the ear, a spin, a huddle and a team photo. Press 1 to 5 on the keyboard, X, Y, B, LB or RB on a controller, or one of the round buttons on a phone. The fourteen are shuffled for every match, so the next goal brings five others, and after three goals you have seen them all. While one is on you can still change to another. If you press nothing for two seconds, one of the five begins by itself. Team-mates who are near join in: they sit down behind him in the boat, hang on to the rickshaw, close the huddle or line up for the photo. Right in front of a goal or in a corner he first runs out to where there is room for that. The kick-off waits until it is over, at the latest eight seconds after the goal. The computer's teams celebrate by themselves, and more briefly. Online, both players see the same celebration at the same moment, and only the side that has scored gets the buttons.

The celebrations come from ছুটি (Chuti), a street football game by the same author, with thanks: the moves, who stands where and the shouts were first made there.

**On a phone.** Hold the phone sideways. Put your left thumb anywhere on the left half of the screen and the stick appears under it. The right thumb has six round buttons: Shoot, Pass, Skill, Lob, Through and Dash. Each acts as soon as it is touched; Shoot is held and let go like the key, while the left thumb goes on running and moves the mark. Without the ball Shoot becomes Press, Skill becomes Tackle and Pass becomes Switch; at a throw-in Pass becomes Throw, and at a corner Cross.

**Behind the menu.** On the title screen the kids measure their goal the way it is done before every street match: one walks heel to toe along the line from post to post and counts the feet, a friend leans on the far post, and the goalkeeper sits on the ball until they have finished. They are always the same three (`NAMES` in `moves-menu.mjs`), so that nobody sees where the film ends. First comes a film of it on Para Field, which starts with the first lines of the page, long before the game has loaded. Then the same scene is drawn live on the pitch you have chosen, by day or night, and takes the film's place at a change of the camera, or at the latest after the title picture has had its turn. After each round the title picture shows for eight seconds, then the kids begin again. Where the live scene would be a burden (on a phone for the painted pitches and the Workbench, and on slow devices) the film comes back in its place. People who asked their device for less motion see only the title picture.

There are four films, by day and by night, for wide and for upright screens; a visitor loads the one that fits. They lie in `assets/app/`. Record them again with `node film.mjs menu` when the kids, their clothes or Para Field have changed. A link ending in `?scene=0` keeps the still picture, `?scene=1` asks for the live scene without the film, `?scene=2` for both in any case.

**Live player count.** The title screen and the Online menu show how many players have the game open right now, and how many of them are in a match. Every open game tells the room server "here" every 15 seconds (`/here?id=...`) with a random id made up for that visit; an id that stops answering is dropped after 40 seconds. Nothing about the player is kept. The number is hidden when the server cannot be reached. `/health` on the room server shows the same figures: `online` (games open), `playing` (in a match, alone or online), `players` and `matches` (online play only).

**Install button.** On a phone the title screen has an **Install** button that puts the game on the home screen. On Android (and in Chrome or Edge on a computer) it opens the browser's own install prompt. On an iPhone, where a page cannot open that prompt, it shows three drawn steps: Share, Add to Home Screen, Add. Inside the Facebook, Messenger, Instagram or TikTok browser it explains that the game must first be opened in Safari or Chrome, with a Copy link button. The button is hidden once the game runs from the home screen. The code is in `install.mjs`, `install.css` and `install.html`, which the build joins into the page.

**Rotate hint.** Held upright, a phone shows an animated icon and "Rotate your phone for the best experience": for four seconds a small chip on the title screen, and for a second and a half a card at the start of the first match, which any touch takes away at once. After that it does not come back.

**iPhone status bar.** A game saved to the home screen is drawn under the iPhone's status bar, and iOS blurs whatever sits there. The top row of buttons, the score and the menus stay below the status bar, and clear of the notch and the home bar when the phone is sideways.

**No zoom.** On a phone the page never zooms: a double tap, fast taps on the match buttons and a two-finger pinch are all stopped, and if the browser zooms anyway the page puts itself back. Menus still scroll with one finger.

**Button layouts.** Open **Button layout** from the pause menu, the settings or the controls screen. A small picture shows where the buttons will sit. There are four layouts, of the kinds common in mobile football games: **Classic** (Shoot in the corner, Pass beside it, the others above them), **Arc** (the buttons fan out around the thumb, Dash at the top), **Diamond** (four buttons in a cross like a gamepad, Through and Dash above them) and **Simple** (only Pass, Shoot, Skill and Dash). Buttons come in three sizes and can go on the left for left-handed play, which moves the stick to the right. The choice is saved on the device. The game goes full screen when a match starts, and the button at the top right switches it on and off. iPhones cannot go full screen from a web page: in Safari, use Share, then Add to Home Screen, and open the game from its icon. The icon carries the game's logo and name, and it opens the live page, so it always has the latest version; nothing needs reinstalling after an update. Android offers the same through Add to Home screen or Install app. (An icon added before the logo existed keeps its old picture: remove it and add it again.) Control passes to the team-mate nearest the ball when you lose it. Gamepad labels use the standard Xbox layout. In the main menu, A begins a match, Y displays controls and the directional pad changes pitch. Controller support depends on the browser and device.

## Language

The game is in English and Bangla. The round button at the top of the title screen (**বাং** in English, **EN** in Bangla) changes the language of everything at once. So do **Language** in the match settings and the same round button in the pause menu, during a match. The choice is saved in the browser. On a first visit the game is in Bangla if the browser is set to Bangla, and in English otherwise. Add `?lang=bn` or `?lang=en` to the address to share the game in one language; that is not saved, and the button still changes it.

All the texts are in `lang.mjs`: the code is written in English, and `t('Kick off')` looks up the Bangla. To change a translation, change it there. To add a text, write it in English inside `t()` and add its Bangla to the list. Numbers are shown in Bengali digits. Key names, room codes and the lettering on the shirts stay in Latin letters.

## Online play

Run `node server.mjs` in this folder and open `http://localhost:8787` on two devices on the same network, or host the server and use its address. Choose **Online**, then **Quick match**, or **Create room** and give the four-letter code to your friend. The host plays green and the guest plays red, attacking left. The faster device hosts: a computer before a phone, and more processor cores on a tie. The pitch and match length are those of the player who made the room.

The match runs in the host's browser, which sends 30 updates a second. The guest sends its controls and draws a smoothed copy. The guest's own player moves at once from the local controls and is then corrected against the host, so running and turning do not wait for the connection; passes and street moves still do. Everybody sees the bar of his own shot, his own ring and the **!** over an opponent who goes in on him, without delay, and never the other one's. What counts is what was gold on his own screen when he pressed, so a slow connection spoils nobody's timing. The match stops for both if either player leaves, and it stalls while the host's tab is hidden.

Once paired, the two browsers try to connect to each other directly (WebRTC), which is usually much quicker than going through the server. If their networks do not allow it, as on many mobile data connections, the match stays on the server. The label at the top left of the match shows **Direct** or **Via server** and the delay in milliseconds. Two players can only meet with the same version of the game: after an update whoever still has the old page is asked to reload it. A direct link shows each player's network address to the other, as in any peer-to-peer game, and uses public STUN servers to find a route. A link ending in `?direct=0` keeps everything on the server.

The server pairs players and relays messages. It needs Node.js 18 or later and no packages. `PORT` sets the port (default 8787) and `MAX_PLAYERS` the connection limit (default 400). `/health` reports current players and matches. A page served over HTTPS needs a `wss://` address, so put the server behind HTTPS when you host it. `LAG_MS=150 node server.mjs` delays every relayed message, to try the game against a distant server. `node loadtest.mjs 100` checks a running server with 100 simulated players. `node online-test.mjs` starts its own servers and plays three short matches between two browsers: one over the direct link, one through a delayed server, and one where a phone makes the room and a computer hosts.

**Pausing online.** Either player can pause an online match. The match stops for both players for up to 30 seconds, and only the player who paused can resume early. Each player has two pauses a game.

### Hosting

The game page is a static file, so GitHub Pages or Vercel can serve it (`vercel.json` at the repository root copies the release into place). Neither can run the room server: Vercel runs short-lived functions and does not keep WebSocket connections open, so `server.mjs` fails there. Host the room server on a service that runs a long-lived Node process, such as Render, Railway or Fly.io. `render.yaml` at the repository root describes it for Render.

This project's room server runs on Render at `wss://goli-football-rooms.onrender.com`, and that address is set in `package.json`. On Render's free plan the server sleeps when idle, so the first connection after a quiet spell can take up to a minute. With an address built in, the Online dialog does not ask for one. To use another server, put its address in `"roomServer"` in `package.json` (for example `wss://your-app.onrender.com`) and rebuild. The **Online** dialog then uses it by default. A link ending in `?server=wss://your-app.onrender.com` does the same without a rebuild.

## Shouts

Team-mates shout in Bangla, in a bubble over whoever says it. An open team-mate ahead of you calls "পাস দে!" (pass it), one beside you calls "এইদিকে!" (over here) when you are under pressure, and in range of goal you are told "শুট কর!" (shoot). A save gets its own call, and a shot off the frame or past the goal gets a street jeer. **Shouts** in settings switches between Off, Clean (no swearing) and Street. The words are only written; nothing is spoken.

## Engine and look

**Drawing.** The game is drawn with Three.js. `engine/render/pace.mjs` watches the frame times and lowers the resolution when the graphics chip falls behind, and `view.mjs` then goes to a plainer picture (high, mid and low), so the match itself never slows down. With a level chosen under **Graphics** only the resolution changes.

**Buttons that answer at once.** A button looks pressed in the very next frame. With a mouse it acts as soon as it is pressed down. Under a finger the pitch cards and the round buttons at the top do too, and the others act when the finger leaves them. None waits for the browser's click (`press.mjs`), so the light, the sound or the pause can be pressed while the other thumb steers. Long work never stands in the way of a button: a pitch is built in pieces of about a hundredth of a second (`pieces.mjs`), and the scene behind the menu pauses for a quarter of a second after every press. A builder is a generator that says `yield` wherever it may be interrupted. It must draw its random numbers in the same order either way, so that the pitch comes out the same.

**Nothing is left for the middle of a match.** Before the first picture `warm.mjs` has every shader built in the background, also those of the shadows, the footprints and the mirror in the river, and sends every picture sheet to the graphics chip. Give a shader decimal numbers for its vertices, or bytes that are marked as normalized. For a list of whole numbers Windows builds the shader a second time at its first use, and the picture stands still for it.

**The look.** The whole game is painted, by day and by night. Every frame goes through the camera lens in `engine/render/stage.mjs`: depth of field, glow, a thin ink line round the figures, a film curve, vignette and grain. Old Dhaka, the riverbank and Para Field are modelled and painted in code; there are no photographs. They share one light (`paint.mjs`): a warm sun, a cool shade and a brushed edge between them. Ground, grass, leaves, walls, water, people and the ball all use it. One gust of wind moves grass, leaves, washing, bunting and sails, and the same wind carries a high lob. Feet and ball press the grass down. Puddles mirror the houses and the sky, slow the ball and splash. By day the sun is warm, not white, and nothing gets near white but what is white. A scene that lies in the shade opens the lens by itself, as a photographer would (`open` in `worlds.mjs`); in the sun it stays as it is.

**The Workbench.** The felt pitch, the wooden stands with their toy crowd, the bench lamp and the workshop behind it come from Woodwork, by the same author.

**The players** are twenty-five kids. `cast.mjs` says who they are: name, face, build, skin, hair and what they wear of their own, all as plain numbers, so a new one needs no code unless the hair is cut in a new way. `kids.mjs` builds them, with `kid-kit.mjs` (clothes), `head.mjs` and the `hair` files. A head has a drawn face whose mood follows the match. A body (`bodies.mjs`) is one skin over a rig of 15 joints (`engine/doll/`). All moves are made for one body; `stature.mjs` then gives everybody his own height and limbs, and keeps feet on the ground and boots on the ball. How somebody is built changes nothing in the rules. New kids go at the end of the list. A match deals out some of the names: on one device nobody plays a second time before all the others have had their turn, and somebody new begins in your team.

**Movement.** `actor.mjs` turns what the match says about a player into movement: the stride follows the distance he covers, a foot that is down stays where it is, and a boot, a head or a glove is brought to the ball at the moment of contact. The moves themselves are keyed clips: runs, kicks, headers and tricks in `engine/doll/clips.mjs`, goalkeeping in `moves-keeper.mjs`, the street moves, the special shots, slides and stabs in `moves-live.mjs` and the files it joins, and how a goal is taken by everybody but the scorer in `moves-party.mjs`. The celebrations are calculated instead of keyed: `moves-joy.mjs` says for every moment where the hips, the hands and the feet are, so hands find a friend's shoulder and feet stay on the ground.

**A new skill move** is one entry in the `MOVES` and `SKILLS` of a `moves-*.mjs` file that `skills.mjs` joins: a number that no other has, its name in both languages, its stars, where both players and the ball are at every moment, the poses of the two, and a plan for their feet (`footwork.mjs`), which puts the boots on the ground and on the ball. A new shot goes into `moves-shots.mjs`, one that meets the ball in the air into `moves-leaps.mjs`, and a new save into `moves-saves.mjs`. The number is what an online guest is told, so it never changes. Where time goes slowly in its montage and where that is cut is a line in `PLANS` in `slowmo.mjs`, and which cameras suit it one in `SETS` in `cuts.mjs`; without them it gets the usual ones. `film.mjs` shows it at once: `node film.mjs strip strip.jpg do='g.wish=5'`.

**A new celebration** needs a number, a name and a time in `CELEBRATIONS` and the places of the friends in `spot()` (both in `celebrate.mjs`, with its sounds in `CUES`), a pose with the same number in `moves-joy.mjs`, how far away the camera stands in `PARTY` in `director.mjs`, and its Bangla name in `lang.mjs`. A page that does not know the number shows nothing for it.

**The match** (`match.mjs`) knows nothing about any of this. It advances at 120 fixed steps per second and can run without a screen, which is how the tests and the online host use it. It runs slower only in a montage (`slowmo.mjs`) and for the second after a goal in which the ball goes into the net. A person's players and the computer's follow the same rules (`strike.mjs` for shots, `tricks.mjs` for street moves); the computer only decides for itself what to press.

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
| match.mjs | What each button does, movement, touches, passes, lobs, tackles, goalkeepers and the computer's play. The distances and times are at the top |
| strike.mjs | Shots: the bar, how long the gold is and when it begins, the mark on the goal, how hard and how exact each shot is, first-time shots |
| cue.mjs | The moment for Skill: when an opponent goes in and how long he makes up his mind, how the ring closes, and how long both are gold |
| outs.mjs, moves-outs.mjs | The ball is out: throw-ins, corners and goal kicks, who takes them, who goes where and how long it lasts; how a player throws |
| tricks.mjs | Street moves in the running match: from how near, how good each moment is, what they cost and what a perfect one brings |
| skills.mjs, footwork.mjs, poses.mjs | The skill moves: which there are and which one comes next; where the feet go; poses that several of them share |
| moves-air.mjs, moves-basic.mjs, moves-flair.mjs, moves-ground.mjs, moves-quick.mjs, moves-slide.mjs, moves-steal.mjs, moves-floor.mjs, moves-grab.mjs, moves-falls.mjs | The 36 moves themselves, and how the beaten one falls |
| moves-shots.mjs, moves-leaps.mjs, moves-saves.mjs | The ways to shoot from the ground, to strike a ball on its way, and to save |
| physics.mjs | Pitch dimensions, rolling resistance, gravity and collisions |
| net.mjs, server.mjs | Online snapshots, guest smoothing and the connection; the room server |
| main.mjs | Input, settings, pause, scoreboard and match flow |
| index.html, ui.css, ink.mjs | Menus and layout; the paper, ink and lettering of the interface, drawn in code |
| live-hud.mjs | What is drawn over the match: the bar, the mark on the goal, the **!** over an opponent, the words, the arrow to a friend outside the picture |
| slowmo.mjs, cuts.mjs | The montage for a perfect moment: how slowly time goes and where it is cut; its cameras |
| hoop.mjs, wonder.mjs | The ring that closes in on the ball; the stars round the head of the one who was beaten, the arc of a bicycle kick |
| replay.mjs | The replay of a goal |
| menu-scene.mjs, moves-menu.mjs | The scene behind the menu: what shows when, its camera and words; how the kids measure the goal |
| first.mjs, menu-film.mjs, menu-words.mjs | The film that opens the title screen: what starts it with the first lines of the page; the film itself; where its words belong, written by film.mjs |
| press.mjs | When a button acts, and how it shows that it is pressed |
| pieces.mjs, warm.mjs | Long work in small pieces; the first picture of a pitch, drawn behind the curtain |
| menu.mjs | Title lettering and the sounds of the match: short recordings from `assets/sounds/`, with a synthesized version of each as a spare |
| lang.mjs | English and Bangla: the word list, Bengali digits, player names in Bangla |
| shouts.mjs | Bangla shouts for the bubbles over the players |
| view.mjs, director.mjs, camera.mjs | What is drawn each frame; the cameras of the match, the montages, the replay and the celebrations; the Live camera |
| worlds.mjs | Which pitch is which, its light and its lens |
| paint.mjs, sky.mjs | The painted light; day and night, the sky, lamps, birds and tree shade |
| lane.mjs, lane-art.mjs | Old Dhaka: the street; its painted house fronts and signs |
| bank.mjs, bank-art.mjs, water.mjs | The riverbank, its paintings and the river |
| field.mjs, field-art.mjs, meadow.mjs | Para Field, its paintings and the grass |
| nature.mjs, folk.mjs, life.mjs, scenery.mjs, murals.mjs | Trees and plants; spectators and how they move; stalls, rickshaws and other things; painted ornaments |
| table.mjs, engine/render/ | The Workbench, and the renderer |
| goals.mjs, football.mjs, ground.mjs, trail.mjs, burst.mjs | Bamboo goals, nets and corner flags, the ball, dust and footprints, the trail of a perfect shot, the rings it leaves in the air |
| cast.mjs, stature.mjs | Who plays: names, faces, builds, hair and clothes of the 25 kids; how a body of another size does the same moves |
| kids.mjs, kid-kit.mjs, bodies.mjs, head.mjs, hair.mjs, hair-*.mjs | The players: bodies and clothes, faces, hair and what is worn on it |
| actor.mjs, moves-live.mjs, moves-*.mjs, engine/doll/ | How the players move |
| celebrate.mjs, moves-joy.mjs | The goal celebrations: which there are, which five are on offer, who goes where and what there is to hear; the moves themselves |
| assets/ | Title pictures, icons and sounds; `assets/app/` is what lies beside the page on a web server |
| film.mjs | Pictures, film strips and videos of the running match, for looking at moves, cameras and pitches: `node film.mjs strip strip.jpg pitch=1 night=1`. With `menu=1` the scene behind the menu. `node film.mjs menu` records the films that open the title screen |
| title.mjs | Draws the title pictures `assets/title-*.webp` from the game itself |
| sound-sheet.mjs, sound-cut.mjs | Every sound of the match in one file, with checks; how the recordings were cut |
| verify.mjs, lag-test.mjs | Tests of the rules and of whole online matches over a slow connection, without a browser. `npm test` runs both; `node verify.mjs keeper` only one part |
| simulate.mjs | How hard the computer is to beat and how much happens in a match: `node simulate.mjs 12` plays twelve matches for a weak, an average and a strong player on every level. `node simulate.mjs 12 1 .09` shows one of them in detail |
| test.mjs, *-test.mjs, action-tests.mjs, mobile.mjs | Tests in a real browser. Each file says at the top which page to build first |
| online-test.mjs and loadtest.mjs | Two-browser online match and server load check |
