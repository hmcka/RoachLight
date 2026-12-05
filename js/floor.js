// Draws the tile floor once into its own hidden canvas.
// The game then copies that finished picture every frame, which is much faster
// than redrawing every tile 60 times a second.
import { WIDTH, HEIGHT, TILE_SIZE, pixelRatio } from "./config.js";

const GROUT = "#8f877c";
const TILE_LIGHT = "#e4dccd";
const TILE_DARK = "#cfc4b0";
const DIAMOND = "rgba(150,130,105,.25)";
const SPECKLE = "rgba(90,80,65,.08)";

export function createFloor() {
  const floor = document.createElement("canvas");
  floor.width = WIDTH * pixelRatio;
  floor.height = HEIGHT * pixelRatio;
  const f = floor.getContext("2d");
  f.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  const T = TILE_SIZE;
  f.fillStyle = GROUT;
  f.fillRect(0, 0, WIDTH, HEIGHT);

  for (let y = 0; y < HEIGHT; y += T) {
    for (let x = 0; x < WIDTH; x += T) {
      // Checkerboard: alternate light and dark tiles
      const isLight = (x / T + y / T) % 2 === 0;
      f.fillStyle = isLight ? TILE_LIGHT : TILE_DARK;
      f.fillRect(x + 2, y + 2, T - 4, T - 4); // the 2px gap shows grout

      // A faint diamond on each light tile
      if (isLight) {
        f.fillStyle = DIAMOND;
        f.beginPath();
        f.moveTo(x + T / 2, y + 14);
        f.lineTo(x + T - 14, y + T / 2);
        f.lineTo(x + T / 2, y + T - 14);
        f.lineTo(x + 14, y + T / 2);
        f.closePath();
        f.fill();
      }

      // A few random specks so the tiles don't look perfectly flat
      f.fillStyle = SPECKLE;
      for (let i = 0; i < 6; i++) {
        f.fillRect(x + 4 + Math.random() * (T - 8), y + 4 + Math.random() * (T - 8), 2, 2);
      }
    }
  }
  return floor;
}
