import { getBoardCells } from "../src/web-controller.js";
const board = document.getElementById("board");
const log = document.getElementById("log");
const stateLine = document.getElementById("state-line");
const latestStatus = document.getElementById("latest-status");
const scriptPreview = document.getElementById("script-preview");
function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function setStatusBanner(status, message) {
  latestStatus.classList.remove("success", "fail", "neutral");

  if (status === "success") {
    latestStatus.classList.add("success");
  } else if (status === "fail") {
    latestStatus.classList.add("fail");
  } else {
    latestStatus.classList.add("neutral");
  }

  latestStatus.textContent = message;
}

export function renderScriptPreview(scriptCommands, scriptCursor) {
  if (scriptCommands.length === 0) {
    scriptPreview.innerHTML = "<li>No parsed script commands yet.</li>";
    return;
  }

  scriptPreview.innerHTML = scriptCommands
    .map((line, index) => {
      const activeClass = index === scriptCursor ? "active-line" : "";
      return `<li class="${activeClass}">${escapeHtml(line)}</li>`;
    })
    .join("");
}

export function renderState(state) {
  if (!state.Placed) {
    stateLine.textContent = "Not placed";
    return;
  }

  stateLine.textContent = `${state.x},${state.y},${state.f}`;
}

export function renderBoard(state) {
  const cells = getBoardCells(state);
  board.innerHTML = cells
    .map((cell) => {
      const robot = cell.hasRobot
        ? `<span class="robot" aria-label="Robot">${cell.robotGlyph}</span>`
        : "";

      return `<div class="cell"><span class="coord">(${cell.x},${cell.y})</span>${robot}</div>`;
    })
    .join("");
}

export function appendLog({ commandText, status, message, reportOutput }) {
  const item = document.createElement("li");
  const statusClass = status === "success" ? "ok" : "bad";
  const base = `[${status.toUpperCase()}] ${commandText} -> ${message}`;
  item.className = statusClass;
  item.innerHTML = `${escapeHtml(base)}${
    reportOutput ? `<br><strong>${escapeHtml(reportOutput)}</strong>` : ""
  }`;
  log.prepend(item);
  while (log.children.length > 200) log.lastElementChild.remove();
}

