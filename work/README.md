# Goli Football

A 3D street football game set in Bangladesh, for one player against the computer or two players online. Every match is 4 v 4: three outfield players and a goalkeeper on each side. Choose Old Dhaka (পুরান ঢাকা), the riverbank (নদীর পাড়) or the neighbourhood field, Para Field (পাড়ার মাঠ), with the arrows at the bottom of the title screen. The pitch is 36.4 by 18.8 metres. The gear opens match length, difficulty and camera settings. A match lasts 1, 3 or 5 minutes of active play. Goal celebrations and restarts pause the clock.

## Play

Open **Goli Football.html** in a WebGL 2 browser such as Chrome or Edge. The file includes all runtime code, art and fonts. You can play offline.

You control Shobuj, the green team. The player names are dealt out at random for every match. Attack the goal on the right. Follow the yellow triangle and ring. The bar under the player's name shows remaining stamina. The ball rebounds from the edges. There are no throw-ins or offsides.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move and aim | Arrow keys | Left stick |
| Sprint | Shift | RT |
| Keep the ball close | C | LT |
| Pass or switch defender | A | A |
| Shoot or tackle | S or Space | B |
| Slide tackle | S twice, or F | B twice, or LB |
| Feint | D | X |
| Lob pass (hold for distance) | Q | Y |
| Flick up | W | RB |
| Volley during a lob or flick | S or Space | B |
| Header during a lob or flick | Q | Y |
| Bicycle kick during a lob or flick | D | X |
| Ball roll | E | LB |
| Celebrate after your goal: twerk, knee slide, Siuu | 1, 2, 3 | X, Y, B |
| Change camera | B | Pause menu |
| Pause | Esc or P | Start |

**Change the keys.** On a computer, open **Controls** from the title screen or the pause menu. Every action has two key slots. Click one, then press the key you want; Backspace clears the slot and Esc cancels. A key that another action already uses swaps places with the one it replaces. **Default keys** puts everything back. The keys are saved in the browser with your other settings, so they are still there next time on the same device. The hints at the bottom of the screen always show your own keys.

**Camera.** There are four views. **Live** is the one new players start with: it sits low by the near touchline, glides with the ball and your player, looks a little ahead, turns gently toward the goal you are near, and pulls back when players are spread out or the ball is in the air. **Street** follows the ball at a low angle and pulls back on aerial passes. **Follow** gives you a higher view. **Wide** is the far view and shows more teammates. Change views in settings or the pause menu, or press B during a match. The browser remembers your choice, and a choice saved before Live existed is kept.

Live never turns more than about 14 degrees, so up, down, left and right on the stick always mean the same directions on the pitch and are not rotated with the camera. On an upright phone it stands further back and higher, with a wider lens. The settings are at the top of `camera.mjs`.

Hold the shot button, aim up or down, then release. Use short taps for quick finishes. Let go inside the green band of the power bar for a perfect shot (see below). Hold the lob button in the same way: the direction picks who gets the ball and the power picks how far, so a tap goes to the nearest teammate in that direction and a full hold to the furthest. With no aim held, the lob goes the way your player faces. Aim toward a teammate and press pass to switch to the receiver. Use a feint just before a defender reaches the ball. When defending, switch to a player ahead of the attacker and time a tackle as the ball comes within reach.

**Slide tackle** — When defending, aim toward the ball and press **F**, tap **Slide** on a phone, or press **LB** on a controller. A double tap on Tackle also works. Try to meet the ball with the extended boot. A clean tackle can leave it close enough to collect as you stand. A glancing hit can send it rolling free. The slide and recovery take 1.3 seconds, so a miss leaves space behind you.

**Try a volley at kickoff.** Press W to flick up the ball and tap S while it is airborne. Your player will try to hit it as it drops. For a teammate's volley, aim at the teammate and hold and release Q to lob the ball. Tap S before it comes down and aim up or down to pick a side of the goal. The broken yellow ring predicts the landing spot.

**Beat a defender** — Hold Shift for a longer touch into space, or C for short touches. The ball rolls ahead between touches, and an extra touch brings it round with you when you turn or stop. Use E to roll it sideways: roll just as a defender lunges in or is about to reach you and he stumbles past while you get a moment of extra pace ("Beat him!"). Roll too early and he is still in front of you. The stick chooses the side. D is a body feint: a step over the ball one way and a burst the other way. In wet patches the ball loses speed and bounce. A glancing shot can hit a post or the crossbar and come back into play. The whole ball must cross the line for a goal.

