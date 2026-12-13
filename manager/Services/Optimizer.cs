using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace MeshWorkflow
{
    public class OptStep
    {
        public string key { get; set; }
        public string label { get; set; }
        public string state { get; set; } = "";
        public string detail { get; set; } = "";
    }

    /// <summary>Real, reversible optimizations. Every step reports what it actually did.</summary>
    public static class Optimizer
    {
        const string HighPerf = "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c";
        static string TempDir => Path.GetTempPath();
        static string[] MediaCacheDirs
        {
            get
            {
                var common = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Adobe", "Common");
                return new[] { Path.Combine(common, "Media Cache Files"), Path.Combine(common, "Media Cache"), Path.Combine(common, "Peak Files") };
            }
        }

        public static object Scan()
        {
            var cutoff = DateTime.Now.AddHours(-24);
            long temp = Fs.DirSize(TempDir, f => f.LastWriteTime < cutoff);
            long media = MediaCacheDirs.Sum(d => Fs.DirSize(d));
            return new
            {
                tempMb = temp / 1048576,
                mediaCacheMb = media / 1048576,
                powerPlan = ActivePlanName(),
                highPerformance = ActivePlanGuid() == HighPerf,
                canRestorePower = File.Exists(PowerRestoreFile),
                aeRunning = AeDetector.Running() != null,
                aePriority = AePriority()
            };
        }

        static string AePriority() { try { return AeDetector.Running()?.PriorityClass.ToString(); } catch { return null; } }

        public static string CleanTemp()
        {
            var cutoff = DateTime.Now.AddHours(-24);
            long freed = 0; int files = 0, skipped = 0;
            foreach (var f in SafeFiles(TempDir))
            {
                try
                {
                    if (f.LastWriteTime >= cutoff) continue;
                    var len = f.Length; f.Delete(); freed += len; files++;
                }
                catch { skipped++; }
            }
            RemoveEmptyDirs(TempDir, cutoff);
            return $"{files} file(s), {freed / 1048576} MB freed" + (skipped > 0 ? $", {skipped} in use (skipped)" : "");
        }

        public static string CleanMediaCache()
        {
            long freed = 0; int files = 0, skipped = 0;
            foreach (var d in MediaCacheDirs)
                foreach (var f in SafeFiles(d))
                {
                    try { var len = f.Length; f.Delete(); freed += len; files++; } catch { skipped++; }
                }
            return $"{files} file(s), {freed / 1048576} MB freed" + (skipped > 0 ? $", {skipped} in use (skipped)" : "");
        }

        static IEnumerable<FileInfo> SafeFiles(string dir)
        {
            if (!Directory.Exists(dir)) return Enumerable.Empty<FileInfo>();
            try { return new DirectoryInfo(dir).EnumerateFiles("*", new EnumerationOptions { RecurseSubdirectories = true, IgnoreInaccessible = true, AttributesToSkip = FileAttributes.ReparsePoint | FileAttributes.System }).ToList(); }
            catch { return Enumerable.Empty<FileInfo>(); }
        }

        static void RemoveEmptyDirs(string root, DateTime cutoff)
        {
            try
            {
                foreach (var d in Directory.GetDirectories(root))
                {
                    try
                    {
                        RemoveEmptyDirs(d, cutoff);
                        if (!Directory.EnumerateFileSystemEntries(d).Any() && Directory.GetLastWriteTime(d) < cutoff) Directory.Delete(d);
                    }
                    catch { }
                }
            }
            catch { }
        }

        // ---------------- power plan (reversible)
        static string PowerRestoreFile => Path.Combine(Paths.Ipc, "power-restore.json");

        static string Run(string exe, string args)
        {
            var psi = new ProcessStartInfo(exe, args) { RedirectStandardOutput = true, RedirectStandardError = true, UseShellExecute = false, CreateNoWindow = true };
            using var p = Process.Start(psi);
            var o = p.StandardOutput.ReadToEnd();
            p.WaitForExit(8000);
            return o;
        }
        static string ActivePlanGuid()
        {
            try { var m = Regex.Match(Run("powercfg", "/getactivescheme"), "([0-9a-fA-F-]{36})"); return m.Success ? m.Groups[1].Value.ToLowerInvariant() : null; } catch { return null; }
        }
        static string ActivePlanName()
        {
            try { var m = Regex.Match(Run("powercfg", "/getactivescheme"), "\\((.+)\\)"); return m.Success ? m.Groups[1].Value : null; } catch { return null; }
        }
        public static string HighPerformance()
        {
            var cur = ActivePlanGuid();
            if (cur == HighPerf) return "already High performance";
            var list = Run("powercfg", "/list");
            if (list.IndexOf(HighPerf, StringComparison.OrdinalIgnoreCase) < 0) return "High performance plan is not available on this PC (left unchanged)";
            if (cur != null && !File.Exists(PowerRestoreFile)) Fs.WriteJsonAtomic(PowerRestoreFile, new { guid = cur });
            Run("powercfg", "/setactive " + HighPerf);
            return ActivePlanGuid() == HighPerf ? "switched to High performance (undo in Manager > Optimizer)" : "Windows did not allow the change";
        }
        public static string RestorePower()
        {
            var n = Fs.ReadJson(PowerRestoreFile);
            var g = n?["guid"]?.GetValue<string>();
            if (string.IsNullOrEmpty(g)) return "Nothing to restore";
            Run("powercfg", "/setactive " + g);
            File.Delete(PowerRestoreFile);
            return "Power plan restored";
        }

        public static string RaiseAePriority()
        {
            var ae = AeDetector.Running();
            if (ae == null) return "After Effects is not running";
            try { ae.PriorityClass = ProcessPriorityClass.AboveNormal; return "After Effects priority: Above normal (resets when AE restarts)"; }
            catch (Exception e) { return "could not change priority: " + e.Message; }
        }

        /// <summary>Runs the steps the panel asked for, writing progress for the panel to show.</summary>
        public static async Task RunRequest(string id, Dictionary<string, bool> want, Action<int, string, List<OptStep>, bool, bool> report)
        {
            var steps = new List<OptStep>();
            if (want.GetValueOrDefault("temp")) steps.Add(new OptStep { key = "temp", label = "Clean temp files" });
            if (want.GetValueOrDefault("media")) steps.Add(new OptStep { key = "media", label = "Clean Adobe Media Cache" });
            if (want.GetValueOrDefault("power")) steps.Add(new OptStep { key = "power", label = "Power plan" });
            if (want.GetValueOrDefault("prio")) steps.Add(new OptStep { key = "prio", label = "After Effects priority" });
            var error = false;
            for (int i = 0; i < steps.Count; i++)
            {
                var s = steps[i]; s.state = "run";
                report((int)(100.0 * i / Math.Max(1, steps.Count)), s.label + "...", steps, false, false);
                try
                {
                    s.detail = await Task.Run(() => s.key switch
                    {
                        "temp" => CleanTemp(),
                        "media" => CleanMediaCache(),
                        "power" => HighPerformance(),
                        "prio" => RaiseAePriority(),
                        _ => ""
                    });
                    s.state = "done";
                }
                catch (Exception e) { s.state = ""; s.detail = "failed: " + e.Message; error = true; }
                Log.Write("optimize " + s.key + ": " + s.detail);
            }
            report(100, error ? "Finished with problems - see the steps" : "Optimization complete", steps, true, error);
        }
    }
}
