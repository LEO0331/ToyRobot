import { readScript } from "./script-runner.js";
import { initialState, runCommand } from "../src/simulator.js";

export const MAX_CUSTOM_PRESETS = 30;
export const defaultPresets = Object.freeze({
  A: Object.freeze({
    label: "Example A",
    commands: "PLACE 0,0,NORTH\nMOVE\nREPORT",
  }),
  B: Object.freeze({
    label: "Example B",
    commands: "PLACE 0,0,NORTH\nLEFT\nREPORT",
  }),
  C: Object.freeze({
    label: "Example C",
    commands: "PLACE 1,2,EAST\nMOVE\nMOVE\nLEFT\nMOVE\nREPORT",
  }),
});
export function validateCustomPreset(name, commands) {
  if (!name) return "Command failed: Preset name is required";
  if (name.length > 40)
    return "Command failed: Preset name must be 40 characters or fewer";
  const parsed = readScript(commands);
  if (parsed.error) return parsed.error;
  if (!parsed.commands.length)
    return "Command failed: Preset commands cannot be empty";
  if (parsed.commands[0].split(/\s+/)[0] !== "PLACE")
    return "Command failed: First preset command must be PLACE";
  let state = initialState;
  for (const line of parsed.commands) {
    const result = runCommand(line, state);
    if (result.command === null)
      return `Command failed: Invalid command syntax in preset line "${line}"`;
    state = result.state;
  }
  return null;
}
