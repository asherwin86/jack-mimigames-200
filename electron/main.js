import { app, BrowserWindow, dialog, ipcMain, powerMonitor, safeStorage, session, shell } from 'electron';
import { spawn, execFile } from 'node:child_process';
import crypto from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import electronUpdater from 'electron-updater';   // CommonJS package: no named exports under ESM

const { autoUpdater } = electronUpdater;
const { createOtherApp } = createRequire(import.meta.url)('./otherApp.cjs');   // CommonJS, shared with 51 Mimi Games
const { createHostConfig } = createRequire(import.meta.url)('./hostConfig.cjs');
const { createTailscale, PVP_PUBLIC_PORT } = createRequire(import.meta.url)('./tailscale.cjs');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPDATE_CHECK_EVERY_MS = 4 * 60 * 60 * 1000;

// Only one arcade is open at a time: 100 and 200 Mimi Games share a data folder, and so this lock, and 1000 Mimi Games asks for it
// too. If one is open already, that window comes forward and this launch ends here. exit, not quit: quitting this early would still
// start the window and the host server on the way out, and leave that server running with nothing to close it.
const onlyArcade = app.requestSingleInstanceLock();
if (!onlyArcade) app.exit(0);

// Windows needs this to show notifications (bug reports) under the app's own name.
app.setAppUserModelId('au.com.feesynergy.mimigames200');

// A source run (npm run electron) may keep its data in another folder, for testing. A packaged app never does.
if (!app.isPackaged && process.env.MIMI_USER_DATA_DIR) app.setPath('userData', process.env.MIMI_USER_DATA_DIR);

let win = null;

/** The Windows-only "Switch to 51 Mimi Games" button: pick that app's .exe once, then it starts it and closes this app. */
function setUpOtherApp() {
  // A source run (npm run electron) may pretend to be another platform, for testing. A packaged app never does.
  const platform = (!app.isPackaged && process.env.MIMI_TEST_PLATFORM) || process.platform;
  const otherApp = createOtherApp({
    otherName: '51 Mimi Games', exeName: '51 Mimi Games.exe',
    userDataDir: app.getPath('userData'), selfExe: process.execPath, platform, fs, spawn,
    localAppData: process.env.LOCALAPPDATA,
    showOpenDialog: (o) => dialog.showOpenDialog(win ?? undefined, o),
    quit: () => app.quit(),
  });
  const fromOurWindow = (e) => !!win && e.sender === win.webContents;
  ipcMain.on('other-app:info', (e) => { e.returnValue = fromOurWindow(e) ? otherApp.info() : { supported: false, name: '' }; });
  ipcMain.handle('other-app:status', (e) => (fromOurWindow(e) ? otherApp.status() : null));
  ipcMain.handle('other-app:choose', (e) => (fromOurWindow(e) ? otherApp.choose() : { ok: false }));
  ipcMain.handle('other-app:launch', (e) => (fromOurWindow(e) ? otherApp.launch() : { ok: false }));
}

/* This computer as a server.
 *
 * The app runs the same account/multiplayer server as the website (hub-server/server.js) as a child process, and
 * tells it to also serve the built game, so a phone on the same Wi-Fi can open http://<this-pc>:<port>/ and play with
 * accounts that live here. It also announces itself to the website's server so a visitor on the same network is
 * offered a link. The window itself still loads dist/ straight off disk: moving it to http://localhost would change
 * its origin, and every save and sign-in lives in localStorage under the old one.
 *
 * Port 1964, not 1764 (and not 1864, which 100 Mimi Games uses): 51 Mimi Games hosts on 1764, and the two apps can be open together. */
const HOST_PORT = Number(process.env.MIMI_HOST_PORT) || 1964;
/* The Blockcraft PvP arena runs here too, on its own port (7443 is the port it has always used when self-hosted). */
const PVP_PORT = Number(process.env.MIMI_PVP_PORT) || 7443;
let hubProcess = null;
let pvpProcess = null;
let hostConfig = null;   // created once the app is ready (it needs the data folder)
let tailscale = null;
// A secret only this app knows, sent with every control call to the account server (see hostControlAllowed in hub-server/server.js).
const CONTROL_TOKEN = crypto.randomBytes(24).toString('hex');