**Goalkeepers and shooting.** Each team has a goalkeeper the computer controls. He stands on the line between the ball and the middle of the goal, side-steps to stay there, comes out to narrow the angle and sets himself when the ball is close. He dives at full stretch and takes a moment to get back up, so the far corner can be out of his reach. He holds soft shots at the chest and parries hard ones.

**Your goalkeeper with the ball.** When your goalkeeper catches the ball, he holds it and waits for you; a line on screen and the button labels show the choices. **Pass** throws it to the team-mate you aim at, or to the most open one if you aim nowhere. **Lob** is a long kick out of his hands. **Shoot** puts the ball down at his feet, where Pass plays it short and Shoot or Lob kicks it long. If you do nothing he plays it out himself after four seconds, and a ball he has put down goes at once if an opponent closes in. The computer's goalkeeper puts the ball down and passes out after about a second. A shot goes where you aim: the further you push up or down, the closer to the post it goes, and pushed all the way it can hit the post or go wide, more so with full power. With no aim held, the shot stays fairly central and leans a little to the side the goalkeeper has left open. Harder shots are less accurate.

**The perfect shot.** While you hold Shoot, a bar fills above your player, with a green band at high but not full power. On a phone the Shoot button fills too and shows the same band. Let go inside the band and the shot is perfect: it says "Perfect!", the ball leaves a bright trail, flies 12% faster and lower, and goes just inside the post on the side you aim at, without ever touching the post. The goalkeeper reacts a little later and reaches a little less far, so from 10 metres a perfect shot goes in about twice as often as an ordinary one. If it comes straight at him he still saves it. The band is 68 to 82% of the charge on Normal, wider on Easy (65 to 85%) and narrower on Hard (70 to 80%), and it moves up by as much as 8% from far out. Let go before it for a softer shot; past it the bar turns red and the shot is hard but risky, as full power always was. Lobs have no band. Computer players hit perfect shots too: rarely on Easy, more often on Hard. Online both players get the Normal band. The guest's bar runs on his own screen without delay, and the charge he let go at is sent along, so the connection does not spoil the timing; the host decides the rest.

**First-time shots.** While a pass or a lob is on its way to you in the attacking half, the same bar fills as the ball comes in. Press Shoot inside the green band to hit it first time: a pass along the ground is shot, a lob is volleyed, or headed with Lob, or taken as a bicycle kick with Feint. A press in the band is a perfect strike. A press too early or too late is a mishit: slower, less accurate and sometimes high, and the game says "Too early!" or "Too late!". The band is 0.11 seconds wide on Normal (about 0.1 to 0.2 seconds before the ball arrives), 0.16 on Easy, 0.08 on Hard, and Normal for both players online. Only the first press counts, so hammering the button does not help. The stick at the moment of contact aims the shot. Lobs and crosses fly about 15% quicker than they used to, and the player they are meant for sprints to meet them.

**Goal celebrations.** When you score, three buttons appear: **Twerk**, **Knee slide** and **Siuu**. Press one (keys 1, 2 and 3, or X, Y and B on a controller) and the scorer does it, with the camera on him; the kick-off waits until he is done. You can pick one per goal, until play restarts. Near the goal he turns to the pitch first, so there is room to slide. Computer sides celebrate about two goals in five. Online, both players see it.

**On a phone.** Hold the phone sideways. Put your left thumb anywhere on the left half of the screen and the stick appears under it. The right thumb has Shoot and Lob (hold either for power), Pass and Run, with Feint, Flick and Roll in a row above them. Without the ball, Shoot becomes Tackle and Lob becomes Slide; tapping Tackle twice also slides.

**Live player count.** The title screen and the Online menu show how many players have the game open right now, and how many of them are in a match. Every open game tells the room server "here" every 15 seconds (`/here?id=...`) with a random id made up for that visit; an id that stops answering is dropped after 40 seconds. Nothing about the player is kept. The number is hidden when the server cannot be reached. `/health` on the room server shows the same figures: `online` (games open), `playing` (in a match, alone or online), `players` and `matches` (online play only).

**Install button.** On a phone the title screen has an **Install** button that puts the game on the home screen. On Android (and in Chrome or Edge on a computer) it opens the browser's own install prompt. On an iPhone, where a page cannot open that prompt, it shows three drawn steps: Share, Add to Home Screen, Add. Inside the Facebook, Messenger, Instagram or TikTok browser it explains that the game must first be opened in Safari or Chrome, with a Copy link button. The button is hidden once the game runs from the home screen. The code is in `install.mjs`, `install.css` and `install.html`, which the build joins into the page.

