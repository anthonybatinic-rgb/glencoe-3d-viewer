import { cpSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const www = join(root, "www");
const files = [
  "index.html",
  "design.css",
  "app-formats.js",
  "native-bridge.js",
  "manifest.webmanifest",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "sw.js",
];

rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
for (const file of files) {
  const src = join(root, file);
  if (!existsSync(src)) throw new Error("Missing web asset: " + file);
  cpSync(src, join(www, file));
}
console.log("Copied", files.length, "web assets into www/");
