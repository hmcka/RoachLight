// Roaches: where they appear, how they move, and how they're drawn.
// Each roach is a plain object: { x, y, heading, speed, size, dead, ... }.
import {
  WIDTH, HEIGHT, reducedMotion,
  ROACHES_AT_START, ROACHES_MAX, ROACH_ADD_EVERY,
  ROACH_MIN_SPEED, ROACH_MAX_SPEED, ROACH_FADE_TIME, ROACH_SCALE, X_MARK_SCALE,
} from "./config.js";

const EDGE = 20; // how far from the wall roaches turn around

const ROACH_BODY = "#5a2e0e";      // live roach shell, also used for the "+1"
const ROACH_BODY_DEAD = "#7a4a22"; // a little lighter once flipped over

// Make a new roach just off one edge of the floor, heading roughly toward the middle.
export function createRoach(light, speedMultiplier) {
  const side = Math.floor(Math.random() * 4);
  let x, y;
  if (side === 0) { x = -EDGE; y = Math.random() * HEIGHT; }          // left
  else if (side === 1) { x = WIDTH + EDGE; y = Math.random() * HEIGHT; } // right
  else if (side === 2) { x = Math.random() * WIDTH; y = -EDGE; }       // top
  else { x = Math.random() * WIDTH; y = HEIGHT + EDGE; }               // bottom

  // Don't appear right under the flashlight: use the opposite side instead
  if (Math.hypot(x - light.x, y - light.y) < light.r + 60) {
    x = WIDTH - x;
    y = HEIGHT - y;
  }

  return {
    x, y,
    heading: Math.atan2(HEIGHT / 2 - y, WIDTH / 2 - x) + (Math.random() - 0.5), // angle in radians
    speed: (ROACH_MIN_SPEED + Math.random() * (ROACH_MAX_SPEED - ROACH_MIN_SPEED)) * speedMultiplier,
    size: (0.85 + Math.random() * 0.35) * ROACH_SCALE, // each roach is a slightly different size
    pause: 0,                     // seconds left standing still
    legPhase: Math.random() * 10, // drives the leg animation
    entering: true,               // still walking in from off-screen
    dead: false,
    deadTime: 0,                  // seconds since it was zapped
  };
}

// How many live roaches there should be: more as the round goes on.
export function targetRoachCount(secondsPlayed) {
  return Math.min(ROACHES_MAX, ROACHES_AT_START + Math.floor(secondsPlayed / ROACH_ADD_EVERY));
}

// True once a zapped roach has finished fading out and can be removed.
export function isGone(r) {
  return r.dead && r.deadTime >= ROACH_FADE_TIME;
}

// Move one roach forward by dt seconds.
export function updateRoach(r, dt, light) {
  if (r.dead) { r.deadTime += dt; return; }
  if (r.pause > 0) { r.pause -= dt; return; }

  // Wander: small random turns
  r.heading += (Math.random() - 0.5) * 4 * dt;

  // Now and then, freeze for a moment like a real roach
  if (Math.random() < 0.25 * dt) r.pause = 0.3 + Math.random() * 0.9;

  // Steer away from the light when it's near
  const dx = r.x - light.x, dy = r.y - light.y;
  const dist = Math.hypot(dx, dy);
  if (dist < light.r * 2.2 && dist > 1) {
    const away = Math.atan2(dy, dx);
    let turn = away - r.heading;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn)); // shortest way around the circle
    r.heading += turn * 1.2 * dt;
  }

  // Step forward
  r.x += Math.cos(r.heading) * r.speed * dt;
  r.y += Math.sin(r.heading) * r.speed * dt;
  r.legPhase += r.speed * dt * 0.15;

  // Bounce off the walls (but let new roaches walk in from outside first)
  if (r.entering) {
    if (r.x > EDGE && r.x < WIDTH - EDGE && r.y > EDGE && r.y < HEIGHT - EDGE) r.entering = false;
  } else {
    if (r.x < EDGE) { r.x = EDGE; r.heading = Math.PI - r.heading; }
    if (r.x > WIDTH - EDGE) { r.x = WIDTH - EDGE; r.heading = Math.PI - r.heading; }
    if (r.y < EDGE) { r.y = EDGE; r.heading = -r.heading; }
    if (r.y > HEIGHT - EDGE) { r.y = HEIGHT - EDGE; r.heading = -r.heading; }
  }
}

// Draw one roach. The drawing is made pointing right (heading 0), then rotated.
export function drawRoach(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.heading);
  ctx.scale(r.size, r.size);
  if (r.dead) ctx.globalAlpha = Math.max(0, 1 - r.deadTime / ROACH_FADE_TIME);

  const wiggle = r.dead || r.pause > 0 ? 0 : Math.sin(r.legPhase) * 3;
  const legSpread = r.dead ? 1.4 : 1; // legs splay out when flipped over

  // Legs: three on each side
  ctx.strokeStyle = "#2b1608";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    const lx = i * 6;
    const w = i % 2 === 0 ? wiggle : -wiggle;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx + w * side + 2, side * 9 * legSpread);
      ctx.lineTo(lx + w * side - 3, side * 15 * legSpread);
      ctx.stroke();
    }
  }

  // Antennae
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(14, -2); ctx.quadraticCurveTo(26, -10, 34, -6 + wiggle * 0.5);
  ctx.moveTo(14, 2);  ctx.quadraticCurveTo(26, 10, 34, 6 - wiggle * 0.5);
  ctx.stroke();

  // Body
  ctx.fillStyle = r.dead ? ROACH_BODY_DEAD : ROACH_BODY;
  ctx.beginPath(); ctx.ellipse(-2, 0, 15, 8, 0, 0, Math.PI * 2); ctx.fill();

  // Wing seam and head
  ctx.strokeStyle = "rgba(0,0,0,.45)";
  ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(8, 0); ctx.stroke();
  ctx.fillStyle = "#3a1c08";
  ctx.beginPath(); ctx.ellipse(12, 0, 5, 5.5, 0, 0, Math.PI * 2); ctx.fill();

  // Shine on the shell
  ctx.fillStyle = "rgba(255,220,180,.25)";
  ctx.beginPath(); ctx.ellipse(-4, -3, 7, 2, -0.1, 0, Math.PI * 2); ctx.fill();

  // Zapped marker: a white X (a shape, so it doesn't rely on color alone) and "+1"
  if (r.dead) {
    ctx.rotate(-r.heading); // keep the X and text upright
    ctx.scale(1 / ROACH_SCALE, 1 / ROACH_SCALE); // undo ROACH_SCALE: only the roach is enlarged, not the X or "+1"
    const arm = 8 * X_MARK_SCALE; // how far each arm of the X reaches from the center
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3 * X_MARK_SCALE; // thickness shrinks too, so the whole X scales evenly
    ctx.beginPath();
    ctx.moveTo(-arm, -arm); ctx.lineTo(arm, arm);
    ctx.moveTo(arm, -arm); ctx.lineTo(-arm, arm);
    ctx.stroke();
    if (!reducedMotion) {
      ctx.fillStyle = ROACH_BODY; // dark brown stands out on the light tiles (white didn't)
      ctx.font = "bold 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("+1", 0, -18 - r.deadTime * 30); // floats upward
    }
  }
  ctx.restore();
}
