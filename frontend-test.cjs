// Run after npm run build. Requires Chrome or Playwright Chromium.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function check() {
  const { preview } = await import("vite");
  const server = await preview({
    base: "./",
    preview: { host: "127.0.0.1", port: 4183 },
  });
  let browser;
  try {
    browser = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || "chrome",
    });
    for (const [width, height, reducedMotion = "no-preference"] of [
      [1360, 840],
      [768, 960],
      [390, 844],
      [320, 640],
      [844, 390],
      [960, 720, "reduce"],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        reducedMotion,
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      await page.goto(server.resolvedUrls.local[0]);
      await page.locator("h1").waitFor();
      const { version } = require("./package.json");
      const download = `https://github.com/shrihanshu/AURA/releases/download/v${version}/AURA-${version}-macOS-arm64.zip`;
      const links = page.getByRole("link", {
        name: "Get for Mac",
        exact: true,
      });
      assert.equal(await links.count(), 3);
      for (const link of await links.all())
        assert.equal(await link.getAttribute("href"), download);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (width < 760) {
        await page.locator(".toggle").click();
        await page.keyboard.press("Escape");
        assert(!(await page.locator("nav").isVisible()));
      }
      await page.getByText("See it in action").click();
      for (const frame of ["answer", "highlight", "approve", "dark"]) {
        await page
          .locator("dialog ." + frame + " img")
          .evaluate((img) => img.decode());
        await page.keyboard.press("ArrowRight");
      }
      await page.keyboard.press("Escape");
      if (width < 760) await page.locator(".toggle").click();
      await page.locator("nav a").first().click();
      await page.waitForFunction(
        () =>
          Math.abs(
            document.querySelector("#tour").getBoundingClientRect().top,
          ) < 85,
      );
      await page.locator(".rail button").nth(1).click();
      await page.locator(".screen .highlight").waitFor({ timeout: 5000 });
      for (const button of await page.locator(".feature button").all()) {
        await button.click();
        assert.equal(await button.getAttribute("aria-expanded"), "true");
        await page.locator(".lens img").evaluate((img) => img.decode());
      }
      assert.deepEqual(errors, []);
      console.log("Passed", width, height, reducedMotion);
      await page.close();
    }
  } finally {
    await browser?.close();
    server.httpServer.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
