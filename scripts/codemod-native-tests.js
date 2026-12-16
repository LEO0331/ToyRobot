// One-time syntax-aware migration of Jest assertions to native Node test APIs.
// Fail closed on unsupported matchers; --write is required to change files.
import fs from "node:fs";
import ts from "typescript";

const factory = ts.factory;
const call = (object, name, args) =>
  factory.createCallExpression(
    factory.createPropertyAccessExpression(
      factory.createIdentifier(object),
      name,
    ),
    undefined,
    args,
  );
const arrow = (body) =>
  factory.createArrowFunction(
    undefined,
    undefined,
    [],
    undefined,
    factory.createToken(ts.SyntaxKind.EqualsGreaterThanToken),
    body,
  );
const literal = (text) => factory.createStringLiteral(text);
const print = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed });
let changed = 0;
for (const name of fs
  .readdirSync("test")
  .filter((name) => name.endsWith(".test.js"))) {
  const path = "test/" + name;
  let original = fs.readFileSync(path, "utf8");
  if (original.includes('from "node:test"')) continue;
  // The static-server suite is the only CommonJS test. Its imports are explicitly migrated.
  if (name === "serve-static.test.js") {
    original = original
      .replace(
        /^const (fs|os|path|http) = require\("([^"]+)"\);$/gm,
        'import $1 from "node:$2";',
      )
      .replace(
        /const (\{[\s\S]*?\}) = require\("\.\.\/scripts\/serve-static\.js"\);/,
        'import $1 from "../scripts/serve-static.js";',
      )
      .replace(
        'path.resolve(__dirname, "..", "dist")',
        'path.resolve(import.meta.dirname, "..", "dist")',
      );
  }
  const source = ts.createSourceFile(
    path,
    original,
    ts.ScriptTarget.Latest,
    true,
  );
  const transform = ts.transform(source, [
    (context) => (root) => {
      function visit(node) {
        if (
          ts.isTryStatement(node) &&
          node.catchClause &&
          !node.finallyBlock &&
          node.tryBlock.statements.length === 1 &&
          node.catchClause.block.statements.length === 1
        ) {
          const statement = node.catchClause.block.statements[0];
          const expression = ts.isExpressionStatement(statement)
            ? statement.expression
            : null;
          if (
            expression &&
            ts.isCallExpression(expression) &&
            ts.isPropertyAccessExpression(expression.expression) &&
            expression.expression.name.text === "toEqual" &&
            ts.isCallExpression(expression.arguments[0])
          ) {
            const error = expression.arguments[0];
            const type = error.expression;
            if (
              ts.isIdentifier(type) &&
              ["TypeError", "RangeError"].includes(type.text)
            ) {
              const fields = [
                factory.createPropertyAssignment("name", literal(type.text)),
              ];
              if (error.arguments.length)
                fields.push(
                  factory.createPropertyAssignment(
                    "message",
                    error.arguments[0],
                  ),
                );
              return factory.createExpressionStatement(
                call("assert", "throws", [
                  arrow(node.tryBlock),
                  factory.createObjectLiteralExpression(fields),
                ]),
              );
            }
          }
        }
        if (ts.isCallExpression(node)) {
          const callee = node.expression;
          if (
            ts.isIdentifier(callee) &&
            ["beforeAll", "afterAll"].includes(callee.text)
          ) {
            return factory.updateCallExpression(
              node,
              factory.createIdentifier(
                callee.text === "beforeAll" ? "before" : "after",
              ),
              undefined,
              node.arguments,
            );
          }
          if (
            ts.isPropertyAccessExpression(callee) &&
            ts.isIdentifier(callee.expression) &&
            callee.expression.text === "jest" &&
            callee.name.text === "fn"
          ) {
            return call("mock", "fn", []);
          }
          if (
            ts.isPropertyAccessExpression(callee) &&
            ts.isCallExpression(callee.expression) &&
            ts.isIdentifier(callee.expression.expression) &&
            callee.expression.expression.text === "expect"
          ) {
            const actual = callee.expression.arguments[0];
            const expected = node.arguments[0];
            switch (callee.name.text) {
              case "toEqual":
                return call("assert", "deepEqual", [actual, expected]);
              case "toBe":
                return call("assert", "equal", [actual, expected]);
              case "toMatchObject":
                return call("assert", "partialDeepStrictEqual", [
                  actual,
                  expected,
                ]);
              case "toContain":
                return call("assert", "ok", [
                  factory.createCallExpression(
                    factory.createPropertyAccessExpression(actual, "includes"),
                    undefined,
                    [expected],
                  ),
                ]);
              case "toHaveLength":
                return call("assert", "equal", [
                  factory.createPropertyAccessExpression(actual, "length"),
                  expected,
                ]);
              case "toBeNull":
                return call("assert", "equal", [actual, factory.createNull()]);
              case "toThrow":
                return call(
                  "assert",
                  "throws",
                  expected
                    ? [
                        actual,
                        factory.createNewExpression(
                          factory.createIdentifier("RegExp"),
                          undefined,
                          [expected],
                        ),
                      ]
                    : [actual],
                );
              case "toHaveBeenCalled":
                return call("assert", "ok", [
                  factory.createCallExpression(
                    factory.createPropertyAccessExpression(
                      factory.createPropertyAccessExpression(actual, "mock"),
                      "callCount",
                    ),
                    undefined,
                    [],
                  ),
                ]);
              case "toHaveBeenCalledWith":
                return call("assert", "deepEqual", [
                  factory.createPropertyAccessExpression(
                    factory.createElementAccessExpression(
                      factory.createPropertyAccessExpression(
                        factory.createPropertyAccessExpression(actual, "mock"),
                        "calls",
                      ),
                      0,
                    ),
                    "arguments",
                  ),
                  factory.createArrayLiteralExpression([...node.arguments]),
                ]);
              default:
                throw new Error("Unsupported matcher " + callee.name.text);
            }
          }
        }
        return ts.visitEachChild(node, visit, context);
      }
      return ts.visitNode(root, visit);
    },
  ]);
  let converted = print.printFile(transform.transformed[0]);
  transform.dispose();
  // Preserve Jest's previous acceptance of explicit undefined args by making the contract explicit.
  if (name === "utils.test.js")
    converted = converted.replace(
      /expected: \{ cmd: "(LEFT|RIGHT|MOVE|REPORT)" \}/g,
      'expected: { cmd: "$1", args: undefined }',
    );
  converted = converted.replace(/^\s*\/\/ expect\(.*\n/gm, "");
  const hooks = name === "serve-static.test.js" ? ", before, after, mock" : "";
  if (/\bexpect\s*\(|\bjest\./.test(converted))
    throw new Error("Unconverted assertion in " + path);
  changed++;
  if (process.argv.includes("--write"))
    fs.writeFileSync(
      path,
      "import { describe, test" +
        hooks +
        ' } from "node:test";\nimport assert from "node:assert/strict";\n' +
        converted,
    );
  console.log("Native migration: " + path);
}
if (changed && !process.argv.includes("--write")) process.exitCode = 1;
