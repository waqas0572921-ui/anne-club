/* MESH WORKFLOW v1.1 - After Effects host script.
 * ExtendScript = ES3: no let/const, no arrow functions, no JSON object, no Array.map/forEach.
 * Panel calls MW_call("fn", "<args as JS object literal>").
 * Replies start with OK:, DATA: (JSON text) or ERR:.
 * Every function that changes the project runs inside ONE undo group.
 * Functions marked noUndo = true only read. */

var MW = {};

/* ---------------------------------------------------------------- helpers */
function MW_q(s) {
    return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r/g, "\\r").replace(/\n/g, "\\n").replace(/\t/g, "\\t") + '"';
}
function MW_json(v) {
    var i, out, k;
    if (v === null || v === undefined) return "null";
    if (typeof v === "number") return isFinite(v) ? String(v) : "null";
    if (typeof v === "boolean") return v ? "true" : "false";
    if (typeof v === "string") return MW_q(v);
    if (v instanceof Array) {
        out = [];
        for (i = 0; i < v.length; i++) out.push(MW_json(v[i]));
        return "[" + out.join(",") + "]";
    }
    out = [];
    for (k in v) if (v.hasOwnProperty(k)) out.push(MW_q(k) + ":" + MW_json(v[k]));
    return "{" + out.join(",") + "}";
}
function MW_data(v) { return "DATA:" + MW_json(v); }

function MW_call(fn, argStr) {
    var a, f, r, undo;
    try {
        a = (argStr && argStr.length) ? eval("(" + argStr + ")") : {};
        f = MW[fn];
        if (!f) return "ERR:Unknown tool " + fn;
        undo = !f.noUndo;
        if (undo) app.beginUndoGroup("MESH: " + fn);
        try { r = f(a || {}); }
        finally { if (undo) app.endUndoGroup(); }
        if (r === undefined || r === null) return "OK:Done";
        return String(r);
    } catch (e) {
        return "ERR:" + (e && e.message ? e.message : String(e));
    }
}

function MW_comp() {
    var c = app.project.activeItem;
    if (!(c && c instanceof CompItem)) throw new Error("Open a composition first");
    return c;
}
function MW_sel(c, min) {
    var s = c.selectedLayers;
    if (s.length < (min || 1)) throw new Error(min > 1 ? "Select at least " + min + " layers" : "Select at least one layer");
    return s;
}
function MW_byIndex(layers) {
    var a = [], i;
    for (i = 0; i < layers.length; i++) a.push(layers[i]);
    a.sort(function (x, y) { return x.index - y.index; });
    return a;
}
function MW_frame(c) { return c.frameDuration; }
function MW_tr(l) { return l.property("ADBE Transform Group"); }
function MW_isAV(l) { return (l instanceof AVLayer) || (l instanceof TextLayer) || (l instanceof ShapeLayer); }
function MW_hex(h) {
    h = String(h || "#000000").replace("#", "");
    return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255];
}
function MW_selProps(l) {
    var out = [], p = l.selectedProperties, i;
    for (i = 0; i < p.length; i++) {
        if (p[i].propertyType === PropertyType.PROPERTY && p[i].propertyValueType !== PropertyValueType.NO_VALUE) out.push(p[i]);
    }
    return out;
}
function MW_allSelProps(c) {
    var s = c.selectedLayers, out = [], i, j, p;
    for (i = 0; i < s.length; i++) {
        p = MW_selProps(s[i]);
        for (j = 0; j < p.length; j++) out.push(p[j]);
    }
    if (!out.length) throw new Error("Select animated properties or keyframes in the timeline");
    return out;
}

/* ---------------------------------------------------------------- info */
MW.info = function () {
    var c = app.project.activeItem, isComp = c && c instanceof CompItem;
    return MW_data({
        ae: app.version, build: app.buildName,
        project: app.project.file ? app.project.file.name : "(unsaved)",
        comp: isComp ? c.name : null,
        w: isComp ? c.width : 0, h: isComp ? c.height : 0, fps: isComp ? c.frameRate : 0,
        time: isComp ? c.time : 0,
        selected: isComp ? c.selectedLayers.length : 0,
        markerLabel: MW_markerLabelSupported()
    });
};
MW.info.noUndo = true;

/* ---------------------------------------------------------------- create */
MW.createNull = function (a) {
    var c = MW_comp(), n = Math.max(1, Math.min(50, parseInt(a.count, 10) || 1)), i, l;
    for (i = 0; i < n; i++) {
        l = c.layers.addNull(c.duration);
        l.name = n > 1 ? "Null " + (i + 1) : "Null";
        l.startTime = 0;
    }
    return "OK:" + n + " null(s) created";
};
MW.createAdjustment = function () {
    var c = MW_comp(), s = c.selectedLayers, l = c.layers.addSolid([1, 1, 1], "Adjustment Layer", c.width, c.height, c.pixelAspect, c.duration);
    l.adjustmentLayer = true;
    if (s.length) l.moveBefore(MW_byIndex(s)[0]);
    return "OK:Adjustment layer created";
};
MW.createSolid = function (a) {
    var c = MW_comp();
    c.layers.addSolid(MW_hex(a.color || "#9b6bff"), a.name || "Solid", c.width, c.height, c.pixelAspect, c.duration);
    return "OK:Solid created";
};
MW.createBG = function (a) {
    var c = MW_comp(), l = c.layers.addSolid(MW_hex(a.color || "#0c0b11"), "BG", c.width, c.height, c.pixelAspect, c.duration);
    l.moveToEnd();
    l.locked = true;
    return "OK:Background added at the bottom (locked)";
};
MW.createCamera = function () {
    var c = MW_comp();
    c.layers.addCamera("Camera", [c.width / 2, c.height / 2]);
    return "OK:Camera created";
};
MW.createLight = function () {
    var c = MW_comp(), l = c.layers.addLight("Light", [c.width / 2, c.height / 2]);
    l.lightType = LightType.POINT;
    return "OK:Light created";
};
MW.createText = function (a) {
    var c = MW_comp(), l = c.layers.addText(a.text || "MESH WORKFLOW"), src = l.property("ADBE Text Properties").property("ADBE Text Document"), d = src.value;
    d.fontSize = a.size || 96;
    d.fillColor = MW_hex(a.color || "#ffffff");
    d.justification = ParagraphJustification.CENTER_JUSTIFY;
    src.setValue(d);
    MW_centerAnchor(l, c.time);
    MW_tr(l).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
    return "OK:Text layer created";
};
MW.createShape = function (a) {
    var c = MW_comp(), l = c.layers.addShape(), kind = a.kind || "rect";
    var grp = l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    grp.name = kind === "ellipse" ? "Ellipse" : (kind === "polygon" ? "Polygon" : "Rectangle");
    var cont = grp.property("ADBE Vectors Group"), shp;
    if (kind === "ellipse") {
        shp = cont.addProperty("ADBE Vector Shape - Ellipse");
        shp.property("ADBE Vector Ellipse Size").setValue([400, 400]);
    } else if (kind === "polygon") {
        shp = cont.addProperty("ADBE Vector Shape - Star");
        shp.property("ADBE Vector Star Type").setValue(2);
        shp.property("ADBE Vector Star Points").setValue(6);
        shp.property("ADBE Vector Star Outer Radius").setValue(220);
    } else {
        shp = cont.addProperty("ADBE Vector Shape - Rect");
        shp.property("ADBE Vector Rect Size").setValue([600, 340]);
        shp.property("ADBE Vector Rect Roundness").setValue(a.round || 0);
    }
    var fill = cont.addProperty("ADBE Vector Graphic - Fill");
    fill.property("ADBE Vector Fill Color").setValue(MW_hex(a.color || "#9b6bff"));
    if (a.stroke) {
        var st = cont.addProperty("ADBE Vector Graphic - Stroke");
        st.property("ADBE Vector Stroke Width").setValue(a.stroke);
    }
    l.name = grp.name;
    MW_tr(l).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
    return "OK:" + grp.name + " shape created";
};
MW.createComp = function (a) {
    var w = parseInt(a.w, 10) || 1920, h = parseInt(a.h, 10) || 1080, fps = parseFloat(a.fps) || 30, d = parseFloat(a.dur) || 10;
    var c = app.project.items.addComp(a.name || ("Comp " + w + "x" + h), w, h, 1, d, fps);
    c.openInViewer();
    return "OK:Composition " + c.name + " created";
};
MW.safeGuides = function () {
    var c = MW_comp(), l = c.layers.addShape(), root = l.property("ADBE Root Vectors Group"), k, g, cont, r, st;
    var sizes = [[0.9, "Action safe 90%"], [0.8, "Title safe 80%"]];
    for (k = 0; k < sizes.length; k++) {
        g = root.addProperty("ADBE Vector Group"); g.name = sizes[k][1];
        cont = g.property("ADBE Vectors Group");
        r = cont.addProperty("ADBE Vector Shape - Rect");
        r.property("ADBE Vector Rect Size").setValue([c.width * sizes[k][0], c.height * sizes[k][0]]);
        st = cont.addProperty("ADBE Vector Graphic - Stroke");
        st.property("ADBE Vector Stroke Color").setValue(MW_hex("#ff7ad9"));
        st.property("ADBE Vector Stroke Width").setValue(2);
    }
    l.name = "MESH Safe Guides";
    l.guideLayer = true;
    l.locked = true;
    MW_tr(l).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
    return "OK:Safe-area guides added (guide layer, not rendered)";
};

