const { _electron } = require("playwright"),
  fs = require("fs"),
  assert = require("node:assert/strict");
(async () => {
  const dir = fs.mkdtempSync("/tmp/aura-live-");
  require("./fixture.cjs")(dir);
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
    console.log(
      await app.evaluate(
        async ({ BrowserWindow, screen, systemPreferences: s }) => {
          const d = screen.getPrimaryDisplay().bounds;
          const t = new BrowserWindow({
            ...d,
            frame: false,
            alwaysOnTop: true,
            backgroundColor: "#ffffff",
          });
          await t.loadURL(
            "data:text/html," +
              encodeURIComponent(
                '<body style="display:grid;place-items:center;margin:0;height:100vh"><button style="font:44px Arial;padding:30px;background:white" onclick="this.textContent=\'Success\'">Practice Target</button>',
              ),
          );
          global.testWindow = t;
          t.setAlwaysOnTop(true, "floating");
          t.show();
          t.focus();
          await t.webContents.executeJavaScript(
            "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))",
          );
          await new Promise((r) => setTimeout(r, 2200));
          return [
            d,
            t.getBounds(),
            s.getMediaAccessStatus("screen"),
            s.isTrustedAccessibilityClient(false),
          ];
        },
      ),
    );
    const call = (name, a) =>
      w.evaluate(([n, a]) => window.aura(n, a), [name, a]);
    const r = await call("ask", {
      id: require("crypto").randomUUID(),
      q: "What does Practice Target say? Answer in two words.",
      share: true,
    });
    const label = r.options.find((x) => /practice/i.test(x));
    console.log("OCR:", label);
    assert.ok(label);
    assert.ok(await call("choose", label));
    console.log("labels", r.options.length);
    const showing = call("show");
    showing.catch(console.error);
    await app.evaluate(async ({ BrowserWindow }) => {
      for (let i = 0; i < 300; i++) {
        if (
          BrowserWindow.getAllWindows().some(
            (b) =>
              b !== global.testWindow &&
              b.isVisible() &&
              b.webContents.getURL().startsWith("data:"),
          )
        )
          return;
        await new Promise((r) => setTimeout(r, 100));
      }
      throw Error("No live overlay appeared");
    });
    console.log(
      "overlay",
      await app.evaluate(async ({ BrowserWindow }) => {
        const o = BrowserWindow.getAllWindows().find(
          (b) => b !== global.testWindow && b.isVisible(),
        );
        if (!o) throw Error("Overlay disappeared");
        return [
          o.getBounds(),
          decodeURIComponent(o.webContents.getURL()).match(
            /left:[^;]+;top:[^;]+/,
          )[0],
        ];
      }),
    );
    await showing;
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 0 });
    });
    assert.equal(await call("click"), false);
    console.log("cancel blocked click");
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async (_, opts) => ({
        response: opts.message.includes("Practice Target") ? 1 : 0,
      });
    });
    await app.evaluate(() =>
      global.testWindow.webContents.executeJavaScript(
        'document.querySelector("button").style.transform="translateX(160px)"',
      ),
    );
    await assert.rejects(call("click"), /screen changed/);
    console.log("moved target blocked");
    await app.evaluate(() =>
      global.testWindow.webContents.executeJavaScript(
        'document.querySelector("button").style.transform="none"',
      ),
    );
    assert.ok(await call("click"));
    assert.equal(
      await app.evaluate(() =>
        global.testWindow.webContents.executeJavaScript(
          'document.querySelector("button").textContent',
        ),
      ),
      "Success",
    );
    console.log("native click succeeded");
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
