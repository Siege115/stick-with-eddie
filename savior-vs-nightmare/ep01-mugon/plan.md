# Savior vs Nightmare, Ep 1: how it is made

Status: built with free tools only. No credits spent on images, video, voice or sound.
Not posted. Posting needs the owner's explicit OK.

The owner dropped the paid generators on 2026-12-24 ("just create the videos however you can"), so the whole episode is real 3D animation made in code.

## Build
Run from the repo root (needs the Kokoro and Whisper files in `models/`, and `npm i --no-save @fontsource/anton @fontsource/montserrat`).
1. `python film/voice.py audio/svn01` : narrator and Eddie's whisper (local Kokoro voices, not clones)
2. `python film/timeline.py audio/svn01/voice.json film/timeline.json` : shot lengths follow the voice
3. `node film/events.mjs` : footsteps and wheel stops for the sound, from the same paths the picture uses
4. `python film/audio.py film/timeline.json audio/svn01 audio/svn01/mix.wav` : effects are synthesised; the music is our own score (`film/score.py`) played by FluidSynth with the FluidR3 GM sound bank (MIT licence; `apt install fluidsynth fluid-soundfont-gm`)
5. In `film/`: `node motion.mjs` measures foot sliding and jumps, `node render.mjs stills <dir> 540 "4:2.5,7:4.7"` for checks, `node render.mjs film <partsdir> 1080 <worker> <workers>` for the picture (run several workers; finished parts are skipped)
6. `film/assemble.sh <partsdir> <mix.wav> <out.mp4>`

| File | Holds |
|---|---|
| `film/gait.js`, `film/paths.js` | planted footsteps, body paths, hit times |
| `film/anat.html` | close-up check of hands and joints (`node shoot.mjs anat.html <dir> body hands`) |
| `film/core.js` | sculpting, cel shading, ink lines, lens and colour effects |
| `film/chars.js` | Eddie, Mugon, Hibiki, drum, faces |
| `film/sets.js` | house, Silent World, wheels, bedroom, debris, rings |
| `film/film.js` | the 12 shots, captions |

## References (checked from still frames, on mute; audio not reviewed)
| Video | Length | Views | What it does |
|---|---|---|---|
| spintilldawn (main) | 83 s | 2.5M | Flat 2D. Matchup at 5.7 s, house at 15 s, savior about 38 s, "You made it" about 70 s. About 24 cuts. |
| cursed.cells | 621 s | 7.7M | Painted 2D, a 10-minute film with a live survival-chance meter. |
| novaalabs | 85 s | 485K | Flat 2D, same structure as the main reference. |
| dr.zynexxx | 93 s | 54K | Flat 2D, uses existing anime characters. |

None of the four is 3D. All rely on characters owned by others or folklore; ours are original.

## Decisions the owner still has to confirm
1. **Opening and loop line changed.** The scripted opening was word for word the main reference's opening, and Script 1 forbids copying wording. Used instead: "Something hunts you tonight. Something else might save you." The last whisper is "Something hunts you tonight."
2. **Close to the reference, kept as written:** "Make it to morning?" and coming down for water around 3 AM.
3. **Hibiki's name and power.** Kamen Rider Hibiki is an existing hero who fights monsters with drumsticks. Name kept because the owner locked it. Alternative: Zankyo ("reverberation", meaning not verified).
4. **Eddie** is a new design, not the channel's bald stick figure, and the channel bible sets Shorts to true stories of 55-65 s.

## Facts checked
- Mugon (無言): silence, not speaking (Jisho, JapanDict). Hibiki (響き): echo, reverberation, resonance (Jisho, Nihongo Master).