**Rotate hint.** Held upright, a phone shows an animated icon and "Rotate your phone for the best experience": a small chip on the title screen, and in a match a card for four seconds that then shrinks to a badge until the phone is turned.

**iPhone status bar.** A game saved to the home screen is drawn under the iPhone's status bar, and iOS blurs whatever sits there. The top row of buttons, the score and the menus stay below the status bar, and clear of the notch and the home bar when the phone is sideways.

**No zoom.** On a phone the page never zooms: a double tap, fast taps on the match buttons and a two-finger pinch are all stopped, and if the browser zooms anyway the page puts itself back. Menus still scroll with one finger.

**Button layouts.** Open **Button layout** from the pause menu, the settings or the controls screen. A small picture shows where the buttons will sit. There are four layouts, of the kinds common in mobile football games: **Classic** (Shoot in the corner, Pass beside it, tricks in a row on top), **Arc** (the main buttons fan out around the thumb, Run at the top), **Diamond** (four buttons in a cross like a gamepad) and **Simple** (only Pass, Shoot, Run and Feint; swipe up on Feint to flick, sideways to roll). Buttons come in three sizes and can go on the left for left-handed play, which moves the stick to the right. The choice is saved on the device. The game goes full screen when a match starts, and the button at the top right switches it on and off. iPhones cannot go full screen from a web page: in Safari, use Share, then Add to Home Screen, and open the game from its icon. The icon carries the game's logo and name, and it opens the live page, so it always has the latest version; nothing needs reinstalling after an update. Android offers the same through Add to Home screen or Install app. (An icon added before the logo existed keeps its old picture: remove it and add it again.) When a ball is in the air to you the buttons change to Volley, Header and Bicycle. Control passes to the team-mate nearest the ball when you lose it. Gamepad labels use the standard Xbox layout. In the main menu, A begins a match, Y displays controls and the directional pad changes pitch. Controller support depends on the browser and device.

## Language

The game is in English and Bangla. The round button at the top of the title screen (**বাং** in English, **EN** in Bangla) changes the language of everything at once. So do **Language** in the match settings and the same round button in the pause menu, during a match. The choice is saved in the browser. On a first visit the game is in Bangla if the browser is set to Bangla, and in English otherwise. Add `?lang=bn` or `?lang=en` to the address to share the game in one language; that is not saved, and the button still changes it.

All the texts are in `lang.mjs`: the code is written in English, and `t('Kick off')` looks up the Bangla. To change a translation, change it there. To add a text, write it in English inside `t()` and add its Bangla to the list. Numbers are shown in Bengali digits. Key names, room codes and the lettering on the shirts stay in Latin letters.

## Online play

Run `node server.mjs` in this folder and open `http://localhost:8787` on two devices on the same network, or host the server and use its address. Choose **Online**, then **Quick match**, or **Create room** and give the four-letter code to your friend. The host plays green and the guest plays red, attacking left. The faster device hosts: a computer before a phone, and more processor cores on a tie. The pitch and match length are those of the player who made the room.

The match runs in the host's browser, which sends 30 updates a second. The guest sends its controls and draws a smoothed copy. The guest's own player moves at once from the local controls and is then corrected against the host, so running and turning do not wait for the connection; passes, shots and tackles still do. The match stops for both if either player leaves, and it stalls while the host's tab is hidden.

Once paired, the two browsers try to connect to each other directly (WebRTC), which is usually much quicker than going through the server. If their networks do not allow it, as on many mobile data connections, the match stays on the server. The label at the top left of the match shows **Direct** or **Via server** and the delay in milliseconds. A direct link shows each player's network address to the other, as in any peer-to-peer game, and uses public STUN servers to find a route. A link ending in `?direct=0` keeps everything on the server.

The server pairs players and relays messages. It needs Node.js 18 or later and no packages. `PORT` sets the port (default 8787) and `MAX_PLAYERS` the connection limit (default 400). `/health` reports current players and matches. A page served over HTTPS needs a `wss://` address, so put the server behind HTTPS when you host it. `LAG_MS=150 node server.mjs` delays every relayed message, to try the game against a distant server. `node loadtest.mjs 100` checks a running server with 100 simulated players. `node online-test.mjs` starts its own servers and plays three short matches between two browsers: one over the direct link, one through a delayed server, and one where a phone makes the room and a computer hosts.

