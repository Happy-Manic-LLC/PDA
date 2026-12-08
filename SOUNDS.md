# Sound effects

Every sound the game plays, and where it came from: 76 sound files in `assets/audio`, cut from 74 downloads, and 30 sounds made in code.

- **Where the files are.** The game's copies are in `assets/audio` (the shooting round's in `assets/audio/impacts`). The untouched downloads are in the project's `sfx` folder, one level above the game folder, so they are not in the game's repository.
- **Roles.** The game plays a sound by role (`pop`, `clink`...) and picks one of that role's numbered files each time. Each role has a folder on the **Sound** page of the tuning panel (Tab), with a volume, a **use** checkbox and a play button for every file. The roles and their files are listed near the top of `js/tuning.js`.
- **How each row was matched.** The WAV files were cut from a download when they were made, and the pairing was written down then (`audio/SOURCES.txt` and `audio/Impacts/SOURCES.txt` in the project folder). The MP3 files are the downloads themselves, matched here by comparing the files byte for byte. Nothing in this list is a guess.
- **Uploader and ID** are read from the download's file name, which has the form `uploader-title-ID.mp3`. A name with a hyphen in it cannot be told from the title, so go by the full file name if one looks cut short.
- **Licences are not recorded.** Nothing here says which site each sound came from or under what terms. The file names look like downloads from one sound library, but that has not been checked. Before the game is released, look each one up by its uploader and ID and note the licence here.
- **Uploaders:** freesound_community (42), floraphonic (8), universfield (6), soundreality (3), soumages (2), metalcrow (1), u_w4utmqapnm (1), oceaneyes91 (1), u_ngsgp0r6zb (1), brvhrtz (1), pwlpl (1), tbsfx (1), freesounds-4u (1), rodrieffects (1), saboteurcomics (1), yodguard (1), artificiallyinspired (1), kebabus16 (1).
- **Keeping this current.** When a sound file is added, swapped or removed, change its row here as well as the list in `js/tuning.js`.

## Bottle, cap and drinking

### `pop`

The cap coming off. Every open plays a different one, cycling through all five, sometimes with a second layered quietly on top.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `pop_01.wav` | `open/freesound_community-bottle-pop-45531.mp3` | freesound_community | 45531 | trimmed mono WAV, level-matched |
| `pop_02.wav` | `open/freesound_community-opening-a-cap-36052.mp3` | freesound_community | 36052 | trimmed mono WAV, level-matched |
| `pop_03.wav` | `open/freesound_community-open_bottle_soda-106746.mp3` | freesound_community | 106746 | trimmed mono WAV, level-matched |
| `pop_04.wav` | `open/freesound_community-openning-beer-bottle-96615.mp3` | freesound_community | 96615 | trimmed mono WAV, level-matched |
| `pop_05.wav` | `open/universfield-soda-bottle-opening-191996.mp3` | universfield | 191996 | trimmed mono WAV, level-matched |

### `open`

Now and then plays in place of the pop (the **Sound** page sets how often).

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `open_01.wav` | `open/freesound_community-open-cola-bottle-38381.mp3` | freesound_community | 38381 | trimmed mono WAV, level-matched |
| `open_02.wav` | `open/metalcrow-open-bottle-173985.mp3` | metalcrow | 173985 | trimmed mono WAV, level-matched |
| `open_03.wav` | `open/freesound_community-opening-carbonated-beverage-bottle-88514.mp3` | freesound_community | 88514 | trimmed mono WAV, level-matched |
| `open_04.wav` | `cap/freesound_community-080026_open-bottle-cap-82320.mp3` | freesound_community | 82320 | trimmed mono WAV, level-matched |

### `hiss`

Gas escaping as the seal breaks while you lever, and again just after the pop.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `hiss_01.wav` | `hiss/freesound_community-hissing-sound-41717.mp3` | freesound_community | 41717 | trimmed mono WAV, level-matched |
| `hiss_02.wav` | `hiss/freesound_community-gas-out-of-soda-bottle_1-2-89961.mp3` | freesound_community | 89961 | trimmed mono WAV, level-matched |

### `fizz`

