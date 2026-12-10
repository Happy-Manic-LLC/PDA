# Please Drink Again: prototype

Milestones 1 to 4: the open, the loop, the pressure, the run and the rewards. You lever a crown cap off a cold bottle, it pops onto the desk, you flip it to read what you won (usually nothing), the bottle gets drunk and the empty tossed away for a 5 cent deposit, and the next one comes up. Six bottles to a pack. Every bottle adds caffeine, and the faster your heart goes, the harder it is to keep the opener on the cap. And everything you drink ends up in your bladder: how many bottles can you get through before you have to run to the bathroom?

## Run it

You need [Node.js](https://nodejs.org) (any recent version). From this `game` folder:

```
npm start
```

This opens the game in your browser at http://localhost:5173. You can also double-click `start.bat`. Stop it with Ctrl+C in the window.

Opening `index.html` directly from disk will not work, because browsers block loading the sounds and images that way.

**A browser that cannot draw it.** The game needs WebGL 2 (see **Tech notes**). A browser that will not start it, because hardware acceleration is off, the graphics driver is one the browser has blocked, or the machine is locked down, used to show an empty page with the reason only in the console. It now shows a page headed **NO 3D, NO BOTTLES** that says so and lists what to try (turn on hardware acceleration, another browser, a newer driver, another device), with a link to a WebGL 2 test page, a **TRY AGAIN** button and, small at the foot, what the browser itself said: that line is the thing to ask a player to send you. To look at the page on a machine that works, add `?nogl` to the address.

**On a phone.** `npm run phone` starts the same server so that other devices on your Wi-Fi can reach it, and prints the address to type into the phone (something like `http://192.168.1.20:5173`). A phone can only play: saving tuning, the room layout or art still works from this computer alone, and the `tools` pages do not open from a phone. The tester lock applies to a phone, so have a code ready. Use plain `npm start` the rest of the time. See **Phones and touch** below for what changes on a phone.

## Play

### The opening

- The first time you play, the game opens close on the magazine on the desk, with one coupon on it: **CLICK TO ENTER**. Click it (or anywhere, or press Space). A browser plays no sound before a click, so the click comes first; then the ad plays with sound. Three lines come down, each with a thunk and a jolt: WIN A FIGHTER JET! / FOR ONLY 7,000,000 POINTS / and a real bottle cap with JUST DRINK. printed in it, in the same dot lettering as the caps you open. The radio comes in as the cap lands, and the game starts by itself about two seconds later (another click skips ahead). The first cap you open then answers it: PLEASE DRINK AGAIN. The timings and the radio's early start are under **Tab > Opening ad**; add `?intro` to the address to see it again on a save that has already played.
- The view pulls back to the desk, a six-pack lands and the first bottle comes up into your hand. Its cap is always PLEASE DRINK AGAIN, and when you read it the game's title stamps on screen.
- The HUD builds up as you go: the jet panel appears with your first points, cash with your first deposit, the letter strip with your first letter or prize. The heart monitor and bladder gauge already wait until they're needed.
- The six-pack comes to the middle of the desk (the stage) when it is time to pick a bottle, and is put away the rest of the time (see **Screen layout** and **Bottle types and the mixed six-pack**).
- Coming back later (with saved points or prizes) skips the opening and shows a WELCOME BACK banner with your points and the next mail-in prize. **Play the opening again** in Debug (or `?intro=1` at the end of the address) shows it again.

### Each bottle

- You hold the bottle up in your left hand. Move the opener to the front-right edge of the cap. It snaps on and a glint appears.
- Swing the opener across the bottle and it dings the glass (higher on the neck, duller when full).
- Hold the mouse button and drag up to lift the handle. Let go early and the cap springs back.
- After the pop you set the bottle down on the desk, and the cursor turns into a grab hand. Grab the cap to flip it and read it. Click again to put it down.
- Then the bottle is drunk (about a second, with a glug), the empty is tossed off the left edge of the screen and lands out of sight with a clunk of glass, for the deposit, and the next bottle comes up into your hand. (The crate of empties that used to be painted at the lower left is gone from the room picture. Put a crate sprite at `../targets/crate.png`, intact on the left and destroyed on the right, run `tools/import-art.html`, and it stands at the lower left of the desk and the empties go into it: see **Bring in new art**.) After the last bottle of a pack, a new six-pack lands.
- HUD: cash and deposit ticks (top left), the GRAND PRIZE points card with its jet and progress bar (top right), the FIGHTER JET letters under it, SETTINGS under the cash, and STAMPS, PRIZES, RADIO in a row under the letters (the boom box is on that side of the room), one body card down the left edge (bladder, bottle count and best run, heart rate, RUN!), a notice slot at the top centre (the cap dare, or a starburst for wins and news) and one message strip at the bottom centre. See **Screen layout**.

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
| **TRUNK TEMP** (warm) | Arrives already shaken, and the glass is dry: no condensation, no drips. Tap it until it settles (about 6 taps: each tap on a warm bottle counts twice, **Warm: each tap settles it this many times more**), wait it out (about 10 seconds, 2.5 times slower than a bottle you shook yourself), or open it anyway and take the foam-over. | Winning caps come up 50% more often. |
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
- **One message strip.** Hints, prompts and brand descriptions all show in the one strip at the bottom centre (see **Screen layout**). It lies over the very bottom of the bottle in your hand, where the sticker and the top of the front label are, for as long as it has something to say. (The two bars that used to step aside to the bottom right are gone.)
- **The wide flat labels** (the first batch of art) are not put on the bottle: that format does not suit the bottle's shape or the cap view. They are used flat in the six-pack panel, and kept at full size in `assets/img/labels` (listed in `labels.json`) for the label album.
- **Try a type whose art has not arrived:** tuning panel > **Labels & arrival** > **Made-up kits** dresses every type that has no kit in a stand-in drawn from its name and colours (or open the game with `?kits=demo` on the end of the address). It is only for looking; nothing is saved.

### The pressure (milestone 3)

- **Caffeine and heart rate.** Each bottle you finish adds caffeine, which wears off over time. The heart rate is on the body card at the left edge, with the BPM and an ECG trace; it is faint until 125 BPM, where your heartbeat starts to matter (yellow, then red from 140), and faint again once you calm down. Some caps only turn up when your heart rate is 135 or higher.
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
- **Pack receipt.** After the last bottle of a pack a receipt comes up on the stage, alone: bottles opened, slips, foam-overs and average time for this pack, stamps earned, the order you chose (once there is more than one kind of bottle) and the three stamps you are closest to. The pack number on it counts every pack you have ever finished. It waits for **Next six-pack** (or Enter or Space); then the new six-pack arrives on the stage. The totals for the whole sitting, the session time, the heart rate and the brand by brand counts are at the end of the stamp booklet, under **THIS SITTING**.

### The run (milestone 4, part 1)

- **Bladder.** Every bottle you finish fills about 6% of your bladder (about 17 bottles to bursting). The gauge stays hidden until you are a third full, then slides in with a FILLING UP… banner. It doesn't land at once: the striped part of the gauge is what you have drunk that hasn't got there yet, so it keeps filling after you stop (caffeine speeds it up).
- **Gotta go.** From 50% your leg starts bouncing and the view jiggles. From 80% the gauge turns red, you squirm in your chair and the **RUN!** button flashes.
- **Run for it.** Press **R** (or click **RUN!**) whenever you like once the gauge is showing. You run down the hall (faster if you left it too late), the door slams, there is some relief, you flush it yourself, and you get the run card: bottles this run, how full you held it to, best run, slips, foam-overs, peak heart rate and time. **Back to the desk** starts a new run with an empty bladder, a bit less caffeine and a lot less fullness.
- **Flush it yourself.** After the relief a flush handle shows in the middle of the dark screen. Press it and drag it down: it turns about its round end, and at about 60 degrees it catches with a clunk, the flush plays and it springs back. The run card follows. Pull it again before the card comes and the empty tank gives a weak gurgle and nothing else. A hint (**PRESS AND DRAG THE HANDLE DOWN**) shows the first time only. Leave it for 4 seconds and a small note asks *...you gonna flush?* (later notes get more patient, and the last one says how). On a **TOO LATE** run the handle is already jammed part of the way down: it gives a little, clunks, and the card comes by itself. The pictures are `assets/img/ui/flush-base.webp` and `flush-handle.webp`, imported from `../ui/flush-base.png` and `../ui/flush-handle.png` by `tools/import-prizes.html`. Five sliders in **Bladder run > The flush handle**: the catch angle, the wait before the note, the wait before the card, how long the jammed handle holds the screen, and its size.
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
| **Emergency bucket** | 1 use, by itself | Leave the bathroom run too late and the bucket takes the blame: no laundry bill, and the card is stamped SAVED BY THE BUCKET. Then it is gone. While you have one, a small bucket sits under RUN! (beside it on a phone) to say you are covered; clicking the bucket in the backpack makes it hop. | saves the 150 cent bill |
| **Wrist brace** | always on | The calm gap between heartbeats is a little wider. | 15% wider |
| **Bottle rockets** | 3 uses, in shooting rounds | Press **F** (or click the big yellow rocket button, bottom left in a round) to light one, then throw: that shot blows up everything near where it lands. Three different rockets, used in order. See **Bottle rockets** below. **F** at the desk, or in a round with none left, says why nothing happened. | reach 0.12 of the picture's height (BLAST-OFF 1.4 times that) |
| **Digital pet keychain** | toy, click it | It gets hungrier with every bottle you open without feeding it (see **The digital pet** below). While you hold a losing cap, click the pet to feed it the cap (that cap misses the jar): the pet shakes and says FEED ME, and the hint line says so. With no cap in your hand, click it and it eats the last cap out of the cap jar (not from a full jar: those are for the round). Fed or only peckish, it adds points to every cap. | +15 a cap; peckish after 6 bottles, hungry after 12, plays dead after 18 |
| **Fortune ball** | toy, click it | Shake it for a vague word about the cap on the bottle in your hand. The answer comes up printed on a bottle cap, in the same dot-matrix print as the prize caps, just above the toys by the ball itself. One answer a bottle, and it is right about two times in three. Now and then it says ASK YOUR MOM, which is no hint at all. | right 67% of the time, ASK YOUR MOM 12% of the time |
| **Stereo headphones** | toy, click them | While you wear them the radio and your cassettes come in clear: the whole sound in stereo, with none of the small speaker, the room reverb or the lean to the boom box's side, and a little less of the room tone. They go on when the parcel is opened. Click them on the desk to take them off or put them back on; the game remembers which. In the bathroom you hear the speaker through the door as before (the lead does not reach). A broken boom box still warbles in them. **On a phone** the two sounds are set further apart, because a phone's own speaker plays no bass and the bass is most of what the headphones add: there the boom box is duller (nothing above 2300 Hz), roomier and a little quieter, and the headphones are louder, brighter and wider. | clear level 1.1 (measured as loud as the speaker), room tone at 70%; on a phone: speaker top at 64%, reverb 0.4, speaker level 0.8, clear level 1.6, +4 dB above 3 kHz, stereo wider by 0.6 |
| **Slingshot** | always on, in rounds | You shoot with it in place of the bare flick: it is drawn at the bottom of the screen, with a dotted aim line and a power zone about twice as wide. The crosshair sways less, caps fly faster and each hit pays more. See **The slingshot** below. | 40% less sway, 35% shorter flight, +20% points, power zone 0.4 to 3.7 s (bare hand 0.7 to 2.2 s) |
| **Mini basketball hoop** | new target in rounds | It hangs on the wall above the fridge (the room picture has no door). A cap through it pays big, once a round; later ones in the same round pay a fifth. | 1,500 before the round scale, so 330 a swish (396 with the slingshot) |

- **Where they sit.** Things on the desk are sharp and close; things on the far wall (the sticker, the hoop) are small and blurred like the room, and come into focus in a shooting round. Desk prizes hide during a round. The spot is the item's `place` in `config/catalogue.json`: `x` and `y` across and down the room picture (0 to 1), `size`, and `"far": 1` for something on the far wall.
- **Hover.** A prize you can click shows its name and what a click does when the mouse is on it. A count badge shows how many uses are left.
- **The digital pet** has four stages, counted in bottles opened since its last losing cap (so it stands still during a shooting round and a bathroom trip). Its screen is drawn in code, 12 dots by 10 (`js/pet.js`), and all its noises are synthesized square-wave beeps (`pet()` in `js/audio.js`).
  - **Happy** (just fed): a content little face that blinks and bobs. It pays.
  - **Peckish** (6 bottles): a polite two-note chirp now and then, the keychain wiggles, the face looks at you and then at the jar. It still pays.
  - **Hungry** (12 bottles): ruder noises, one at random and never the same twice running (a tiny tummy rumble, a whiny falling note, an off-key wail, an 8-bit sad trombone); its mouth is open with an arrow pointing at it. The points stop.
  - **Dying, as an act** (18 bottles): it clutches its chest, staggers left and right, lies down with X eyes, then a tombstone with a little ghost floating over it, to the first notes of the funeral march. Every so often the scene cuts back to the body, one eye opens to see if you are watching, and it goes back to being dead.
  - **Feeding** it a losing cap fixes it at once at any stage. Fed back from the death scene it springs up with sparkles and a jingle (IT LIVES!), looks embarrassed for a moment, then sulks: no points for the next 3 caps.
  - **Never annoying.** A noise only starts while a bottle is waiting in your hand or being drunk, never within two and a half seconds of a pop, and a pop or a cap being read cuts off one that is playing. Never two closer than 4 seconds. They go through the same volume as every other sound effect. A hungry pet speaks about every 14 seconds (**Pet: how often it nags**), a peckish one half as often.
- **Toys stay out.** The stress ball, the digital pet keychain, the fortune ball and the headphones stand in one row at the right front of the desk, below the cap jar, each always clickable, however many things you own. The row is clear of the catalogue, the stage and the message strip. A toy is one whose `place` in `config/catalogue.json` has `"desk": 1`. The sliders are under **Screen layout > Desk homes** (where the row starts across and down the picture, the gap between toys, and size).
- **The backpack.** It holds what you use up and what works by itself: bottle rockets, antacids, the bucket, the slingshot and the wrist brace. It shows as soon as you own one of them. It stands in the bottom left corner, below the bottom edge of the view: only its top shows, with the zip open a little and two or three of your things sticking out. Open, its things come up in rows of three above it, to the left of the stage. Things on the far wall (the sticker, the hoop) stay in the room, and are blurred with it until a shooting round.
  - Click the backpack, or press **I**, and it opens wider with a zip: the things come up out of it in a fan, as themselves (no token behind them). Click one to use it. A click anywhere else, **Esc** or **I** shuts it. The opener is put down while it is open.
  - Hover shows the name, what it does, and uses left or the rest it still needs. Things that work by themselves are in there too, so you can see you own them and that they are working: the wrist brace and the slingshot are tagged **EQUIPPED**, the bucket and the rockets show their count.
  - While it is open the number keys **1** to **9** use the things in the order shown on them. (With it shut, 1 to 6 still pick a bottle from the pack.)
  - A red badge on the shut backpack counts what wants you: an antacid that would work now. (The pet and the stress ball are out on the desk, where you can see them.)
  - Three sliders under **Prizes that do things**: **Backpack: where, across the bottom of the view**, **how much of it shows** and **size**. The picture is `assets/img/ui/backpack.webp`, imported from `../ui/backpack.png` by `tools/import-prizes.html`. The open zip is made from that one picture: the front panel is cut out along the zip and the rest is lifted behind it. If the picture changes, the cut (the `clip-path` on `#bag .pack .front` in `index.html`) needs redoing by eye.
- **Prize pictures.** Put one picture per prize, on a transparent background, in the project's `prizes` folder (`../prizes`), named by the prize's id or its name (`stress-ball.png`, `emergency-bucket.png`). Run the game, open `http://localhost:5173/tools/import-prizes.html` and press **Import everything**: each picture is trimmed, shrunk to 512 pixels and saved in `assets/img/prizes/`, and `assets/img/prizes/prizes.json` lists them. A prize listed there shows its picture in the catalogue and on the desk. Four have pictures so far: the bottle rockets, the slingshot, the emergency bucket and the stress ball. The six without one (sticker, antacids, wrist brace, digital pet, fortune ball, hoop) are drawn in code in `js/prizeart.js` as the thing itself, shaded, in place of an emoji; they are stand-ins, and a real picture imported under the same id replaces the drawing everywhere. The pet's drawing changes face when it is hungry. Only the three big prizes (go-kart, speedboat, jet) are still an emoji, in the catalogue. The headphones use `assets/img/ui/headphones.webp` (set as their `picture` in `config/catalogue.json`). The same page imports `../ui` (the backpack and the headphones) into `assets/img/ui/`. It skips `boombox-panel.png`: the music player is drawn in the page, not from a picture.
- **The fortune ball's picture is still to come.** Until it does, the answer is shown on a drawn bottle cap. When `fortune-ball.png` arrives, import it and give the item a `window` in `config/catalogue.json` saying where the blank cap is in the picture, for example `"window": { "x": 0.58, "y": 0.58, "size": 0.26 }` (the cap's centre and width as fractions of the picture; add `"ink": "light"` for a dark cap). The answer is then printed on that cap. The numbers will need setting by eye.
- **A sprite sheet still wins.** A sheet named after the prize id in `../targets` (intact on the left, destroyed on the right), imported with `tools/import-art.html`, is used before the picture.
- **Old saves.** The keychain a player already owned becomes the digital pet. The hat, shirts, sunglasses, jackets, boombox and bike from step A are no longer printed; a player who owned one keeps the count but it shows nowhere.
- **Not heard, not felt.** The headphones' clear sound was matched to the speaker by measuring loudness (six files, 4 to 9 dB apart before the match), not by ear: the bass the speaker hides may make it feel louder. The phone's own settings for the two sounds were set the same way, by measuring through a made-up small speaker (four files: the headphones came out about 4 dB quieter than the boom box before, 1.5 to 4.5 dB louder after), not on a phone and not by ear; the sliders are in the tuning panel under **Radio (music from the boom box) > The speaker and the mix**, with a tick box to hear them on a computer. With earphones plugged into the phone the same settings apply, and may be more than is needed there. The pet's beeps, the squeeze, every rocket sound (fuse, whistle, scream, boom, crackle, the car alarm and the dog), the backpack's zip and the slingshot's creak and snap were built without being listened to, and the toy clicks, the backpack and the slingshot's pull were tested with scripted clicks. They need an ear and a hand.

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