const unpacked = (p) => p.replace(`app.asar${path.sep}`, `app.asar.unpacked${path.sep}`);   // packed, server files sit next to the archive (asarUnpack in package.json) so a plain Node child can read them

function startHub() {
  const script = unpacked(path.join(__dirname, '../hub-server/server.js'));
  const dist = unpacked(path.join(__dirname, '../dist'));
  if (!fs.existsSync(script) || !fs.existsSync(dist)) { console.error('[host] server files are missing; hosting is off'); return; }
  hubProcess = spawn(process.execPath, [script], {
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PORT: String(HOST_PORT),
      MIMI_DATA_DIR: app.getPath('userData'),
      MIMI_HOST_MODE: '1',
      HUB_STATIC_DIR: dist,
      MIMI_PVP_PORT: String(PVP_PORT),   // pages served from here learn where the arena is
      MIMI_PVP_TLS_PORT: String(PVP_PUBLIC_PORT),   // ...and where it is when the page came through the https tunnel
      MIMI_HOST_CONTROL_TOKEN: CONTROL_TOKEN,
      ...hostConfig.hubEnv(),            // the saved account storage, so the accounts the website's server has are the accounts here
    },
    stdio: 'inherit',
    windowsHide: true,
  });
  hubProcess.on('exit', (code) => {
    hubProcess = null;
    // 98 = the port was taken, most likely by a second copy of this app; the first one is already hosting.
    if (code !== 0) console.error(`[host] server exited with code ${code}`);
  });
}

/** Stops the account server and starts it again (after the storage settings change). */
function restartHub() {
  const again = () => startHub();
  if (!hubProcess) { again(); return; }
  const old = hubProcess;
  old.once('exit', () => setTimeout(again, 400));
  try { old.kill(); } catch { again(); }
}

function startPvp() {
  if (pvpProcess) return;
  // The bundle is made at build time (scripts/bundle-pvp.mjs); from a plain source checkout the server file itself works too.
  const script = [path.join(__dirname, '../hub-server/blockcraft-server.bundle.mjs'), path.join(__dirname, '../server/blockcraft-server.mjs')]
    .map(unpacked).find((f) => fs.existsSync(f));
  if (!script) { console.error('[host] the PvP server file is missing; it stays off'); return; }
  pvpProcess = spawn(process.execPath, [script, '--pvp'], {
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PORT: String(PVP_PORT),
      DATA_FILE: path.join(app.getPath('userData'), 'blockcraft-pvp-world.json'),   // the arena's world survives restarts
    },
    stdio: 'inherit',
    windowsHide: true,
  });
  pvpProcess.on('exit', (code) => {
    pvpProcess = null;
    if (code !== 0) console.error(`[host] PvP server exited with code ${code}`);   // 98 or EADDRINUSE: another copy already runs it
  });
}

function stopPvp() { try { pvpProcess?.kill(); } catch { /* already gone */ } pvpProcess = null; }

/** Asks the local server (from here, so the page never needs permission to call it). Resolves { ok:false } if it is not up. */
function hostRequest(urlPath, body, port = HOST_PORT) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({
      host: '127.0.0.1', port, path: urlPath, method: data ? 'POST' : 'GET', timeout: 4000,
      headers: { 'x-mimi-host-control': CONTROL_TOKEN, ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}) },
    }, (res) => {
      let text = '';
      res.on('data', (c) => { text += c; });
      res.on('end', () => { try { resolve(JSON.parse(text)); } catch { resolve({ ok: false }); } });
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve({ ok: false }));
    if (data) req.write(data);
    req.end();
  });
}

