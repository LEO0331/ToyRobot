import Readline from "node:readline";
import handleLineInput from "./actions.js";
import { initialState } from "./simulator.js";

/** @type {import("./domain/state.js").RobotState} */
let state = initialState;
const readline = Readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});
console.log("Please give instructions to the robot:");
readline
  .on("line", (line) => {
    state = handleLineInput(line.trim(), state);
    readline.prompt();
  })
  .on("close", () => console.log("Thanks"));
readline.prompt();
