import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { initialState, runCommand } from "../src/simulator.js";
import handleLineInput from "../src/actions.js";
import { runCommandWithLog, parseScript } from "../src/web-controller.js";
import {
  replay,
  executeScript,
  readScript,
  createMetrics,
} from "../web/script-runner.js";
import { validateCustomPreset } from "../web/presets.js";

const fixtures = JSON.parse(
  readFileSync(new URL("./fixtures/transcripts.json", import.meta.url), "utf8"),
);
for (const fixture of fixtures) {
  test(`shared core, adapters and real CLI agree: ${fixture.name}`, () => {
    let state = initialState;
    const logs = [],
      reports = [],
      failures = [];
    for (const command of parseScript(fixture.commands.join("\n"))) {
      const result = runCommand(command, state);
      assert.deepEqual(runCommandWithLog(command, state), result);
      assert.deepEqual(
        handleLineInput(command, state, (message) => logs.push(message)),
        result.state,
      );
      state = result.state;
      if (result.status === "fail") failures.push(result.code);
      if (result.reportOutput) reports.push(result.reportOutput);
    }
    assert.deepEqual(reports, fixture.reports);
    assert.deepEqual(failures, fixture.failures);
    const transcript = replay(fixture.commands);
    assert.deepEqual(transcript, replay(fixture.commands));
    assert.deepEqual(
      transcript.filter((r) => r.reportOutput).map((r) => r.reportOutput),
      fixture.reports,
    );
    const cli = spawnSync(process.execPath, ["src/index.js"], {
      input: fixture.commands.join("\n") + "\n",
      encoding: "utf8",
      timeout: 5000,
    });
    assert.equal(cli.status, 0, cli.stderr);
    const lines = cli.stdout
      .split("\n")
      .map((line) => line.replace(/^(?:> )+/, "").trim());
    assert.deepEqual(
      lines.filter((line) =>
        /^[0-5],[0-5],(?:NORTH|EAST|SOUTH|WEST)$/.test(line),
      ),
      fixture.reports,
    );
    assert.deepEqual(
      lines.filter((line) => line.startsWith("Command failed:")),
      logs.filter((line) => line.startsWith("Command failed:")),
    );
  });
}
test("script execution is bounded, counts failures, and emits sanitized metrics", () => {
  assert.ok(readScript("MOVE\n".repeat(201)).error);
  assert.ok(readScript(" ".repeat(30001)).error);
  assert.deepEqual(readScript("PLACE 0,0,NORTH\nREPORT").commands, [
    "PLACE 0,0,NORTH",
    "REPORT",
  ]);
  let state = initialState;
  const events = [];
  const metrics = createMetrics((event) => events.push(event));
  const summary = executeScript(
    ["MOVE", "PLACE 0,0,NORTH", "REPORT"],
    (command) => {
      const result = runCommand(command, state);
      state = result.state;
      metrics.observe(result);
      return result;
    },
  );
  assert.deepEqual(summary, { total: 3, failed: 1, status: "fail" });
  assert.deepEqual(metrics.snapshot(), {
    total: 3,
    success: 2,
    fail: 1,
    reports: 1,
  });
  assert.equal(events.length, 3);
  assert.deepEqual(events[0], {
    schemaVersion: 1,
    command: "MOVE",
    status: "fail",
    code: "NOT_PLACED",
    counters: { total: 1, success: 0, fail: 1, reports: 0 },
  });
  assert.deepEqual(events.at(-1).counters, metrics.snapshot());
  assert.equal(validateCustomPreset("Good", "PLACE 0,0,NORTH\nREPORT"), null);
  assert.match(validateCustomPreset("Bad", "MOVE"), /First preset/);
  assert.match(
    validateCustomPreset("Bad", "PLACE 9,0,NORTH"),
    /Invalid command syntax/,
  );
});
