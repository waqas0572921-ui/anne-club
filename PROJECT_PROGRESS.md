# Project progress — v1.1

Status levels: IMPLEMENTED < BUILD VERIFIED < FUNCTIONALLY TESTED < VERIFIED IN AFTER EFFECTS.

| Area | Status | Notes |
|---|---|---|
| Licensing (ECDSA P-256, device-bound, MWL1 token) | FUNCTIONALLY TESTED | node tests + generator→panel verify e2e (browser) |
| Owner generator (paste WhatsApp msg, history, renew, CSV) | FUNCTIONALLY TESTED | key create, generate, verify |
| Library organizer (Auto Create Folders, undo) | FUNCTIONALLY TESTED | plan logic in node tests; file moves not run on Windows yet |
| Manager (WPF + WebView2, tray, bridge, IPC) | BUILD VERIFIED | `dotnet build` 0 errors / 0 warnings (cross-built on Linux) |
| Optimizer (temp, media cache, power plan, AE priority, overlay) | BUILD VERIFIED | needs a Windows run |
| Panel UI (all tabs, search, graph editor, beat tap, social export) | IMPLEMENTED | renders in browser preview, no JS errors |
| host.jsx tools (~90 functions) | IMPLEMENTED | ES3 syntax check passed; not run in AE |
| Installer (Inno, per-user, WebView2 bootstrap) | IMPLEMENTED | built by CI |
| build.bat / GitHub Actions | IMPLEMENTED | first CI run is the real test |

Nothing is VERIFIED IN AFTER EFFECTS yet. Test plan: docs/test-plan.md.
