/* MESH WORKFLOW panel - UI helpers (icons, elements, toast, modal, host bridge). */
(function () {
  "use strict";
  var P = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  var I = {
    tools: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    animate: '<path d="M3 20c4 0 6-16 10-16s4 8 8 8"/><circle cx="3" cy="20" r="1.5"/><circle cx="21" cy="12" r="1.5"/>',
    text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    audio: '<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>',
    library: '<path d="M4 5h6l2 2h8v12H4z"/>',
    project: '<path d="M3 7h18M6 3h12l3 4v13H3V7z"/><path d="M9 12h6"/>',
    export: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M4 15v5h16v-5"/>',
    optimize: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    null: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 4l16 16M20 4 4 20"/>',
    adjust: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
    solid: '<rect x="4" y="4" width="16" height="16" rx="3" fill="currentColor" opacity=".35"/><rect x="4" y="4" width="16" height="16" rx="3"/>',
    camera: '<rect x="3" y="7" width="13" height="10" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
    light: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
    shape: '<path d="M12 3 21 19H3z"/>',
    rect: '<rect x="4" y="6" width="16" height="12" rx="2"/>',
    ellipse: '<circle cx="12" cy="12" r="8"/>',
    bg: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/>',
    alL: '<path d="M4 3v18"/><rect x="7" y="6" width="10" height="4" rx="1"/><rect x="7" y="14" width="6" height="4" rx="1"/>',
    alC: '<path d="M12 3v18"/><rect x="6" y="6" width="12" height="4" rx="1"/><rect x="8" y="14" width="8" height="4" rx="1"/>',
    alR: '<path d="M20 3v18"/><rect x="7" y="6" width="10" height="4" rx="1"/><rect x="11" y="14" width="6" height="4" rx="1"/>',
    alT: '<path d="M3 4h18"/><rect x="6" y="7" width="4" height="10" rx="1"/><rect x="14" y="7" width="4" height="6" rx="1"/>',
    alM: '<path d="M3 12h18"/><rect x="6" y="6" width="4" height="12" rx="1"/><rect x="14" y="8" width="4" height="8" rx="1"/>',
    alB: '<path d="M3 20h18"/><rect x="6" y="7" width="4" height="10" rx="1"/><rect x="14" y="11" width="4" height="6" rx="1"/>',
    center: '<circle cx="12" cy="12" r="2"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',
    distH: '<path d="M4 3v18M20 3v18"/><rect x="9" y="8" width="6" height="8" rx="1"/>',
    distV: '<path d="M3 4h18M3 20h18"/><rect x="8" y="9" width="8" height="6" rx="1"/>',
    precomp: '<rect x="3" y="3" width="13" height="13" rx="2"/><rect x="8" y="8" width="13" height="13" rx="2"/>',
    unprecomp: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 16V8M8 12l4-4 4 4"/>',
    dup: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v1"/>',
    seq: '<path d="M3 6h6M7 12h7M12 18h9"/>',
    stagger: '<path d="M3 5h8M5 10h8M7 15h8M9 20h8"/>',
    trimIn: '<path d="M8 4v16M8 12h12M16 8l4 4-4 4"/>',
    trimOut: '<path d="M16 4v16M16 12H4M8 8l-4 4 4 4"/>',
    split: '<path d="M12 3v18M5 8h4v8H5zM15 8h4v8h-4z"/>',
    freeze: '<path d="M12 2v20M4.9 4.9l14.2 14.2M2 12h20M4.9 19.1 19.1 4.9"/>',
    stretch: '<path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/>',
    fit: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    marker: '<path d="M12 3 18 9v12l-6-4-6 4V9z"/>',
    key: '<path d="M12 4 20 12 12 20 4 12z"/>',
    ease: '<path d="M4 20C12 20 12 4 20 4"/>',
    wave: '<path d="M2 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/>',
    loop: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    parent: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M9 6h4a5 5 0 0 1 5 5v4"/>',
    cube: '<path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M12 22V12M21 7l-9 5-9-5"/>',
    play: '<path d="M7 4v16l13-8z" fill="currentColor"/>',
    pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor"/>',
    folder: '<path d="M3 6h6l2 2h10v11H3z"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19 13 11"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    upload: '<path d="M12 15V3M7 8l5-5 5 5M4 17v4h16v-4"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 17v4h16v-4"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8 19z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z"/>'
  };
  function icon(name) { return '<svg class="ic" viewBox="0 0 24 24" ' + P + '>' + (I[name] || I.tools) + '</svg>'; }

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "on") for (var ev in attrs.on) e.addEventListener(ev, attrs.on[ev]);
      else if (k === "class") e.className = attrs[k];
      else if (k === "style") e.style.cssText = attrs[k];
      else if (attrs[k] !== undefined && attrs[k] !== null && attrs[k] !== false) e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function toast(msg, kind) {
    var w = document.getElementById("toasts"), t = el("div", { class: "toast " + (kind || "") }, esc(msg));
    w.appendChild(t);
    while (w.children.length > 3) w.removeChild(w.firstChild);
    setTimeout(function () { t.style.opacity = "0"; t.style.transition = "opacity .3s"; setTimeout(function () { t.remove(); }, 320); }, kind === "err" ? 5200 : 2600);
  }

  /* Modal. buttons: [{label, kind, value}]. Resolves with the clicked value (or null). */
  function modal(title, bodyHtml, buttons) {
    return new Promise(function (resolve) {
      var m = document.getElementById("modal"), card = m.querySelector(".modal-card");
      card.innerHTML = "<h3>" + esc(title) + "</h3><div class='mbody'>" + bodyHtml + "</div>";
      var act = el("div", { class: "actions" });
      (buttons || [{ label: "OK", kind: "primary", value: true }]).forEach(function (b) {
        act.appendChild(el("button", { class: "btn " + (b.kind || ""), on: { click: function () { close(b.value); } } }, esc(b.label)));
      });
      card.appendChild(act);
      m.hidden = false;
      function close(v) { m.hidden = true; document.removeEventListener("keydown", key); resolve(v); }
      function key(e) { if (e.key === "Escape") close(null); }
      document.addEventListener("keydown", key);
      var f = card.querySelector("input,textarea,.btn.primary"); if (f) f.focus();
    });
  }
  function confirmBox(title, html, okLabel, danger) {
    return modal(title, html, [{ label: "Cancel", value: false }, { label: okLabel || "Continue", kind: danger ? "danger primary" : "primary", value: true }]);
  }

  /* ripple on every .btn */
  document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest && e.target.closest(".btn");
    if (!b || document.body.classList.contains("lite")) return;
    var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height), d = el("span", { class: "rip" });
    d.style.cssText = "width:" + s + "px;height:" + s + "px;left:" + (e.clientX - r.left - s / 2) + "px;top:" + (e.clientY - r.top - s / 2) + "px";
    b.appendChild(d); setTimeout(function () { d.remove(); }, 520);
  });

  /* Host bridge: call("fn", {args}) -> Promise<string payload>. Rejects on ERR:. */
  function toLiteral(v) { return JSON.stringify(v === undefined ? {} : v); }
  function call(fn, args) {
    return new Promise(function (resolve, reject) {
      if (!window.__adobe_cep__) { reject(new Error("Not running inside After Effects")); return; }
      var script = "MW_call(" + JSON.stringify(fn) + "," + JSON.stringify(toLiteral(args)) + ")";
      window.__adobe_cep__.evalScript(script, function (res) {
        res = String(res);
        if (res.indexOf("ERR:") === 0) reject(new Error(res.slice(4)));
        else if (res.indexOf("DATA:") === 0) { try { resolve(JSON.parse(res.slice(5))); } catch (e) { reject(e); } }
        else if (res.indexOf("OK:") === 0) resolve(res.slice(3));
        else if (res === "EvalScript error.") reject(new Error("Host script error - reload the panel"));
        else resolve(res);
      });
    });
  }
  /* Run a host tool and show the result as a toast. */
  function run(fn, args) {
    return call(fn, args).then(function (r) { if (typeof r === "string") toast(r || "Done", "ok"); return r; },
                               function (e) { toast(e.message, "err"); return null; });
  }

  window.UI = { icon: icon, el: el, esc: esc, toast: toast, modal: modal, confirm: confirmBox, call: call, run: run };
})();
