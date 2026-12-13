/* MESH WORKFLOW v1.1 panel - tabs, tool registry, command search, license, optimizer, monitor. */
(function () {
  "use strict";
  var UIx = window.UI, el = UIx.el, S = window.S;

  /* ------------------------------------------------------------------ tool registry
   * Every button lives here so command search, button settings and tier locks all use one list.
   * t: tab, s: section, g: tier group, fn/args: host function, or act: panel function. */
  var T = [];
  function tool(t, s, id, label, icon, g, fn, args, extra) { T.push(Object.assign({ t: t, s: s, id: id, label: label, icon: icon, g: g, fn: fn, args: args || {} }, extra || {})); }

  /* TOOLS tab */
  tool("tools", "Create", "null", "Null", "null", "create", "createNull", function () { return { count: val("nullCount", 1) }; });
  tool("tools", "Create", "adj", "Adjustment", "adjust", "create", "createAdjustment");
  tool("tools", "Create", "solid", "Solid", "solid", "create", "createSolid", function () { return { color: val("solidColor", "#9b6bff") }; });
  tool("tools", "Create", "cam", "Camera", "camera", "create", "createCamera");
  tool("tools", "Create", "light", "Light", "light", "create", "createLight");
  tool("tools", "Create", "text", "Text", "text", "create", "createText");
  tool("tools", "Create", "rect", "Rectangle", "rect", "shapes", "createShape", { kind: "rect", round: 24 });
  tool("tools", "Create", "ellipse", "Ellipse", "ellipse", "shapes", "createShape", { kind: "ellipse" });
  tool("tools", "Create", "poly", "Polygon", "shape", "shapes", "createShape", { kind: "polygon" });
  tool("tools", "Create", "bg", "BG", "bg", "create", "createBG", function () { return { color: val("solidColor", "#0c0b11") }; });
  tool("tools", "Create", "guides", "Safe Guides", "fit", "create", "safeGuides");
  tool("tools", "Align", "alL", "Left", "alL", "align", "align", { to: "left" }, { compact: 1 });
  tool("tools", "Align", "alC", "H Center", "alC", "align", "align", { to: "hcenter" }, { compact: 1 });
  tool("tools", "Align", "alR", "Right", "alR", "align", "align", { to: "right" }, { compact: 1 });
  tool("tools", "Align", "alT", "Top", "alT", "align", "align", { to: "top" }, { compact: 1 });
  tool("tools", "Align", "alM", "V Center", "alM", "align", "align", { to: "vcenter" }, { compact: 1 });
  tool("tools", "Align", "alB", "Bottom", "alB", "align", "align", { to: "bottom" }, { compact: 1 });
  tool("tools", "Align", "alCC", "Center", "center", "align", "align", { to: "center" }, { compact: 1 });
  tool("tools", "Align", "distH", "Distribute H", "distH", "align", "distribute", { axis: "h" }, { compact: 1 });
  tool("tools", "Align", "distV", "Distribute V", "distV", "align", "distribute", { axis: "v" }, { compact: 1 });
  tool("tools", "Layer", "precomp", "Pre-Comp", "precomp", "layer-basic", "precompose");
  tool("tools", "Layer", "unprecomp", "Un-Precomp", "unprecomp", "timeline", "unprecompose");
  tool("tools", "Layer", "dup", "Duplicate", "dup", "layer-basic", "duplicate");
  tool("tools", "Layer", "fitL", "Fit to Comp", "fit", "layer-basic", "fitLayer", { mode: "fit" });
  tool("tools", "Layer", "fillL", "Fill Comp", "fit", "layer-basic", "fitLayer", { mode: "fill" });
  tool("tools", "Layer", "reset", "Reset Transform", "loop", "layer-basic", "resetTransform");
  tool("tools", "Layer", "parentNull", "Parent to Null", "parent", "layer-basic", "parentToNull");
  tool("tools", "Layer", "unparent", "Unparent", "parent", "layer-basic", "unparent");
  tool("tools", "Layer", "3d", "Toggle 3D", "cube", "layer-basic", "toggle3D");
  tool("tools", "Layer", "camRig", "Camera Rig", "camera", "timeline", "cameraRig");
  tool("tools", "Layer", "shy", "Shy", "eye", "layer-basic", "toggle", { what: "shy" });
  tool("tools", "Layer", "solo", "Solo", "eye", "layer-basic", "toggle", { what: "solo" });
  tool("tools", "Layer", "lock", "Lock", "key", "layer-basic", "toggle", { what: "locked" });
  tool("tools", "Layer", "mblur", "Motion Blur", "stretch", "layer-basic", "motionBlur");
  tool("tools", "Timeline", "seq", "Sequence", "seq", "timeline", "sequence", function () { return { gap: val("gapFrames", 0) }; });
  tool("tools", "Timeline", "stag", "Stagger", "stagger", "timeline", "stagger", function () { return { frames: val("gapFrames", 2) || 2 }; });
  tool("tools", "Timeline", "trimIn", "Trim Start", "trimIn", "timeline", "trim", { side: "in" });
  tool("tools", "Timeline", "trimOut", "Trim End", "trimOut", "timeline", "trim", { side: "out" });
  tool("tools", "Timeline", "split", "Split", "split", "timeline", "split");
  tool("tools", "Timeline", "freeze", "Freeze", "freeze", "timeline", "freeze");
  tool("tools", "Timeline", "stretch", "Stretch", "stretch", "timeline", "stretchToComp");
  tool("tools", "Timeline", "fitComp", "Fit Comp", "fit", "timeline", "fitCompToLayers");
  tool("tools", "Timeline", "workArea", "Work Area", "fit", "timeline", "workAreaToLayers");
  tool("tools", "Timeline", "back", "-1 Frame", "trimOut", "timeline", "moveFrames", { frames: -1 });
  tool("tools", "Timeline", "fwd", "+1 Frame", "trimIn", "timeline", "moveFrames", { frames: 1 });

  /* ANIMATE tab */
  tool("animate", "Quick Ease", "easy", "Easy Ease", "ease", "ease-basic", "ease", { type: "easy" });
  tool("animate", "Quick Ease", "easeIn", "Ease In", "ease", "ease-basic", "ease", { type: "easeIn" });
  tool("animate", "Quick Ease", "easeOut", "Ease Out", "ease", "ease-basic", "ease", { type: "easeOut" });
  tool("animate", "Quick Ease", "linear", "Linear", "ease", "ease-basic", "ease", { type: "linear" });
  tool("animate", "Quick Ease", "hold", "Hold", "key", "ease-basic", "ease", { type: "hold" });
  tool("animate", "Quick Ease", "addKey", "Add Key", "key", "ease-basic", "addKey");
  tool("animate", "Expressions", "wiggle", "Wiggle", "wave", "expressions", "expression", function () { return { kind: "wiggle", freq: val("exFreq", 3), amp: val("exAmp", 25) }; });
  tool("animate", "Expressions", "shake", "Shake", "wave", "expressions", "expression", function () { return { kind: "shake", freq: val("exFreq", 3), amp: val("exAmp", 25) }; });
  tool("animate", "Expressions", "overshoot", "Overshoot", "ease", "expressions", "expression", { kind: "overshoot" });
  tool("animate", "Expressions", "bounce", "Bounce", "ease", "expressions", "expression", { kind: "bounce" });
  tool("animate", "Expressions", "loopC", "Loop", "loop", "expressions", "expression", { kind: "loop" });
  tool("animate", "Expressions", "pingpong", "Ping-Pong", "loop", "expressions", "expression", { kind: "pingpong" });
  tool("animate", "Expressions", "smooth", "Smooth", "ease", "expressions", "expression", { kind: "smooth" });
  tool("animate", "Expressions", "clearEx", "Clear", "trash", "expressions", "expression", { kind: "clear" });

  /* TEXT tab */
  tool("text", "Animate text", "typewriter", "Typewriter", "text", "text", "textPreset", function () { return { kind: "typewriter", dur: val("txDur", 1) }; });
  tool("text", "Animate text", "revChars", "Letters Reveal", "text", "text", "textPreset", function () { return { kind: "reveal", by: "chars", dur: val("txDur", 1), slide: chk("txSlide"), scale: chk("txScale"), smooth: true }; });
  tool("text", "Animate text", "revWords", "Words Reveal", "text", "text", "textPreset", function () { return { kind: "reveal", by: "words", dur: val("txDur", 1), slide: chk("txSlide"), scale: chk("txScale"), smooth: true }; });
  tool("text", "Animate text", "revLines", "Lines Reveal", "text", "text", "textPreset", function () { return { kind: "reveal", by: "lines", dur: val("txDur", 1), slide: chk("txSlide"), scale: chk("txScale"), smooth: true }; });
  tool("text", "Animate text", "counter", "Number Counter", "text", "text", "textPreset", function () { return { kind: "counter", dur: val("txDur", 1), from: val("cFrom", 0), to: val("cTo", 1000), prefix: str("cPre"), suffix: str("cSuf") }; });
  tool("text", "Split", "splitLines", "Split Lines", "split", "text", "splitText", { by: "lines" });
  tool("text", "Split", "splitWords", "Split Words", "split", "text", "splitText", { by: "words" });
  tool("text", "Style", "applyStyle", "Apply Style", "check", "text", "textStyle", function () { return { size: str("tsSize"), tracking: str("tsTrack"), leading: str("tsLead"), fill: str("tsFill"), stroke: chk("tsStrokeOn") ? str("tsStroke") : "", strokeWidth: str("tsStrokeW"), font: str("tsFont"), justify: str("tsJust") }; });
  tool("text", "Style", "replaceText", "Find & Replace", "search", "text", "replaceText", function () { return { find: str("trFind"), replace: str("trRepl") }; });

  /* AUDIO & MARKERS tab */
  tool("audio", "Markers", "mComp", "Comp Marker", "marker", "markers", "addMarker", function () { return { target: "comp", label: markerColor() }; });
  tool("audio", "Markers", "mLayer", "Layer Marker", "marker", "markers", "addMarker", function () { return { target: "layer", label: markerColor() }; });
  tool("audio", "Markers", "mPrev", "Prev Marker", "trimOut", "markers", "jumpMarker", { dir: "prev" });
  tool("audio", "Markers", "mNext", "Next Marker", "trimIn", "markers", "jumpMarker", { dir: "next" });
  tool("audio", "Markers", "mClearC", "Clear Comp Markers", "trash", "markers", "clearMarkers", { target: "comp" }, { confirm: "Remove ALL markers of this composition?" });
  tool("audio", "Markers", "mClearL", "Clear Layer Markers", "trash", "markers", "clearMarkers", { target: "layer" }, { confirm: "Remove ALL markers of the selected layers?" });
  tool("audio", "Audio", "fadeIn", "Fade In", "audio", "audio", "audioFade", { side: "in", dur: 0.5 });
  tool("audio", "Audio", "fadeOut", "Fade Out", "audio", "audio", "audioFade", { side: "out", dur: 0.5 });
  tool("audio", "Audio", "amp", "Amplitude Keys", "wave", "audio", "audioToKeys");
  tool("audio", "Audio", "waveform", "Waveform", "wave", "audio", "waveform");

  /* PROJECT tab */
  tool("project", "Project", "organize", "Organize", "folder", "project-clean", "organize");
  tool("project", "Project", "saveInc", "Save +1", "save", "project-scan", "saveIncrement");
  tool("project", "Project", "backup", "Backup", "save", "project-scan", "backupProject", function () { return { dir: S.paths.backups }; });
  tool("project", "Project", "rmUnused", "Remove Unused Footage", "trash", "project-clean", "removeUnusedFootage", null, { confirm: "Remove all footage that no composition uses? (Edit > Undo brings it back)" });
  tool("project", "Project", "reduce", "Reduce to Comp", "trash", "project-clean", "reduceProject", null, { confirm: "Keep only the active composition and what it uses? Everything else is removed from the project. (Undo works)" });
  tool("project", "Project", "copyItems", "Copy Items", "dup", "project-clean", "copyItems", function () { return { dir: S.paths.transfer }; });
  tool("project", "Project", "pasteItems", "Paste Items", "download", "project-clean", "pasteItems", function () { return { dir: S.paths.transfer }; });
  tool("project", "Project", "purge", "Purge Caches", "leaf", "project-scan", "purge");

  /* EXPORT tab */
  tool("export", "Render", "rq", "Add to Render Queue", "export", "render", "render", function () { return { template: str("omTpl"), out: S.settings().exportPath || "" }; });
  tool("export", "Render", "renderNow", "Render Now", "play", "render", "renderNow", null, { confirm: "Start rendering everything in the Render Queue now? After Effects is busy until it finishes." });
  tool("export", "Render", "frame", "Save Frame PNG", "save", "render", "saveFrame", function () { return { out: S.settings().exportPath || "" }; });
  tool("export", "Render", "finish", "Finishing Layer", "adjust", "social-export", "finishStack", function () { return { stack: finishStack(), sharpen: val("shAmt", 12) }; });

  /* tools with a panel action instead of a host function */
  tool("audio", "Beat", "beatTap", "Beat Tap", "audio", "beat-tap", null, null, { act: function () { go("audio"); setTimeout(function () { var p = document.querySelector(".tap-pad"); if (p) p.scrollIntoView({ behavior: "smooth" }); }, 50); } });
  tool("optimize", "Optimize", "optimize", "Optimize PC + AE", "optimize", "optimizer", null, null, { act: function () { go("optimize"); } });
  tool("project", "Project", "scan", "Scan Project", "search", "project-scan", null, null, { act: function () { go("project"); setTimeout(scanProject, 30); } });

  var TABS = [
    { id: "tools", label: "Tools", icon: "tools" }, { id: "animate", label: "Animate", icon: "animate" }, { id: "text", label: "Text", icon: "text" },
    { id: "audio", label: "Audio & Markers", icon: "audio" }, { id: "library", label: "Library", icon: "library" }, { id: "project", label: "Project", icon: "project" },
    { id: "export", label: "Social Export", icon: "export" }, { id: "optimize", label: "Optimizer", icon: "optimize" }, { id: "settings", label: "Settings", icon: "settings" }
  ];
  var current = "tools";

  /* ------------------------------------------------------------------ small input helpers */
  function $(id) { return document.getElementById(id); }
  function val(id, d) { var e = $(id); var v = e ? parseFloat(e.value) : NaN; return isFinite(v) ? v : d; }
  function str(id) { var e = $(id); return e ? e.value : ""; }
  function chk(id) { var e = $(id); return !!(e && e.checked); }
  function markerColor() { var e = $("mColor"); return e ? e.value : ""; }
  function finishStack() { return ["sharpen", "vibrance", "glow", "curves", "lumetri", "blur", "chroma"].filter(function (k) { return chk("fx_" + k); }); }

  /* ------------------------------------------------------------------ tool buttons */
  function isLocked(t) { return !S.allowed(t.g); }
  function runTool(t) {
    if (isLocked(t)) { UIx.toast("'" + t.label + "' needs PRO or ULTIMATE - activate in Settings", "err"); go("settings"); return; }
    if (t.act) { t.act(); return; }
    var args = typeof t.args === "function" ? t.args() : t.args;
    var p = t.confirm ? UIx.confirm(t.label, "<p>" + UIx.esc(t.confirm) + "</p>", "Yes, do it", true) : Promise.resolve(true);
    p.then(function (ok) { if (ok) { S.log("tool " + t.id); UIx.run(t.fn, args); } });
  }
  function btnFor(t, cls) {
    var hidden = (S.settings().hiddenTools || []).indexOf(t.id) >= 0;
    var b = el("button", { class: "btn " + (cls || "tile") + (isLocked(t) ? " locked" : "") + (hidden ? " hidden-tool" : ""), title: t.label + (isLocked(t) ? " (PRO)" : ""), "data-tool": t.id }, UIx.icon(t.icon) + (t.compact ? "" : "<span>" + UIx.esc(t.label) + "</span>"));
    b.addEventListener("click", function () { runTool(t); });
    return b;
  }
  function section(root, tab, sec, title, extraEl, gridCls) {
    root.appendChild(el("div", { class: "section-title" }, UIx.esc(title || sec)));
    if (extraEl) root.appendChild(extraEl);
    var g = el("div", { class: "grid stagger " + (gridCls || "") });
    T.filter(function (t) { return t.t === tab && t.s === sec; }).forEach(function (t) { g.appendChild(btnFor(t, t.compact ? "" : "tile")); });
    root.appendChild(g);
    return g;
  }
  function inputRow(html) { return el("div", { class: "row", style: "margin-bottom:6px" }, html); }

  /* ------------------------------------------------------------------ tabs */
  var VIEWS = {
    tools: function (v) {
      v.appendChild(el("h2", {}, "Tools"));
      section(v, "tools", "Create", "Create", inputRow('<div class="field"><label>Nulls</label><input id="nullCount" class="input num" type="number" min="1" max="50" value="1"></div><div class="field"><label>Solid / BG colour</label><input id="solidColor" class="input" type="color" value="#9b6bff" style="padding:2px;height:30px"></div>'));
      v.appendChild(el("div", { class: "section-title" }, "Align & Anchor"));
      var row = el("div", { class: "row", style: "align-items:flex-start" });
      var ag = el("div", { class: "grid grow", style: "grid-template-columns:repeat(3,1fr)" });
      T.filter(function (t) { return t.s === "Align"; }).forEach(function (t) { ag.appendChild(btnFor(t, "")); });
      row.appendChild(ag);
      var a9 = el("div", { class: "anchor9", title: "Anchor point (layer stays in place)" });
      [[0, 0], [.5, 0], [1, 0], [0, .5], [.5, .5], [1, .5], [0, 1], [.5, 1], [1, 1]].forEach(function (p) {
        a9.appendChild(el("button", { title: "Anchor " + p.join(","), on: { click: function () { if (!S.allowed("anchor")) return; UIx.run("anchor", { fx: p[0], fy: p[1] }); } } }));
      });
      row.appendChild(a9); v.appendChild(row);
      section(v, "tools", "Layer", "Layers");
      section(v, "tools", "Timeline", "Timeline", inputRow('<div class="field"><label>Gap / stagger (frames)</label><input id="gapFrames" class="input num" type="number" value="0"></div>'));
    },
    animate: function (v) {
      v.appendChild(el("h2", {}, "Animate"));
      v.appendChild(el("p", { class: "sub" }, "Select keyframes (or properties) in the timeline, then apply."));
      section(v, "animate", "Quick Ease", "Quick ease");
      v.appendChild(el("div", { class: "section-title" }, "Flow curve editor"));
      var g = el("div"); v.appendChild(g);
      if (S.allowed("curve-editor")) Graph.mount(g); else g.appendChild(lockedCard("Curve editor"));
      section(v, "animate", "Expressions", "Expression presets", inputRow('<div class="field"><label>Frequency</label><input id="exFreq" class="input" type="number" value="3"></div><div class="field"><label>Amount</label><input id="exAmp" class="input" type="number" value="25"></div>'));
    },
    text: function (v) {
      v.appendChild(el("h2", {}, "Text"));
      v.appendChild(el("p", { class: "sub" }, "Select text layers first. Presets add real, editable AE keyframes and expressions."));
      section(v, "text", "Animate text", "Animate", inputRow(
        '<div class="field"><label>Duration (s)</label><input id="txDur" class="input" type="number" step="0.1" value="1"></div>' +
        '<label class="small"><input id="txSlide" type="checkbox" checked> Slide up</label><label class="small"><input id="txScale" type="checkbox"> Scale</label>'));
      v.appendChild(inputRow('<div class="field"><label>Counter from</label><input id="cFrom" class="input" type="number" value="0"></div><div class="field"><label>to</label><input id="cTo" class="input" type="number" value="1000"></div><div class="field"><label>Prefix</label><input id="cPre" class="input" value="$"></div><div class="field"><label>Suffix</label><input id="cSuf" class="input"></div>'));
      section(v, "text", "Split", "Split");
      section(v, "text", "Style", "Style & replace", el("div", {},
        '<div class="row" style="margin-bottom:6px"><div class="field"><label>Size</label><input id="tsSize" class="input" type="number" placeholder="keep"></div><div class="field"><label>Tracking</label><input id="tsTrack" class="input" type="number" placeholder="keep"></div><div class="field"><label>Leading</label><input id="tsLead" class="input" type="number" placeholder="auto"></div></div>' +
        '<div class="row" style="margin-bottom:6px"><div class="field"><label>Fill</label><input id="tsFill" class="input" type="color" value="#ffffff" style="padding:2px;height:30px"></div><div class="field"><label><input id="tsStrokeOn" type="checkbox"> Stroke</label><input id="tsStroke" class="input" type="color" value="#9b6bff" style="padding:2px;height:30px"></div><div class="field"><label>Stroke px</label><input id="tsStrokeW" class="input" type="number" value="4"></div></div>' +
        '<div class="row" style="margin-bottom:6px"><div class="field"><label>Font (PostScript name)</label><input id="tsFont" class="input" placeholder="keep"></div><div class="field"><label>Align</label><select id="tsJust" class="input"><option value="">keep</option><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></div></div>' +
        '<div class="row" style="margin-bottom:6px"><div class="field"><label>Find</label><input id="trFind" class="input"></div><div class="field"><label>Replace with</label><input id="trRepl" class="input"></div></div>'));
    },
    audio: function (v) {
      v.appendChild(el("h2", {}, "Audio & Markers"));
      var info = el("p", { class: "sub" }, "Markers are created with a blank comment. ");
      v.appendChild(info);
      UIx.call("info").then(function (i) { if (!i.markerLabel) info.innerHTML += "<span class='chip warn'>Marker colour needs a newer AE - markers will use the default colour</span>"; }, function () {});
      section(v, "audio", "Markers", "Markers", inputRow('<div class="field"><label>Marker colour (AE label)</label><select id="mColor" class="input"><option value="">Default</option><option value="1">Red</option><option value="2">Yellow</option><option value="3">Aqua</option><option value="4">Pink</option><option value="5">Lavender</option><option value="6">Peach</option><option value="7">Sea Foam</option><option value="8">Blue</option><option value="9">Green</option><option value="10">Purple</option><option value="11">Orange</option><option value="12">Brown</option><option value="13">Fuchsia</option><option value="14">Cyan</option><option value="15">Sandstone</option><option value="16">Dark Green</option></select></div>'));
      v.appendChild(el("div", { class: "section-title" }, "Beat tap"));
      v.appendChild(S.allowed("beat-tap") ? beatTap() : lockedCard("Beat tap"));
      section(v, "audio", "Audio", "Audio");
    },
    library: function (v) {
      v.appendChild(el("h2", {}, "Library"));
      v.appendChild(el("p", { class: "sub" }, "Same library as the MESH WORKFLOW Manager: Documents\\MESH WORKFLOW\\Library"));
      var g = el("div"); v.appendChild(g); Library.mount(g);
    },
    project: function (v) {
      v.appendChild(el("h2", {}, "Project"));
      section(v, "project", "Project", "Clean & organize");
      var b = el("button", { class: "btn primary", style: "width:100%;margin-top:8px", on: { click: scanProject } }, UIx.icon("search") + "Scan project (missing, unused, duplicates, large)");
      v.appendChild(b);
      v.appendChild(el("div", { id: "scanOut" }));
    },
    export: function (v) {
      v.appendChild(el("h2", {}, "Social Export"));
      v.appendChild(el("p", { class: "sub" }, "Makes a new comp for the platform from the active comp. Your original comp and footage are not changed. Platforms re-encode uploads; MESH prepares a clean, correct source."));
      var c = el("div", { class: "card glass" });
      c.innerHTML =
        '<div class="row" style="margin-bottom:6px"><div class="field"><label>Profile</label><select id="soProfile" class="input">' +
        '<option value="1080x1920|TikTok-Shorts">TikTok / Shorts / Reels 1080x1920</option><option value="1920x1080|YouTube">YouTube 1920x1080</option>' +
        '<option value="1080x1080|Square">Square 1080x1080</option><option value="1080x1350|Portrait 4x5">Portrait 4:5 1080x1350</option><option value="3840x2160|YouTube 4K">YouTube 4K 3840x2160</option><option value="custom|Custom">Custom...</option></select></div>' +
        '<div class="field"><label>Frame rate</label><select id="soFps" class="input"><option value="">Match source</option><option value="30">30</option><option value="60">60</option><option value="24">24</option></select></div></div>' +
        '<div class="row" id="soCustom" style="margin-bottom:6px;display:none"><div class="field"><label>Width</label><input id="soW" class="input" type="number" value="1080"></div><div class="field"><label>Height</label><input id="soH" class="input" type="number" value="1920"></div></div>' +
        '<div class="row" style="margin-bottom:6px"><div class="seg" id="soMode"><button class="on" data-m="fill">Fill</button><button data-m="fit">Fit</button></div><label class="small"><input id="soBlur" type="checkbox" checked> Blurred background (Fit)</label></div>' +
        '<div class="section-title">Adjustment layer (optional)</div>' +
        '<div class="row small" style="margin-bottom:6px"><label><input id="soAdjust" type="checkbox"> Add finishing layer on top</label></div>' +
        '<div class="row small" style="margin-bottom:6px">' + ["sharpen", "vibrance", "glow", "curves", "lumetri", "blur", "chroma"].map(function (k) { return '<label><input id="fx_' + k + '" type="checkbox"' + (k === "sharpen" || k === "vibrance" ? " checked" : "") + "> " + k + "</label>"; }).join(" ") + '</div>' +
        '<div class="row" style="margin-bottom:6px"><div class="field"><label>Sharpen amount</label><input id="shAmt" class="input" type="number" value="12"></div></div>' +
        '<div class="section-title">Render</div>' +
        '<div class="row" style="margin-bottom:6px"><label class="small"><input id="soQueue" type="checkbox" checked> Add to Render Queue</label></div>' +
        '<div class="row" style="margin-bottom:6px"><div class="field"><label>Output module template</label><select id="omTpl" class="input"><option value="">Best H.264 available</option></select></div></div>' +
        '<div class="row" style="margin-bottom:6px"><div class="field grow"><label>Output folder</label><input id="soOut" class="input" readonly placeholder="AE default"></div><button class="btn" id="soPick" style="align-self:flex-end">...</button></div>';
      v.appendChild(c);
      var mode = "fill";
      c.querySelectorAll("#soMode button").forEach(function (b) { b.addEventListener("click", function () { mode = b.getAttribute("data-m"); c.querySelectorAll("#soMode button").forEach(function (x) { x.classList.toggle("on", x === b); }); }); });
      $("soProfile").addEventListener("change", function () { $("soCustom").style.display = $("soProfile").value.indexOf("custom") === 0 ? "" : "none"; });
      $("soOut").value = S.settings().exportPath || "";
      $("soPick").addEventListener("click", function () { var d = S.pickFolder("Output folder"); if (d) { S.settings().exportPath = d; S.saveSettings(); $("soOut").value = d; } });
      UIx.call("omTemplates").then(function (list) { var s = $("omTpl"); if (!s) return; list.forEach(function (t) { s.appendChild(el("option", { value: t }, UIx.esc(t))); }); }, function () {});
      var go1 = el("button", { class: "btn primary", style: "width:100%", on: { click: function () {
        if (!S.allowed("social-export")) { UIx.toast("Social Export needs PRO", "err"); return; }
        var p = $("soProfile").value.split("|"), wh = p[0] === "custom" ? [$("soW").value, $("soH").value] : p[0].split("x");
        UIx.run("socialComp", { w: wh[0], h: wh[1], label: p[1], fps: $("soFps").value, mode: mode, blurBg: chk("soBlur"), adjust: chk("soAdjust"), stack: finishStack(), sharpen: val("shAmt", 12), queue: chk("soQueue"), template: str("omTpl"), out: S.settings().exportPath || "" });
      } } }, UIx.icon("export") + "Create export comp");
      v.appendChild(go1);
      section(v, "export", "Render", "Render tools");
      v.appendChild(el("p", { class: "sub", style: "margin-top:8px" }, "After rendering, check the file in the Render Queue panel. MESH never uploads anything."));
    },
    optimize: function (v) { optimizerView(v); },
    settings: function (v) { settingsView(v); }
  };

  function lockedCard(name) { return el("div", { class: "card glass" }, "<b>" + UIx.esc(name) + "</b> is part of MESH WORKFLOW PRO. <a href='#' onclick='return false' class='muted'>Settings &gt; License</a>"); }

  function buildSidebar() {
    var sb = $("sidebar"), order = S.settings().tabOrder || [], tabs = TABS.slice();
    tabs.sort(function (a, b) { var ia = order.indexOf(a.id), ib = order.indexOf(b.id); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    sb.innerHTML = "";
    tabs.forEach(function (t) { sb.appendChild(el("button", { class: "side-btn" + (t.id === current ? " on" : ""), title: t.label, "data-tab": t.id, on: { click: function () { go(t.id); } } }, UIx.icon(t.icon))); });
  }
  function go(id) {
    current = id;
    [].forEach.call(document.querySelectorAll(".side-btn"), function (b) { b.classList.toggle("on", b.getAttribute("data-tab") === id); });
    var v = $("view"); v.innerHTML = ""; v.scrollTop = 0;
    var inner = el("div", { class: "tab-enter" }); v.appendChild(inner);
    try { VIEWS[id](inner); } catch (e) { inner.appendChild(el("div", { class: "card glass" }, "Error: " + UIx.esc(e.message))); S.log("view error " + e.stack); }
  }

  /* ------------------------------------------------------------------ command search */
  function setupSearch() {
    var inp = $("search"), box = $("searchResults"), sel = 0, hits = [];
    function render() {
      var q = inp.value.trim().toLowerCase();
      if (!q) { box.hidden = true; return; }
      hits = T.filter(function (t) { return (t.label + " " + t.s + " " + t.t).toLowerCase().indexOf(q) >= 0; }).slice(0, 12);
      TABS.forEach(function (t) { if (t.label.toLowerCase().indexOf(q) >= 0) hits.push({ tabJump: t.id, label: "Open " + t.label, icon: t.icon, s: "Tab" }); });
      box.innerHTML = ""; sel = 0;
      hits.forEach(function (h, i) {
        var r = el("div", { class: "res" + (i === 0 ? " on" : "") }, UIx.icon(h.icon) + "<span>" + UIx.esc(h.label) + "</span><small>" + UIx.esc(h.s) + "</small>");
        r.addEventListener("mousedown", function (e) { e.preventDefault(); pick(i); });
        box.appendChild(r);
      });
      box.hidden = !hits.length;
    }
    function pick(i) { var h = hits[i]; if (!h) return; inp.value = ""; box.hidden = true; inp.blur(); if (h.tabJump) go(h.tabJump); else runTool(h); }
    inp.addEventListener("input", render);
    inp.addEventListener("blur", function () { setTimeout(function () { box.hidden = true; }, 120); });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length; [].forEach.call(box.children, function (c, i) { c.classList.toggle("on", i === sel); }); }
      if (e.key === "Enter") pick(sel);
      if (e.key === "Escape") { inp.value = ""; box.hidden = true; }
    });
    document.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); inp.focus(); } });
  }

  /* ------------------------------------------------------------------ beat tap */
  function beatTap() {
    var wrap = el("div", { class: "card glass" }), audio = new Audio(), src = null, taps = [];
    wrap.innerHTML = '<p class="small muted" style="margin:0 0 6px">1. Select the music layer &nbsp;2. Load &nbsp;3. Play and tap <b>T</b> or click the pad on every beat &nbsp;4. Add markers.</p>';
    var r = el("div", { class: "row", style: "margin-bottom:6px" });
    var loadB = el("button", { class: "btn grow" }, UIx.icon("download") + "Load selected layer");
    var playB = el("button", { class: "btn" }, UIx.icon("play"));
    var offset = el("input", { class: "input num", type: "number", value: "0", title: "Latency offset in ms (negative = earlier)" });
    r.appendChild(loadB); r.appendChild(playB); r.appendChild(el("span", { class: "small muted" }, "ms")); r.appendChild(offset);
    wrap.appendChild(r);
    var pad = el("div", { class: "tap-pad", tabindex: "0" }, "TAP");
    wrap.appendChild(pad);
    var list = el("div", { class: "taps", style: "margin-top:6px" }, "No taps yet");
    wrap.appendChild(list);
    var r2 = el("div", { class: "row", style: "margin-top:6px" });
    var tgt = el("select", { class: "input", style: "width:auto" }, '<option value="comp">Comp markers</option><option value="layer">Layer markers</option>');
    r2.appendChild(tgt);
    r2.appendChild(el("button", { class: "btn", on: { click: function () { taps = []; show(); } } }, "Clear"));
    r2.appendChild(el("button", { class: "btn primary grow", on: { click: commit } }, "Add " + "markers"));
    wrap.appendChild(r2);
    loadB.addEventListener("click", function () {
      UIx.call("audioSource").then(function (d) {
        src = d; audio.src = S.fileUrl(d.path); taps = []; show();
        UIx.toast("Loaded " + S.path.basename(d.path), "ok");
      }, function (e) { UIx.toast(e.message, "err"); });
    });
    playB.addEventListener("click", function () { if (!src) { UIx.toast("Load a layer first", "err"); return; } if (audio.paused) { audio.play().catch(function (e) { UIx.toast("Cannot play this file here: " + e.message, "err"); }); pad.focus(); } else audio.pause(); });
    audio.onplay = function () { playB.innerHTML = UIx.icon("pause"); };
    audio.onpause = function () { playB.innerHTML = UIx.icon("play"); };
    function hit() {
      if (!src || audio.paused) return;
      taps.push(Math.max(0, audio.currentTime + (parseFloat(offset.value) || 0) / 1000));
      pad.classList.add("hit"); setTimeout(function () { pad.classList.remove("hit"); }, 90); show();
    }
    pad.addEventListener("pointerdown", hit);
    pad.addEventListener("keydown", function (e) { if (e.key === "t" || e.key === "T" || e.key === " ") { e.preventDefault(); hit(); } });
    function show() { list.textContent = taps.length ? taps.length + " taps: " + taps.map(function (t) { return t.toFixed(2); }).join("  ") : "No taps yet"; }
    function commit() {
      if (!taps.length || !src) { UIx.toast("Tap some beats first", "err"); return; }
      /* source time -> comp time: start + t / (stretch/100) */
      var times = taps.map(function (t) { return src.startTime + t * (src.stretch / 100); });
      UIx.run("markersAt", { times: times, target: tgt.value, label: markerColor() });
    }
    return wrap;
  }

  /* ------------------------------------------------------------------ project scan */
  function scanProject() {
    var out = $("scanOut");
    if (!out) return;
    out.innerHTML = "<div class='card glass' style='margin-top:8px;text-align:center'><div class='spinner' style='margin:6px auto'></div>Scanning...</div>";
    UIx.call("scanProject").then(function (r) {
      out.innerHTML = "";
      var card = el("div", { class: "card glass", style: "margin-top:8px" });
      card.appendChild(el("div", { class: "small muted" }, r.items + " project items scanned"));
      function group(title, arr, kind, deletable, fmt) {
        var g = el("div", { class: "scan-group" });
        g.appendChild(el("h4", {}, UIx.esc(title) + " <span class='chip " + (arr.length ? kind : "ok") + "'>" + arr.length + "</span>"));
        if (arr.length) {
          var l = el("div", { class: "scan-list" });
          arr.forEach(function (x) { l.appendChild(el("label", { title: x.path || "" }, (deletable ? "<input type='checkbox' data-id='" + x.id + "'>" : "• ") + UIx.esc(fmt ? fmt(x) : x.name))); });
          g.appendChild(l);
          if (deletable) g.appendChild(el("button", { class: "btn danger", style: "margin-top:4px", on: { click: function () {
            var ids = [].map.call(l.querySelectorAll("input:checked"), function (c) { return c.getAttribute("data-id"); });
            if (!ids.length) { UIx.toast("Tick the items to remove", "err"); return; }
            UIx.confirm("Remove " + ids.length + " item(s)?", "<p>They are removed from the project only (files on disk stay). Edit &gt; Undo brings them back.</p>", "Remove", true).then(function (ok) { if (ok) UIx.run("deleteItems", { ids: ids }).then(scanProject); });
          } } }, "Remove ticked"));
        }
        card.appendChild(g);
      }
      group("Missing footage", r.missing, "err", false, function (x) { return x.name + "  -  " + x.path; });
      group("Unused footage", r.unusedFootage, "warn", true);
      group("Unused compositions", r.unusedComps, "warn", true, function (x) { return x.name + " (" + x.layers + " layers)"; });
      group("Duplicate imports", r.duplicates, "warn", true, function (x) { return x.name + "  -  " + x.path; });
      group("Large files (>500 MB)", r.large, "warn", false, function (x) { return x.name + " - " + x.mb + " MB"; });
      group("Empty folders", r.emptyFolders, "warn", true);
      out.appendChild(card);
    }, function (e) { out.innerHTML = ""; UIx.toast(e.message, "err"); });
  }

  /* ------------------------------------------------------------------ optimizer */
  function optimizerView(v) {
    v.appendChild(el("h2", {}, "Optimizer"));
    v.appendChild(el("p", { class: "sub" }, "Real actions only. You see every step before it runs. Nothing is deleted without your OK, no process is killed."));
    var hero = el("div", { class: "card glass opt-hero" });
    hero.innerHTML = "<div class='big' id='optRing'><span id='optPct'>GO</span></div><div id='optMsg' class='muted small'>Purges AE caches, then the MESH Manager cleans temp files, switches to the High performance power plan and gives AE higher priority - with a blurred overlay over After Effects.</div><div class='steps' id='optSteps'></div>";
    v.appendChild(hero);
    var opts = el("div", { class: "card glass" });
    opts.innerHTML = "<div class='section-title' style='margin-top:0'>Steps</div>" +
      "<label class='small'><input type='checkbox' id='o_purge' checked> Purge AE memory + disk cache</label><br>" +
      "<label class='small'><input type='checkbox' id='o_save' checked> Save project first</label><br>" +
      "<label class='small'><input type='checkbox' id='o_temp' checked> Clean Windows temp files older than 24h (Manager)</label><br>" +
      "<label class='small'><input type='checkbox' id='o_media' checked> Clean Adobe Media Cache (Manager)</label><br>" +
      "<label class='small'><input type='checkbox' id='o_power' checked> High performance power plan (Manager, can be undone)</label><br>" +
      "<label class='small'><input type='checkbox' id='o_prio' checked> After Effects priority: Above normal (Manager)</label><br>" +
      "<label class='small'><input type='checkbox' id='o_overlay' checked> Show blurred overlay over After Effects</label>";
    v.appendChild(opts);
    var b = el("button", { class: "btn primary", style: "width:100%;min-height:40px;font-size:13px", on: { click: optimize } }, UIx.icon("optimize") + "Optimize now");
    v.appendChild(b);
    var mon = el("div", { class: "card glass", style: "margin-top:8px", id: "monCard" }, "");
    v.appendChild(mon); renderMon();
  }
  function renderMon() {
    var m = S.monitor(), c = $("monCard");
    if (!c || !m) return;
    c.innerHTML = "<div class='section-title' style='margin-top:0'>System</div>" +
      "<div class='row small'><span class='grow'>CPU</span><b>" + (m.cpu === null ? "..." : m.cpu + "%") + "</b></div>" +
      "<div class='row small'><span class='grow'>RAM</span><b>" + m.ramUsedGb + " / " + m.ramTotalGb + " GB (" + m.ram + "%)</b></div>" +
      "<div class='row small'><span class='grow'>GPU " + UIx.esc(m.gpuName || "") + "</span><b>" + (m.gpu === null ? "N/A" : m.gpu + "%") + "</b></div>" +
      "<div class='row small'><span class='grow'>Free disk (C:)</span><b>" + (m.diskFreeGb === null || m.diskFreeGb === undefined ? "N/A" : m.diskFreeGb + " GB") + "</b></div>" +
      "<div class='row small'><span class='grow'>MESH Manager</span><b>" + (m.manager ? "<span class='chip ok'>running</span>" : "<span class='chip warn'>not running</span>") + "</b></div>";
  }
  function setOpt(pct, msg, steps) {
    var ring = $("optRing"); if (ring) ring.style.setProperty("--p", pct + "%");
    if ($("optPct")) $("optPct").textContent = pct >= 100 ? "✓" : pct + "%";
    if (msg && $("optMsg")) $("optMsg").textContent = msg;
    if (steps && $("optSteps")) $("optSteps").innerHTML = steps.map(function (s) { return "<div class='" + (s.state || "") + "'>" + (s.state === "done" ? "✓ " : s.state === "run" ? "… " : "• ") + UIx.esc(s.label) + (s.detail ? " - " + UIx.esc(s.detail) : "") + "</div>"; }).join("");
  }
  function optimize() {
    if (!S.allowed("optimizer")) { UIx.toast("Optimizer needs PRO", "err"); return; }
    var want = { purge: chk("o_purge"), save: chk("o_save"), temp: chk("o_temp"), media: chk("o_media"), power: chk("o_power"), prio: chk("o_prio"), overlay: chk("o_overlay") };
    var list = [];
    if (want.save) list.push("Save the project"); if (want.purge) list.push("Purge AE caches");
    if (want.temp) list.push("Delete temp files older than 24h"); if (want.media) list.push("Delete Adobe Media Cache files (AE rebuilds them)");
    if (want.power) list.push("Switch power plan to High performance"); if (want.prio) list.push("Raise After Effects priority");
    UIx.confirm("Optimize now?", "<div class='list'>" + list.map(UIx.esc).join("<br>") + "</div>", "Optimize").then(function (ok) {
      if (!ok) return;
      setOpt(5, "Working in After Effects...", null);
      var p = Promise.resolve();
      if (want.save) p = p.then(function () { return UIx.call("saveProject").catch(function () {}); });
      if (want.purge) p = p.then(function () { return UIx.call("purge"); });
      p.then(function () {
        setOpt(25, "AE caches purged", null);
        var pcSteps = want.temp || want.media || want.power || want.prio || want.overlay;
        if (!pcSteps) { setOpt(100, "Done", null); return; }
        if (!S.managerRunning() && !S.startManager(true)) { setOpt(100, "AE steps done. Install the MESH WORKFLOW Manager for the PC steps.", null); UIx.toast("Manager not installed - only AE steps ran", "err"); return; }
        var id = S.sendRequest("optimize", { steps: want });
        var t0 = Date.now(), timer = setInterval(function () {
          var pr = S.readProgress("optimize");
          if (pr && pr.id === id) {
            setOpt(25 + Math.round(pr.percent * 0.75), pr.message, pr.steps);
            if (pr.done) { clearInterval(timer); UIx.toast(pr.message, pr.error ? "err" : "ok"); }
          } else if (Date.now() - t0 > 20000) { clearInterval(timer); setOpt(100, "The Manager did not answer. Open it once and try again.", null); }
        }, 400);
      }, function (e) { setOpt(0, e.message, null); UIx.toast(e.message, "err"); });
    });
  }

  /* ------------------------------------------------------------------ settings & license */
  function settingsView(v) {
    var st = S.settings(), lic = S.license(), did = S.deviceId();
    v.appendChild(el("h2", {}, "Settings"));
    var c = el("div", { class: "card glass" });
    var exp = lic.payload && lic.payload.exp ? new Date(lic.payload.exp).toDateString() : "lifetime";
    c.innerHTML = "<div class='section-title' style='margin-top:0'>License</div>" +
      "<div class='row'><span class='grow'>Edition</span><span class='chip " + (lic.ok ? "ok" : "") + "'>" + lic.edition + "</span></div>" +
      (lic.ok ? "<div class='row small muted'><span class='grow'>Valid until</span>" + UIx.esc(exp) + "</div>" : "<div class='small muted'>" + UIx.esc(lic.error || "") + "</div>") +
      "<div class='field' style='margin-top:6px'><label>Device ID (send this to get a license)</label><input class='input' readonly value='" + did + "' style='font-family:Consolas,monospace;font-size:10px'></div>" +
      "<div class='row' style='margin-top:6px'><button class='btn grow' id='cpDid'>Copy ID</button><button class='btn primary grow' id='waDid'>" + UIx.icon("whatsapp") + "Send on WhatsApp</button></div>" +
      "<div class='field' style='margin-top:8px'><label>Paste the WHOLE reply you received</label><textarea id='licText' class='input' rows='3' placeholder='Paste here...'></textarea></div>" +
      "<button class='btn primary' id='actBtn' style='width:100%;margin-top:6px'>Activate</button>";
    v.appendChild(c);
    $("cpDid").onclick = function () { S.copyText(did); UIx.toast("Device ID copied", "ok"); };
    $("waDid").onclick = function () {
      var msg = "Assalam o Alaikum! I want a MESH WORKFLOW license.\nDevice ID: " + did + "\nEdition: PRO";
      S.openUrl("https://wa.me/" + String(st.whatsapp).replace(/[^0-9]/g, "") + "?text=" + encodeURIComponent(msg));
    };
    $("actBtn").onclick = function () {
      var r = S.activate($("licText").value);
      if (r.ok) { UIx.toast("Activated: " + r.payload.ed, "ok"); refreshLicChip(); go("settings"); } else UIx.toast(r.error, "err");
    };
    if (lic.ok && lic.payload.exp && MWLicense.daysLeft(lic.payload) <= 7) c.insertBefore(el("div", { class: "chip warn", style: "margin-bottom:6px" }, "Expires in " + MWLicense.daysLeft(lic.payload) + " day(s)"), c.children[1]);

    var g = el("div", { class: "card glass" });
    g.innerHTML = "<div class='section-title' style='margin-top:0'>General</div>" +
      "<label class='row small'><input type='checkbox' id='setLite'" + (st.lite ? " checked" : "") + "> Low-end mode (no blur, no animations)</label>" +
      "<div class='field' style='margin-top:6px'><label>WhatsApp number for license requests</label><input id='setWa' class='input' value='" + UIx.esc(st.whatsapp) + "'></div>" +
      "<div class='row' style='margin-top:6px'><button class='btn grow' id='openData'>" + UIx.icon("folder") + "Data folder</button><button class='btn grow' id='openMgr'>Open Manager</button><button class='btn grow' id='reload'>Reload panel</button></div>";
    v.appendChild(g);
    $("setLite").onchange = function () { st.lite = this.checked; S.saveSettings(); applyLite(); };
    $("setWa").onchange = function () { st.whatsapp = this.value.trim(); S.saveSettings(); };
    $("openData").onclick = function () { S.openFolder(S.paths.data); };
    $("openMgr").onclick = function () { if (!S.startManager(false)) UIx.toast("Manager not found - run MESH_WORKFLOW_Setup.exe", "err"); };
    $("reload").onclick = function () { location.reload(); };

    /* button settings + tab order */
    var bs = el("div", { class: "card glass" });
    bs.appendChild(el("div", { class: "section-title", style: "margin-top:0" }, "Tabs order"));
    var tl = el("div");
    function drawTabs() {
      tl.innerHTML = "";
      var order = st.tabOrder && st.tabOrder.length ? st.tabOrder.slice() : TABS.map(function (t) { return t.id; });
      TABS.forEach(function (t) { if (order.indexOf(t.id) < 0) order.push(t.id); });
      order.forEach(function (id, i) {
        var t = TABS.filter(function (x) { return x.id === id; })[0]; if (!t) return;
        var r = el("div", { class: "row small", style: "padding:2px 0" }, UIx.icon(t.icon) + "<span class='grow'>" + UIx.esc(t.label) + "</span>");
        r.appendChild(el("button", { class: "btn", style: "min-height:22px;padding:2px 8px", on: { click: function () { if (i > 0) { order.splice(i - 1, 0, order.splice(i, 1)[0]); st.tabOrder = order; S.saveSettings(); drawTabs(); buildSidebar(); } } } }, "↑"));
        r.appendChild(el("button", { class: "btn", style: "min-height:22px;padding:2px 8px", on: { click: function () { if (i < order.length - 1) { order.splice(i + 1, 0, order.splice(i, 1)[0]); st.tabOrder = order; S.saveSettings(); drawTabs(); buildSidebar(); } } } }, "↓"));
        tl.appendChild(r);
      });
    }
    drawTabs(); bs.appendChild(tl);
    bs.appendChild(el("div", { class: "section-title" }, "Visible buttons"));
    var hidden = st.hiddenTools || (st.hiddenTools = []);
    var list = el("div", { class: "grid", style: "grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:2px" });
    T.forEach(function (t) {
      var lab = el("label", { class: "small" }, "<input type='checkbox'" + (hidden.indexOf(t.id) < 0 ? " checked" : "") + "> " + UIx.esc(t.label));
      lab.querySelector("input").onchange = function () { var i = hidden.indexOf(t.id); if (this.checked && i >= 0) hidden.splice(i, 1); if (!this.checked && i < 0) hidden.push(t.id); S.saveSettings(); };
      list.appendChild(lab);
    });
    bs.appendChild(list);
    v.appendChild(bs);
    v.appendChild(el("p", { class: "small muted", style: "text-align:center" }, "MESH WORKFLOW v1.1 · AE " + UIx.esc(aeVersion)));
  }

  /* ------------------------------------------------------------------ boot */
  var aeVersion = "";
  function applyLite() { document.body.classList.toggle("lite", !!S.settings().lite); }
  function refreshLicChip() {
    var l = S.license(), chip = $("licChip");
    chip.textContent = l.edition; chip.className = "chip" + (l.ok ? " ok" : "");
    chip.title = l.ok ? "Licensed" : (l.error || "");
  }
  function monitorLoop() {
    var m = S.monitor();
    if (m) {
      $("stCpu").textContent = "CPU " + (m.cpu === null ? "--" : m.cpu + "%"); $("stCpu").className = m.cpu > 90 ? "hot" : "";
      $("stRam").textContent = "RAM " + m.ram + "%"; $("stRam").className = m.ram > 90 ? "hot" : "";
      $("stGpu").textContent = "GPU " + (m.gpu === null ? "N/A" : m.gpu + "%");
    }
    if (current === "optimize") renderMon();
    setTimeout(monitorLoop, document.hidden ? 8000 : 2500);
  }
  function boot() {
    S.ensureDirs(); S.settings(); S.loadLicense();
    applyLite(); refreshLicChip(); buildSidebar(); setupSearch();
    $("btnLite").innerHTML = UIx.icon("leaf");
    $("btnLite").onclick = function () { var st = S.settings(); st.lite = !st.lite; S.saveSettings(); applyLite(); UIx.toast(st.lite ? "Low-end mode on" : "Low-end mode off", "ok"); };
    go(((S.settings().tabOrder || [])[0]) || "tools");
    UIx.call("info").then(function (i) { aeVersion = i.ae; $("stAe").textContent = i.comp ? "Comp: " + i.comp : "No comp open"; }, function (e) { $("stAe").textContent = e.message; });
    setInterval(function () { UIx.call("info").then(function (i) { $("stAe").textContent = i.comp ? "Comp: " + i.comp + " · " + i.selected + " sel" : "No comp open"; }, function () {}); }, 4000);
    monitorLoop();
    S.log("panel started");
  }
  window.MW_TOOLS = T;
  boot();
})();
