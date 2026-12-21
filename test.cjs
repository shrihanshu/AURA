const test = require("node:test"),
  assert = require("node:assert/strict");
const { history, match, redact } = require("./core.cjs");
test("history isolation and deletion", () => {
  const h = history(":memory:");
  h.add("a", "first", "answer");
  h.add("b", "second", "reply");
  h.remove("a");
  assert.deepEqual(
    h.list().map((r) => r.q),
    ["second"],
  );
});
test("mask common secrets", () =>
  assert.equal(redact("a@b.com password: test"), "[hidden] [hidden]"));
test("reject moved or renamed labels", () => {
  const b = { text: "Open", x: 0.4, y: 0.2 };
  assert.equal(
    match(b, [
      { ...b, x: 0.5 },
      { ...b, text: "Delete" },
    ]),
    undefined,
  );
  assert.equal(match(b, [b]), b);
});
