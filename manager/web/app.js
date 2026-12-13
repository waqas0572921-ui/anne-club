/* MESH WORKFLOW Manager - web UI (runs in WebView2; talks to C# through window.chrome.webview). */
(function () {
  "use strict";
  var P = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  var IC = {
    home: '<path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z"/>', ext: '<path d="M10 3h4v4h3v4h4v4h-4v4h-4v-3h-4v3H5v-4h3v-4H5V7h5z"/>',
    library: '<path d="M4 5h6l2 2h8v12H4z"/>', opt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', mon: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    lic: '<circle cx="8" cy="15" r="4"/><path d="M11 12 20 3M17 6l3 3"/>', acc: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    set: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
    ae: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 16l3-8 3 8M8 13.5h4M15 13h4c0-2-1-3-2-3s-2 1-2 3 1 3 2.5 3"/>',
    folder: '<path d="M3 6h6l2 2h10v11H3z"/>', wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 19z"/>', sync: '<path d="M20 11a8 8 0 0 0-14-5L4 8M4 4v4h4M4 13a8 8 0 0 0 14 5l2-2M20 20v-4h-4"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" ' + P + '>' + (IC[n] || IC.home) + '</svg>'; }
  function esc(s) { return String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(id) { return document.getElementById(id); }

  /* ---------------- bridge */
  var pending = {}, seq = 0, wv = window.chrome && window.chrome.webview;
  if (wv) wv.addEventListener("message", function (e) { var m = e.data, p = pending[m.id]; if (!p) return; delete pending[m.id]; m.ok ? p.resolve(m.data) : p.reject(new Error(m.data)); });
  function call(cmd, args) {
    return new Promise(function (resolve, reject) {
      if (!wv) { reject(new Error("Preview mode (no desktop app)")); return; }
      var id = "m" + (++seq); pending[id] = { resolve: resolve, reject: reject };
      wv.postMessage({ id: id, cmd: cmd, args: args || {} });
    });
  }
  function toast(msg, kind) {
    var w = $("toasts"), t = document.createElement("div"); t.className = "toast " + (kind || ""); t.textContent = msg; w.appendChild(t);
    setTimeout(function () { t.style.transition = "opacity .3s"; t.style.opacity = 0; setTimeout(function () { t.remove(); }, 320); }, kind === "err" ? 5500 : 3000);
  }
  function modal(title, html, buttons) {
    return new Promise(function (resolve) {
      var m = $("modal"), c = m.querySelector(".modal-card");
      c.innerHTML = "<h3>" + esc(title) + "</h3>" + html + "<div class='actions'></div>";
      (buttons || [{ label: "OK", kind: "primary", value: true }]).forEach(function (b) {
        var x = document.createElement("button"); x.className = "btn " + (b.kind || ""); x.textContent = b.label;
        x.onclick = function () { m.hidden = true; resolve(b.value); }; c.querySelector(".actions").appendChild(x);
      });
      m.hidden = false;
    });
  }
  function run(cmd, args, okMsg) { return call(cmd, args).then(function (r) { toast(okMsg || (typeof r === "string" ? r : "Done"), "ok"); return r; }, function (e) { toast(e.message, "err"); return null; }); }

  /* ---------------- state */
  var app = { info: null, ae: null, lic: { edition: "FREE", ok: false }, keys: {}, tiers: {}, rules: null, page: "home" };
  function loadJson(u) { return fetch(u).then(function (r) { return r.json(); }).catch(function () { return null; }); }

  function checkLicense() {
    return call("license.read").then(function (txt) {
      var tok = MWLicense.extractToken(txt || "");
      if (!tok) { app.lic = { edition: "FREE", ok: false, error: "No license yet" }; return; }
      return MWLicense.verifyWeb(tok, app.info.deviceId, app.keys).then(function (r) {
        app.lic = r.ok ? { edition: r.payload.ed, ok: true, payload: r.payload } : { edition: "FREE", ok: false, error: r.error };
      });
    }).catch(function () {}).then(paintLic);
  }
  function paintLic() {
    var l = app.lic, chip = $("navLic");
    chip.textContent = l.edition; chip.className = "chip" + (l.ok ? " ok" : "");
    var exp = l.ok && l.payload.exp ? " until " + new Date(l.payload.exp).toLocaleDateString() : (l.ok ? " (lifetime)" : "");
    $("bLic").textContent = "License: " + l.edition + (l.ok ? " active" + exp : "");
    if (l.ok && l.payload.exp && MWLicense.daysLeft(l.payload) <= 7) toast("Your license expires in " + MWLicense.daysLeft(l.payload) + " day(s)", "err");
  }

  /* ---------------- pages */
  var NAV = [["home", "Dashboard", "home"], ["ext", "Extension", "ext"], ["library", "Library", "library"], ["opt", "Optimizer", "opt"], ["mon", "Monitoring", "mon"],
    ["lic", "License", "lic"], ["acc", "Account", "acc"], ["set", "Settings", "set"], ["help", "Help & Diagnostics", "help"]];
  function buildNav() {
    var n = $("nav"); n.innerHTML = "";
    NAV.forEach(function (x) {
      var d = document.createElement("div"); d.className = "nav-item" + (x[0] === app.page ? " on" : ""); d.innerHTML = ic(x[2]) + "<span>" + x[1] + "</span>";
      d.onclick = function () { go(x[0]); }; n.appendChild(d);
    });
  }
  function go(p) { app.page = p; buildNav(); var pg = $("page"); pg.innerHTML = ""; var w = document.createElement("div"); w.className = "page-enter"; pg.appendChild(w); PAGES[p](w); pg.scrollTop = 0; }

  function aeLine() {
    if (!app.ae) return "Checking...";
    if (!app.ae.installs.length) return "After Effects not found";
    var top = app.ae.installs[0];
    return top.Name + " (" + top.Version + ")" + (app.ae.running ? " - running" : "");
  }

  var PAGES = {
    home: function (w) {
      w.innerHTML =
        "<div class='hero glass'><img class='big-m' src='logo.png' alt=''><h1>Welcome to <em>MESH WORKFLOW</em></h1><p class='lead'>Your After Effects workflow toolkit - extension, library and optimizer in one place.</p>" +
        "<div class='row'><span class='chip' id='hAe'>" + esc(aeLine()) + "</span><span class='chip' id='hExt'>Extension: ...</span><span class='chip " + (app.lic.ok ? "ok" : "") + "'>" + app.lic.edition + "</span></div></div>" +
        "<div class='cards'>" +
        qa("ae", "Open After Effects", "Start the newest AE", "launch") + qa("ext", "Install / Repair", "Copy the panel into AE", "install") +
        qa("library", "Library", "Presets, SFX, overlays", "lib") + qa("opt", "Optimize", "Clean + boost for AE", "opt") + qa("lic", "License", "Activate or renew", "lic") + "</div>" +
        "<div class='two'><div class='panel glass'><h3>" + ic("mon") + "System right now</h3><div id='homeMon'>...</div></div>" +
        "<div class='panel glass'><h3>" + ic("help") + "First steps</h3><div class='steps'>" +
        "<div>1. Install / Repair the extension</div><div>2. Restart After Effects</div><div>3. Window &gt; Extensions &gt; MESH WORKFLOW</div><div>4. Put presets in the Library and press Auto Create Folders</div></div></div></div>";
      w.querySelectorAll(".qa").forEach(function (q) {
        q.onclick = function () {
          var a = q.getAttribute("data-a");
          if (a === "launch") run("ae.launch"); else if (a === "install") run("ext.install").then(refreshAe);
          else go({ lib: "library", opt: "opt", lic: "lic" }[a]);
        };
      });
      paintMon(); refreshAe();
    },
    ext: function (w) {
      w.innerHTML = "<h1>Extension</h1><p class='lead'>The MESH WORKFLOW panel for After Effects 2020 and newer. Installed for your Windows user only - no admin rights.</p>" +
        "<div class='two'><div class='panel glass'><h3>" + ic("ext") + "Panel status</h3><div id='extSt'>...</div><div class='row' style='margin-top:12px'>" +
        "<button class='btn primary' id='bInst'>Install / Repair</button><button class='btn' id='bRem'>Remove</button><button class='btn' id='bAeRun'>Open After Effects</button></div></div>" +
        "<div class='panel glass'><h3>" + ic("ae") + "After Effects on this PC</h3><div id='aeList'>...</div></div></div>";
      $("bInst").onclick = function () { run("ext.install").then(refreshAe); };
      $("bRem").onclick = function () { modal("Remove the extension?", "<p>The panel is removed from After Effects. Your library, settings and license stay.</p>", [{ label: "Cancel", value: false }, { label: "Remove", kind: "primary danger", value: true }]).then(function (ok) { if (ok) run("ext.remove").then(refreshAe); }); };
      $("bAeRun").onclick = function () { run("ae.launch"); };
      refreshAe();
    },
    library: function (w) { libraryPage(w); },
    opt: function (w) { optimizerPage(w); },
    mon: function (w) {
      w.innerHTML = "<h1>Monitoring</h1><p class='lead'>Live readings. A sensor that Windows does not expose shows N/A - never a made-up value.</p><div class='gauges' id='gauges'></div>" +
        "<div class='panel glass' style='margin-top:14px'><h3>" + ic("ae") + "After Effects</h3><div id='aeMon'></div></div>";
      paintMon();
    },
    lic: function (w) {
      var l = app.lic, exp = l.ok ? (l.payload.exp ? new Date(l.payload.exp).toDateString() : "Lifetime") : "-";
      w.innerHTML = "<h1>License</h1><p class='lead'>Your license is locked to this PC. The AE panel and this Manager share it.</p>" +
        "<div class='two'><div class='panel glass'><h3>" + ic("lic") + "Status</h3>" +
        "<div class='kv'><span>Edition</span><b class='chip " + (l.ok ? "ok" : "") + "'>" + l.edition + "</b></div><div class='kv'><span>Valid until</span><span>" + esc(exp) + "</span></div>" +
        (l.ok ? "<div class='kv'><span>Source</span><span>" + esc(l.payload.src) + "</span></div>" : "<div class='kv'><span>Note</span><span>" + esc(l.error) + "</span></div>") +
        "<div class='field' style='margin-top:12px'><label>Device ID</label><div class='mono'>" + esc(app.info.deviceId) + "</div></div>" +
        "<div class='row'><button class='btn' id='cp'>Copy Device ID</button><button class='btn primary' id='wa'>" + ic("wa") + " Request on WhatsApp</button></div></div>" +
        "<div class='panel glass'><h3>" + ic("lic") + "Activate</h3><div class='field'><label>Paste the WHOLE reply you got on WhatsApp</label><textarea id='lt' class='input' rows='6'></textarea></div>" +
        "<button class='btn primary' id='act' style='width:100%'>Activate</button></div></div>";
      $("cp").onclick = function () { navigator.clipboard.writeText(app.info.deviceId).then(function () { toast("Copied", "ok"); }); };
      $("wa").onclick = function () {
        var msg = "Assalam o Alaikum! I want a MESH WORKFLOW license.\nDevice ID: " + app.info.deviceId + "\nEdition: PRO";
        call("url.open", { url: "https://wa.me/" + String(app.info.settings.whatsapp || "").replace(/[^0-9]/g, "") + "?text=" + encodeURIComponent(msg) });
      };
      $("act").onclick = function () {
        var tok = MWLicense.extractToken($("lt").value);
        if (!tok) { toast("No license key found in the pasted text", "err"); return; }
        MWLicense.verifyWeb(tok, app.info.deviceId, app.keys).then(function (r) {
          if (!r.ok) { toast(r.error, "err"); return; }
          call("license.save", { token: tok }).then(function () { toast("Activated: " + r.payload.ed, "ok"); return checkLicense(); }).then(function () { go("lic"); });
        });
      };
    },
    acc: function (w) {
      w.innerHTML = "<h1>Account</h1><p class='lead'>Website login and subscriptions (specification phase 3).</p>" +
        "<div class='panel glass'><h3>" + ic("acc") + "Not available in v1.1</h3><p class='muted'>Email/password accounts, subscriptions and automatic renewal need the MESH WORKFLOW website and server, which are not built yet. " +
        "Until then use the offline license (License page) - it works without internet. When accounts arrive they will issue the same kind of license file, so nothing changes for you.</p></div>";
    },
    set: function (w) {
      var s = app.info.settings;
      w.innerHTML = "<h1>Settings</h1><p class='lead'>Saved in Documents\\MESH WORKFLOW\\settings.json - the AE panel uses the same file.</p>" +
        "<div class='panel glass'><div class='field'><label>WhatsApp number for license requests</label><input id='sWa' class='input' value='" + esc(s.whatsapp) + "'></div>" +
        "<label class='row'><input type='checkbox' id='sLite'" + (s.lite ? " checked" : "") + "> Low-end mode (no blur, no animations - also in the AE panel)</label>" +
        "<label class='row' style='margin-top:8px'><input type='checkbox' id='sAuto'" + (app.info.startWithWindows ? " checked" : "") + "> Start the Manager with Windows (in the tray - needed for the optimizer overlay and GPU readings in AE)</label>" +
        "<div class='row' style='margin-top:14px'><button class='btn primary' id='sSave'>Save</button><button class='btn' id='sData'>" + ic("folder") + " Open data folder</button><button class='btn' id='sExit'>Exit Manager</button></div></div>";
      $("sSave").onclick = function () {
        s.whatsapp = $("sWa").value.trim(); s.lite = $("sLite").checked;
        Promise.all([call("settings.save", { settings: { whatsapp: s.whatsapp, lite: s.lite } }), call("autostart", { on: $("sAuto").checked })]).then(function (r) { app.info.startWithWindows = r[1]; applyLite(); toast("Saved", "ok"); }, function (e) { toast(e.message, "err"); });
      };
      $("sData").onclick = function () { call("shell.open", { path: "data" }); };
      $("sExit").onclick = function () { call("app.exit"); };
    },
    help: function (w) {
      w.innerHTML = "<h1>Help & Diagnostics</h1><div class='two'><div class='panel glass'><h3>" + ic("help") + "Health check</h3><div id='hc'>Checking...</div><button class='btn primary' id='fix' style='margin-top:10px'>Repair everything</button></div>" +
        "<div class='panel glass'><h3>" + ic("folder") + "Files</h3><div class='row'><button class='btn' data-p='logs'>Logs</button><button class='btn' data-p='library'>Library</button><button class='btn' data-p='data'>Data folder</button></div>" +
        "<p class='muted' style='margin-top:12px'>MESH WORKFLOW Manager " + esc(app.info.version) + "<br>Data: " + esc(app.info.data) + "</p></div></div>";
      w.querySelectorAll("[data-p]").forEach(function (b) { b.onclick = function () { call("shell.open", { path: b.getAttribute("data-p") }); }; });
      $("fix").onclick = function () { run("ext.install").then(refreshAe).then(function () { go("help"); }); };
      call("ae.status").then(function (st) {
        app.ae = st;
        var e = st.extension, rows = [
          ["After Effects 2020+ found", st.installs.some(function (i) { return i.Supported; })],
          ["Extension installed", e.installed], ["Extension up to date", e.installedVersion === e.bundledVersion],
          ["Unsigned panels allowed (PlayerDebugMode)", e.debugMode], ["Extension files next to Manager", e.sourceFound], ["License active", app.lic.ok]];
        $("hc").innerHTML = rows.map(function (r) { return "<div class='kv'><span>" + esc(r[0]) + "</span><span class='chip " + (r[1] ? "ok" : "warn") + "'>" + (r[1] ? "OK" : "Needs attention") + "</span></div>"; }).join("");
      });
    }
  };
  function qa(icon, title, sub, act) { return "<div class='qa glass' data-a='" + act + "'>" + ic(icon) + "<b>" + esc(title) + "</b><small>" + esc(sub) + "</small></div>"; }

  function refreshAe() {
    return call("ae.status").then(function (st) {
      app.ae = st;
      var e = st.extension, extTxt = e.installed ? (e.installedVersion === e.bundledVersion ? "installed " + e.installedVersion : "update available (" + e.installedVersion + " -> " + e.bundledVersion + ")") : "not installed";
      $("bAe").textContent = "After Effects: " + aeLine();
      $("bExt").textContent = "Extension: " + extTxt;
      if ($("hAe")) $("hAe").textContent = aeLine();
      if ($("hExt")) { $("hExt").textContent = "Extension: " + extTxt; $("hExt").className = "chip " + (e.installed ? "ok" : "warn"); }
      if ($("extSt")) $("extSt").innerHTML = kv("Installed", e.installed ? "Yes (" + e.installedVersion + ")" : "No") + kv("Bundled version", e.bundledVersion) + kv("Unsigned panels allowed", e.debugMode ? "Yes" : "No - Install fixes this") + kv("Folder", "<span class='mono'>" + esc(e.path) + "</span>");
      if ($("aeList")) $("aeList").innerHTML = st.installs.length ? "<table class='list'><tr><th>Version</th><th>Supported</th><th></th></tr>" + st.installs.map(function (i, n) {
        return "<tr><td>" + esc(i.Name) + "<br><small class='muted'>" + esc(i.Version) + "</small></td><td>" + (i.Supported ? "<span class='chip ok'>Yes</span>" : "<span class='chip warn'>Too old</span>") + "</td><td><button class='btn' data-exe='" + n + "'>Open</button></td></tr>"; }).join("") + "</table>" : "<p class='muted'>No After Effects found in Program Files\\Adobe.</p>";
      document.querySelectorAll("[data-exe]").forEach(function (b) { b.onclick = function () { run("ae.launch", { exe: st.installs[+b.getAttribute("data-exe")].Exe }); }; });
    }, function () {});
  }
  function kv(k, v) { return "<div class='kv'><span>" + esc(k) + "</span><span>" + v + "</span></div>"; }

  /* ---------------- monitor */
  var lastMon = null;
  function paintMon() {
    var m = lastMon; if (!m) return;
    var na = function (v, s) { return v === null || v === undefined ? "N/A" : v + (s || ""); };
    $("bCpu").textContent = "CPU " + na(m.cpu, "%"); $("bRam").textContent = "RAM " + m.ram + "%"; $("bGpu").textContent = "GPU " + na(m.gpu, "%");
    if ($("homeMon")) $("homeMon").innerHTML = bar("CPU", m.cpu) + bar("RAM " + m.ramUsedGb + " / " + m.ramTotalGb + " GB", m.ram) + bar("GPU " + (m.gpuName || ""), m.gpu) + kv("Free disk (system)", na(m.diskFreeGb, " GB"));
    if ($("gauges")) $("gauges").innerHTML = gauge("CPU", m.cpu, "%") + gauge("RAM", m.ram, "%", m.ramUsedGb + " / " + m.ramTotalGb + " GB") + gauge("GPU", m.gpu, "%", m.gpuName || "NVIDIA only (nvidia-smi)") + gauge("Free disk", m.diskFreeGb, " GB", "system drive", true);
    if ($("aeMon")) $("aeMon").innerHTML = kv("Running", m.aeRunning ? "Yes" : "No") + kv("Memory used by AE", na(m.aeMemoryMb, " MB"));
  }
  function bar(label, v) { return "<div style='margin-bottom:10px'><div class='kv' style='border:0;padding:0'><span>" + esc(label) + "</span><span>" + (v === null || v === undefined ? "N/A" : v + "%") + "</span></div><div class='meter'><i style='width:" + (v || 0) + "%'></i></div></div>"; }
  function gauge(label, v, suf, sub, raw) { var pct = raw ? 100 : (v || 0); return "<div class='gauge glass'><div class='ring' style='--v:" + (v === null || v === undefined ? 0 : pct) + "'><b>" + (v === null || v === undefined ? "N/A" : v + suf) + "</b></div><b>" + esc(label) + "</b><br><small class='muted'>" + esc(sub || "") + "</small></div>"; }
  function monLoop() { call("monitor").then(function (m) { lastMon = m; paintMon(); }, function () {}).then(function () { setTimeout(monLoop, document.hidden ? 8000 : 2000); }); }

  /* ---------------- library */
  var libState = { cat: null };
  function libraryPage(w) {
    w.innerHTML = "<h1>Library</h1><p class='lead'>One library for the Manager and the AE panel: <span class='mono'>" + esc(app.info.library) + "</span></p>" +
      "<div class='row' style='margin-bottom:14px'><button class='btn primary' id='lAuto'>Auto Create Folders</button><button class='btn' id='lUndo'>Undo last organize</button><button class='btn' id='lAdd'>+ Add files</button><button class='btn' id='lOpen'>" + ic("folder") + " Open folder</button><input id='lq' class='input grow' placeholder='Search the library...' style='max-width:280px'></div>" +
      "<div class='lib-cats' id='cats'></div><div class='panel glass'><table class='list' id='lt'></table></div>";
    $("lOpen").onclick = function () { call("shell.open", { path: "library" }); };
    $("lAdd").onclick = function () { run("lib.add", { sub: libState.cat || "" }).then(function () { libraryPage(w); }); };
    $("lAuto").onclick = autoOrganize;
    $("lUndo").onclick = function () { run("lib.undo").then(function () { libraryPage(w); }); };
    $("lq").oninput = paint;
    var data = null;
    call("lib.scan").then(function (d) { data = d; paint(); }, function (e) { toast(e.message, "err"); });
    function paint() {
      if (!data) return;
      var counts = {};
      data.files.forEach(function (f) { var top = f.rel.indexOf("/") > 0 ? f.rel.split("/")[0] : "(root)"; counts[top] = (counts[top] || 0) + 1; });
      var cats = Object.keys(counts).sort();
      $("cats").innerHTML = "<div class='cat glass" + (libState.cat === null ? " on" : "") + "' data-c=''><b>All</b><small>" + data.files.length + " items</small></div>" +
        cats.map(function (c) { return "<div class='cat glass" + (libState.cat === c ? " on" : "") + "' data-c='" + esc(c) + "'><b>" + esc(c) + "</b><small>" + counts[c] + " items</small></div>"; }).join("");
      document.querySelectorAll("#cats .cat").forEach(function (el) { el.onclick = function () { var c = el.getAttribute("data-c"); libState.cat = c || null; paint(); }; });
      var q = ($("lq").value || "").toLowerCase();
      var rows = data.files.filter(function (f) {
        var top = f.rel.indexOf("/") > 0 ? f.rel.split("/")[0] : "(root)";
        return (libState.cat === null || top === libState.cat) && (!q || f.name.toLowerCase().indexOf(q) >= 0);
      });
      $("lt").innerHTML = "<tr><th>Name</th><th>Folder</th><th>Type</th><th>Size</th></tr>" + rows.slice(0, 500).map(function (f) {
        return "<tr><td>" + esc(f.name) + "</td><td class='muted'>" + esc(f.rel.indexOf("/") > 0 ? f.rel.slice(0, f.rel.lastIndexOf("/")) : "-") + "</td><td>" + esc(f.ext.slice(1).toUpperCase()) + "</td><td>" + (f.size > 1048576 ? (f.size / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(f.size / 1024)) + " KB") + "</td></tr>";
      }).join("") + (rows.length ? "" : "<tr><td colspan='4' class='muted' style='text-align:center;padding:20px'>Empty. Add files, or drop presets into the library folder.</td></tr>");
    }
  }
  function autoOrganize() {
    if (!app.rules) { toast("library-rules.json missing - reinstall", "err"); return; }
    call("lib.entries").then(function (d) {
      var plan = MWLibrary.plan(d.entries, d.existing, app.rules);
      var html = "<p><b>" + plan.createFolders.length + "</b> folder(s) to create, <b>" + plan.moves.length + "</b> file(s) to move, <b>" + plan.alreadyCorrect + "</b> already in place, <b>" + plan.review.length + "</b> need review (" + esc(app.rules.unsortedFolder) + ").</p>" +
        (plan.createFolders.length ? "<div class='list'>" + plan.createFolders.map(function (f) { return "+ " + esc(f); }).join("<br>") + "</div>" : "") +
        (plan.moves.length ? "<div class='list'>" + plan.moves.map(function (m) { return esc(m.from) + " &rarr; <b>" + esc(m.to) + "</b> <i>(" + esc(m.reason) + ")</i>"; }).join("<br>") + "</div>" : "") +
        "<p class='muted'>Nothing is deleted or overwritten. Undo is available.</p>";
      return modal("Auto Create Folders", html, [{ label: "Cancel", value: false }, { label: "Apply", kind: "primary", value: true }]).then(function (ok) {
        if (!ok) return;
        return call("lib.apply", { createFolders: plan.createFolders, moves: plan.moves }).then(function (r) {
          return modal("Done", "<p>Folders created: <b>" + r.created.length + "</b><br>Files moved: <b>" + r.moved + "</b><br>Need review: <b>" + plan.review.length + "</b><br>Failed: <b>" + r.failed.length + "</b></p>" + (r.failed.length ? "<div class='list'>" + r.failed.map(esc).join("<br>") + "</div>" : ""));
        }).then(function () { go("library"); });
      });
    }).catch(function (e) { toast(e.message, "err"); });
  }

  /* ---------------- optimizer */
  function optimizerPage(w) {
    w.innerHTML = "<h1>Optimizer</h1><p class='lead'>Real actions only, every one shown before it runs. No process is killed, nothing outside temp/cache folders is deleted.</p>" +
      "<div class='two'><div class='panel glass'><h3>" + ic("opt") + "What can be done</h3><div id='oScan'>Scanning...</div></div>" +
      "<div class='panel glass'><h3>" + ic("sync") + "Run</h3>" +
      "<label class='row'><input type='checkbox' id='kTemp' checked> Clean Windows temp files older than 24h</label>" +
      "<label class='row'><input type='checkbox' id='kMedia' checked> Clean Adobe Media Cache</label>" +
      "<label class='row'><input type='checkbox' id='kPower' checked> High performance power plan</label>" +
      "<label class='row'><input type='checkbox' id='kPrio' checked> After Effects priority: Above normal</label>" +
      "<label class='row'><input type='checkbox' id='kOverlay' checked> Show the blurred overlay over After Effects</label>" +
      "<button class='btn primary' id='oRun' style='width:100%;margin-top:12px;min-height:44px'>Optimize now</button>" +
      "<div class='steps' id='oSteps' style='margin-top:10px'></div><button class='btn' id='oRestore' style='margin-top:8px'>Restore previous power plan</button></div></div>" +
      "<p class='muted'>Tip: AE caches (RAM + disk cache) are purged from the AE panel's Optimizer, because only After Effects itself can purge them.</p>";
    function scan() {
      call("opt.scan").then(function (s) {
        $("oScan").innerHTML = kv("Old temp files", s.tempMb + " MB") + kv("Adobe Media Cache", s.mediaCacheMb + " MB") + kv("Power plan", esc(s.powerPlan || "?") + (s.highPerformance ? " <span class='chip ok'>best</span>" : "")) +
          kv("After Effects", s.aeRunning ? "running, priority " + esc(s.aePriority) : "not running");
        $("oRestore").disabled = !s.canRestorePower;
      }, function (e) { $("oScan").textContent = e.message; });
    }
    $("oRestore").onclick = function () { run("opt.restorePower").then(scan); };
    $("oRun").onclick = function () {
      var steps = { temp: $("kTemp").checked, media: $("kMedia").checked, power: $("kPower").checked, prio: $("kPrio").checked, overlay: $("kOverlay").checked };
      modal("Optimize now?", "<div class='list'>" + [steps.temp && "Delete temp files older than 24h", steps.media && "Delete Adobe Media Cache files (AE rebuilds them)", steps.power && "Switch to High performance (can be restored)", steps.prio && "Raise After Effects priority"].filter(Boolean).join("<br>") + "</div>",
        [{ label: "Cancel", value: false }, { label: "Optimize", kind: "primary", value: true }]).then(function (ok) {
        if (!ok) return;
        call("opt.run", { steps: steps }).then(function (id) {
          $("oRun").disabled = true;
          var t = setInterval(function () {
            call("opt.progress").then(function (p) {
              if (!p || p.id !== id) return;
              $("oSteps").innerHTML = "<div>" + esc(p.message) + "</div>" + (p.steps || []).map(function (s) { return "<div class='" + s.state + "'>" + (s.state === "done" ? "✓ " : "• ") + esc(s.label) + (s.detail ? " - " + esc(s.detail) : "") + "</div>"; }).join("");
              if (p.done) { clearInterval(t); $("oRun").disabled = false; toast(p.message, p.error ? "err" : "ok"); scan(); }
            });
          }, 500);
        });
      });
    };
    scan();
  }

  function applyLite() { document.body.classList.toggle("lite", !!(app.info && app.info.settings.lite)); }

  /* ---------------- boot */
  Promise.all([loadJson("shared/public-key.json"), loadJson("shared/tiers.json"), loadJson("shared/library-rules.json")]).then(function (r) {
    app.keys = r[0] || {}; app.tiers = r[1] || {}; app.rules = r[2];
    return call("init");
  }).then(function (info) {
    app.info = info; applyLite(); buildNav(); go("home"); monLoop(); refreshAe(); return checkLicense();
  }).catch(function (e) {
    app.info = { deviceId: "MWV1-PREVIEW", version: "1.1.0", data: "Documents\\MESH WORKFLOW", library: "Documents\\MESH WORKFLOW\\Library", settings: { whatsapp: "+923329531041", lite: false }, startWithWindows: false };
    buildNav(); go("home"); paintLic(); toast(e.message, "err");
  });
})();
