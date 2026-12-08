# Lights On! — project notes

Reference notes for working on this game: what it is, how it's built, and the decisions made so far (and why).
Edit freely; this file is the project's memory. How to work on the project (role, boundaries, writing style) is in [CLAUDE.md](CLAUDE.md).

## The game

Roaches scurry across a dark tile floor. The player moves a flashlight (a circle of light in the darkness) with the mouse, trackpad, arrow keys or a finger. Any roach caught in the light is zapped for 1 point. Timed rounds, a score, a best score, and a Restart button.

**Accessibility is a core goal**. The game should be fully playable without sight (by sound and screen reader) and by keyboard alone.

## Running it

The JavaScript uses modules (`import` / `export`), which browsers refuse to load from a file opened directly from disk. Serve it instead:

- VS Code: **Live Server** extension → right-click `index.html` → _Open with Live Server_ (reloads on save), or
- `node serve.js`, then open `http://localhost:5178`

### Testing on a phone

1. Connect the phone to the same Wi-Fi as the computer.
2. Run `node serve.js`. It prints the computer's network addresses, e.g. `http://192.168.1.115:5178`. If it prints several, the one starting `192.168.` is usually the home Wi-Fi (others may be a VPN).
3. Type that address into the phone's browser.
4. The first time, Windows may ask whether to let Node.js through the firewall: allow it on **private** networks only.

`serve.js` doesn't serve hidden files or folders (like `.git`), since other devices on the network can reach it. Live Server doesn't do this, so don't use it for phone testing.

## Files

| File              | What it does                                                                           |
| ----------------- | -------------------------------------------------------------------------------------- |
| `index.html`      | Page structure: score bar, game canvas, start/pause/end screens, controls and settings |
| `css/style.css`   | All styling; theme colors are variables in `:root` at the top                          |
| `js/main.js`      | Starting point: game loop, start / pause / end, wiring                                 |
| `js/config.js`    | **Tuning numbers**: speeds, sizes, roach counts, sound levels. Most tweaks happen here |
| `js/state.js`     | Everything the game remembers (score, time, roaches, light, best score)                |
| `js/floor.js`     | Draws the tile floor once                                                              |
| `js/roach.js`     | Roach spawning, movement and drawing (leg shapes are in the `LEGS` table)              |
| `js/light.js`     | Flashlight movement and the darkness/spotlight effect                                  |
| `js/input.js`     | Mouse, trackpad, touch and keyboard; pauses on tab switch or phone rotation            |
| `js/audio.js`     | Scuttle sound (generated in code) and zap sound (from a file)                          |
| `js/announce.js`  | Screen reader messages                                                                 |
| `sounds/slap.mp3` | Zap sound                                                                              |
| `serve.js`        | Tiny local web server for previewing, on this computer or a phone on the same Wi-Fi    |

## How the game works (patterns)

- **Game loop**: `update(dt)` changes numbers, `draw()` paints them, about 60 times a second. `dt` (seconds since the last frame) keeps speed the same on fast and slow computers.
- **Canvas for the game, real HTML for everything else.** Screen readers can't see canvas drawings, so the score, buttons, menus and settings are regular HTML elements.

## Accessibility decisions

### Screen reader announcements

- **Start:** "Game started. You have 60 seconds. Find the roaches!"
- **Halfway:** "_N_ seconds left." (half of whatever length is chosen)
- **At `LOW_TIME` (10 s):** "10 seconds left!" This is the same moment the timer turns red, and both use `LOW_TIME`, so they can't drift apart.
- **No 5-4-3-2-1 countdown.** Considered and rejected: too much speech.
- **Score:** "Score _N_", at most every 1.5 s (`ANNOUNCE_EVERY`) so it doesn't flood.
- Time warnings and game start/end use `alert()` (urgent); score uses `announce()` (polite). They're separate so a score update can't replace a time warning.

### Sound for non-visual play

