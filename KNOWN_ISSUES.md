# Known issues / limits — v1.1

1. **SmartScreen / AV**: installer is unsigned until a code-signing certificate is added (see README). Cannot be avoided any other legitimate way.
2. `shared/public-key.json` is empty until the owner creates a key in the generator → licenses cannot activate before that (build.bat warns).
3. Not yet run inside After Effects; host.jsx tools may need fixes per AE version (2020–2025).
4. Optimizer overlay over AE needs testing with multi-monitor and DPI scaling.
5. GPU usage only for NVIDIA (nvidia-smi); others show N/A.
6. Not in v1.1: website accounts/subscriptions, 4-key curves, Dead Frame Remover, session tracker, project downgrade.
7. PlayerDebugMode=1 is required for the unsigned CEP panel (set per user by the installer). A signed ZXP would remove this.