Loops quietly while an open bottle fizzes.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `fizz_loop_01.wav` | `hiss/freesound_community-soda-fizzing-80464.mp3` | freesound_community | 80464 | trimmed mono WAV, level-matched |

### `spray`

A shaken bottle foaming over.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `spray_01.wav` | `spray/u_w4utmqapnm-soda-spray-154176.mp3` | u_w4utmqapnm | 154176 | trimmed mono WAV, level-matched |

### `clink`

A cap landing and bouncing on the desk, a cap dropped in the cap jar, and picking a bottle from the pack.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `clink_01.wav` | `cap/freesound_community-bottle-cap-drop-104097.mp3` | freesound_community | 104097 | trimmed mono WAV, level-matched |
| `clink_02.wav` | `cap/freesound_community-bottle-cap-fall-86300.mp3` | freesound_community | 86300 | trimmed mono WAV, level-matched |
| `clink_03.wav` | `cap/freesound_community-bottle-cap-landing-94919.mp3` | freesound_community | 94919 | trimmed mono WAV, level-matched |

### `clunk`

Bottle knocks: a new bottle landing in your hand, a bottle set down on the desk, an empty going in the crate, a bottle added to the pack. Also the door slam if the door file is switched off.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `clunk_01.wav` | `bottle/freesound_community-bottle-hitting-a-table-103415.mp3` | freesound_community | 103415 | trimmed mono WAV, level-matched |
| `clunk_02.wav` | `bottle/freesound_community-setting-drink-down-2-106992.mp3` | freesound_community | 106992 | trimmed mono WAV, level-matched |
| `clunk_03.wav` | `bottle/freesound_community-bottle-clink-101000.mp3` | freesound_community | 101000 | trimmed mono WAV, level-matched |

### `glug`

Drinking (played faster or slower to fit the length of the drink).

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `glug_01.wav` | `drink/freesound_community-glug-glug-glug-39140.mp3` | freesound_community | 39140 | trimmed mono WAV, level-matched |

### `burp`

Sometimes, after a drink. Cycles through all nine.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `burp_01.mp3` | `burp/freesound_community-belch-104998.mp3` | freesound_community | 104998 | the download itself, untouched |
| `burp_02.mp3` | `burp/freesound_community-belch-108051.mp3` | freesound_community | 108051 | the download itself, untouched |
| `burp_03.mp3` | `burp/freesound_community-belch-82496.mp3` | freesound_community | 82496 | the download itself, untouched |
| `burp_04.mp3` | `burp/freesound_community-belch-96445.mp3` | freesound_community | 96445 | the download itself, untouched |
| `burp_05.mp3` | `burp/freesound_community-fast-burp-106002.mp3` | freesound_community | 106002 | the download itself, untouched |
| `burp_06.mp3` | `burp/freesound_community-the-loudest-belch-82404.mp3` | freesound_community | 82404 | the download itself, untouched |
| `burp_07.mp3` | `burp/freesound_community-wet-belch-38617.mp3` | freesound_community | 38617 | the download itself, untouched |
| `burp_08.mp3` | `burp/oceaneyes91-burp-242758.mp3` | oceaneyes91 | 242758 | the download itself, untouched |
| `burp_09.mp3` | `burp/u_ngsgp0r6zb-burp1-201176.mp3` | u_ngsgp0r6zb | 201176 | the download itself, untouched |

## Heart rate and the bathroom run

### `heart`

The heartbeat once your heart rate is high.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `heart_01.mp3` | `heart/brvhrtz-heartbeat-01-brvhrtz-225058.mp3` | brvhrtz | 225058 | the download itself, untouched |
| `heart_02.mp3` | `heart/freesound_community-heartbeat-loop-96879.mp3` | freesound_community | 96879 | the download itself, untouched |
| `heart_03.mp3` | `heart/pwlpl-heartbeat-tense-377250.mp3` | pwlpl | 377250 | the download itself, untouched |
| `heart_04.mp3` | `heart/tbsfx-heartbeat-415837.mp3` | tbsfx | 415837 | the download itself, untouched |

### `run`

The bathroom run: running there and back.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `run_01.mp3` | `Running/freesound_community-running-14658.mp3` | freesound_community | 14658 | the download itself, untouched |

### `door`

