export default {
  mutate: [
    "src/simulator.js",
    "src/utils.js",
    "src/domain/state.js",
    "src/validators.js",
  ],
  testRunner: "command",
  commandRunner: {
    command:
      "node --test test/simulator.test.js test/utils.test.js test/validators.test.js test/exhaustive.test.js test/properties.test.js",
  },
  reporters: ["clear-text", "progress", "json"],
  jsonReporter: { fileName: "reports/mutation/mutation.json" },
  thresholds: { high: 90, low: 80, break: 80 },
  concurrency: 2,
  timeoutMS: 15000,
  timeoutFactor: 3,
  ignorePatterns: [
    "dist",
    "coverage",
    "reports",
    "test-results",
    "playwright-report",
  ],
};
