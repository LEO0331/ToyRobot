import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../src/simulator.js";
import {
  getBoardCells,
  getRobotGlyph,
  parseScript,
  runCommandWithLog,
} from "../src/web-controller.js";
describe("web controller helpers", () => {
  test("returns empty script list for non-string input", () => {
    assert.deepEqual(parseScript(null), []);
  });
  test("parses multiline script into executable commands", () => {
    const script = "PLACE 0,0,NORTH\n\nMOVE\n REPORT ";
    assert.deepEqual(parseScript(script), [
      "PLACE 0,0,NORTH",
      "MOVE",
      "REPORT",
    ]);
  });
  test("builds a 6x6 board with coordinates", () => {
    const cells = getBoardCells({ ...initialState });
    assert.equal(cells.length, 36);
    assert.partialDeepStrictEqual(cells[0], { x: 0, y: 5, hasRobot: false });
    assert.partialDeepStrictEqual(cells[cells.length - 1], {
      x: 5,
      y: 0,
      hasRobot: false,
    });
  });
  test("shows robot position and orientation glyph", () => {
    const cells = getBoardCells({ x: 3, y: 4, f: "WEST", Placed: true });
    const robotCell = cells.find((cell) => cell.x === 3 && cell.y === 4);
    assert.equal(robotCell.hasRobot, true);
    assert.equal(robotCell.robotGlyph, "<");
    assert.equal(getRobotGlyph("NORTH"), "^");
  });
  test("runs script commands step-by-step and logs report output", () => {
    let state = { ...initialState };
    const commands = parseScript("PLACE 0,0,NORTH\nMOVE\nREPORT");
    const outputs = [];
    commands.forEach((command) => {
      const result = runCommandWithLog(command, state);
      state = result.state;
      if (result.reportOutput) {
        outputs.push(result.reportOutput);
      }
    });
    assert.deepEqual(outputs, ["0,1,NORTH"]);
  });
});