### The cap writer

Somebody at the bottling plant writes every cap, and some of the caps talk back. You never learn who. The cap writer has no name, and is never "he" or "she" anywhere in the game, the code or these notes. The boss is MY BOSS on the writer's caps and MANAGEMENT when the company speaks. Some caps are signed "- ME".

**The arc.** It goes by bottles opened since the writer arrived, kept in the save (a save from before the writer starts at act 1):

| Act | From bottle | Who they are | Share of losing caps |
|---|---|---|---|
| 1, the trainee | 0 | polite, helpful, on script: tips and company cheer | the opening run, then about 1 in 2 |
| 2, the jabs | 25 | funny and rude about how you play; more dares | about 1 in 3 |
| 3, the confessions | 80 | the story of the job, told in order; mood swings; things turn up off the cap | about 1 in 2 |
| 4, the tip-off | 200 | on your side: what the plant does not want printed | about 1 in 2 |

**The opening run.** On a new save the losing caps are scripted, in this order (prizes fall where they fall, and do not use up a step): PLEASE DRINK AGAIN; WELCOME! I WRITE THESE.; TIP: READ EVERY CAP.; a true tip about something you have not done yet; YOU'RE STILL HERE!; YOU HOLD THAT OPENER LIKE A RACCOON.; PLEASE DISREGARD PREVIOUS.; (IT WAS TRUE, THOUGH.); another true tip; KEEP OPENING. I'VE GOT MORE.; the first dare; and the answer to that dare. The script is the `opening` list in `config/capwriter.json`. A save that had already opened more than 12 bottles keeps its count and skips the run.