The bathroom run: the door slamming.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `door_01.mp3` | `doorslam/freesound_community-wood-door-slam-46791.mp3` | freesound_community | 46791 | the download itself, untouched |

### `pee`

The bathroom run: before the flush.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `pee_01.mp3` | `flush/freesound_community-manpeeingintotoilet-31818.mp3` | freesound_community | 31818 | the download itself, untouched |
| `pee_02.mp3` | `flush/freesound_community-pouring-water-in-bowl-98982.mp3` | freesound_community | 98982 | the download itself, untouched |

### `flush`

The bathroom run: the flush.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `flush_01.mp3` | `flush/floraphonic-toilet-flush-1-175608.mp3` | floraphonic | 175608 | the download itself, untouched |
| `flush_02.mp3` | `flush/freesounds-4u-toilet-flush-1-401155.mp3` | freesounds-4u | 401155 | the download itself, untouched |

## The shooting round

### `flick`

Firing a cap in the shooting round.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/flick_01.wav` | `impacts/soundreality-finger-snap-sound-423220.mp3` | soundreality | 423220 | trimmed mono WAV, level-matched |
| `impacts/flick_02.wav` | `impacts/rodrieffects-snap-sound-effect-226112.mp3` | rodrieffects | 226112 | trimmed mono WAV, level-matched |
| `impacts/flick_03.wav` | `impacts/soundreality-snap-twice-423797.mp3` | soundreality | 423797 | trimmed mono WAV, level-matched |
| `impacts/flick_04.wav` | `impacts/soundreality-finger-snap-reverb-423222.mp3` | soundreality | 423222 | trimmed mono WAV, level-matched |
| `impacts/flick_05.wav` | `impacts/universfield-whip-crack-02-244949.mp3` | universfield | 244949 | trimmed mono WAV, level-matched |
| `impacts/flick_06.wav` | `impacts/freesound_community-folder-snapped-shut-88941.mp3` | freesound_community | 88941 | trimmed mono WAV, level-matched |
| `impacts/flick_07.wav` | `impacts/saboteurcomics-bone-snap-408148.mp3` | saboteurcomics | 408148 | trimmed mono WAV, level-matched |
| `impacts/flick_08.wav` | `impacts/yodguard-creature-claw-snap-2-482531.mp3` | yodguard | 482531 | trimmed mono WAV, level-matched |

### `glass`

Shooting round: glass things breaking (neon sign, coffee mug, empty bottle, desk lamp, TV).

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/glass_01.wav` | `impacts/freesound_community-glass-smash-6266.mp3` | freesound_community | 6266 | trimmed mono WAV, level-matched |
| `impacts/glass_02.wav` (switched off by default) | `impacts/freesound_community-jar-smash-46764.mp3` | freesound_community | 46764 | trimmed mono WAV, level-matched |
| `impacts/glass_03.wav` | `impacts/universfield-glass-bottle-smash-277554.mp3` | universfield | 277554 | trimmed mono WAV, level-matched |
| `impacts/glass_04.wav` | `impacts/universfield-glass-bottle-smash-02-291048.mp3` | universfield | 291048 | trimmed mono WAV, level-matched |
| `impacts/glass_05.wav` | `impacts/universfield-broken-glass-impact-454859.mp3` | universfield | 454859 | trimmed mono WAV, level-matched |
| `impacts/glass_06.wav` (switched off by default) | `impacts/freesound_community-bottle-smash-102939.mp3` | freesound_community | 102939 | trimmed mono WAV, level-matched |

### `metal`

Shooting round: metal things struck (trophy, desk lamp, globe, mini fridge).

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/metal_01.wav` | `impacts/floraphonic-metal-hit-22-193289.mp3` | floraphonic | 193289 | trimmed mono WAV, level-matched |
| `impacts/metal_02.wav` | `impacts/floraphonic-metal-hit-94-200422.mp3` | floraphonic | 200422 | trimmed mono WAV, level-matched |
| `impacts/metal_03.wav` | `impacts/floraphonic-metal-hit-95-200424.mp3` | floraphonic | 200424 | trimmed mono WAV, level-matched |
| `impacts/metal_04.wav` | `impacts/universfield-hammer-steel-impact-454390.mp3` | universfield | 454390 | trimmed mono WAV, level-matched |

### `metal_ping`

Shooting round: the trophy.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/metal_ping_01.wav` | `impacts/freesound_community-bullet-hit-metal-84818.mp3` | freesound_community | 84818 | trimmed mono WAV, level-matched |

