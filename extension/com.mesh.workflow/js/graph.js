/* MESH WORKFLOW panel - Flow curve editor (2-key bezier -> AE speed/influence). */
(function () {
  "use strict";
  var BUILTIN = [
    { name: "Ease In Out", c: [0.42, 0, 0.58, 1] }, { name: "Ease In", c: [0.42, 0, 1, 1] }, { name: "Ease Out", c: [0, 0, 0.58, 1] },
    { name: "Sine", c: [0.37, 0, 0.63, 1] }, { name: "Cubic", c: [0.65, 0, 0.35, 1] }, { name: "Quint", c: [0.83, 0, 0.17, 1] },
    { name: "Expo", c: [0.87, 0, 0.13, 1] }, { name: "Fast Ease", c: [0.7, 0, 0.2, 1] }, { name: "Snap Out", c: [0.05, 0.8, 0.2, 1] },
    { name: "Back Out", c: [0.34, 1.45, 0.64, 1] }, { name: "Anticipate", c: [0.36, -0.4, 0.6, 1] }, { name: "Linear", c: [0, 0, 1, 1], linear: true }
  ];

  function svgCurve(c) {
    var y = function (v) { return 30 - v * 24; };
    return '<svg viewBox="-4 0 52 34"><path d="M2 ' + y(0) + ' C ' + (2 + c[0] * 40) + ' ' + y(c[1]) + ' ' + (2 + c[2] * 40) + ' ' + y(c[3]) + ' 42 ' + y(1) + '" fill="none" stroke="#cdbcff" stroke-width="2"/></svg>';
  }

  function mount(root) {
    var UIx = window.UI, el = UIx.el, st = window.S.settings();
    var cur = [0.42, 0, 0.58, 1], side = "both", drag = -1;
    root.innerHTML = "";
    var card = el("div", { class: "card glass" });
    var canvas = el("canvas", { id: "graphCanvas", width: 600, height: 600 });
    var field = el("input", { class: "input", style: "font-family:Consolas,monospace", title: "x1, y1, x2, y2" });
    var segEl = el("div", { class: "seg" });
    ["out", "both", "in"].forEach(function (s) {
      segEl.appendChild(el("button", { "data-s": s, class: s === side ? "on" : "", on: { click: function () { side = s; [].forEach.call(segEl.children, function (b) { b.classList.toggle("on", b.getAttribute("data-s") === s); }); } } }, s === "out" ? "Out" : s === "in" ? "In" : "Both"));
    });
    card.appendChild(el("div", { class: "graph-wrap" })).appendChild(canvas);
    var r1 = el("div", { class: "row", style: "margin-top:8px" });
    r1.appendChild(field); card.appendChild(r1);
    var r2 = el("div", { class: "row", style: "margin-top:6px" });
    r2.appendChild(segEl);
    r2.appendChild(el("button", { class: "btn primary grow", on: { click: apply } }, UIx.icon("ease") + "Apply Ease"));
    r2.appendChild(el("button", { class: "btn", title: "Read the curve from the selected keyframe", on: { click: readKeys } }, UIx.icon("eye")));
    r2.appendChild(el("button", { class: "btn", title: "Save as preset", on: { click: savePreset } }, UIx.icon("save")));
    card.appendChild(r2);
    root.appendChild(card);
    root.appendChild(el("div", { class: "section-title" }, "Presets"));
    var presetsEl = el("div", { class: "curve-presets stagger" });
    root.appendChild(presetsEl);
    var r3 = el("div", { class: "row", style: "margin-top:8px" });
    r3.appendChild(el("button", { class: "btn grow", on: { click: exportPresets } }, UIx.icon("upload") + "Export"));
    r3.appendChild(el("button", { class: "btn grow", on: { click: importPresets } }, UIx.icon("download") + "Import"));
    root.appendChild(r3);

    function renderPresets() {
      presetsEl.innerHTML = "";
      BUILTIN.concat(st.curvePresets || []).forEach(function (p, i) {
        var d = el("div", { class: "cp", title: p.c.join(", ") }, svgCurve(p.c) + UIx.esc(p.name));
        d.addEventListener("click", function () { if (p.linear) { UIx.run("ease", { type: "linear" }); } set(p.c.slice()); });
        if (i >= BUILTIN.length) {
          var x = el("span", { class: "x", title: "Delete" }, "x");
          x.addEventListener("click", function (e) { e.stopPropagation(); st.curvePresets.splice(i - BUILTIN.length, 1); window.S.saveSettings(); renderPresets(); });
          d.appendChild(x);
        }
        presetsEl.appendChild(d);
      });
    }
    function set(c) { cur = c.map(function (v) { return Math.round(v * 1000) / 1000; }); field.value = cur.join(", "); draw(); }
    field.addEventListener("change", function () {
      var v = field.value.split(/[,\s]+/).filter(Boolean).map(parseFloat);
      if (v.length === 4 && v.every(isFinite)) set([clamp(v[0], 0, 1), v[1], clamp(v[2], 0, 1), v[3]]); else UIx.toast("Use 4 numbers: x1, y1, x2, y2", "err");
    });
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    /* coordinate mapping with room for overshoot (-0.5 .. 1.5) */
    var PAD = 70;
    function X(v) { return PAD + v * (canvas.width - 2 * PAD); }
    function Y(v) { return canvas.height - PAD - v * (canvas.height - 2 * PAD); }
    function draw() {
      var g = canvas.getContext("2d"), w = canvas.width, h = canvas.height, i;
      g.clearRect(0, 0, w, h);
      g.strokeStyle = "rgba(205,188,255,.08)"; g.lineWidth = 1;
      for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(X(i / 4), Y(0)); g.lineTo(X(i / 4), Y(1)); g.stroke(); g.beginPath(); g.moveTo(X(0), Y(i / 4)); g.lineTo(X(1), Y(i / 4)); g.stroke(); }
      g.strokeStyle = "rgba(205,188,255,.25)"; g.strokeRect(X(0), Y(1), X(1) - X(0), Y(0) - Y(1));
      g.strokeStyle = "rgba(255,122,217,.7)"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(cur[0]), Y(cur[1])); g.moveTo(X(1), Y(1)); g.lineTo(X(cur[2]), Y(cur[3])); g.stroke();
      var grad = g.createLinearGradient(X(0), 0, X(1), 0); grad.addColorStop(0, "#9b6bff"); grad.addColorStop(1, "#ff7ad9");
      g.strokeStyle = grad; g.lineWidth = 7; g.shadowColor = "rgba(155,107,255,.8)"; g.shadowBlur = 18;
      g.beginPath(); g.moveTo(X(0), Y(0)); g.bezierCurveTo(X(cur[0]), Y(cur[1]), X(cur[2]), Y(cur[3]), X(1), Y(1)); g.stroke();
      g.shadowBlur = 0;
      [[0, 0, "#cdbcff", 9], [1, 1, "#cdbcff", 9], [cur[0], cur[1], "#ff7ad9", 15], [cur[2], cur[3], "#ff7ad9", 15]].forEach(function (p) {
        g.fillStyle = p[2]; g.beginPath(); g.arc(X(p[0]), Y(p[1]), p[3], 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#15131d"; g.lineWidth = 3; g.stroke();
      });
    }
    function pos(e) {
      var r = canvas.getBoundingClientRect(), sx = canvas.width / r.width, sy = canvas.height / r.height;
      var px = (e.clientX - r.left) * sx, py = (e.clientY - r.top) * sy;
      return [(px - PAD) / (canvas.width - 2 * PAD), (canvas.height - PAD - py) / (canvas.height - 2 * PAD)];
    }
    canvas.addEventListener("pointerdown", function (e) {
      var p = pos(e), d1 = Math.hypot(p[0] - cur[0], p[1] - cur[1]), d2 = Math.hypot(p[0] - cur[2], p[1] - cur[3]);
      drag = d1 < d2 ? 0 : 2; canvas.setPointerCapture(e.pointerId); move(e);
    });
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", function () { drag = -1; });
    function move(e) {
      if (drag < 0) return;
      var p = pos(e);
      cur[drag] = clamp(p[0], 0, 1); cur[drag + 1] = clamp(p[1], -0.6, 1.6);
      if (e.shiftKey) cur[drag + 1] = drag === 0 ? 0 : 1; /* Shift = flat handle */
      set(cur);
    }
    function apply() { UIx.run("ease", { type: "curve", x1: cur[0], y1: cur[1], x2: cur[2], y2: cur[3], side: side }); }
    function readKeys() { UIx.call("readCurve").then(function (c) { set([clamp(c.x1, 0, 1), c.y1, clamp(c.x2, 0, 1), c.y2]); UIx.toast("Curve read from keyframes", "ok"); }, function (e) { UIx.toast(e.message, "err"); }); }
    function savePreset() {
      UIx.modal("Save curve preset", '<input id="cpName" class="input" placeholder="Preset name">', [{ label: "Cancel", value: false }, { label: "Save", kind: "primary", value: true }]).then(function (ok) {
        var n = ok && document.getElementById("cpName") ? document.getElementById("cpName").value.trim() : "";
        if (!ok) return;
        st.curvePresets = st.curvePresets || [];
        st.curvePresets.push({ name: n || "Curve " + (st.curvePresets.length + 1), c: cur.slice() });
        window.S.saveSettings(); renderPresets(); UIx.toast("Preset saved", "ok");
      });
    }
    function exportPresets() {
      var dir = window.S.pickFolder("Export curve presets to...");
      if (!dir) return;
      var f = window.S.path.join(dir, "MESH_curves.json");
      window.S.writeJSON(f, { mesh: "curves", v: 1, presets: st.curvePresets || [] });
      UIx.toast("Exported to " + f, "ok");
    }
    function importPresets() {
      var files = window.S.pickFiles("Import curve presets", ["json"]);
      if (!files.length) return;
      var d = window.S.readJSON(files[0], null);
      if (!d || !d.presets) { UIx.toast("Not a MESH curves file", "err"); return; }
      st.curvePresets = (st.curvePresets || []).concat(d.presets.filter(function (p) { return p && p.c && p.c.length === 4; }));
      window.S.saveSettings(); renderPresets(); UIx.toast("Imported " + d.presets.length + " preset(s)", "ok");
    }
    renderPresets(); set(cur);
  }

  window.Graph = { mount: mount, presets: BUILTIN };
})();
