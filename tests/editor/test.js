const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
exports.activate = async () => {
  const dir = process.env.AURA_EDITOR_FIXTURE;
  if (!dir) return;
  const doc = await vscode.workspace.openTextDocument(
    vscode.Uri.file(path.join(dir, "test.txt")),
  );
  const editor = await vscode.window.showTextDocument(doc);
  const report = () => {
    const point = editor.selection.active;
    fs.writeFileSync(
      path.join(dir, "cursor.tmp"),
      JSON.stringify([point.line + 1, point.character]),
    );
    fs.renameSync(path.join(dir, "cursor.tmp"), path.join(dir, "cursor"));
  };
  vscode.window.onDidChangeTextEditorSelection(report);
  report();
};
