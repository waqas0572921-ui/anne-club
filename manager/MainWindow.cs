using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Media;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;

namespace MeshWorkflow
{
    /// <summary>Main window: hosts the web UI (web\index.html) in WebView2 and answers its bridge calls.</summary>
    public class MainWindow : Window
    {
        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int attr, ref int val, int size);
        readonly WebView2 _web = new WebView2();

        public MainWindow()
        {
            Title = "MESH WORKFLOW Manager";
            Width = 1180; Height = 760; MinWidth = 900; MinHeight = 600;
            WindowStartupLocation = WindowStartupLocation.CenterScreen;
            Background = new SolidColorBrush(Color.FromRgb(12, 11, 17));
            try { Icon = System.Windows.Media.Imaging.BitmapFrame.Create(new Uri("pack://application:,,,/Assets/mesh.ico")); } catch { }
            Content = _web;
            SourceInitialized += (s, e) =>
            {
                var h = new WindowInteropHelper(this).Handle; int on = 1;
                DwmSetWindowAttribute(h, 20, ref on, 4); // dark title bar
                int mica = 2; DwmSetWindowAttribute(h, 38, ref mica, 4); // Windows 11 backdrop when available
            };
            Closing += (s, e) =>
            {
                // keep running in the tray so the AE panel can use the optimizer and monitor
                e.Cancel = true; Hide();
            };
            Loaded += async (s, e) => await InitWeb();
        }

        async Task InitWeb()
        {
            try
            {
                var udf = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MESH WORKFLOW", "WebView2");
                var env = await CoreWebView2Environment.CreateAsync(null, udf);
                await _web.EnsureCoreWebView2Async(env);
                var core = _web.CoreWebView2;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.SetVirtualHostNameToFolderMapping("mesh.app", Path.Combine(Paths.AppDir, "web"), CoreWebView2HostResourceAccessKind.DenyCors);
                core.WebMessageReceived += OnMessage;
                core.NewWindowRequested += (s, e) => { e.Handled = true; OpenUrl(e.Uri); };
                core.Navigate("https://mesh.app/index.html");
            }
            catch (Exception ex)
            {
                Log.Write("WebView2 failed: " + ex.Message);
                MessageBox.Show("Microsoft Edge WebView2 Runtime is needed.\nThe installer normally adds it. Download: https://go.microsoft.com/fwlink/p/?LinkId=2124703\n\n" + ex.Message, "MESH WORKFLOW", MessageBoxButton.OK, MessageBoxImage.Warning);
            }
        }

