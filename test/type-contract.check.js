// Compile-time negative fixtures, never executed as tests.
/** @typedef {import("../src/domain/state.js").RobotState} RobotState */
/** @typedef {import("../src/utils.js").Command} Command */
/** @type {RobotState} */ const invalid = {
  Placed: true,
  // @ts-expect-error coordinate must be in 0..5
  x: 99,
  y: 0,
  f: "NORTH",
};
// @ts-expect-error PLACE requires arguments
/** @type {Command} */ const missing = { cmd: "PLACE" };
void invalid;
void missing;
