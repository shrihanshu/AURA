const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("aura", (name, arg) =>
  ipcRenderer.invoke("aura", name, arg),
);
