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
- The pack panel (bottom right) slides up when the pack changes (a new pack lands, a bonus bottle is added, you're on the last bottle) and stays up whenever you have a bottle to choose (see **Bottle types and the mixed six-pack**).
- Coming back later (with saved points or prizes) skips the opening and shows a WELCOME BACK banner with your points and the next mail-in prize. **Play the opening again** in Debug (or `?intro=1` at the end of the address) shows it again.

### Each bottle

- You hold the bottle up in your left hand. Move the opener to the front-right edge of the cap. It snaps on and a glint appears.
- Swing the opener across the bottle and it dings the glass (higher on the neck, duller when full).
- Hold the mouse button and drag up to lift the handle. Let go early and the cap springs back.
- After the pop you set the bottle down on the desk, and the cursor turns into a grab hand. Grab the cap to flip it and read it. Click again to put it down.
- Then the bottle is drunk (about a second, with a glug), the empty is tossed into the crate for the deposit, and the next bottle comes up into your hand. After the last bottle of a pack, a new six-pack lands.
- HUD: cash and deposit ticks (top left), the bladder gauge with your bottle count and best run (left), grand prize jet points (top right), bottles left in the pack (bottom right), heart rate (bottom left, only once it gets unhealthy), and a starburst for wins and fine print (top center).

### Bottle types and the mixed six-pack (step A)

- **Every pack is a mix.** The six-pack panel shows one card per bottle: a small bottle in its colour and size, the brand's wide flat label, and the brand name. A **NEW** badge marks a brand you have never opened.
- **You choose the order.** When the bottles left in the pack are not all the same, the panel stays up, bounces and says **PICK ONE**, and the hand stays empty until you click a bottle in the panel (or press its number, 1 to 6, counting left to right, top row first). While the panel is up with a bottle already in your hand, clicking another one marks it **NEXT**. When every bottle left is the same kind, the next one just comes up as before.
- **You have to finish the pack.** The next six-pack only lands once all six are opened.
- **Types unlock over time.** The first pack is all COLA-ISH. After that, at most one new type is added per pack, in this order: SMIDGE (the mini, pack 2), CARDIAC EVENT (the energy drink, pack 3), NAP TIME (caffeine-free, pack 4), TRUNK TEMP (the warm one, pack 5), JACKPOT GOLD (the golden bottle, pack 6, rare, never more than one in a pack), GRANDPA’S ORIGINAL (the rusty cap, pack 7), EZ TWIST (the twist-off, pack 8), REGRET ZERO (the diet one, pack 9). Packs are counted over every visit. Once anything is unlocked, every pack holds at least one bottle that is not cola. The standard cola stays the most common.
- **Brand names everywhere.** The panel, the hints, the pack card and the playtest log all use the brand name (`name` and `short` in `config/bottles.json`), not the type.
- **The first time a brand turns up** the NEW SIX-PACK banner names it with a one-line hint, and the same line shows while you hold it, until you have opened one.
- **The types.** All numbers are multiples of the standard bottle and live in `config/bottles.json`.

| Type | What it does | The catch |
|---|---|---|
| **COLA-ISH** (cola) | The standard bottle, unchanged. | |
| **SMIDGE** (mini) | Half the caffeine, fullness and bladder, drinks in 0.6 of the time. Pays the same points for the pop itself. | 2 cent deposit instead of 5, and it draws from the "fun size" prize table: small prizes in small print, no letters, no bonus bottles. |
| **CARDIAC EVENT** (energy, green) | Winning caps come up 25% more often. | Three times the caffeine: about +50 BPM from one bottle. |
| **NAP TIME** (decaf, blue) | Takes caffeine away: about 8 BPM down. | 1.6 times as filling (more burps), and winning caps come up 20% less often. |
| **JACKPOT GOLD** (golden) | Winning caps weigh four times as much: about 6 caps in 10 win instead of 1 in 4. | Your heart pounds while you hold it (+60 BPM, so the monitor is always up and the pop is always judged), the calm gap is 0.6 of the usual, and a sloppy pop voids a winning cap: it is stamped VOID, the banner says PRIZE LOST! and you only get the base points. |
| **REGRET ZERO** (diet, clear) | Nothing in it: a quarter as filling (far fewer burps) and it drinks in 0.7 of the time. | It goes straight through you: twice the bladder, about 12% a bottle instead of 6%. |

- **Bonus bottles** (YOU WON 1 MORE BOTTLE) are standard colas added to the pack.

### Bottles that open differently (step B)

Three more types. Their numbers are the standard bottle's except where the table says so; what changes is how you get the cap off. Which way a type opens is `rule` in `config/bottles.json` (`warm`, `rusty`, `twist`, or empty for the usual way), so any type can be given any of the three.

| Type | How it opens | What you get for it |
|---|---|---|
| **TRUNK TEMP** (warm) | Arrives already shaken, and the glass is dry: no condensation, no drips. Tap it until it settles (about 11 taps), wait it out (about 10 seconds, 2.5 times slower than a bottle you shook yourself), or open it anyway and take the foam-over. | Winning caps come up 50% more often. |
| **GRANDPA’S ORIGINAL** (rusty) | The cap is visibly rusted. It takes a longer pull (1.25 times), and the first lever only bends it, with a creak and RUSTED ON!. The cap stays bent. Let go, hook it again and lever a second time: that one opens it, and the clean pop timing is judged on that second lever only. | Three times the deposit: 15 cents. |
| **EZ TWIST** (twist-off) | The opener will not grip it: lever it and the opener skids off with a clink (WON’T GRIP!). Press on the cap and drag it to the right instead, three drags, letting go between them (dragging back to the left turns it back on). The cap turns and lifts as you go. | It is slow, but it is never judged: no shakes to beat, it cannot be a sloppy pop or a slip, and it keeps your streak going. No clean pop bonus either. |

- **The tell on the twist-off.** Besides its own label, it has a glass screw thread on the neck just under the cap, which no other bottle has. If you spot it you can drag to the right straight away and never skid: the opener only skids when you try to lever.
- **The first-time hint for EZ TWIST is deliberately coy** ("no opener needed. Probably."). After the first skid the hint under the bottle says what to do.
- **Bent, not broken.** While a rusty cap is bent the hint says "The cap is rusted on: lever it again". The opener will not hook it again until you let go of the mouse.
- **The playtest log** gains two rows: **Rusty caps bent before they opened** and **Opener skids on a twist-off**.

### Labels and how a bottle arrives

- **Label art comes as a kit per brand** (see "Bring in label art" below): a **front label** (close to square) on the body, its middle at 40% of the bottle's height with a strip of clear glass below it, wrapped over about 120 degrees at its own proportions; a small **neck label** on the neck, below where the opener works, kept to about 160 degrees of wrap so the whole name stays on the side you see; and a round **cap top** printed on top of the crown cap. The underside of the cap is untouched: that is still where the prize is printed. **A type with no kit keeps the tinted drink and a plain band.** All nine brands have their kit.
- **The promo sticker.** The round LOOK UNDER CAP badge, cut from the wide COLA-ISH label, is slapped slightly tilted over the top right corner of the front label on every bottle, as if added afterwards. It follows that corner, whatever the label's size (on a bottle with no kit it sits where the corner would be).
- **The front label always faces you**: in your hand, and on the desk after you set the bottle down.
- **Arrival.** A new bottle slides up into a whole-bottle view, so you see all of it and its front label, holds there a moment (0.7 s), then eases to the usual cap view. The first time a brand turns up it holds longer (2 s) and its name is shown beside it. **You never have to wait:** the cap can be hooked wherever it is, even while the bottle is still coming up, and pressing the mouse button anywhere brings the bottle straight to the cap view.
- **The hint bars keep off the labels.** The top of the front label and the sticker show at the bottom of the cap view, where the hint and the coaching line would be, so while a bottle with a front label is in your hand both bars sit at the bottom right instead, and a bar that would still cover a label fades out. Move the label down with the sliders, out of the cap view, and the bars go back to the middle. The banner at the top steps to the right when a bottle comes up underneath it.
- **The wide flat labels** (the first batch of art) are not put on the bottle: that format does not suit the bottle's shape or the cap view. They are used flat in the six-pack panel, and kept at full size in `assets/img/labels` (listed in `labels.json`) for the label album.
- **Try a type whose art has not arrived:** tuning panel > **Labels & arrival** > **Made-up kits** dresses every type that has no kit in a stand-in drawn from its name and colours (or open the game with `?kits=demo` on the end of the address). It is only for looking; nothing is saved.

### The pressure (milestone 3)

- **Caffeine and heart rate.** Each bottle you finish adds caffeine, which wears off over time. From 125 BPM a heart monitor sticker pops up in the bottom left with the BPM and an ECG trace (yellow, then red from 140). It goes away again once you calm down. Some caps only turn up when your heart rate is 135 or higher.
- **Jitters, on the beat.** Once the caffeine builds up, both hands shake: the opener and the bottle. The shake comes in pulses, one jolt on every heartbeat, with a calm gap before the next one. The faster your heart, the bigger the jolts and the shorter the gaps. On a jolt the opener can miss the cap and knock it with a clink (hold the button and it catches in the next gap), skitters along the cap edge while you lever, and raps the glass.
- **Racing heart.** The heartbeat is one thump on every spike of the ECG. It is clearly audible from the moment the monitor shows, and from 120 BPM it builds up to 175 BPM, when the rest of the room gets a little muffled and ducks slightly on every beat.
- **The clean pop.** Once the monitor is up, every pop is judged against your heartbeat. A ring round the cap shows it: red and wide while your hands jolt on a beat, tight and green in the calm. The opener glows and the monitor flashes on the same beats.
  - Pop the cap **in the calm** and it is a **CLEAN POP!**: a crisp ting, a small flash, a bonus on that cap's points, and your streak grows. The bonus is +60% when the monitor first shows and grows to +250% at 200 BPM, while the calm gap shrinks from about a quarter of a second to about a tenth.
  - Pop it **on a beat** and it is **SLOPPY!**: it froths up and runs over a little, there is no bonus and your streak is gone. Nothing else happens and nothing makes you wait.
  - Below 125 BPM there is no monitor and nothing to judge: every pop just counts toward your streak.
  - A heart rate never ends a run. Only the bladder does.
- **Getting full.** Every bottle fills you up a bit more (it wears off slowly, halving every 4 minutes). After about six bottles in your belly the burp after drinking gets more likely with each extra bottle, and burps start slipping out at random, rocking your hands and the camera.
- **Slips.** The opener only slips when you make it: a hard yank (the whole lever in about a tenth of a second) while your hand is jolting on a beat, with the monitor up. It skids off with a clank, the tag says **SLIPPED! yanked on a heartbeat**, your streak is gone and the bottle is shaken. Yank in the calm, or lever at any normal speed, and it never slips.
- **Shaken bottles.** A shaken bottle trembles and shows a **SHAKEN!** tag with a bar that empties as it settles. Open it before it settles and it foams over (the froth runs down the neck): you lose a lot of the drink, the cap gets soaked in syrup, and the prize is ruined. Left alone it takes 4 seconds to settle. **Tap the bottle** (click on the glass) and each tap knocks a bit off the wait, with a tick and a jolt: about a second and a half of tapping does it. When it says **SETTLED** it opens normally. A full cap jar waits for the bottle to settle before the round starts.
- **Stats card.** After the last bottle of a pack a small card slides in at the right with bottles opened, slips and foam-overs (this pack and the session), average time per open, total session time and your heart rate. Once you have opened more than one kind of bottle it also lists how many of each type you opened (this pack and the session) and the order you chose in this pack. The pack number on the card counts every pack you have ever finished. The next pack lands straight away and the card slides out after a few seconds. To get the big card that stops the game until you click **Next six-pack** (or press Enter or Space), tick **Stats card pauses at end of pack** in Pressure.

### The run (milestone 4, part 1)

- **Bladder.** Every bottle you finish fills about 6% of your bladder (about 17 bottles to bursting). The gauge stays hidden until you are a third full, then slides in with a FILLING UP… banner. It doesn't land at once: the striped part of the gauge is what you have drunk that hasn't got there yet, so it keeps filling after you stop (caffeine speeds it up).
- **Gotta go.** From 50% your leg starts bouncing and the view jiggles. From 80% the gauge turns red, you squirm in your chair and the **RUN!** button flashes.
- **Run for it.** Press **R** (or click **RUN!**) whenever you like once the gauge is showing. You run down the hall (faster if you left it too late), the door slams, there is some relief and a flush, and you get the run card: bottles this run, how full you held it to, best run, slips, foam-overs, peak heart rate and time. **Back to the desk** starts a new run with an empty bladder, a bit less caffeine and a lot less fullness.
- **Push your luck.** The more you drink before you go, the better your score, but if the gauge hits 100% you make a dash for it anyway, and that run is stamped **TOO LATE** and doesn't count for your record. Hold it past 90% and run in time for an **IRON BLADDER!** stamp. Being too late also costs a **laundry bill**: $1.50 comes out of your cash (all of it if you have less; cash never goes below zero), shown in red on the run card with the fine print.
- **Best run** is saved in the browser (it is still there next time you open the game in the same browser).
- **The dash.** You stand up and the view whips sideways toward the door with motion blur, then back to the desk when you return. Untick **Bladder run on** (Bladder run folder) to play without the bladder at all.

### Rewards (milestone 4, part 2)

- **Points on every cap.** Every cap you read pays 10-40 jet points, losers included (not foam-overs). Three things raise it, shown in the yellow pop-up by the jet panel:
  - **Streak**: pops in a row without a sloppy pop, a slip or a foam-over, +25% each, up to ×8.
  - **Clean pop**: +60% to +250% for popping between heartbeats (see **The clean pop** above). This replaces the old flat heart rate bonus.
  - **Squirm**: a bladder above 50% full, up to +100% at bursting.
- **Mail-in prizes.** Points are spent in the prize catalogue on the desk (see **The prize catalogue** below). Nothing unlocks at a points total any more.
- **FIGHTER JET letters.** About one cap in eleven is a letter. The strip under the jet panel lights up the letters you have (T and E are needed twice, and J is very rare). Spell the whole thing for 50,000 points and a FIGHTER JET POSTER, then the letters reset.
- **More wins.** New caps: 10 and 25 cents, a rare dollar, 250, 1,000 and 5,000 points. Together with the letters, about one cap in four is a win of some kind, and PLEASE DRINK AGAIN is still the most common cap.
- **Prize board.** Press **P** or click **PRIZES** under the letter strip to see everything you have won, your letters, what is in the post and what you are saving for. Physical prizes from caps (sock, llama, ice machine, submarine) go on it too.
- **Saved.** Cash, points, prizes and letters are kept in the browser between visits. **Reset progress** in Debug starts over.

### The prize catalogue

Points are a currency now. Nothing unlocks by itself any more: you spend your points in the prize catalogue that lies on the desk.

- **Open it.** Click the catalogue on the desk, or press **C**. The desk catalogue fills the middle of the desk, where a lever that misses the cap also lands, so it only opens on a plain click: press and let go in the same spot. A press that is held or dragged opens nothing. A small "click to open" tip shows by the mouse once it has rested on the catalogue for a moment, and stops showing once you have opened the catalogue twice. It opens as a full-screen spread: a cover (PRIZE CATALOGUE, VOL. 1, SUMMER '96), five pages of prizes, a how-to-order page and the grand prize on the last page. The pages turn by their folded bottom corners: each has a slight curl at rest, the page the mouse is over curls its corner further, and a click on the curl turns the page with the page-turn animation and the paper sound. There is no corner on the left of the first spread or the right of the last. The arrow keys, **Space** and the mouse wheel turn pages too; clicking the cover opens it. **Esc**, **C**, **BACK TO THE DESK** or a click outside the pages shuts it, and it opens again where you left it.
- **The game waits.** While it is open nothing moves: the bladder, the heart rate and the fizz hold still, and only the radio plays on. It does not open in the middle of a lever, while a cap is in your hand, in a shooting round, on a bathroom run, during the opening ad or with a card up.
- **Circling.** Click a prize you cannot afford and it is circled in red marker (click it again to rub the circle out; there is one circle at a time). The grand prize panel then reads **SAVING FOR**, names the prize and its price, and its bar fills toward that price. When you have enough it flashes **ORDER IT NOW!** With nothing circled the panel counts toward the fighter jet as before.
- **Ordering.** Click a prize you can afford and the order form comes up: the item, the price, what you have and what you will have left. Click **STAMP HERE TO ORDER** (or press **Enter**) and it is stamped ORDERED. The points come off at once. **MAYBE LATER** or **Esc** backs out. A prize can be ordered once. One that gets used up (the antacids, the bucket, the bottle rockets) can be ordered again when the last one is gone.
- **Allow 6 to 8 weeks for delivery.** The parcel comes a few bottles later (3 by default; the slider is **A parcel arrives this many bottles after you order** in **Catalogue & parcels**). It drops onto the desk at a quiet moment, when your hands are free, and waits there. Click it to open it: the prize goes into the room, and the line under IT ARRIVED! says where. One parcel is on the desk at a time; the next waits its turn. Orders and a parcel you have not opened are kept between visits.
- **ORDER NOW!** A small red flash sits on the near left corner of the desk catalogue, out of the way of the bottle, whenever you can afford something in it. It pops in once and then keeps still.
- **Prices.** STICKER 900, STRESS BALL 1,100, ANTACIDS 1,200, EMERGENCY BUCKET 1,500, WRIST BRACE 1,800, BOTTLE ROCKETS 1,800, DIGITAL PET KEYCHAIN 2,200, FORTUNE BALL 2,500, STEREO HEADPHONES 2,800, SLINGSHOT 3,500, MINI BASKETBALL HOOP 4,500, then the big stuff that does nothing: GO-KART 120,000, SPEEDBOAT 750,000 and the FIGHTER JET at 7,000,000. A new player earns about 530 points a six-pack (about 285 a minute), so the first prize comes at the end of the second six-pack, and a 15 minute session buys three (two or three for a slow player, four for a quick one). All eleven prizes that do something cost 23,800 together: five or six sessions. The headphones alone are about ten minutes of play. `node --no-warnings tools/sim-catalogue.mjs` prints these estimates from the real config files; it is a model of a player who buys the cheapest thing first, it does not count what the prizes themselves earn, and it is not a measurement.
- **What the prizes do** is in **Prizes that do things** below.
- **Old saves.** Prizes that had already unlocked at point totals are kept as owned, and you keep every point you had.

**Editions.** The catalogue is an edition: `config/catalogue.json` holds a list of `editions`, each with its own cover (`volume`, `season`, `title`, `kicker`, `tagline`, `burst`, `fine`), its own `items` and an `arrives` condition. Only Volume 1 exists, and its `arrives` is `{}` (always here). A later edition is added as data: `"arrives": { "points": 20000 }` (points earned in total, not what is left after spending), `{ "bottles": 150 }` (bottles opened since the catalogue came in), `{ "from": "2027-06-01", "to": "2027-08-31" }` (a date range), or several together (all must be true). The game shows the newest edition that has arrived. What you own is kept by item id, so it stays owned when a new edition replaces the old one; an id must mean the same prize in every edition. Nothing announces a new edition yet: that event is not built.

**An item** has `id`, `name`, `price`, `picture` (a file in `assets/img/`, or `""` to show the `icon` emoji as a placeholder), `does` (one line), `finePrint`, `effect` (what it does: see **Prizes that do things**) and `place` (where it sits in the room). `"grand": true` marks the grand prize, which gets the last page. Items are printed three to a page in the order they are listed; `pageTitles` names the pages. Notes are at the top of the file, and the browser console says if an item has no id or price, or an id is used twice.

### Prizes that do things (step B)

Every prize shows up somewhere in the room once its parcel is opened, and each one does one kind of thing. The catalogue prints the kind under the name.

| Prize | Kind | What it does | Numbers (all sliders) |
|---|---|---|---|
| **Sticker** | decoration | Sits on the fridge. | none |
| **Stress ball** | toy, click it | A small squeezable basketball. A squeeze squashes it flat for a moment, it springs back, and your heart rate drops a little. Then it needs a rest (it goes dull until it is ready). | about 8 BPM a squeeze, 40 seconds of rest |
| **Antacids** | 3 uses, click them | One tablet clears your fullness, burps and all. It refuses if you are not full, so none is wasted. | works from 1 bottle of fullness |
| **Emergency bucket** | 1 use, by itself | Leave the bathroom run too late and the bucket takes the blame: no laundry bill, and the card is stamped SAVED BY THE BUCKET. Then it is gone. | saves the 150 cent bill |
| **Wrist brace** | always on | The calm gap between heartbeats is a little wider. | 15% wider |
| **Bottle rockets** | 3 uses, in shooting rounds | Press **F** (or click the rocket button, bottom left in a round) to light one, then throw: that shot blows up everything near where it lands. Three different rockets, used in order. See **Bottle rockets** below. **F** at the desk, or in a round with none left, says why nothing happened. | reach 0.12 of the picture's height (BLAST-OFF 1.4 times that) |
| **Digital pet keychain** | toy, click it | It beeps when it is hungry. While you hold a losing cap, click the pet to feed it the cap (that cap misses the jar). A fed pet adds points to every cap for the next few bottles. | +15 a cap for 6 bottles, beeps every 14 seconds |
| **Fortune ball** | toy, click it | Shake it for a vague word about the cap on the bottle in your hand. The answer comes up printed on a bottle cap, in the same dot-matrix print as the prize caps. One answer a bottle, and it is right about two times in three. Now and then it says ASK YOUR MOM, which is no hint at all. | right 67% of the time, ASK YOUR MOM 12% of the time |
| **Stereo headphones** | toy, click them | While you wear them the radio and your cassettes come in clear: the whole sound in stereo, with none of the small speaker, the room reverb or the lean to the boom box's side, and a little less of the room tone. They go on when the parcel is opened. Click them on the desk to take them off or put them back on; the game remembers which. In the bathroom you hear the speaker through the door as before (the lead does not reach). A broken boom box still warbles in them. | clear level 1.1 (measured as loud as the speaker), room tone at 70% |
| **Slingshot** | always on, in rounds | You shoot with it in place of the bare flick: it is drawn at the bottom of the screen, with a dotted aim line and a power zone about twice as wide. The crosshair sways less, caps fly faster and each hit pays more. See **The slingshot** below. | 40% less sway, 35% shorter flight, +20% points, power zone 0.4 to 3.7 s (bare hand 0.7 to 2.2 s) |
| **Mini basketball hoop** | new target in rounds | It hangs on the wall above the fridge (the room picture has no door). A cap through it pays big, once a round; later ones in the same round pay a fifth. | 1,500 before the round scale, so 330 a swish (396 with the slingshot) |

- **Where they sit.** Things on the desk are sharp and close; things on the far wall (the sticker, the hoop) are small and blurred like the room, and come into focus in a shooting round. Desk prizes hide during a round. The spot is the item's `place` in `config/catalogue.json`: `x` and `y` across and down the room picture (0 to 1), `size`, and `"far": 1` for something on the far wall.
- **Hover.** A prize you can click shows its name and what a click does when the mouse is on it. A count badge shows how many uses are left.
- **The backpack.** With two or more things you can use (toys and things with uses left), everything from the desk goes in a backpack, which sits on the desk in their place. With one, that thing sits on the desk by itself as before. Things on the far wall (the sticker, the hoop) stay in the room.
  - Click the backpack, or press **I**, and it opens with a zip: the things pop out in a fan above it. Click one to use it. A click anywhere else, **Esc** or **I** shuts it. The opener is put down while it is open.
  - Hover shows the name, what it does, and uses left or the rest it still needs. Things that work by themselves are in there too, so you can see you own them and that they are working: the wrist brace and the slingshot are tagged **EQUIPPED**, the bucket and the rockets show their count, the headphones say **ON** while you wear them.
  - While it is open the number keys **1** to **9** use the things in the order shown on them. (With it shut, 1 to 6 still pick a bottle from the pack.)
  - A red badge on the shut backpack counts what wants you: a hungry pet, an antacid that would work now, a stress ball that has rested since you last squeezed it.
  - Where it sits and its size are three sliders (**Backpack: where, across / down / size**) under **Prizes that do things**. The picture is `assets/img/ui/backpack.webp`, imported from `../ui/backpack.png` by `tools/import-prizes.html`.
- **Prize pictures.** Put one picture per prize, on a transparent background, in the project's `prizes` folder (`../prizes`), named by the prize's id or its name (`stress-ball.png`, `emergency-bucket.png`). Run the game, open `http://localhost:5173/tools/import-prizes.html` and press **Import everything**: each picture is trimmed, shrunk to 512 pixels and saved in `assets/img/prizes/`, and `assets/img/prizes/prizes.json` lists them. A prize listed there shows its picture in the catalogue and on the desk; a prize with no picture keeps its emoji. Four have pictures so far: the bottle rockets, the slingshot, the emergency bucket and the stress ball. The headphones use `assets/img/ui/headphones.webp` (set as their `picture` in `config/catalogue.json`). The same page imports `../ui` (the backpack and the headphones) into `assets/img/ui/`. It skips `boombox-panel.png`: the music player is drawn in the page, not from a picture.
- **The fortune ball's picture is still to come.** Until it does, the answer is shown on a drawn bottle cap. When `fortune-ball.png` arrives, import it and give the item a `window` in `config/catalogue.json` saying where the blank cap is in the picture, for example `"window": { "x": 0.58, "y": 0.58, "size": 0.26 }` (the cap's centre and width as fractions of the picture; add `"ink": "light"` for a dark cap). The answer is then printed on that cap. The numbers will need setting by eye.
- **A sprite sheet still wins.** A sheet named after the prize id in `../targets` (intact on the left, destroyed on the right), imported with `tools/import-art.html`, is used before the picture.
- **Old saves.** The keychain a player already owned becomes the digital pet. The hat, shirts, sunglasses, jackets, boombox and bike from step A are no longer printed; a player who owned one keeps the count but it shows nowhere.
- **Not heard, not felt.** The headphones' clear sound was matched to the speaker by measuring loudness (six files, 4 to 9 dB apart before the match), not by ear: the bass the speaker hides may make it feel louder. The pet's beeps, the squeeze, every rocket sound (fuse, whistle, scream, boom, crackle, the car alarm and the dog), the backpack's zip and the slingshot's creak and snap were built without being listened to, and the toy clicks, the backpack and the slingshot's pull were tested with scripted clicks. They need an ear and a hand.

### The slingshot

- **A card, once.** The first quiet moment after its parcel is opened, a card says what it is and shows bare hand against slingshot, row by row: the power zone, the time to pull back, how much the aim wanders, how long a shot takes, the points, and the aim line. **GOT IT** shuts it. It does not come back.
- **In a round** it stands at the bottom right in place of the bare flick, with the cap in its pouch. Hold the button and the bands stretch as the pouch comes back; let go and it snaps forward and the cap flies.
- **The aim line.** A dotted line runs from the pouch to where the shot will land. Bare-handed there is none.
- **The power zone.** The gauge at the right edge fills while you hold. The green band is the power zone: from the moment your hand is steady until your arm tires. Let go inside it and the shot goes where the crosshair is and flies a fifth faster. With the slingshot the zone starts sooner and lasts longer (0.4 to 3.7 seconds, against 0.7 to 2.2 bare-handed), and the gauge says how many times wider it is. Sliders: **Slingshot: power zone starts sooner** and **lasts longer**.

### Bottle rockets

Firing one is meant to be the biggest moment in a round.

- **Lighting.** **F** (or the rocket button) lights the next rocket: it sits in the pouch (or your hand) with the fuse hissing and spitting sparks, the button says **LIT!** with the rocket's name, and a red dashed ring round the crosshair shows the reach. **F** again pinches it out. A rocket still costs one cap of the round's six.
- **Flight.** A whistle, a smoke trail with sparks, and the screen trembles while it is in the air.
- **The bang.** A flash, a fireball, a shockwave ring out to the reach, a burst of sparks, smoke that hangs for a few seconds, a deep boom, a quarter second of slow motion and a hard screen shake. Everything in reach is knocked into its broken state at once (things in the room itself, such as the fridge, jiggle as always). Each thing says what it paid, and a **KABOOM!** total says how many things and the chain bonus: every extra thing adds 25% to what each thing is worth (up to eight), on top of the combo.
- **Soot.** It leaves a scorch mark on the room where it went off. The marks stay until the page is reloaded (the newest twelve are kept), in the round view and in the blurred room behind the bottle.
- **Afterwards.** The room lights flicker, the radio skips (or breaks, if the boom box was in reach), and most times a car alarm or a dog starts up outside.
- **Three rockets in a bundle, used in this order:**
  - **BLAST-OFF** (red): the biggest bang, 1.4 times the reach, and the longest slowdown.
  - **ROCKET FUEL** (blue): flies fast, skips off the first thing it meets (which counts as hit) and goes off at the nearest thing still standing.
  - **SKY SCREAMER** (purple): screams and corkscrews in, then bursts into purple crackle for a second and a half.
- **Sounds.** All made in code for now. Put recordings in the project's `audio/impacts` folder (`../audio/impacts`) with one of these words in the file name and run `node tools/import-rockets.mjs`: **boom**, **bang** or **explo** (the boom), **whistle** or **launch** (the launch), **scream** or **screech** (the screamer), **crackle**, **fuse** or **sizzle**. They are copied into `assets/audio/impacts` and listed in `rockets.json` there; a role with a file plays the file, the rest stay synthesized. Several files for one role are picked from at random.
- **Sliders** (under **Prizes that do things**): **blast radius**, **BLAST-OFF reaches × this**, **screen shake**, **flash** (0 also switches off the light flicker), **slowdown, how long** and **how slow**, **bonus per extra thing destroyed**, and **how often something outside reacts**. Volumes for the fuse, launch, boom, crackle and the outside sounds are on the **Sound** page.
- **Frame rate.** The sparks and smoke are drawn on a flat canvas over the 3D view (`js/fxlayer.js`), at most 700 sparks and 160 puffs. Measured on the development machine with all three rockets: 60 frames a second throughout, about 1.2 ms of work a frame, and one heavier frame of 9 to 14 ms at the instant of the bang (inside the 16.7 ms a frame has, and it falls in the slow motion).

### The cap jar and shooting rounds

- **Losing caps go in the cap jar.** Click a loser and it flies over into the green **CAP JAR** sticker on the right (it shows up with your first loser). Winning caps still go on the desk.
- **A full jar (6 caps) is a shooting round.** It starts once the next bottle is in your hand. The bottle steps aside and the view pushes in on the room, sharp, with no blur. The corner stickers get out of the way.
- **Throwing.** A crosshair follows your mouse and drifts a little. Caffeine shakes make it wobble much more. **Hold the button to steady your hand**: the crosshair tightens and a ring closes in. Hold too long and your arm tires: it turns red and shakes worse. **Let go to throw.** A quick click throws straight away, steadied or not. A gauge at the right edge shows the hold: the green band is the **power zone** (steady, not yet tired), and a throw from inside it flies a fifth faster.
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
- **Scoring.** Opening bottles is the main way to earn; a round is a bonus worth about what 8 to 10 plain bottles pay (usually 200 to 550 points). Everything a round pays is multiplied by **Round payout scale** (0.22), so the numbers below are before that.
  - Every hit in a row raises a combo multiplier (×1.5, ×2, ×2.5, ...); a miss resets it.
  - Hitting something new this round pays a 25-point bonus, and the first hit ever on a thing pays 100.
  - Points land straight in your jet points.
- **The fly.** Most rounds a fly buzzes in, wanders the room, lands now and then, and leaves after a few seconds. Swat it for 300 points (times your combo).
- **The round card** shows your score, hits, best combo, things hit and broken, whether you got the fly, your best round, and how many kinds of thing in the room you've ever hit. It can stamp it **PERFECT!**, **NEW RECORD!**, **SHARPSHOOTER!** or **NOT EVEN CLOSE**.
- **First round.** A one-line hint tells you to hold the button to steady your aim and let go to throw. It goes away with your first hit and only comes back if you stand there 5 seconds without throwing.
- What each thing is worth, what it says, its sounds and how it reacts are in `config/targets.json` (notes at the top of the file). Where each thing stands is in `config/room.json`, which you edit in the game (see **The room** below).
- The old throw-on-the-spot cap fling is still there, off by default: **Throw each loser right away** in **Cap fling (old)**.

### Proof of purchase stamps (achievements)

- **What they are.** Achievements, shown as stamps in a collector's booklet. There are 21, of three kinds: **skill** (blue ink), **discovery** (green) and **failure** (red). Progress is kept in the save, over every visit.
- **Earning one.** The stamp slams down in the middle of the screen: it drops in big, lands with a thunk, a ring of ink and a small screen shake, shows the stamp's name, its reward and your count for a second and a half, then shrinks away into the **STAMPS** button, which ticks up as it arrives. It never stops the game and clicks pass straight through it. Because it lands over the bottle, it picks its moment: never while you are levering or twisting a cap, never while the opener is at the cap or the mouse is held down on a fresh bottle, never while you are reading a cap or the title is up, and not until about a second after a pop. Two earned together land one after the other. The points or cents are yours the moment it is earned; only the slam waits.
- **Tuning the slam.** **Stamps (the slam when one is earned)**, just above Debug in the tuning panel: how long it stays, its size, how far down the screen it lands, the screen shake, and the wait after a pop. **▶ Slam a test stamp** shows one without earning anything. The thunk has its own folder with the other synthesized sounds (**Stamp thunk**).
- **The booklet.** Press **B** (or click **STAMPS**, which appears with your first stamp). Every stamp is there: earned ones are inked with the date; the others show their name, what it takes, the reward and a progress count where there is one. Hidden stamps show **? ? ?** until they are earned. **B**, **Esc** or **BACK TO THE DESK** shuts it. It does not open during a shooting round, a bathroom run or while you are levering.
- **Next goals.** The six-pack card (end of every pack) ends with **NEXT STAMPS**: the three unearned stamps you are closest to, with their progress. Hidden stamps are never listed there. It also has a **Stamps earned** row, this pack and this session.
- **Rewards are small**: 10 to 100 points or 5 to 25 cents each. All 21 together pay 860 points and 55 cents; a cap pays 10 to 40 points before bonuses and a bottle 5 cents.
- **The list** is `config/achievements.json`, and adding or changing a stamp needs no code: the notes at the top of that file explain how to write a condition (something that happens, or a number the game keeps), list every event and number there is, and say how hidden stamps and rewards work. **Never change an `id`**: earned stamps are saved by id, and the ids are what will map to Steam achievements.
- **How many a new player earns**: `node --no-warnings tools/sim-stamps.mjs` plays a few thousand made-up new players against the real config files and prints how many stamps they have after ten minutes, and which. It is a model (its guesses about players are at the top of the file), not a measurement; the playtest log's **Stamps earned** row is the measurement.

| Stamp | What it takes | |
|---|---|---|
| **Skill** | | |
| CLEAN LIVING | 10 clean pops in a row (a pop that is not judged neither counts nor breaks it) | |
| STEADY HANDS | A clean pop above 160 BPM | |
| GOLD STANDARD | A clean pop on a JACKPOT GOLD | |
| SHARPSHOOTER | Hit something with all six caps in one shooting round | |
| IRON BLADDER | 20 bottles in a single run, before you go | |
| **Discovery** | | |
| FIRST ONE'S FREE* | Open a bottle | |
| TECHNICALLY A WINNER | Find a cap that wins something | |
| SIX DOWN | Finish a whole six-pack | |
| VARIETY PACK | Open every brand at least once | |
| WELL READ | Find 20 different cap messages | |
| THEY KNOW | Find a cap that mentions your bottle count | hidden |
| HOME WRECKER | Break every thing in the room at least once (over any number of rounds) | |
| HALFWAY TO NOWHERE | Hold 5 different FIGHTER JET letters | |
| LOYAL CUSTOMER | Open 100 bottles | |
| **Failure** | | |
| TOO LATE | Don't make it to the bathroom | |
| REPEAT OFFENDER | Don't make it three times | |
| PREMIUM FOAM | Foam over a JACKPOT GOLD | |
| WARNING SHOTS | Miss with all six caps in one shooting round | |
| FELL FOR IT | Try the opener on an EZ TWIST three times | hidden |
| PLEASE DRINK AGAIN | Get that cap 4 times in a row | hidden |
| PALPITATIONS | Reach 180 BPM | |

### The radio and the room tone

Background sound, underneath everything else. Both start a moment after your first click, and neither holds up the first load.

- **Room tone.** A quiet afternoon: birds outside the window, a lawnmower a few gardens away, the mini fridge humming on and off. It is made in code (`js/roomtone.js`). Put a recording in the project's `audio/ambience` folder and import it (below) and that file loops in its place.
- **The radio.** Music from the boom box, through a small speaker: mono, thin (330 to 3,600 Hz), a little squashed, with some room reverb, and placed on the boom box's side of the room.
- **What it plays.** Instrumental loops are the bed: each one goes round 3 or 4 times. About one music item in five is a full brand song with vocals instead (never two in a row, never first). Between music items there is an ad break: one 20 second brand jingle. Nothing plays twice in a row, and every join has a short burst of static. Station idents play after a jingle when there are any (there are none yet).
- **Your bottle picks the ad.** Open a brand that has a jingle and its jingle is the next break, at most once every 3 minutes.
- **Shooting rounds** play the loops with `action` in their file name (the two action-rock ones); the other six (hip-hop-groove, instrumental, lazy-afternoon) play while you open bottles. A full song cut off by a round carries on afterwards from where it was.
- **The mix.** The radio dips for half a second on every pop and when a cap is read. It goes through the same muffling as the rest of the room, so it fades as your heart rate climbs. In a round it opens up (150 to 8,000 Hz) and is a third louder. On a bathroom run it is muffled a little as you leave and heavily once the door shuts.
- **The boom box.** Hit it in a round and the radio skips to the next item with static. Destroy it and the radio is warbly and thin until your next bathroom trip (the boom box in the picture is repaired at the next round as always; the sound is not).
- **Your controls.** The small sticker under the cash tag: **♪** mutes the radio (so does **M**), and **⚙ SETTINGS** opens the settings menu, where the music volume slider is (see **Settings** below). The setting is remembered in the browser, and **Reset progress** leaves it alone. The sticker is hidden during the opening ad and the bathroom run.
- **Loading.** The file list is tiny. After the game starts, the loops and jingles (about 5 MB) are fetched in the background; a full song is streamed only when it comes on (on the radio or from a cassette). So the 28 MB set never slows the first load.
- **Loop points.** The eight instrumentals are 20.7 second cuts, not a whole number of bars, so playing one end to end would stumble at the join. `config/radio.json` says where each one loops (`start`, `period`, both in seconds, on whole bars) and how it joins (`fade`, or `overlap` for a file that starts softly). Two of them (instrumental-01 and -02) stop about 0.2 seconds short of their last bar, in the original recordings too, which left a short silence before every repeat; `fill` covers it by crossing over, just before the file runs out, to the same music from half a beat earlier. A file not listed there loops end to end. Notes are at the top of that file. **⟲** next to each instrumental on the Sound page plays just the join.
- **Tuning.** On the **Sound** page: **Radio (music from the boom box)** has the volume, **How often a full song plays**, how many times a loop goes round, the brand jingle gap, the static, and which file names count as round music. **The speaker and the mix** has the speaker's band, reverb, the dips, and the round, bathroom and broken sounds, with buttons to break and mend the boom box. The **Radio files** folders list every instrumental, song and jingle with a **use** tick and a **▶** button that plays it on the radio now. **Room tone** has a slider for each part. **On air** shows what is playing; **▶ Skip to the next item** moves on.

### Cassette singles and the tape deck

Every full brand song is a cassette single you can collect and play when you like.

- **Earning one.** Open 10 bottles of a brand and its cassette is yours (the count starts when this feature arrives; every pop counts, foam-overs too). The slider is **Bottles of a brand that earn its cassette** in **Cassettes & the tape deck**. There is also a rare cap, **FREE CASSETTE SINGLE**, that gives a random cassette you do not own: about 1 cap in 160 (`free-cassette` in `config/prizes.json`, weight 8). It stops turning up once you own them all.
- **It arrives** with a slam like a stamp's, with the cassette on it, at a quiet moment. Then it flies to the boom box and lies beside it; the pile shows the newest cassette and how many you have.
- **The music player (tape deck).** Click the boom box (the one the radio plays from) or its cassettes, or press **T**. Like the catalogue, it opens on a plain click, and the game waits while it is open. Its body is drawn in the page (no picture is used): a boom box with two speakers, the tape that is playing in the cassette door, the track name and time on the display beside it, and the rack of cassettes below. It shows every cassette: yours with their label art, the rest as grey locked slots with the brand name and your count (7 / 10 BOTTLES). Click a cassette, or press its number, to play it. **Esc**, **T**, **EJECT** or a click outside shuts it; the music carries on.
- **The headphones option.** On the right of the plate, under RADIO. If you own the stereo headphones, click it (or press **H**) to put them on or take them off; it is the same switch as clicking them on the desk. If you do not own them it is greyed out and says where they are (in the prize catalogue with the price, in the post, or in the parcel on your desk).
- **Playing one.** The song plays in full through the same small speaker as the radio, then the radio carries on by itself with an ad break. **RADIO** (or **R**) goes back to the station at once. A shooting round cuts in with its own music and the cassette picks up afterwards where it left off. A cap that hits the boom box skips the tape, as it skips anything.
- **The radio is unchanged.** Every song, owned or not, still comes on now and then (**How often a full song plays** on the Sound page).
- **Saved** with the rest of your progress (`tapes` in the save), and cleared by Reset progress. Owning them all earns the **GREATEST HITS** stamp.
- **Which songs.** Whatever is in `assets/audio/radio/songs`. A song is matched to a brand by its file name (`nap-time.mp3` is NAP TIME), and its cassette wears that brand's flat label. A song with no matching brand is still a cassette, but only the cap can give it.
- **Not heard.** How a cassette starts and ends (a short hush, no static going in, static coming back to the radio) was built without being listened to.

### Settings (Esc)

Press **Esc**, or click **⚙ SETTINGS** on the sticker under the cash tag. The game waits while the menu is open: nothing moves, the bladder and heart rate hold still, and only the radio plays on so you can hear the volume you are setting. **Esc**, **Enter**, **BACK TO THE DESK** or a click outside the sheet shuts it.

- **Sound.** **Everything** (the whole game, 100% = as tuned), **Radio music** (60% = as tuned, 100% = twice that), **Mute the radio**, and **Room tone**.
- **Screen.** **Screen shake** (0% = none; this is the jolt on pops and hits, not the shaking hands, which are part of the game) and **Full screen**.
- **Controls.** A list of what the mouse and each key does (it includes **I** for the backpack and **F** for a bottle rocket).
- **START OVER…** clears your progress and plays the opening again, after asking. It is the same reset as **Reset progress** in Debug, worded for a player.
- These are the player's own settings, kept in the browser (`pda.settings` and `pda.music`), separate from the tuning panel and from progress: starting over leaves them alone. They sit on top of the tuned values, so a player can turn things down but the mix you tuned stays the reference.
- It does not open during the opening ad, a bathroom run or the room layout editor, or while the mouse button is held (mid-lever or mid-throw). In full screen the browser keeps **Esc** for leaving full screen, so use the **⚙ SETTINGS** button there.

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

### Bring in label art

Two pages, both opened from the running game (`npm start` first):

- **Kits (the art on the bottle):** put one picture per brand in the project's `labels/kits` folder, named after the bottle type. The nine in use are `standard.png` (COLA-ISH), `mini.png` (SMIDGE), `energy.png` (CARDIAC EVENT), `caffeine-free.png` (NAP TIME), `golden.png` (JACKPOT GOLD), `warm.png` (TRUNK TEMP), `rusty-cap.png` (GRANDPA’S ORIGINAL), `twist-off.png` (EZ TWIST) and `regret-zero.png` (REGRET ZERO). The type `id` from `config/bottles.json` (`cola`, `decaf`, ...) and the brand name (`cardiac-event.png`) work too; the list of names each type answers to is `ALIASES` at the top of `tools/import-kits.html`, and a picture it cannot match is reported, not guessed. Each picture has three pieces on a see-through background, left to right: front label, neck label, cap top. Open http://localhost:5173/tools/import-kits.html and click **Import the kits**. It cuts the pieces apart at the see-through gaps (wherever they fall: the pieces need not be evenly spaced or the same size from kit to kit), trims them and writes them to `assets/img/kits` with a list in `kits.json`. It also cuts the round LOOK UNDER CAP badge out of `labels/cola-ish.png` for the promo sticker. Then reload the game, or press **Reload kits** in the tuning panel. The page shows every piece it cut, and says so if a picture does not have three pieces. **Try the cutter on a made-up kit** checks the cutting without any art and saves nothing.
- **Wide flat labels (the six-pack panel and the album):** `tools/import-labels.html` cuts the sheets in the project's `labels` folder into `assets/img/labels`. Which label belongs to which type is `flatLabel` in `config/bottles.json`.

### Impact sounds

The files in `assets/audio/impacts` are named by role (`glass_01`...`glass_06`, `metal_01`...). Which download each one was cut from is in [SOUNDS.md](SOUNDS.md). Every role has a folder on the **Sound** page with a volume, and each file a **use** checkbox and a **▶** button. To add a variation, put the file in that folder with the next number and raise the count for that role near the top of `js/tuning.js`. Two of the glass files (`glass_02`, `glass_06`) start switched off because they sound dull and crunchy; tick **use** to bring them back. Breaking glass also gets a synthesized tinkle (**Glass shards** on the Sound page). `whoosh_hit` is loaded but nothing uses it yet: add it to a thing's `sounds` in `config/targets.json` if you want it.

### Bring in radio audio and room tone

The game plays copies, not the source files. From the `game` folder:

```
node tools/import-radio.mjs
```

It copies the MP3s (or OGG, WAV, M4A) from the project's `audio/radio` folders `music`, `songs`, `jingles` and `idents`, and from `audio/ambience`, into `assets/audio/radio` and `assets/audio/ambience`, removes copies whose source is gone, and writes the list the game reads (`assets/audio/radio/radio.json`: a web page cannot list a folder). Any folder can be empty or missing. Then reload the game.

- A **jingle** is matched to a brand by its file name (`cola-ish.mp3` is COLA-ISH).
- A new **instrumental** loops end to end until it has an entry in `config/radio.json`. Put `action` in its name for it to play in shooting rounds.
- The copies are part of the game, so they go into the repository: about 21 MB at present.

## First-time players

- **Hints.** One-line hints sit above the bottom edge when they are needed. *Pop the cap between heartbeats* shows whenever the heart monitor is up, until your first clean pop. The shooting round hint shows in your first round until your first hit (and again whenever you go 5 seconds without throwing). *Pick your next bottle* shows whenever the game is waiting for you to choose from the six-pack, and each new bottle type shows its own line until you have opened one. All are remembered with your progress, so **Reset progress** brings them back.
- **No mouse.** On a phone or tablet (a device with no mouse or trackpad) the game does not load. A **BEST ON A COMPUTER** card shows in its place. Add `?touch=1` to the address to see the card on a computer, or `?desktop=1` to play anyway on a device the game got wrong.
- **The line under the cash tag** ("Opened 12 · last 3.1s · avg 4.0s") is a debug readout and only shows while the tuning panel is open.

## Running a playtest

1. Before each tester sits down, press **Tab**, open **Debug** and click **Reset progress (fresh start for the next tester)**. It clears cash, points, prizes, letters, the cap jar, the stamps, the hints and the best run, and reloads into the opening. Tuning is not touched.
2. Let them play. Every visit is recorded in that browser from the first click: time on the opening ad, time to first pop, bottles opened, how many of each bottle type, the order they chose within each pack, the stamps they earned, clean pops, sloppy pops, pops before the monitor was up, slips, foam-overs, taps to settle, rounds played, bathroom runs by choice and too late, points earned, best streak, peak heart rate, session length, and what they were doing when they stopped (with their heart rate and bladder at that moment).
3. Afterwards, **Debug > Playtest sessions (copy as text)** shows every recorded session as plain text. **Copy as text** puts it on the clipboard, **Clear the log** empties it.

The log lives in the browser the tester played in (up to 40 sessions). Nothing is sent anywhere, so for a tester on their own computer, ask them to open that page and send you the text. "What they were doing when they quit" is the last thing recorded before the page was closed, reloaded or left idle.

## Tune it (no code)

Press **Tab** (or `` ` ``) for the tuning panel. Every change is live.

- **Open feel**: lever resistance, resistance build-up, pop threshold, opener weight, strain tremor, cap bend, let-go wobble, hook tolerance, launch force, spin, shake, slowdown, opener kick, the opener's resting angle, roll and handle direction, read distance, how long you hold the opened bottle and how fast you set it down, bottle slide time, and **Fizz VFX amount** (foam burst, spray and foam head on the pop).
- **Backdrop & camera**: blur amount, where the blur starts and where it reaches full strength, backdrop brightness, dimming while reading, camera framing, where the held bottle sits, and the **set-down area** (the left-hand patch of desk where the opened bottle lands at a random spot).
- **Loop**: drink time, how far the bottle tips toward you, toss-into-crate time, bottles per pack, deposit per empty. **Cap print flaws** and **Cap print contrast** are in Open feel (they apply to caps made after the change).
- **Bottle types (the mixed six-pack)**: **At least this many non-standard bottles per pack**, and one folder per type with **How often it turns up** (a weight, compared with cola's 100), **First appears in pack number**, **Caffeine**, **Fullness**, **Bladder**, **Drink time**, **Deposit**, **Prize odds**, **Clean pop window**, **Heart jumps while in hand**, **A sloppy pop loses the prize**, **How it opens** (the usual way, warm, rusty cap or twist-off; applies to bottles that come up after the change), and the look (**Size**, **Drink colour**, **Label colour** (the plain band), which apply to bottles that come up after the change). All of them are times the standard bottle: 1 = the same. These are saved with **💾 Save bottle types** to `config/bottles.json` (the previous file is kept as `bottles.backup.json`), not with the main Save button's `tuning.json`, though the main Save button also saves them if you changed any. **Reload bottles.json** picks up edits to the file. The standard bottle's own caffeine, bladder, drink time and deposit are still in **Pressure**, **Bladder run** and **Loop**. The sub-folder **Warm, rusty and twist-off: how they open** holds the numbers for the three ways of opening (these are saved with the main Save button): how many times slower a warm bottle settles if left alone, how many levers a rusty cap takes, how much further you drag to lever it and how bent it stays, and how many sideways drags a twist-off takes and how long each drag is.
- **Labels & arrival**: how long the whole bottle is shown (**0 = off**: straight to the cap view), the extra time for a brand seen for the first time, and how long the move to the cap view takes; the **front label**'s wrap in degrees (its size, since it keeps its proportions), the height of its middle and the tallest it may be; the **neck label**'s tallest height, the furthest it may wrap round the neck (a wide one is made smaller to fit, so the name is not cut off by the curve) and where it sits; the **sticker**'s size, how far its middle is in from the label's right edge and below its top edge, and its tilt; the radius of the **cap top print**; and, in a sub-folder, where the bottle is held in the whole-bottle view. Changes show at once on the bottle in your hand. **Play the arrival again** and **Play it as a brand seen for the first time** replay it; **Made-up kits** and **Reload kits** are here too.
- **Light & bottle**: exposure, window key light, cool rim light, fill, reflections, cherry glow, condensation, glass highlights, contact shadow, red light on the desk.
- **Sound**: master volume, pop variety (every open plays a different pop file, cycling through all of them, with its own pitch and tone, and sometimes a second pop layered on), and how often a longer "open" file replaces the pop (off by default). **Burp chance after drinking** sets how often a finished bottle gets a burp (0.3 = about one in three). One folder per role, each with a volume, pitch variation, and every file with a **use** checkbox and a **▶** play button. **Opening sequence**: as you lever near the end, the seal breaks and gas hisses out ("Gas hisses out at" in Open feel), then the pop follows a moment later ("Gas hiss lead before pop"). "Pop: punch/density" makes every pop hit harder. The synth sounds (pop punch, gas escaping, creak, hook click, flip, lose, win, slip) have their own folders. **Pop punch** is a low thump and click layered under every pop to make it hit harder; turn its volume up or down there. The **Radio**, **Radio files** and **Room tone** folders are at the top of the page (see **The radio and the room tone** above).

- **Pressure**: **Caffeine per bottle**, **Caffeine half-life** (seconds for the caffeine to halve, so lower means it wears off faster), **Jitter strength**, **Settle time** (seconds for a shaken bottle to settle if you leave it alone), **Each tap on the bottle saves** (seconds each tap knocks off), **Jitter jerkiness** (how many sudden jerks ride on the tremor), **Shake difficulty** (how much of the shake gets in your way: 0 = pure comedy, 1 = all of it), **Stats card pauses at end of pack**, **Full after** (bottles) and **Fullness half-life**, and **Hook grip** (how much shake between your hands the opener tolerates before it misses the cap). In **Sound**: **Extra burp chance per bottle past full**, **Random burps per minute per bottle past full**, **Heartbeat sound starts at** / **full at** (BPM), **Racing heart muffles the room**, **Room ducks on each heartbeat**, and a **Heartbeat** folder with the four heartbeat files (each is cut into single beats when the game loads).

- **Clean pop**: **Calm gap when the monitor shows** and **at 200 BPM** (how much of each beat is calm; the beats also come faster, so the gap in seconds shrinks more than these numbers suggest), **Timing forgiveness** (seconds of grace at each end of the shaky part), **Clean pop bonus** when the monitor shows and at 200 BPM, **Yank on a beat slips at** (lever lengths per second; raise it to make slips rarer), **Shake left in the calm gap**, **Jolt on each beat**, **Heartbeat volume while the monitor is up**, **Extra foam on a sloppy pop**, and **Monitor shows (and timing starts) from BPM**.

- **Cap jar & shooting rounds**:
  - **Cap jar on**, **Caps per jar** (also the number of throws in a round)
  - framing: **Push in on the room** and where it pushes in to
  - aiming: **Crosshair drift when sober**, **Hold to steady**, **How steady a full hold gets**, **Arm tires after**, **Next cap in hand after**
  - scoring: the **Combo** multiplier and where it stops growing, **Bonus: new thing this round**, and **Round payout scale** (what every round point is multiplied by; 1 = the old payouts of 1,000 to 2,700 a round)
  - the fly: its chance, points, how long it stays and its speed
  - test buttons: **Fill the jar** and **Shooting round now**
- **Catalogue & parcels**: **A parcel arrives this many bottles after you order** (0 = it comes as soon as your hands are free), where it lands on the desk (**Parcel lands: across the picture** and **down the picture**) and **Parcel size**; the **ORDER NOW flash** (where it sits and its size, 0 = off); the **Tip** (how long the mouse must rest on the catalogue before it shows, and after how many openings it stops: 0 = never show it); and the **Desk click** (the longest press and the furthest mouse movement that still count as a click on the catalogue). Test buttons: **▶ Open the catalogue (C)**, **Give 1,000 points**, **Deliver every order now**, **Reset the catalogue** (nothing owned, ordered or circled; points and the prize board are untouched) and **Reload catalogue.json** (picks up edits to the file without restarting). The corners of the desk catalogue you click on are `catalogue.quad` in `config/tuning.json` (four points on the room picture), for when the room picture changes.
- **Room layout (the things you can hit)**: the layout editor (see **The room** above), **Show hit shapes**, **Shadow strength** (the soft shadows under the things) and **Repair everything at the start of each round**.
- **Cap fling (old)**: **Throw each loser right away**, **Drag needed to aim** and **Shaky crosshair** (also how much the shakes move the round crosshair).
- **Bladder run**: **Bladder per bottle** (0.06 = about 17 bottles to bursting), **How fast it gets there**, **Gauge appears once this full**, **Leg starts bouncing at**, **Urgent (squirming) at**, **Leg bounce amount**, and **Laundry bill when too late** (cents). In **Sound**, the **Flush** and **Relief** folders hold the bathroom files, and **Footsteps** and **Squirming** are synths.

- **Cassettes & the tape deck**: **Bottles of a brand that earn its cassette** (lower it and any count already there earns at once), what the cassette cap pays once you own them all, and where the cassettes lie by the boom box (across, down, size). Test buttons: pick a cassette and **▶ Grant this cassette now** (with its toast), **Grant every cassette now** (quietly), **Reset the cassettes** (none owned, every count back to 0) and **Open the tape deck (T)**.
- **Prizes that do things**: one slider for each number in the table under **Prizes that do things** (how much a squeeze calms, the ball's rest, the brace's gap, how often the fortune ball is right and how often it says ASK YOUR MOM, how full you must be for an antacid, how long the pet stays happy, what it pays and how often it beeps, the slingshot's sway, speed, points and power zone, the hoop's points, repeat pay and size), then the bottle rocket's eight sliders (see **Bottle rockets** above; the ring and the blast follow **Bottle rocket: blast radius**) and the backpack's place and size. The headphones' two sliders are with the radio's, on the **Sound** page: **Headphones: clear sound level** and **Headphones: room tone that gets in**. Test buttons: pick a prize and **▶ Grant this prize now**, **Grant every prize now**, **Reset all prizes (none owned, nothing ordered)** and **Make the pet hungry now**.
- **Debug**: **Next cap** lets you pick any prize to test it (it reprints the cap in your hand if you have not started levering). **Reload prizes.json** picks up edits to the prize table without restarting. **Give 100,000 points** to see the bar move (and to shop in the catalogue). **+ Caffeine** and **Calm down** push your heart rate up or reset it, **+ Fullness** makes you six bottles fuller (for the burps), **Shake the bottle in hand** tests the foam-over, and **Finish this pack after the next bottle** gets you to the stats card quickly. **Play the opening again** reloads into the magazine-ad opening. **+ Bladder**, **Bladder to 79%** / **99%**, **Run to the bathroom now** and **Reset best run** are for testing the run. **Show the prize board** and **Give every letter except J** are for the rewards. **Next bottle type** makes the next bottle any type you pick (it swaps the one in your hand if you have not started levering). **Unlock every bottle type now** deals the rest of the pack again with one of every type and keeps them all unlocked; **Lock them again** goes back to unlocking by pack number. For the stamps: **Open the stamp booklet**, **Stamp this one now** (pick any), **Stamp every one now**, **Reset all stamps** (the stamps and every count kept for them; one whose condition is already met, such as SIX DOWN, comes straight back), **Show the hidden stamps in the booklet**, and **Reload achievements.json**. **Skip to a fresh bottle** throws an unopened bottle out of the pack. **Reset progress** and **Playtest sessions** are for playtests (see **Running a playtest** below).

Click **💾 Save as defaults** to write your settings to `config/tuning.json`. The previous file is kept as `config/tuning.backup.json`. **↺ Revert** reloads the saved defaults.

## Where things live

| What | File |
|---|---|
| Tuning defaults (feel, scene, sound choices) | `config/tuning.json` (code fallbacks in `js/tuning.js`) |
| Prize table (cap text, weights, fine print, awards) | `config/prizes.json`, with editing notes at the top of the file |
| The prize catalogue: editions, items, prices, fine print, effects | `config/catalogue.json`, with editing notes at the top of the file (its memory is `js/catalogue.js`, its pages are `js/catview.js`; `tools/sim-catalogue.mjs` estimates how long each item takes to earn) |
| The tester lock: who gets in, and the codes (as hashes) | `config/access.json` (the lock screen is `js/gate.js`; set codes with `node --no-warnings tools/access-code.mjs "YOUR-CODE"`) |
| Bottle types (numbers, colours, how often, which pack they unlock in) | `config/bottles.json`, with editing notes at the top of the file (loaded by `js/bottles.js`) |
| Achievements: the proof of purchase stamps (names, conditions, hidden or not, rewards) | `config/achievements.json`, with editing notes at the top of the file (score kept by `js/stamps.js`; `tools/sim-stamps.mjs` estimates how many a new player earns) |
| Prize pictures and screen art | `assets/img/prizes/` with `prizes.json`, and `assets/img/ui/` (written by `tools/import-prizes.html` from `../prizes` and `../ui`; `loadPictures` in `js/catalogue.js` reads the list) |
| Label art on the bottle: front label, neck label, cap top per type, and the promo sticker | `assets/img/kits/` with `kits.json` (written by `tools/import-kits.html` from `../labels/kits`; loaded by `js/kits.js`, cut by `js/kitslice.js`) |
| Wide flat labels for the six-pack panel and the album | `assets/img/labels/` with `labels.json` (written by `tools/import-labels.html` from `../labels`) |
| What each thing in the room is worth, says and sounds like | `config/targets.json` |
| Where the things in the room stand | `config/room.json` (edit it in the game: Room layout) |
| The empty room, and the sprites with their hit shapes | `assets/img/room-empty.webp`, `assets/img/targets/` (written by `tools/import-art.html`) |
| Impact sounds for the rounds | `assets/audio/impacts/` (copied from `../audio/impacts`) |
| Bottle rocket recordings, if any | `assets/audio/impacts/rockets.json` and the files it lists (written by `node tools/import-rockets.mjs` from `../audio/impacts`; without them the sounds are made in `js/audio.js`) |
| Sparks, smoke, the fireball, the slingshot and the power gauge | `js/fxlayer.js` (a flat canvas over the 3D view; the rockets and the backpack themselves are in `js/main.js`, the backpack's fan in `js/hud.js`, the scorch marks in `js/backdrop.js`) |
| Radio music: instrumental loops, full songs, jingles, station idents | `assets/audio/radio/` with `radio.json` (written by `node tools/import-radio.mjs` from `../audio/radio`; played by `js/radio.js`) |
| Where each instrumental loops | `config/radio.json`, with notes at the top of the file |
| Cassette singles: which are owned and the count for each brand | `js/cassettes.js` (the tape deck is `js/tapedeck.js`; playing one is `playTape` in `js/radio.js`; the rare cap is `free-cassette` in `config/prizes.json`) |
| Room tone | made in code in `js/roomtone.js`; a file in `assets/audio/ambience/` (imported from `../audio/ambience`) replaces it |
| Cap text printing (5x7 dot font, print flaws, `{count}` placeholder) | `js/dotmatrix.js` |
| Sounds | `assets/audio/` (every file, the download it was cut from and the sounds made in code are listed in [SOUNDS.md](SOUNDS.md); copied from `../audio`; the burps `burp_01`-`burp_09` are the MP3s from `../sfx/burp`, in the same order as that folder, `heart_01`-`heart_04` are the files from `../sfx/heart`, `flush_01`/`flush_02` are the two toilet flushes and `pee_01`/`pee_02` the other two files from `../sfx/flush`, `run_01` is from `../sfx/Running` and `door_01` from `../sfx/doorslam`) |
| Old room picture (only for lining things up in the layout editor), cap reference | `assets/img/` |

## The prize table

The numbers behind the rewards are at the top of `config/prizes.json`: `economy` (base points per cap and the streak and squirm bonuses; the clean pop bonus is in the tuning panel), and `letters` (the word to spell and its reward). The mail-in prizes and their prices are in `config/catalogue.json` (see **The prize catalogue** above). A cap with `letter` is a letter cap, and `collect: true` puts a won prize on the prize board.


Each entry in `config/prizes.json` has the printed `lines`, a `size` (big or small) and a `weight`. A weight is relative: an entry with 300 comes up ten times as often as one with 30, and 0 means it never comes up at random. Optional fields: `finePrint` (HUD only), `win` (the prize name under YOU WON!), `award` (`cents`, `points` or `bottles`), `next` (the cap that always follows), `smudged`, `onlyIf: "highHeartRate"` (only comes up when your heart rate is 135 BPM or higher), and `table` (which bottles draw this cap: leave it out for the main table, `"table": "fun"` for the MINI's fun size caps; a bottle type picks its table with `prizeTable` in `config/bottles.json`). With the starter weights about 86% of caps are losers. If a line is too long for its size, the browser console says so and it prints smaller.

## The tester lock

The live site opens on the underside of a bottle cap: **TESTERS ONLY. LOOK UNDER YOUR CAP.** A tester types the code you gave them and the cap pops off into the game. A wrong code gets PLEASE TRY AGAIN; five wrong codes in a row get a 15 second wait.

- **Set the code.** `node --no-warnings tools/access-code.mjs "YOUR-CODE"` writes it into `config/access.json` and switches the lock on. Push the change and the live site asks for it. Codes need at least 6 letters or digits and ignore capitals, spaces and dashes, so it can be said out loud.
- **Send a link instead.** `https://<your-site>/?cap=YOUR-CODE` lets the tester straight in and then tidies the address.
- **It remembers.** A browser that got in once is not asked again, until that code is taken out of the file. Changing the code locks everybody out until they have the new one.
- **Several codes.** `--add "CODE" name` adds one beside the others (one for each group of testers, say), `--remove name` takes one away, `--list` shows the names, `--check "CODE"` tries one, `--off` and `--on` switch the whole lock.
- **Your own machine is never locked.** On `localhost` and `127.0.0.1` the game starts as before. Add `?lock` to the address to see the lock there: `http://localhost:5173/?lock`.
- **The code is not in this folder.** The file holds a salted hash of each code, so keep your own note of the codes you hand out. The names of the codes are readable by anyone.
- **What it is not.** It is not security. The site is static, so anyone who goes looking can read the game's files or step round the lock. It keeps out people who stumble on the address, which is what a playtest needs. For a real lock the game would have to be hosted somewhere that checks a password before it sends the files.

## Put it on GitHub Pages

1. Create a GitHub repository and upload the **contents of this `game` folder** to it (so `index.html` is at the top level).
2. In the repository on GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, choose `main` and `/ (root)`, then **Save**.
3. After a minute the game is at `https://<your-user>.github.io/<repo-name>/`.

Everything is static, so no server is needed there. On the hosted version, **Save as defaults** keeps your settings in that browser and downloads a `tuning.json`. Put that file in `config/` and upload it to make it the default for everyone. **Save bottle types** downloads a `bottles.json` the same way.

## Tech notes

- Three.js 0.187 and lil-gui 0.21 are included in `vendor/`, so there is no build step and nothing is fetched from the internet.
- The bottle, cap and opener are built in code. The cap's metal top and liner are cropped from the reference sheet at runtime, and the text is printed onto the liner when each cap is made.
- The room is drawn as its own flat scene (picture, shadows, sprites). The blurred copy runs on the GPU and is redone only when something changes; the sharp one is redrawn every frame during a round.
