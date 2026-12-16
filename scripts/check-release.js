import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
const list = (directory) =>
  fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const p = path.join(directory, entry.name);
    assert.ok(!entry.isSymbolicLink(), "Unexpected symlink in release");
    return entry.isDirectory() ? list(p) : [p.replace(/^dist\//, "")];
  });
const expected = [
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
assert.deepEqual(list("dist").sort(), expected.sort());
console.log("Release allowlist verified");