**Three caps jump the queue** the first time each thing happens (not in the middle of the raccoon and its correction): your first clean pop (NICE ONE. I SAW.), your first slip (I SAW THAT.), and the first cap after your first bathroom trip (OH GOOD. YOU'RE BACK.).

**Less repetition early.** For your first 30 bottles no cap text comes twice in a row and PLEASE DRINK AGAIN is at most one cap in four; another plain loser takes its place (a prize stays a prize). After that the prize table's own odds apply, so the hidden stamp for PLEASE DRINK AGAIN four times running is still there to be had. A writer cap in between no longer breaks that run.

**The mood** is for one visit only: 100 at the start, 2.5 off with every bottle (up to twice that when your heart is racing), 25 back after a bathroom trip. The act sets how strange the writer may get; a low mood makes swings, threats and episodes more likely inside that.

**What they write**

- **Tips** (acts 1 and 2). Each one is true of the game as it is built, and only comes up while you have not yet done the thing it teaches.
- **Reactive and memory caps.** Something you just did (three sloppy pops, a foam-over, a round with no hits, the same brand first three packs running) for the next few caps only.
- **Story beats** (acts 3 and 4): 21 of them, in order, about one every 6 to 10 losing caps, never skipped and never repeated. They are kept on the **NOTES FROM THE PLANT** page of the stamp booklet (B), with blanks for the ones to come. One beat says the writer hid a good cap for you: a small prize is then under one of the next 3 losing caps.
- **Swings and whiplash** (act 3 on): a line and its opposite on the next writer cap.
- **Threats**, absurd and domestic. NEXT CAP IS A LOSER. WATCH. is followed at once by TOLD YOU; if the next cap was a prize, the prize moves to the cap after and is never lost.
- **Dares** (the first ends the opening run; then act 2 on): one small challenge at a time, on a CAP DARE sticker while it is on. A dare about your next pop is answered by the cap that comes off that bottle. Winning pays a few points; losing gets a roast and nothing else. A dare is only offered when it can be done (the TV dare needs the TV standing).
- **Teasers** for things that are not in the game yet (their own pool, with a tick box).
- **Corrections and MANAGEMENT**: the company voice, after a rude cap or at the end of an episode.

**Episodes** are runs of caps in one state, one at a time, none in act 1, short and rare in act 2:

| Episode | Set off by | Caps | The print |
|---|---|---|---|
| manic | a hot streak, a big round, a big win | 3 to 5 | heavy ink, bigger letters, crooked, the last ! running off the edge |
| crash | always follows manic | 2 to 4 | faint, small, sagging |
| rage | a slip, a foam-over, a missed round | 1 to 3 | slammed and smeared, tilted, a dent in the liner |
| paranoid | nothing (acts 3 and 4) | 2 to 3 | tiny, tucked against the edge, a word scratched out |
| clingy | bladder past 80%, leaving for the bathroom, coming back after days away | 2 to 3 | plain |

During an episode nearly every losing cap is the writer's. Swearing is stamped out by the plant's filter: a `#` in a line prints as a solid block.

**Off the cap** (acts 3 and 4, rarely, once a visit at most, never while you are levering): the hint bar reads "I can write down here too.", or the fine print under one thing in the catalogue reads "I wouldn't.", or the six-pack card gains a row "Watched by: me". A couple of seconds, then it is as it was.

**Stamps.** A secret stamp for the first writer cap read in each act.

**The rules**

- A writer cap takes the place of a **losing cap only**. PLEASE DRINK AGAIN stays the most common loser.
- No line comes twice in one visit. A line marked `once` never comes again at all.
- Insults are about how you play and what you are doing to your body. Never looks, who you are, or anything outside the game. Lows are about the job and the caps.
- A writer cap pays the same base points as any loser and goes in the jar like one.

**Adding lines needs no code.** Every line is in `config/capwriter.json`, one per line of the file, and the top of that file explains each field: `id`, `type`, `acts`, `mood`, `episode`, `when` (conditions), `text` (lines split with ` / `), `next` (what follows), `once`. A new feature gets its lines the same way, with conditions such as `"after": "open:golden"` (you just opened that brand), `"after": "first:use:stress-ball"` (the first time you use a thing), `"owns": "wrist-brace"`, `"seen": "golden"` (that brand has turned up in a pack), `"after": "pop:sad"` (you popped the sad balloon), `"after": "balloon:escaped"`, `"after": "hit:captain"` (you shot down a captain), `"after": "pet:hungry"`, `"after": "pet:dying"`, `"after": "pet:revived"`. A line with `"jump": true` goes on the very next losing cap. Placeholders: `{count}` `{total}` `{slips}` `{streak}` `{brand}` `{days}` `{time}` `{nth}`. A line is printed big if it fits 3 lines of 9 letters and small otherwise (4 lines of 13); the game warns in the console about a line that fits neither, and about one that says he or she. Brands have a `short` name of at most 9 letters in `config/bottles.json` for `{brand}`. **Reload prizes.json** in Debug reads the lines again.

**Sliders** are in the **The cap writer** folder: where each act starts, how many bottles the early no-repeat rule lasts and how far apart PLEASE DRINK AGAIN is kept in it, the share of losing caps in each act and during an episode, how far apart the story beats and the dares are, the dare bonus, how much the print changes with the mood, how often and how long the words leave the cap, and the teasers tick box. How readily each episode starts, and how long it runs, is `settings.episodes` in `config/capwriter.json`.

**To test**, in **Debug**: set the bottles since the writer arrived or jump to any act, set the mood, start any episode, send the words into the hint bar, the catalogue or the six-pack card, force the next cap to any line or to the next story beat, skip the opening run, and reset everything the writer remembers (the opening run then plays again).

`node tools/sim-capwriter.mjs` plays a few hundred players with the real lines and prints how long each act takes to reach, a new save's first 40 losing caps, when the opening run ends, the writer's share of the losing caps, how many episodes a visit has, and how long the lines last. Give it the seconds per bottle to try another pace (`node tools/sim-capwriter.mjs 20`). At a bottle every 14 seconds, with rounds and bathroom trips, the opening run is over after about 6 minutes, act 2 starts after about 8 minutes of play, act 3 after about 23 and act 4 after about 58.

### The cap jar and shooting rounds

- **Losing caps go in the cap jar.** A glass jar with a slotted zinc lid stands on the desk at the right, above the toys (it shows up with your first loser). Click a loser and it flies over, drops in through the lid with a clink and stays there: the jar fills up with the caps you lost, each showing its brand's top or its liner. The caps in it are pictures of the real caps (each brand's printed top, or the liner with its dot-matrix print, made from the 3D cap when it is first needed), in a glass jar with a zinc screw lid. A strip of tape on the lid keeps the count (**4/6**). Winning caps go in a tidy row at the left front of the desk, beside the backpack, at about half size (the row holds four; the oldest makes way). Three sliders under **Cap jar & shooting rounds**, starting **The jar on the desk:** (across, down, size).
- **A full jar (6 caps) is a shooting round.** The jar shakes and rattles when the last cap lands, and the round starts once the next bottle is in your hand. The bottle steps aside and the view pushes in on the room, sharp, with no blur. The corner stickers get out of the way.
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
- **The fly.** Most rounds a fly buzzes in, wanders the room, lands now and then, and leaves after a few seconds. Swat it for 300 points (times your combo). It is drawn in code (`drawFly` in `js/movers.js`).
- **Moving targets.** Each round also gets one wave of them, or two from the third round on, picked at random from the recipes in `config/movers.json` (later rounds can get the bigger ones). They float in front of the room, so a cap aimed at one hits it and not the thing behind; they keep moving, so nothing stays covered. A throw still costs one cap.
  - **Balloons** are pictures in five colours (red, blue, yellow, green, purple: `../targets/movers`, packed into `assets/img/movers/balloons.*` by `tools/import-movers.html`, **Import the balloons**). They drift in from the sides or rise from behind the chair, the bed or the crates with a slow bob and a slight tilt, trailing an off-white thread from the knot, and float off after about 11 seconds. Each has one trait, which sets how it moves and pays: **happy** (yellow: the easy one, 60), **sad** (blue: sinks slowly, 120, and pops with YOU MONSTER), **smug** (purple: steps aside from the first cap thrown at it, 110), **nervous** (green: speeds up while the crosshair is on it, 90), **asleep** (red: drifts slowly, 70; popping it wakes the rest and they scatter). Some carry a saying in place of a face (70, any colour): the list is `sayings` in `config/movers.json`. From act 3 of the cap writer's story a rare yellow one carries the plant's printing: I CAN FLOAT NOW.
  - **The faces** are deadpan, printed in black ink and a little worn, curved slightly round the balloon: two solid upright ovals for eyes set wide, and one short straight mouth a little off level and off centre. Each balloon gets one of five at random: flat, the mouth tilted the other way, a shorter mouth, one eye smaller, a tiny round mouth. They never smile or look scared. Two things change: when a cap is thrown near one, its eyes slide toward where it went and stay there; after a near miss its mouth is the tiny round one for a second. The sayings are in bold white letters edged in black, so they can be read at a glance (a balloon with a saying is a bit bigger, more so on a phone). (`drawFace` and `EXPRESSIONS` in `js/movers.js`.)
  - **A pop** is a sharp bang and a white ring; the balloon bursts into a few shreds of rubber in its own colour, which fall to the desk with its string. Balloons nearby jolt and back away (their faces do not change). One cap pops every balloon it touches, with a bonus for each after the first. **A bottle rocket** pops every balloon in its blast, one after another.
  - **Paper airplanes** (280) are folded from catalogue pages. They cross the room fast, weaving, usually with one loop. A hit crumples one and it spirals to the floor.
  - **Parachute army men** drift down from the ceiling, swinging like a pendulum from the top of the canopy. They are pictures (`../targets/movers`, packed by `tools/import-movers.html`), in five ranks, each with its rank on the canopy, the helmet and the chest. A hit on the canopy or the man parts them: the canopy folds up and flutters down slowly, and the body drops fast, lands on the desk with a plastic clatter, bounces and lies there. One nobody hits never lands on the desk: it sinks behind the desk's far edge, to the floor of the room, and is gone (only the part above the edge can be hit).
    - **Rank sets value and difficulty.** A private is common, slow and pays the least; each rank up is rarer, a little smaller, a little faster and pays more: private 90, corporal 110, sergeant 135, lieutenant 165, captain 200 (before the round scale, like every number here: a captain shows as about +44, more with a combo or the slingshot). About 4 soldiers in 10 are privates and 1 in 16 is a captain. All four numbers for each rank are sliders.
    - **The popup names the rank**: CAPTAIN +44. So does the label under the crosshair.
    - **Sounds** (`assets/audio/movers`, from `reference/Sound`; each one a role in **Tab > Sound**, with every file on or off): balloon pops (the synth one is only used if they are all off); the sad balloon lets out a little whine as it pops; the smug one squeaks as it dodges; the first balloon of a round is heard being blown up; an army man grunts when hit, and a bugle plays when a lieutenant or captain goes down; the first army man of a round drops in with a war chant or a battle cry.
    - A wave can ask for ranks of its own in `config/movers.json` (`"ranks": ["lieutenant", "captain"]`); the wave **an officer and his men** (from round 3) does.
  - Points are before the round payout scale, and the combo applies. All the moving targets together pay at most 2,200 of those points a round, which keeps a round inside what it paid before.
  - The paper airplanes, the fly and the balloons' faces are drawn in code, so a face or a shape is one small function in `js/movers.js` (`drawFace`, `drawPlane`, `drawFly`). The balloons and the army men are pictures.
- **The round card** shows your score, hits, best combo, things hit and broken, whether you got the fly, how many balloons, paper airplanes and army men you got of those that came, your best round, and how many kinds of thing in the room you've ever hit. It can stamp it **PERFECT!**, **NEW RECORD!**, **SHARPSHOOTER!** or **NOT EVEN CLOSE**.
- **First round.** A one-line hint tells you to hold the button to steady your aim and let go to throw. It goes away with your first hit and only comes back if you stand there 5 seconds without throwing.
- What each thing is worth, what it says, its sounds and how it reacts are in `config/targets.json` (notes at the top of the file). Where each thing stands is in `config/room.json`, which you edit in the game (see **The room** below).
- The old throw-on-the-spot cap fling is still there, off by default: **Throw each loser right away** in **Cap fling (old)**.

### Proof of purchase stamps (achievements)

