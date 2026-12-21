const { _electron } = require("playwright");
(async () => {
  const app = await _electron.launch({
    args: [
      ".",
      "--user-data-dir=" + require("fs").mkdtempSync("/tmp/aura-view-"),
    ],
  });
  try {
    const w = await app.firstWindow();
    await w.waitForTimeout(1200);
    for (const [width, height, n] of [
      [390, 844, "mobile"],
      [768, 960, "tablet"],
      [1250, 800, "wide"],
    ]) {
      await app.evaluate(
        ({ BrowserWindow }, [x, y]) =>
          BrowserWindow.getAllWindows()[0].setContentSize(x, y),
        [width, height],
      );
      await w.waitForTimeout(450);
      await w.screenshot({ path: "/tmp/aura-" + n + ".png" });
      await w.evaluate(() => scrollTo(0, innerHeight));
      await w.waitForTimeout(500);
      await w.screenshot({ path: "/tmp/aura-" + n + "2.png" });
      await w.evaluate(() => scrollTo(0, 0));
    }
  } finally {
    await app.close();
  }
})();
