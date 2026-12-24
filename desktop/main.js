"use strict";
const { app, BrowserWindow, Menu, Notification, nativeImage, session, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const rules = require("./rules");

// The installed app always opens the live site. Another address works only while developing.
const BASE = new URL((!app.isPackaged && process.env.PAPYRUS_URL) || "https://papyrus-sfax.vercel.app").origin;
const LOOK_EVERY = (!app.isPackaged && Number(process.env.PAPYRUS_LOOK_MS)) || 30_000;
const asset = (f) => path.join(__dirname, "assets", f);
const OFFLINE = path.join(__dirname, "offline.html");
const icon = nativeImage.createFromPath(asset("icon.png"));

let win = null, seen = null, alert = null, offline = false;

app.setAppUserModelId("tn.papyrus.dashboard"); // Windows ties alerts and the taskbar button to the installed app
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", show);
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(start);
}

function show() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
const outside = (url) => { void shell.openExternal(url).catch(() => {}); };
const pathOf = (url) => { try { return new URL(url).pathname; } catch { return "/"; } };

// ───────── window ─────────
const stateFile = () => path.join(app.getPath("userData"), "window.json");
function remembered() { try { return JSON.parse(fs.readFileSync(stateFile(), "utf8")); } catch { return {}; } }
const safe = { nodeIntegration: false, contextIsolation: true, sandbox: true, plugins: true }; // plugins: the built-in PDF viewer

function start() {
  const ses = session.defaultSession;
  // The camera reads barcodes at the counter. Nothing else is ever allowed.
  const may = (origin, p) => origin === BASE && ["media", "clipboard-sanitized-write", "fullscreen"].includes(p);
  ses.setPermissionRequestHandler((wc, p, done) => { let o = ""; try { o = new URL(wc.getURL()).origin; } catch { /* no page yet */ } done(may(o, p)); });
  ses.setPermissionCheckHandler((_, p, origin) => may(origin.replace(/\/$/, ""), p));

  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: "editMenu" },
    { label: "PAPYRUS", submenu: [
      { label: "Actualiser", accelerator: "CmdOrCtrl+R", click: (_, w) => (w === win && offline ? goHome() : w?.webContents.reload()) },
      { label: "Actualiser", accelerator: "F5", visible: false, acceleratorWorksWhenHidden: true, click: (_, w) => (w === win && offline ? goHome() : w?.webContents.reload()) },
      { label: "Imprimer", accelerator: "CmdOrCtrl+P", click: (_, w) => w?.webContents.print() },
      { label: "Retour", accelerator: "Alt+Left", click: (_, w) => w?.webContents.navigationHistory.goBack() },
      { type: "separator" },
      { role: "zoomIn", accelerator: "CmdOrCtrl+=" }, { role: "zoomIn", accelerator: "CmdOrCtrl+Plus", visible: false }, { role: "zoomOut" }, { role: "resetZoom" }, { role: "togglefullscreen" },
      { type: "separator" }, { role: "quit" },
    ] },
  ]));

  const old = remembered();
  win = new BrowserWindow({ width: 1360, height: 860, minWidth: 420, minHeight: 480, show: false, title: "PAPYRUS", icon, backgroundColor: "#14284B", autoHideMenuBar: true, webPreferences: safe });
  win.once("ready-to-show", () => { if (old.maximized !== false) win.maximize(); win.show(); });
  win.on("close", () => { try { fs.writeFileSync(stateFile(), JSON.stringify({ maximized: win.isMaximized(), lang: rules.locale(pathOf(win.webContents.getURL())) ?? old.lang })); } catch { /* only a convenience */ } });
  win.on("closed", () => { win = null; app.quit(); });
  win.on("focus", () => win.flashFrame(false));
  win.on("page-title-updated", (e) => e.preventDefault());

  const wc = win.webContents;
  guard(wc);
  // Links inside the site change the address without loading a page, so the address is checked after the fact too.
  const settle = (url) => { const u = new URL(url); if (u.origin !== BASE || rules.inside(u.pathname)) return; if (rules.shop(u.pathname)) outside(url); void load(rules.home(u.pathname)); };
  wc.on("did-navigate", (_, url) => { if (url.startsWith("http")) { offline = false; settle(url); void look(); } });
  wc.on("did-navigate-in-page", (_, url, main) => { if (main && url.startsWith("http")) settle(url); });
  wc.on("did-fail-load", (_, code, __, ___, main) => { if (main && code !== -3) { offline = true; void win?.loadFile(OFFLINE, { hash: lang() }); } }); // -3: replaced by another page or a download
  wc.on("render-process-gone", () => goHome());

  if (["fr", "ar", "en"].includes(old.lang)) current = old.lang;
  goHome();
  setInterval(() => { if (offline) goHome(); else void look(); }, LOOK_EVERY).unref();
}
let current = "fr";
function lang() { const l = win && rules.locale(pathOf(win.webContents.getURL())); if (l) current = l; return current; }
function load(p) { return win?.loadURL(BASE + p).catch(() => {}); } // failures are shown by did-fail-load
function goHome() { void load(`/${lang()}/admin`); }