### `wood`

Shooting round: wooden things (nightstand, crates, dresser).

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/wood_01.wav` | `impacts/floraphonic-wood-smash-3-170418.mp3` | floraphonic | 170418 | trimmed mono WAV, level-matched |
| `impacts/wood_02.wav` | `impacts/freesound_community-table-smash-47690.mp3` | freesound_community | 47690 | trimmed mono WAV, level-matched |

### `crash`

Shooting round: the boombox.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/crash_01.wav` | `impacts/soumages-iron-smash-with-debris-351841.mp3` | soumages | 351841 | trimmed mono WAV, level-matched |

### `hit_generic`

Shooting round: the jet poster.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/hit_generic_01.wav` | `impacts/freesound_community-080965_bullet-hit-39851.mp3` | freesound_community | 39851 | trimmed mono WAV, level-matched |

### `whoosh_hit`

Loaded, but nothing plays it yet. Add `whoosh_hit` to a thing's `sounds` in `config/targets.json` to use it.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/whoosh_hit_01.wav` | `impacts/floraphonic-metal-whoosh-hit-10-202176.mp3` | floraphonic | 202176 | trimmed mono WAV, level-matched |
| `impacts/whoosh_hit_02.wav` | `impacts/floraphonic-metal-whoosh-hit-4-201906.mp3` | floraphonic | 201906 | trimmed mono WAV, level-matched |
| `impacts/whoosh_hit_03.wav` | `impacts/floraphonic-metal-whoosh-hit-9-201909.mp3` | floraphonic | 201909 | trimmed mono WAV, level-matched |

### `squeak`

Shooting round: the blow-up chair.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/squeak_01.wav` | `impacts/freesound_community-plastic-squeak-103382.mp3` | freesound_community | 103382 | trimmed mono WAV, level-matched |
| `impacts/squeak_02.wav` | `impacts/freesound_community-plastic-squeak2-103383.mp3` | freesound_community | 103383 | trimmed mono WAV, level-matched |
| `impacts/squeak_03.wav` | `impacts/freesound_community-plastic-squeak9-83208.mp3` | freesound_community | 83208 | trimmed mono WAV, level-matched |

### `puncture`

Shooting round: the blow-up chair being punctured.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/puncture_01.wav` | `impacts/soumages-ballon-pop-2-360884.mp3` | soumages | 360884 | trimmed mono WAV, level-matched |

### `tv_on`

Shooting round: the TV coming on when hit.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/tv_on_01.wav` | `impacts/freesound_community-tv-television-on-off-6224.mp3` | freesound_community | 6224 | trimmed mono WAV, level-matched |

### `tv_off`

Shooting round: the TV going off when its static stops.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/tv_off_01.wav` | `impacts/freesound_community-tv-television-on-off-6224.mp3` | freesound_community | 6224 | trimmed mono WAV, level-matched |

### `tv_static_loop`

Shooting round: loops while the TV shows static.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `impacts/tv_static_loop_01.wav` | `impacts/artificiallyinspired-crt-tv-low-buzzing-static-577992.mp3` | artificiallyinspired | 577992 | trimmed mono WAV, level-matched |

### `tink`

A cap hitting the window, or a thing that does not break.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `glass_01.mp3` | `bottle/freesound_community-glass-clink-101196.mp3` | freesound_community | 101196 | the download itself, untouched |
| `glass_02.mp3` | `bottle/freesound_community-bottle-clink-101000.mp3` | freesound_community | 101000 | the download itself, untouched |

### `ricochet`

Loaded, but nothing plays it yet. A thing in the room can use it: add `ricochet` to its `sounds` in `config/targets.json`.

