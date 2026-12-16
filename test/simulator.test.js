import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { initialState, runCommand } from "../src/simulator.js";
describe("simulator runCommand", () => {
  test("rejects commands before first valid PLACE", () => {
    const result = runCommand("MOVE", { ...initialState });
    assert.equal(result.status, "fail");
    assert.equal(
      result.message,
      "Command failed: The first valid command must be PLACE",
    );
    assert.deepEqual(result.state, initialState);
  });
  test("rejects lowercase command", () => {
    const result = runCommand("report", { ...initialState });
    assert.equal(result.status, "fail");
    assert.ok(result.message.includes("allowed values of commands"));
  });
  test("rejects malformed PLACE", () => {
    const result = runCommand("PLACE 1,,NORTH", { ...initialState });
    assert.equal(result.status, "fail");
    assert.ok(result.message.includes("allowed values"));
  });
  test("ignores move that would fall", () => {
    const placed = runCommand("PLACE 0,5,NORTH", { ...initialState }).state;
    const result = runCommand("MOVE", placed);
    assert.equal(result.status, "fail");
    assert.ok(result.message.includes("Robot will fall"));
    assert.deepEqual(result.state, placed);
  });
  test("reports output in expected format", () => {
    const state = runCommand("PLACE 1,2,EAST", { ...initialState }).state;
    const moved = runCommand("MOVE", state).state;
    const report = runCommand("REPORT", moved);
    assert.equal(report.status, "success");
    assert.equal(report.reportOutput, "2,2,EAST");
  });
  test("moves correctly in all cardinal directions", () => {
    const north = runCommand(
      "MOVE",
      runCommand("PLACE 2,2,NORTH", { ...initialState }).state,
    ).state;
    assert.partialDeepStrictEqual(north, {
      x: 2,
      y: 3,
      f: "NORTH",
      Placed: true,
    });
    const south = runCommand(
      "MOVE",
      runCommand("PLACE 2,2,SOUTH", { ...initialState }).state,
    ).state;
    assert.partialDeepStrictEqual(south, {
      x: 2,
      y: 1,
      f: "SOUTH",
      Placed: true,
    });
    const east = runCommand(
      "MOVE",
      runCommand("PLACE 2,2,EAST", { ...initialState }).state,
    ).state;
    assert.partialDeepStrictEqual(east, {
      x: 3,
      y: 2,
      f: "EAST",
      Placed: true,
    });
    const west = runCommand(
      "MOVE",
      runCommand("PLACE 2,2,WEST", { ...initialState }).state,
    ).state;
    assert.partialDeepStrictEqual(west, {
      x: 1,
      y: 2,
      f: "WEST",
      Placed: true,
    });
  });
  test("rotates with wrapping branches", () => {
    const northToWest = runCommand(
      "LEFT",
      runCommand("PLACE 1,1,NORTH", { ...initialState }).state,
    ).state;
    assert.equal(northToWest.f, "WEST");
    const westToNorth = runCommand(
      "RIGHT",
      runCommand("PLACE 1,1,WEST", { ...initialState }).state,
    ).state;
    assert.equal(westToNorth.f, "NORTH");
  });
  test("rotates within interior branches", () => {
    const eastToSouth = runCommand(
      "RIGHT",
      runCommand("PLACE 1,1,EAST", { ...initialState }).state,
    ).state;
    assert.equal(eastToSouth.f, "SOUTH");
    const southToEast = runCommand(
      "LEFT",
      runCommand("PLACE 1,1,SOUTH", { ...initialState }).state,
    ).state;
    assert.equal(southToEast.f, "EAST");
    const eastToNorth = runCommand(
      "LEFT",
      runCommand("PLACE 1,1,EAST", { ...initialState }).state,
    ).state;
    assert.equal(eastToNorth.f, "NORTH");
  });
  test("allows re-PLACE after initial placement", () => {
    const firstPlaced = runCommand("PLACE 0,0,NORTH", {
      ...initialState,
    }).state;
    const replaced = runCommand("PLACE 5,5,SOUTH", firstPlaced);
    assert.equal(replaced.status, "success");
    assert.partialDeepStrictEqual(replaced.state, {
      x: 5,
      y: 5,
      f: "SOUTH",
      Placed: true,
    });
    assert.ok(replaced.message.includes("Robot placed"));
  });
  test("keeps command information in execution result", () => {
    const result = runCommand("PLACE 0,0,NORTH", { ...initialState });
    assert.equal(result.command, "PLACE");
  });
  test("uses default initial state when state argument is omitted", () => {
    const result = runCommand("PLACE 0,0,NORTH");
    assert.equal(result.status, "success");
    assert.partialDeepStrictEqual(result.state, {
      x: 0,
      y: 0,
      f: "NORTH",
      Placed: true,
    });
  });
  test("returns fail result for non-string input with default state", () => {
    const result = runCommand(null);
    assert.equal(result.status, "fail");
    assert.equal(result.command, null);
    assert.deepEqual(result.state, initialState);
  });
});
