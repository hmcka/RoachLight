// Everything the game needs to remember while it runs lives in this one object.
// Other files import it, read it, and change it.
import { WIDTH, HEIGHT } from "./config.js";

const BEST_KEY = "lightsOnBest"; // where the best score is saved in the browser

export const state = {
  // Which phase the game is in
  running: false,
  paused: false,
  over: false,

  // Score and timer
  score: 0,
  timeLeft: 60,
  length: 60,
  best: Number(localStorage.getItem(BEST_KEY) || 0),

  // Things on the floor
  roaches: [],
  spawnTimer: 0,
  light: { x: WIDTH / 2, y: HEIGHT / 2, r: 95 },

  // Chosen in the settings panel
  speedMultiplier: 1,
  darkness: 1,

  // Arrow keys currently held down
  keys: new Set(),

  // Screen reader bookkeeping
  lastAnnouncedScore: 0,
  announceTimer: 0,
};

// Put everything back to the start of a round, using the chosen settings.
export function resetState(settings) {
  state.length = settings.length;
  state.light.r = settings.lightSize;
  state.speedMultiplier = settings.roachSpeed;
  state.darkness = settings.darkness;

  state.score = 0;
  state.timeLeft = state.length;
  state.roaches = [];
  state.spawnTimer = 0;
  state.lastAnnouncedScore = 0;
  state.announceTimer = 0;
  state.keys.clear();
  state.light.x = WIDTH / 2;
  state.light.y = HEIGHT / 2;

  state.running = true;
  state.paused = false;
  state.over = false;
}

// Save the score if it beats the best. Returns true when it's a new best.
export function saveBestScore() {
  if (state.score <= state.best) return false;
  state.best = state.score;
  localStorage.setItem(BEST_KEY, state.best);
  return true;
}
