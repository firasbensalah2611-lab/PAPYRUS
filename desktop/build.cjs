// Makes dist/PAPYRUS-Setup.exe on Windows, Linux or macOS.
// Away from Windows, electron-builder normally runs Wine once, only to obtain the uninstaller. It also has
// a reader that takes the uninstaller straight from the file, used on recent Macs. This picks that reader.
if (process.platform !== "win32") require("app-builder-lib/out/util/macosVersion").isMacOsCatalina = () => true;
const { build, Platform, Arch } = require("electron-builder");
build({ targets: Platform.WINDOWS.createTarget("nsis", Arch.x64), publish: "never" }).then((f) => console.log(f.join("\n")), (e) => { console.error(e); process.exit(1); });
