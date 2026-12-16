import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import {
  createStaticServer,
  resolveFilePath,
} from "../scripts/serve-static.js";

test("preview server refuses decoded null bytes and symlink escapes; non-hashed files revalidate", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "toyrobot-hardening-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const pub = path.join(root, "public");
  fs.mkdirSync(pub);
  fs.writeFileSync(path.join(root, "secret.txt"), "not public");
  fs.writeFileSync(path.join(pub, "app.js"), "export const v = 1;");
  fs.symlinkSync(path.join(root, "secret.txt"), path.join(pub, "escape.txt"));
  assert.equal(resolveFilePath(pub, "/app.js%00"), null);
  assert.equal(resolveFilePath(pub, "/%5c..%5csecret.txt"), null);
  const server = createStaticServer(pub).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url = "http://127.0.0.1:" + server.address().port;
  const denied = await fetch(url + "/escape.txt");
  assert.equal(denied.status, 403);
  assert.equal(await denied.text(), "Forbidden");
  const asset = await fetch(url + "/app.js");
  assert.equal(asset.status, 200);
  assert.equal(asset.headers.get("cache-control"), "no-cache");
  assert.match(
    asset.headers.get("content-security-policy"),
    /script-src 'self'/,
  );
  assert.equal(await asset.text(), "export const v = 1;");
});
