// The flashlight: moving it, and drawing the darkness with a hole of light in it.
import { WIDTH, HEIGHT, ZAP_RADIUS, pixelRatio } from "./config.js";

// Move the light, keeping it inside the floor.
export function moveLight(light, x, y) {
  light.x = Math.max(0, Math.min(WIDTH, x));
  light.y = Math.max(0, Math.min(HEIGHT, y));
}

// Is this point inside the part of the beam that zaps roaches?
export function isInBeam(light, x, y) {
  return Math.hypot(x - light.x, y - light.y) < light.r * ZAP_RADIUS;
}

// The darkness is drawn on its own hidden canvas so a hole can be "erased" out of it.
export function createDarknessLayer() {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * pixelRatio;
  canvas.height = HEIGHT * pixelRatio;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  return { canvas, ctx };
}

// Draw the darkness (with the spotlight hole) on top of the game.
export function drawDarkness(ctx, layer, light, darkness) {
  const d = layer.ctx;
  const { x, y, r } = light;

  // 1. Fill the layer with black
  d.globalCompositeOperation = "source-over";
  d.clearRect(0, 0, WIDTH, HEIGHT);
  d.fillStyle = `rgba(0,0,0,${darkness})`;
  d.fillRect(0, 0, WIDTH, HEIGHT);

  // 2. Erase a circle. "destination-out" means "remove what's already there".
  //    The gradient makes the edge soft, like a real beam.
  d.globalCompositeOperation = "destination-out";
  const hole = d.createRadialGradient(x, y, 0, x, y, r);
  hole.addColorStop(0, "rgba(0,0,0,1)");
  hole.addColorStop(0.82, "rgba(0,0,0,1)");
  hole.addColorStop(1, "rgba(0,0,0,0)");
  d.fillStyle = hole;
  d.beginPath(); d.arc(x, y, r, 0, Math.PI * 2); d.fill();

  // 3. Put the finished darkness on top of the floor and roaches
  ctx.drawImage(layer.canvas, 0, 0, WIDTH, HEIGHT);

  // 4. A warm tint inside the beam and a faint ring so its edge is easy to see
  ctx.save();
  const warm = ctx.createRadialGradient(x, y, 0, x, y, r);
  warm.addColorStop(0, "rgba(255,240,190,.18)");
  warm.addColorStop(1, "rgba(255,240,190,0)");
  ctx.fillStyle = warm;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,230,160,.35)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
