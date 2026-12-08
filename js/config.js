// Tuning numbers for the game, all in one place.
// Change a value here, save, and reload the page to see the effect.

// Size of the game world. Everything is drawn in these units, then scaled to fit the screen.
export const WIDTH = 960;
export const HEIGHT = 600;

// Floor
export const TILE_SIZE = 60;

// Flashlight
export const LIGHT_SPEED = 400;        // pixels per second with the arrow keys
export const LIGHT_SPEED_FAST = 700;   // ...while holding Shift
export const TOUCH_DRAG_SPEED = 1.5;   // touch: the light moves this many times as far as the finger drags
export const ZAP_RADIUS = 0.8;        // a roach is zapped inside this fraction of the light's radius

// Roaches
export const ROACHES_AT_START = 3;
export const ROACHES_MAX = 9;
export const ROACH_ADD_EVERY = 10;     // seconds between adding one more roach to the floor
export const ROACH_SPAWN_DELAY_MIN = 0.4; // seconds to wait before the next roach walks in (a random time
export const ROACH_SPAWN_DELAY_MAX = 1.2; // between these two), so they don't all arrive at once
export const ROACH_MIN_SPEED = 70;     // pixels per second, before the speed setting is applied
export const ROACH_MAX_SPEED = 140;
export const ROACH_FREEZE_CHANCE = 0.25; // how often a roach stops still: about once every 4 seconds of running
export const ROACH_FREEZE_MIN = 0.3;   // seconds a frozen roach stays still (a random time between these two)
export const ROACH_FREEZE_MAX = 1.2;
export const ROACH_FLEE_DISTANCE = 2.2; // roaches start turning away when the light is this many light-radiuses away
export const ROACH_FLEE_TURN = 1.2;    // how sharply they turn away: higher = harder to catch
export const ROACH_FADE_TIME = 1.2;    // seconds a zapped roach stays visible
export const ROACH_SCALE = 1.38;       // roach drawing size: 1 = original, 1.38 = 38% bigger (the X and "+1" stay the same)
export const X_MARK_SCALE = 0.85;      // size of the white X on a zapped roach (length and thickness): 1 = original, 0.85 = 85%

// Sound: the nearest roach scuttles, louder as the light gets closer
export const SCUTTLE_TICKS_PER_SEC = 28;    // how busy the scuttle sounds while a roach runs
export const SCUTTLE_TICKS_STILL = 5;       // ...and while it's frozen in place (quiet, but still findable)
export const SCUTTLE_PITCH = 2600;          // center pitch of the rustle, in hertz
export const SCUTTLE_PITCH_OCTAVES = 1;     // how much higher/lower a roach at the top/bottom edge sounds
export const SCUTTLE_MIN_VOLUME = 0.03;     // the farthest roach is still faintly audible
export const SCUTTLE_MAX_VOLUME = 1.4;      // a roach right next to the light (above 1 = louder than the original)
export const HEARING_DISTANCE = 900;        // beyond this distance, a roach is at minimum volume
export const PAN_DISTANCE = 450;            // a roach this far left/right is fully in one ear
// The sound when a roach is caught: a recorded slap from Pixabay (sounds/slap.mp3)
export const ZAP_SOUND_FILE = "sounds/slap.mp3";
export const ZAP_SOUND_START = 0.045;      // seconds of silence at the start of the file to skip
export const ZAP_VOLUME = 0.4;             // the file is recorded very loud, so play it well below full
export const ZAP_MUFFLE = 5000;            // soften sounds above this pitch (Hz); lower = more muffled

// When this many seconds are left, the timer turns red and screen readers hear a warning
export const LOW_TIME = 10;

// Screen reader score updates happen at most this often (seconds)
export const ANNOUNCE_EVERY = 1.5;

// Respect the "reduce motion" setting in the person's operating system
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Draw at higher resolution on sharp (high-DPI) screens, capped at 2x for speed
export const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