/** The Host window's view of everything: the account server's own report plus the arena and the saved storage settings. */
async function hostInfo() {
  const hub = await hostRequest('/api/host/info');
  const pvpHealth = await hostRequest('/health', null, PVP_PORT);
  const st = hostConfig.publicStatus();
  return {
    ...hub,
    storage: { configured: st.configured, where: st.where, encrypted: st.encrypted },
    pvp: { on: st.pvp, running: pvpHealth.ok === true, port: PVP_PORT, players: Number(pvpHealth.players) || 0, maxPlayers: Number(pvpHealth.maxPlayers) || 0 },
  };
}

function setUpHost() {
  hostConfig = createHostConfig({ dir: app.getPath('userData'), fs, safeStorage });
  tailscale = createTailscale({
    hubPort: HOST_PORT, pvpPort: PVP_PORT, existsSync: fs.existsSync,
    run: (file, args) => new Promise((resolve) => execFile(file, args, { timeout: 20000, windowsHide: true }, (err, stdout, stderr) => resolve({ code: err ? (typeof err.code === 'number' ? err.code : -1) : 0, stdout: String(stdout || ''), stderr: String(stderr || '') }))),
  });
  startHub();
  if (hostConfig.pvpOn()) startPvp();
  const fromOurWindow = (e) => !!win && e.sender === win.webContents;
  ipcMain.handle('host:info', (e) => (fromOurWindow(e) ? hostInfo() : { ok: false }));
  ipcMain.handle('host:announce', (e, on) => (fromOurWindow(e) && typeof on === 'boolean' ? hostRequest('/api/host/announce', { on }) : { ok: false }));
  ipcMain.handle('host:sharing', (e, on) => (fromOurWindow(e) && typeof on === 'boolean' ? hostRequest('/api/host/sharing', { on }) : { ok: false }));
  ipcMain.handle('host:pvp', (e, on) => {
    if (!fromOurWindow(e) || typeof on !== 'boolean') return { ok: false };
    hostConfig.setPvp(on);
    if (on) startPvp(); else stopPvp();
    return { ok: true };
  });
  ipcMain.handle('host:outside-status', async (e) => {
    if (!fromOurWindow(e)) return { state: 'missing' };
    const st = await tailscale.status();
    return { ...st, urls: st.name ? tailscale.urls(st.name) : null };
  });
  ipcMain.handle('host:outside-on', (e) => (fromOurWindow(e) ? tailscale.enable() : { ok: false }));
  ipcMain.handle('host:outside-off', (e) => (fromOurWindow(e) ? tailscale.disable() : { ok: false }));
  ipcMain.handle('host:storage-save', (e, v) => {
    if (!fromOurWindow(e) || !v || typeof v !== 'object') return { ok: false, msg: 'Not allowed.' };
    const r = hostConfig.saveStorage(v);
    if (r.ok) restartHub();
    return r;
  });
  ipcMain.handle('host:storage-clear', (e) => {
    if (!fromOurWindow(e)) return { ok: false };
    hostConfig.clearStorage();
    restartHub();
    return { ok: true };
  });
  app.on('before-quit', () => { try { hubProcess?.kill(); } catch { /* already gone */ } stopPvp(); });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    backgroundColor: '#10131c',
    autoHideMenuBar: true,
    title: '200 Mimi Games',
    // Keep running at full speed when minimised or behind another window, so a
    // game hosted from this window keeps serving its players (a browser tab
    // would be throttled to a crawl in the background).
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false, preload: path.join(__dirname, 'preload.cjs') },
  });
  // The built app is a static bundle (base: './' in vite.config.js) so it
  // loads straight off disk — no server, no internet required to play.
  win.loadFile(path.join(__dirname, '../dist/index.html'));
  // Links out of the game (README, GitHub…) open in the real browser, not in
  // a second Electron window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.on('closed', () => { win = null; });
}

/** Silent background updates: the new version downloads while you play, then
 *  you're asked once whether to restart into it now. Ignoring the prompt is
 *  fine — it installs by itself the next time the app is closed. Skipped
 *  entirely when running from source (`npm run electron`), and any failure
 *  (offline, GitHub down) is logged and ignored so it can never get in the
 *  way of playing. */
