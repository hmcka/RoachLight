// Game sounds, using the browser's Web Audio feature.
// The scuttle is made in code; the zap (when a roach is caught) plays a sound file.
//
// The scuttle: many tiny bursts of noise ("ticks") in quick succession, like little feet.
// Only the roach nearest the light makes it, and it tells the player three things:
//   loudness  how close the roach is (louder = closer)
//   left/right which side it's on (stereo; clearest with headphones)
//   pitch     above or below (higher = above the light, lower = below)
//
// How the sound flows:
//   tick bursts → filter (sets pitch) → scuttle volume → left/right panner → master volume → speakers
//   zap sound file ─────────────────────────────────────────────────────→ master volume
import {
  HEIGHT,
  SCUTTLE_TICKS_PER_SEC, SCUTTLE_TICKS_STILL, SCUTTLE_PITCH, SCUTTLE_PITCH_OCTAVES,
  SCUTTLE_MIN_VOLUME, SCUTTLE_MAX_VOLUME, HEARING_DISTANCE, PAN_DISTANCE,
  ZAP_SOUND_FILE, ZAP_SOUND_START, ZAP_VOLUME, ZAP_MUFFLE,
} from "./config.js";

// Start downloading the zap sound as soon as the page loads, so it's ready by the first catch.
// (Turning it into playable audio has to wait until the audio engine starts, in initAudio.)
const zapFileDownload = fetch(ZAP_SOUND_FILE)
  .then(response => {
    if (!response.ok) throw new Error(`${ZAP_SOUND_FILE}: ${response.status}`);
    return response.arrayBuffer();
  })
  .catch(err => {
    console.warn("Zap sound couldn't be loaded; the game will play without it.", err);
    return null;
  });
let zapSound = null; // the decoded, ready-to-play zap

const SMOOTH = 0.05;      // seconds to glide between volume/pan values, so changes don't click
const LOOKAHEAD = 0.1;    // schedule ticks this far ahead so they play evenly

let ctx = null;           // the audio engine; browsers only allow it after a click or key press
let master, panner, scuttleVolume, filter, noise;
let nextTickTime = 0;
const sound = { enabled: true, volume: 0.6, stereo: true };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Start the audio engine. Must be called from a click or key press (e.g. the Start button).
export function initAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return; // very old browser: the game still works, just silently
  ctx = new AudioEngine();

  // iPhone and iPad: treat this as playback, like a music app, so the phone's
  // silent switch doesn't mute the game. Other browsers don't have audioSession.
  if (navigator.audioSession) navigator.audioSession.type = "playback";

  master = ctx.createGain();
  master.connect(ctx.destination);

  panner = ctx.createStereoPanner();
  panner.connect(master);

  scuttleVolume = ctx.createGain();
  scuttleVolume.gain.value = 0;
  scuttleVolume.connect(panner);

  filter = ctx.createBiquadFilter();
  filter.type = "bandpass"; // let through only a band of pitches around filter.frequency
  filter.Q.value = 3;
  filter.connect(scuttleVolume);

  noise = makeNoise(0.05);
  applySoundSettings(sound);
  prepareZapSound();
}

// Turn the downloaded file into audio the engine can play.
async function prepareZapSound() {
  const bytes = await zapFileDownload;
  if (!bytes) return;
  try {
    zapSound = await ctx.decodeAudioData(bytes);
  } catch (err) {
    console.warn("Zap sound file couldn't be read; the game will play without it.", err);
  }
}

// Turn sound on/off, change volume, or switch stereo. Takes effect immediately.
export function applySoundSettings({ enabled, volume, stereo }) {
  sound.enabled = enabled;
  sound.volume = volume;
  sound.stereo = stereo;
  if (!ctx) return;
  master.gain.setTargetAtTime(enabled ? volume : 0, ctx.currentTime, SMOOTH);
}

export function isSoundOn() {
  return sound.enabled;
}

// Pausing the game freezes the audio engine too; resuming continues it.
export function setAudioPaused(paused) {
  if (!ctx) return;
  if (paused) ctx.suspend();
  else ctx.resume();
}

// Silence the scuttle (end of the round).
export function stopScuttle() {
  if (!ctx) return;
  scuttleVolume.gain.setTargetAtTime(0, ctx.currentTime, SMOOTH);
}

// Called every frame with the nearest live roach (or null if there isn't one).
export function updateScuttle(roach, light) {
  if (!ctx || ctx.state !== "running") return;
  const now = ctx.currentTime;

  if (!roach) {
    scuttleVolume.gain.setTargetAtTime(0, now, SMOOTH);
    return;
  }

  const dx = roach.x - light.x; // positive = roach is to the right
  const dy = roach.y - light.y; // positive = roach is below

  // Loudness: rises steeply as the light closes in
  const closeness = Math.max(0, 1 - Math.hypot(dx, dy) / HEARING_DISTANCE);
  const loudness = SCUTTLE_MIN_VOLUME + (SCUTTLE_MAX_VOLUME - SCUTTLE_MIN_VOLUME) * closeness * closeness;
  scuttleVolume.gain.setTargetAtTime(loudness, now, SMOOTH);

  // Left/right: -1 is fully left, 1 is fully right, 0 is centered
  const pan = sound.stereo ? clamp(dx / PAN_DISTANCE, -1, 1) : 0;
  panner.pan.setTargetAtTime(pan, now, SMOOTH);

  // Pitch: up to one octave higher when the roach is above, lower when below
  const upDown = clamp(-dy / (HEIGHT / 2), -1, 1);
  const pitch = SCUTTLE_PITCH * Math.pow(2, upDown * SCUTTLE_PITCH_OCTAVES);

  // Schedule the next few ticks
  const ticksPerSec = roach.pause > 0 ? SCUTTLE_TICKS_STILL : SCUTTLE_TICKS_PER_SEC;
  if (nextTickTime < now) nextTickTime = now;
  while (nextTickTime < now + LOOKAHEAD) {
    playTick(nextTickTime, pitch);
    // Uneven spacing sounds more like real legs than a steady clock
    nextTickTime += (1 / ticksPerSec) * (0.6 + Math.random() * 0.8);
  }
}

// One tiny burst of noise, a few thousandths of a second long.
function playTick(time, pitch) {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const env = ctx.createGain();
  const length = 0.008 + Math.random() * 0.012;
  env.gain.setValueAtTime(0.0001, time);
  env.gain.exponentialRampToValueAtTime(1, time + 0.002);
  env.gain.exponentialRampToValueAtTime(0.0001, time + length);
  // Small random pitch changes per tick make it rustle instead of buzz
  filter.frequency.setValueAtTime(pitch * (0.85 + Math.random() * 0.3), time);
  src.connect(env).connect(filter);
  src.start(time);
  src.stop(time + length + 0.01);
}

// Play the zap sound file when a roach is caught.
export function playZap() {
  if (!ctx || ctx.state !== "running" || !zapSound) return;
  const src = ctx.createBufferSource();
  src.buffer = zapSound;
  // Muffle: a "lowpass" filter lets the lower sounds through and softens the bright, sharp top end
  const muffle = ctx.createBiquadFilter();
  muffle.type = "lowpass";
  muffle.frequency.value = ZAP_MUFFLE;
  const volume = ctx.createGain();
  volume.gain.value = ZAP_VOLUME;
  src.connect(muffle).connect(volume).connect(master);
  src.start(ctx.currentTime, ZAP_SOUND_START); // skip the silence at the start of the file
}

// A short clip of random noise (static), reused by every tick.
function makeNoise(seconds) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
