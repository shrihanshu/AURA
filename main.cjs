const {
  app,
  BrowserWindow,
  ipcMain,
  screen,
  systemPreferences,
  dialog,
  session,
} = require("electron");
const { spawn, execFile } = require("node:child_process");
const path = require("node:path"),
  fs = require("node:fs");
const { history, redact, match, guide } = require("./core.cjs");
const root = __dirname,
  base = app.isPackaged ? process.resourcesPath : root;
const native = path.join(base, "vision");
const runtime = path.join(base, ".bundle");
const { Installer } = require("./installer.cjs");
let installer, models;
async function setup(resume) {
  if (installer.controller || installer.state.phase === "ready") return;
  if (resume) await installer.start();
  else await installer.init();
  if (installer.state.phase === "ready" && !server) await startModel();
}
const model = "llama3.2";
const key = require("crypto").randomBytes(32).toString("hex");
let url;
async function startModel() {
  const listener = require("net").createServer();
  await new Promise((resolve, reject) =>
    listener.once("error", reject).listen(0, "127.0.0.1", resolve),
  );
  const { port } = listener.address();
  await new Promise((resolve) => listener.close(resolve));
  url = "http://127.0.0.1:" + port;
  server = spawn(
    path.join(runtime, "llama-server"),
    [
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
      "--no-webui",
      "-m",
      path.join(models, "model.gguf"),
      "-c",
      "8192",
      "-np",
      "1",
      "--alias",
      model,
    ],
    {
      env: {
        HOME: app.getPath("home"),
        PATH: "/usr/bin:/bin",
        LLAMA_API_KEY: key,
      },
      stdio: "ignore",
    },
  );
  server.on("error", () => {});
}
async function ready() {
  if (!server?.pid || server.exitCode !== null) return false;
  return fetch(url + "/v1/models", {
    headers: { Authorization: "Bearer " + key },
    signal: AbortSignal.timeout(1800),
  })
    .then((r) => r.ok)
    .catch(() => false);
}
let locked = false;
let choices = [],
  win,
  db,
  server,
  target,
  overlay;
