# Please Drink Again: prototype

Milestones 1 to 4: the open, the loop, the pressure, the run and the rewards. You lever a crown cap off a cold bottle, it pops onto the desk, you flip it to read what you won (usually nothing), the bottle gets drunk and tossed in the crate for a 5 cent deposit, and the next one comes up. Six bottles to a pack. Every bottle adds caffeine, and the faster your heart goes, the harder it is to keep the opener on the cap. And everything you drink ends up in your bladder: how many bottles can you get through before you have to run to the bathroom?

## Run it

You need [Node.js](https://nodejs.org) (any recent version). From this `game` folder:

```
npm start
```

This opens the game in your browser at http://localhost:5173. You can also double-click `start.bat`. Stop it with Ctrl+C in the window.

Opening `index.html` directly from disk will not work, because browsers block loading the sounds and images that way.

## Play

### The opening

- The first time you play, the game opens close on the magazine ad on the desk: WIN A FIGHTER JET! 7,000,000 POINTS. JUST DRINK. Click the **CLICK TO ENTER** coupon (or anywhere, or press Space). The click also turns the sound on, which browsers only allow after a click.
- The view pulls back to the desk, a six-pack lands and the first bottle comes up into your hand. Its cap is always PLEASE DRINK AGAIN, and when you read it the game's title stamps on screen.
- The HUD builds up as you go: the jet panel appears with your first points, cash with your first deposit, the letter strip with your first letter or prize. The heart monitor and bladder gauge already wait until they're needed.
- The pack panel (bottom right) only slides up when the pack changes: a new pack lands, a bonus bottle is added, or you're on the last bottle.
- Coming back later (with saved points or prizes) skips the opening and shows a WELCOME BACK banner with your points and the next mail-in prize. **Play the opening again** in Debug (or `?intro=1` at the end of the address) shows it again.

### Each bottle

- You hold the bottle up in your left hand. Move the opener to the front-right edge of the cap. It snaps on and a glint appears.
- Swing the opener across the bottle and it dings the glass (higher on the neck, duller when full).
- Hold the mouse button and drag up to lift the handle. Let go early and the cap springs back.
- After the pop you set the bottle down on the desk, and the cursor turns into a grab hand. Grab the cap to flip it and read it. Click again to put it down.
- Then the bottle is drunk (about a second, with a glug), the empty is tossed into the crate for the deposit, and the next bottle comes up into your hand. After the last bottle of a pack, a new six-pack lands.
- HUD: cash and deposit ticks (top left), the bladder gauge with your bottle count and best run (left), grand prize jet points (top right), bottles left in the pack (bottom right), heart rate (bottom left, only once it gets unhealthy), and a starburst for wins and fine print (top center).

### The pressure (milestone 3)

- **Caffeine and heart rate.** Each bottle you finish adds caffeine, which wears off over time. From 125 BPM a heart monitor sticker pops up in the bottom left with the BPM and an ECG trace (yellow, then red from 140). It goes away again once you calm down. Some caps only turn up when your heart rate is 135 or higher.
- **Jitters.** Once the caffeine builds up, both hands shake: the opener and the bottle. It is an uneven tremor with sudden jerks, and past about 150 BPM it keeps getting worse, with faster, bigger and more frequent jerks. The shake is mostly for laughs: it looks big, but only a part of it (**Shake difficulty**, 0.3) actually gets in your way. Now and then the opener misses the cap and knocks it with a clink (hold the button and it keeps trying), jerks while levering scrape along the cap edge, and jerks over the glass rap the bottle. Even at 200 BPM only about one lever in eight slips.
- **Racing heart.** From 120 BPM you start to hear your heartbeat, barely at first, one thump on every spike of the ECG, building up to 175 BPM. The rest of the room gets a little muffled and ducks slightly on every beat.
- **Getting full.** Every bottle fills you up a bit more (it wears off slowly, halving every 4 minutes). After about six bottles in your belly the burp after drinking gets more likely with each extra bottle, and burps start slipping out at random, rocking your hands and the camera.
- **Slips.** While you lever, your hand drifts along the cap edge. Drift too far and the opener slips off with a clank, and the bottle gets shaken. The harder you pull, the faster you drift.
- **Shaken bottles.** A shaken bottle trembles and shows a **SHAKEN!** tag with a bar that empties as it settles. Open it before it settles and it foams over (the froth runs down the neck): you lose a lot of the drink, the cap gets soaked in syrup, and the prize is ruined. Wait a few seconds until it says **SETTLED** and it opens normally.
- **Stats card.** After the last bottle of a pack a small card slides in at the right with bottles opened, slips and foam-overs (this pack and the session), average time per open, total session time and your heart rate. The next pack lands straight away and the card slides out after a few seconds. To get the big card that stops the game until you click **Next six-pack** (or press Enter or Space), tick **Stats card pauses at end of pack** in Pressure.

### The run (milestone 4, part 1)

- **Bladder.** Every bottle you finish fills about 6% of your bladder (about 17 bottles to bursting). The gauge stays hidden until you are a third full, then slides in with a FILLING UP… banner. It doesn't land at once: the striped part of the gauge is what you have drunk that hasn't got there yet, so it keeps filling after you stop (caffeine speeds it up).
- **Gotta go.** From 50% your leg starts bouncing and the view jiggles. From 80% the gauge turns red, you squirm in your chair and the **RUN!** button flashes.
- **Run for it.** Press **R** (or click **RUN!**) whenever you like once the gauge is showing. You run down the hall (faster if you left it too late), the door slams, there is some relief and a flush, and you get the run card: bottles this run, how full you held it to, best run, slips, foam-overs, peak heart rate and time. **Back to the desk** starts a new run with an empty bladder, a bit less caffeine and a lot less fullness.
- **Push your luck.** The more you drink before you go, the better your score, but if the gauge hits 100% you make a dash for it anyway, and that run is stamped **TOO LATE** and doesn't count for your record. Hold it past 90% and run in time for an **IRON BLADDER!** stamp.
- **Best run** is saved in the browser (it is still there next time you open the game in the same browser).
- **The dash.** You stand up and the view whips sideways toward the door with motion blur, then back to the desk when you return. Untick **Bladder run on** (Bladder run folder) to play without the bladder at all.

### Rewards (milestone 4, part 2)

- **Points on every cap.** Every cap you read pays 10-40 jet points, losers included (not foam-overs). Three things raise it, shown in the yellow pop-up by the jet panel:
  - **Streak**: clean opens in a row (no slip, no foam-over), +25% each, up to ×8.
  - **Heart**: above 120 BPM, up to +100% at 200 BPM.
  - **Squirm**: a bladder above 50% full, up to +100% at bursting.
- **Mail-in prizes.** The jet panel shows the next prize in the catalog and the bar fills toward it: STICKER at 250 points, KEYCHAIN at 600, TRUCKER HAT, T-SHIRT, SUNGLASSES, ... up to the FIGHTER JET at 7,000,000. Passing a mark wins it.
- **FIGHTER JET letters.** About one cap in eleven is a letter. The strip under the jet panel lights up the letters you have (T and E are needed twice, and J is very rare). Spell the whole thing for 50,000 points and a FIGHTER JET POSTER, then the letters reset.
- **More wins.** New caps: 10 and 25 cents, a rare dollar, 250, 1,000 and 5,000 points. Together with the letters, about one cap in four is a win of some kind, and PLEASE DRINK AGAIN is still the most common cap.
- **Prize board.** Press **P** or click **PRIZES** under the letter strip to see everything you have won, your letters and how far it is to the next mail-in prize. Physical prizes from caps (sock, llama, ice machine, submarine) go on it too.
- **Saved.** Cash, points, prizes and letters are kept in the browser between visits. **Reset saved progress** in Debug starts over.

### The cap jar and shooting rounds

- **Losing caps go in the cap jar.** Click a loser and it flies over into the green **CAP JAR** sticker on the right (it shows up with your first loser). Winning caps still go on the desk.
- **A full jar (6 caps) is a shooting round.** It starts once the next bottle is in your hand. The bottle steps aside and the view pushes in on the room, sharp, with no blur. The corner stickers get out of the way.
- **Throwing.** A crosshair follows your mouse and drifts a little. Caffeine shakes make it wobble much more. **Hold the button to steady your hand**: the crosshair tightens and a ring closes in. Hold too long and your arm tires: it turns red and shakes worse. **Let go to throw.** A quick click throws straight away, steadied or not.
- **Aiming.** Whatever the crosshair is over glows softly, and its name and points show under the crosshair. Hits are judged against the thing's own outline, not a box around it.
- **Things break.** The things in the room are cut-outs standing in an empty room, each with an intact and a destroyed picture. A hit breaks it:
  - the neon sign sputters and goes dark
  - the TV cracks and shows static (and hisses static until the round ends)
  - the blow-up chair is punctured and slowly sags
  - bottles and the mug shatter
  - the lamp, the trophy and the globe get dented and rock on their bases
  - the boomboxes jump and fall apart, the jet poster gets a hole and swings
  - A thing that is already broken can be hit again for a tenth of its points.
  - What you broke stays broken while you go back to drinking (you can see it in the blurred room). Everything is whole again when the next round starts.
- **Parts of the room itself** (the fridge, the crates, the dresser, the nightstand, the window, the wall posters, the bed) can be hit too. They don't break; the picture jiggles.
- **Sounds.** Each thing plays the impact sounds that suit what it's made of, a random one of the numbered files each time. A throw is a finger flick and a whoosh; a miss clatters away.
- **Scoring.**
  - Every hit in a row raises a combo multiplier (×1.5, ×2, ×2.5, ...); a miss resets it.
  - Hitting something new this round pays a 25-point bonus, and the first hit ever on a thing pays 100.
  - Points land straight in your jet points.
- **The fly.** Most rounds a fly buzzes in, wanders the room, lands now and then, and leaves after a few seconds. Swat it for 300 points (times your combo).
- **The round card** shows your score, hits, best combo, things hit and broken, whether you got the fly, your best round, and how many kinds of thing in the room you've ever hit. It can stamp it **PERFECT!**, **NEW RECORD!**, **SHARPSHOOTER!** or **NOT EVEN CLOSE**.
- What each thing is worth, what it says, its sounds and how it reacts are in `config/targets.json` (notes at the top of the file). Where each thing stands is in `config/room.json`, which you edit in the game (see **The room** below).
- The old throw-on-the-spot cap fling is still there, off by default: **Throw each loser right away** in **Cap fling (old)**.

## The room: art, layout and sounds

The room is the empty-room picture with a cut-out sprite on top for everything you can break. While you open bottles it is blurred in the engine; in a round it is fully sharp.

### Move things around (no code)

Press **Tab**, open **Room layout (the things you can hit)** and tick **Edit the room layout**. The game steps aside and you see the whole room, sharp.

- **Click** a thing to pick it, **drag** to move it, **mouse wheel** to scale it (hold Shift for small steps). The red cross is where it stands.
- **Arrow keys** nudge it (Shift = bigger steps). **[** and **]** move it a layer back or forward. **F** flips it. **D** duplicates it. **Delete** removes it.
- **B** shows its destroyed picture. If that picture sits a little off, **Alt + arrow keys** line it up (this is shared by every copy of that thing).
- **H** shows the hit shapes (also a checkbox, which works during a round too). **Z** shows the room framed as in a round. **O** lays the old room picture on top to line things up against (there is a slider for how much).
- **Thing to add** + **Add it** puts a new copy in the middle. **Break everything** and **Repair everything** let you check all the destroyed pictures at once.
- **Ctrl+S** or **Save layout** writes `config/room.json` (the previous one is kept as `room.backup.json`). **Esc** leaves. On the hosted version, Save downloads `room.json` instead: put it in `config/`.

### Bring in new art

The game does not load your source art directly. `tools/import-art.html` makes game-ready copies:

1. Run the game (`npm start`), then open http://localhost:5173/tools/import-art.html and click **Import everything**.
2. It reads `room-plate-empty_upscale.webp` from the project folder (the one above `game`) and writes a 3840-pixel-wide copy to `assets/img/room-empty.webp`.
3. It reads every PNG in the project's `targets` folder (left half intact, right half destroyed), finds the gap between the two, trims the empty space, scales both by the same amount and writes them to `assets/img/targets` with their hit shapes in `sprites.json`. Each card on the page shows the result with the hit shape (yellow), where it stands (red cross) and its base (green).
4. Reload the game. A new sheet also needs an entry under `kinds` in `config/targets.json` (points, sounds...), and a place in the room: **Thing to add** in the layout editor.

Settings at the top of the page's script: the file names, the sprite size, and per sheet whether it hangs on the wall (`mount: 'wall'`, as the neon sign and the poster do) or is clear glass (`glass: true`, as the bottle is: the plain backdrop it was painted on is made see-through).

### Impact sounds

The files in `assets/audio/impacts` are named by role (`glass_01`...`glass_06`, `metal_01`...). Every role has a folder on the **Sound** page with a volume, and each file a **use** checkbox and a **▶** button. To add a variation, put the file in that folder with the next number and raise the count for that role near the top of `js/tuning.js`. Two of the glass files (`glass_02`, `glass_06`) start switched off because they sound dull and crunchy; tick **use** to bring them back. Breaking glass also gets a synthesized tinkle (**Glass shards** on the Sound page). `whoosh_hit` is loaded but nothing uses it yet: add it to a thing's `sounds` in `config/targets.json` if you want it.

## Tune it (no code)

Press **Tab** (or `` ` ``) for the tuning panel. Every change is live.

- **Open feel**: lever resistance, resistance build-up, pop threshold, opener weight, strain tremor, cap bend, let-go wobble, hook tolerance, launch force, spin, shake, slowdown, opener kick, the opener's resting angle, roll and handle direction, read distance, how long you hold the opened bottle and how fast you set it down, bottle slide time, and **Fizz VFX amount** (foam burst, spray and foam head on the pop).
- **Backdrop & camera**: blur amount, where the blur starts and where it reaches full strength, backdrop brightness, dimming while reading, camera framing, where the held bottle sits, and the **set-down area** (the left-hand patch of desk where the opened bottle lands at a random spot).
- **Loop**: drink time, how far the bottle tips toward you, toss-into-crate time, bottles per pack, deposit per empty. **Cap print flaws** and **Cap print contrast** are in Open feel (they apply to caps made after the change).
- **Light & bottle**: exposure, window key light, cool rim light, fill, reflections, cherry glow, condensation, glass highlights, contact shadow, red light on the desk.
- **Sound**: master volume, pop variety (every open plays a different pop file, cycling through all of them, with its own pitch and tone, and sometimes a second pop layered on), and how often a longer "open" file replaces the pop (off by default). **Burp chance after drinking** sets how often a finished bottle gets a burp (0.3 = about one in three). One folder per role, each with a volume, pitch variation, and every file with a **use** checkbox and a **▶** play button. **Opening sequence**: as you lever near the end, the seal breaks and gas hisses out ("Gas hisses out at" in Open feel), then the pop follows a moment later ("Gas hiss lead before pop"). "Pop: punch/density" makes every pop hit harder. The synth sounds (pop punch, gas escaping, creak, hook click, flip, lose, win, slip) have their own folders. **Pop punch** is a low thump and click layered under every pop to make it hit harder; turn its volume up or down there.

- **Pressure**: **Caffeine per bottle**, **Caffeine half-life** (seconds for the caffeine to halve, so lower means it wears off faster), **Jitter strength**, **Slip tolerance** (how far your hand can drift along the cap edge before it slips, in cm), **Settle time** (seconds for a shaken bottle to settle), **Jitter jerkiness** (how many sudden jerks ride on the tremor), **Shake difficulty** (how much of the shake gets in your way: 0 = pure comedy, 1 = all of it), **Heart monitor shows from** (BPM), **Stats card pauses at end of pack**, **Full after** (bottles) and **Fullness half-life**, and **Hook grip** (how much shake between your hands the opener tolerates before it misses the cap). In **Sound**: **Extra burp chance per bottle past full**, **Random burps per minute per bottle past full**, **Heartbeat sound starts at** / **full at** (BPM), **Racing heart muffles the room**, **Room ducks on each heartbeat**, and a **Heartbeat** folder with the four heartbeat files (each is cut into single beats when the game loads).

- **Cap jar & shooting rounds**:
  - **Cap jar on**, **Caps per jar** (also the number of throws in a round)
  - framing: **Push in on the room** and where it pushes in to
  - aiming: **Crosshair drift when sober**, **Hold to steady**, **How steady a full hold gets**, **Arm tires after**, **Next cap in hand after**
  - scoring: the **Combo** multiplier and where it stops growing, **Bonus: new thing this round**
  - the fly: its chance, points, how long it stays and its speed
  - test buttons: **Fill the jar** and **Shooting round now**
- **Room layout (the things you can hit)**: the layout editor (see **The room** above), **Show hit shapes**, **Shadow strength** (the soft shadows under the things) and **Repair everything at the start of each round**.
- **Cap fling (old)**: **Throw each loser right away**, **Drag needed to aim** and **Shaky crosshair** (also how much the shakes move the round crosshair).
- **Bladder run**: **Bladder per bottle** (0.06 = about 17 bottles to bursting), **How fast it gets there**, **Gauge appears once this full**, **Leg starts bouncing at**, **Urgent (squirming) at**, and **Leg bounce amount**. In **Sound**, the **Flush** and **Relief** folders hold the bathroom files, and **Footsteps** and **Squirming** are synths.

- **Debug**: **Next cap** lets you pick any prize to test it (it reprints the cap in your hand if you have not started levering). **Reload prizes.json** picks up edits to the prize table without restarting. **Give 100,000 jet points** to see the bar move. **+ Caffeine** and **Calm down** push your heart rate up or reset it, **+ Fullness** makes you six bottles fuller (for the burps), **Shake the bottle in hand** tests the foam-over, and **Finish this pack after the next bottle** gets you to the stats card quickly. **Play the opening again** reloads into the magazine-ad opening. **+ Bladder**, **Bladder to 79%** / **99%**, **Run to the bathroom now** and **Reset best run** are for testing the run. **Show the prize board**, **Give every letter except J** and **Reset saved progress** are for the rewards.

Click **💾 Save as defaults** to write your settings to `config/tuning.json`. The previous file is kept as `config/tuning.backup.json`. **↺ Revert** reloads the saved defaults.

## Where things live

| What | File |
|---|---|
| Tuning defaults (feel, scene, sound choices) | `config/tuning.json` (code fallbacks in `js/tuning.js`) |
| Prize table (cap text, weights, fine print, awards) | `config/prizes.json`, with editing notes at the top of the file |
| What each thing in the room is worth, says and sounds like | `config/targets.json` |
| Where the things in the room stand | `config/room.json` (edit it in the game: Room layout) |
| The empty room, and the sprites with their hit shapes | `assets/img/room-empty.webp`, `assets/img/targets/` (written by `tools/import-art.html`) |
| Impact sounds for the rounds | `assets/audio/impacts/` (copied from `../audio/impacts`) |
| Cap text printing (5x7 dot font, print flaws, `{count}` placeholder) | `js/dotmatrix.js` |
| Sounds | `assets/audio/` (copied from `../audio`; the burps `burp_01`-`burp_09` are the MP3s from `../sfx/burp`, in the same order as that folder, `heart_01`-`heart_04` are the files from `../sfx/heart`, `flush_01`/`flush_02` are the two toilet flushes and `pee_01`/`pee_02` the other two files from `../sfx/flush`, `run_01` is from `../sfx/Running` and `door_01` from `../sfx/doorslam`) |
| Old room picture (only for lining things up in the layout editor), cap reference | `assets/img/` |

## The prize table

The numbers behind the rewards are at the top of `config/prizes.json`: `economy` (base points per cap and the streak, heart and squirm bonuses), `catalog` (the mail-in prizes and the points they need) and `letters` (the word to spell and its reward). A cap with `letter` is a letter cap, and `collect: true` puts a won prize on the prize board.


Each entry in `config/prizes.json` has the printed `lines`, a `size` (big or small) and a `weight`. A weight is relative: an entry with 300 comes up ten times as often as one with 30, and 0 means it never comes up at random. Optional fields: `finePrint` (HUD only), `win` (the prize name under YOU WON!), `award` (`cents`, `points` or `bottles`), `next` (the cap that always follows), `smudged`, and `onlyIf: "highHeartRate"` (only comes up when your heart rate is 135 BPM or higher). With the starter weights about 86% of caps are losers. If a line is too long for its size, the browser console says so and it prints smaller.

## Put it on GitHub Pages

1. Create a GitHub repository and upload the **contents of this `game` folder** to it (so `index.html` is at the top level).
2. In the repository on GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, choose `main` and `/ (root)`, then **Save**.
3. After a minute the game is at `https://<your-user>.github.io/<repo-name>/`.

Everything is static, so no server is needed there. On the hosted version, **Save as defaults** keeps your settings in that browser and downloads a `tuning.json`. Put that file in `config/` and upload it to make it the default for everyone.

## Tech notes

- Three.js 0.187 and lil-gui 0.21 are included in `vendor/`, so there is no build step and nothing is fetched from the internet.
- The bottle, cap and opener are built in code. The cap's metal top and liner are cropped from the reference sheet at runtime, and the text is printed onto the liner when each cap is made.
- The room is drawn as its own flat scene (picture, shadows, sprites). The blurred copy runs on the GPU and is redone only when something changes; the sharp one is redrawn every frame during a round.
