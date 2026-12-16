import { parseScript } from "../src/web-controller.js";
import { initialState, runCommand } from "../src/simulator.js";

export function readScript(text) {
  try {
    return { commands: parseScript(text), error: null };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { commands: [], error: "Command failed: " + error.message };
  }
}
export function executeScript(commands, execute) {
  let failed = 0;
  for (const command of commands)
    if (execute(command).status === "fail") failed++;
  return {
    total: commands.length,
    failed,
    status: failed ? "fail" : "success",
  };
}
// Deterministic trace of user commands, independent of time and presentation.
export function replay(commands, state = initialState) {
  return commands.map((command) => {
    const result = runCommand(command, state);
    state = result.state;
    return { command, ...result };
  });
}
export function createMetrics(onEvent = () => {}) {
  const counts = { total: 0, success: 0, fail: 0, reports: 0 };
  return {
    observe(result) {
      counts.total++;
      counts[result.status]++;
      if (result.reportOutput) counts.reports++;
      onEvent({
        schemaVersion: 1,
        command: result.command,
        status: result.status,
        code: result.code ?? null,
        counters: { ...counts },
      });
    },
    snapshot() {
      return { ...counts };
    },
  };
}
