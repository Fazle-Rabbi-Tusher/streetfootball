# Goli Football

A single-player 3D street football game set in Bangladesh. Choose Old Dhaka (পুরান ঢাকা) or the riverbank (নদীর পাড়) with the arrows at the bottom of the title screen. The gear opens match length, difficulty and camera settings. A match lasts 1, 3 or 5 minutes of active play. Goal celebrations and restarts pause the clock.

## Play

Open **Goli Football.html** in a WebGL 2 browser such as Chrome or Edge. The file includes all runtime code, art and fonts. You can play offline.

You control Shobuj, the green team. Attack the goal on the right. Follow the yellow triangle and ring. The bar under the player's name shows remaining stamina. The ball rebounds from the edges. There are no throw-ins or offsides.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move and aim | WASD or arrow keys | Left stick |
| Sprint | Shift | RT |
| Keep the ball close | C | LT |
| Pass or switch defender | J | A |
| Shoot or tackle | K or Space | B |
| Feint | L | X |
| Lob pass | U | Y |
| Flick up | I | RB |
| Volley during a lob or flick | K or V | B |
| Ball roll | O | LB |
| Change camera | B | Pause menu |
| Pause | Esc or P | Start |

**Camera.** Street follows the ball at a low angle and pulls back on aerial passes. Follow gives you a higher view. Wide shows more teammates. Change views in settings or the pause menu, or press B during a match. Your browser may remember your choice.

Hold the shot button, aim up or down, then release. Use short taps for quick finishes. Aim toward a teammate and press pass to switch to the receiver. Use a feint just before a defender reaches the ball. When defending, switch to a player ahead of the attacker and time a tackle as the ball comes within reach.

**Try a volley at kickoff.** Press I to flick up the ball and tap K while it is airborne. Your player will try to hit it as it drops. For a teammate's volley, aim at the teammate and press U to lob the ball. Tap K before it comes down and aim up or down to pick a side of the goal. The broken yellow ring predicts the landing spot.

**Beat a defender.** Hold Shift for a longer touch into space, or C for short touches. The ball stays with you when you stop or turn, and your body shields it from a defender behind you. Use O to roll it sideways, or L to feint and burst past a challenge. In wet patches the ball loses speed and bounce. A glancing shot can hit a post or the crossbar and come back into play. The whole ball must cross the line for a goal.

On a touchscreen, use the left stick and the right-side buttons. Tap Flick or Lob followed by Shoot for a volley. Landscape orientation shows more of the pitch. Gamepad labels use the standard Xbox layout. In the main menu, A begins a match, Y displays controls and the directional pad changes pitch. Controller support depends on the browser and device.

## Movement and scenery

Each player has a weighted 3D mesh with a skeleton, clothing, a face texture and separate joints for the feet and hands. Running uses distance travelled to advance the stride. Foot placement uses leg length and the knee angle to keep the support foot stable through a step. Shoulder rotation, head movement and weight shifts blend into the turn and kick. A shot has a short wind-up, a strike and a follow-through. Players step behind a falling ball to make room for a volley.

The simulation advances at 120 fixed steps per second. Dribbling uses separate touches that carry the ball on the player's heading. A defender in front can take it or interrupt the approach to a shot. The visible wet patches align with the areas that slow the ball. Static photographic materials show spectators, buildings, boats and trees. The players, ball, shadows, nets, puddles, dust and mud are rendered during play.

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
| match.mjs | Team names, movement, touches, lob passes, volleys and AI |
| physics.mjs | Pitch dimensions, rolling resistance, gravity and collisions |
| goals.mjs | Goal frames and animated netting |
| ground.mjs | Surface wear, water reflections, dust, footprints and mud spray |
| player.mjs | Gait, foot placement, body rotation and shot animation |
| athlete.mjs | Skinned geometry, skeleton, face mapping, clothing and team colours |
| streets.mjs | Shops, signs, trees, rickshaws, boats and goals |
| art.mjs | Ground textures, ball panels and mesh helpers |
| view.mjs | Camera tracking, lighting and player selection |
| main.mjs | Input, settings, pause, scoreboard and match flow |
| index.html and ui.css | Menus, icons and responsive layout |
| menu.mjs | Title lettering and synthesized audio |
| photos.mjs and assets/ | Title image, face atlas, street, end wall, asphalt and riverbank |
| art-direction.txt | Image generation prompts |
| verify.mjs | Match simulation tests |

The reference photos guided the settings. The game uses original movement code and procedurally built 3D models. It includes no player likenesses or animation files from commercial football games. The built-in image generation tool created the title art and five other photographic textures. The faces are fictional. The animation is procedural. Three.js and Fontsource-provided font licenses appear at the end of the built HTML.
