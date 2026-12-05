# Please Drink Again: prototype

Milestones 1 to 3: the open, the loop and the pressure. You lever a crown cap off a cold bottle, it pops onto the desk, you flip it to read what you won (usually nothing), the bottle gets drunk and tossed in the crate for a 5 cent deposit, and the next one comes up. Six bottles to a pack. Every bottle adds caffeine, and the faster your heart goes, the harder it is to keep the opener on the cap.

## Run it

You need [Node.js](https://nodejs.org) (any recent version). From this `game` folder:

```
npm start
```

This opens the game in your browser at http://localhost:5173. You can also double-click `start.bat`. Stop it with Ctrl+C in the window.

Opening `index.html` directly from disk will not work, because browsers block loading the sounds and images that way.

## Play

- You hold the bottle up in your left hand. Move the opener to the front-right edge of the cap. It snaps on and a glint appears.
- Swing the opener across the bottle and it dings the glass (higher on the neck, duller when full).
- Hold the mouse button and drag up to lift the handle. Let go early and the cap springs back.
- After the pop you set the bottle down on the desk, and the cursor turns into a grab hand. Grab the cap to flip it and read it. Click again to put it down.
- Then the bottle is drunk (about a second, with a glug), the empty is tossed into the crate for the deposit, and the next bottle comes up into your hand. After the last bottle of a pack, a new six-pack lands.
- HUD: cash and deposit ticks (top left), grand prize jet points (top right), bottles left in the pack (bottom right), heart rate (bottom left), and a starburst for wins and fine print (top center).

### The pressure (milestone 3)

- **Caffeine and heart rate.** Each bottle you finish adds caffeine, which wears off over time. The heart readout in the bottom left shows the BPM and an ECG trace: green when calm, yellow from 110, red from 140. Some caps only turn up when your heart rate is 135 or higher.
- **Jitters.** Once the caffeine builds up, both hands shake: the opener and the bottle. It is an uneven tremor with sudden jerks, and past about 150 BPM it keeps getting worse, with faster, bigger and more frequent jerks. When the shake between your hands is too big, the opener misses the cap and knocks it with a clink. Hold the button and it keeps trying until your hands line up. Jerks while levering knock the opener along the cap edge (with a scrape), and jerks over the glass rap the bottle.
- **Racing heart.** From 120 BPM you hear your heartbeat, one thump on every spike of the ECG, getting louder up to 170 BPM. The rest of the room gets muffled and ducks a little on every beat.
- **Slips.** While you lever, your hand drifts along the cap edge. Drift too far and the opener slips off with a clank, and the bottle gets shaken. The harder you pull, the faster you drift.
- **Shaken bottles.** A shaken bottle trembles and shows a **SHAKEN!** tag with a bar that empties as it settles. Open it before it settles and it foams over: you lose a lot of the drink, the cap gets soaked in syrup, and the prize is ruined. Wait a few seconds until it says **SETTLED** and it opens normally.
- **Stats card.** After the last bottle of a pack a card shows bottles opened, slips and foam-overs (this pack and the session), average time per open, total session time and your heart rate. Click **Next six-pack** (or press Enter or Space) to get the next pack.

## Tune it (no code)

Press **Tab** (or `` ` ``) for the tuning panel. Every change is live.

- **Open feel**: lever resistance, resistance build-up, pop threshold, opener weight, strain tremor, cap bend, let-go wobble, hook tolerance, launch force, spin, shake, slowdown, opener kick, the opener's resting angle, roll and handle direction, read distance, how long you hold the opened bottle and how fast you set it down, bottle slide time, and **Fizz VFX amount** (foam burst, spray and foam head on the pop).
- **Backdrop & camera**: blur amount, where the blur starts and where it reaches full strength, backdrop brightness, dimming while reading, camera framing, where the held bottle sits, and the **set-down area** (the left-hand patch of desk where the opened bottle lands at a random spot).
- **Loop**: drink time, how far the bottle tips toward you, toss-into-crate time, bottles per pack, deposit per empty. **Cap print flaws** and **Cap print contrast** are in Open feel (they apply to caps made after the change).
- **Light & bottle**: exposure, window key light, cool rim light, fill, reflections, cherry glow, condensation, glass highlights, contact shadow, red light on the desk.
- **Sound**: master volume, pop variety (every open plays a different pop file, cycling through all of them, with its own pitch and tone, and sometimes a second pop layered on), and how often a longer "open" file replaces the pop (off by default). **Burp chance after drinking** sets how often a finished bottle gets a burp (0.3 = about one in three). One folder per role, each with a volume, pitch variation, and every file with a **use** checkbox and a **▶** play button. **Opening sequence**: as you lever near the end, the seal breaks and gas hisses out ("Gas hisses out at" in Open feel), then the pop follows a moment later ("Gas hiss lead before pop"). "Pop: punch/density" makes every pop hit harder. The synth sounds (pop punch, gas escaping, creak, hook click, flip, lose, win, slip) have their own folders. **Pop punch** is a low thump and click layered under every pop to make it hit harder; turn its volume up or down there.

- **Pressure**: **Caffeine per bottle**, **Caffeine half-life** (seconds for the caffeine to halve, so lower means it wears off faster), **Jitter strength**, **Slip tolerance** (how far your hand can drift along the cap edge before it slips, in cm), **Settle time** (seconds for a shaken bottle to settle), **Jitter jerkiness** (how many sudden jerks ride on the tremor) and **Hook grip** (how much shake between your hands the opener tolerates before it misses the cap). In **Sound**: **Heartbeat sound starts at** / **full at** (BPM), **Racing heart muffles the room**, **Room ducks on each heartbeat**, and a **Heartbeat** folder with the four heartbeat files (each is cut into single beats when the game loads).

- **Debug**: **Next cap** lets you pick any prize to test it (it reprints the cap in your hand if you have not started levering). **Reload prizes.json** picks up edits to the prize table without restarting. **Give 100,000 jet points** to see the bar move. **+ Caffeine** and **Calm down** push your heart rate up or reset it, **Shake the bottle in hand** tests the foam-over, and **Finish this pack after the next bottle** gets you to the stats card quickly.

Click **💾 Save as defaults** to write your settings to `config/tuning.json`. The previous file is kept as `config/tuning.backup.json`. **↺ Revert** reloads the saved defaults.

## Where things live

| What | File |
|---|---|
| Tuning defaults (feel, scene, sound choices) | `config/tuning.json` (code fallbacks in `js/tuning.js`) |
| Prize table (cap text, weights, fine print, awards) | `config/prizes.json`, with editing notes at the top of the file |
| Cap text printing (5x7 dot font, print flaws, `{count}` placeholder) | `js/dotmatrix.js` |
| Sounds | `assets/audio/` (copied from `../audio`; the burps `burp_01`-`burp_09` are the MP3s from `../sfx/burp`, in the same order as that folder, and `heart_01`-`heart_04` are the files from `../sfx/heart`) |
| Room plate, cap reference | `assets/img/` |

## The prize table

Each entry in `config/prizes.json` has the printed `lines`, a `size` (big or small) and a `weight`. A weight is relative: an entry with 300 comes up ten times as often as one with 30, and 0 means it never comes up at random. Optional fields: `finePrint` (HUD only), `win` (the prize name under YOU WON!), `award` (`cents`, `points` or `bottles`), `next` (the cap that always follows), `smudged`, and `onlyIf: "highHeartRate"` (only comes up when your heart rate is 135 BPM or higher). With the starter weights about 86% of caps are losers. If a line is too long for its size, the browser console says so and it prints smaller.

## Put it on GitHub Pages

1. Create a GitHub repository and upload the **contents of this `game` folder** to it (so `index.html` is at the top level).
2. In the repository on GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, choose `main` and `/ (root)`, then **Save**.
3. After a minute the game is at `https://<your-user>.github.io/<repo-name>/`.

Everything is static, so no server is needed there. On the hosted version, **Save as defaults** keeps your settings in that browser and downloads a `tuning.json`. Put that file in `config/` and upload it to make it the default for everyone.

## Tech notes

- Three.js 0.187 and lil-gui 0.21 are included in `vendor/`, so there is no build step and nothing is fetched from the internet.
- The bottle, cap and opener are built in code. The cap's metal top and liner are cropped from the reference sheet at runtime, and the text is printed onto the liner when each cap is made.
- The backdrop blur runs on the GPU and is recomputed only when a blur slider changes.
