import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import assert from "node:assert/strict";

const domain = [
  "src/constants.js",
  "src/validators.js",
  "src/utils.js",
  "src/simulator.js",
  "src/domain/state.js",
];
const forbiddenGlobals = new Set([
  "document",
  "window",
  "process",
  "fetch",
  "Date",
  "performance",
  "localStorage",
  "sessionStorage",
  "XMLHttpRequest",
  "WebSocket",
  "crypto",
  "navigator",
  "setTimeout",
  "setInterval",
  "globalThis",
]);
const violations = [];
for (const file of domain) {
  const tree = ts.createSourceFile(
    file,
    fs.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  function inspect(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const spec = node.moduleSpecifier;
      if (spec && ts.isStringLiteral(spec)) {
        const dest = path.posix.normalize(
          path.posix.join(path.posix.dirname(file), spec.text),
        );
        if (!spec.text.startsWith(".") || !domain.includes(dest))
          violations.push(file + " -> " + spec.text);
      }
    }
    if (ts.isIdentifier(node) && forbiddenGlobals.has(node.text))
      violations.push(file + ": " + node.text);
    if (
      ts.isPropertyAccessExpression(node) &&
      node.expression.getText(tree) === "Math" &&
      node.name.text === "random"
    )
      violations.push(file + ": Math.random");
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        node.expression.getText(tree) === "require")
    )
      violations.push(file + ": dynamic import/require");
    ts.forEachChild(node, inspect);
  }
  inspect(tree);
}
assert.deepEqual(
  violations,
  [],
  "Domain must be deterministic and platform-independent",
);
console.log("AST architecture check passed");