/** Applies the address rules to a window and to every window it opens. */
function guard(wc) {
  const go = (e, url) => {
    const r = rules.follow(url, BASE);
    if (r === "stay") return;
    e.preventDefault();
    if (r === "download") wc.downloadURL(url); else if (r === "outside") outside(url); else if (r === "home") { if (rules.shop(pathOf(url))) outside(url); if (wc === win?.webContents) void wc.loadURL(BASE + rules.home(pathOf(url))).catch(() => {}); }
  };
  wc.on("will-navigate", (e) => { if (e.isMainFrame) go(e, e.url); });
  wc.setWindowOpenHandler(({ url }) => {
    const r = rules.open(url, BASE);
    if (r === "outside") outside(url);
    if (r !== "window") return { action: "deny" };
    return { action: "allow", overrideBrowserWindowOptions: { width: 1000, height: 820, title: "PAPYRUS", icon, backgroundColor: "#ffffff", autoHideMenuBar: true, webPreferences: safe } };
  });
  wc.on("did-create-window", (w) => { guard(w.webContents); w.maximize(); });
}

// ───────── new orders ─────────
// Runs in the dashboard page itself, so it uses the same sign-in and never competes with it for a fresh one.
const READ = (l) => `(async () => {
  const r = await fetch("/${l}/admin", { cache: "no-store" });
  if (!r.ok || !/\\/admin$/.test(new URL(r.url).pathname)) return null;
  const d = new DOMParser().parseFromString(await r.text(), "text/html");
  return [...d.querySelectorAll("main li")].flatMap((li) => {
    const id = li.querySelector('a[href*="/admin/orders/"]')?.getAttribute("href").split("/").pop();
    return id ? [{ id, name: li.querySelector("h2")?.textContent.trim() ?? "" }] : [];
  });
})()`;
let looking = false;
async function look() {
  if (looking || offline || !win || !rules.inside(pathOf(win.webContents.getURL()))) return;
  looking = true;
  try {
    const l = lang(), now = await win.webContents.executeJavaScript(READ(l));
    if (!win) return;
    if (!now) { seen = null; win.setOverlayIcon(null, ""); return; } // signed out
    const fresh = rules.arrivals(seen, now), w = rules.words[l];
    seen = new Set([...(seen ?? []), ...now.map((o) => o.id)]);
    win.setOverlayIcon(now.length ? nativeImage.createFromPath(asset("dot.png")) : null, now.length ? w.waiting : "");
    if (fresh.length) announce(l, fresh, w);
  } catch { /* the page changed or the network blinked; the next look tries again */ } finally { looking = false; }
}
function announce(l, fresh, w) {
  const one = fresh.length === 1;
  if (process.env.PAPYRUS_LOG && !app.isPackaged) console.log("ALERT", one ? w.one : w.many(fresh.length), fresh.map((o) => o.name).join(", "));
  if (!win.isFocused()) win.flashFrame(true);
  alert = new Notification({ title: one ? w.one : w.many(fresh.length), body: fresh.map((o) => o.name).join("\n"), icon }); // kept in a variable so its click still works later
  alert.on("click", () => { show(); void load(one ? `/${l}/admin/orders/${fresh[0].id}` : `/${l}/admin`); });
  alert.show();
}
