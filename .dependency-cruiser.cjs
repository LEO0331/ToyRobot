module.exports = {
  forbidden: [
    { name: "no-cycles", severity: "error", from: {}, to: { circular: true } },
    {
      name: "domain-pure",
      severity: "error",
      from: {
        path: "^src/(domain/|simulator\\.js|utils\\.js|validators\\.js|constants\\.js)",
      },
      to: { path: "^(web/|scripts/|src/(index|actions|web-controller)\\.js)" },
    },
    {
      name: "domain-no-platform",
      severity: "error",
      from: {
        path: "^src/(domain/|simulator\\.js|utils\\.js|validators\\.js|constants\\.js)",
      },
      to: { dependencyTypes: ["core", "npm", "npm-dev"] },
    },
    {
      name: "browser-no-node",
      severity: "error",
      from: { path: "^(web/|src/web-controller\\.js)" },
      to: { path: "^(scripts/|src/(index|actions)\\.js)" },
    },
  ],
  options: { doNotFollow: { path: "node_modules" } },
};