**Pausing online.** Either player can pause an online match. The match stops for both players for up to 30 seconds, and only the player who paused can resume early. Each player has two pauses a game.

### Hosting

The game page is a static file, so GitHub Pages or Vercel can serve it (`vercel.json` at the repository root copies the release into place). Neither can run the room server: Vercel runs short-lived functions and does not keep WebSocket connections open, so `server.mjs` fails there. Host the room server on a service that runs a long-lived Node process, such as Render, Railway or Fly.io. `render.yaml` at the repository root describes it for Render.

This project's room server runs on Render at `wss://goli-football-rooms.onrender.com`, and that address is set in `package.json`. On Render's free plan the server sleeps when idle, so the first connection after a quiet spell can take up to a minute. With an address built in, the Online dialog does not ask for one. To use another server, put its address in `"roomServer"` in `package.json` (for example `wss://your-app.onrender.com`) and rebuild. The **Online** dialog then uses it by default. A link ending in `?server=wss://your-app.onrender.com` does the same without a rebuild.

## Bangla voices

Team-mates shout in Bangla, with the words in a bubble over whoever says them. An open team-mate ahead of you calls "পাস দে!" (pass it), one beside you calls "এইদিকে!" (over here) when you are under pressure, and in range of goal you are told "শুট কর!" (shoot). A goal gets "গোওওল!" and a cheer, a save gets its own call, and a shot off the frame or the end wall gets a street jeer. **Bangla voices** in settings switches between Off, Clean (no swearing) and Street.

**On a phone** the browser only lets a page speak after it has spoken once during a touch. The game does that silently on the first touch, and if the phone still refuses a shout it is said on the next button press, after which all shouts are heard. An iPhone has no Bangla voice, so it uses its Hindi one. Inside the Messenger or Facebook app on Android there is no speech voice at all: open the link in Chrome, or add recorded clips as described below. The phone's media volume must be up.

The voice is the device's own speech voice: a Bangla one if the device has it, otherwise a Hindi voice reading the same words, otherwise the default voice. Most Android phones have a Bangla voice; many computers do not, and there the lines sound less natural. Recorded shouts sound best. Put clips in `assets/voice/` and rebuild, and each replaces the speech voice for its line: `pass`, `here`, `shoot`, `goal`, `cheer`, `conceded`, `miss`, `clean`, `saved` and `keeper`, as `.mp3`, `.ogg`, `.m4a` or `.wav`. Add a number for more than one take, as in `pass2.mp3`.

## Movement and scenery

Each player has a weighted 3D mesh with a skeleton, clothing, a face texture and separate joints for the feet and hands. Running uses distance travelled to advance the stride. Foot placement uses leg length and the knee angle to keep the support foot stable through a step. Shoulder rotation, head movement and weight shifts blend into the turn and kick. A shot has a short wind-up, a strike and a follow-through. Players step behind a falling ball to make room for a volley.

The simulation advances at 120 fixed steps per second. Dribbling uses separate touches that carry the ball on the player's heading. A defender in front can take it or interrupt the approach to a shot. The visible wet patches align with the areas that slow the ball. Photographs form the distant backdrop. In front of them the scenery is solid geometry: onlookers who jump when a goal goes in, a tea stall, a rickshaw, awnings, balconies and lamps in Old Dhaka, and boats, palms, a hut and drying nets on the riverbank. The neighbourhood field is grass, worn to earth in the goal mouths and the centre circle. It has no puddles, and the ball rolls and bounces as on dry ground in Old Dhaka; feet throw up bits of grass instead of dust. The goals are lashed bamboo. The players, ball, shadows, nets, puddles, dust and mud are rendered during play.

In the Real look Old Dhaka is a modelled lane, drawn in code in `lane.mjs` like the field: shop-houses with rooms, balconies and shutters, a yard with a tree and a mosque beyond it, drains, cables, washing and lit windows at night. Washing, bunting, weeds, leaves, blown scraps and the shade of the trees move with one gust, the same as on the field. The puddles are where they were. The Painted look keeps the older street in `streets.mjs`. `lane-sheet.mjs` takes its pictures and measurements.

