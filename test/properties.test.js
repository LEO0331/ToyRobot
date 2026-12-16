import { test } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { initialState, runCommand } from "../src/simulator.js";
import {
  isRobotState,
  isCoordinate,
  isDirection,
} from "../src/domain/state.js";
import {
  states,
  canonicalCommands,
  reference,
  observable,
} from "./support/reference-model.js";

const options = {
  seed: Number(process.env.PROPERTY_SEED || 424242),
  numRuns: Number(process.env.PROPERTY_RUNS || 300),
};
const stateArb = fc.constantFrom(...states);
const commandArb = fc.constantFrom(...canonicalCommands);

test("generated command sequences agree with oracle after every operation", () => {
  fc.assert(
    fc.property(
      stateArb,
      fc.array(commandArb, { maxLength: 100 }),
      (initial, commands) => {
        let actual = initial,
          expected = initial;
        for (const command of commands) {
          const result = runCommand(command, actual);
          const model = reference(command, expected);
          assert.deepEqual(observable(result), model);
          assert.deepEqual(runCommand(command, actual), result);
          actual = result.state;
          expected = model.state;
        }
      },
    ),
    options,
  );
});
test("four turns and inverse rotations preserve orientation and position", () => {
  fc.assert(
    fc.property(
      fc.constantFrom(...states.slice(1)),
      fc.constantFrom("LEFT", "RIGHT"),
      (state, turn) => {
        let next = state;
        for (let i = 0; i < 4; i++) next = runCommand(turn, next).state;
        assert.deepEqual(next, state);
        assert.deepEqual(
          runCommand("RIGHT", runCommand("LEFT", state).state).state,
          state,
        );
      },
    ),
    options,
  );
});
test("arbitrary text and non-string JSON cannot corrupt valid state", () => {
  fc.assert(
    fc.property(
      stateArb,
      fc.oneof(
        fc.string({ maxLength: 250 }),
        fc.jsonValue(),
        fc.constant(undefined),
      ),
      (state, input) => {
        const result = runCommand(input, state);
        assert.ok(isRobotState(result.state));
        if (result.status === "fail") assert.strictEqual(result.state, state);
      },
    ),
    options,
  );
});
test("refinements and malformed external state fail closed", () => {
  fc.assert(
    fc.property(fc.jsonValue(), (value) => {
      const expected =
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 0 &&
        value <= 5;
      assert.equal(isCoordinate(value), expected);
      assert.equal(
        isDirection(value),
        ["NORTH", "EAST", "SOUTH", "WEST"].includes(value),
      );
      if (!isRobotState(value)) {
        const result = runCommand("REPORT", value);
        assert.equal(result.status, "fail");
        assert.equal(result.code, "INVALID_STATE");
        assert.equal(result.state, initialState);
      }
    }),
    options,
  );
});
test("specific parser and state edge cases have stable error codes", () => {
  for (const [input, code] of [
    [null, "INVALID_INPUT"],
    ["", "INVALID_COMMAND"],
    ["move", "INVALID_COMMAND"],
    ["MOVE 1", "INVALID_ARGUMENTS"],
    ["PLACE", "INVALID_ARGUMENTS"],
    ["PLACE 6,0,NORTH", "INVALID_ARGUMENTS"],
    ["PLACE 0,0,UP", "INVALID_ARGUMENTS"],
    ["X".repeat(101), "INPUT_TOO_LONG"],
  ]) {
    assert.equal(runCommand(input).code, code);
  }
  assert.ok(Object.isFrozen(initialState));
  assert.ok(Object.isFrozen(runCommand("PLACE 0,0,NORTH").state));
  for (const state of [
    { Placed: true },
    { Placed: 1, x: 0, y: 0, f: "NORTH" },
    { Placed: false, x: 0, y: undefined, f: undefined },
    { Placed: true, x: 0, y: 0, f: "UP" },
  ]) {
    assert.equal(runCommand("REPORT", state).code, "INVALID_STATE");
  }
});
