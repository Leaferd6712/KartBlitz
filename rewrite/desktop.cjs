const { app, BrowserWindow, session } = require("electron");
const path = require("node:path");
app.setName("KartBlitz 3D Preview");
app.setPath(
  "userData",
  path.join(app.getPath("appData"), "KartBlitz3D-Preview"),
);
app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler(
    (_contents, _permission, answer) => answer(false),
  );
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    backgroundColor: "#09121d",
    autoHideMenuBar: true,
    show: !process.argv.includes("--smoke"),
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win
    .loadFile(path.join(__dirname, "dist", "index.html"))
    .then(async () => {
      if (process.argv.includes("--smoke")) {
        const loaded = await win.webContents.executeJavaScript(
          "!!document.querySelector('article button') && !!document.querySelector('canvas').getContext('webgl2')",
        );
        app.exit(loaded ? 0 : 1);
      }
    })
    .catch(() => app.exit(1));
});
app.on("window-all-closed", () => app.quit());
