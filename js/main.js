// Lights On! — the starting point.
// This file connects the pieces, runs the game loop, and handles start / pause / end.
//
//   config.js   tuning numbers (speeds, sizes, counts)
//   state.js    what the game remembers (score, time, roaches, light)
//   floor.js    draws the tile floor
//   roach.js    roach spawning, movement and drawing
//   light.js    flashlight movement and the darkness effect
//   input.js    mouse, trackpad, touch and keyboard
//   audio.js    scuttling and zap sounds
//   announce.js screen reader messages
import {
  WIDTH, HEIGHT, ANNOUNCE_EVERY, LOW_TIME, pixelRatio,
  ROACH_SPAWN_DELAY_MIN, ROACH_SPAWN_DELAY_MAX,
} from "./config.js";
import { state, resetState, saveBestScore } from "./state.js";
import { createFloor } from "./floor.js";
import { createRoach, targetRoachCount, updateRoach, drawRoach, isGone } from "./roach.js";
import { createDarknessLayer, drawDarkness, isInBeam } from "./light.js";
import { setupInput, applyKeyboardMovement } from "./input.js";
import { announce, alert } from "./announce.js";
import {
  initAudio, applySoundSettings, isSoundOn, setAudioPaused,
  updateScuttle, stopScuttle, playZap,
} from "./audio.js";

// ---------- Page elements ----------
const $ = id => document.getElementById(id);
const canvas = $("game");
const ctx = canvas.getContext("2d");

// Draw at full sharpness on high-DPI screens
canvas.width = WIDTH * pixelRatio;
canvas.height = HEIGHT * pixelRatio;
ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

const floor = createFloor();
const darkness = createDarknessLayer();
$("best").textContent = state.best;

// ---------- Game loop ----------
// requestAnimationFrame calls frame() before each screen refresh (about 60 times a second).
let lastTime = performance.now();

function frame(now) {
  // dt = seconds since the last frame, capped so a hiccup can't make things jump
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (state.running && !state.paused) update(dt);
  draw();
  requestAnimationFrame(frame);
}

// Change the numbers: timer, roaches, score.
function update(dt) {
  applyKeyboardMovement(dt);

  // Timer
  const secondsBefore = Math.ceil(state.timeLeft);
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  const secondsNow = Math.ceil(state.timeLeft);
  if (secondsNow !== secondsBefore) showTime(secondsNow);
  if (state.timeLeft <= 0) return endGame();

  // Add roaches until there are enough on the floor
  state.spawnTimer -= dt;
  const alive = state.roaches.filter(r => !r.dead).length;
  if (alive < targetRoachCount(state.length - state.timeLeft) && state.spawnTimer <= 0) {
    state.roaches.push(createRoach(state.light, state.speedMultiplier));
    state.spawnTimer = ROACH_SPAWN_DELAY_MIN + Math.random() * (ROACH_SPAWN_DELAY_MAX - ROACH_SPAWN_DELAY_MIN);
  }

  // Move roaches and zap any caught in the light
  for (const r of state.roaches) {
    updateRoach(r, dt, state.light);
    if (!r.dead && isInBeam(state.light, r.x, r.y)) {
      r.dead = true;
      state.score++;
      $("score").textContent = state.score;
      playZap();
    }
  }
  state.roaches = state.roaches.filter(r => !isGone(r));

  // The nearest live roach makes the scuttling sound
  updateScuttle(nearestRoach(), state.light);

  // Tell screen readers the score, but not more often than every ANNOUNCE_EVERY seconds
  state.announceTimer -= dt;
  if (state.score !== state.lastAnnouncedScore && state.announceTimer <= 0) {
    announce(`Score ${state.score}`);
    state.lastAnnouncedScore = state.score;
    state.announceTimer = ANNOUNCE_EVERY;
  }
}

function nearestRoach() {
  let nearest = null, best = Infinity;
  for (const r of state.roaches) {
    if (r.dead) continue;
    const d = Math.hypot(r.x - state.light.x, r.y - state.light.y);
    if (d < best) { best = d; nearest = r; }
  }
  return nearest;
}

