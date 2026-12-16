import { Directions } from "./constants.js";
import {
  initialState,
  isRobotState,
  isCoordinate,
  placedState,
} from "./domain/state.js";
import { parseInput } from "./utils.js";

/** @typedef {import("./domain/state.js").RobotState} RobotState */
/** @typedef {import("./utils.js").Command} Command */
/** @typedef {import("./utils.js").CommandName} CommandName */
/** @typedef {import("./utils.js").ParseCode | "INVALID_STATE" | "NOT_PLACED" | "OUT_OF_BOUNDS"} ErrorCode */
/** @typedef {{state: RobotState, status: "success", message: string, command: CommandName, reportOutput?: string} | {state: RobotState, status: "fail", code: ErrorCode, message: string, command: CommandName | null, reportOutput?: never}} CommandResult */

/** @param {RobotState} state @param {ErrorCode} code @param {string} message @param {CommandName | null} command @returns {CommandResult} */
function fail(state, code, message, command) {
  return { state, status: "fail", code, message, command };
}
/** @param {RobotState} state @param {CommandName} command @param {string} message @returns {CommandResult} */
function success(state, command, message) {
  return { state, status: "success", message, command };
}

/** @param {Command} parsed @param {RobotState} state @returns {CommandResult} */
function executeCommand(parsed, state) {
  const { cmd } = parsed;
  if (cmd === "PLACE") {
    const next = placedState(parsed.args);
    return success(
      next,
      cmd,
      `Command success: Robot placed at ${next.x},${next.y},${next.f}`,
    );
  }
  if (!state.Placed)
    return fail(
      state,
      "NOT_PLACED",
      "Command failed: The first valid command must be PLACE",
      cmd,
    );
  const { x, y, f } = state;
  switch (cmd) {
    case "MOVE": {
      const dx = f === "EAST" ? 1 : f === "WEST" ? -1 : 0;
      const dy = f === "NORTH" ? 1 : f === "SOUTH" ? -1 : 0;
      const newX = x + dx,
        newY = y + dy;
      if (!isCoordinate(newX) || !isCoordinate(newY)) {
        return fail(
          state,
          "OUT_OF_BOUNDS",
          "Command failed: Robot will fall, return to the previous state, please enter a valid input",
          cmd,
        );
      }
      const next = placedState({ x: newX, y: newY, f });
      return success(
        next,
        cmd,
        `Command success: Robot moved to ${newX},${newY},${f}`,
      );
    }
    case "LEFT":
    case "RIGHT": {
      const nextFace =
        Directions[
          (Directions.indexOf(f) +
            (cmd === "RIGHT" ? 1 : -1) +
            Directions.length) %
            Directions.length
        ];
      if (!nextFace) throw new Error("Direction invariant violated");
      return success(
        placedState({ x, y, f: nextFace }),
        cmd,
        `Command success: Robot now faces ${nextFace}`,
      );
    }
    case "REPORT": {
      const output = `${x},${y},${f}`;
      return {
        state,
        command: cmd,
        status: "success",
        message: `Command success: ${output}`,
        reportOutput: output,
      };
    }
  }
}

/** @param {unknown} input @param {unknown} [state] @returns {CommandResult} */
function runCommand(input, state = initialState) {
  if (!isRobotState(state))
    return fail(
      initialState,
      "INVALID_STATE",
      "Command failed: Invalid robot state; reset required",
      null,
    );
  /** @type {Command} */
  let parsed;
  try {
    parsed = parseInput(input);
  } catch (error) {
    if (
      !(error instanceof RangeError || error instanceof TypeError) ||
      !("code" in error)
    )
      throw error;
    const code = error.code;
    if (
      code !== "INVALID_COMMAND" &&
      code !== "INVALID_ARGUMENTS" &&
      code !== "INPUT_TOO_LONG" &&
      code !== "INVALID_INPUT"
    )
      throw error;
    return fail(
      state,
      code,
      error.message || "Command failed: Unknown parsing error",
      null,
    );
  }
  const result = executeCommand(parsed, state);
  if (!isRobotState(result.state))
    throw new Error("Robot state invariant violated");
  return result;
}

export { initialState, runCommand };