/* ---------------------------------------------------------------- align & anchor */
function MW_bounds(l, t) {
    /* Comp-space bounds for an unparented, unrotated 2D layer. */
    var r = l.sourceRectAtTime(t, false), tr = MW_tr(l);
    var ap = tr.property("ADBE Anchor Point").valueAtTime(t, false), p = tr.property("ADBE Position").valueAtTime(t, false), s = tr.property("ADBE Scale").valueAtTime(t, false);
    var sx = s[0] / 100, sy = s[1] / 100;
    var x1 = p[0] + (r.left - ap[0]) * sx, y1 = p[1] + (r.top - ap[1]) * sy;
    var x2 = x1 + r.width * sx, y2 = y1 + r.height * sy;
    return { l: Math.min(x1, x2), t: Math.min(y1, y2), r: Math.max(x1, x2), b: Math.max(y1, y2) };
}
function MW_shiftPos(l, dx, dy) {
    var pos = MW_tr(l).property("ADBE Position"), k, v;
    if (pos.dimensionsSeparated) {
        var px = MW_tr(l).property("ADBE Position_0"), py = MW_tr(l).property("ADBE Position_1");
        if (px.numKeys) { for (k = 1; k <= px.numKeys; k++) px.setValueAtKey(k, px.keyValue(k) + dx); } else px.setValue(px.value + dx);
        if (py.numKeys) { for (k = 1; k <= py.numKeys; k++) py.setValueAtKey(k, py.keyValue(k) + dy); } else py.setValue(py.value + dy);
        return;
    }
    if (pos.numKeys) {
        for (k = 1; k <= pos.numKeys; k++) { v = pos.keyValue(k); v[0] += dx; v[1] += dy; pos.setValueAtKey(k, v); }
    } else { v = pos.value; v[0] += dx; v[1] += dy; pos.setValue(v); }
}
MW.align = function (a) {
    var c = MW_comp(), s = MW_sel(c), i, b, dx, dy, t = c.time, skipped = 0;
    for (i = 0; i < s.length; i++) {
        if (!MW_isAV(s[i]) || s[i].parent) { skipped++; continue; }
        b = MW_bounds(s[i], t); dx = 0; dy = 0;
        if (a.to === "left") dx = -b.l;
        if (a.to === "hcenter") dx = c.width / 2 - (b.l + b.r) / 2;
        if (a.to === "right") dx = c.width - b.r;
        if (a.to === "top") dy = -b.t;
        if (a.to === "vcenter") dy = c.height / 2 - (b.t + b.b) / 2;
        if (a.to === "bottom") dy = c.height - b.b;
        if (a.to === "center") { dx = c.width / 2 - (b.l + b.r) / 2; dy = c.height / 2 - (b.t + b.b) / 2; }
        MW_shiftPos(s[i], dx, dy);
    }
    return "OK:Aligned " + (s.length - skipped) + " layer(s)" + (skipped ? " (" + skipped + " parented/non-visual skipped)" : "");
};
MW.distribute = function (a) {
    var c = MW_comp(), s = MW_sel(c, 3), t = c.time, arr = [], i, axis = a.axis === "v" ? 1 : 0;
    for (i = 0; i < s.length; i++) { var b = MW_bounds(s[i], t); arr.push({ l: s[i], c: axis ? (b.t + b.b) / 2 : (b.l + b.r) / 2 }); }
    arr.sort(function (x, y) { return x.c - y.c; });
    var first = arr[0].c, last = arr[arr.length - 1].c, step = (last - first) / (arr.length - 1);
    for (i = 1; i < arr.length - 1; i++) {
        var d = first + step * i - arr[i].c;
        MW_shiftPos(arr[i].l, axis ? 0 : d, axis ? d : 0);
    }
    return "OK:Distributed " + s.length + " layers";
};
function MW_setAnchor(l, fx, fy, t) {
    var r = l.sourceRectAtTime(t, false), tr = MW_tr(l), apP = tr.property("ADBE Anchor Point");
    var old = apP.valueAtTime(t, false), nx = r.left + r.width * fx, ny = r.top + r.height * fy;
    var dx = nx - old[0], dy = ny - old[1];
    var s = tr.property("ADBE Scale").valueAtTime(t, false), rot = tr.property("ADBE Rotate Z").valueAtTime(t, false) * Math.PI / 180;
    var sx = dx * s[0] / 100, sy = dy * s[1] / 100;
    var px = sx * Math.cos(rot) - sy * Math.sin(rot), py = sx * Math.sin(rot) + sy * Math.cos(rot);
    if (apP.numKeys) throw new Error("Anchor Point of '" + l.name + "' has keyframes - remove them first");
    var nv = old.length === 3 ? [nx, ny, old[2]] : [nx, ny];
    apP.setValue(nv);
    MW_shiftPos(l, px, py);
}
function MW_centerAnchor(l, t) { MW_setAnchor(l, 0.5, 0.5, t); }
MW.anchor = function (a) {
    var c = MW_comp(), s = MW_sel(c), i, n = 0;
    for (i = 0; i < s.length; i++) {
        if (!MW_isAV(s[i])) continue;
        MW_setAnchor(s[i], a.fx, a.fy, c.time); n++;
    }
    return "OK:Anchor moved on " + n + " layer(s); layers stay in place";
};
MW.fitLayer = function (a) {
    var c = MW_comp(), s = MW_sel(c), i, r, f, l;
    for (i = 0; i < s.length; i++) {
        l = s[i];
        if (!MW_isAV(l)) continue;
        r = l.sourceRectAtTime(c.time, false);
        if (!r.width || !r.height) continue;
        f = a.mode === "fill" ? Math.max(c.width / r.width, c.height / r.height) : Math.min(c.width / r.width, c.height / r.height);
        MW_centerAnchor(l, c.time);
        var sc = MW_tr(l).property("ADBE Scale"), v = sc.value;
        sc.setValue(v.length === 3 ? [f * 100, f * 100, v[2]] : [f * 100, f * 100]);
        var p = MW_tr(l).property("ADBE Position");
        if (!p.dimensionsSeparated && !p.numKeys) { var pv = p.value; p.setValue(pv.length === 3 ? [c.width / 2, c.height / 2, pv[2]] : [c.width / 2, c.height / 2]); }
    }
    return "OK:Layer(s) " + (a.mode === "fill" ? "fill" : "fit") + " the comp";
};
MW.resetTransform = function () {
    var c = MW_comp(), s = MW_sel(c), i, tr;
    for (i = 0; i < s.length; i++) {
        tr = MW_tr(s[i]);
        if (!MW_isAV(s[i])) continue;
        try { tr.property("ADBE Scale").setValue(s[i].threeDLayer ? [100, 100, 100] : [100, 100]); } catch (e) {}
        try { tr.property("ADBE Rotate Z").setValue(0); } catch (e2) {}
        try { tr.property("ADBE Opacity").setValue(100); } catch (e3) {}
    }
    return "OK:Scale, rotation and opacity reset (keyframed properties unchanged)";
};