- The **nearest roach only** makes a scuttling sound. Several at once would be a wall of noise.
- **Louder = closer.** **Left/right** = stereo panning (headphones recommended; on one speaker it's lost). **Higher pitch = roach above the light, lower = below.** Pitch works on any speaker.
- A frozen roach still scuttles quietly (`SCUTTLE_TICKS_STILL`) so it can still be found.
- **Sound direction** setting: "Same in both ears" for people who hear better in one ear.

### Declined for now

- A **T** key to ask for the time and score on demand.

## Phone version (in progress)

Decisions made before building:

- **Touch moves the light like a trackpad.** The finger can go anywhere on the floor; the light moves by the same distance and direction as the finger's drag. It does not jump to the finger. Why: on a small screen, a light under the finger is hidden by the finger.
- **Sideways (landscape) is the main layout.** On phones held sideways, the floor fills the screen with a compact score bar. The game world stays 960 × 600, so roach movement and sound panning don't change.
- **Upright (portrait) must still work.** It shows a smaller floor plus a hint to turn the phone (and to turn off rotation lock if the screen doesn't rotate). Why: WCAG 1.3.4 says content must not require one orientation; some players have a phone mounted in a fixed position. A web page can't override a phone's rotation lock.
- **The game pauses when the phone rotates mid-game**, as it already does when switching tabs. Rotating takes a moment and the player loses their grip.
- **Phone screen readers come later.** VoiceOver and TalkBack take over finger dragging, so a screen-reader player can't drag the light. Plan: get the sighted touch version working first, then design a separate approach (e.g. on-screen direction buttons) and test it on a real phone.

How it's built (first round, not yet tested on a real phone):

- **Touch drag** (`js/input.js`): only for `pointerType === "touch"`; mouse, trackpad and pen still jump the light to the pointer. One finger at a time. `TOUCH_DRAG_SPEED` in `config.js` (1.5) makes the light move farther than the finger, so it can cross the floor without lifting the finger as often.
- **Sideways layout** (`css/style.css`, `(orientation: landscape) and (max-height: 31.25rem)`): a two-column grid. Left: the title, full size but on two lines ("Lights / On!") so it fits the column, then the score bar as a column. Right: the floor (as wide as fits without being taller than the screen), with Controls and Settings directly under it at the same width. The intro sentence is visually hidden (no room) but still read by screen readers.
- **Which device is it?** `(hover: none) and (pointer: coarse)` means "a finger is the main pointer": phones and tablets, but not touchscreen laptops. It switches the start-screen instructions (`.for-touch` / `.for-pointer`) and shows the rotate hint. `(any-pointer: coarse)` (any touch screen, laptops included) makes buttons at least 2.75rem (44px) tall.
- **Sound button** in the score bar ("Sound: On / Off"), since phones have no M key. It stays in step with the Sound dropdown.
- **iPhone silent switch:** `navigator.audioSession.type = "playback"` (in `audio.js`) lets the game play sound with the switch on, like a music app. Players turn sound off with the Sound button.
- **Start / pause / end screens scroll** if they're taller than the floor (small screens). The card is centered with `margin: auto`, which keeps its top reachable; `align-items: center` would cut it off.

## Look and feel

- **Floor:** neutral beige/tan checkerboard tiles with a faint diamond.
- **Darkness:** fully black by default; the light is a soft-edged circle with a faint warm ring.
- **Roach:** a creepy-but-not-gory **one-color silhouette** (`#3a1c08`). Long whip antennae, a wide flat head shield, jointed spiny legs **kept close to the body**. Long sprawling legs made earlier versions look like a spider. Goal: someone who's "ick" about bugs reacts with "ugh."
- **Zapped roach:** one lighter color (`#6a3f1b`), legs splayed, white X (85% size, `X_MARK_SCALE`), fades out.
- **"+1":** same color as the roach (white was hard to see on the tiles).
- **Size:** `ROACH_SCALE = 1.38`. The X and "+1" don't scale with the roach.

### CSS units

- **Base font size is `100%`** (on `html`), not `16px`. It's 16px by default, but follows the player's browser text-size setting; a `px` base would lock every `rem` value to 16px and undo the rest of this section.
- **No `px` for padding, margins, gaps, widths or breakpoints.** Why: a player who raises their browser's default text size (common with low vision) gets bigger `rem` and `em` spacing to match; `px` spacing stays fixed and crowds the text (WCAG 1.4.4, 1.4.12).
- **Spacing scale:** `--space-1` to `--space-5` in `:root` (0.25, 0.5, 0.75, 1, 1.25rem). Use these for page and panel spacing instead of new numbers.
- **`em` inside components** whose spacing should follow their own text: button, dropdown and `<kbd>` padding.
- **`px` stays** for borders, outlines, `border-radius` and the 1px screen-reader-only pattern.

## Sound decisions

- **Scuttle volume:** 0.03 (farthest) to 1.4 (closest), for a dramatic difference.
- Loudness checks: keep peaks under 1.0 to avoid distortion. The zap sound file (`sounds/slap.mp3`) is recorded very loud, so it's played well below full.