- **What they are.** Achievements, shown as stamps in a collector's booklet. There are 31, of three kinds: **skill** (blue ink), **discovery** (green) and **failure** (red). Progress is kept in the save, over every visit.
- **Earning one.** The stamp slams down in the middle of the screen: it drops in big, lands with a thunk, a ring of ink and a small screen shake, shows the stamp's name, its reward and your count for a second and a half, then shrinks away into the **STAMPS** button, which ticks up as it arrives. It never stops the game and clicks pass straight through it. Because it lands over the bottle, it picks its moment: never while you are levering or twisting a cap, never while the opener is at the cap or the mouse is held down on a fresh bottle, never while you are reading a cap or the title is up, and not until about a second after a pop. Two earned together land one after the other. The points or cents are yours the moment it is earned; only the slam waits.
- **Tuning the slam.** **Stamps (the slam when one is earned)**, just above Debug in the tuning panel: how long it stays, its size, how far down the screen it lands, the screen shake, and the wait after a pop. **▶ Slam a test stamp** shows one without earning anything. The thunk has its own folder with the other synthesized sounds (**Stamp thunk**).
- **The booklet.** Press **B** (or click **STAMPS**, which appears with your first stamp). Every stamp is there: earned ones are inked with the date; the others show their name, what it takes, the reward and a progress count where there is one. Hidden stamps show **? ? ?** until they are earned. **B**, **Esc** or **BACK TO THE DESK** shuts it. It does not open during a shooting round, a bathroom run or while you are levering.
- **Next goals.** The six-pack card (end of every pack) ends with **NEXT STAMPS**: the three unearned stamps you are closest to, with their progress. Hidden stamps are never listed there. It also has a **Stamps earned** row, this pack and this session.
- **Rewards are small**: 10 to 150 points or 5 to 25 cents each. All 32 together pay 1,620 points and 55 cents; a cap pays 10 to 40 points before bonuses and a bottle 5 cents.
- **The list** is `config/achievements.json`, and adding or changing a stamp needs no code: the notes at the top of that file explain how to write a condition (something that happens, or a number the game keeps), list every event and number there is, and say how hidden stamps and rewards work. **Never change an `id`**: earned stamps are saved by id, and the ids are what will map to Steam achievements.
- **How many a new player earns**: `node --no-warnings tools/sim-stamps.mjs` plays a few thousand made-up new players against the real config files and prints how many stamps they have after ten minutes, and which. It is a model (its guesses about players are at the top of the file), not a measurement; the playtest log's **Stamps earned** row is the measurement.

| Stamp | What it takes | |
|---|---|---|
| **Skill** | | |
| CLEAN LIVING | 10 clean pops in a row (a pop that is not judged neither counts nor breaks it) | |
| STEADY HANDS | A clean pop above 160 BPM | |
| GOLD STANDARD | A clean pop on a JACKPOT GOLD | |
| SHARPSHOOTER | Hit something with all six caps in one shooting round | |
| PARTY'S OVER | Pop five balloons in one shooting round | |
| AIR SUPERIORITY | Hit a paper airplane | |
| CHAIN OF COMMAND | Shoot down an army man of every rank, private to captain, in one sitting (the count starts again when the page is opened) | hidden |
| GOOD OWNER | Keep the digital pet from going hungry for 30 bottles in a row | |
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
| DRAMA | Let the digital pet get to its death scene | hidden |
| FELL FOR IT | Try the opener on an EZ TWIST three times | hidden |
| PLEASE DRINK AGAIN | Get that cap 4 times in a row | hidden |
| PALPITATIONS | Reach 180 BPM | |

### The radio and the room tone

Background sound, underneath everything else. Both start a moment after your first click, and neither holds up the first load.

- **Room tone.** A quiet afternoon: birds outside the window, a lawnmower a few gardens away, the mini fridge humming on and off. The lawnmower is not there all the time: it runs for about a minute (**Lawnmower: seconds it runs each time**, 55, give or take) and then there are about four minutes of quiet (**Lawnmower: minutes of quiet between**; 0 = it never stops, as before). The first one starts 40 to 110 seconds into a visit. How it fades in and out was not listened to. It is made in code (`js/roomtone.js`). Put a recording in the project's `audio/ambience` folder and import it (below) and that file loops in its place.
- **The radio.** Music from the boom box, through a small speaker: mono, thin (330 to 3,600 Hz), a little squashed, with some room reverb, and placed on the boom box's side of the room.
- **What it plays.** Instrumental loops are the bed: each one goes round 3 or 4 times. About one music item in five is a full brand song with vocals instead (never two in a row, never first). Between music items there is an ad break: one 20 second brand jingle. Nothing plays twice in a row, and every join has a short burst of static. Station idents play after a jingle when there are any (there are none yet).
- **Your bottle picks the ad.** Open a brand that has a jingle and its jingle is the next break, at most once every 3 minutes.
- **Shooting rounds** play the loops with `action` in their file name (the two action-rock ones); the other six (hip-hop-groove, instrumental, lazy-afternoon) play while you open bottles. A full song cut off by a round carries on afterwards from where it was.
- **The mix.** The radio dips for half a second on every pop and when a cap is read. It goes through the same muffling as the rest of the room, so it fades as your heart rate climbs. In a round it opens up (150 to 8,000 Hz) and is a third louder. On a bathroom run it is muffled a little as you leave and heavily once the door shuts.
- **The boom box.** Hit it in a round and the radio skips to the next item with static. Destroy it and the radio is warbly and thin until your next bathroom trip (the boom box in the picture is repaired at the next round as always; the sound is not).
- **Your controls.** **SETTINGS** in the button row under the cash tag opens the settings menu, where the music volume slider and **Mute the radio** are (see **Settings** below); **M** mutes the radio too, and so does POWER on the tape deck. The setting is remembered in the browser, and **Reset progress** leaves it alone.
- **Loading.** The file list is tiny. After the game starts, the loops and jingles (about 5 MB) are fetched in the background; a full song is streamed only when it comes on (on the radio or from a cassette). So the 28 MB set never slows the first load.
- **Loop points.** The eight instrumentals are 20.7 second cuts, not a whole number of bars, so playing one end to end would stumble at the join. `config/radio.json` says where each one loops (`start`, `period`, both in seconds, on whole bars) and how it joins (`fade`, or `overlap` for a file that starts softly). Two of them (instrumental-01 and -02) stop about 0.2 seconds short of their last bar, in the original recordings too, which left a short silence before every repeat; `fill` covers it by crossing over, just before the file runs out, to the same music from half a beat earlier. A file not listed there loops end to end. Notes are at the top of that file. **⟲** next to each instrumental on the Sound page plays just the join.
- **Tuning.** On the **Sound** page: **Radio (music from the boom box)** has the volume, **How often a full song plays**, how many times a loop goes round, the brand jingle gap, the static, and which file names count as round music. **The speaker and the mix** has the speaker's band, reverb, the dips, and the round, bathroom and broken sounds, with buttons to break and mend the boom box. The **Radio files** folders list every instrumental, song and jingle with a **use** tick and a **▶** button that plays it on the radio now. **Room tone** has a slider for each part. **On air** shows what is playing; **▶ Skip to the next item** moves on.

### Cassette singles and the tape deck

Every full brand song is a cassette single you can collect and play when you like.

