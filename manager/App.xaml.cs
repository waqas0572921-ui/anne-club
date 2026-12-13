using System;
using System.Linq;
using System.Threading;
using System.Windows;

namespace MeshWorkflow
{
    public partial class App : Application
    {
        Mutex _single;
        EventWaitHandle _showSignal;
        System.Windows.Forms.NotifyIcon _tray;
        MainWindow _main;
        IpcService _ipc;

        protected override void OnStartup(StartupEventArgs e)
        {
            base.OnStartup(e);
            _single = new Mutex(true, "MESH_WORKFLOW_MANAGER_SINGLE", out var first);
            _showSignal = new EventWaitHandle(false, EventResetMode.AutoReset, "MESH_WORKFLOW_MANAGER_SHOW");
            bool background = e.Args.Any(a => a.Equals("--background", StringComparison.OrdinalIgnoreCase));
            if (!first)
            {
                if (!background) _showSignal.Set(); // bring the running Manager to front
                Shutdown();
                return;
            }

            Paths.Ensure();
            Paths.MigrateOld();
            Log.Write("Manager " + Paths.Version + " started" + (background ? " (background)" : ""));
            DispatcherUnhandledException += (s, ex) => { Log.Write("UI error: " + ex.Exception); ex.Handled = true; };

            _ipc = new IpcService();
            _ipc.Start();
            SetupTray();

            var t = new Thread(() => { while (true) { _showSignal.WaitOne(); Dispatcher.Invoke(ShowMain); } }) { IsBackground = true };
            t.Start();

            if (!background) ShowMain();
        }

        void SetupTray()
        {
            _tray = new System.Windows.Forms.NotifyIcon
            {
                Text = "MESH WORKFLOW Manager",
                Icon = System.Drawing.Icon.ExtractAssociatedIcon(Environment.ProcessPath),
                Visible = true
            };
            var menu = new System.Windows.Forms.ContextMenuStrip();
            menu.Items.Add("Open MESH WORKFLOW", null, (s, e) => ShowMain());
            menu.Items.Add("Exit", null, (s, e) => ExitApp());
            _tray.ContextMenuStrip = menu;
            _tray.DoubleClick += (s, e) => ShowMain();
        }

        public void ShowMain()
        {
            if (_main == null) { _main = new MainWindow(); _main.Closed += (s, e) => _main = null; }
            _main.Show();
            if (_main.WindowState == WindowState.Minimized) _main.WindowState = WindowState.Normal;
            _main.Activate();
        }

        public void ExitApp()
        {
            _tray.Visible = false; _tray.Dispose();
            Log.Write("Manager exit");
            Shutdown();
        }
    }
}