| File in `assets/audio` | Cut from (in the project's `sfx` folder) | Uploader | ID | Kept as |
|---|---|---|---|---|
| `ricochet_01.mp3` | `bullet/freesound_community-pistol_riccochet-7046.mp3` | freesound_community | 7046 | the download itself, untouched |
| `ricochet_02.mp3` | `bullet/kebabus16-bullet-ricochet-on-a-metal-surface-1-432479.mp3` | kebabus16 | 432479 | the download itself, untouched |

## Made in code (no file)

These 30 sounds are synthesized in `js/audio.js`, so there is nothing to credit. The names are the ones on the **Sound** page of the tuning panel.

| Role | What it is |
|---|---|
| `punch` | Pop punch (layered on every pop) |
| `psst` | Gas escaping (seal breaks) |
| `creak` | Creak |
| `hook` | Hook click |
| `flip` | Flip swish |
| `lose` | Lose sting |
| `win` | Win sting |
| `slip` | Slip |
| `coin` | Coin (deposit / cash) |
| `pack` | New pack thud |
| `ding` | Ding (opener taps the glass) |
| `steps` | Footsteps (used if the running file is off) |
| `squirm` | Squirming in the chair |
| `whoosh` | Cap in flight: whoosh |
| `boing` | Boing |
| `thud` | Soft hit: thud |
| `buzz` | The fly buzzing |
| `clatter` | Missed cap clatters away |
| `deflate` | Blow-up chair deflating: slow hiss |
| `shards` | Glass shards (the tinkle on breaking glass) |
| `clean` | Clean pop (the crisp ting on a well-timed pop) |
| `tap` | Tap on the glass (settling a shaken bottle) |
| `stamp` | Stamp thunk (a proof of purchase stamp earned) |
| `fuse` | Bottle rocket: the fuse burning, a spitting hiss until you throw |
| `launch` | Bottle rocket: the launch whistle (a rising scream with a wobble for SKY SCREAMER) |
| `boom` | Bottle rocket: the boom, the loudest thing in the game |
| `crackle` | Bottle rocket: the crackle after SKY SCREAMER |
| `outside` | After a rocket: a car alarm or a dog barking outside |
| `zip` | The backpack's zip, opening and closing |
| `twang` | The slingshot snapping forward |
| `gurgle` | The flush handle pulled a second time: the empty tank, a thin trickle and a few bubbles |

The five rocket sounds are stand-ins. A recording dropped in `../audio/impacts` and imported with `node tools/import-rockets.mjs` replaces the synth for its role (see **Bottle rockets** in the README); none has been added yet, so there is nothing to credit. The slingshot's stretch uses `creak`.

The room tone (`js/roomtone.js`) is also made in code: a soft room rumble, the fridge hum, a distant lawnmower and bird calls, each with a slider under **Room tone** on the Sound page. The lawnmower comes and goes: about a minute of it, then about four minutes without (two more sliders there). So is the burst of static between radio items (`js/radio.js`). A recording in `assets/audio/ambience` replaces the made-up room tone; there is none at present.

## The radio

The music is the project's own: it is copied from `../audio/radio` by `node tools/import-radio.mjs`, and the README in that folder says how the files were made (MP3, 128 kbps, about -16 LUFS). Each file has a **use** tick and a **▶** button under **Radio files** on the Sound page. Where the music itself came from, and its licence, is not recorded here.

| Folder | Files | What they are |
|---|---|---|
| `assets/audio/radio/music` | `action-rock-01`, `action-rock-02` | Instrumental loops for shooting rounds (about 20.7 s each) |
| `assets/audio/radio/music` | `hip-hop-groove-01`, `hip-hop-groove-02`, `instrumental-01`, `instrumental-02`, `lazy-afternoon-01`, `lazy-afternoon-02` | Instrumental loops for opening bottles (about 20.7 s each) |
| `assets/audio/radio/songs` | `cardiac-event`, `cola-ish`, `ez-twist`, `grandpas-original`, `jackpot-gold`, `nap-time`, `regret-zero`, `smidge`, `trunk-temp` | Full brand songs with vocals, one for each of the nine brands (streamed when played, on the radio or as a cassette single) |
| `assets/audio/radio/jingles` | the same nine names | A 20 second cut of each song, for ad breaks; matched to the brand by file name |
| `assets/audio/radio/idents` | none yet | Station idents |

## Downloads not used

31 of the 105 downloads in `sfx` are not in the game (alternates that were not picked). They are not listed here.