function setUpAutoUpdate() {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('error', (e) => console.error('[updater]', e?.message || e));
  autoUpdater.on('update-downloaded', async (info) => {
    const { response } = await dialog.showMessageBox(win ?? undefined, {
      type: 'info',
      buttons: ['Restart now', 'Later'],
      defaultId: 0,
      cancelId: 1,
      title: 'Update ready',
      message: `200 Mimi Games ${info.version} is ready.`,
      detail: 'Restart to play the new version, or carry on — it will install when you next close the game.',
    });
    if (response === 0) autoUpdater.quitAndInstall();
  });
  const check = () => autoUpdater.checkForUpdates().catch((e) => console.error('[updater]', e?.message || e));
  check();
  setInterval(check, UPDATE_CHECK_EVERY_MS).unref();
}

app.on('second-instance', () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});


/**
 * The camera and the system idle state are only used for the menu's "Auto"
 * fade. Electron would hand them over silently, so ask first, the way a
 * browser does, and remember the answer if the person ticks the box.
 * Everything else (the microphone for voice search, etc.) is allowed as before.
 */
function setUpIdle() {
  let locked = false;
  powerMonitor.on('lock-screen', () => { locked = true; });
  powerMonitor.on('unlock-screen', () => { locked = false; });
  powerMonitor.on('suspend', () => { locked = true; });
  powerMonitor.on('resume', () => { locked = false; });
  ipcMain.handle('system:idle', () => ({ seconds: powerMonitor.getSystemIdleTime(), locked }));
}

function setUpPermissions() {
  const file = path.join(app.getPath('userData'), 'permissions.json');
  const read = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } };
  const remember = (key, value) => { try { fs.writeFileSync(file, JSON.stringify({ ...read(), [key]: value })); } catch { /* not saved: asked again next time */ } };
  const keyFor = (permission, details) => {
    if (permission === 'idle-detection') return 'screen';
    if (permission === 'media' && (details?.mediaTypes?.includes('video') || details?.mediaType === 'video')) return 'camera';
    return null;
  };
  const asked = new Map();   // one question at a time per kind
  session.defaultSession.setPermissionCheckHandler((_wc, permission, _origin, details) => {
    const key = keyFor(permission, details);
    return key ? read()[key] === true : true;
  });
  session.defaultSession.setPermissionRequestHandler(async (_wc, permission, callback, details) => {
    const key = keyFor(permission, details);
    if (!key) { callback(true); return; }
    const saved = read()[key];
    if (saved !== undefined) { callback(saved === true); return; }
    if (!asked.has(key)) {
      asked.set(key, dialog.showMessageBox(win ?? undefined, {
        type: 'question',
        buttons: ['Allow', 'Not now'],
        defaultId: 0,
        cancelId: 1,
        title: '200 Mimi Games',
        message: key === 'camera' ? 'Let 200 Mimi Games use your camera?' : 'Let 200 Mimi Games see when the computer is idle?',
        detail: key === 'camera'
          ? 'It is only used for the menu\'s "Auto" fade, to notice when nobody is looking at the screen. The picture is checked on this computer and thrown away: it is never saved, shown or sent anywhere, and the camera turns off when Auto is not in use.'
          : 'It is only used for the menu\'s "Auto" fade: whether the mouse and keyboard have been left alone, or the screen is locked. Nothing is saved or sent anywhere.',
        checkboxLabel: 'Remember my answer',
      }).finally(() => asked.delete(key)));
    }
    const { response, checkboxChecked } = await asked.get(key);
    const allow = response === 0;
    if (checkboxChecked) remember(key, allow);
    callback(allow);
  });
}

app.whenReady().then(() => {
  if (!onlyArcade) return;
  setUpPermissions();
  setUpIdle();
  setUpOtherApp();
  createWindow();
  setUpHost();
  setUpAutoUpdate();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