/* ---------------------------------------------------------------- layers */
MW.precompose = function (a) {
    var c = MW_comp(), s = MW_byIndex(MW_sel(c)), idx = [], i;
    for (i = 0; i < s.length; i++) idx.push(s[i].index);
    var nc = c.layers.precompose(idx, a.name || (s[0].name + " Comp"), true);
    return "OK:Pre-composed " + idx.length + " layer(s) into " + nc.name;
};
MW.unprecompose = function () {
    var c = MW_comp(), s = MW_sel(c), L = s[0], src, i, nl, warn = "";
    if (!(L.source && L.source instanceof CompItem)) throw new Error("Select a pre-comp layer");
    src = L.source;
    if (L.parent) warn = " (pre-comp was parented - check positions)";
    for (i = src.numLayers; i >= 1; i--) {
        src.layer(i).copyToComp(c);
        nl = c.layer(1);
        nl.moveBefore(L);
        nl.startTime += L.startTime;
    }
    L.remove();
    return "OK:Un-precomposed " + src.numLayers + " layer(s)" + warn;
};
MW.duplicate = function () {
    var c = MW_comp(), s = MW_sel(c), i;
    for (i = 0; i < s.length; i++) s[i].duplicate();
    return "OK:Duplicated " + s.length + " layer(s)";
};
MW.sequence = function (a) {
    var c = MW_comp(), s = MW_byIndex(MW_sel(c, 2)), fd = MW_frame(c), gap = (parseFloat(a.gap) || 0) * fd, i, t, shift;
    if (a.reverse) s.reverse();
    t = s[0].inPoint;
    for (i = 0; i < s.length; i++) {
        shift = t - s[i].inPoint;
        s[i].startTime += shift;
        t = s[i].outPoint + gap;
    }
    return "OK:Sequenced " + s.length + " layers (gap " + (parseFloat(a.gap) || 0) + " frames)";
};
MW.stagger = function (a) {
    var c = MW_comp(), s = MW_byIndex(MW_sel(c, 2)), fd = MW_frame(c), step = (parseFloat(a.frames) || 2) * fd, i, base = s[0].inPoint;
    for (i = 0; i < s.length; i++) s[i].startTime += (base + step * i) - s[i].inPoint;
    return "OK:Staggered " + s.length + " layers by " + (parseFloat(a.frames) || 2) + " frames";
};
MW.trim = function (a) {
    var c = MW_comp(), s = MW_sel(c), i, t = c.time;
    for (i = 0; i < s.length; i++) {
        if (a.side === "in" && t < s[i].outPoint) s[i].inPoint = t;
        if (a.side === "out" && t > s[i].inPoint) s[i].outPoint = t;
    }
    return "OK:Trimmed " + (a.side === "in" ? "start" : "end") + " to playhead";
};
MW.split = function () {
    var c = MW_comp(), s = MW_sel(c), i, t = c.time, n = 0, d;
    for (i = 0; i < s.length; i++) {
        if (t <= s[i].inPoint || t >= s[i].outPoint) continue;
        d = s[i].duplicate();
        s[i].outPoint = t;
        d.inPoint = t;
        n++;
    }
    return "OK:Split " + n + " layer(s) at playhead";
};
MW.freeze = function () {
    var c = MW_comp(), s = MW_sel(c), i, l, tr, v, n = 0;
    for (i = 0; i < s.length; i++) {
        l = s[i];
        if (!l.canSetTimeRemapEnabled) continue;
        l.timeRemapEnabled = true;
        tr = l.property("ADBE Time Remapping");
        v = tr.valueAtTime(c.time, false);
        while (tr.numKeys) tr.removeKey(1);
        tr.setValue(v);
        n++;
    }
    return n ? "OK:Froze " + n + " layer(s) at the current frame" : "ERR:Select footage or pre-comp layers";
};
MW.stretchToComp = function () {
    var c = MW_comp(), s = MW_sel(c), i, l, n = 0;
    for (i = 0; i < s.length; i++) {
        l = s[i];
        if (!(l.source && l.source.duration > 0)) continue;
        l.stretch = 100 * c.duration / l.source.duration;
        l.startTime = 0;
        n++;
    }
    return "OK:Stretched " + n + " layer(s) to comp length";
};
MW.fitCompToLayers = function () {
    var c = MW_comp(), s = c.selectedLayers.length ? c.selectedLayers : null, i, mn = 1e9, mx = 0, L;
    var n = s ? s.length : c.numLayers;
    for (i = 0; i < n; i++) {
        L = s ? s[i] : c.layer(i + 1);
        mn = Math.min(mn, L.inPoint); mx = Math.max(mx, L.outPoint);
    }
    if (mn > 0) {
        for (i = 1; i <= c.numLayers; i++) c.layer(i).startTime -= mn;
        mx -= mn;
    }
    c.duration = mx;
    c.workAreaStart = 0; c.workAreaDuration = mx;
    return "OK:Comp length set to " + mx.toFixed(2) + "s";
};
MW.workAreaToLayers = function () {
    var c = MW_comp(), s = MW_sel(c), i, mn = 1e9, mx = 0;
    for (i = 0; i < s.length; i++) { mn = Math.min(mn, s[i].inPoint); mx = Math.max(mx, s[i].outPoint); }
    c.workAreaStart = Math.max(0, mn); c.workAreaDuration = Math.min(c.duration, mx) - c.workAreaStart;
    return "OK:Work area set to selected layers";
};
MW.moveFrames = function (a) {
    var c = MW_comp(), s = MW_sel(c), i, d = (parseFloat(a.frames) || 1) * MW_frame(c);
    for (i = 0; i < s.length; i++) s[i].startTime += d;
    return "OK:Moved " + s.length + " layer(s) by " + a.frames + " frame(s)";
};
MW.toggle = function (a) {
    var c = MW_comp(), s = MW_sel(c), i, key = a.what, v = !s[0][key];
    for (i = 0; i < s.length; i++) {
        try { s[i][key] = v; } catch (e) {}
    }
    if (key === "shy" && v) c.hideShyLayers = true;
    return "OK:" + key + " " + (v ? "on" : "off");
};
MW.parentToNull = function () {
    var c = MW_comp(), s = MW_byIndex(MW_sel(c)), i, n = c.layers.addNull(c.duration), b = { l: 1e9, t: 1e9, r: -1e9, b: -1e9 }, x;
    n.name = "MESH Controller";
    for (i = 0; i < s.length; i++) {
        if (!MW_isAV(s[i])) continue;
        try { x = MW_bounds(s[i], c.time); b.l = Math.min(b.l, x.l); b.t = Math.min(b.t, x.t); b.r = Math.max(b.r, x.r); b.b = Math.max(b.b, x.b); } catch (e) {}
    }
    if (b.l < 1e9) MW_tr(n).property("ADBE Position").setValue([(b.l + b.r) / 2, (b.t + b.b) / 2]);
    n.moveBefore(s[0]);
    for (i = 0; i < s.length; i++) if (!s[i].parent) s[i].parent = n;
    return "OK:Parented " + s.length + " layer(s) to MESH Controller";
};
MW.unparent = function () {
    var c = MW_comp(), s = MW_sel(c), i;
    for (i = 0; i < s.length; i++) s[i].parent = null;
    return "OK:Unparented " + s.length + " layer(s)";
};
MW.rename = function (a) {
    var c = MW_comp(), s = MW_byIndex(MW_sel(c)), i, n;
    for (i = 0; i < s.length; i++) {
        n = s[i].name;
        if (a.find) n = n.split(a.find).join(a.replace || "");
        if (a.base) n = a.base;
        n = (a.prefix || "") + n + (a.suffix || "");
        if (a.number) n += " " + (i + 1);
        s[i].name = n;
    }
    return "OK:Renamed " + s.length + " layer(s)";
};
MW.selectBy = function (a) {
    var c = MW_comp(), i, L, hit, n = 0;
    for (i = 1; i <= c.numLayers; i++) {
        L = c.layer(i); hit = false;
        if (a.by === "label") hit = L.label === parseInt(a.value, 10);
        if (a.by === "name") hit = L.name.toLowerCase().indexOf(String(a.value).toLowerCase()) >= 0;
        if (a.by === "type") {
            hit = (a.value === "text" && L instanceof TextLayer) || (a.value === "shape" && L instanceof ShapeLayer) ||
                  (a.value === "camera" && L instanceof CameraLayer) || (a.value === "light" && L instanceof LightLayer) ||
                  (a.value === "null" && L.nullLayer) || (a.value === "adjustment" && L.adjustmentLayer) ||
                  (a.value === "audio" && L.hasAudio && !L.hasVideo);
        }
        L.selected = hit; if (hit) n++;
    }
    return "OK:Selected " + n + " layer(s)";
};
MW.selectBy.noUndo = true;
MW.label = function (a) {
    var c = MW_comp(), s = MW_sel(c), i;
    for (i = 0; i < s.length; i++) s[i].label = parseInt(a.label, 10) || 0;
    return "OK:Label colour set";
};
MW.blend = function (a) {
    var c = MW_comp(), s = MW_sel(c), i, modes = { normal: BlendingMode.NORMAL, add: BlendingMode.ADD, screen: BlendingMode.SCREEN, multiply: BlendingMode.MULTIPLY, overlay: BlendingMode.OVERLAY, softlight: BlendingMode.SOFT_LIGHT, colordodge: BlendingMode.COLOR_DODGE, difference: BlendingMode.DIFFERENCE };
    if (!modes[a.mode]) throw new Error("Unknown blend mode");
    for (i = 0; i < s.length; i++) if (s[i].blendingMode !== undefined) s[i].blendingMode = modes[a.mode];
    return "OK:Blend mode " + a.mode;
};
MW.trackMatte = function (a) {
    var c = MW_comp(), s = MW_sel(c), L = s[0], above;
    if (L.index === 1) throw new Error("The matte must be the layer directly above - this layer is at the top");
    above = c.layer(L.index - 1);
    var types = { alpha: TrackMatteType.ALPHA, alphainv: TrackMatteType.ALPHA_INVERTED, luma: TrackMatteType.LUMA, lumainv: TrackMatteType.LUMA_INVERTED };
    L.trackMatteType = types[a.type] || TrackMatteType.ALPHA;
    return "OK:Track matte set; '" + above.name + "' is the matte";
};
MW.toggle3D = function () {
    var c = MW_comp(), s = MW_sel(c), i, v = !s[0].threeDLayer;
    for (i = 0; i < s.length; i++) if (MW_isAV(s[i])) s[i].threeDLayer = v;
    return "OK:3D " + (v ? "on" : "off");
};
MW.cameraRig = function () {
    var c = MW_comp(), cam = c.layers.addCamera("MESH Camera", [c.width / 2, c.height / 2]), n = c.layers.addNull(c.duration);
    n.name = "MESH Camera Control"; n.threeDLayer = true;
    MW_tr(n).property("ADBE Position").setValue([c.width / 2, c.height / 2, 0]);
    cam.parent = n;
    return "OK:Camera rig created (move/rotate the control null)";
};

