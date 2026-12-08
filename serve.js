// Tiny local static server for previewing the game. From this folder, run: node serve.js
// It also accepts connections from other devices on your Wi-Fi, so you can test on a phone.
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");

const root = __dirname;
const port = Number(process.env.PORT) || 5178;
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".mp3": "audio/mpeg" };

http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split("?")[0]);
  // Never serve hidden files or folders (like .git) to other devices
  if (urlPath.split("/").some(part => part.startsWith("."))) { res.writeHead(404); return res.end("Not found"); }
  const file = path.join(root, urlPath === "/" ? "index.html" : urlPath);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
}).listen(port, "0.0.0.0", () => {
  console.log(`Lights On! on this computer: http://localhost:${port}`);
  // This computer's addresses on the local network, for opening the game on a phone
  for (const nets of Object.values(os.networkInterfaces())) {
    for (const net of nets) {
      if (net.family === "IPv4" && !net.internal) console.log(`On a phone (same Wi-Fi):  http://${net.address}:${port}`);
    }
  }
});
