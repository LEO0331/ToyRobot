import { Table } from "./constants.js";
import { runCommand } from "./simulator.js";

/** @typedef {import("./domain/state.js").RobotState} RobotState */
const FaceGlyph = Object.freeze({
  NORTH: "^",
  EAST: ">",
  SOUTH: "v",
  WEST: "<",
});
export const MAX_SCRIPT_LENGTH = 30000;
export const MAX_SCRIPT_COMMANDS = 200;

/** @param {unknown} scriptText @returns {string[]} */
function parseScript(scriptText) {
  if (typeof scriptText !== "string") return [];
  if (scriptText.length > MAX_SCRIPT_LENGTH)
    throw new RangeError("Script exceeds 30000 characters");
  const commands = scriptText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (commands.length > MAX_SCRIPT_COMMANDS)
    throw new RangeError("Script exceeds 200 commands");
  return commands;
}

/** @param {unknown} facing */
function getRobotGlyph(facing) {
  return typeof facing === "string" && Object.hasOwn(FaceGlyph, facing)
    ? FaceGlyph[/** @type {keyof typeof FaceGlyph} */ (facing)]
    : "?";
}

/** @param {RobotState} state @param {number} [min] @param {number} [max] */
function getBoardCells(state, min = Table.min, max = Table.max) {
  const cells = [];
  for (let y = max; y >= min; y--) {
    for (let x = min; x <= max; x++) {
      const hasRobot = state.Placed && state.x === x && state.y === y;
      cells.push({
        x,
        y,
        hasRobot,
        facing: hasRobot ? state.f : null,
        robotGlyph: hasRobot ? getRobotGlyph(state.f) : null,
      });
    }
  }
  return cells;
}

// Retained public adapter alias; no separate rule implementation.
export {
  getBoardCells,
  getRobotGlyph,
  parseScript,
  runCommand as runCommandWithLog,
};
