const fs = require("fs");
async function build() {
  const { packager } = await import("@electron/packager");
  const dir = fs.mkdtempSync("/tmp/aura-package-");
  for (const name of ["main.cjs", "core.cjs", "installer.cjs","models.json", "dist", "preload.cjs"])
    fs.cpSync(name, dir + "/" + name, { recursive: true });
  const { name, version, main } = require("./package.json");
  fs.writeFileSync(
    dir + "/package.json",
    JSON.stringify({ name, version, main }),
  );
  await packager({
    dir,
    name: "AURA",
    platform: "darwin",
    arch: "arm64",
    out: "beta",
    appBundleId: "studio.aura.desktop",
    electronVersion: require("electron/package.json").version,
    overwrite: true,
    prune: false,
    extraResource: ["vision"],
    icon: "aura.icns",
    extendInfo: { LSMinimumSystemVersion:"27.2",
      NSMicrophoneUsageDescription:
        "Transcribe your spoken questions on this Mac.",
    },
  });
  require("node:child_process").execFileSync("bash", ["seal.sh"], {
    stdio: "inherit",
  });
}
build().catch((e) => {
  console.error(e);
  process.exit(1);
});
