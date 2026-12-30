Storm, hail and tornado sounds, from sfx/weather (licensed library files).

Format: 44.1 kHz, 16-bit WAV. Beds are stereo and not positional (play them flat, everywhere). Tornado layers and one-shots are mono, for positional sound placed at the funnel. Loops have a crossfade built in at the seam, so loop the whole file.
Levels: beds about -21 to -24 LUFS, tornado loops about -19 to -22, one-shots as loud as their peaks allow (no higher than -1 dB). No limiter. Start every volume even and set them by ear.

How they fit together (the storm in order):
- Building up: storm_wind_low_loop, then storm_rumble_loop underneath. thunder_roll_far_01/02 now and then.
- Hail: hail_loop outside; hail_on_vehicle_loop on top while in the truck or tank (it is a car roof being hit); hail_light_loop for the start and end of the hail.
- Touchdown: tornado_touchdown once, at the funnel.
- The tornado, faded by distance: tornado_far_loop (low-passed, over 150 m), tornado_mid_loop (50 to 150 m), tornado_near_loop + tornado_whirl_loop (under 50 m), with tornado_debris_loop and tornado_sub_loop added under 40 m and with strength. storm_wind_high_loop replaces storm_wind_low_loop as it gets close.
- Strength going up: tornado_surge_01/02/03 or tornado_swell, at the funnel.
- Not here, still needed: a tornado siren (make it in code), close thunder cracks, plain rain. thunder_roll_far_01/02 are stand-ins cut from a volcano rumble, low-passed.

Close range (added later, from sfx/weather/Tornado): four stereo layers made to play together and stay in step. Start all four at the same moment, looping, and fade them in one after another as the funnel gets closer:
- tornado_close_01_wind_loop from about 60 m
- tornado_close_02_howl_loop from about 40 m
- tornado_close_03_debris_light_loop from about 25 m
- tornado_close_04_debris_heavy_loop from about 12 m, and inside it
They sit on top of tornado_near_loop and tornado_whirl_loop, which can fade down as these come up. The original heavy debris file was exported about 6 dB over full scale; it was turned down here.

Before release: confirm the licence on the original library files covers use in a published game.

file | channels | length | LUFS | peak | made from
storm_wind_low_loop.wav | stereo | 16.0s | -22.0 | -9.7 | Wind Synth Strong Deep Muffled 10-26s
storm_wind_high_loop.wav | stereo | 16.0s | -21.0 | -10.9 | Wind Synth Very Strong Deep Rushing 20-36s
storm_rumble_loop.wav | stereo | 16.0s | -24.0 | -6.1 | Rumble LFE Soft Sub Motion 4-20s
hail_loop.wav | stereo | 16.0s | -21.0 | -4.7 | Hailstorm Heavy 4-20s
hail_on_vehicle_loop.wav | stereo | 16.0s | -20.0 | -4.2 | Car Interior Hail 02 (binaural) 3-19s
hail_light_loop.wav | stereo | 16.0s | -24.0 | -5.4 | Car Interior Hail 01 (binaural) 22-38s, the quieter end
tornado_far_loop.wav | mono | 16.0s | -22.0 | -6.7 | Approaching Tornado 40-56s, low-passed 900 Hz
tornado_mid_loop.wav | mono | 16.0s | -20.0 | -4.9 | Approaching Tornado 100-116s
tornado_near_loop.wav | mono | 16.0s | -19.0 | -2.1 | Twister 02 1-17s + Twister 03 1-17s
tornado_debris_loop.wav | mono | 16.0s | -21.0 | -4.8 | Earthquake Large Rock Destruction Dense 5-21s
tornado_sub_loop.wav | mono | 16.0s | -22.0 | -3.7 | Earthquake Rumble Constant Low Freq 4-20s
tornado_whirl_loop.wav | mono | 12.0s | -20.0 | -7.2 | Twister 01 1-13s
tornado_touchdown.wav | mono | 24.0s | -22.9 | -1.0 | Volcano Eruption Layer S01 0-24s
tornado_surge_01.wav | mono | 10.5s | -20.2 | -1.0 | Volcano Eruption Layer S00 0-10.5s
tornado_surge_02.wav | mono | 11.4s | -24.1 | -1.0 | Volcano Eruption Layer S00 10.6-22s
tornado_surge_03.wav | mono | 14.0s | -21.6 | -1.0 | Volcano Eruption Layer S02 0-14s
tornado_swell.wav | mono | 20.0s | -27.5 | -1.0 | Volcano Eruption Layer S03 2-22s, rising to a peak about 8 s in
thunder_roll_far_01.wav | mono | 16.0s | -24.0 | -3.4 | Volcano S02 0-16s, low-passed 500 Hz (stand-in)
thunder_roll_far_02.wav | mono | 16.0s | -26.4 | -1.0 | Volcano S03 4-20s, low-passed 450 Hz (stand-in)
tornado_close_01_wind_loop.wav | stereo | 22.5s | -22.0 | -11.9 | sfx/weather/Tornado/Tornado_01_wind.mp3 0.5-23s
tornado_close_02_howl_loop.wav | stereo | 22.5s | -20.0 | -8.9 | sfx/weather/Tornado/Tornado_02_wind_howel.mp3 0.5-23s
tornado_close_03_debris_light_loop.wav | stereo | 22.5s | -18.0 | -4.9 | sfx/weather/Tornado/Tornado_03_wind_howel_debris_light.mp3 0.5-23s
tornado_close_04_debris_heavy_loop.wav | stereo | 22.5s | -16.0 | -1.6 | sfx/weather/Tornado/Tornado_03_wind_howel_debris_heavy.mp3 0.5-23s