/* ---------------------------------------------------------------- keyframes & easing */
function MW_avgSpeed(p, k1, k2, dim) {
    var dt = p.keyTime(k2) - p.keyTime(k1), v1 = p.keyValue(k1), v2 = p.keyValue(k2), d = 0, i;
    if (dt <= 0) return 0;
    if (p.propertyValueType === PropertyValueType.COLOR || p.propertyValueType === PropertyValueType.SHAPE || p.propertyValueType === PropertyValueType.CUSTOM_VALUE || p.propertyValueType === PropertyValueType.MARKER || p.propertyValueType === PropertyValueType.TEXT_DOCUMENT) return 0;
    if (p.propertyValueType === PropertyValueType.TwoD_SPATIAL || p.propertyValueType === PropertyValueType.ThreeD_SPATIAL) {
        for (i = 0; i < v1.length; i++) d += (v2[i] - v1[i]) * (v2[i] - v1[i]);
        return Math.sqrt(d) / dt;
    }
    if (v1 instanceof Array) return (v2[dim] - v1[dim]) / dt;
    return (v2 - v1) / dt;
}
function MW_easeDims(p) {
    var t = p.propertyValueType;
    if (t === PropertyValueType.TwoD_SPATIAL || t === PropertyValueType.ThreeD_SPATIAL || t === PropertyValueType.OneD || t === PropertyValueType.COLOR || t === PropertyValueType.SHAPE || t === PropertyValueType.CUSTOM_VALUE) return 1;
    if (t === PropertyValueType.TwoD) return 2;
    if (t === PropertyValueType.ThreeD) return 3;
    return 1;
}
function MW_clampInf(x) { return Math.max(0.1, Math.min(100, x)); }
/* Bezier (x1,y1,x2,y2) -> AE speed/influence. */
function MW_applyCurve(p, k, x1, y1, x2, y2, side) {
    var dims = MW_easeDims(p), inE = p.keyInTemporalEase(k), outE = p.keyOutTemporalEase(k), n = p.numKeys, d, sp;
    var newIn = [], newOut = [];
    for (d = 0; d < dims; d++) {
        newIn.push(inE[d]); newOut.push(outE[d]);
        if (side !== "in" && k < n) {
            sp = MW_avgSpeed(p, k, k + 1, d);
            newOut[d] = new KeyframeEase(x1 > 0.0001 ? sp * (y1 / x1) : 0, MW_clampInf(x1 * 100));
        }
        if (side !== "out" && k > 1) {
            sp = MW_avgSpeed(p, k - 1, k, d);
            newIn[d] = new KeyframeEase((1 - x2) > 0.0001 ? sp * ((1 - y2) / (1 - x2)) : 0, MW_clampInf((1 - x2) * 100));
        }
    }
    p.setInterpolationTypeAtKey(k, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
    p.setTemporalEaseAtKey(k, newIn, newOut);
}
MW.ease = function (a) {
    var c = MW_comp(), props = MW_allSelProps(c), i, j, p, keys, n = 0, type = a.type || "curve";
    var presets = { easy: [0.333, 0, 0.667, 1], easeIn: [0.333, 0, 1, 1], easeOut: [0, 0, 0.667, 1] };
    var cv = presets[type] || [parseFloat(a.x1), parseFloat(a.y1), parseFloat(a.x2), parseFloat(a.y2)];
    for (i = 0; i < props.length; i++) {
        p = props[i];
        if (!p.canVaryOverTime || p.numKeys < 1) continue;
        keys = p.selectedKeys.length ? p.selectedKeys : [];
        if (!keys.length) for (j = 1; j <= p.numKeys; j++) keys.push(j);
        for (j = 0; j < keys.length; j++) {
            if (type === "linear") p.setInterpolationTypeAtKey(keys[j], KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
            else if (type === "hold") p.setInterpolationTypeAtKey(keys[j], KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
            else MW_applyCurve(p, keys[j], cv[0], cv[1], cv[2], cv[3], a.side || "both");
            n++;
        }
    }
    if (!n) throw new Error("No keyframes found on the selected properties");
    return "OK:Ease applied to " + n + " keyframe(s)";
};
MW.readCurve = function () {
    /* Read speed/influence of the first two selected keys back into a bezier for the editor. */
    var c = MW_comp(), props = MW_allSelProps(c), p = props[0], k = p.selectedKeys.length ? p.selectedKeys[0] : 1;
    if (p.numKeys < 2 || k >= p.numKeys) throw new Error("Select a keyframe that has a next keyframe");
    var out = p.keyOutTemporalEase(k)[0], inn = p.keyInTemporalEase(k + 1)[0], avg = MW_avgSpeed(p, k, k + 1, 0);
    var x1 = out.influence / 100, x2 = 1 - inn.influence / 100;
    var y1 = avg ? out.speed / avg * x1 : 0, y2 = avg ? 1 - inn.speed / avg * (1 - x2) : 1;
    return MW_data({ x1: x1, y1: y1, x2: x2, y2: y2 });
};
MW.readCurve.noUndo = true;
MW.addKey = function () {
    var c = MW_comp(), props = MW_allSelProps(c), i, n = 0;
    for (i = 0; i < props.length; i++) if (props[i].canVaryOverTime) { props[i].setValueAtTime(c.time, props[i].valueAtTime(c.time, false)); n++; }
    return "OK:Keyframe added on " + n + " propert" + (n === 1 ? "y" : "ies");
};
MW.staggerKeys = function (a) {
    /* Offsets each selected layer's keyframes by i*frames (moves the layer start, keeping keys relative). */
    return MW.stagger(a);
};
MW.expression = function (a) {
    var c = MW_comp(), props = MW_allSelProps(c), i, n = 0, e = "";
    var amp = parseFloat(a.amp) || 25, freq = parseFloat(a.freq) || 3;
    var lib = {
        wiggle: "wiggle(" + freq + ", " + amp + ");",
        shake: "// MESH camera shake\nvar f=" + freq * 3 + ", a=" + amp + ";\nwiggle(f, a, 2, .6);",
        loop: "loopOut(\"cycle\");",
        pingpong: "loopOut(\"pingpong\");",
        overshoot: "// MESH overshoot\nvar amp=.06, freq=3, decay=6;\nvar n=0; if(numKeys>0){ n=nearestKey(time).index; if(key(n).time>time) n--; }\nif(n>0 && n<=numKeys){ var t=time-key(n).time; var v=velocityAtTime(key(n).time-thisComp.frameDuration/10); value + v*amp*Math.sin(freq*t*2*Math.PI)/Math.exp(decay*t); } else value;",
        bounce: "// MESH bounce\nvar e=.6, g=4000, nMax=8;\nvar n=0; if(numKeys>0){ n=nearestKey(time).index; if(key(n).time>time) n--; }\nif(n>0){ var t=time-key(n).time; var v=-velocityAtTime(key(n).time-.001)*e; var vl=length(v); var vu=(vl>0)?normalize(v):v; var tCur=0, segDur=2*vl/g, tNext=segDur, nb=1;\nwhile(tNext<t && nb<=nMax){ vl*=e; segDur*=e; tCur=tNext; tNext+=segDur; nb++; }\nif(nb<=nMax){ var dt=t-tCur; value + vu*dt*(vl-g*dt/2); } else value; } else value;",
        smooth: "smooth(.2, 5);",
        clear: ""
    };
    if (!lib.hasOwnProperty(a.kind)) throw new Error("Unknown expression preset");
    e = lib[a.kind];
    for (i = 0; i < props.length; i++) {
        if (!props[i].canSetExpression) continue;
        props[i].expression = e; n++;
    }
    return "OK:" + (a.kind === "clear" ? "Expressions removed from " : "Expression '" + a.kind + "' added to ") + n + " propert" + (n === 1 ? "y" : "ies");
};
MW.motionBlur = function () {
    var c = MW_comp(), s = MW_sel(c), i, v = !s[0].motionBlur;
    for (i = 0; i < s.length; i++) try { s[i].motionBlur = v; } catch (e) {}
    c.motionBlur = true;
    return "OK:Motion blur " + (v ? "on" : "off") + " (comp switch on)";
};

/* ---------------------------------------------------------------- markers */
function MW_markerLabelSupported() {
    try { var m = new MarkerValue(""); return typeof m.label === "number"; } catch (e) { return false; }
}
function MW_newMarker(label) {
    var m = new MarkerValue(""); /* comment stays blank - owner requirement */
    if (label && MW_markerLabelSupported()) { try { m.label = parseInt(label, 10); } catch (e) {} }
    return m;
}
function MW_markerProp(c, target) {
    if (target === "layer") {
        var s = MW_sel(c), out = [], i;
        for (i = 0; i < s.length; i++) out.push(s[i].property("ADBE Marker"));
        return out;
    }
    if (!c.markerProperty) throw new Error("Composition markers need After Effects 2017 or newer");
    return [c.markerProperty];
}
MW.addMarker = function (a) {
    var c = MW_comp(), mp = MW_markerProp(c, a.target), i;
    for (i = 0; i < mp.length; i++) mp[i].setValueAtTime(c.time, MW_newMarker(a.label));
    return "OK:Marker added" + (a.label && !MW_markerLabelSupported() ? " (marker colour not supported by this AE version)" : "");
};
MW.markersAt = function (a) {
    /* a.times = seconds in comp time */
    var c = MW_comp(), mp = MW_markerProp(c, a.target), i, j, t, n = 0;
    for (i = 0; i < a.times.length; i++) {
        t = parseFloat(a.times[i]);
        if (t < 0 || t > c.duration) continue;
        for (j = 0; j < mp.length; j++) { mp[j].setValueAtTime(t, MW_newMarker(a.label)); }
        n++;
    }
    return "OK:" + n + " marker(s) added";
};
MW.clearMarkers = function (a) {
    var c = MW_comp(), mp = MW_markerProp(c, a.target), i, n = 0;
    for (i = 0; i < mp.length; i++) while (mp[i].numKeys) { mp[i].removeKey(1); n++; }
    return "OK:Removed " + n + " marker(s)";
};
MW.jumpMarker = function (a) {
    var c = MW_comp(), mp = c.markerProperty, i, t, best = null;
    if (!mp || !mp.numKeys) throw new Error("This comp has no markers");
    for (i = 1; i <= mp.numKeys; i++) {
        t = mp.keyTime(i);
        if (a.dir === "next" && t > c.time + 1e-4 && (best === null || t < best)) best = t;
        if (a.dir === "prev" && t < c.time - 1e-4 && (best === null || t > best)) best = t;
    }
    if (best === null) return "OK:No more markers";
    c.time = best;
    return "OK:Jumped to " + best.toFixed(2) + "s";
};
MW.audioSource = function () {
    /* Returns the selected audio layer file so the panel can play it for beat tapping. */
    var c = MW_comp(), s = MW_sel(c), L = s[0];
    if (!(L.source && L.source.file)) throw new Error("Select an audio or video layer that comes from a file");
    return MW_data({ path: L.source.file.fsName, startTime: L.startTime, inPoint: L.inPoint, stretch: L.stretch, comp: c.name });
};
MW.audioSource.noUndo = true;
MW.audioFade = function (a) {
    var c = MW_comp(), s = MW_sel(c), i, lv, d = parseFloat(a.dur) || 0.5, n = 0;
    for (i = 0; i < s.length; i++) {
        if (!s[i].hasAudio) continue;
        lv = s[i].property("ADBE Audio Group").property("ADBE Audio Levels");
        if (a.side !== "out") { lv.setValueAtTime(s[i].inPoint, [-48, -48]); lv.setValueAtTime(s[i].inPoint + d, [0, 0]); }
        if (a.side !== "in") { lv.setValueAtTime(s[i].outPoint - d, [0, 0]); lv.setValueAtTime(s[i].outPoint, [-48, -48]); }
        n++;
    }
    return n ? "OK:Audio fade added to " + n + " layer(s)" : "ERR:Select layers with audio";
};
MW.audioToKeys = function () {
    var c = MW_comp(); MW_sel(c);
    var id = app.findMenuCommandId("Convert Audio to Keyframes");
    if (!id) throw new Error("Command not found in this AE language - use Animation > Keyframe Assistant");
    app.executeCommand(id);
    return "OK:Audio Amplitude layer created";
};
MW.waveform = function () {
    var id = app.findMenuCommandId("Reveal Audio Waveform") || 0;
    if (!id) return "OK:Select the audio layer and press L L in the timeline to show the waveform";
    app.executeCommand(id);
    return "OK:Waveform shown";
};
MW.waveform.noUndo = true;

/* ---------------------------------------------------------------- text */
function MW_textLayers(c) {
    var s = MW_sel(c), out = [], i;
    for (i = 0; i < s.length; i++) if (s[i] instanceof TextLayer) out.push(s[i]);
    if (!out.length) throw new Error("Select text layer(s)");
    return out;
}
function MW_slider(l, name, v) {
    var fx = l.property("ADBE Effect Parade").addProperty("ADBE Slider Control");
    fx.name = name; fx.property(1).setValue(v || 0);
    return fx.property(1);
}
MW.textPreset = function (a) {
    var c = MW_comp(), t = MW_textLayers(c), i, L, st, dur = parseFloat(a.dur) || 1, t0 = c.time, an, sel, props, base = { chars: 1, words: 3, lines: 4 };
    for (i = 0; i < t.length; i++) {
        L = t[i];
        if (a.kind === "typewriter") {
            st = MW_slider(L, "MESH Typewriter", 0);
            st.setValueAtTime(t0, 0); st.setValueAtTime(t0 + dur, 100);
            L.property("ADBE Text Properties").property("ADBE Text Document").expression =
                "var p=effect(\"MESH Typewriter\")(1)/100;\nvar s=text.sourceText;\ns.substr(0, Math.round(s.length*p));";
        } else if (a.kind === "counter") {
            st = MW_slider(L, "MESH Counter", 0);
            st.setValueAtTime(t0, parseFloat(a.from) || 0); st.setValueAtTime(t0 + dur, parseFloat(a.to) || 1000);
            L.property("ADBE Text Properties").property("ADBE Text Document").expression =
                "var v=Math.round(effect(\"MESH Counter\")(1));\nvar s=String(Math.abs(v)).replace(/\\B(?=(\\d{3})+(?!\\d))/g, \",\");\n" +
                MW_q(a.prefix || "") + " + (v<0?\"-\":\"\") + s + " + MW_q(a.suffix || "") + ";";
        } else {
            /* reveal by chars / words / lines with fade + optional slide up */
            an = L.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
            an.name = "MESH Reveal " + (a.by || "words");
            props = an.property("ADBE Text Animator Properties");
            props.addProperty("ADBE Text Opacity").setValue(0);
            if (a.slide) props.addProperty("ADBE Text Position 3D").setValue([0, 40, 0]);
            if (a.scale) props.addProperty("ADBE Text Scale 3D").setValue([60, 60, 100]);
            sel = an.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
            try { sel.property("ADBE Text Range Advanced").property("ADBE Text Range Type2").setValue(base[a.by] || 3); } catch (e) {}
            try { sel.property("ADBE Text Range Advanced").property("ADBE Text Range Shape").setValue(a.smooth ? 2 : 1); } catch (e2) {}
            var start = sel.property("ADBE Text Percent Start");
            start.setValueAtTime(t0, 0); start.setValueAtTime(t0 + dur, 100);
            start.setInterpolationTypeAtKey(1, KeyframeInterpolationType.BEZIER);
            start.setTemporalEaseAtKey(1, [new KeyframeEase(0, 33.3)], [new KeyframeEase(0, 33.3)]);
            start.setTemporalEaseAtKey(2, [new KeyframeEase(0, 75)], [new KeyframeEase(0, 33.3)]);
        }
    }
    return "OK:Text preset '" + (a.kind === "reveal" ? (a.by || "words") + " reveal" : a.kind) + "' applied to " + t.length + " layer(s)";
};
MW.textStyle = function (a) {
    var c = MW_comp(), t = MW_textLayers(c), i, src, d;
    for (i = 0; i < t.length; i++) {
        src = t[i].property("ADBE Text Properties").property("ADBE Text Document"); d = src.value;
        if (a.size) d.fontSize = parseFloat(a.size);
        if (a.tracking !== undefined && a.tracking !== "") d.tracking = parseFloat(a.tracking);
        if (a.leading) { d.autoLeading = false; d.leading = parseFloat(a.leading); }
        if (a.fill) { d.applyFill = true; d.fillColor = MW_hex(a.fill); }
        if (a.stroke) { d.applyStroke = true; d.strokeColor = MW_hex(a.stroke); d.strokeWidth = parseFloat(a.strokeWidth) || 4; }
        if (a.font) d.font = a.font;
        if (a.justify) d.justification = { left: ParagraphJustification.LEFT_JUSTIFY, center: ParagraphJustification.CENTER_JUSTIFY, right: ParagraphJustification.RIGHT_JUSTIFY }[a.justify];
        src.setValue(d);
    }
    return "OK:Text style applied to " + t.length + " layer(s)";
};
MW.replaceText = function (a) {
    var c = MW_comp(), t = MW_textLayers(c), i, src, d;
    for (i = 0; i < t.length; i++) {
        src = t[i].property("ADBE Text Properties").property("ADBE Text Document"); d = src.value;
        d.text = a.find ? String(d.text).split(a.find).join(a.replace || "") : (a.text || "");
        src.setValue(d);
    }
    return "OK:Text replaced in " + t.length + " layer(s)";
};
MW.splitText = function (a) {
    /* Splits a point-text layer into one layer per line, or per word for single-line text.
     * Point text has its origin on the first baseline, so pieces are placed by measuring them. */
    var c = MW_comp(), L = MW_textLayers(c)[0], tdP = L.property("ADBE Text Properties").property("ADBE Text Document");
    var doc = tdP.value, txt = String(doc.text), t = c.time, i, n = 0, nl, pd, v;
    if (tdP.numKeys || tdP.expressionEnabled) throw new Error("Remove keyframes/expression from Source Text first");
    var sc = MW_tr(L).property("ADBE Scale").value, sx = sc[0] / 100, sy = sc[1] / 100;
    var lineH = doc.autoLeading ? doc.fontSize * 1.2 : doc.leading;
    if (a.by === "lines") {
        var lines = txt.split(/\r\n|\r|\n/);
        if (lines.length < 2) throw new Error("This text has only one line");
        for (i = 0; i < lines.length; i++) {
            if (!lines[i].replace(/\s+/g, "")) continue;
            nl = L.duplicate(); pd = nl.property("ADBE Text Properties").property("ADBE Text Document");
            v = pd.value; v.text = lines[i]; pd.setValue(v);
            nl.name = lines[i]; nl.moveBefore(L);
            MW_shiftPos(nl, 0, i * lineH * sy);
            n++;
        }
    } else {
        if (/\r|\n/.test(txt)) throw new Error("Split by words works on single-line text - split by lines first");
        var words = txt.split(/\s+/), full = L.sourceRectAtTime(t, false), x = full.left, spaceW, wA, wB, wAB;
        if (words.length < 2) throw new Error("Only one word");
        /* measure a space with a temporary piece */
        nl = L.duplicate(); pd = nl.property("ADBE Text Properties").property("ADBE Text Document");
        v = pd.value; v.justification = ParagraphJustification.LEFT_JUSTIFY;
        v.text = "H"; pd.setValue(v); wA = nl.sourceRectAtTime(t, false).width;
        v.text = "H H"; pd.setValue(v); wAB = nl.sourceRectAtTime(t, false).width;
        spaceW = wAB - 2 * wA; nl.remove();
        for (i = 0; i < words.length; i++) {
            if (!words[i]) continue;
            nl = L.duplicate(); pd = nl.property("ADBE Text Properties").property("ADBE Text Document");
            v = pd.value; v.text = words[i]; v.justification = ParagraphJustification.LEFT_JUSTIFY; pd.setValue(v);
            var r = nl.sourceRectAtTime(t, false);
            MW_shiftPos(nl, (x - r.left) * sx, 0);
            x += r.width + spaceW;
            nl.name = words[i]; nl.moveBefore(L);
            n++;
        }
    }
    L.enabled = false;
    L.name = L.name + " (original)";
    return "OK:Split into " + n + " layers; original hidden below them";
};

/* ---------------------------------------------------------------- effects & social export */
function MW_addFx(l, match, name) {
    var fx = l.property("ADBE Effect Parade");
    if (!fx.canAddProperty(match)) return null;
    var e = fx.addProperty(match); if (name) e.name = name;
    return e;
}
MW.finishStack = function (a) {
    var c = MW_comp(), l = c.layers.addSolid([1, 1, 1], "MESH Finish (adjust me)", c.width, c.height, c.pixelAspect, c.duration), missing = [], e;
    l.adjustmentLayer = true; l.moveToBeginning();
    var want = a.stack || ["sharpen", "vibrance", "glow"];
    for (var i = 0; i < want.length; i++) {
        if (want[i] === "sharpen") { e = MW_addFx(l, "ADBE Sharpen"); if (e) e.property(1).setValue(parseFloat(a.sharpen) || 12); else missing.push("Sharpen"); }
        if (want[i] === "vibrance") { e = MW_addFx(l, "ADBE Vibrance"); if (e) e.property(1).setValue(15); else missing.push("Vibrance"); }
        if (want[i] === "glow") { e = MW_addFx(l, "ADBE Glo2"); if (e) { try { e.property("ADBE Glo2-0002").setValue(70); e.property("ADBE Glo2-0003").setValue(20); e.property("ADBE Glo2-0004").setValue(0.4); } catch (ge) {} } else missing.push("Glow"); }
        if (want[i] === "curves") { e = MW_addFx(l, "ADBE CurvesCustom"); if (!e) missing.push("Curves"); }
        if (want[i] === "lumetri") { e = MW_addFx(l, "ADBE Lumetri"); if (!e) missing.push("Lumetri Color"); }
        if (want[i] === "blur") { e = MW_addFx(l, "ADBE Gaussian Blur 2"); if (e) e.property(1).setValue(4); else missing.push("Gaussian Blur"); }
        if (want[i] === "chroma") { e = MW_addFx(l, "ADBE Channel Blur"); if (!e) missing.push("Channel Blur"); }
    }
    return "OK:Finishing adjustment layer added on top" + (missing.length ? " (not available: " + missing.join(", ") + ")" : "");
};
MW.socialComp = function (a) {
    var c = MW_comp(), w = parseInt(a.w, 10), h = parseInt(a.h, 10);
    var fps = a.fps ? parseFloat(a.fps) : c.frameRate;
    var nc = app.project.items.addComp(c.name + " - " + a.label, w, h, 1, c.duration, fps);
    var L = nc.layers.add(c), f = a.mode === "fit" ? Math.min(w / c.width, h / c.height) : Math.max(w / c.width, h / c.height);
    MW_tr(L).property("ADBE Scale").setValue([f * 100, f * 100]);
    MW_tr(L).property("ADBE Position").setValue([w / 2, h / 2]);
    if (a.mode === "fit" && a.blurBg) {
        var bg = nc.layers.add(c), bf = Math.max(w / c.width, h / c.height);
        bg.moveToEnd(); bg.name = "Blur background";
        MW_tr(bg).property("ADBE Scale").setValue([bf * 100, bf * 100]);
        MW_tr(bg).property("ADBE Position").setValue([w / 2, h / 2]);
        var bl = MW_addFx(bg, "ADBE Gaussian Blur 2"); if (bl) { bl.property(1).setValue(60); try { bl.property(3).setValue(1); } catch (e) {} }
    }
    var msg = "";
    if (a.adjust) {
        nc.openInViewer();
        msg = " + " + MW.finishStack({ stack: a.stack, sharpen: a.sharpen }).replace("OK:", "").toLowerCase();
    }
    if (a.queue) {
        var it = app.project.renderQueue.items.add(nc);
        MW_applyOM(it.outputModule(1), a.template);
        if (a.out) it.outputModule(1).file = new File(a.out + "/" + MW_safeName(nc.name) + ".mp4");
        msg += "; added to Render Queue";
    }
    nc.openInViewer();
    return "OK:" + nc.name + " (" + w + "x" + h + ") created" + msg;
};
function MW_safeName(n) { return String(n).replace(/[\\\/:*?"<>|]+/g, "_"); }
function MW_applyOM(om, preferred) {
    var names = [preferred, "H.264 - Match Render Settings - 15 Mbps", "H.264 - Match Render Settings - 40 Mbps", "H.264", "High Quality"], i;
    for (i = 0; i < names.length; i++) {
        if (!names[i]) continue;
        try { om.applyTemplate(names[i]); return names[i]; } catch (e) {}
    }
    return null;
}
MW.omTemplates = function () {
    var c = MW_comp(), it = app.project.renderQueue.items.add(c), t = it.outputModule(1).templates, out = [], i;
    for (i = 0; i < t.length; i++) if (String(t[i]).indexOf("_HIDDEN") !== 0) out.push(t[i]);
    it.remove();
    return MW_data(out);
};
MW.render = function (a) {
    var c = MW_comp(), it = app.project.renderQueue.items.add(c), used = MW_applyOM(it.outputModule(1), a.template);
    if (a.out) it.outputModule(1).file = new File(a.out + "/" + MW_safeName(c.name) + (a.ext || ""));
    return "OK:Added to Render Queue" + (used ? " with '" + used + "'" : " (template not found - default used)");
};
MW.renderNow = function () {
    if (!app.project.renderQueue.numItems) throw new Error("Render Queue is empty");
    app.project.renderQueue.render();
    return "OK:Render finished";
};
MW.renderNow.noUndo = true;
MW.saveFrame = function (a) {
    var c = MW_comp(), f = new File((a.out || Folder.desktop.fsName) + "/" + MW_safeName(c.name) + "_" + Math.round(c.time * c.frameRate) + ".png");
    try { c.saveFrameToPng(c.time, f); return "OK:Saved " + f.fsName; }
    catch (e) {
        var it = app.project.renderQueue.items.add(c);
        it.timeSpanStart = c.time; it.timeSpanDuration = c.frameDuration;
        try { it.outputModule(1).applyTemplate("_HIDDEN X-Factor 8 Premul"); } catch (e2) {}
        it.outputModule(1).file = f;
        return "OK:Frame queued in Render Queue (direct save not supported here)";
    }
};
MW.saveFrame.noUndo = true;

/* ---------------------------------------------------------------- library: presets & import */
MW.applyPreset = function (a) {
    var c = MW_comp(), s = MW_sel(c), f = new File(a.path), i;
    if (!f.exists) throw new Error("Preset file not found");
    for (i = 0; i < s.length; i++) s[i].applyPreset(f);
    return "OK:Preset applied to " + s.length + " layer(s)";
};
function MW_findImported(path) {
    var i, it, f = new File(path);
    for (i = 1; i <= app.project.numItems; i++) {
        it = app.project.item(i);
        if (it instanceof FootageItem && it.file && it.file.fsName === f.fsName) return it;
    }
    return null;
}
function MW_folder(name) {
    var i, it;
    for (i = 1; i <= app.project.numItems; i++) { it = app.project.item(i); if (it instanceof FolderItem && it.name === name && it.parentFolder === app.project.rootFolder) return it; }
    return app.project.items.addFolder(name);
}
MW.importFile = function (a) {
    var f = new File(a.path), item, c, L;
    if (!f.exists) throw new Error("File not found: " + a.path);
    item = MW_findImported(a.path);
    if (!item) {
        var io = new ImportOptions(f);
        if (io.canImportAs(ImportAsType.FOOTAGE)) io.importAs = ImportAsType.FOOTAGE;
        item = app.project.importFile(io);
        item.parentFolder = MW_folder(a.folder || "MESH Library");
    }
    if (a.toTimeline) {
        c = MW_comp();
        L = c.layers.add(item);
        L.startTime = c.time;
        if (a.overlay && L.hasVideo) { try { L.blendingMode = BlendingMode.SCREEN; } catch (e) {} }
        return "OK:Added '" + item.name + "' at playhead";
    }
    return "OK:Imported '" + item.name + "' to project";
};

/* ---------------------------------------------------------------- project */
function MW_typeFolder(it) {
    if (it instanceof CompItem) return "Comps";
    if (it instanceof FootageItem) {
        if (it.mainSource instanceof SolidSource) return "Solids";
        if (it.hasAudio && !it.hasVideo) return "Audio";
        if (it.mainSource && it.mainSource.isStill) return "Images";
        return "Footage";
    }
    return null;
}
MW.organize = function () {
    var p = app.project, list = [], i, it, f, n = 0;
    for (i = 1; i <= p.numItems; i++) { it = p.item(i); if (it.parentFolder === p.rootFolder && !(it instanceof FolderItem)) list.push(it); }
    for (i = 0; i < list.length; i++) {
        f = MW_typeFolder(list[i]);
        if (!f) continue;
        list[i].parentFolder = MW_folder(f); n++;
    }
    return "OK:Organized " + n + " item(s) into folders";
};
MW.scanProject = function () {
    var p = app.project, i, it, missing = [], unusedFoot = [], unusedComps = [], big = [], dup = {}, dups = [], key, emptyFolders = [];
    for (i = 1; i <= p.numItems; i++) {
        it = p.item(i);
        if (it instanceof FootageItem) {
            if (it.footageMissing) missing.push({ id: it.id, name: it.name, path: it.file ? it.file.fsName : "" });
            if (it.usedIn.length === 0 && !(it.mainSource instanceof SolidSource)) unusedFoot.push({ id: it.id, name: it.name });
            if (it.file) {
                key = it.file.fsName.toLowerCase();
                if (dup[key]) dups.push({ id: it.id, name: it.name, path: it.file.fsName }); else dup[key] = 1;
                try { if (it.file.length > 500 * 1024 * 1024) big.push({ id: it.id, name: it.name, mb: Math.round(it.file.length / 1048576) }); } catch (e) {}
            }
        } else if (it instanceof CompItem) {
            if (it.usedIn.length === 0 && it !== p.activeItem) unusedComps.push({ id: it.id, name: it.name, layers: it.numLayers });
        } else if (it instanceof FolderItem) {
            if (it.numItems === 0) emptyFolders.push({ id: it.id, name: it.name });
        }
    }
    return MW_data({ missing: missing, unusedFootage: unusedFoot, unusedComps: unusedComps, duplicates: dups, large: big, emptyFolders: emptyFolders, items: p.numItems });
};
MW.scanProject.noUndo = true;
MW.deleteItems = function (a) {
    /* Panel shows the list and asks for confirmation first. Undoable. */
    var i, it, n = 0;
    for (i = 0; i < a.ids.length; i++) {
        it = app.project.itemByID(parseInt(a.ids[i], 10));
        if (it) { it.remove(); n++; }
    }
    return "OK:Removed " + n + " item(s) from the project (Edit > Undo brings them back)";
};
MW.removeUnusedFootage = function () {
    var before = app.project.numItems;
    app.project.removeUnusedFootage();
    return "OK:Removed " + (before - app.project.numItems) + " unused footage item(s)";
};
MW.reduceProject = function () {
    var c = MW_comp(), before = app.project.numItems;
    app.project.reduceProject([c]);
    return "OK:Kept only what '" + c.name + "' uses; removed " + (before - app.project.numItems) + " item(s)";
};
MW.saveIncrement = function () {
    var f = app.project.file;
    if (!f) throw new Error("Save the project once first");
    var base = f.fsName.replace(/\.aep$/i, ""), m = base.match(/_v(\d+)$/), n = m ? parseInt(m[1], 10) + 1 : 1, root = m ? base.replace(/_v\d+$/, "") : base, nf;
    do { nf = new File(root + "_v" + (n < 10 ? "0" + n : n) + ".aep"); n++; } while (nf.exists);
    app.project.save(nf);
    return "OK:Saved " + nf.name;
};
MW.saveIncrement.noUndo = true;
MW.backupProject = function (a) {
    var f = app.project.file;
    if (!f) throw new Error("Save the project once first");
    var dir = new Folder(a.dir); if (!dir.exists) dir.create();
    var d = new Date(), stamp = d.getFullYear() + "" + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2) + "_" + ("0" + d.getHours()).slice(-2) + ("0" + d.getMinutes()).slice(-2);
    var copy = new File(dir.fsName + "/" + f.name.replace(/\.aep$/i, "") + "_" + stamp + ".aep");
    app.project.save();
    f.copy(copy.fsName);
    return "OK:Backup saved: " + copy.fsName;
};
MW.backupProject.noUndo = true;
MW.copyItems = function (a) {
    /* Saves selected project items into a transfer .aep (reduceProject on a copy is not possible, so we save the whole project and remember the IDs). */
    var sel = app.project.selection, ids = [], i;
    if (!sel.length) throw new Error("Select items in the Project panel");
    if (!app.project.file) throw new Error("Save the project first");
    app.project.save();
    for (i = 0; i < sel.length; i++) ids.push(sel[i].name);
    var tf = new File(a.dir + "/transfer.json");
    tf.encoding = "UTF-8"; tf.open("w"); tf.write(MW_json({ project: app.project.file.fsName, names: ids })); tf.close();
    return "OK:Copied " + ids.length + " item(s). Open the other project and press Paste Items.";
};
MW.copyItems.noUndo = true;
MW.pasteItems = function (a) {
    var tf = new File(a.dir + "/transfer.json"), d, imp, i, j, keep = {}, it, n = 0, toRemove = [];
    if (!tf.exists) throw new Error("Nothing copied yet");
    tf.open("r"); d = eval("(" + tf.read() + ")"); tf.close();
    var src = new File(d.project);
    if (!src.exists) throw new Error("Source project not found: " + d.project);
    if (app.project.file && app.project.file.fsName === src.fsName) throw new Error("Open a different project to paste into");
    for (i = 0; i < d.names.length; i++) keep[d.names[i]] = 1;
    imp = app.project.importFile(new ImportOptions(src));
    imp.name = "Pasted from " + src.name.replace(/\.aep$/i, "");
    /* remove top-level comps of the imported folder that were not copied and are not used by copied ones */
    for (j = imp.numItems; j >= 1; j--) {
        it = imp.item(j);
        if (it instanceof CompItem && !keep[it.name] && it.usedIn.length === 0) toRemove.push(it);
        else if (keep[it.name]) n++;
    }
    for (j = 0; j < toRemove.length; j++) toRemove[j].remove();
    return "OK:Pasted " + n + " item(s) with their sources into folder '" + imp.name + "'";
};
MW.purge = function () {
    app.purge(PurgeTarget.ALL_CACHES);
    return "OK:After Effects memory and disk caches purged";
};
MW.purge.noUndo = true;
MW.saveProject = function () { if (app.project.file) { app.project.save(); return "OK:Project saved"; } return "OK:Project not saved yet (no file)"; };
MW.saveProject.noUndo = true;