// Paint the picture: floor, then roaches, then darkness on top.
function draw() {
  ctx.drawImage(floor, 0, 0, WIDTH, HEIGHT);
  for (const r of state.roaches) drawRoach(ctx, r);
  drawDarkness(ctx, darkness, state.light, state.darkness);
}

function showTime(seconds) {
  $("time").textContent = seconds;
  $("timeStat").classList.toggle("low", seconds <= LOW_TIME);

  // Screen reader time warnings: halfway through the round, and when the timer turns red.
  // They use alert() rather than announce() so a score update can't replace them.
  if (seconds === state.length / 2) alert(`${seconds} seconds left.`);
  if (seconds === LOW_TIME) alert(`${LOW_TIME} seconds left!`);
}

// ---------- Start, pause, end ----------
function readSettings() {
  return {
    length: Number($("gameLength").value),
    lightSize: Number($("lightSize").value),
    roachSpeed: Number($("roachSpeed").value),
    darkness: Number($("darkness").value),
  };
}

// Sound settings take effect right away, not just at the next game
function readSoundSettings() {
  return {
    enabled: $("sound").value === "on",
    volume: Number($("volume").value),
    stereo: $("soundDirection").value === "stereo",
  };
}

// Apply the sound dropdowns and keep the Sound button's label matching them
function updateSound() {
  applySoundSettings(readSoundSettings());
  $("soundBtn").textContent = isSoundOn() ? "Sound: On" : "Sound: Off";
}

function toggleSound() {
  $("sound").value = isSoundOn() ? "off" : "on";
  updateSound();
  announce(isSoundOn() ? "Sound on." : "Sound off.");
}

function startGame() {
  initAudio(); // browsers only allow sound to start from a click or key press, like this one
  updateSound();
  resetState(readSettings());
  $("score").textContent = "0";
  $("time").textContent = state.length;
  $("timeStat").classList.remove("low");
  for (const id of ["startOverlay", "pauseOverlay", "endOverlay"]) $(id).hidden = true;
  $("pauseBtn").disabled = false;
  $("pauseBtn").textContent = "Pause";
  canvas.focus();
  alert(`Game started. You have ${state.length} seconds. Find the roaches!`);
}

function endGame() {
  state.running = false;
  state.over = true;
  stopScuttle();
  $("pauseBtn").disabled = true;
  $("finalScore").textContent = `${state.score} roach${state.score === 1 ? "" : "es"}`;

  const msg = saveBestScore() ? "New best score!" : `Best score: ${state.best}`;
  $("best").textContent = state.best;
  $("bestMsg").textContent = msg;
  $("endOverlay").hidden = false;
  $("againBtn").focus();
  alert(`Time's up! You zapped ${state.score}. ${msg}`);
}

function setPaused(paused) {
  if (!state.running || state.over) return;
  state.paused = paused;
  state.keys.clear();
  setAudioPaused(paused);
  $("pauseOverlay").hidden = !paused;
  $("pauseBtn").textContent = paused ? "Resume" : "Pause";
  if (paused) { $("resumeBtn").focus(); announce("Paused."); }
  else { canvas.focus(); announce("Resumed."); }
}

// ---------- Wire it all up ----------
setupInput(canvas, {
  togglePause: () => setPaused(!state.paused),
  pause: () => setPaused(true),
  restart: startGame,
  toggleSound,
});

for (const id of ["sound", "volume", "soundDirection"]) {
  $(id).addEventListener("change", updateSound);
}
$("soundBtn").addEventListener("click", toggleSound);

$("startBtn").addEventListener("click", startGame);
$("againBtn").addEventListener("click", startGame);
$("restartBtn").addEventListener("click", startGame);
$("resumeBtn").addEventListener("click", () => setPaused(false));
$("pauseBtn").addEventListener("click", () => setPaused(!state.paused));

$("startBtn").focus({ preventScroll: true });
requestAnimationFrame(frame);