        async void OnMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            string id = null;
            try
            {
                var msg = JsonNode.Parse(e.WebMessageAsJson);
                id = msg["id"]?.ToString();
                var cmd = msg["cmd"]?.ToString();
                var args = msg["args"] as JsonObject ?? new JsonObject();
                var result = await Task.Run(() => Handle(cmd, args));
                Reply(id, true, result);
            }
            catch (Exception ex) { Log.Write("bridge error: " + ex.Message); Reply(id, false, ex.Message); }
        }

        void Reply(string id, bool ok, object data)
        {
            var json = JsonSerializer.Serialize(new { id, ok, data });
            Dispatcher.Invoke(() => _web.CoreWebView2?.PostWebMessageAsJson(json));
        }

        static string S(JsonObject a, string k) => a[k]?.ToString();

        object Handle(string cmd, JsonObject a)
        {
            switch (cmd)
            {
                case "init":
                    return new { deviceId = DeviceId.Get(), version = Paths.Version, data = Paths.Data, library = Paths.Library, startWithWindows = Settings.StartsWithWindows(), settings = Settings.Load() };
                case "ae.status":
                    return new { installs = AeDetector.Find(), running = AeDetector.Running() != null, extension = ExtensionInstaller.Status() };
                case "ae.launch":
                    {
                        var exe = S(a, "exe") ?? AeDetector.Find().FirstOrDefault()?.Exe;
                        if (exe == null || !File.Exists(exe)) throw new Exception("After Effects not found");
                        Process.Start(new ProcessStartInfo(exe) { UseShellExecute = true });
                        return "Starting After Effects...";
                    }
                case "ext.install": return ExtensionInstaller.Install();
                case "ext.remove": return ExtensionInstaller.Remove();
                case "license.read": return File.Exists(Paths.License) ? File.ReadAllText(Paths.License) : null;
                case "license.save":
                    File.WriteAllText(Paths.License, S(a, "token"));
                    Log.Write("license saved from Manager");
                    return "saved";
                case "settings.save":
                    {
                        var cur = Settings.Load();
                        if (a["settings"] is JsonObject inc) foreach (var kv in inc.ToList()) cur[kv.Key] = kv.Value?.DeepClone();
                        Settings.Save(cur);
                        return "saved";
                    }
                case "autostart": Settings.SetStartWithWindows(a["on"]?.GetValue<bool>() ?? false); return Settings.StartsWithWindows();
                case "monitor": return IpcService.LastMonitor ?? SystemMonitor.Read();
                case "opt.scan": return Optimizer.Scan();
                case "opt.temp": return Optimizer.CleanTemp();
                case "opt.media": return Optimizer.CleanMediaCache();
                case "opt.power": return Optimizer.HighPerformance();
                case "opt.restorePower": return Optimizer.RestorePower();
                case "opt.prio": return Optimizer.RaiseAePriority();
                case "opt.run":
                    {
                        var rid = Guid.NewGuid().ToString("N");
                        Fs.WriteJsonAtomic(Path.Combine(Paths.Ipc, "optimize.request.json"), new { id = rid, time = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(), steps = a["steps"] });
                        return rid;
                    }
                case "opt.progress": return Fs.ReadJson(Path.Combine(Paths.Ipc, "optimize.progress.json"));
                case "lib.scan": return LibScan(S(a, "dir"));
                case "lib.entries": return LibEntries();
                case "lib.apply": return LibApply(a);
                case "lib.undo": return LibUndo();
                case "lib.add": return Dispatcher.Invoke(() => LibAdd(S(a, "sub")));
                case "shell.open":
                    {
                        var p = S(a, "path");
                        if (p == "data") p = Paths.Data; else if (p == "library") p = Paths.Library; else if (p == "logs") p = Paths.Logs;
                        if (!p.StartsWith(Paths.Data, StringComparison.OrdinalIgnoreCase)) throw new Exception("Only MESH WORKFLOW folders can be opened from here");
                        Directory.CreateDirectory(p);
                        Process.Start(new ProcessStartInfo("explorer.exe", "\"" + p + "\"") { UseShellExecute = true });
                        return "ok";
                    }
                case "url.open": OpenUrl(S(a, "url")); return "ok";
                case "app.exit": Dispatcher.Invoke(() => ((App)Application.Current).ExitApp()); return "bye";
                default: throw new Exception("Unknown command " + cmd);
            }
        }

        static void OpenUrl(string url)
        {
            if (url == null || !(url.StartsWith("https://") || url.StartsWith("http://"))) return;
            Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
        }

        // ---------------- library (same folder + rules as the AE panel)
        static object LibScan(string sub)
        {
            var root = string.IsNullOrEmpty(sub) ? Paths.Library : Path.Combine(Paths.Library, sub);
            Directory.CreateDirectory(root);
            var files = new DirectoryInfo(root).EnumerateFiles("*", new EnumerationOptions { RecurseSubdirectories = true, IgnoreInaccessible = true })
                .Where(f => !f.Name.EndsWith(".mesh.json", StringComparison.OrdinalIgnoreCase)).Take(20000)
                .Select(f => new { name = f.Name, rel = Path.GetRelativePath(Paths.Library, f.FullName).Replace('\\', '/'), size = f.Length, ext = f.Extension.ToLowerInvariant() }).ToList();
            var folders = Directory.GetDirectories(Paths.Library).Select(Path.GetFileName).ToList();
            return new { files, folders, root = Paths.Library };
        }

        static object LibEntries()
        {
            var lib = Paths.Library; Directory.CreateDirectory(lib);
            var existing = Directory.GetDirectories(lib).Select(Path.GetFileName).ToList();
            var ov = Path.Combine(lib, "Overlays");
            if (Directory.Exists(ov)) existing.AddRange(Directory.GetDirectories(ov).Select(d => "Overlays/" + Path.GetFileName(d)));
            var entries = new List<object>();
            void Collect(string rel)
            {
                var dir = rel == "" ? lib : Path.Combine(lib, rel);
                if (!Directory.Exists(dir)) return;
                foreach (var f in Directory.GetFiles(dir))
                {
                    var n = Path.GetFileName(f);
                    if (n.EndsWith(".mesh.json", StringComparison.OrdinalIgnoreCase)) continue;
                    entries.Add(new { path = (rel == "" ? "" : rel + "/") + n, name = n, sidecar = Fs.ReadJson(f + ".mesh.json") });
                }
            }
            Collect("");
            var unsorted = existing.FirstOrDefault(x => x.Equals("Unsorted", StringComparison.OrdinalIgnoreCase));
            if (unsorted != null) Collect(unsorted);
            return new { entries, existing };
        }

        static object LibApply(JsonObject a)
        {
            var lib = Paths.Library;
            var created = new List<string>(); var moved = new List<object>(); var failed = new List<string>();
            foreach (var f in (a["createFolders"] as JsonArray ?? new JsonArray()))
            {
                var name = f.ToString();
                try { Directory.CreateDirectory(SafeJoin(lib, name)); created.Add(name); } catch (Exception e) { failed.Add(name + ": " + e.Message); }
            }
            foreach (var m in (a["moves"] as JsonArray ?? new JsonArray()))
            {
                var from = m["from"].ToString(); var to = m["to"].ToString();
                try
                {
                    var src = SafeJoin(lib, from); var dst = SafeJoin(lib, to);
                    if (File.Exists(dst)) throw new Exception("a file with this name is already there");
                    Directory.CreateDirectory(Path.GetDirectoryName(dst));
                    File.Move(src, dst);
                    if (File.Exists(src + ".mesh.json")) File.Move(src + ".mesh.json", dst + ".mesh.json");
                    moved.Add(new { from, to });
                }
                catch (Exception e) { failed.Add(from + ": " + e.Message); }
            }
            Fs.WriteJsonAtomic(Path.Combine(Paths.Journal, "organize-" + DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() + ".json"), new { lib, moved, created });
            Log.Write($"library organize: {created.Count} folders, {moved.Count} moved, {failed.Count} failed");
            return new { created, moved = moved.Count, failed };
        }

        static object LibUndo()
        {
            var j = new DirectoryInfo(Paths.Journal).GetFiles("organize-*.json").Where(f => !f.Name.Contains(".undone")).OrderByDescending(f => f.Name).FirstOrDefault();
            if (j == null) return "Nothing to undo";
            var d = Fs.ReadJson(j.FullName); var lib = d["lib"].ToString(); int n = 0, fail = 0;
            foreach (var m in (d["moved"] as JsonArray).Reverse())
            {
                try { File.Move(SafeJoin(lib, m["to"].ToString()), SafeJoin(lib, m["from"].ToString())); n++; } catch { fail++; }
            }
            File.Move(j.FullName, j.FullName.Replace(".json", ".undone.json"));
            return $"Undo: {n} file(s) moved back" + (fail > 0 ? $", {fail} failed" : "");
        }

        static string SafeJoin(string root, string rel)
        {
            var full = Path.GetFullPath(Path.Combine(root, rel.Replace('/', Path.DirectorySeparatorChar)));
            if (!full.StartsWith(Path.GetFullPath(root), StringComparison.OrdinalIgnoreCase)) throw new Exception("Path outside the library");
            return full;
        }

        string LibAdd(string sub)
        {
            var dlg = new Microsoft.Win32.OpenFileDialog { Multiselect = true, Title = "Add files to the MESH library" };
            if (dlg.ShowDialog(this) != true) return "Cancelled";
            var dir = SafeJoin(Paths.Library, sub ?? ""); Directory.CreateDirectory(dir);
            int n = 0;
            foreach (var f in dlg.FileNames)
            {
                var to = Path.Combine(dir, Path.GetFileName(f));
                if (File.Exists(to)) continue;
                File.Copy(f, to); n++;
            }
            return n + " file(s) added (copied; originals untouched)";
        }
    }
}
