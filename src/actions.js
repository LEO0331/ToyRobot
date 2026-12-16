import { runCommand } from "./simulator.js";

/** @param {unknown} input @param {unknown} state @param {(message: string) => void} [logger] */
function handleLineInput(input, state, logger = console.log) {
  const result = runCommand(input, state);
  if (result.status === "fail") logger(result.message);
  if (result.reportOutput) logger(result.reportOutput);
  return result.state;
}

export default handleLineInput;
