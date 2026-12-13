# MESH WORKFLOW v1.1

After Effects ka workflow toolkit: **AE extension (panel)** + **Windows Manager app** + **offline license generator**. Ek hi setup se dono install hote hain aur aapas mein connected rehte hain (license, library, settings, optimizer, monitoring).

## Setup download karna (customer / aap)
1. GitHub par **Releases** kholo → `MESH_WORKFLOW_Setup.exe` download karo.
   (Ya **Actions** → latest "Build MESH WORKFLOW Setup" run → Artifacts.)
2. Setup chalao. Admin ki zaroorat nahi (sirf aapke user ke folders mein install hota hai).
3. After Effects restart karo → **Window > Extensions > MESH WORKFLOW**.

## Khud build karna (Windows)
Folder mein **`build.bat`** double-click karo. Ye khud:
- .NET 8 SDK aur Inno Setup 6 `.tools\` mein download karta hai (agar PC par nahi hain),
- shared files (license, tiers, library rules, theme) panel aur Manager mein copy + verify karta hai,
- tests chalata hai (agar Node.js hai),
- Manager publish karta hai aur `out\MESH_WORKFLOW_Setup.exe` banata hai (+ `SHA256SUMS.txt`).

## Owner: license key setup (sirf ek dafa)
1. `OWNER\LicenseGenerator\index.html` browser mein kholo (offline chalta hai).
2. Password likho → **Create NEW key pair** → **Export key backup** (safe jagah rakho, kisi ko mat do).
3. Jo **Public key** dikhe, use `shared/public-key.json` mein `"offline"` par paste karo, commit + push karo.
4. Naya build banega — ab is build ke saath generator ki keys kaam karengi.

**Rozana:** customer WhatsApp par Device ID bhejta hai → poora message generator mein paste → edition + duration → **Generate** → reply copy karke bhejo. Customer panel/Manager mein poora reply paste karke Activate karta hai. Key sirf usi PC par chalti hai.

> Private key kabhi repo mein commit mat karna. `.gitignore` `*.key`, `*.pfx`, `private_key*` ko block karta hai.

## Antivirus / SmartScreen — sach
Setup mein koi virus jaisa behaviour nahi: no admin, no packer/obfuscation, no Defender exclusions, no hidden startup (Start-with-Windows sirf checkbox se, HKCU Run).
Lekin **naya, unsigned** exe par Windows SmartScreen "Windows protected your PC" dikha sakta hai. Ise poori tarah hatane ka **sirf ek jaiz tareeqa hai: code signing**:
- **Azure Trusted Signing** (sasta, ~$10/mahina) ya OV/EV code-signing certificate, ya
- open-source ho to **SignPath.io** (free).
Signing ke liye `MESH_SIGN_CMD` environment variable set karo (build.bat har exe par chalata hai). Saath hi har release ko Microsoft ko submit karo: https://www.microsoft.com/wdsi/filesubmission (false-positive clear karwane ke liye). Jaise jaise downloads badhenge, reputation banti jayegi.

## Folder structure
```
build.bat                     one-click build
shared/                       license-core, library-core, tiers, rules, public key, theme (single source)
extension/com.mesh.workflow/  CEP panel (CSXS 9, AE 2020+), jsx/host.jsx (ExtendScript ES3)
manager/                      WPF .NET 8 + WebView2 Manager (web/ = UI), tray, optimizer overlay
installer/                    Inno Setup script (per-user)
OWNER/LicenseGenerator/       offline generator (customers ko mat dena)
tests/                        node tests (license + library organizer)
docs/                         spec, feature matrix, test plan
```
User data: `Documents\MESH WORKFLOW\` (Library, license.key, settings.json, ipc, backups, logs). Uninstall isay delete nahi karta.

Status details: [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md) · [KNOWN_ISSUES.md](KNOWN_ISSUES.md) · [docs/feature-matrix.md](docs/feature-matrix.md)
