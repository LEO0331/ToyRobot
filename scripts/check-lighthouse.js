import fs from "node:fs";
import assert from "node:assert/strict";

const categories = ["performance", "accessibility", "best-practices", "seo"];
const files = fs
  .readdirSync(".lighthouseci")
  .filter((name) => /^lhr-.*\.json$/.test(name));
assert.equal(files.length, 3, "Expected exactly three Lighthouse reports");
const scores = Object.fromEntries(categories.map((name) => [name, []]));

for (const file of files) {
  const report = JSON.parse(fs.readFileSync(".lighthouseci/" + file, "utf8"));
  assert.ok(
    !report.runtimeError,
    "Lighthouse runtime error: " + JSON.stringify(report.runtimeError),
  );
  const fcp = report.audits?.["first-contentful-paint"]?.numericValue;
  assert.ok(Number.isFinite(fcp) && fcp > 0, "Missing real first paint");
  assert.equal(report.requestedUrl, "http://127.0.0.1:8080/");
  for (const category of categories) {
    const score = report.categories?.[category]?.score;
    assert.ok(
      Number.isFinite(score) && score >= 0 && score <= 1,
      "Missing or invalid score: " + category,
    );
    scores[category].push(score);
  }
}

for (const category of categories) {
  const values = scores[category].sort((a, b) => a - b);
  console.log(`Finite Lighthouse ${category} scores:`, values);
  assert.ok(values[1] >= 0.9, `Median ${category} must be at least 0.90`);
}