The riverbank is modelled the same way in `bank.mjs`: cracked earth with wet patches that mirror the evening sky, a river drawn as one sheet of water, a jetty and boats, a tea stall under a rain tree, huts, palms, kash grass and a village on the far bank. By night lamps on bamboo poles light the pitch. The shade of palms and trees lies on the sand, and one gust, the one that carries a high ball, moves it together with the grass, leaves, bunting, nets, sails, kites and water. Its grass comes from `meadow.mjs`, which it shares with the neighbourhood field. The Painted look keeps the older riverbank. `bank-sheet.mjs` takes its pictures and measurements.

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
| match.mjs | Team names, movement, touches, shooting, goalkeepers, lob passes, volleys, headers, bicycle kicks and AI |
| net.mjs | Online snapshots, guest smoothing and the connection |
| voice.mjs | Bangla shouts: the lines, the speech voice and optional recorded clips |
| server.mjs | Room server for online matches |
| scenery.mjs | Onlookers, stalls, rickshaw, boats, palms and other solid scenery |
| physics.mjs | Pitch dimensions, rolling resistance, gravity and collisions |
| field.mjs | The neighbourhood field: grass, chalk lines, painted walls, trees, club, school, houses and road |
| goals.mjs | Bamboo goal frames and animated netting |
| ground.mjs | Surface wear, water reflections, dust, footprints and mud spray |
| celebrate.mjs | The goal celebrations: their names and how long each lasts |
| lang.mjs | English and Bangla: the word list, Bengali digits, player names in Bangla |
| player.mjs | Gait, foot placement, body rotation and shot animation |
| body.mjs | The players: body, face, hair, clothes and skeleton, shared by both looks |
| body-sheet.mjs | Pictures and measurements of the players (`snapshots/body-*.jpg`). Build its page first: `node build.mjs --test --out=test-d.html` |
| athlete.mjs | The players in the Real look |
| streets.mjs | Shops, signs, trees, rickshaws, boats and goals |
| art.mjs | Ground textures, ball panels and mesh helpers |
| view.mjs | The Street, Follow and Wide cameras, lighting and player selection |
| camera.mjs | The Live camera |
| camera-sheet.mjs | Pictures of the Live camera in `snapshots/camera-*.jpg`, and measurements: is the ball and player always in clear view, how smoothly it moves |
| main.mjs | Input, settings, pause, scoreboard and match flow |
| index.html and ui.css | Menus, icons and responsive layout |
| menu.mjs | Title lettering and the sounds of the match: short recordings from `assets/sounds/`, with a synthesized version of each as a spare |
| photos.mjs and assets/ | Title image, face atlas, street, end wall, asphalt and riverbank |
| art-direction.txt | Image generation prompts |
| verify.mjs | Match simulation tests |
| online-test.mjs and loadtest.mjs | Two-browser online match and server load check |
| icon.mjs and assets/app/ | Draws the home-screen icon; the icons and app details served beside the page |
| keeper-test.mjs | The player's goalkeeper: throw, put down and long kick on a computer and a phone |
| celebrate-test.mjs | Celebration buttons on a computer, a controller and three phone screens, and the held lob. Build its page first: `node build.mjs --test --out=test-b.html` |
| lang-test.mjs | The language switch, and every screen in Bangla on five screen sizes: no English left, nothing cut off. Build its page first: `node build.mjs --test --out=test-c.html` |
| pitch-test.mjs | The three pitches: the arrows, the saved choice, a match on the field by day and night, and the pitch an online guest gets. Build its page first: `node build.mjs --test --out=test-e.html` |
| zoom-test.mjs | Phone: double taps never zoom the page, fast taps still press buttons, no overlapping title buttons |
| live-test.mjs | Live player count: the server's tally, the title screen, the Online menu, a player leaving, a stopped server |
| install-test.mjs | The Install button on Android, iPhone and in-app browsers, and the rotate hint |
| voice-test.mjs | Voices against stand-in phone speech engines, and the random names |
| controls-test.mjs | Changing keys, the slide tackle in the browser, and every phone layout on three screen sizes |
| trail.mjs | The bright trail and flash of a perfect shot |
| perfect-sheet.mjs | Pictures of the 4 v 4 title screen and kick-off, the power bar and the perfect shot (`snapshots/four-*.jpg`, `snapshots/perfect-*.jpg`). Build its page first: `node build.mjs --test --out=test-d.html` |
| slide-sheet.mjs | Renders the slide tackle frame by frame for checking the animation |
| finish-sheet.mjs | Film strips of the bicycle kick, header, volley, first-time shot, ball roll and body feint under the real rules (`snapshots/finish-*.jpg`). Build its page first: `node build.mjs --test --out=test-c.html` |
| sound-sheet.mjs | Plays every sound of the match into a file, or with `--synth` the spare versions (`snapshots/sounds.wav`) and checks that none is silent, too loud or left running |
| sound-cut.mjs | Cuts the sounds in `assets/sounds/` out of the full recordings. All of them are public domain (CC0); `assets/sounds/CREDITS.md` lists where each one comes from |
| move-sheet.mjs | Renders the goalkeeper's saves, shots, passes, runs, turns and receiving frame by frame (`snapshots/move-*.jpg`), and measures standing time, goals and joint speeds. Build its page first: `node build.mjs --test --out=test-d.html` |

