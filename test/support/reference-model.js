// Independent mathematical oracle. No imports from the production engine.
const faces = ["NORTH", "EAST", "SOUTH", "WEST"];
const vectors = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];
export const unplaced = Object.freeze({
  Placed: false,
  x: undefined,
  y: undefined,
  f: undefined,
});
export const positions = Array.from({ length: 6 }, (_, x) =>
  Array.from({ length: 6 }, (_, y) =>
    faces.map((f) => ({ Placed: true, x, y, f })),
  ),
).flat(2);
export const states = [unplaced, ...positions];
export const canonicalCommands = [
  ...positions.map(({ x, y, f }) => `PLACE ${x},${y},${f}`),
  "MOVE",
  "LEFT",
  "RIGHT",
  "REPORT",
];
export function reference(input, state) {
  const [cmd, args] = input.split(" ");
  if (cmd === "PLACE") {
    const [x, y, f] = args.split(",");
    return {
      state: { Placed: true, x: Number(x), y: Number(y), f },
      status: "success",
    };
  }
  if (!state.Placed) return { state, status: "fail", code: "NOT_PLACED" };
  if (cmd === "REPORT")
    return {
      state,
      status: "success",
      reportOutput: `${state.x},${state.y},${state.f}`,
    };
  const heading = faces.indexOf(state.f);
  if (cmd === "LEFT" || cmd === "RIGHT") {
    const next = (heading + (cmd === "LEFT" ? 3 : 1)) % 4;
    return { state: { ...state, f: faces[next] }, status: "success" };
  }
  if (cmd !== "MOVE") throw new Error("Oracle accepts canonical commands only");
  const [dx, dy] = vectors[heading];
  const x = state.x + dx,
    y = state.y + dy;
  if (x < 0 || x >= 6 || y < 0 || y >= 6)
    return { state, status: "fail", code: "OUT_OF_BOUNDS" };
  return { state: { ...state, x, y }, status: "success" };
}
export function observable(result) {
  return {
    state: result.state,
    status: result.status,
    ...(result.code ? { code: result.code } : {}),
    ...(result.reportOutput !== undefined
      ? { reportOutput: result.reportOutput }
      : {}),
  };
}
