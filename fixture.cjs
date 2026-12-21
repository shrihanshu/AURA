// Tests only. Use a separate copy so a test cannot mutate a real profile.
const fs = require("node:fs"),
  path = require("node:path");
module.exports = function seedProfile(dir) {
  const source = process.env.AURA_TEST_MODELS || path.resolve(".bundle");
  fs.mkdirSync(path.join(dir, "models", "whisper"), { recursive: true });
  for (const { file } of require("./models.json")) {
    fs.copyFileSync(
      path.join(source, file),
      path.join(dir, "models", file),
      fs.constants.COPYFILE_FICLONE,
    );
  }
};