- **Earning one.** Open 10 bottles of a brand and its cassette is yours (the count starts when this feature arrives; every pop counts, foam-overs too). The slider is **Bottles of a brand that earn its cassette** in **Cassettes & the tape deck**. There is also a rare cap, **FREE CASSETTE SINGLE**, that gives a random cassette you do not own: about 1 cap in 160 (`free-cassette` in `config/prizes.json`, weight 8). It stops turning up once you own them all.
- **It arrives** with a slam like a stamp's, with the cassette on it, at a quiet moment. Then it flies to the RADIO button, which hops as it lands and counts your cassettes. (They no longer lie by the boom box; **Cassettes also lie by the boom box** brings the pile back.)
- **The music player (tape deck).** Press **RADIO** (on the right, under the FIGHTER JET letters), or **T**. (The boom box and the cassettes beside it used to open it on a click; nothing attached to the room is a button at the desk any more.) The game waits while it is open. Its body is drawn in the page (no picture is used): a boom box with two speakers, the tape that is playing in the cassette door, the track name and time on the display beside it, and the rack of cassettes below. It shows every cassette: yours with their label art, the rest as grey locked slots with the brand name and your count (7 / 10 BOTTLES). Click a cassette, or press its number, to play it. **Esc**, **T**, **EJECT** or a click outside shuts it; the music carries on.
- **The headphones option.** On the right of the plate, under RADIO. If you own the stereo headphones, click it (or press **H**) to put them on or take them off; it is the same switch as clicking them on the desk. If you do not own them it is greyed out and says where they are (in the prize catalogue with the price, in the post, or in the parcel on your desk).
- **Playing one.** The song plays in full through the same small speaker as the radio, then the radio carries on by itself with an ad break. **RADIO** (or **R**) goes back to the station at once. A shooting round cuts in with its own music and the cassette picks up afterwards where it left off. A cap that hits the boom box skips the tape, as it skips anything.
- **The radio is unchanged.** Every song, owned or not, still comes on now and then (**How often a full song plays** on the Sound page).
- **POWER.** The button at the top right of the deck (or **P**) turns the boom box off: no radio and no cassette, the display says so and the deck goes dark. It is the same switch as the mute button on the HUD. Press it again, or play a cassette, and the music is back. The room tone and the game's sounds are not touched. A full song (a cassette, or a brand's song on the radio) plays from the file as it downloads, not from memory like the loops and jingles, and on a phone it could carry on through POWER and mute: that phone was playing the file straight out of its speaker, past the game's mixer. So the switch is now also thrown on the song's own player (and with the volume at nothing, or the page out of sight). The radio listens for a song that never reaches the mixer; it then works that song's own volume where the phone lets a page set it (an iPhone does not: there the song is at the phone's volume and without the little speaker's tone), and it changes that very song over to its MP3 at once, from where it had got to, in case that one does come through (so the volume reaches it again); if the MP3 does not come through either, later songs go back to the lighter copies. While it is off a cassette keeps turning in silence, as the radio does.
- **Saved** with the rest of your progress (`tapes` in the save), and cleared by Reset progress. Owning them all earns the **GREATEST HITS** stamp. Playing one cassette from its start to its end, with the boom box on, earns **NO SKIPPING** (60 points): going back to the radio, another cassette, or switching the power off part way does not count. This was tested by faking the tape's position, not by sitting through a song.
- **Which songs.** Whatever is in `assets/audio/radio/songs`. A song is matched to a brand by its file name (`nap-time.mp3` is NAP TIME), and its cassette wears that brand's flat label. A song with no matching brand is still a cassette, but only the cap can give it.
- **Not heard.** How a cassette starts and ends (a short hush, no static going in, static coming back to the radio) was built without being listened to. POWER and mute over a cassette were checked by script only (the song's player reports muted), on a computer and with the phone's fault faked there; whether a real phone goes quiet, and whether its songs come through the mixer from the MP3, needs a phone and an ear.

### Settings (Esc)

Press **Esc**, or click **⚙ SETTINGS** on the sticker under the cash tag. The game waits while the menu is open: nothing moves, the bladder and heart rate hold still, and only the radio plays on so you can hear the volume you are setting. **Esc**, **Enter**, **BACK TO THE DESK** or a click outside the sheet shuts it.

- **Sound.** **Everything** (the whole game, 100% = as tuned), **Radio music** (60% = as tuned, 100% = twice that), **Mute the radio**, and **Room tone**.
- **Screen.** **Screen shake** (0% = none; this is the jolt on pops and hits, not the shaking hands, which are part of the game) and **Full screen**.
- **Controls.** A list of what the mouse and each key does (it includes **I** for the backpack and **F** for a bottle rocket). In finger mode it lists the finger controls.
- **Buzz** (only on a phone that can vibrate): the buzz on a pop and a hit, on or off.
- **START OVER…** clears your progress and plays the opening again, after asking. It is the same reset as **Reset progress** in Debug, worded for a player.
- These are the player's own settings, kept in the browser (`pda.settings` and `pda.music`), separate from the tuning panel and from progress: starting over leaves them alone. They sit on top of the tuned values, so a player can turn things down but the mix you tuned stays the reference.
- It does not open during the opening ad, a bathroom run or the room layout editor, or while the mouse button is held (mid-lever or mid-throw). In full screen the browser keeps **Esc** for leaving full screen, so use the **⚙ SETTINGS** button there.

### Phones and touch

The game plays on a phone or a tablet, sideways, with a finger. It switches by itself: the first touch on the screen puts it in finger mode and the first mouse click puts it back, so a laptop with a touch screen gets both.

**What a finger does**

- **Hooking the cap.** The opener waits hooked on the cap with its handle coming down to the right. Put a finger on the handle and drag up: the opener levers from there, so the hand stays below and beside the cap and the cap coming off is in plain view. A finger counts as on the handle within 34 pixels of it (**Finger: how near the opener handle counts**). Pressing the front edge of the cap still works too, within 30 pixels (**Finger: how near the cap edge counts**). A press anywhere else does nothing to the bottle. The first time, the handle glints to show where to take it. The clean pop and the slip are judged exactly as with a mouse: by where the heartbeat is when the cap comes off.
- **The popped cap.** Tap it to read it, tap again to put it down. A tap on the cap picks the cap up, whatever stands behind it (a toy, the backpack). On any touch screen a slow light beats on the cap while it lies on the desk (**Light that beats on it**), and a finger counts as on it within 40 pixels (**Finger: how near counts**).
- **Where the cap lands** (mouse and finger). It never comes down under a sticker (ORDER NOW, the hint line, the tags), behind a toy, the backpack, the jar or the parcel, or behind the bottle where that is set down, and it comes to rest on the spot picked for it (it used to bounce on past it). Under the six-pack panel is second choice. With a finger the margin round those things is wider (**Lands this far from stickers and toys**, 20 pixels), any clear part of the desk will do, and it would rather not lie on the magazine's busy pages (**Rather lands off the magazine**).
- **Drinking.** With a finger the bottle comes up to the middle of the screen and tips toward you, as if the phone were at your mouth. With a mouse it is drunk off to the left as before. Where it stops and how long it takes are the four **Drinking** sliders.
- **Anything a mouse would hover over.** Rest a finger on it for about half a second and its description comes up above the finger; lifting the finger then does nothing else. This works on the toys, the things in the backpack, the boom box, the catalogue on the desk, every catalogue item (its description, fine print and price), the stamps in the booklet, the bottles in the six-pack and the HUD buttons. A quick tap uses the thing, as a click does.
- **The catalogue.** The page corners stay curled (there is no hover to curl them) and are 46 pixels at the smallest. A swipe across the pages turns them too.
- **Shooting rounds.** Put a thumb down and slide it toward what you want to hit; hold to steady, let go to throw. The natural place to start is on the cap in your hand, at the bottom of the screen, and that now works: the crosshair waits low in the room (70% down, in the middle) and runs the same way as the thumb, 2.3 times as far (**Rounds: crosshair travel per bit of thumb travel**), so it is always out ahead of the thumb and a stroke of about a third of the screen's height from the bottom edge reaches the top of the room. Nothing has to be dragged off the glass. The thumb can come down anywhere: the stroke is measured from where it lands, and if it lands high the crosshair starts above it (**Rounds: crosshair starts at least this far above the thumb**). What you are about to throw rides with the thumb instead of staying at the bottom of the screen: the cap sits just above the thumb where you can see it (**Rounds: how far above the thumb the cap rides**), the slingshot comes along with its handle under the thumb and its pouch above it, the dotted arc starts there and the cap leaves from there; when the thumb lifts, the next cap comes up at the resting place (**Rounds: the cap rides with the thumb** turns this off). After a throw the crosshair stays a moment where the shot went, then goes home, so every stroke starts from the same place and the same stroke finds the same spot. While the thumb is down it has a ring round it, wide enough to show past a thumb, a streak back to where it landed and arrowheads marching out ahead; they are red while the slide is too short to throw (under 4% of the screen's height), and a tap alone throws nothing. Before the first throw of a round a ring beats round the cap, with arrowheads climbing from it (**Rounds: ring round the thumb and the cap**). A thumb twitches as it comes off the glass, and at this gain that would move the shot: the throw goes where the thumb was 70 ms before it lifted (**Rounds: ignore the thumb's last moment before it lifts**). The how-to line is at the top of the picture in a round on a phone and steps away while the thumb is down. The old way, pulling back like a slingshot with the crosshair going the other way, is still there: untick **Rounds: slide toward the target**. Every throw has the slingshot's dotted arc, from the hand to the crosshair, with or without the slingshot. The hand (or the slingshot) stands at 68% across, clear of the thumb in the corner (**Rounds: where the hand or slingshot stands**). The power gauge is in two places a hand does not cover: a ring round the crosshair (green for the power zone, red past it, a white bead for where you are; **Rounds: power ring**), and the bar, half as big again, at mid-height on the side your finger is not on (**Rounds: power bar size**, **power bar foot**).
- **Sizes.** Nothing a finger is asked to hit is smaller than about 44 pixels: the toys, the backpack and the things in it, catalogue items and corners, the flush handle, the six-pack bottles and the buttons on the cards. Where the thing itself is drawn smaller (the four buttons under the cash tag, RUN!), it has an unseen margin around it.
- **Words.** Hints and labels say "tap" where they said "click", and key names are left out. The Settings menu lists the finger controls in place of the mouse and keys.

**Layout**

- **Sideways only.** Held upright, a **TURN YOUR PHONE** card covers the game, which waits (nothing moves, as in Settings) until the phone is turned. Its picture is a bottle lying on its side and pouring out into a puddle: the game's bottle stands up when the phone is on its side. Turn the phone and for about a second the card shows the bottle standing, not spilling, over **THAT'S BETTER**, then goes. The bottle is drawn with its mouth to the right, which is up when the phone's top is turned to the left; whichever way it is turned, the card after the turn shows it standing. The tester lock can be answered either way up.
- **A small phone is its own layout** (a touch screen small enough that the HUD has grown: a picture under about 480 pixels high).
  - **Print.** The catalogue is one page at a time, on its side: three items across with their pictures on top, text about 13 pixels. Swipe or tap a corner to turn. The stamp booklet, the order form, the prize board, Settings and the tape deck are all set bigger (nothing meant to be read is under about 8 pixels; before, most of it was 4 to 7). The booklet, Settings and the tape deck are held to the height of the screen: what does not fit scrolls under a finger, and their buttons stay on the screen. The booklet has a second **BACK** button at the top on a phone, beside the count.
  - **The cap jar** stands at the right, above the toys, clear of the stage, as on a computer. (It used to stand in the middle and step aside for the bottle in your hand.)
  - **The popped cap** is drawn 1.45 times its size once it is off the bottle (**Size on the desk**). Held up to read it comes to 11 cm from the camera in place of 13 (**Read distance**), so it is about two thirds of the screen's height; the room goes to 30% brightness behind it (**Room brightness while reading**), the toys, jar, backpack and stickers fade to 20% (**Desk things still showing**) so nothing lies on it, and the print is bolder (**Print contrast**, 1.6 against 1.2).
  - **The pet** is drawn a third bigger while it is hungry or playing dead, and bigger again while it asks for the cap you hold.
  - **The crosshair** is a third bigger, the slingshot and its arc 1.3 times (**Rounds: slingshot and arc size**).
  - **RADIO** (right, under the letters) opens the tape deck, on every screen (it was a TAPES tag on touch screens only).
- **The HUD grows on a small screen.** The stickers, tags, hints and round cards are scaled up so their text is never smaller than about 8 pixels a unit (**HUD text: never smaller than this**), to at most 1.35 times (**HUD: most it may grow**): 1.31 on a 667 by 375 phone, no change on a laptop. The things on the desk are not scaled; they move over to make room (the toys start further left and stand closer, the jar moves beside the tags, the hint goes to two lines on the right): the **Desk on a small screen** sliders.
- **Bigger on a phone held sideways.** The STAMPS, PRIZES and RADIO buttons (**Button row size: phone**, 1.5), the body card (**Body card (bladder, RUN!): size**, 0.97, up from 0.84), RUN! (beside the foot of the body card there, with the small bucket under it, since the backpack is below the card; it hides while the backpack is open), the ORDER NOW flash (**ORDER NOW flash: size**, 1.45 times), the toys such as the pet and the 8 ball (**Toys: size**, 1.3 times; a hungry pet's FEED ME sits above it), the balloons, army men, planes and fly in a round (**Balloons and army men in a round: size**, 1.35 times) and the cap jar (**Cap jar: size** 1.3, a little lower at 0.76, so its X/6 label reads). The new sliders are in **Desk on a small screen**. The catalogue, booklet, tape deck and Settings are set bigger on a small phone (see below); the booklet goes to two columns and scrolls under a finger.
- **Starbursts and stickers never clip their words.** Text on a starburst is fitted to the solid middle of the star (the circle its inner points touch, less a margin), not to its outer box. A line too long for that is first broken in two (WIN A / FIGHTER / JET!) and only then made smaller. The same fitting runs on the booklet's COLLECT 'EM ALL!, every price star and the cover star in the catalogue, the turn card, the callout titles (kept inside the screen), and the cash and grand prize numbers when they gain a digit. It is `js/fit.js`.
- **Notches and rounded corners.** The picture is fitted inside the phone's safe area, so the cash tag and the grand prize panel are never under a notch or cut by a corner.

**Loading and speed**

- **Lighter files on a phone** (a touch screen whose short side is 540 points or less). The room is a 2000 pixel wide copy (`assets/img/room-v2-2k.webp`, 271 KB against 912 KB) and the music is the Opus copies in `assets/audio/radio-lite` at 48 kbps (11 MB for everything against 28 MB; the loops and jingles a phone fetches after the first bottle are 2.1 MB against 5.6 MB). A phone that cannot play one of the Opus copies takes that file's MP3. Tablets and computers load the full files.
- **Make them again** when the backdrop or the radio's music changes: run the game, open http://localhost:5173/tools/import-phone.html in Chrome or Edge and click **Make everything**. It also draws the home-screen icons. Each music copy is read back and compared with its MP3 (length, timing and loudness) before it is kept.
- **No music before the first bottle.** The radio's files are not fetched until the first cap of a visit has popped (or a cassette is played from the tape deck). The room tone is made in code and starts as before.
- **The first download on a phone is about 16 MB** from GitHub Pages (18.2 MB of files, the code and settings travel compressed): sounds 7.5 MB, bottle labels and kits 4.0 MB, pictures 3.7 MB (the cap sheet alone is 1.4 MB), code 0.7 MB compressed. The backdrop saving is 0.9 MB of that. The sound effects, the label kits and the cap sheet are the next things to make smaller.
- **Frame rate.** On touch devices the game watches its own frame rate in two-second stretches. Two slow stretches in a row (under 50 frames a second) and it steps down: level 1 draws 80% of the pixels across with three quarters of the particles and redoes the room's blur every other frame; level 2 is 65%, half the particles, blur every third frame; level 3 is half the pixels, a third of the particles and no shadows. It never steps back up in the same visit. `?quality=0` to `?quality=3` in the address pins a level, and the **Frame rate** sliders set when it steps.
- **Buzz.** Where the phone has a vibration motor the browser can reach (Android), it buzzes on the pop (a double beat on a clean pop), on a slip, on every cap that hits or misses, on a rocket's boom and when a long press takes. **Buzz** in Settings turns it off. An iPhone's browser has no vibration, so there is none there.

**On the home screen**

- The page has a web app manifest (`manifest.webmanifest`) and icons (`assets/img/icons`: the game's own cap, liner up). On Android: Chrome menu, **Add to Home screen** (or **Install app**). On an iPhone: Share, **Add to Home Screen**. Opened from there it runs full screen and sideways, with no address bar.
- **Progress** is kept the same way as on a computer, in the browser's own storage for the site. On Android the home-screen app and Chrome share it. On an iPhone the home-screen app keeps its own, separate from Safari: progress made in Safari before adding it does not come along.

**Trying it on a computer.** Add `?touch` to the address to get finger mode with a mouse (a long press and the pull-back work with the button held), `?phone` for finger mode plus the phone's lighter files, `?desktop` to start in mouse mode on a touch device.

**Not tested.** All of this was checked in a phone-sized browser view (667 by 375, 844 by 390, 912 by 420 and 932 by 355, which is a large iPhone with the browser's bar showing) with made-up touch events. It has not been run on a real iPhone or a real Android phone: how the cap feels under a thumb, whether the buzz is the right strength, the true frame rate on a mid-range phone, the notch handling and the home-screen install are all still to be tried on hardware.

## Screen layout: the room, the desk, the paper

Everything on screen belongs to one of three layers.

1. **The room**: the painted backdrop and anything attached to it (the hoop, the sticker star, the cassettes by the boom box). While the room is blurred, those are blurred with it. Nothing attached to the room is a button at the desk.
2. **The desk**: real things. The bottle, the cap, the opener, the jar, the backpack, the toys, the catalogue, the six-pack, the winning caps.
3. **The paper**: readouts and buttons stuck to the screen.

**The stage** is the middle of the desk. One thing is on it at a time: the bottle and opener, or the cap held up to read, or the pack receipt, or the six-pack. No paper lies over it and no desk thing rests in it, except the catalogue lying underneath. It is one keep-out box, with its own numbers for a computer and for a phone held sideways (**Tab > Screen layout > The stage**).

**One home for each thing on the desk**

| Thing | Home |
|---|---|
| Backpack | the bottom left corner, clear of the catalogue's ORDER NOW burst |
| Winning caps | a row of up to four at the left front, beside the backpack, at a little under half size |
| Cap jar | the right side |
| Stress ball, pet, fortune ball, headphones | one row at the right front, below the jar |
| Opener at rest (mouse away) | inside the stage, right of the bottle, hanging head up |
| Six-pack | the stage, when it is time to pick; put away otherwise. A new pack with nothing to choose in it shows for a moment, then its first bottle comes up |
| Pack receipt | the stage, alone; you dismiss it, then the six-pack arrives |
| Open backpack | its things in rows of three above it, left of the stage |

**The paper** is about a quarter smaller on a computer than it was (**Paper size**). The things that were too small to read at that size are bigger than the rest: the cash card, the buttons (**Button row size**), the letters, the line under the points, the bladder percentage, the heart rate and RUN!. The heart rate in the body card is the navy panel it had on its own card, with the yellow trace. On a phone the body card is drawn a little smaller, so RUN! stays clear of the backpack.

- **Top left:** cash. **Top right:** the points card as it always was: GRAND PRIZE (or SAVING FOR), the jet, the number, OF 7,000,000 PTS and the red progress bar.
- **Under the points:** the FIGHTER JET letters, as wide as the card (**FIGHTER JET strip size**). It grows for a moment when you win a letter.
- **Under the cash:** SETTINGS. **Under the letters:** STAMPS, PRIZES, RADIO, matching buttons in a row across the points card (the boom box is on that side of the room). On a phone the cap jar stands a little lower to stay clear of them. The key for each (Esc, B, P, T) shows when the mouse is over it, and never on a touch screen. A button is there once it has something behind it (a stamp, a prize or a letter, a first bottle opened).
- **Left edge:** one body card: bladder, bottle count and best run, heart rate, RUN!.
- **Top centre:** one notice slot. The cap dare sits there as a small sticker; an announcement (NEW SIX-PACK!, YOU WON!) takes the slot for a few seconds and gives it back.
- **Bottom centre:** one message strip, for hints, prompts, brand descriptions and the small print that used to sit under an announcement. One at a time, in this order: warnings (a shaken bottle, with a bar for how far it has settled; "You have to go"), then instructions, then flavour text. It is a yellow label set at a slight angle (a warning is red), the look of the old coaching box.
- **Read at a glance.** The message strip is about a quarter bigger on a computer (and may run wider than the stage, below it, so most lines fit on one), and half again as big on a phone. The cap dare and the announcements are half again as big on a computer; on a phone the cap dare is about three times what it was (a phone rule had held it at half size) and the announcements a little bigger. The six-pack on the stage is a little under a quarter bigger (**Six-pack size on the stage**, 1.85). The cash card has CASH and the amount centred on it; the points card spaces its number evenly between GRAND PRIZE and the line under it. The cash, the points and the letters stay put while the backpack is open (only the message strip steps out); the cap dare steps out while the pack receipt is up. The winning caps on the desk keep still while your leg bounces (the room picture keeps still and so do they).
- **Gone:** the dark pill, the yellow box, the brand tag beside the bottle, the tag over a shaken bottle, the catalogue's pop-up tip, the ♪ mute pill, the separate heart rate card, the six-pack panel in the bottom right corner, and the "Tab: tuning panel" note unless debug is on (the panel has been opened, or the address ends in `?debug`).

**What shows when**

| State | What shows |
|---|---|
| Bottle on the stage | everything above |
| Cap held up | the same, with the paper dimmed a little (**Paper brightness while a cap is read**) |
| Shooting round | the round score, combo, ammo and power gauge, and SETTINGS. The body card is put away, and comes back whole if the bladder passes 80%. The message strip (warnings and instructions only) moves to the front edge of the desk, just above the round score, where there is no target |
| A book, a card or the backpack open | no dare, no letters, no strip unless it is a warning; only the money that book spends (the catalogue: points; the others: none) |
| Bathroom run | only the run: the flush handle and its note |

**Phones (held sideways)** use the same homes. The stage reaches further right there, because the opener waits hooked on the cap with its handle out to that side. Buttons are at least 44 pixels wide with a 44 pixel tall touch area, and the toys stand 44 pixels apart. The game's picture already stays inside the notch and the home bar.

**Checking it.** **Tab > Screen layout > Show the boxes** outlines the stage (white, dashed) and every item's box: blue is attached to the room, yellow is on the desk, green is paper. A box turns red when it overlaps something it should not: paper or a desk thing on the stage, paper on paper, paper on a desk thing, or two desk things.

**The UI review.** `node tools/ui-review.mjs after` (or **Tab > Debug > UI review > Screenshot every state**) steps the game through every screen state in a hidden Edge or Chrome of its own, on its own port and with a throwaway save, and writes a screenshot of each at 1920 by 1080 and at phone landscape size (844 by 390) into the `ui-review` folder beside the game folder. It also writes `overlaps.txt`: what the boxes would show in red in each state. `node tools/ui-review.mjs compare` puts `before` and `after` side by side, one picture per state, in `ui-review/compare`. The `before` set is from before this layout pass and is never overwritten (unless you add `--force`). **Show that state here** jumps the game you are playing to one state. It takes about two minutes and needs Edge or Chrome installed.


## The room: art, layout and sounds

The room is the empty-room picture with a cut-out sprite on top for everything you can break. While you open bottles it is blurred in the engine; in a round it is fully sharp.

### Move things around (no code)

Press **Tab**, open **Room layout (the things you can hit)** and tick **Edit the room layout**. The game steps aside and you see the whole room, sharp.

- **Click** a thing to pick it, **drag** to move it, **mouse wheel** to scale it (hold Shift for small steps). The red cross is where it stands.
- **Arrow keys** nudge it (Shift = bigger steps). **[** and **]** move it a layer back or forward. **F** flips it. **D** duplicates it. **Delete** removes it.
- **B** shows its destroyed picture. If that picture sits a little off, **Alt + arrow keys** line it up (this is shared by every copy of that thing).
- **H** shows the hit shapes (also a checkbox, which works during a round too). **Z** shows the room framed as in a round. **O** lays an old room picture on top to line things up against: the room before this one (the crate and the envelopes still on the desk), press again for the first room with its things painted in, and again for off. There is a slider for how much, and a list to pick which.
- **Thing to add** + **Add it** puts a new copy in the middle. **Break everything** and **Repair everything** let you check all the destroyed pictures at once.
- **Ctrl+S** or **Save layout** writes `config/room.json` (the previous one is kept as `room.backup.json`). **Esc** leaves. On the hosted version, Save downloads `room.json` instead: put it in `config/`.

### Bring in new art

The game does not load your source art directly. `tools/import-art.html` makes game-ready copies:

1. Run the game (`npm start`), then open http://localhost:5173/tools/import-art.html and click **Import everything**.
2. It reads `room-plate-v2_upscale.webp` from the project folder (the one above `game`) and writes a 3840-pixel-wide copy to `assets/img/room-v2.webp` (912 KB). Then make the phone's copy: `tools/import-phone.html`, **Backdrop only** (`assets/img/room-v2-2k.webp`, 2000 wide, 271 KB). The room before this one stays in the game as `assets/img/room-empty.webp`, only for the layout editor's old room on top; nobody playing downloads it.
3. It reads every PNG in the project's `targets` folder (left half intact, right half destroyed), finds the gap between the two, trims the empty space, scales both by the same amount and writes them to `assets/img/targets` with their hit shapes in `sprites.json`. Each card on the page shows the result with the hit shape (yellow), where it stands (red cross) and its base (green).
4. Reload the game. A new sheet also needs an entry under `kinds` in `config/targets.json` (points, sounds...), and a place in the room: **Thing to add** in the layout editor.

**The crate of empties** has both already: `crate` under `kinds`, and a place at the lower left of the desk in `config/room.json`, waiting for its art. Add `../targets/crate.png` (intact on the left, destroyed on the right), import, and it is there; the empties are then tossed into its open top in place of off the left edge. It stands outside what a shooting round shows, so it does not count toward HOME WRECKER or the things-hit totals unless you move it into view.

**The parachute soldiers** have their own page: open http://localhost:5173/tools/import-movers.html and click **Import the soldiers**. It reads `soldier-<rank>-canopy.png` and `soldier-<rank>-body.png` for the five ranks from `../targets/movers`, trims each piece, and writes them all into one picture, `assets/img/movers/soldiers.webp` (137 KB), with `soldiers.json` saying where each piece is and where it hangs from the top of the canopy. The whole-soldier pictures are not needed.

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
- Afterwards, make the phone's lighter copies again: open http://localhost:5173/tools/import-phone.html and click **Music only** (see **Phones and touch**). They are another 11 MB in the repository.

## First-time players

- **Hints.** One-line hints show in the message strip at the bottom centre when they are needed. *Pop the cap between heartbeats* shows whenever your heartbeat matters, until your first clean pop. The shooting round hint shows in your first round until your first hit (and again whenever you go 5 seconds without throwing). *Pick your next bottle* shows whenever the game is waiting for you to choose from the six-pack, and each new bottle type shows its own line until you have opened one. All are remembered with your progress, so **Reset progress** brings them back.
- **Phones and tablets.** The game plays with a finger, sideways (see **Phones and touch**). Held upright it shows a **TURN YOUR PHONE** card.
- **The line under the cash tag** ("Opened 12 · last 3.1s · avg 4.0s") is a debug readout and only shows while the tuning panel is open.

## Running a playtest

1. Before each tester sits down, press **Tab**, open **Debug** and click **Reset progress (fresh start for the next tester)**. It clears cash, points, prizes, letters, the cap jar, the stamps, the hints and the best run, and reloads into the opening. Tuning is not touched.
2. Let them play. Every visit is recorded in that browser from the first click: time on the opening ad, time to first pop, bottles opened, how many of each bottle type, the order they chose within each pack, the stamps they earned, clean pops, sloppy pops, pops before the monitor was up, slips, foam-overs, taps to settle, rounds played, bathroom runs by choice and too late, points earned, best streak, peak heart rate, session length, and what they were doing when they stopped (with their heart rate and bladder at that moment).
3. Afterwards, **Debug > Playtest sessions (copy as text)** shows every recorded session as plain text. **Copy as text** puts it on the clipboard, **Clear the log** empties it.

The log lives in the browser the tester played in (up to 40 sessions). Nothing is sent anywhere, so for a tester on their own computer, ask them to open that page and send you the text. "What they were doing when they quit" is the last thing recorded before the page was closed, reloaded or left idle.

## Tune it (no code)

Press **Tab** (or `` ` ``) for the tuning panel. Every change is live.

- **Open feel**: lever resistance, resistance build-up, pop threshold, opener weight, strain tremor, cap bend, let-go wobble, hook tolerance, launch force, spin, shake, slowdown, opener kick, the opener's resting angle, roll and handle direction, read distance, how long you hold the opened bottle and how fast you set it down, bottle slide time, and **Fizz VFX amount** (foam burst, spray and foam head on the pop).
- **Phones & touch**: **HUD text: never smaller than this** and **HUD: most it may grow** (how much the stickers scale up on a small screen), **Finger: how near the cap edge counts**, **Finger: how near the opener handle counts**, **Drinking (the bottle comes to the middle)** (across, how high, how far toward you, seconds to get there), the three **Rounds** sliders (crosshair travel per finger pull, where the crosshair rests, the shortest pull that throws), **Desk on a small screen** (where the toys, the jar and the backpack go as the HUD grows, and how big the toys, the body card, the ORDER NOW flash and the moving targets are on a phone) and **Frame rate** (when effects are turned down, and a level to try now). Resize the window small, or add `?touch`, to see them work.
- **Backdrop & camera**: blur amount, where the blur starts and where it reaches full strength, backdrop brightness, dimming while reading, camera framing, where the held bottle sits, and the **set-down area** (the left-hand patch of desk where the opened bottle lands at a random spot).
- **Loop**: drink time, how far the bottle tips toward you, how long the empty takes to fly off, bottles per pack, deposit per empty. **Cap print flaws** and **Cap print contrast** are in Open feel (they apply to caps made after the change).
- **Bottle types (the mixed six-pack)**: **At least this many non-standard bottles per pack**, and one folder per type with **How often it turns up** (a weight, compared with cola's 100), **First appears in pack number**, **Caffeine**, **Fullness**, **Bladder**, **Drink time**, **Deposit**, **Prize odds**, **Clean pop window**, **Heart jumps while in hand**, **A sloppy pop loses the prize**, **How it opens** (the usual way, warm, rusty cap or twist-off; applies to bottles that come up after the change), and the look (**Size**, **Drink colour**, **Label colour** (the plain band), which apply to bottles that come up after the change). All of them are times the standard bottle: 1 = the same. These are saved with **💾 Save bottle types** to `config/bottles.json` (the previous file is kept as `bottles.backup.json`), not with the main Save button's `tuning.json`, though the main Save button also saves them if you changed any. **Reload bottles.json** picks up edits to the file. The standard bottle's own caffeine, bladder, drink time and deposit are still in **Pressure**, **Bladder run** and **Loop**. The sub-folder **Warm, rusty and twist-off: how they open** holds the numbers for the three ways of opening (these are saved with the main Save button): how many times slower a warm bottle settles if left alone, how many levers a rusty cap takes, how much further you drag to lever it and how bent it stays, and how many sideways drags a twist-off takes and how long each drag is.
- **Labels & arrival**: how long the whole bottle is shown (**0 = off**: straight to the cap view), the extra time for a brand seen for the first time, and how long the move to the cap view takes; the **front label**'s wrap in degrees (its size, since it keeps its proportions), the height of its middle and the tallest it may be; the **neck label**'s tallest height, the furthest it may wrap round the neck (a wide one is made smaller to fit, so the name is not cut off by the curve) and where it sits; the **sticker**'s size, how far its middle is in from the label's right edge and below its top edge, and its tilt; the radius of the **cap top print**; and, in a sub-folder, where the bottle is held in the whole-bottle view. Changes show at once on the bottle in your hand. **Play the arrival again** and **Play it as a brand seen for the first time** replay it; **Made-up kits** and **Reload kits** are here too.
- **Light & bottle**: exposure, window key light, cool rim light, fill, reflections, cherry glow, condensation, glass highlights, contact shadow, red light on the desk.
- **Sound**: master volume, pop variety (every open plays a different pop file, cycling through all of them, with its own pitch and tone, and sometimes a second pop layered on), and how often a longer "open" file replaces the pop (off by default). **Burp chance after drinking** sets how often a finished bottle gets a burp (0.3 = about one in three). One folder per role, each with a volume, pitch variation, and every file with a **use** checkbox and a **▶** play button. **Opening sequence**: as you lever near the end, the seal breaks and gas hisses out ("Gas hisses out at" in Open feel), then the pop follows a moment later ("Gas hiss lead before pop"). "Pop: punch/density" makes every pop hit harder. The synth sounds (pop punch, gas escaping, creak, hook click, flip, lose, win, slip) have their own folders. **Pop punch** is a low thump and click layered under every pop to make it hit harder; turn its volume up or down there. The **Radio**, **Radio files** and **Room tone** folders are at the top of the page (see **The radio and the room tone** above).

- **Pressure**: **Caffeine per bottle**, **Caffeine half-life** (seconds for the caffeine to halve, so lower means it wears off faster), **Jitter strength**, **Settle time** (seconds for a shaken bottle to settle if you leave it alone), **Each tap on the bottle saves** (seconds each tap knocks off), **Jitter jerkiness** (how many sudden jerks ride on the tremor), **Shake difficulty** (how much of the shake gets in your way: 0 = pure comedy, 1 = all of it), **Full after** (bottles) and **Fullness half-life**, and **Hook grip** (how much shake between your hands the opener tolerates before it misses the cap). In **Sound**: **Extra burp chance per bottle past full**, **Random burps per minute per bottle past full**, **Heartbeat sound starts at** / **full at** (BPM), **Racing heart muffles the room**, **Room ducks on each heartbeat**, and a **Heartbeat** folder with the four heartbeat files (each is cut into single beats when the game loads).

- **Clean pop**: **Calm gap when the monitor shows** and **at 200 BPM** (how much of each beat is calm; the beats also come faster, so the gap in seconds shrinks more than these numbers suggest), **Timing forgiveness** (seconds of grace at each end of the shaky part), **Clean pop bonus** when the monitor shows and at 200 BPM, **Yank on a beat slips at** (lever lengths per second; raise it to make slips rarer), **Shake left in the calm gap**, **Jolt on each beat**, **Heartbeat volume while the monitor is up**, **Extra foam on a sloppy pop**, and **Monitor shows (and timing starts) from BPM**.

- **Cap jar & shooting rounds**:
  - **Cap jar on**, **Caps per jar** (also the number of throws in a round), and the jar's place on the desk and its size
  - framing: **Push in on the room** and where it pushes in to
  - aiming: **Crosshair drift when sober**, **Hold to steady**, **How steady a full hold gets**, **Arm tires after**, **Next cap in hand after**
  - scoring: the **Combo** multiplier and where it stops growing, **Bonus: new thing this round**, and **Round payout scale** (what every round point is multiplied by; 1 = the old payouts of 1,000 to 2,700 a round)
  - the fly: its chance, points, how long it stays and its speed
  - **Moving targets** (a folder inside): on or off, waves per round and when they come, size, speed, how long a balloon stays, the most balloons at once (and on a phone), the points for each kind, how tall a private is, **Army men by rank** (points, how often, size and speed for each of the five ranks), the bonus for extra ones with the same cap, the most they pay in one round, and where the desk's edge is
  - test buttons: **Fill the jar** and **Shooting round now**
- **Catalogue & parcels**: **A parcel arrives this many bottles after you order** (0 = it comes as soon as your hands are free), where it lands on the desk (**Parcel lands: across the picture** and **down the picture**) and **Parcel size**; the **ORDER NOW flash** (where it sits and its size, 0 = off); the **Tip** (how long the mouse must rest on the catalogue before it shows, and after how many openings it stops: 0 = never show it); and the **Desk click** (the longest press and the furthest mouse movement that still count as a click on the catalogue). Test buttons: **▶ Open the catalogue (C)**, **Give 1,000 points**, **Deliver every order now**, **Reset the catalogue** (nothing owned, ordered or circled; points and the prize board are untouched) and **Reload catalogue.json** (picks up edits to the file without restarting). The corners of the desk catalogue you click on are `catalogue.quad` in `config/tuning.json` (four points on the room picture), for when the room picture changes.
- **Screen layout (the stage, the paper, the boxes)**: **Show the boxes (red = an overlap)**, the stage for a computer and for a phone (four edges each), **Paper size** for each, the letters strip, how much the paper dims while a cap is read, the six-pack and receipt sizes, the winning caps row, the opener at rest, and the desk homes of the backpack, the toys and the jar. See **Screen layout** above.
- **Room layout (the things you can hit)**: the layout editor (see **The room** above), **Show hit shapes**, **Shadow strength** (the soft shadows under the things) and **Repair everything at the start of each round**.
- **Cap fling (old)**: **Throw each loser right away**, **Drag needed to aim** and **Shaky crosshair** (also how much the shakes move the round crosshair).
- **Bladder run**: **Bladder per bottle** (0.06 = about 17 bottles to bursting), **How fast it gets there**, **Gauge appears once this full**, **Leg starts bouncing at**, **Urgent (squirming) at**, **Leg bounce amount**, **Laundry bill when too late** (cents), and **The flush handle** folder (see **Flush it yourself** above). In **Sound**, the **Flush** and **Relief** folders hold the bathroom files, and **Footsteps** and **Squirming** are synths.

- **Cassettes & the tape deck**: **Bottles of a brand that earn its cassette** (lower it and any count already there earns at once), what the cassette cap pays once you own them all, and whether and where the cassettes also lie by the boom box (on or off, across, down, size). Test buttons: pick a cassette and **▶ Grant this cassette now** (with its toast), **Grant every cassette now** (quietly), **Reset the cassettes** (none owned, every count back to 0) and **Open the tape deck (T)**.
- **Prizes that do things**: one slider for each number in the table under **Prizes that do things** (how much a squeeze calms, the ball's rest, the brace's gap, how often the fortune ball is right and how often it says ASK YOUR MOM, how full you must be for an antacid, the pet's three hunger thresholds, how long it sulks, what it pays, how often it nags and the least gap between two noises, the slingshot's sway, speed, points and power zone, the hoop's points, repeat pay and size), then the bottle rocket's eight sliders (see **Bottle rockets** above; the ring and the blast follow **Bottle rocket: blast radius**) the backpack's place and size, and the five **Toys on the desk** sliders. The headphones' two sliders are with the radio's, on the **Sound** page: **Headphones: clear sound level** and **Headphones: room tone that gets in**. Test buttons: pick a prize and **▶ Grant this prize now**, **Grant every prize now**, **Reset all prizes (none owned, nothing ordered)** and **Make the pet hungry now**.
- **Debug**: **Next cap** lets you pick any prize to test it (it reprints the cap in your hand if you have not started levering). **Reload prizes.json** picks up edits to the prize table without restarting. **Moving target: ...** sends one balloon of each kind, a balloon of each colour (**Balloon colour: ...**) or with each face (**Balloon face: ...**), a paper airplane, an army man of any rank or of the rank you pick (five buttons, private to captain) or a full wave of everything into the round (a round starts if none is on), and **Reload movers.json** picks up edits to the sayings and the waves. In **Prizes that do things**, **Pet: make it fed / peckish / hungry / playing dead now** sets its stage (and gives you the pet if you do not own it) and **Pet noise: ...** plays each of its seven noises. **Cap writer: sanity** and **Force the next cap to this message** test the caps that talk back. **Give 100,000 points** to see the bar move (and to shop in the catalogue). **+ Caffeine** and **Calm down** push your heart rate up or reset it, **+ Fullness** makes you six bottles fuller (for the burps), **Shake the bottle in hand** tests the foam-over, and **Finish this pack after the next bottle** gets you to the stats card quickly. **Play the opening again** reloads into the magazine-ad opening. **+ Bladder**, **Bladder to 79%** / **99%**, **Run to the bathroom now** and **Reset best run** are for testing the run. **Show the prize board** and **Give every letter except J** are for the rewards. **Next bottle type** makes the next bottle any type you pick (it swaps the one in your hand if you have not started levering). **Unlock every bottle type now** deals the rest of the pack again with one of every type and keeps them all unlocked; **Lock them again** goes back to unlocking by pack number. For the stamps: **Open the stamp booklet**, **Stamp this one now** (pick any), **Stamp every one now**, **Reset all stamps** (the stamps and every count kept for them; one whose condition is already met, such as SIX DOWN, comes straight back), **Show the hidden stamps in the booklet**, and **Reload achievements.json**. **Skip to a fresh bottle** throws an unopened bottle out of the pack. **Reset progress** and **Playtest sessions** are for playtests (see **Running a playtest** below).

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
| Drawn stand-ins for prizes with no picture yet | `js/prizeart.js` |
| Prize pictures and screen art | `assets/img/prizes/` with `prizes.json`, and `assets/img/ui/` (written by `tools/import-prizes.html` from `../prizes` and `../ui`; `loadPictures` in `js/catalogue.js` reads the list) |
| Label art on the bottle: front label, neck label, cap top per type, and the promo sticker | `assets/img/kits/` with `kits.json` (written by `tools/import-kits.html` from `../labels/kits`; loaded by `js/kits.js`, cut by `js/kitslice.js`) |
| Wide flat labels for the six-pack panel and the album | `assets/img/labels/` with `labels.json` (written by `tools/import-labels.html` from `../labels`) |
| What each thing in the room is worth, says and sounds like | `config/targets.json` |
| Where the things in the room stand | `config/room.json` (edit it in the game: Room layout) |
| The empty room, and the sprites with their hit shapes | `assets/img/room-v2.webp`, `assets/img/targets/` (written by `tools/import-art.html`) |
| The parachute soldiers' pictures | `assets/img/movers/soldiers.webp` with `soldiers.json` (written by `tools/import-movers.html` from `../targets/movers`) |
| Impact sounds for the rounds | `assets/audio/impacts/` (copied from `../audio/impacts`) |
| Bottle rocket recordings, if any | `assets/audio/impacts/rockets.json` and the files it lists (written by `node tools/import-rockets.mjs` from `../audio/impacts`; without them the sounds are made in `js/audio.js`) |
| Moving targets in a round: balloons, paper airplanes, army men, and the fly's drawing | `js/movers.js` (drawn on the flat layer; sayings, hiding places and wave recipes in `config/movers.json`; the army men's ranks in `T.movers.ranks`; hits and payouts in `payMovers` and `landRoundCap` in `js/main.js`; sliders in `T.movers`) |
| The digital pet's screen and acting | `js/pet.js` (its pictures and which shows when; stages, feeding and noise timing in `petNow`, `petLive` and `feedPet` in `js/main.js`; the noises in `pet()` in `js/audio.js`) |
| Sparks, smoke, the fireball, the slingshot and the power gauge | `js/fxlayer.js` (a flat canvas over the 3D view; the rockets and the backpack themselves are in `js/main.js`, the backpack's fan in `js/hud.js`, the scorch marks in `js/backdrop.js`) |
| Radio music: instrumental loops, full songs, jingles, station idents | `assets/audio/radio/` with `radio.json` (written by `node tools/import-radio.mjs` from `../audio/radio`; played by `js/radio.js`) |
| Where each instrumental loops | `config/radio.json`, with notes at the top of the file |
| Cassette singles: which are owned and the count for each brand | `js/cassettes.js` (the tape deck is `js/tapedeck.js`; playing one is `playTape` in `js/radio.js`; the rare cap is `free-cassette` in `config/prizes.json`) |
| Room tone | made in code in `js/roomtone.js`; a file in `assets/audio/ambience/` (imported from `../audio/ambience`) replaces it |
| Cap text printing (5x7 dot font, print flaws, the `{count}`, `{nth}` and `{time}` placeholders) | `js/dotmatrix.js` (the pen note is `penNote` in `js/cap.js`) |
| The cap writer: every line, its conditions, the episodes | `config/capwriter.json` (picked by `js/capwriter.js`; fed and printed by `talkBack` and `writerTick` in `js/main.js`; sliders in `T.writer` in `js/tuning.js`; mood print in `js/dotmatrix.js`; `tools/sim-capwriter.mjs` plays it and prints the numbers) |
| The glass cap jar | `assets/img/ui/capjar.webp` (made from `reference/capjar.png`: cropped, its cut-out edge cleaned, 520 px wide), drawn by `js/capjar.js` twice, whole behind the caps and faint in front of them, with the lid whole on top; placed by `setJar` and `jarAt` in `js/hud.js` |
| The flush handle | `flush` in `js/hud.js`, pictures in `assets/img/ui/flush-base.webp` and `flush-handle.webp` |
| Finger input: touch mode, long-press tips, the buzz | `js/touch.js` (the hook, the pull-back and the desk are in `js/main.js`; look for `touch.on`) |
| Fitting words to starbursts and stickers | `js/fit.js` |
| The phone's lighter files and the home-screen icons | `assets/img/room-v2-2k.webp`, `assets/audio/radio-lite/` with `lite.json`, `assets/img/icons/` (all written by `tools/import-phone.html`), and `manifest.webmanifest` |
| Sounds | `assets/audio/` (every file, the download it was cut from and the sounds made in code are listed in [SOUNDS.md](SOUNDS.md); copied from `../audio`; the burps `burp_01`-`burp_09` are the MP3s from `../sfx/burp`, in the same order as that folder, `heart_01`-`heart_04` are the files from `../sfx/heart`, `flush_01`/`flush_02` are the two toilet flushes and `pee_01`/`pee_02` the other two files from `../sfx/flush`, `run_01` is from `../sfx/Running` and `door_01` from `../sfx/doorslam`) |
| Old room pictures (only for lining things up in the layout editor: `room-empty.webp`, the room before this one, and `room-plate.png`, the first), cap reference | `assets/img/` |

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

- Three.js 0.187 and lil-gui 0.21 are included in `vendor/`, so there is no build step and nothing is fetched from the internet. This Three.js draws with WebGL 2 only (the older WebGL 1 was dropped some versions back), so there is nothing to fall back on when a browser refuses it: see **A browser that cannot draw it** under **Run it**.
- The bottle, cap and opener are built in code. The cap's metal top and liner are cropped from the reference sheet at runtime, and the text is printed onto the liner when each cap is made.
- The room is drawn as its own flat scene (picture, shadows, sprites). The blurred copy runs on the GPU and is redone only when something changes; the sharp one is redrawn every frame during a round.
