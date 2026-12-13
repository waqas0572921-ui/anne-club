/* MESH WORKFLOW v1.1 - shared library organizer (pure logic, no file access).
 * Panel (Node fs) and Manager (C# bridge) execute the plan this returns. */
(function (root) {
  "use strict";

  function ext(name) { var i = name.lastIndexOf("."); return i < 0 ? "" : name.slice(i).toLowerCase(); }
  function tokens(name) {
    var base = name.replace(/\.[^.]+$/, "").toLowerCase();
    return base.split(/[^a-z0-9]+/).filter(function (t) { return t.length > 0; });
  }

  /* Returns { folder, reason } or null when unsure. sidecar = parsed .mesh.json or null. */
  function classify(name, rules, sidecar) {
    var e = ext(name), i, j;
    if (e === ".ffx") {
      if (sidecar && sidecar.category) return { folder: sidecar.category, reason: "sidecar metadata" };
      var user = rules.userRules || [];
      for (i = 0; i < user.length; i++) {
        try { if (new RegExp(user[i].pattern, "i").test(name)) return { folder: user[i].folder, reason: "user rule " + user[i].pattern }; } catch (x) {}
      }
      var tk = tokens(name), hits = [];
      for (i = 0; i < rules.categories.length; i++) {
        var c = rules.categories[i];
        for (j = 0; j < c.keywords.length; j++) {
          if (tk.indexOf(c.keywords[j]) >= 0) { hits.push({ folder: c.folder, reason: "keyword '" + c.keywords[j] + "'" }); break; }
        }
      }
      if (hits.length === 1) return hits[0];
      return null; /* zero or several categories -> review */
    }
    for (var f in rules.typeFolders) {
      if (rules.typeFolders.hasOwnProperty(f) && rules.typeFolders[f].indexOf(e) >= 0) return { folder: f, reason: "file type " + e };
    }
    return null;
  }

  /* entries: [{ path: "relative/path/file.ffx", name, sidecar }]  (only loose files to sort:
   *   files directly in the library root and in the Unsorted folder)
   * existing: array of existing relative folder paths. */
  function plan(entries, existing, rules) {
    var wanted = rules.categories.map(function (c) { return c.folder; });
    wanted.push(rules.unsortedFolder);
    for (var f in rules.typeFolders) if (rules.typeFolders.hasOwnProperty(f)) wanted.push(f);
    (rules.extraFolders || []).forEach(function (x) { wanted.push(x); });
    var lowerExisting = existing.map(function (x) { return x.toLowerCase(); });
    var createFolders = [];
    wanted.forEach(function (w) {
      if (lowerExisting.indexOf(w.toLowerCase()) < 0 && createFolders.indexOf(w) < 0) createFolders.push(w);
    });
    var moves = [], review = [], already = 0;
    entries.forEach(function (en) {
      var r = classify(en.name, rules, en.sidecar);
      var dir = en.path.indexOf("/") >= 0 ? en.path.slice(0, en.path.lastIndexOf("/")) : "";
      if (!r) {
        review.push({ path: en.path, reason: "category not clear" });
        if (dir.toLowerCase() !== rules.unsortedFolder.toLowerCase() && ext(en.name) === ".ffx")
          moves.push({ from: en.path, to: rules.unsortedFolder + "/" + en.name, reason: "needs review" });
        return;
      }
      if (dir.toLowerCase() === r.folder.toLowerCase()) { already++; return; }
      moves.push({ from: en.path, to: r.folder + "/" + en.name, reason: r.reason });
    });
    return { createFolders: createFolders, moves: moves, review: review, alreadyCorrect: already };
  }

  var api = { classify: classify, plan: plan, tokens: tokens };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MWLibrary = api;
})(typeof window !== "undefined" ? window : this);
