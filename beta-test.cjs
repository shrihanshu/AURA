const { _electron } = require("playwright");
const fs = require("fs"),
  path = require("path"),
  assert = require("node:assert/strict");
const dir = fs.mkdtempSync("/tmp/aura-beta-");
console.log("profile", dir);
const executablePath =
  process.env.APP ||
  path.resolve("beta/AURA-darwin-arm64/AURA.app/Contents/MacOS/AURA");
async function launch() {
  const app = await _electron.launch({
    executablePath,
    args: ["--user-data-dir=" + dir],
    timeout: 90000,
  });
  const page = await app.firstWindow();
  page.on("pageerror", (e) => console.log("UI error", e.message));
  await page.locator("header .outline").click();
  return [app, page];
}
(async () => {
  let [app, w] = await launch();
  try {
    await w.getByText("Download models", { exact: true }).waitFor();
    await w.waitForTimeout(800);
    await w.screenshot({ path: path.join(dir, "setup.png") });
    await w.getByText("Download models", { exact: true }).click();
    await w.waitForFunction(
      () => document.querySelector("progress")?.value > 0,
      null,
      { timeout: 60000 },
    );
    await w.getByText("Pause", { exact: true }).click();
    await w.getByText("Resume download").waitFor();
    console.log("paused after real transfer");
    await app.close();
    for (const { file, size } of require("./models.json")) {
      if (size < 5000000) continue;
      const dest = path.join(dir, "models", file + ".part");
      fs.copyFileSync(
        path.join(process.env.AURA_TEST_MODELS || ".bundle", file),
        dest,
        fs.constants.COPYFILE_FICLONE,
      );
      fs.chmodSync(dest, 0o600);
      fs.truncateSync(dest, size - 1024 * 1024 * 2);
    }
    [app, w] = await launch();
    await w.getByText("Resume download").click();
    await w.waitForSelector(".complete, [role=alert]", { timeout: 200000 });
    if (await w.locator("[role=alert]").count())
      throw Error(await w.locator("[role=alert]").innerText());
    console.log("verified all files");
    await w.screenshot({ path: path.join(dir, "permissions.png") });
    await w.locator(".instructions .primary").click();
    await w.fill(
      "textarea",
      "In one short sentence, what does git status show?",
    );
    await w.keyboard.press("Enter");
    await w.waitForSelector(".exchange,[role=alert]", { timeout: 200000 });
    assert.equal(await w.locator("[role=alert]").count(), 0);
    console.log((await w.locator(".exchange").innerText()).slice(0, 220));
    if (process.env.SAMPLE) {
      const data = Array.from(fs.readFileSync(process.env.SAMPLE));
      const phrase = await w.evaluate(
        (a) => window.aura("listen", new Uint8Array(a)),
        data,
      );
      assert.match(phrase, /open the file/i);
      console.log("voice passed");
    }
    await app.close();
    [app, w] = await launch();
    await w.locator(".row").first().click({ timeout: 90000 });
    await w.getByText("Replay", { exact: true }).click();
    await w.getByText("Exit replay").click();
    await w.getByTitle("Switch theme").click();
    console.log("restart, history, replay and theme passed");
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
