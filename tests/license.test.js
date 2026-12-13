/* node tests/license.test.js  - round-trip: WebCrypto sign (generator) -> Node verify (panel) + WebCrypto verify (Manager). */
const assert = require("assert");
const nodeCrypto = require("crypto");
global.window = undefined;
const L = require("../shared/license-core.js");
const Lib = require("../shared/library-core.js");
(async () => {
  const subtle = globalThis.crypto.subtle;
  const kp = await subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const spki = Buffer.from(await subtle.exportKey("spki", kp.publicKey)).toString("base64");
  const keys = { offline: spki };
  const guid = "1a2b3c4d-1111-2222-3333-444455556666";
  const did = "MWV1-" + nodeCrypto.createHash("sha256").update(guid, "utf8").digest("hex").toUpperCase();
  globalThis.MWLicense = L;
  const payload = { v: 1, lid: "L1", did, ed: "PRO", iat: Date.now(), exp: Date.now() + 86400000, src: "offline", kid: "offline" };
  const token = await L.signWeb(payload, kp.privateKey);
  const reply = "Assalam o Alaikum!\nYour license:\n\n" + token + "\n\nPaste this whole message.";
  assert.strictEqual(L.extractToken(reply), token);
  assert.strictEqual(L.extractDeviceId("Device ID: " + did.toLowerCase() + " \n"), did);
  assert.strictEqual(L.normalizeDeviceId(" " + did + "\r\n"), did, "trailing newline from reg/callSystem must be removed");
  let r = L.verifyNode(token, did, keys, nodeCrypto); assert.ok(r.ok, "node verify: " + r.error);
  r = await L.verifyWeb(token, did, keys); assert.ok(r.ok, "web verify: " + r.error);
  r = L.verifyNode(token, did.replace("A", "B"), keys, nodeCrypto); assert.ok(!r.ok && /another PC/.test(r.error));
  const tampered = token.replace(/\.([^.]+)\./, (m, p) => "." + Buffer.from(JSON.stringify({ ...payload, ed: "ULTIMATE" })).toString("base64url") + ".");
  r = L.verifyNode(tampered, did, keys, nodeCrypto); assert.ok(!r.ok && /signature/i.test(r.error), "tamper must fail");
  const old = await L.signWeb({ ...payload, exp: Date.now() - 1000 }, kp.privateKey);
  r = L.verifyNode(old, did, keys, nodeCrypto); assert.ok(!r.ok && /expired/.test(r.error));
  // 200 random signatures exercise P1363 -> DER with leading zero / high-bit cases
  for (let i = 0; i < 200; i++) { const t = await L.signWeb({ ...payload, lid: "L" + i }, kp.privateKey); assert.ok(L.verifyNode(t, did, keys, nodeCrypto).ok); }
  console.log("license: all checks passed");

  const rules = require("../shared/library-rules.json");
  const plan = Lib.plan([
    { path: "Deep Glow CC.ffx", name: "Deep Glow CC.ffx" }, { path: "starting pump.ffx", name: "starting pump.ffx" },
    { path: "cam shake 2.ffx", name: "cam shake 2.ffx" }, { path: "rgb twitch.ffx", name: "rgb twitch.ffx" },
    { path: "accent.ffx", name: "accent.ffx" }, { path: "glow shake.ffx", name: "glow shake.ffx" },
    { path: "boom.wav", name: "boom.wav" }, { path: "Unsorted/zoom punch.ffx", name: "zoom punch.ffx" },
    { path: "mystery.ffx", name: "mystery.ffx", sidecar: { category: "Twitch" } }
  ], ["CCs", "Unsorted"], rules);
  const to = Object.fromEntries(plan.moves.map(m => [m.from, m.to]));
  assert.strictEqual(to["Deep Glow CC.ffx"], "CCs/Deep Glow CC.ffx");
  assert.strictEqual(to["starting pump.ffx"], "Pumps/starting pump.ffx");
  assert.strictEqual(to["cam shake 2.ffx"], "Shakes/cam shake 2.ffx");
  assert.strictEqual(to["rgb twitch.ffx"], "Twitch/rgb twitch.ffx");
  assert.strictEqual(to["accent.ffx"], "Unsorted/accent.ffx", "'cc' inside a word must not match");
  assert.strictEqual(to["glow shake.ffx"], "Unsorted/glow shake.ffx", "two categories -> review");
  assert.strictEqual(to["boom.wav"], "SFX/boom.wav");
  assert.strictEqual(to["Unsorted/zoom punch.ffx"], "Pumps/zoom punch.ffx");
  assert.strictEqual(to["mystery.ffx"], "Twitch/mystery.ffx");
  assert.ok(!plan.createFolders.includes("CCs") && plan.createFolders.includes("Pumps"), "no duplicate folders");
  const again = Lib.plan([{ path: "Pumps/starting pump.ffx", name: "starting pump.ffx" }], ["CCs", "Pumps", "Shakes", "Twitch", "Unsorted", "SFX", "Songs", "Overlays/Video", "Overlays/Images"], rules);
  assert.strictEqual(again.createFolders.length, 0, "re-run creates nothing");
  console.log("library: all checks passed");
})().catch(e => { console.error(e); process.exit(1); });
