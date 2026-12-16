import { initialState, runCommand } from "../src/simulator.js";
import {
  setStatusBanner,
  renderScriptPreview,
  renderState,
  renderBoard,
  appendLog,
} from "./renderer.js";
import { readScript, executeScript, createMetrics } from "./script-runner.js";
import {
  defaultPresets,
  validateCustomPreset,
  MAX_CUSTOM_PRESETS,
} from "./presets.js";

const commandInput = document.getElementById("command-input");
const runCommandButton = document.getElementById("run-command");
const scriptInput = document.getElementById("script-input");
const stepScriptButton = document.getElementById("step-script");
const runScriptButton = document.getElementById("run-script");
const resetScriptButton = document.getElementById("reset-script");
const resetStateButton = document.getElementById("reset-state");
const presetButtons = document.querySelectorAll(".preset");
const runPresetButton = document.getElementById("run-preset");
const selectedPresetLine = document.getElementById("selected-preset");
const customPresetName = document.getElementById("custom-preset-name");
const customPresetCommands = document.getElementById("custom-preset-commands");
const saveCustomPresetButton = document.getElementById("save-custom-preset");
const customPresetList = document.getElementById("custom-preset-list");
const helpToggle = document.getElementById("help-toggle");
const helpPanel = document.getElementById("help-panel");
const buttonModeToggle = document.getElementById("button-mode-toggle");
const textControls = document.getElementById("text-controls");
const buttonControls = document.getElementById("button-controls");
const placeX = document.getElementById("place-x");
const placeY = document.getElementById("place-y");
const placeF = document.getElementById("place-f");
const placeButton = document.getElementById("place-button");
const actionPadButtons = document.querySelectorAll("[data-command]");
const buttonResetState = document.getElementById("button-reset-state");

let state = { ...initialState };
let scriptCommands = [];
let scriptCursor = 0;
let customPresetCount = 0;

const presetStore = { ...defaultPresets };
const metrics = createMetrics((detail) => {
  document.dispatchEvent(new CustomEvent("toyrobot:command", { detail }));
});
let scriptError = null;

function executeCommand(commandText) {
  const result = runCommand(commandText, state);
  metrics.observe(result);
  state = result.state;
  renderState(state);
  renderBoard(state);
  setStatusBanner(result.status, result.message);
  appendLog({
    commandText,
    status: result.status,
    message: result.message,
    reportOutput: result.reportOutput,
  });
  return result;
}

function reloadScriptCommands() {
  const parsed = readScript(scriptInput.value);
  scriptCommands = parsed.commands;
  scriptError = parsed.error;
  if (scriptError) setStatusBanner("fail", scriptError);
  scriptCursor = 0;
  renderScriptPreview(scriptCommands, scriptCursor);
}

function selectPreset(presetKey) {
  const preset = presetStore[presetKey];
  if (!preset) {
    return;
  }

  scriptInput.value = preset.commands;
  reloadScriptCommands();
  selectedPresetLine.textContent = `Selected preset: ${preset.label}`;
  setStatusBanner("neutral", `Preset loaded: ${preset.label}`);
}

function getSelectedPresetLabel() {
  return selectedPresetLine.textContent.replace("Selected preset: ", "").trim();
}

function runSelectedPresetFromScript() {
  const { commands, error } = readScript(scriptInput.value);
  if (error) {
    setStatusBanner("fail", error);
    return;
  }

  if (commands.length === 0) {
    setStatusBanner("fail", "Command failed: Selected preset has no commands");
    return;
  }

  const result = executeScript(commands, executeCommand);
  setStatusBanner(
    result.status,
    result.failed
      ? `Command failed: ${result.failed} of ${result.total} preset commands failed`
      : `Command success: Ran preset ${getSelectedPresetLabel() || "Script"}`,
  );
}

function attachPresetButtonHandler(button) {
  button.addEventListener("click", () => {
    const presetKey = button.dataset.preset;
    selectPreset(presetKey);
  });
}

function resetRobotState() {
  state = { ...initialState };
  renderState(state);
  renderBoard(state);
  setStatusBanner("success", "Command success: Robot state reset");
  appendLog({
    commandText: "RESET",
    status: "success",
    message: "Command success: Robot state reset",
    reportOutput: null,
  });
}

