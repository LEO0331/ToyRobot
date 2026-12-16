import fs from "node:fs";
import assert from "node:assert/strict";
const files = fs
  .readdirSync(".lighthouseci")
  .filter((name) => /^lhr-.*\.json$/.test(name));
assert.ok(files.length >= 3, "Expected at least three Lighthouse reports");
const values = files
  .map((file) => {
    const report = JSON.parse(fs.readFileSync(".lighthouseci/" + file, "utf8"));
    assert.ok(
      !report.runtimeError,
      "Lighthouse runtime error: " + JSON.stringify(report.runtimeError),
    );
    for (const category of [
      "performance",
      "accessibility",
      "best-practices",
      "seo",
    ]) {
      const score = report.categories[category].score;
      assert.ok(
        Number.isFinite(score),
        "Missing or non-finite score: " + category,
      );
    }
    return report.categories.performance.score;
  })
  .sort((a, b) => a - b);
console.log("Finite Lighthouse performance scores:", values);
assert.ok(
  values[Math.floor(values.length / 2)] >= 0.9,
  "Median performance must be at least 0.90",
);
