const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http"),
  crypto = require("node:crypto"),
  os = require("node:os");
const { Installer } = require("./installer.cjs");
async function fixture(t, { range = true, corrupt = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aura-unit-")),
    content = Buffer.from("verified model"),
    ranges = [];
  const server = http.createServer((req, res) => {
    const offset = Number(req.headers.range.slice(6, -1));
    ranges.push(offset);
    if (range)
      res.writeHead(206, {
        "Content-Range":
          "bytes " + offset + "-" + (content.length - 1) + "/" + content.length,
      });
    res.end(
      (corrupt ? Buffer.alloc(content.length) : content).subarray(
        range ? offset : 0,
      ),
    );
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const items = [
    {
      file: "model",
      size: content.length,
      sha: crypto.createHash("sha256").update(content).digest("hex"),
      url: "http://127.0.0.1:" + server.address().port,
    },
  ];
  return {
    installer: new Installer(dir, items),
    content,
    ranges,
    file: path.join(dir, "model"),
  };
}
for (const range of [true, false])
  test(
    range
      ? "resumes exactly at saved byte"
      : "full response replaces partial download safely",
    async (t) => {
      const {
        installer: i,
        file,
        content,
        ranges,
      } = await fixture(t, { range });
      fs.writeFileSync(file + ".part", content.subarray(0, 5));
      i.measure();
      await i.init();
      assert.equal(i.state.phase, "paused");
      await i.start();
      assert.equal(i.state.phase, "ready");
      assert.deepEqual(ranges, [5]);
      assert.deepEqual(fs.readFileSync(file), content);
      await i.init();
      assert.deepEqual(ranges, [5]);
    },
  );
test("invalid bytes never become usable", async (t) => {
  const { installer: i, file } = await fixture(t, { corrupt: true });
  await i.start();
  assert.equal(i.state.phase, "error");
  assert.ok(!fs.existsSync(file) && !fs.existsSync(file + ".part"));
});
test("detects same-size corruption and repairs only after consent", async (t) => {
  const { installer: i, file, content, ranges } = await fixture(t);
  fs.writeFileSync(file, Buffer.alloc(content.length));
  await i.init();
  assert.equal(i.state.phase, "error");
  assert.equal(ranges.length, 0);
  await i.start();
  assert.equal(i.state.phase, "ready");
});
test("pause leaves no unverified final file, then retry succeeds", async (t) => {
  const { installer: i, file } = await fixture(t);
  const task = i.start();
  i.pause();
  await task;
  assert.equal(i.state.phase, "paused");
  assert.equal(fs.existsSync(file), false);
  await i.start();
  assert.equal(i.state.phase, "ready");
});
