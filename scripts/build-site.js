import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "dist");
const files = [
  "index.html",
  "web/app.js",
  "web/styles.css",
  "web/renderer.js",
  "web/script-runner.js",
  "web/presets.js",
  "src/constants.js",
  "src/domain/state.js",
  "src/validators.js",
  "src/utils.js",
  "src/simulator.js",
  "src/web-controller.js",
];
fs.rmSync(out, { recursive: true, force: true });
for (const file of files) {
  const source = path.join(root, file);
  if (!fs.lstatSync(source).isFile())
    throw new Error("Unexpected non-file asset: " + file);
  const target = path.join(out, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}
console.log(`Site build complete: ${out}`);
