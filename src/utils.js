import validator from "./validators.js";

/** @typedef {import("./domain/state.js").Position} Position */
/** @typedef {import("./constants.js").Commands[number]} CommandName */
/** @typedef {{cmd: "PLACE", args: Position} | {cmd: Exclude<CommandName, "PLACE">, args: undefined}} Command */
/** @typedef {"INVALID_COMMAND" | "INVALID_ARGUMENTS" | "INPUT_TOO_LONG" | "INVALID_INPUT"} ParseCode */
const MAX_INPUT_LENGTH = 100;
const PLACE_PARAM_PATTERN = /^(\d+),(\d+),(NORTH|EAST|SOUTH|WEST)$/;
const INVALID_POSITION =
  "Command failed: Please enter allowed values (non empty numbers between 0-5) of position X,Y and facing direction F (NORTH, EAST, SOUTH, WEST)";
const INVALID_COMMAND =
  "Command failed: Please enter allowed values of commands (PLACE, MOVE, LEFT, RIGHT, REPORT)";

/** @param {ParseCode} code @param {string} message */
function rangeError(code, message) {
  return Object.assign(new RangeError(message), { code });
}

/** @param {unknown} command @param {unknown} params @returns {Position | undefined} */
function parseParams(command, params) {
  if (command !== "PLACE" && !params) return undefined;
  if (command !== "PLACE") {
    throw rangeError(
      "INVALID_ARGUMENTS",
      "Command failed: MOVE, LEFT, RIGHT, REPORT commands do not allow params",
    );
  }
  if (!params || typeof params !== "string") {
    throw rangeError(
      "INVALID_ARGUMENTS",
      "Command failed: Please enter valid position X,Y and facing direction F",
    );
  }
  const matched = params.trim().match(PLACE_PARAM_PATTERN);
  if (!matched) throw rangeError("INVALID_ARGUMENTS", INVALID_POSITION);
  const x = Number(matched[1]);
  const y = Number(matched[2]);
  const f = matched[3];
  if (!validator.x(x) || !validator.y(y) || !validator.f(f)) {
    throw rangeError("INVALID_ARGUMENTS", INVALID_POSITION);
  }
  return { x, y, f };
}

/** @param {unknown} input @returns {Command} */
function parseInput(input) {
  if (typeof input !== "string")
    throw Object.assign(new TypeError(), { code: "INVALID_INPUT" });
  const normalized = input.trim();
  if (normalized.length > MAX_INPUT_LENGTH) {
    throw rangeError(
      "INPUT_TOO_LONG",
      "Command failed: Input too long, please keep command length under 100 characters",
    );
  }
  const match = normalized.match(/^(\S+)(?:\s+(.+))?$/);
  if (!match || !validator.cmd(match[1]))
    throw rangeError("INVALID_COMMAND", INVALID_COMMAND);
  const cmd = match[1];
  const args = parseParams(cmd, match[2]);
  if (cmd === "PLACE") {
    if (!args) throw new Error("Parser invariant violated");
    return { cmd, args };
  }
  return { cmd, args: undefined };
}

export { parseInput, parseParams };
