const { _electron } = require("playwright");
const fs = require("fs");
(async () => {
  const dir = fs.mkdtempSync("/tmp/aura-check-");
  require("./fixture.cjs")(dir);
  const app = await _electron.launch({
    ...(process.env.PACKAGED
      ? {
          executablePath:
            process.env.APP ||
            process.cwd() +
              "/beta/AURA-darwin-arm64/AURA.app/Contents/MacOS/AURA",
          args: ["--user-data-dir=" + dir],
        }
      : { args: [".", "--user-data-dir=" + dir] }),
    timeout: 90000,
  });
  try {
    const w = await app.firstWindow();
    w.on("pageerror", console.error);
    await w.waitForFunction(() => !!window.aura);
    for (let n = 0; n < 240; n++) {
      const state = await w.evaluate(() => window.aura("installation"));
      if (state.phase === "ready") break;
      if (n === 239 || state.phase === "error")
        throw Error(JSON.stringify(state));
      await w.waitForTimeout(500);
    }
    await w.screenshot({ path: "/tmp/aura-home.png" });
    await w.locator("header .outline").click({ timeout: 15000 });
    await w.screenshot({ path: "/tmp/aura-session.png" });
    await w.fill("textarea", "What does git status show?");
    await w.keyboard.press("Enter");
    await w.waitForSelector(".exchange, [role=alert]", { timeout: 220000 });
    if (await w.locator("[role=alert]").count())
      throw Error(await w.locator("[role=alert]").innerText());
    console.log((await w.locator(".exchange").innerText()).slice(0, 200));
    await w.reload();
    await w.locator("header .outline").click();
    await w.waitForSelector(".row");
    await w.locator(".row").first().click();
    await w.getByText("Replay", { exact: true }).click();
    await w.getByText("Exit replay").click();
    await w.getByTitle("Switch theme").click();
    if (process.env.SAMPLE && fs.existsSync(process.env.SAMPLE)) {
      const audio = Array.from(fs.readFileSync(process.env.SAMPLE));
      console.log(
        await w.evaluate(
          (data) => window.aura("listen", new Uint8Array(data)),
          audio,
        ),
      );
    }
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
