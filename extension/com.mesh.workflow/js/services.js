/* MESH WORKFLOW panel - services that use Node.js (files, device ID, license, monitor, Manager link). */
(function () {
  "use strict";
  var req = (window.cep_node && window.cep_node.require) || window.require;
  var hasNode = typeof req === "function";
  var fs = hasNode ? req("fs") : null, path = hasNode ? req("path") : null, os = hasNode ? req("os") : null;
  var cp = hasNode ? req("child_process") : null, crypto = hasNode ? req("crypto") : null;
  var EXT_DIR = (function () {
    try { return decodeURI(window.location.pathname).replace(/^\/([A-Za-z]:)/, "$1").replace(/\/index\.html$/, ""); } catch (e) { return "."; }
  })();

  function regQuery(key, value) {
    try {
      var out = cp.execSync('reg query "' + key + '" /v "' + value + '"', { encoding: "utf8", windowsHide: true });
      var m = out.match(new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s+REG_\\w+\\s+(.*)"));
      return m ? m[1].trim() : null;
    } catch (e) { return null; }
  }

  function documentsDir() {
    var p = hasNode ? regQuery("HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Shell Folders", "Personal") : null;
    return p || (hasNode ? path.join(os.homedir(), "Documents") : "");
  }
  var DATA = hasNode ? path.join(documentsDir(), "MESH WORKFLOW") : "";
  var P = hasNode ? {
    data: DATA,
    library: path.join(DATA, "Library"),
    license: path.join(DATA, "license.key"),
    settings: path.join(DATA, "settings.json"),
    ipc: path.join(DATA, "ipc"),
    journal: path.join(DATA, "journal"),
    backups: path.join(DATA, "backups"),
    transfer: path.join(DATA, "transfer"),
    logs: path.join(DATA, "logs")
  } : {};

  /* recursive mkdir that also works on the Node 8 inside AE 2020 */
  function mkdirp(d) {
    if (!d || fs.existsSync(d)) return;
    mkdirp(path.dirname(d));
    try { fs.mkdirSync(d); } catch (e) { if (!fs.existsSync(d)) throw e; }
  }
  function ensureDirs() {
    if (!hasNode) return;
    [P.data, P.library, P.ipc, P.journal, P.backups, P.transfer, P.logs].forEach(function (d) { try { mkdirp(d); } catch (e) {} });
  }
  function readJSON(file, fallback) { try { return JSON.parse(fs.readFileSync(file, "utf8").replace(/^﻿/, "")); } catch (e) { return fallback; } }
  function writeJSON(file, obj) { mkdirp(path.dirname(file)); var tmp = file + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), "utf8"); fs.renameSync(tmp, file); }
  function log(msg) {
    if (!hasNode) return;
    try {
      var line = new Date().toISOString() + " [panel] " + String(msg).replace(os.homedir(), "~") + "\n";
      fs.appendFileSync(path.join(P.logs, "panel.log"), line);
    } catch (e) {}
  }

  /* ---------- settings (shared with Manager) */
  var DEFAULTS = { version: 1, lite: false, whatsapp: "+923329531041", hiddenTools: [], tabOrder: [], favorites: [], curvePresets: [], sfxPath: "", songsPath: "", overlaysPath: "", exportPath: "" };
  var settings = null;
  function loadSettings() { settings = Object.assign({}, DEFAULTS, hasNode ? readJSON(P.settings, {}) : {}); return settings; }
  function saveSettings() { if (hasNode) writeJSON(P.settings, settings); }

  /* ---------- device ID: MWV1- + uppercase SHA-256 of MachineGuid (identical to the Manager) */
  var deviceId = null;
  function getDeviceId() {
    if (deviceId) return deviceId;
    if (!hasNode) return "MWV1-UNAVAILABLE";
    var guid = regQuery("HKLM\\SOFTWARE\\Microsoft\\Cryptography", "MachineGuid");
    if (!guid) return "MWV1-UNAVAILABLE";
    guid = guid.replace(/\s+/g, "");
    deviceId = "MWV1-" + crypto.createHash("sha256").update(guid, "utf8").digest("hex").toUpperCase();
    return deviceId;
  }

  /* ---------- license */
  var shared = {
    keys: hasNode ? readJSON(path.join(EXT_DIR, "js", "shared", "public-key.json"), {}) : {},
    tiers: hasNode ? readJSON(path.join(EXT_DIR, "js", "shared", "tiers.json"), { FREE: [] }) : { FREE: ["create", "align", "anchor", "ease-basic", "markers", "layer-basic", "project-scan", "library-browse", "monitor"] },
    rules: hasNode ? readJSON(path.join(EXT_DIR, "js", "shared", "library-rules.json"), null) : null
  };
  var license = { edition: "FREE", ok: false, error: "No license yet", payload: null };
  function loadLicense() {
    license = { edition: "FREE", ok: false, error: "No license yet", payload: null };
    if (!hasNode || !fs.existsSync(P.license)) return license;
    try {
      var token = MWLicense.extractToken(fs.readFileSync(P.license, "utf8"));
      if (!token) { license.error = "license.key is damaged"; return license; }
      var r = MWLicense.verifyNode(token, getDeviceId(), shared.keys, crypto);
      if (r.ok) license = { edition: r.payload.ed, ok: true, error: null, payload: r.payload };
      else license.error = r.error;
    } catch (e) { license.error = e.message; }
    return license;
  }
  function activate(text) {
    var token = MWLicense.extractToken(text);
    if (!token) return { ok: false, error: "No license key found in the pasted text" };
    var r = MWLicense.verifyNode(token, getDeviceId(), shared.keys, crypto);
    if (!r.ok) return r;
    writeJSON(P.license + ".json", { savedAt: Date.now(), source: r.payload.src });
    fs.writeFileSync(P.license, token, "utf8");
    loadLicense();
    log("license activated " + r.payload.ed);
    return r;
  }
  function allowed(group) {
    var list = shared.tiers[license.edition] || [];
    return list.indexOf("*") >= 0 || list.indexOf(group) >= 0;
  }

  /* ---------- monitor (CPU/RAM measured here; GPU/disk come from the Manager when it runs) */
  var lastCpu = null;
  function cpuSample() {
    var c = os.cpus(), idle = 0, total = 0;
    c.forEach(function (x) { for (var k in x.times) total += x.times[k]; idle += x.times.idle; });
    return { idle: idle, total: total };
  }
  function readMonitor() {
    if (!hasNode) return null;
    var s = cpuSample(), cpu = null;
    if (lastCpu) { var dt = s.total - lastCpu.total; cpu = dt > 0 ? Math.round(100 * (1 - (s.idle - lastCpu.idle) / dt)) : null; }
    lastCpu = s;
    var ram = Math.round(100 * (1 - os.freemem() / os.totalmem()));
    var mgr = readJSON(path.join(P.ipc, "monitor.json"), null), fresh = mgr && Date.now() - mgr.time < 6000;
    return { cpu: cpu, ram: ram, ramUsedGb: ((os.totalmem() - os.freemem()) / 1073741824).toFixed(1), ramTotalGb: (os.totalmem() / 1073741824).toFixed(1),
             gpu: fresh && mgr.gpu !== null ? mgr.gpu : null, gpuName: fresh ? mgr.gpuName : null, diskFreeGb: fresh ? mgr.diskFreeGb : null, manager: !!fresh };
  }

  /* ---------- Manager link (file-based IPC in Documents\MESH WORKFLOW\ipc) */
  function managerRunning() { var m = readJSON(path.join(P.ipc, "manager.json"), null); return !!(m && Date.now() - m.time < 6000); }
  function managerExe() {
    var dir = regQuery("HKCU\\Software\\MESH WORKFLOW", "InstallDir");
    if (!dir) return null;
    var exe = path.join(dir, "MESHWorkflowManager.exe");
    return fs.existsSync(exe) ? exe : null;
  }
  function startManager(background) {
    var exe = managerExe();
    if (!exe) return false;
    var c = cp.spawn(exe, background ? ["--background"] : [], { detached: true, stdio: "ignore", windowsHide: false });
    c.unref();
    return true;
  }
  function sendRequest(name, body) {
    body = Object.assign({ id: Date.now() + "-" + Math.random().toString(16).slice(2), time: Date.now() }, body || {});
    writeJSON(path.join(P.ipc, name + ".request.json"), body);
    return body.id;
  }
  function readProgress(name) { return readJSON(path.join(P.ipc, name + ".progress.json"), null); }

  /* ---------- file helpers for the library browser */
  function listDir(dir) {
    try {
      return fs.readdirSync(dir).map(function (n) {
        var full = path.join(dir, n), st = null;
        try { st = fs.statSync(full); } catch (e) {}
        return { name: n, path: full, dir: !!(st && st.isDirectory()), size: st ? st.size : 0, mtime: st ? st.mtimeMs : 0 };
      });
    } catch (e) { return []; }
  }
  function walk(dir, exts, max) {
    var out = [], stack = [dir];
    max = max || 5000;
    while (stack.length && out.length < max) {
      var d = stack.pop();
      listDir(d).forEach(function (f) {
        if (f.dir) stack.push(f.path);
        else if (!exts || exts.indexOf(path.extname(f.name).toLowerCase()) >= 0) out.push(f);
      });
    }
    return out;
  }
  function fileUrl(p) { return "file:///" + encodeURI(p.replace(/\\/g, "/")).replace(/#/g, "%23").replace(/\?/g, "%3F"); }
  function openFolder(p) { try { mkdirp(p); cp.exec('explorer "' + p + '"'); } catch (e) {} }
  function pickFolder(title, start) {
    try {
      var r = window.cep.fs.showOpenDialogEx(false, true, title || "Choose folder", start || "", []);
      return r && r.data && r.data.length ? r.data[0] : null;
    } catch (e) { return null; }
  }
  function pickFiles(title, types) {
    try {
      var r = window.cep.fs.showOpenDialogEx(true, false, title || "Choose files", "", types || []);
      return r && r.data ? r.data : [];
    } catch (e) { return []; }
  }
  function copyText(t) {
    try { var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); return true; } catch (e) { return false; }
  }
  function openUrl(u) { try { if (window.cep && window.cep.util) window.cep.util.openURLInDefaultBrowser(u); else cp.exec('start "" "' + u + '"'); } catch (e) {} }

  window.S = {
    hasNode: hasNode, fs: fs, mkdirp: mkdirp, path: path, os: os, paths: P, extDir: EXT_DIR, shared: shared,
    ensureDirs: ensureDirs, readJSON: readJSON, writeJSON: writeJSON, log: log,
    settings: function () { return settings || loadSettings(); }, saveSettings: saveSettings,
    deviceId: getDeviceId, license: function () { return license; }, loadLicense: loadLicense, activate: activate, allowed: allowed,
    monitor: readMonitor, managerRunning: managerRunning, startManager: startManager, managerExe: managerExe,
    sendRequest: sendRequest, readProgress: readProgress,
    listDir: listDir, walk: walk, fileUrl: fileUrl, openFolder: openFolder, pickFolder: pickFolder, pickFiles: pickFiles,
    copyText: copyText, openUrl: openUrl
  };
})();
