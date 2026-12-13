using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Win32;

namespace MeshWorkflow
{
    /// <summary>All shared paths. Same folder the AE panel uses: Documents\MESH WORKFLOW.</summary>
    public static class Paths
    {
        public static readonly string Data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "MESH WORKFLOW");
        public static string Library => Path.Combine(Data, "Library");
        public static string License => Path.Combine(Data, "license.key");
        public static string Settings => Path.Combine(Data, "settings.json");
        public static string Ipc => Path.Combine(Data, "ipc");
        public static string Journal => Path.Combine(Data, "journal");
        public static string Logs => Path.Combine(Data, "logs");
        public static string AppDir => AppContext.BaseDirectory;
        public static string ExtensionSource => Path.Combine(AppDir, "extension", "com.mesh.workflow");
        public static string ExtensionTarget => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Adobe", "CEP", "extensions", "com.mesh.workflow");
        public const string Version = "1.1.0";

        public static void Ensure()
        {
            foreach (var d in new[] { Data, Library, Ipc, Journal, Logs }) Directory.CreateDirectory(d);
        }

        /// <summary>Copies data from the old MESH WORKFLOW 400X folder once. Never deletes the old folder.</summary>
        public static void MigrateOld()
        {
            try
            {
                var old = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "MESH WORKFLOW 400X");
                var marker = Path.Combine(Data, ".migrated");
                if (!Directory.Exists(old) || File.Exists(marker)) return;
                var oldLib = Path.Combine(old, "Library");
                if (Directory.Exists(oldLib)) Fs.CopyDir(oldLib, Library, overwrite: false);
                File.WriteAllText(marker, DateTime.Now.ToString("o"));
                Log.Write("migrated library from MESH WORKFLOW 400X");
            }
            catch (Exception e) { Log.Write("migration failed: " + e.Message); }
        }
    }

    public static class Log
    {
        static readonly object Gate = new object();
        public static void Write(string msg)
        {
            try
            {
                lock (Gate)
                {
                    Directory.CreateDirectory(Paths.Logs);
                    var f = Path.Combine(Paths.Logs, "manager.log");
                    if (File.Exists(f) && new FileInfo(f).Length > 2_000_000) File.Move(f, f + ".old", true);
                    var home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
                    File.AppendAllText(f, DateTime.Now.ToString("s") + " " + msg.Replace(home, "~") + Environment.NewLine);
                }
            }
            catch { }
        }
    }

    public static class Fs
    {
        public static void CopyDir(string src, string dst, bool overwrite = true)
        {
            Directory.CreateDirectory(dst);
            foreach (var f in Directory.GetFiles(src))
            {
                var to = Path.Combine(dst, Path.GetFileName(f));
                if (overwrite || !File.Exists(to)) File.Copy(f, to, overwrite);
            }
            foreach (var d in Directory.GetDirectories(src)) CopyDir(d, Path.Combine(dst, Path.GetFileName(d)), overwrite);
        }

        public static long DirSize(string dir, Func<FileInfo, bool> filter = null)
        {
            long total = 0;
            if (!Directory.Exists(dir)) return 0;
            try
            {
                foreach (var f in new DirectoryInfo(dir).EnumerateFiles("*", new EnumerationOptions { RecurseSubdirectories = true, IgnoreInaccessible = true }))
                    if (filter == null || filter(f)) total += f.Length;
            }
            catch { }
            return total;
        }

        public static void WriteJsonAtomic(string file, object obj)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(file));
            var tmp = file + ".tmp";
            File.WriteAllText(tmp, JsonSerializer.Serialize(obj, new JsonSerializerOptions { WriteIndented = true }));
            File.Move(tmp, file, true);
        }

        public static JsonNode ReadJson(string file)
        {
            try { return JsonNode.Parse(File.ReadAllText(file).TrimStart('\uFEFF')); } catch { return null; }
        }
    }

    /// <summary>MWV1- + uppercase SHA-256 of MachineGuid. Must match services.js getDeviceId() exactly.</summary>
    public static class DeviceId
    {
        static string _id;
        public static string Get()
        {
            if (_id != null) return _id;
            try
            {
                using var k = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, RegistryView.Registry64).OpenSubKey(@"SOFTWARE\Microsoft\Cryptography");
                var guid = (k?.GetValue("MachineGuid") as string ?? "").Trim();
                guid = string.Concat(guid.Where(c => !char.IsWhiteSpace(c)));
                if (guid.Length == 0) return "MWV1-UNAVAILABLE";
                var hash = SHA256.HashData(Encoding.UTF8.GetBytes(guid));
                _id = "MWV1-" + Convert.ToHexString(hash).ToUpperInvariant();
                return _id;
            }
            catch { return "MWV1-UNAVAILABLE"; }
        }
    }

    /// <summary>settings.json is shared with the panel; unknown keys are preserved.</summary>
    public static class Settings
    {
        public static JsonObject Load()
        {
            var n = Fs.ReadJson(Paths.Settings) as JsonObject ?? new JsonObject();
            if (n["whatsapp"] == null) n["whatsapp"] = "+923329531041";
            if (n["lite"] == null) n["lite"] = false;
            return n;
        }
        public static void Save(JsonObject o)
        {
            Directory.CreateDirectory(Paths.Data);
            var tmp = Paths.Settings + ".tmp";
            File.WriteAllText(tmp, o.ToJsonString(new JsonSerializerOptions { WriteIndented = true }));
            File.Move(tmp, Paths.Settings, true);
        }
        public static void SetStartWithWindows(bool on)
        {
            using var k = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run");
            if (on) k.SetValue("MESH WORKFLOW Manager", "\"" + Environment.ProcessPath + "\" --background");
            else k.DeleteValue("MESH WORKFLOW Manager", false);
        }
        public static bool StartsWithWindows()
        {
            using var k = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run");
            return k?.GetValue("MESH WORKFLOW Manager") != null;
        }
    }

    public class AeInstall
    {
        public string Name { get; set; }
        public string Version { get; set; }
        public string Exe { get; set; }
        public bool Supported { get; set; }
    }

    public static class AeDetector
    {
        public static List<AeInstall> Find()
        {
            var list = new List<AeInstall>();
            var roots = new[] { Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"C:\Program Files" }.Distinct();
            foreach (var pf in roots)
            {
                var adobe = Path.Combine(pf, "Adobe");
                if (!Directory.Exists(adobe)) continue;
                foreach (var d in Directory.GetDirectories(adobe, "Adobe After Effects*"))
                {
                    var exe = Path.Combine(d, "Support Files", "AfterFX.exe");
                    if (!File.Exists(exe)) continue;
                    var v = FileVersionInfo.GetVersionInfo(exe);
                    if (list.Any(x => x.Exe.Equals(exe, StringComparison.OrdinalIgnoreCase))) continue;
                    list.Add(new AeInstall { Name = Path.GetFileName(d), Version = v.ProductVersion ?? v.FileVersion, Exe = exe, Supported = v.FileMajorPart >= 17 });
                }
            }
            return list.OrderByDescending(x => x.Version).ToList();
        }

        public static Process Running() => Process.GetProcessesByName("AfterFX").FirstOrDefault();
    }

    /// <summary>Installs the CEP panel for the current user (no admin) and enables unsigned panels (PlayerDebugMode).</summary>
    public static class ExtensionInstaller
    {
        static readonly int[] CsxsVersions = { 9, 10, 11, 12, 13 };

        public static object Status()
        {
            var manifest = Path.Combine(Paths.ExtensionTarget, "CSXS", "manifest.xml");
            string installedVersion = null;
            if (File.Exists(manifest))
            {
                var m = System.Text.RegularExpressions.Regex.Match(File.ReadAllText(manifest), "ExtensionBundleVersion=\"([^\"]+)\"");
                installedVersion = m.Success ? m.Groups[1].Value : "?";
            }
            var debug = CsxsVersions.Select(v => { using var k = Registry.CurrentUser.OpenSubKey(@"Software\Adobe\CSXS." + v); return k?.GetValue("PlayerDebugMode") as string == "1"; }).Any(x => x);
            return new { installed = installedVersion != null, installedVersion, bundledVersion = Paths.Version, debugMode = debug, path = Paths.ExtensionTarget, sourceFound = Directory.Exists(Paths.ExtensionSource) };
        }

        public static string Install()
        {
            if (!Directory.Exists(Paths.ExtensionSource)) throw new Exception("Extension files are missing next to the Manager. Run MESH_WORKFLOW_Setup.exe again.");
            if (Directory.Exists(Paths.ExtensionTarget)) Directory.Delete(Paths.ExtensionTarget, true);
            Fs.CopyDir(Paths.ExtensionSource, Paths.ExtensionTarget);
            foreach (var v in CsxsVersions)
            {
                using var k = Registry.CurrentUser.CreateSubKey(@"Software\Adobe\CSXS." + v);
                k.SetValue("PlayerDebugMode", "1", RegistryValueKind.String);
            }
            Log.Write("extension installed to " + Paths.ExtensionTarget);
            return AeDetector.Running() != null ? "Installed. Restart After Effects, then open Window > Extensions > MESH WORKFLOW." : "Installed. Open After Effects > Window > Extensions > MESH WORKFLOW.";
        }

        public static string Remove()
        {
            if (Directory.Exists(Paths.ExtensionTarget)) Directory.Delete(Paths.ExtensionTarget, true);
            Log.Write("extension removed");
            return "Extension removed. Your library and license stay in Documents\\MESH WORKFLOW.";
        }
    }

    /// <summary>CPU via GetSystemTimes, RAM via GlobalMemoryStatusEx, disk via DriveInfo, GPU via nvidia-smi when present.</summary>
    public static class SystemMonitor
    {
        [DllImport("kernel32.dll")] static extern bool GetSystemTimes(out long idle, out long kernel, out long user);
        [StructLayout(LayoutKind.Sequential)]
        class MEMORYSTATUSEX { public uint dwLength = (uint)Marshal.SizeOf(typeof(MEMORYSTATUSEX)); public uint dwMemoryLoad; public ulong ullTotalPhys, ullAvailPhys, ullTotalPageFile, ullAvailPageFile, ullTotalVirtual, ullAvailVirtual, ullAvailExtendedVirtual; }
        [DllImport("kernel32.dll")] static extern bool GlobalMemoryStatusEx([In, Out] MEMORYSTATUSEX m);

        static long _idle, _total;
        static string _nvsmi;
        static DateTime _gpuAt = DateTime.MinValue;
        static (int? load, string name) _gpu = (null, null);

        public static object Read()
        {
            int? cpu = null;
            if (GetSystemTimes(out var idle, out var kernel, out var user))
            {
                var total = kernel + user;
                if (_total > 0 && total > _total) cpu = (int)Math.Round(100.0 * (1 - (double)(idle - _idle) / (total - _total)));
                _idle = idle; _total = total;
            }
            var m = new MEMORYSTATUSEX(); GlobalMemoryStatusEx(m);
            double? diskFree = null;
            try { diskFree = Math.Round(new DriveInfo(Path.GetPathRoot(Environment.SystemDirectory)).AvailableFreeSpace / 1073741824.0, 1); } catch { }
            if ((DateTime.Now - _gpuAt).TotalSeconds > 4) { _gpu = ReadGpu(); _gpuAt = DateTime.Now; }
            var ae = AeDetector.Running();
            long? aeMb = null; try { if (ae != null) aeMb = ae.WorkingSet64 / 1048576; } catch { }
            return new
            {
                time = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
                cpu,
                ram = (int)m.dwMemoryLoad,
                ramTotalGb = Math.Round(m.ullTotalPhys / 1073741824.0, 1),
                ramUsedGb = Math.Round((m.ullTotalPhys - m.ullAvailPhys) / 1073741824.0, 1),
                diskFreeGb = diskFree,
                gpu = _gpu.load,
                gpuName = _gpu.name,
                aeRunning = ae != null,
                aeMemoryMb = aeMb
            };
        }

        static (int?, string) ReadGpu()
        {
            try
            {
                _nvsmi ??= new[] { @"C:\Windows\System32\nvidia-smi.exe", @"C:\Program Files\NVIDIA Corporation\NVSMI\nvidia-smi.exe" }.FirstOrDefault(File.Exists) ?? "";
                if (_nvsmi.Length == 0) return (null, null);
                var psi = new ProcessStartInfo(_nvsmi, "--query-gpu=utilization.gpu,name --format=csv,noheader,nounits") { RedirectStandardOutput = true, UseShellExecute = false, CreateNoWindow = true };
                using var p = Process.Start(psi);
                var line = p.StandardOutput.ReadLine() ?? "";
                p.WaitForExit(2000);
                var parts = line.Split(',');
                if (parts.Length >= 2 && int.TryParse(parts[0].Trim(), out var load)) return (load, parts[1].Trim());
            }
            catch { }
            return (null, null);
        }
    }
}