function toggleControlMode(useButtonControls) {
  textControls.classList.toggle("hidden-controls", useButtonControls);
  buttonControls.classList.toggle("hidden-controls", !useButtonControls);
  setStatusBanner(
    "neutral",
    useButtonControls
      ? "Button mode enabled: use PLACE/LEFT/MOVE/RIGHT/REPORT controls"
      : "Text mode enabled: use command or script input",
  );
}

runCommandButton.addEventListener("click", () => {
  const commandText = commandInput.value;
  executeCommand(commandText);
  commandInput.value = "";
  commandInput.focus();
});

commandInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    runCommandButton.click();
  }
});

stepScriptButton.addEventListener("click", () => {
  if (scriptCursor === 0 || scriptCommands.length === 0) {
    reloadScriptCommands();
  }

  if (scriptError) return;
  if (scriptCursor >= scriptCommands.length) {
    setStatusBanner("fail", "Command failed: Script has no remaining commands");
    appendLog({
      commandText: "SCRIPT",
      status: "fail",
      message: "Command failed: Script has no remaining commands",
      reportOutput: null,
    });
    return;
  }

  executeCommand(scriptCommands[scriptCursor]);
  scriptCursor += 1;
  renderScriptPreview(scriptCommands, scriptCursor);
});

runScriptButton.addEventListener("click", () => {
  reloadScriptCommands();
  if (scriptError) return;
  const summary = executeScript(scriptCommands, executeCommand);
  if (summary.failed)
    setStatusBanner(
      "fail",
      `Command failed: ${summary.failed} of ${summary.total} script commands failed`,
    );
  scriptCursor = scriptCommands.length;
  renderScriptPreview(scriptCommands, scriptCursor);
});

resetScriptButton.addEventListener("click", () => {
  scriptCursor = 0;
  renderScriptPreview(scriptCommands, scriptCursor);
  setStatusBanner("success", "Command success: Script cursor reset");
  appendLog({
    commandText: "SCRIPT",
    status: "success",
    message: "Command success: Script cursor reset",
    reportOutput: null,
  });
});

resetStateButton.addEventListener("click", () => {
  resetRobotState();
});

scriptInput.addEventListener("input", () => {
  reloadScriptCommands();
});

presetButtons.forEach((button) => {
  attachPresetButtonHandler(button);
});

buttonModeToggle.addEventListener("change", (event) => {
  toggleControlMode(event.target.checked);
});

placeButton.addEventListener("click", () => {
  const command = `PLACE ${placeX.value},${placeY.value},${placeF.value}`;
  executeCommand(command);
});

actionPadButtons.forEach((button) => {
  button.addEventListener("click", () => {
    executeCommand(button.dataset.command);
  });
});

buttonResetState.addEventListener("click", () => {
  resetRobotState();
});

runPresetButton.addEventListener("click", () => {
  runSelectedPresetFromScript();
});

saveCustomPresetButton.addEventListener("click", () => {
  const name = customPresetName.value.trim();
  const commands = customPresetCommands.value;
  const validationError = validateCustomPreset(name, commands);
  if (validationError) {
    setStatusBanner("fail", validationError);
    return;
  }

  if (customPresetCount >= MAX_CUSTOM_PRESETS) {
    setStatusBanner("fail", "Command failed: Custom preset limit reached");
    return;
  }
  customPresetCount += 1;
  const presetKey = `CUSTOM_${customPresetCount}`;
  presetStore[presetKey] = {
    label: name,
    commands,
  };

  const button = document.createElement("button");
  button.type = "button";
  button.className = "preset";
  button.dataset.preset = presetKey;
  button.textContent = name;
  attachPresetButtonHandler(button);
  customPresetList.prepend(button);

  customPresetName.value = "";
  customPresetCommands.value = "";
  selectPreset(presetKey);
  setStatusBanner("success", `Command success: Preset "${name}" saved`);
});

helpToggle.addEventListener("click", () => {
  const isHidden = helpPanel.classList.toggle("hidden-controls");
  helpToggle.textContent = isHidden ? "Help" : "Close Help";
});

renderState(state);
renderBoard(state);
reloadScriptCommands();
toggleControlMode(false);
selectPreset("A");