const delay = (t) => new Promise((r) => setTimeout(r, t));
function run(file, args, input, msg) {
  return new Promise((resolve, reject) => {
    const p = execFile(
      file,
      args,
      { timeout: file === native ? 30000 : 360000, maxBuffer: 4000000 },
      (err, out) => (err ? reject(Error(msg)) : resolve(out.trim())),
    );
    p.stdin.on("error", () => {});
    p.stdin.end(input);
  });
}
async function capture(restore = true) {
  if (systemPreferences.getMediaAccessStatus("screen") === "denied")
    throw Error(
      "Enable Screen & System Audio Recording for AURA in System Settings, then restart.",
    );
  const d = screen.getPrimaryDisplay();
  win.hide();
  try {
    const unavailable =
      "No screen image received. Wake the main display and check Screen Recording access for AURA.";
    for (const wait of [350, 600, 1000]) {
      await delay(wait);
      const current = screen.getPrimaryDisplay();
      if (
        current.id !== d.id ||
        current.bounds.width !== d.bounds.width ||
        current.bounds.height !== d.bounds.height
      )
        throw Error("Display changed. Ask again on your main screen.");
      const snapshot = await run(native, ["capture"], null, unavailable).catch(
        () => null,
      );
      if (!snapshot) {
        if (wait === 1000) throw Error(unavailable);
        continue;
      }
      const boxes = JSON.parse(snapshot);
      if (boxes.length)
        return boxes.map((b) => ({ ...b, text: redact(b.text) }));
    }
    throw Error(
      "No stable text found. Keep the target window visible on the primary display and retry.",
    );
  } finally {
    if (restore) win.show();
  }
}
async function action(click) {
  const b = target;
  if (!b || Date.now() > b.expires)
    throw Error("Guidance expired. Ask again with screen sharing on.");
  if (click) {
    if (!systemPreferences.isTrustedAccessibilityClient(true))
      throw Error("Enable Accessibility for AURA in System Settings to click.");
    const { response } = await dialog.showMessageBox(win, {
      type: "warning",
      buttons: ["Cancel", "Click once"],
      defaultId: 0,
      cancelId: 0,
      message: "Click “" + b.text + "” on your main display?",
      detail:
        "Only approve if you verified the highlighted control and its effect.",
    });
    if (!response) return false;
  }
  try {
    const fresh = await capture(false);
    const verified = match(b, fresh);
    if (
      !verified ||
      fresh.filter((c) => c.text === b.text).length !== 1 ||
      Date.now() > b.expires
    )
      throw Error("The screen changed. Ask again for a fresh target.");
    const d = screen.getPrimaryDisplay().bounds;

    if (click) {
      target = null;
      choices = [];
      await run(
        native,
        [
          "click",
          ...[
            verified.x,
            verified.y,
            verified.display,
            verified.width,
            verified.height,
            verified.window,
            verified.pid,
          ].map(String),
        ],
        null,
        "Click blocked. Recheck the window and Accessibility permission.",
      );
      await delay(1200);
    } else {
      overlay = new BrowserWindow({
        ...d,
        transparent: true,
        frame: false,
        focusable: false,
        alwaysOnTop: true,
        enableLargerThanScreen: true,
        show: false,
      });
      overlay.setIgnoreMouseEvents(true);
      overlay.setAlwaysOnTop(true, "screen-saver");
      const bounds = overlay.getContentBounds();
      await overlay.loadURL(
        "data:text/html," +
          encodeURIComponent(
            '<div style="position:absolute;left:' +
              ((b.x * d.width + d.x - bounds.x) * 100) / bounds.width +
              "%;top:" +
              ((b.y * d.height + d.y - bounds.y) * 100) / bounds.height +
              "%;width:" +
              (b.w * d.width * 100) / bounds.width +
              "%;height:" +
              (b.h * d.height * 100) / bounds.height +
              '%;transform:translate(-50%,-50%);padding:7px;border:4px solid coral;border-radius:8px;box-shadow:0 0 0 300vw #130d2544"></div>',
          ),
      );
      overlay.showInactive();
      await delay(3200);
    }
  } finally {
    overlay?.destroy();
    overlay = null;
    win.show();
  }
  return true;
}
async function handle(name, a) {
  if (name === "list") return db.list();
  if (name === "remove") {
    target = null;
    db.remove(a);
    return db.list();
  }
  if (name === "status")
    return {
      model,
      online: await ready(),
      starting: !!server?.pid && server.exitCode === null,
    };
  if (name === "listen") {
    if (!(a instanceof Uint8Array) || a.length > 8000000)
      throw Error("Recording too large.");
    return run(
      path.join(runtime, "listen/listen"),
      [path.join(models, "whisper")],
      a,
      "Voice unavailable. Check the local Whisper installation.",
    );
  }
  if (name === "choose") {
    target = choices.find((b) => b.text === a);
    return !!target;
  }
  if (name === "show" || name === "click") return action(name === "click");
  if (
    name !== "ask" ||
    typeof a.q !== "string" ||
    !a.q.trim() ||
    a.q.length > 2000 ||
    !/^[-a-f0-9]{36}$/.test(a.id)
  )
    throw Error("Enter a question up to 2,000 characters.");
  target = null;
  choices = [];
  const boxes = a.share ? await capture() : [];
  const rows = db.list();
  for (let i = 0; i < 100 && !(await ready()); i++) {
    if (!server?.pid || server.exitCode !== null || i === 99)
      throw Error(
        "Local model could not load. Close other applications and relaunch AURA.",
      );
    await delay(750);
  }
  const result = await guide(
    { url, key },
    model,
    redact(a.q),
    rows.filter((r) => r.session === a.id),
    boxes,
    a.teach,
    a.memory
      ? rows
          .filter((r) => r.session !== a.id)
          .slice(-3)
          .map((r) => r.q.slice(0, 200))
          .join(" / ")
      : "",
  );
  const expires = Date.now() + 120000;
  choices = boxes
    .filter(
      (b) =>
        !b.text.includes("[hidden]") &&
        boxes.filter((c) => c.text === b.text).length === 1,
    )
    .map((b) => ({ ...b, expires }));
  target = choices.find((b) => b.text === result.target?.text);
  db.add(a.id, redact(a.q), redact(result.answer));
  return {
    rows: db.list(),
    label: target?.text,
    options: choices.map((b) => b.text),
  };
}
app.setName("AURA");
if (!app.requestSingleInstanceLock()) app.quit();
else
  app.whenReady().then(async () => {
    app.on("second-instance", () => win?.show());
    models = path.join(app.getPath("userData"), "models");
    installer = new Installer(models);
    setup(false).catch(console.error);
    db = history(path.join(app.getPath("userData"), "aura.sqlite"));
    win = new BrowserWindow({
      width: 1290,
      height: 840,
      minWidth: 360,
      minHeight: 580,
      title: "AURA",
      backgroundColor: "#e4e2dd",
      webPreferences: {
        preload: path.join(root, "preload.cjs"),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    session.defaultSession.setPermissionRequestHandler((wc, p, cb, details) =>
      cb(
        wc === win.webContents &&
          p === "media" &&
          details.mediaTypes?.every((t) => t === "audio"),
      ),
    );
    ipcMain.handle("aura", async (e, n, a) => {
      if (e.senderFrame !== win.webContents.mainFrame)
        throw Error("Unauthorized");
      if (n === "installation") return installer.state;
      if (n === "install") {
        setup(true).catch(console.error);
        return installer.state;
      }
      if (n === "pause") {
        installer.pause();
        return installer.state;
      }
      if (n === "permissions")
        return [
          systemPreferences.getMediaAccessStatus("screen"),
          systemPreferences.getMediaAccessStatus("microphone"),
          systemPreferences.isTrustedAccessibilityClient(false)
            ? "granted"
            : "not-determined",
        ];
      if (n === "license")
        return require("electron").shell.openPath(
          path.join(
            runtime,
            a === "policy" ? "Llama-Policy.txt" : "Llama-License.txt",
          ),
        );
      if (installer.state.phase !== "ready")
        throw Error("Complete model setup first.");
      if (n === "status" || n === "list" || n === "listen") return handle(n, a);
      if (locked) throw Error("Finish the current operation first.");
      locked = true;
      try {
        return await handle(n, a);
      } finally {
        locked = false;
      }
    });
    await win.loadFile(path.join(root, "dist/index.html"));
  });
app.on("window-all-closed", () => app.quit());
app.on("before-quit", () => {
  installer?.pause();
  server?.kill();
});
