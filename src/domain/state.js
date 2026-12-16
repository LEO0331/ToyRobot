import { Directions, Table } from "../constants.js";

/** @typedef {0 | 1 | 2 | 3 | 4 | 5} Coordinate */
/** @typedef {typeof Directions[number]} Direction */
/** @typedef {Readonly<{x: Coordinate, y: Coordinate, f: Direction}>} Position */
/** @typedef {Readonly<{Placed: false, x: undefined, y: undefined, f: undefined}>} Unplaced */
/** @typedef {Readonly<{Placed: true} & Position>} Placed */
/** @typedef {Unplaced | Placed} RobotState */

/** @param {unknown} value @returns {value is Coordinate} */
export function isCoordinate(value) {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= Table.min &&
    value <= Table.max
  );
}

/** @param {unknown} value @returns {value is Direction} */
export function isDirection(value) {
  return Directions.some((direction) => direction === value);
}

/** @type {Unplaced} */
export const initialState = Object.freeze({
  Placed: false,
  x: undefined,
  y: undefined,
  f: undefined,
});

/** @param {unknown} value @returns {value is RobotState} */
export function isRobotState(value) {
  if (!value || typeof value !== "object" || !("Placed" in value)) return false;
  if (!("x" in value) || !("y" in value) || !("f" in value)) return false;
  return value.Placed === false
    ? value.x === undefined && value.y === undefined && value.f === undefined
    : value.Placed === true &&
        isCoordinate(value.x) &&
        isCoordinate(value.y) &&
        isDirection(value.f);
}

/** @param {Position} position @returns {Placed} */
export function placedState(position) {
  if (
    !isCoordinate(position.x) ||
    !isCoordinate(position.y) ||
    !isDirection(position.f)
  ) {
    throw new Error("Robot invariant violated");
  }
  return Object.freeze({
    Placed: true,
    x: position.x,
    y: position.y,
    f: position.f,
  });
}
