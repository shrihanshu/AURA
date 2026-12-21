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
  const b = {
    text: "Open",
    x: 0.4,
    y: 0.2,
    w: 0.08,
    h: 0.02,
    width: 1440,
    height: 900,
    window: 43,
    pid: 8100,
    display: 1,
  };
  assert.equal(
    match(b, [
      { ...b, x: 0.5 },
      { ...b, text: "Delete" },
    ]),
    undefined,
  );
  assert.equal(match(b, [b]), b);
});

test("same text at same coordinates cannot cross a window, process or display", () => {
  const b = {
    text: "Save",
    x: 0.4,
    y: 0.3,
    w: 0.1,
    h: 0.03,
    width: 1440,
    height: 900,
    window: 34,
    pid: 1234,
    display: 2,
  };
  for (const field of ["width", "height", "window", "pid", "display"])
    assert.equal(match(b, [{ ...b, [field]: b[field] + 1 }]), undefined);
  assert.equal(match(b, [b, b]), undefined);
  assert.equal(match(b, [{ ...b, w: 0.15 }]), undefined);
  assert.equal(match(b, [{ ...b, x: 0.402 }]).x, 0.402);
});
