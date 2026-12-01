# Decima Regio Veterans

A pixel-art gallery shooter for mobile phones, played in landscape. Your fighter stands in the foreground, seen from behind; you move a crosshair over the whole screen, shoot the enemies in the background, dodge their shots and bring down buildings to find better weapons.

Play: https://boogs77.github.io/decima-regio-veterans/

It follows [Save Classic Arcade](https://github.com/Boogs77/salvate-classic-arcade) and [Save Classic Arcade 2](https://github.com/Boogs77/salvate-classic-arcade-2): plain HTML, canvas and JavaScript, no libraries. Texts in Italian and English.

## The game
- **Four fighters**, each with a different starting weapon: the Pro (assault rifle), the Ninja (shuriken), the Amateur in a tracksuit (double barrel) and the Warrior in a long black coat (twin pistols).
- **Five stages**, several of them real places near Venice; the stage name is always on screen:
  1. Casse di Colmata: the lagoon flats towards the beach, with reed huts and a wooden tower.
  2. Le Cave: a sand quarry ringed by woods.
  3. La Luna di Noas: a tournament night in the hills under the full moon.
  4. Forte Gazzera: the brick fort stays standing; shoot the street lights for points and bonuses.
  5. Il Baroski: a small two-storey building at night, with burning barrels.
- **Bonus weapons** drop from destroyed structures (and from the fort's street lights); shoot the crate to pick it up: M machine gun, P shotgun, L rocket launcher, C three more magazines.
- **"Lancia il caricatore!"**: instead of grenades you throw a whole magazine, which blows up at the crosshair. The call is shown on screen and spoken in both languages.
- Enemy shots fly towards the screen and can be shot down. A stage ends when the ENEMY gauge is empty.

## Controls
- Phone: touch where you want to shoot and hold to fire; the crosshair stays just above the finger and the fighter walks under it. **LANCIA IL CARICATORE** button in the sky (top right), R button or two quick sideways flicks = roll. Tap the score in the top-left corner to pause. On Android the game goes full screen at the first touch.
- Keyboard: arrows move, Z fire (the fighter stands still, only the crosshair moves), X throw a magazine, C roll (or double-tap left/right), P or Esc pause.

## Leaderboard
Online, on the same Firebase project as the two Save Classic Arcade games, collection `scores3`. The rules for the whole project (these three games and Pangrazzi: The Neighbor Game) are in `firestore.rules` and are published in the Firebase console (Firestore Database > Rules). Without network, scores are kept on each phone.

## Files
- `index.html`, `game.js`: page, scenes, controls and drawing.
- `engine.js`: the game rules, without drawing (tested headless).
- `characters.js`, `stages.js`: pixel sprites of the fighters, the five stages and their structures.
- `sound.js`: synthesized sounds and the spoken magazine call.
- `pixel-font.js`, `leaderboard.js`, `leaderboard-config.js`: font and online leaderboard.

## Tests
```
node tools/test.js   # sprites, stages, rules, a bot clears every stage
node tools/flow.js   # whole game with a fake page: menu, five stages, signature, leaderboard
python -m http.server   # then open http://localhost:8000/
```
