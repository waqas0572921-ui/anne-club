/* MESH WORKFLOW panel - Library: Presets (CCs/Pumps/Shakes/Twitch...), SFX, Songs, Overlays + Auto Create Folders. */
(function () {
  "use strict";
  var AUDIO = [".wav", ".mp3", ".aif", ".aiff", ".ogg", ".m4a"];
  var VIDEO = [".mov", ".mp4", ".webm", ".avi"];
  var IMAGE = [".png", ".jpg", ".jpeg", ".gif", ".psd"];
  var KINDS = {
    presets: { label: "Presets", exts: [".ffx"], root: function (P) { return P.library; }, setting: null, group: "presets" },
    sfx: { label: "SFX", exts: AUDIO, root: function (P, st) { return st.sfxPath || window.S.path.join(P.library, "SFX"); }, setting: "sfxPath", group: "sfx" },
    songs: { label: "Songs", exts: AUDIO, root: function (P, st) { return st.songsPath || window.S.path.join(P.library, "Songs"); }, setting: "songsPath", group: "songs" },
    overlays: { label: "Overlays", exts: VIDEO.concat(IMAGE), root: function (P, st) { return st.overlaysPath || window.S.path.join(P.library, "Overlays"); }, setting: "overlaysPath", group: "overlays" }
  };
  var state = { kind: "presets", folder: null, q: "", favOnly: false, cache: {} };
  var audio = new Audio();

  function fmtSize(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB"; }
  function fmtTime(s) { if (!isFinite(s)) return "0:00"; s = Math.floor(s); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }

  function mount(root) {
    var UIx = window.UI, el = UIx.el, S = window.S, st = S.settings(), P = S.paths;
    root.innerHTML = "";
    if (!S.hasNode) { root.appendChild(el("div", { class: "card glass" }, "Library needs Node.js inside the panel. Reinstall the extension from the Manager.")); return; }

    var tabs = el("div", { class: "lib-tabs" }), seg = el("div", { class: "seg" });
    Object.keys(KINDS).forEach(function (k) {
      seg.appendChild(el("button", { class: k === state.kind ? "on" : "", on: { click: function () { state.kind = k; state.folder = null; mount(root); } } }, KINDS[k].label));
    });
    tabs.appendChild(seg); root.appendChild(tabs);

    var kind = KINDS[state.kind], base = kind.root(P, st);
    S.mkdirp(base);
    var tools = el("div", { class: "row" });
    var search = el("input", { class: "input grow", placeholder: "Filter " + kind.label.toLowerCase() + "...", value: state.q });
    search.addEventListener("input", function () { state.q = search.value; renderItems(); });
    tools.appendChild(search);
    tools.appendChild(el("button", { class: "btn" + (state.favOnly ? " primary" : ""), title: "Favourites only", on: { click: function () { state.favOnly = !state.favOnly; mount(root); } } }, "★"));
    tools.appendChild(el("button", { class: "btn", title: "Rescan", on: { click: function () { state.cache = {}; mount(root); } } }, "↻"));
    root.appendChild(tools);

    var r2 = el("div", { class: "row", style: "margin:6px 0" });
    if (kind.setting) r2.appendChild(el("button", { class: "btn grow", on: { click: function () { var d = S.pickFolder("Choose " + kind.label + " folder", base); if (d) { st[kind.setting] = d; S.saveSettings(); state.cache = {}; mount(root); } } } }, UIx.icon("folder") + "Folder..."));
    r2.appendChild(el("button", { class: "btn grow", on: { click: function () { addFiles(kind, base); } } }, "+ Add files"));
    r2.appendChild(el("button", { class: "btn grow", on: { click: function () { S.openFolder(base); } } }, "Open"));
    if (state.kind === "presets") r2.appendChild(el("button", { class: "btn primary grow", on: { click: autoOrganize } }, "Auto Create Folders"));
    root.appendChild(r2);
    root.appendChild(el("div", { class: "small muted", style: "margin:-2px 2px 6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap", title: base }, UIx.esc(base)));

    var lay = el("div", { class: "lib-layout" }), foldersEl = el("div", { class: "folders glass" }), itemsEl = el("div", { class: "items" });
    lay.appendChild(foldersEl); lay.appendChild(itemsEl); root.appendChild(lay);

    var playerEl = null;
    if (state.kind === "sfx" || state.kind === "songs") { playerEl = buildPlayer(); root.appendChild(playerEl); }

    var key = state.kind + "|" + base;
    if (!state.cache[key]) state.cache[key] = S.walk(base, kind.exts, 8000);
    var all = state.cache[key];

    /* folders = first-level sub folders (with counts) */
    var counts = {};
    all.forEach(function (f) {
      var rel = S.path.relative(base, f.path).split(S.path.sep);
      var top = rel.length > 1 ? rel[0] : "(root)";
      counts[top] = (counts[top] || 0) + 1;
    });
    function fRow(name, label, n) {
      var d = el("div", { class: "f" + (state.folder === name ? " on" : "") }, UIx.icon("folder") + "<span>" + UIx.esc(label) + "</span><small>" + n + "</small>");
      d.addEventListener("click", function () { state.folder = name; mount(root); });
      foldersEl.appendChild(d);
    }
    fRow(null, "All", all.length);
    Object.keys(counts).sort().forEach(function (k) { fRow(k, k, counts[k]); });

    function renderItems() {
      itemsEl.innerHTML = "";
      var q = state.q.toLowerCase(), favs = st.favorites || [], shown = 0;
      var list = all.filter(function (f) {
        var rel = S.path.relative(base, f.path).split(S.path.sep), top = rel.length > 1 ? rel[0] : "(root)";
        if (state.folder !== null && top !== state.folder) return false;
        if (q && f.name.toLowerCase().indexOf(q) < 0) return false;
        if (state.favOnly && favs.indexOf(f.path) < 0) return false;
        return true;
      });
      list.slice(0, 400).forEach(function (f) { itemsEl.appendChild(itemRow(f)); shown++; });
      if (!list.length) itemsEl.appendChild(el("div", { class: "muted small", style: "padding:14px;text-align:center" }, all.length ? "Nothing matches." : "Empty. Use <b>+ Add files</b> or <b>Folder...</b> to fill this library."));
      if (list.length > 400) itemsEl.appendChild(el("div", { class: "muted small" }, "Showing 400 of " + list.length + " - refine the filter."));
    }

    function itemRow(f) {
      var ext = S.path.extname(f.name).toLowerCase(), row = el("div", { class: "item" }), favs = st.favorites || (st.favorites = []);
      var star = el("button", { class: "star" + (favs.indexOf(f.path) >= 0 ? " on" : ""), title: "Favourite" }, "★");
      star.addEventListener("click", function () { var i = favs.indexOf(f.path); if (i >= 0) favs.splice(i, 1); else favs.push(f.path); S.saveSettings(); star.classList.toggle("on"); });
      row.appendChild(star);
      if (IMAGE.indexOf(ext) >= 0 && ext !== ".psd") row.appendChild(el("img", { class: "thumb", src: S.fileUrl(f.path), loading: "lazy" }));
      else if (VIDEO.indexOf(ext) >= 0) {
        var v = el("video", { class: "thumb", muted: true, preload: "metadata", src: S.fileUrl(f.path) + "#t=0.5" });
        v.addEventListener("mouseenter", function () { v.play().catch(function () {}); });
        v.addEventListener("mouseleave", function () { v.pause(); });
        row.appendChild(v);
      } else if (AUDIO.indexOf(ext) >= 0) {
        row.appendChild(el("button", { class: "icon-btn", title: "Preview", on: { click: function () { playFile(f); } } }, UIx.icon("play")));
      }
      row.appendChild(el("div", { class: "nm", title: f.path }, UIx.esc(f.name.replace(/\.[^.]+$/, "")) + "<div class='meta'>" + ext.slice(1).toUpperCase() + " · " + fmtSize(f.size) + "</div>"));
      if (ext === ".ffx") {
        row.appendChild(el("button", { class: "btn", on: { click: function () { UIx.run("applyPreset", { path: f.path }); } } }, "Apply"));
      } else {
        row.appendChild(el("button", { class: "btn", title: "Add at playhead", on: { click: function () { UIx.run("importFile", { path: f.path, toTimeline: true, overlay: state.kind === "overlays", folder: "MESH " + kind.label }); } } }, "Timeline"));
        row.appendChild(el("button", { class: "btn", title: "Import to Project panel only", on: { click: function () { UIx.run("importFile", { path: f.path, toTimeline: false, folder: "MESH " + kind.label }); } } }, "Project"));
      }
      return row;
    }

    function buildPlayer() {
      var box = el("div", { class: "player glass" });
      var btn = el("button", { class: "icon-btn" }, UIx.icon("play"));
      var title = el("div", { class: "nm small", style: "min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" }, "Ready");
      var bar = el("input", { type: "range", min: 0, max: 1000, value: 0 });
      var time = el("span", { class: "small muted" }, "0:00 / 0:00");
      var vol = el("input", { type: "range", min: 0, max: 100, value: Math.round(audio.volume * 100), style: "max-width:60px" });
      btn.addEventListener("click", function () { if (!audio.src) return; if (audio.paused) audio.play(); else audio.pause(); });
      bar.addEventListener("input", function () { if (audio.duration) audio.currentTime = bar.value / 1000 * audio.duration; });
      vol.addEventListener("input", function () { audio.volume = vol.value / 100; });
      audio.ontimeupdate = function () { if (audio.duration) bar.value = Math.round(audio.currentTime / audio.duration * 1000); time.textContent = fmtTime(audio.currentTime) + " / " + fmtTime(audio.duration); };
      audio.onplay = function () { btn.innerHTML = UIx.icon("pause"); };
      audio.onpause = audio.onended = function () { btn.innerHTML = UIx.icon("play"); };
      audio.onerror = function () { UIx.toast("This audio format cannot be previewed here - import still works", "err"); };
      var top = el("div", { class: "row", style: "flex:1;min-width:0" }); top.appendChild(btn); top.appendChild(title); top.appendChild(time);
      var col = el("div", { style: "flex:1;min-width:0;display:flex;flex-direction:column;gap:4px" }); col.appendChild(top);
      var r = el("div", { class: "row" }); r.appendChild(bar); r.appendChild(vol); col.appendChild(r);
      box.appendChild(col);
      box._title = title;
      return box;
    }
    function playFile(f) {
      audio.src = S.fileUrl(f.path); audio.play().catch(function () {});
      if (playerEl) playerEl._title.textContent = f.name;
    }

    function addFiles(kind, dest) {
      var files = S.pickFiles("Add to " + kind.label, kind.exts.map(function (e) { return e.slice(1); }));
      if (!files.length) return;
      var target = state.folder && state.folder !== "(root)" ? S.path.join(dest, state.folder) : dest, n = 0;
      S.mkdirp(target);
      files.forEach(function (src) {
        var to = S.path.join(target, S.path.basename(src));
        if (S.fs.existsSync(to)) return;
        try { S.fs.copyFileSync(src, to); n++; } catch (e) { UIx.toast("Could not copy " + S.path.basename(src) + ": " + e.message, "err"); }
      });
      state.cache = {}; UIx.toast(n + " file(s) added (copies; originals untouched)", "ok"); mount(root);
    }

    /* ---------- Auto Create Folders (CCs, Pumps, Shakes, Twitch + type folders), preview -> confirm -> journal -> undo */
    function autoOrganize() {
      var rules = S.shared.rules;
      if (!rules) { UIx.toast("library-rules.json missing - reinstall", "err"); return; }
      var lib = P.library, existing = [], entries = [];
      S.listDir(lib).forEach(function (f) { if (f.dir) existing.push(f.name); });
      if (S.fs.existsSync(S.path.join(lib, "Overlays"))) S.listDir(S.path.join(lib, "Overlays")).forEach(function (f) { if (f.dir) existing.push("Overlays/" + f.name); });
      function collect(dirRel) {
        S.listDir(dirRel ? S.path.join(lib, dirRel) : lib).forEach(function (f) {
          if (f.dir || /\.mesh\.json$/i.test(f.name)) return;
          var side = S.readJSON(f.path + ".mesh.json", null);
          entries.push({ path: (dirRel ? dirRel + "/" : "") + f.name, name: f.name, sidecar: side });
        });
      }
      collect(""); if (existing.map(function (x) { return x.toLowerCase(); }).indexOf(rules.unsortedFolder.toLowerCase()) >= 0) collect(rules.unsortedFolder);
      var plan = MWLibrary.plan(entries, existing, rules);
      var html = "<div class='small'>Library: " + UIx.esc(lib) + "</div>" +
        "<p><b>" + plan.createFolders.length + "</b> folder(s) to create, <b>" + plan.moves.length + "</b> file(s) to move, <b>" + plan.alreadyCorrect + "</b> already in place, <b>" + plan.review.length + "</b> need your review (go to " + UIx.esc(rules.unsortedFolder) + ").</p>" +
        (plan.createFolders.length ? "<div class='list'>" + plan.createFolders.map(function (f) { return "+ " + UIx.esc(f); }).join("<br>") + "</div>" : "") +
        (plan.moves.length ? "<div class='list'>" + plan.moves.map(function (m) { return UIx.esc(m.from) + " &rarr; <b>" + UIx.esc(m.to) + "</b> <i>(" + UIx.esc(m.reason) + ")</i>"; }).join("<br>") + "</div>" : "") +
        "<div class='small muted'>Nothing is deleted or overwritten. You can undo the moves.</div>";
      UIx.modal("Auto Create Folders", html, [{ label: "Cancel", value: false }, { label: "Undo last run", value: "undo" }, { label: "Apply", kind: "primary", value: true }]).then(function (v) {
        if (v === "undo") return undoLast();
        if (!v) return;
        var done = { created: [], moved: [], failed: [] };
        plan.createFolders.forEach(function (f) { try { S.mkdirp(S.path.join(lib, f)); done.created.push(f); } catch (e) { done.failed.push(f + ": " + e.message); } });
        plan.moves.forEach(function (m) {
          var from = S.path.join(lib, m.from), to = S.path.join(lib, m.to);
          try {
            if (S.fs.existsSync(to)) throw new Error("a file with this name is already there");
            S.mkdirp(S.path.dirname(to));
            S.fs.renameSync(from, to);
            if (S.fs.existsSync(from + ".mesh.json")) S.fs.renameSync(from + ".mesh.json", to + ".mesh.json");
            done.moved.push(m);
          } catch (e) { done.failed.push(m.from + ": " + e.message); }
        });
        S.writeJSON(S.path.join(P.journal, "organize-" + Date.now() + ".json"), { lib: lib, moved: done.moved, created: done.created });
        state.cache = {};
        UIx.modal("Done", "<p>Folders created: <b>" + done.created.length + "</b><br>Files moved: <b>" + done.moved.length + "</b><br>Need review: <b>" + plan.review.length + "</b><br>Failed: <b>" + done.failed.length + "</b></p>" +
          (done.failed.length ? "<div class='list'>" + done.failed.map(UIx.esc).join("<br>") + "</div>" : ""));
        mount(root);
      });
    }
    function undoLast() {
      var j = S.listDir(P.journal).filter(function (f) { return /^organize-\d+\.json$/.test(f.name); }).sort(function (a, b) { return b.name.localeCompare(a.name); })[0];
      if (!j) { UIx.toast("Nothing to undo", "err"); return; }
      var d = S.readJSON(j.path, null), n = 0, fail = 0;
      d.moved.slice().reverse().forEach(function (m) {
        try { S.fs.renameSync(S.path.join(d.lib, m.to), S.path.join(d.lib, m.from)); n++; } catch (e) { fail++; }
      });
      S.fs.renameSync(j.path, j.path.replace(/\.json$/, ".undone.json"));
      state.cache = {}; UIx.toast("Undo: " + n + " file(s) moved back" + (fail ? ", " + fail + " failed" : ""), fail ? "err" : "ok"); mount(root);
    }

    renderItems();
  }

  window.Library = { mount: mount };
})();
