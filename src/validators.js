import { Commands } from "./constants.js";
import { isCoordinate, isDirection } from "./domain/state.js";

/** @param {unknown} value @returns {value is typeof Commands[number]} */
function isCommand(value) {
  return Commands.some((command) => command === value);
}

export default Object.freeze({
  x: isCoordinate,
  y: isCoordinate,
  f: isDirection,
  cmd: isCommand,
});
