# Lights On! — project notes

Reference notes for working on this game: what it is, how it's built, and the decisions made so far (and why).
Edit freely; this file is the project's memory.

## The game

Roaches scurry across a dark tile floor. The player moves a flashlight (a circle of light in the darkness) with the mouse, trackpad or arrow keys. Any roach caught in the light is zapped for 1 point. Timed rounds, a score, a best score, and a Restart button.

**Accessibility is a core goal**, not an add-on. The game should be fully playable without sight (by sound and screen reader) and by keyboard alone.

## Running it

The JavaScript uses modules (`import` / `export`), which browsers refuse to load from a file opened directly from disk. Serve it instead:

- VS Code: **Live Server** extension → right-click `index.html` → *Open with Live Server* (reloads on save), or
- `node serve.js`, then open `http://localhost:5178`

## Files

| File | What it does |
|---|---|
| `index.html` | Page structure: score bar, game canvas, start/pause/end screens, controls and settings |
| `css/style.css` | All styling; theme colors are variables in `:root` at the top |
| `js/main.js` | Starting point: game loop, start / pause / end, wiring |
| `js/config.js` | **Tuning numbers**: speeds, sizes, roach counts, sound levels. Most tweaks happen here |
| `js/state.js` | Everything the game remembers (score, time, roaches, light, best score) |
| `js/floor.js` | Draws the tile floor once |
| `js/roach.js` | Roach spawning, movement and drawing (leg shapes are in the `LEGS` table) |
| `js/light.js` | Flashlight movement and the darkness/spotlight effect |
| `js/input.js` | Mouse, trackpad and keyboard |
| `js/audio.js` | Scuttle sound (generated in code) and zap sound (from a file) |
| `js/announce.js` | Screen reader messages |
| `sounds/slap.mp3` | Zap sound |
| `serve.js` | Tiny local web server for previewing |

## How the game works (patterns)

- **Game loop**: `update(dt)` changes numbers, `draw()` paints them, about 60 times a second. `dt` (seconds since the last frame) keeps speed the same on fast and slow computers.
- **Canvas for the game, real HTML for everything else.** Screen readers can't see canvas drawings, so the score, buttons, menus and settings are regular HTML elements.

## Accessibility decisions

### Screen reader announcements
- **Start:** "Game started. You have 60 seconds. Find the roaches!"
- **Halfway:** "*N* seconds left." (half of whatever length is chosen)
- **At `LOW_TIME` (10 s):** "10 seconds left!" This is the same moment the timer turns red, and both use `LOW_TIME`, so they can't drift apart.
- **No 5-4-3-2-1 countdown.** Considered and rejected: too much speech.
- **Score:** "Score *N*", at most every 1.5 s (`ANNOUNCE_EVERY`) so it doesn't flood.
- Time warnings and game start/end use `alert()` (urgent); score uses `announce()` (polite). They're separate so a score update can't replace a time warning.

### Sound for non-visual play
- The **nearest roach only** makes a scuttling sound. Several at once would be a wall of noise.
- **Louder = closer.** **Left/right** = stereo panning (headphones recommended; on one speaker it's lost). **Higher pitch = roach above the light, lower = below.** Pitch works on any speaker.
- A frozen roach still scuttles quietly (`SCUTTLE_TICKS_STILL`) so it can still be found.
- **Sound direction** setting: "Same in both ears" for people who hear better in one ear.

### WCAG
- **1.4.2 Audio Control:** Sound on/off setting, Volume setting (separate from the system volume), **M** key, and Pause silences everything. Sound settings apply immediately.
- **2.1.4 Character Key Shortcuts:** **P / R / M / Esc** work only when focus is in the game area (score bar and game floor), so speech-input users can't trigger them by accident elsewhere on the page.
- Zapped roaches are marked by **shape** (a white X), not only by color.
- "Reduce motion" setting is respected (the floating "+1" is skipped).
- The game pauses automatically when the window or tab loses focus.

### Declined for now
- A **T** key to ask for the time and score on demand.

## Look and feel

- **Floor:** neutral beige/tan checkerboard tiles with a faint diamond.
- **Darkness:** fully black by default; the light is a soft-edged circle with a faint warm ring.
- **Roach:** a creepy-but-not-gory **one-color silhouette** (`#3a1c08`). Long whip antennae, a wide flat head shield, jointed spiny legs **kept close to the body**. Long sprawling legs made earlier versions look like a spider. Goal: someone who's "ick" about bugs reacts with "ugh."
- **Zapped roach:** one lighter color (`#6a3f1b`), legs splayed, white X (85% size, `X_MARK_SCALE`), fades out.
- **"+1":** same color as the roach (white was hard to see on the tiles).
- **Size:** `ROACH_SCALE = 1.38`. The X and "+1" don't scale with the roach.

## Sound decisions

- **Zap:** `sounds/slap.mp3` from Pixabay, played at `ZAP_VOLUME 0.4` with a gentle muffle (`ZAP_MUFFLE 5000` Hz). The first 0.045 s of silence is skipped so it lands on the catch.
  - Rejected along the way: a falling "space" zap, a generated shoe stomp, and a generated bug zapper (it sounded like a fart).
  - **To do:** record the sound's source and license (e.g. in a `CREDITS.md`) before making the game public.
- **Scuttle volume:** 0.03 (farthest) to 1.4 (closest), for a dramatic difference.
- Loudness checks: keep peaks under 1.0 to avoid distortion. The file is recorded very loud, so it's played well below full.

## Workflow

- One branch per change, merged into `main` through a pull request on GitHub.
- When committing in VS Code, **stage new files yourself** (the **+** button). Committing with nothing staged once left new (untracked) files out.

## Ideas and next steps

- CSS for the area around the game board.
- Possibly a grid layout in the Controls and settings panel. Keep the `<summary>` short; put sections in the area that opens below it.