The reference photos guided the settings. The game uses original movement code and procedurally built 3D models. It includes no player likenesses or animation files from commercial football games. The built-in image generation tool created the title art and five other photographic textures. The faces are fictional. The animation is procedural. Three.js and Fontsource-provided font licenses appear at the end of the built HTML.

## Two looks: Real and Painted

Settings and the pause menu have a **Look** row. **Real** has soft natural light on fully modelled 3D pitches and players. **Painted** comes from Bangladesh's rickshaw art and hand-painted cinema banners: flat saturated colour in two or three tones, dark warm outlines, peacocks, lotuses, sunbursts and borders. The choice is saved in the browser and applied at once, also in the middle of a match. It changes only what is seen on this screen. In an online match each player sees his own choice.

- **What a new player gets** is `DEFAULT_LOOK` at the top of `look.mjs`: 0 is Real, 1 is Painted. Automated browsers always start in Real. Real is the default.
- **How it works:** `view.mjs` sets `look.painted` before it builds a street, and everything that is built reads it. A change builds the street again around the same match and leaves the camera where it is.
- **Players** keep every bone length and joint of the Real look, so all animations and every touch of the ball are the same. Only the body around the bones is different.
- **New code for the Painted look** uses its own random numbers (`dice` in `look.mjs`) and never `random` of `art.mjs` while the Real look is being built. Otherwise the Real pictures change.

| File | What it holds |
| --- | --- |
| look.mjs | The default, the state, the tones of light, the outlines and the colour mixing |
| figures.mjs | The players in the Painted look, and the crowd |
| murals.mjs | The street, end walls and riverbank, the grounds, leaves, rickshaw plates and all ornaments, drawn in code |
| assets/painted-*.webp | Title pictures: one of the players and one background for each pitch, drawn from the game by `node look-sheet.mjs cover` |
| look-sheet.mjs | Saves Real and Painted side by side in `snapshots/look-*.jpg`. `perf` compares frame times, `switch` measures a change of look, `same --against=older-page.html` compares the Real look with an older build dot by dot. Build its page first: `node build.mjs --test --out=test-e.html` |

## Day and night

The sun or moon button at the top right, on the title screen and in a match, fades between day and night in about a second. **Time** in Match settings does the same. The choice is saved in the browser. Until you make one, the game follows your clock: night from 18:00 to 05:00, otherwise day. It changes only what you see, so in an online match each player has their own. Automatic tests start by day.

By day a low sun throws long shadows, leaves shade the edges of the pitch, and there are kites and birds. By night Old Dhaka is lit by tube lights on bamboo poles, a string of bulbs, the street lamps, the shops and the windows, and a rickshaw passes the end of the side street now and then. The riverbank has two pole lights, hurricane lamps, a moon over the water and fireflies. The neighbourhood field has bulbs on bamboo poles, a lamp at the tea stall, lit windows, street lamps, and moths and fireflies near the trees; a rickshaw passes on the road and children run along the far side. The crowd watches the ball and throws paper and marigold petals at a goal.

| File | What to change |
| --- | --- |
| sky.mjs | Where the lamps are, colours and strength of the light by day and night, sky, glows, insects, birds, contact shadows and confetti |
| life.mjs | The crowd's movements, and cloth, flags and leaves in the wind |
| scene-sheet.mjs | Saves pictures of the three pitches by day and night in `snapshots/scene-*.jpg` and measures frame times. `cams`, `corners` and `strip` show the four cameras, the corners and goals, and six seconds of play; `cover --venue=2` draws the field's title pictures into `assets/`. Build its page first: `node build.mjs --test --out=test-e.html` |

One number, `night`, from 0 to 1, drives every change. There are three real lights and only one casts shadows; pools of light on the ground are painted into a light map, and glows are small squares that face the camera, drawn together.
