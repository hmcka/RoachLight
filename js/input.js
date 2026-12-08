// Mouse, trackpad, touch and keyboard.
// The pointer and touch move the light directly. For the arrow keys, input only records
// which keys are held; the game loop in main.js does that moving each frame.
import { WIDTH, HEIGHT, LIGHT_SPEED, LIGHT_SPEED_FAST, TOUCH_DRAG_SPEED } from "./config.js";
import { state } from "./state.js";
import { moveLight } from "./light.js";

const ARROWS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

// Turn a pointer position on the page into game-world coordinates.
function pointerToWorld(canvas, e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * WIDTH / rect.width,
    y: (e.clientY - rect.top) * HEIGHT / rect.height,
  };
}

// Connect all the input listeners. `actions` holds what main.js wants done
// for the shortcut keys and for losing focus.
export function setupInput(canvas, actions) {
  const playing = () => state.running && !state.paused;

  // The "game area" is the score bar and the game floor (with its start/pause/end screens).
  // Letter shortcuts only work when keyboard focus is in here. This meets WCAG 2.1.4:
  // speech-input users can't trigger them by accident while elsewhere on the page.
  const gameAreas = [canvas.closest(".stage"), document.querySelector(".hud")];
  const focusInGame = () => gameAreas.some(area => area.contains(document.activeElement));

  // Touch works like a trackpad: the finger can be anywhere on the floor, and the light
  // moves by however far the finger drags. (If the light sat under the finger, the finger
  // would hide it on a small screen.) `drag` remembers the finger's last position.
  let drag = null;

  canvas.addEventListener("pointerdown", e => {
    canvas.focus();
    if (e.pointerType === "touch") {
      // Follow one finger only; ignore a second finger while the first is down
      if (!drag) drag = { id: e.pointerId, ...pointerToWorld(canvas, e) };
      return;
    }
    // Mouse, trackpad and pen: the light jumps to the pointer
    if (!playing()) return;
    const p = pointerToWorld(canvas, e);
    moveLight(state.light, p.x, p.y);
  });

  canvas.addEventListener("pointermove", e => {
    const p = pointerToWorld(canvas, e);
    if (e.pointerType === "touch") {
      if (!drag || e.pointerId !== drag.id) return;
      if (playing()) {
        moveLight(
          state.light,
          state.light.x + (p.x - drag.x) * TOUCH_DRAG_SPEED,
          state.light.y + (p.y - drag.y) * TOUCH_DRAG_SPEED,
        );
      }
      drag.x = p.x;
      drag.y = p.y;
      return;
    }
    if (playing()) moveLight(state.light, p.x, p.y);
  });

  const endDrag = e => { if (drag && e.pointerId === drag.id) drag = null; };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  document.addEventListener("keydown", e => {
    // Arrow keys move the light only when the game area has keyboard focus,
    // so they still scroll the page and work in dropdowns everywhere else.
    if (ARROWS.includes(e.key) && document.activeElement === canvas && playing()) {
      e.preventDefault();
      state.keys.add(e.key);
    }
    if (e.key === "Shift") state.keys.add("Shift");

    // Letter shortcuts (and Esc) only while focus is in the game area
    if (!focusInGame()) return;
    if ((e.key === "p" || e.key === "P" || e.key === "Escape") && state.running) {
      e.preventDefault();
      actions.togglePause();
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      actions.restart();
    } else if (e.key === "m" || e.key === "M") {
      e.preventDefault();
      actions.toggleSound();
    }
  });
  document.addEventListener("keyup", e => state.keys.delete(e.key));

  // Pause automatically when the player switches windows or tabs
  window.addEventListener("blur", () => { if (playing()) actions.pause(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing()) actions.pause();
  });

  // ...and when a phone or tablet is turned. Turning it takes a moment and the
  // player loses their grip, so the clock shouldn't keep running.
  matchMedia("(orientation: portrait)").addEventListener("change", () => {
    drag = null;
    if (playing()) actions.pause();
  });
}

// Called every frame: move the light for any arrow keys being held.
export function applyKeyboardMovement(dt) {
  const k = state.keys;
  let vx = 0, vy = 0;
  if (k.has("ArrowLeft")) vx -= 1;
  if (k.has("ArrowRight")) vx += 1;
  if (k.has("ArrowUp")) vy -= 1;
  if (k.has("ArrowDown")) vy += 1;
  if (!vx && !vy) return;

  // Divide by the length so diagonal moves aren't faster than straight ones
  const len = Math.hypot(vx, vy);
  const step = (k.has("Shift") ? LIGHT_SPEED_FAST : LIGHT_SPEED) * dt;
  moveLight(state.light, state.light.x + (vx / len) * step, state.light.y + (vy / len) * step);
}
