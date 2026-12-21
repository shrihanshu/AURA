const { _electron } = require("playwright"),
  fs = require("fs"),
  assert = require("node:assert/strict");
(async () => {
  const dir = fs.mkdtempSync("/tmp/aura-live-");
  require("./fixture.cjs")(dir);
  const path = require("node:path");
  const target = path.join(dir, "test.txt");
  const settings = path.join(dir, "profile/User");
  fs.mkdirSync(settings, { recursive: true });
  fs.copyFileSync(
    "tests/editor/settings.json",
    path.join(settings, "settings.json"),
  );
  fs.writeFileSync(
    target,
    "Desktop Mentor\n\n\n\n           Second Target\n\n           Practice Target\n",
  );
  const cursorFile = path.join(dir, "cursor");
  const code = require("node:child_process").spawn(
    process.env.VSCODE_BIN ||
      "/Applications/Visual Studio Code.app/Contents/MacOS/Code",
    [
      "--user-data-dir=" + dir + "/profile",
      "--extensions-dir=" + dir + "/extensions",
      "--extensionDevelopmentPath=" + path.resolve("tests/editor"),
      "--skip-welcome",
      "--skip-release-notes",
      "--new-window",
      target,
    ],
    { env: { ...process.env, AURA_EDITOR_FIXTURE: dir }, stdio: "ignore" },
  );
  try {
    for (let n = 0; n < 180 && !fs.existsSync(cursorFile); n++)
      await new Promise((r) => setTimeout(r, 500));
    assert.ok(fs.existsSync(cursorFile), "Editor fixture not ready");
    const app = await _electron.launch({
      executablePath:
        process.env.APP ||
        process.cwd() + "/beta/AURA-darwin-arm64/AURA.app/Contents/MacOS/AURA",
      args: ["--user-data-dir=" + dir],
      timeout: 90000,
    });
    try {
      const w = await app.firstWindow();
      await w.waitForFunction(() => !!window.aura);
      for (let n = 0; n < 240; n++) {
        const state = await w.evaluate(() => window.aura("installation"));
        if (state.phase === "ready") break;
        if (n === 239 || state.phase === "error")
          throw Error(JSON.stringify(state));
        await w.waitForTimeout(500);
      }
      for (let i = 0; i < 120; i++) {
        if ((await w.evaluate(() => window.aura("status"))).online) break;
        await w.waitForTimeout(1000);
      }
      const cursor = () => JSON.parse(fs.readFileSync(cursorFile, "utf8"));
      console.log("before", cursor());
      const call = (name, a) =>
        w.evaluate(([n, a]) => window.aura(n, a), [name, a]);
      for (const [expected, line] of [
        ["Practice Target", 7],
        ["Second Target", 5],
        ["Practice Target", 7],
      ]) {
        assert.notEqual(cursor()[0], line);
        const r = await call("ask", {
          id: require("crypto").randomUUID(),
          q: "Repeat " + expected + " only.",
          share: true,
        });
        const label = r.options.find((x) => x === expected);
        console.log("OCR:", label);
        assert.ok(label);
        assert.ok(await call("choose", label));
        const showing = call("show");
        showing.catch(console.error);
        const overlay = await app.evaluate(async ({ BrowserWindow }) => {
          for (let i = 0; i < 600; i++) {
            const o = BrowserWindow.getAllWindows().find(
              (b) =>
                b.isVisible() && b.webContents.getURL().startsWith("data:"),
            );
            if (o)
              return [
                o.getBounds(),
                decodeURIComponent(o.webContents.getURL()).match(
                  /left:[^;]+;top:[^;]+/,
                )[0],
              ];
            await new Promise((r) => setTimeout(r, 75));
          }
        });
        console.log("overlay", overlay);
        assert.ok(overlay);
        await showing;
        await app.evaluate(({ dialog }) => {
          dialog.showMessageBox = async () => ({ response: 0 });
        });
        assert.equal(await call("click"), false);
        console.log("cancel blocked click");
        await app.evaluate(({ dialog }, expected) => {
          dialog.showMessageBox = async (_, opts) => ({
            response: opts.message.includes(expected) ? 1 : 0,
          });
        }, expected);
        assert.equal(label, expected);
        assert.ok(await call("click"));
        for (let n = 0; n < 100 && cursor()[0] !== line; n++)
          await w.waitForTimeout(100);
        console.log("after", cursor());
        assert.equal(cursor()[0], line);
        console.log("native click succeeded");
      }
    } finally {
      await app.close();
    }
  } finally {
    code.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
