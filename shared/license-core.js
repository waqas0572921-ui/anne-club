/* MESH WORKFLOW v1.1 - shared license core.
 * Edited ONLY here. build.bat copies it into the extension and the Manager and
 * fails the build if the copies differ.
 *
 * Token format:  MWL1.<base64url(payload JSON)>.<base64url(ECDSA P-256 signature, IEEE P1363 r||s)>
 * Payload:       { v:1, lid, did, ed:"FREE"|"PRO"|"ULTIMATE", iat, exp (ms, 0 = lifetime), src:"offline"|"account", kid:"offline"|"server", name? }
 * The signature covers the UTF-8 bytes of "MWL1." + payloadPart.
 */
(function (root) {
  "use strict";

  var TOKEN_RE = /MWL1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{86}(?![A-Za-z0-9_-])/; /* P-256 signature = 64 bytes = 86 chars */
  var TOKEN_LOOSE_RE = /MWL1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{86}/;
  var DEVICE_RE = /MWV1-[0-9A-F]{64}/i;
  var EDITIONS = ["FREE", "PRO", "ULTIMATE"];

  function b64urlToB64(s) {
    s = String(s).replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    return s;
  }
  function b64urlDecodeToString(s) {
    var b64 = b64urlToB64(s);
    if (typeof Buffer !== "undefined") return Buffer.from(b64, "base64").toString("utf8");
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  }
  function b64urlToBytes(s) {
    var b64 = b64urlToB64(s);
    if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function bytesToB64url(bytes) {
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    var b64 = typeof btoa !== "undefined" ? btoa(bin) : Buffer.from(bytes).toString("base64");
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function stringToB64url(str) {
    var bytes = typeof TextEncoder !== "undefined" ? new TextEncoder().encode(str) : new Uint8Array(Buffer.from(str, "utf8"));
    return bytesToB64url(bytes);
  }

  /* Normalise a device ID: trims ALL whitespace (fixes the old /\\s+/g bug). */
  function normalizeDeviceId(s) {
    return String(s || "").replace(/\s+/g, "").toUpperCase();
  }

  /* Find a license token inside a whole pasted WhatsApp reply. */
  function extractToken(text) {
    var t = String(text || ""), m = t.match(TOKEN_RE);
    if (m) return m[0];
    m = t.replace(/\s+/g, "").match(TOKEN_LOOSE_RE); /* token wrapped over several lines */
    return m ? m[0] : null;
  }

  /* Find a device ID inside a whole pasted customer message. */
  function extractDeviceId(text) {
    var m = String(text || "").replace(/\s+/g, "").match(DEVICE_RE);
    return m ? m[0].toUpperCase() : null;
  }

  function parse(token) {
    var parts = String(token).split(".");
    if (parts.length !== 3 || parts[0] !== "MWL1") throw new Error("Not a MESH WORKFLOW license");
    var payload = JSON.parse(b64urlDecodeToString(parts[1]));
    return { payload: payload, signed: parts[0] + "." + parts[1], sig: b64urlToBytes(parts[2]) };
  }

  /* P1363 (r||s, 64 bytes) -> DER, for Node's crypto.verify. */
  function p1363ToDer(sig) {
    function intBytes(b) {
      var i = 0;
      while (i < b.length - 1 && b[i] === 0) i++;
      var out = Array.prototype.slice.call(b, i);
      if (out[0] & 0x80) out.unshift(0);
      return out;
    }
    var r = intBytes(sig.slice(0, 32)), s = intBytes(sig.slice(32, 64));
    var body = [0x02, r.length].concat(r, [0x02, s.length], s);
    return [0x30, body.length].concat(body);
  }

  function spkiToPem(b64) {
    var lines = String(b64).replace(/\s+/g, "").match(/.{1,64}/g) || [];
    return "-----BEGIN PUBLIC KEY-----\n" + lines.join("\n") + "\n-----END PUBLIC KEY-----\n";
  }

  /* Checks everything except the signature. */
  function checkClaims(payload, deviceId, now) {
    now = now || Date.now();
    if (!payload || payload.v !== 1) return "Unsupported license version";
    if (EDITIONS.indexOf(payload.ed) < 0) return "Unknown edition";
    if (normalizeDeviceId(payload.did) !== normalizeDeviceId(deviceId)) return "This license is for another PC";
    if (payload.exp && payload.exp < now) return "License expired on " + new Date(payload.exp).toDateString();
    return null;
  }

  /* Synchronous verify with Node (AE panel). publicKeys = { offline: "<spki b64>", server: "<spki b64>" } */
  function verifyNode(token, deviceId, publicKeys, crypto) {
    var p = parse(token);
    var key = publicKeys && publicKeys[p.payload.kid];
    if (!key) return { ok: false, error: "No public key configured for '" + p.payload.kid + "'" };
    var v = crypto.createVerify("SHA256");
    v.update(p.signed, "utf8");
    var good = false;
    try { good = v.verify(spkiToPem(key), Buffer.from(p1363ToDer(p.sig))); } catch (e) { good = false; }
    if (!good) return { ok: false, error: "Invalid signature" };
    var err = checkClaims(p.payload, deviceId);
    return err ? { ok: false, error: err, payload: p.payload } : { ok: true, payload: p.payload };
  }

  /* Async verify with WebCrypto (Manager / WebView2). */
  function verifyWeb(token, deviceId, publicKeys) {
    var p;
    try { p = parse(token); } catch (e) { return Promise.resolve({ ok: false, error: e.message }); }
    var key = publicKeys && publicKeys[p.payload.kid];
    if (!key) return Promise.resolve({ ok: false, error: "No public key configured for '" + p.payload.kid + "'" });
    var subtle = subtleApi();
    return subtle.importKey("spki", b64urlToBytes(key.replace(/=+$/, "")), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"])
      .then(function (k) {
        return subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k, p.sig, new TextEncoder().encode(p.signed));
      })
      .then(function (good) {
        if (!good) return { ok: false, error: "Invalid signature" };
        var err = checkClaims(p.payload, deviceId);
        return err ? { ok: false, error: err, payload: p.payload } : { ok: true, payload: p.payload };
      });
  }

  /* Sign with WebCrypto (owner generator only). */
  function signWeb(payload, privateKey) {
    var part = "MWL1." + stringToB64url(JSON.stringify(payload));
    return subtleApi().sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, new TextEncoder().encode(part))
      .then(function (sig) { return part + "." + bytesToB64url(new Uint8Array(sig)); });
  }

  function subtleApi() { return (typeof window !== "undefined" && window.crypto ? window.crypto : globalThis.crypto).subtle; }

  function daysLeft(payload, now) {
    if (!payload || !payload.exp) return Infinity;
    return Math.ceil((payload.exp - (now || Date.now())) / 86400000);
  }

  var api = {
    EDITIONS: EDITIONS,
    normalizeDeviceId: normalizeDeviceId,
    extractToken: extractToken,
    extractDeviceId: extractDeviceId,
    parse: parse,
    checkClaims: checkClaims,
    verifyNode: verifyNode,
    verifyWeb: verifyWeb,
    signWeb: signWeb,
    daysLeft: daysLeft,
    _p1363ToDer: p1363ToDer,
    _spkiToPem: spkiToPem
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MWLicense = api;
})(typeof window !== "undefined" ? window : this);
