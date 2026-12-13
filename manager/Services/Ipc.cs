using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json.Nodes;
using System.Windows;
using System.Windows.Threading;

namespace MeshWorkflow
{
    /// <summary>
    /// File-based link with the AE panel (Documents\MESH WORKFLOW\ipc):
    ///   manager.json   heartbeat (panel checks the Manager is running)
    ///   monitor.json   CPU/RAM/GPU/disk readings for the panel status bar
    ///   optimize.request.json -> optimize.progress.json
    /// Works without network ports, so no firewall prompt.
    /// </summary>
    public class IpcService
    {
        readonly DispatcherTimer _timer;
        bool _busy;
        public static object LastMonitor;

        public IpcService()
        {
            _timer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2) };
            _timer.Tick += (s, e) => Tick();
        }
        public void Start() { Tick(); _timer.Start(); }

        void Tick()
        {
            try
            {
                var now = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
                Fs.WriteJsonAtomic(Path.Combine(Paths.Ipc, "manager.json"), new { time = now, pid = Environment.ProcessId, version = Paths.Version });
                LastMonitor = SystemMonitor.Read();
                Fs.WriteJsonAtomic(Path.Combine(Paths.Ipc, "monitor.json"), LastMonitor);
                var req = Path.Combine(Paths.Ipc, "optimize.request.json");
                if (!_busy && File.Exists(req)) HandleOptimize(req);
            }
            catch (Exception e) { Log.Write("ipc tick: " + e.Message); }
        }

        async void HandleOptimize(string file)
        {
            JsonNode n = Fs.ReadJson(file);
            try { File.Delete(file); } catch { }
            if (n == null) return;
            var id = n["id"]?.ToString() ?? "";
            var time = n["time"]?.GetValue<long>() ?? 0;
            if (DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() - time > 60000) { Log.Write("ignored old optimize request"); return; }
            var want = new Dictionary<string, bool>();
            if (n["steps"] is JsonObject st) foreach (var kv in st) want[kv.Key] = kv.Value?.GetValue<bool>() ?? false;
            _busy = true;
            var lite = Settings.Load()["lite"]?.GetValue<bool>() ?? false;
            OptimizerOverlay overlay = null;
            if (want.GetValueOrDefault("overlay")) { overlay = new OptimizerOverlay(lite); overlay.Show(); }
            var progressFile = Path.Combine(Paths.Ipc, "optimize.progress.json");
            try
            {
                await Optimizer.RunRequest(id, want, (pct, msg, steps, done, error) =>
                {
                    Fs.WriteJsonAtomic(progressFile, new { id, percent = pct, message = msg, steps, done, error });
                    Application.Current.Dispatcher.Invoke(() => overlay?.Update(pct, msg, steps));
                });
                await System.Threading.Tasks.Task.Delay(900);
            }
            catch (Exception e)
            {
                Fs.WriteJsonAtomic(progressFile, new { id, percent = 100, message = "Optimizer error: " + e.Message, steps = new object[0], done = true, error = true });
            }
            finally { overlay?.FadeClose(); _busy = false; }
        }
    }
}
