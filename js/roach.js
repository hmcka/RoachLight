// Roaches: where they appear, how they move, and how they're drawn.
// Each roach is a plain object: { x, y, heading, speed, size, dead, ... }.
import {
  WIDTH, HEIGHT, reducedMotion,
  ROACHES_AT_START, ROACHES_MAX, ROACH_ADD_EVERY,
  ROACH_MIN_SPEED, ROACH_MAX_SPEED, ROACH_FADE_TIME, ROACH_SCALE, X_MARK_SCALE,
  ROACH_FREEZE_CHANCE, ROACH_FREEZE_MIN, ROACH_FREEZE_MAX, ROACH_FLEE_DISTANCE, ROACH_FLEE_TURN,
} from "./config.js";

const EDGE = 20; // how far from the wall roaches turn around

// The roach is a one-color silhouette: every part is drawn in the same color.
const ROACH_COLOR = "#3a1c08";      // live roach, also used for the "+1"
const ROACH_COLOR_DEAD = "#6a3f1b"; // a little lighter once zapped

// Leg shapes for one side, front to back. Points are [forward, outward]; the other side mirrors them.
const LEGS = [
  // Kept close to the body (the body is 8 wide each side); legs that sprawl far out look like a spider.
  { hip: [9, 6],  knee: [12, 11], ankle: [15, 14],  toe: [17, 15],  spines: false }, // front: angled out, then forward
  { hip: [2, 6],  knee: [2, 12],  ankle: [-4, 15],  toe: [-6, 16],  spines: true },  // middle: out to the side
  { hip: [-4, 6], knee: [-5, 12], ankle: [-14, 15], toe: [-19, 16], spines: true },  // back: trail back along the body
];

// Draw one straight piece of a leg.
function segment(ctx, from, to, width) {
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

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
  if (Math.random() < ROACH_FREEZE_CHANCE * dt) {
    r.pause = ROACH_FREEZE_MIN + Math.random() * (ROACH_FREEZE_MAX - ROACH_FREEZE_MIN);
  }

  // Steer away from the light when it's near
  const dx = r.x - light.x, dy = r.y - light.y;
  const dist = Math.hypot(dx, dy);
  if (dist < light.r * ROACH_FLEE_DISTANCE && dist > 1) {
    const away = Math.atan2(dy, dx);
    let turn = away - r.heading;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn)); // shortest way around the circle
    r.heading += turn * ROACH_FLEE_TURN * dt;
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
  const legSpread = r.dead ? 1.3 : 1; // legs splay out when flipped over

  // Legs: three jointed legs on each side, drawn first so the body covers where they attach.
  // Each leg is four points: hip → knee → ankle → toe (x = forward, y = out to the side).
  const color = r.dead ? ROACH_COLOR_DEAD : ROACH_COLOR;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  LEGS.forEach((leg, pair) => {
    for (const side of [-1, 1]) {
      // Roaches walk in "tripods": front and back legs on one side move with the middle leg
      // on the other side. Swapping the wiggle's direction by pair and side does that.
      const w = (pair === 1 ? wiggle : -wiggle) * side;
      const [hip, knee, ankle, toe] = [
        { x: leg.hip[0], y: leg.hip[1] * side },
        { x: leg.knee[0] + w * 0.4, y: leg.knee[1] * side * legSpread },
        { x: leg.ankle[0] + w, y: leg.ankle[1] * side * legSpread },
        { x: leg.toe[0] + w * 1.2, y: leg.toe[1] * side * legSpread },
      ];
      // Thick upper leg, thinner lower leg, thinnest foot
      segment(ctx, hip, knee, 2.6);
      segment(ctx, knee, ankle, 2);
      segment(ctx, ankle, toe, 1.2);
      // Spines: short bristles sticking out along the lower leg
      if (leg.spines) {
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const t of [0.3, 0.55, 0.8]) {
          const x = knee.x + (ankle.x - knee.x) * t;
          const y = knee.y + (ankle.y - knee.y) * t;
          ctx.moveTo(x, y);
          ctx.lineTo(x - 2, y + 2.5 * side); // angled outward and back
        }
        ctx.stroke();
      }
    }
  });

  // Antennae: long, thin whips that sweep out well past the head
  const tipWiggle = wiggle * 0.6;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(17.5, 1.5 * side);
    ctx.bezierCurveTo(26, 3 * side, 36, 12 * side, 52, (18 + tipWiggle) * side);
  }
  ctx.stroke();

  // Wings: a long oval making up most of the body
  ctx.beginPath(); ctx.ellipse(-5, 0, 15, 8, 0, 0, Math.PI * 2); ctx.fill();

  // Head shield: a wide, flat plate behind the head (wider than it is long)
  ctx.beginPath(); ctx.ellipse(10, 0, 4.5, 8, 0, 0, Math.PI * 2); ctx.fill();

  // Head: small, mostly tucked under the shield
  ctx.beginPath(); ctx.ellipse(16, 0, 2.5, 3, 0, 0, Math.PI * 2); ctx.fill();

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
      ctx.fillStyle = ROACH_COLOR; // same dark brown as the roach; stands out on the light tiles
      ctx.font = "bold 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("+1", 0, -18 - r.deadTime * 30); // floats upward
    }
  }
  ctx.restore();
}
