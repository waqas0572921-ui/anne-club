; MESH WORKFLOW v1.1 - one installer for the Windows Manager + After Effects extension.
; Per-user install: no admin rights, no UAC prompt, nothing outside the user's own folders.
; Built by build.bat with Inno Setup 6 (ISCC.exe).

#define AppName "MESH WORKFLOW"
#define AppVersion "1.1.0"
#ifndef SourceDir
  #define SourceDir "..\out\stage"
#endif
#ifndef OutDir
  #define OutDir "..\out"
#endif

[Setup]
AppId={{7B1F5E9A-4C2D-4E8B-9A61-3D5C8E2F1A90}
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher=MESH WORKFLOW
VersionInfoVersion={#AppVersion}
VersionInfoProductName={#AppName}
VersionInfoDescription=MESH WORKFLOW Setup
DefaultDirName={localappdata}\Programs\MESH WORKFLOW
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir={#OutDir}
OutputBaseFilename=MESH_WORKFLOW_Setup
SetupIconFile=..\manager\Assets\mesh.ico
UninstallDisplayIcon={app}\MESHWorkflowManager.exe
WizardStyle=modern
WizardSmallImageFile=wizard_small.bmp
Compression=lzma2/normal
SolidCompression=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
CloseApplications=yes
RestartApplications=no

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Shortcuts:"
Name: "autostart"; Description: "Start the Manager with Windows (tray) - needed for the optimizer overlay and GPU readings in AE"; GroupDescription: "Options:"; Flags: unchecked

[Files]
Source: "{#SourceDir}\manager\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{#SourceDir}\extension\com.mesh.workflow\*"; DestDir: "{app}\extension\com.mesh.workflow"; Flags: ignoreversion recursesubdirs createallsubdirs
; the AE panel itself (per-user CEP folder)
Source: "{#SourceDir}\extension\com.mesh.workflow\*"; DestDir: "{userappdata}\Adobe\CEP\extensions\com.mesh.workflow"; Flags: ignoreversion recursesubdirs createallsubdirs

[Dirs]
Name: "{userdocs}\MESH WORKFLOW"
Name: "{userdocs}\MESH WORKFLOW\Library"

[Registry]
Root: HKCU; Subkey: "Software\MESH WORKFLOW"; ValueType: string; ValueName: "InstallDir"; ValueData: "{app}"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\MESH WORKFLOW"; ValueType: string; ValueName: "Version"; ValueData: "{#AppVersion}"
; allow unsigned CEP panels (Adobe's documented developer switch) for AE 2020 - 2025+
Root: HKCU; Subkey: "Software\Adobe\CSXS.9";  ValueType: string; ValueName: "PlayerDebugMode"; ValueData: "1"
Root: HKCU; Subkey: "Software\Adobe\CSXS.10"; ValueType: string; ValueName: "PlayerDebugMode"; ValueData: "1"
Root: HKCU; Subkey: "Software\Adobe\CSXS.11"; ValueType: string; ValueName: "PlayerDebugMode"; ValueData: "1"
Root: HKCU; Subkey: "Software\Adobe\CSXS.12"; ValueType: string; ValueName: "PlayerDebugMode"; ValueData: "1"
Root: HKCU; Subkey: "Software\Adobe\CSXS.13"; ValueType: string; ValueName: "PlayerDebugMode"; ValueData: "1"
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "MESH WORKFLOW Manager"; ValueData: """{app}\MESHWorkflowManager.exe"" --background"; Tasks: autostart; Flags: uninsdeletevalue

[Icons]
Name: "{group}\MESH WORKFLOW Manager"; Filename: "{app}\MESHWorkflowManager.exe"
Name: "{group}\Uninstall MESH WORKFLOW"; Filename: "{uninstallexe}"
Name: "{userdesktop}\MESH WORKFLOW"; Filename: "{app}\MESHWorkflowManager.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\MESHWorkflowManager.exe"; Description: "Open MESH WORKFLOW Manager"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{userappdata}\Adobe\CEP\extensions\com.mesh.workflow"
Type: filesandordirs; Name: "{app}"
; Documents\MESH WORKFLOW (library, license, settings) is kept on purpose.

[Code]
var
  DownloadPage: TDownloadWizardPage;

function WebView2Installed(): Boolean;
var
  v: String;
begin
  Result :=
    (RegQueryStringValue(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', v) and (v <> '') and (v <> '0.0.0.0')) or
    (RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', v) and (v <> '') and (v <> '0.0.0.0'));
end;

procedure InitializeWizard;
begin
  DownloadPage := CreateDownloadPage(SetupMessage(msgWizardPreparing), 'Downloading Microsoft Edge WebView2 Runtime (needed by the Manager)...', nil);
end;

function NextButtonClick(CurPageID: Integer): Boolean;
var
  rc: Integer;
begin
  Result := True;
  if (CurPageID = wpReady) and (not WebView2Installed()) then
  begin
    DownloadPage.Clear;
    DownloadPage.Add('https://go.microsoft.com/fwlink/p/?LinkId=2124703', 'MicrosoftEdgeWebview2Setup.exe', '');
    DownloadPage.Show;
    try
      try
        DownloadPage.Download;
        Exec(ExpandConstant('{tmp}\MicrosoftEdgeWebview2Setup.exe'), '/silent /install', '', SW_HIDE, ewWaitUntilTerminated, rc);
      except
        MsgBox('WebView2 could not be downloaded. The extension still installs; for the Manager window install WebView2 from microsoft.com later.', mbInformation, MB_OK);
      end;
    finally
      DownloadPage.Hide;
    end;
  end;
end;
