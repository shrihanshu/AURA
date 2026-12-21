const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { pipeline } = require("node:stream/promises");
const { Transform } = require("node:stream");
const bytes = (file) => (fs.existsSync(file) ? fs.statSync(file).size : 0);
async function check(file, item, signal) {
  if (bytes(file) !== item.size) return false;
  const hash = crypto.createHash("sha256");
  for await (const data of fs.createReadStream(file, { signal }))
    hash.update(data);
  return hash.digest("hex") === item.sha;
}
class Installer {
  constructor(dir, items = require("./models.json")) {
    this.dir = dir;
    this.items = items;
    fs.mkdirSync(path.join(dir, "whisper"), { recursive: true });
    this.state = {
      phase: "idle",
      total: items.reduce((n, i) => n + i.size, 0),
      done: 0,
      index: 0,
      error: "",
    };
    this.measure();
  }
  file(i) {
    return path.join(this.dir, i.file);
  }
  measure() {
    this.state.done = this.items.reduce(
      (n, i) =>
        n +
        Math.min(
          i.size,
          Math.max(bytes(this.file(i)), bytes(this.file(i) + ".part")),
        ),
      0,
    );
  }
  async init() {
    if (this.items.every((i) => bytes(this.file(i)) === i.size))
      await this.start(false);
    else if (this.state.done) this.state.phase = "paused";
  }
  pause() {
    this.controller?.abort();
  }
  async start(download = true) {
    if (this.controller || this.state.phase === "ready") return;
    this.controller = new AbortController();
    const { signal } = this.controller,
      s = this.state;
    s.error = "";
    try {
      const space = fs.statfsSync(this.dir);
      if (download && space.bavail * space.bsize < s.total - s.done + 128000000)
        throw Error(
          "Free up space on this Mac, then retry. Allow 2.7 GB for a new installation.",
        );
      for (const [index, item] of this.items.entries()) {
        s.index = index;
        s.phase = "checking";
        const file = this.file(item),
          part = file + ".part";
        if (await check(file, item, signal)) continue;
        fs.rmSync(file, { force: true });
        if (!download)
          throw Error(
            "A model needs repair. Download again to replace damaged files.",
          );
        if (bytes(part) > item.size) fs.unlinkSync(part);
        for (let attempt = 0; bytes(part) < item.size; attempt++) {
          signal.throwIfAborted();
          s.phase = "downloading";
          this.measure();
          try {
            let offset = bytes(part);
            const timeout = new AbortController();
            let timer;
            const tick = () => {
              clearTimeout(timer);
              timer = setTimeout(() => timeout.abort(), 45000);
            };
            tick();
            try {
              const combined = AbortSignal.any([signal, timeout.signal]);
              const response = await fetch(item.url, {
                headers: {
                  Range: "bytes=" + offset + "-",
                  "Accept-Encoding": "identity",
                },
                signal: combined,
              });
              if (response.status === 200) offset = 0;
              else if (
                response.status !== 206 ||
                !response.headers
                  .get("content-range")
                  ?.startsWith("bytes " + offset + "-")
              ) {
                await response.body?.cancel();
                throw Error(
                  "Unexpected download response (" + response.status + ").",
                );
              }
              if (!offset) fs.writeFileSync(part, "");
              this.measure();
              let position = offset;
              await pipeline(
                response.body,
                new Transform({
                  transform(chunk, enc, cb) {
                    tick();
                    position += chunk.length;
                    if (position > item.size)
                      return cb(Error("File larger than expected."));
                    s.done += chunk.length;
                    cb(null, chunk);
                  },
                }),
                fs.createWriteStream(part, { flags: "a" }),
                { signal: combined },
              );
              if (position !== item.size) throw Error("Download interrupted.");
            } finally {
              clearTimeout(timer);
            }
          } catch (e) {
            if (signal.aborted || attempt >= 2) throw e;
            await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
          }
        }
        s.phase = "checking";
        if (!(await check(part, item, signal))) {
          fs.rmSync(part, { force: true });
          throw Error(
            "Verification failed. The damaged file was discarded. Retry to download it again.",
          );
        }
        fs.renameSync(part, file);
      }
      s.phase = "ready";
    } catch (e) {
      s.phase = signal.aborted ? "paused" : "error";
      if (!signal.aborted)
        s.error = /^(Free up|A model|Verification)/.test(e.message)
          ? e.message
          : "Download stopped. Check your connection and disk space, then retry. Saved progress will be reused.";
    } finally {
      this.controller = null;
      this.measure();
    }
  }
}
module.exports = { Installer };
