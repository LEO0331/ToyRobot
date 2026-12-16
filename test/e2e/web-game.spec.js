import { test, expect } from "@playwright/test";

test("web game loads and runs a simple script", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Toy Robot" })).toBeVisible();
  await expect(page.locator("#board .cell")).toHaveCount(36);

  await page.getByRole("button", { name: "Example A" }).click();
  await page.getByRole("button", { name: "Run All" }).click();

  await expect(page.locator("#state-line")).toHaveText("0,1,NORTH");
  await expect(page.locator("#latest-status")).toContainText("0,1,NORTH");
  await expect(page.locator("#log")).toContainText("REPORT");
});

test("run preset works in button mode and custom preset input is validated", async ({
  page,
}) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Example B" }).click();
  await expect(page.locator("#selected-preset")).toContainText("Example B");

  await page.getByLabel("Use button interface").check();
  await page.getByRole("button", { name: "Run Preset" }).click();
  await expect(page.locator("#state-line")).toHaveText("0,0,WEST");

  await page.getByLabel("Custom preset name").fill("Bad Preset");
  await page.getByLabel("Custom preset commands").fill("MOVE\nREPORT");
  await page.getByRole("button", { name: "Save Preset" }).click();
  await expect(page.locator("#latest-status")).toContainText(
    "First preset command must be PLACE",
  );
});

test("all fixture reports match in real browser and boundary failures remain visible", async ({
  page,
}) => {
  const { readFileSync } = await import("node:fs");
  const fixtures = JSON.parse(
    readFileSync(
      new URL("../fixtures/transcripts.json", import.meta.url),
      "utf8",
    ),
  );
  for (const fixture of fixtures) {
    await page.goto("/");
    await page.locator("#script-input").fill(fixture.commands.join("\n"));
    await page.getByRole("button", { name: "Run All" }).click();
    await expect(page.locator("#state-line")).toHaveText(
      fixture.reports.at(-1),
    );
    const reports = await page.locator("#log strong").allTextContents();
    expect(reports.reverse()).toEqual(fixture.reports);
    if (fixture.failures.length)
      await expect(page.locator("#latest-status")).toContainText(
        "commands failed",
      );
  }
});
test("step mode and aggregate preset outcome, bounded history and safe rendering", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Example C" }).click();
  for (let i = 0; i < 6; i++)
    await page.getByRole("button", { name: "Step", exact: true }).click();
  await expect(page.locator("#state-line")).toHaveText("3,3,NORTH");
  await page.locator("#script-input").fill("PLACE 0,5,NORTH\nMOVE\nREPORT");
  await page.getByRole("button", { name: "Run Preset" }).click();
  await expect(page.locator("#latest-status")).toContainText(
    "1 of 3 preset commands failed",
  );
  await page.locator("#script-input").fill("REPORT\n".repeat(201));
  await page.getByRole("button", { name: "Run All" }).click();
  await expect(page.locator("#latest-status")).toContainText("exceeds 200");
  await page.locator("#script-input").fill("REPORT\n".repeat(200));
  await page.getByRole("button", { name: "Run All" }).click();
  await expect(page.locator("#log li")).toHaveCount(200);
  await page.locator("#command-input").fill("<img src=x onerror=alert(1)>");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.locator("#log img")).toHaveCount(0);
});
test("board visual golden for Example C", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Example C" }).click();
  await page.getByRole("button", { name: "Run All" }).click();
  await expect(page.locator("#board")).toHaveScreenshot("board-example-c.png", {
    animations: "disabled",
    maxDiffPixelRatio: 0.005,
  });
});

for (const reducedMotion of ["no-preference", "reduce"]) {
  const name = `content paints without panel animations (${reducedMotion})`;
  test(name, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const heading = page.getByRole("heading", { name: "Toy Robot" });
    await expect(heading).toBeVisible();
    const panels = page.locator(".panel");
    for (const panel of await panels.all()) {
      await expect(panel).toHaveCSS("opacity", "1");
    }
    await expect
      .poll(() =>
        page.evaluate(() =>
          performance
            .getEntriesByName("first-contentful-paint")
            .some((entry) => entry.startTime > 0),
        ),
      )
      .toBe(true);
    await page.getByRole("button", { name: "Run Preset" }).click();
    await expect(page.locator("#state-line")).toHaveText("0,1,NORTH");
  });
}
