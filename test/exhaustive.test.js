import { test } from "node:test";
import assert from "node:assert/strict";
import { runCommand } from "../src/simulator.js";
import { isRobotState } from "../src/domain/state.js";
import {
  states,
  canonicalCommands,
  reference,
  observable,
} from "./support/reference-model.js";

test("exhaustively compares all 21,460 valid state-command pairs to independent oracle", () => {
  assert.equal(states.length, 145);
  assert.equal(canonicalCommands.length, 148);
  let count = 0;
  for (const state of states) {
    for (const command of canonicalCommands) {
      const before = Object.freeze({ ...state });
      const actual = runCommand(command, before);
      assert.deepEqual(
        observable(actual),
        reference(command, state),
        JSON.stringify({ state, command }),
      );
      assert.ok(isRobotState(actual.state));
      assert.deepEqual(before, state);
      assert.equal(actual.command, command.split(" ")[0]);
      if (actual.status === "fail" || command === "REPORT")
        assert.strictEqual(actual.state, before);
      count++;
    }
  }
  assert.equal(count, 21460);
});
