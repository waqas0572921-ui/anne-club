using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;

namespace MeshWorkflow
{
    /// <summary>
    /// Borderless, transparent, topmost window placed exactly over the After Effects window.
    /// Background = screenshot of AE, downscaled (cheap blur that runs fine on low-end GPUs) + tint.
    /// A CEP panel cannot draw outside itself, so the Manager draws this.
    /// </summary>
    public class OptimizerOverlay : Window
    {
        [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
        [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
        [StructLayout(LayoutKind.Sequential)] struct RECT { public int Left, Top, Right, Bottom; }

        readonly TextBlock _title = new TextBlock(), _step = new TextBlock();
        readonly Border _bar = new Border();
        readonly StackPanel _list = new StackPanel();
        double _barMax = 320;

        public OptimizerOverlay(bool lite)
        {
            WindowStyle = WindowStyle.None; AllowsTransparency = true; Background = Brushes.Transparent;
            Topmost = true; ShowInTaskbar = false; ShowActivated = false; ResizeMode = ResizeMode.NoResize;
            Title = "MESH WORKFLOW Optimizer";

            var r = AeRect();
            var grid = new Grid();
            var shot = Capture(r);
            if (shot != null)
            {
                var img = new Image { Source = shot, Stretch = Stretch.Fill };
                RenderOptions.SetBitmapScalingMode(img, BitmapScalingMode.HighQuality);
                if (!lite) img.Effect = new System.Windows.Media.Effects.BlurEffect { Radius = 6, RenderingBias = System.Windows.Media.Effects.RenderingBias.Performance };
                grid.Children.Add(img);
            }
            grid.Children.Add(new Rectangle { Fill = new SolidColorBrush(Color.FromArgb(150, 12, 11, 17)) });

            var card = new Border
            {
                Width = 380, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center,
                CornerRadius = new CornerRadius(18), Padding = new Thickness(26),
                Background = new SolidColorBrush(Color.FromArgb(225, 26, 21, 40)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(80, 205, 188, 255)), BorderThickness = new Thickness(1)
            };
            var sp = new StackPanel();
            sp.Children.Add(Spinner(lite));
            _title.Text = "Optimizing After Effects"; _title.FontSize = 18; _title.FontWeight = FontWeights.SemiBold; _title.Foreground = Brushes.White;
            _title.HorizontalAlignment = HorizontalAlignment.Center; _title.Margin = new Thickness(0, 16, 0, 4);
            _step.Text = "Starting..."; _step.FontSize = 12.5; _step.Foreground = new SolidColorBrush(Color.FromRgb(205, 188, 255));
            _step.HorizontalAlignment = HorizontalAlignment.Center; _step.TextWrapping = TextWrapping.Wrap; _step.TextAlignment = TextAlignment.Center;
            sp.Children.Add(_title); sp.Children.Add(_step);
            var track = new Border { Height = 6, CornerRadius = new CornerRadius(3), Background = new SolidColorBrush(Color.FromArgb(40, 255, 255, 255)), Margin = new Thickness(0, 16, 0, 10), Width = _barMax };
            _bar.Height = 6; _bar.CornerRadius = new CornerRadius(3); _bar.HorizontalAlignment = HorizontalAlignment.Left; _bar.Width = 0;
            _bar.Background = new LinearGradientBrush(Color.FromRgb(155, 107, 255), Color.FromRgb(255, 122, 217), 0);
            track.Child = _bar; sp.Children.Add(track);
            sp.Children.Add(_list);
            var brand = new TextBlock { Text = "MESH WORKFLOW v1.1", FontSize = 10.5, Foreground = new SolidColorBrush(Color.FromArgb(120, 255, 255, 255)), HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 12, 0, 0) };
            sp.Children.Add(brand);
            card.Child = sp;
            TextElement.SetFontFamily(card, new FontFamily("Segoe UI"));
            grid.Children.Add(card);
            Content = grid;

            SourceInitialized += (s, e) =>
            {
                var h = new WindowInteropHelper(this).Handle;
                SetWindowPos(h, new IntPtr(-1), r.Left, r.Top, r.Right - r.Left, r.Bottom - r.Top, 0x0010 /*NOACTIVATE*/);
            };
            Opacity = 0;
            Loaded += (s, e) => BeginAnimation(OpacityProperty, new DoubleAnimation(0, 1, TimeSpan.FromMilliseconds(lite ? 1 : 260)));
        }

        UIElement Spinner(bool lite)
        {
            var g = new Grid { Width = 64, Height = 64, HorizontalAlignment = HorizontalAlignment.Center };
            g.Children.Add(new Ellipse { Stroke = new SolidColorBrush(Color.FromArgb(40, 205, 188, 255)), StrokeThickness = 5 });
            var arc = new Ellipse
            {
                StrokeThickness = 5, StrokeDashArray = new DoubleCollection { 9, 30 }, StrokeDashCap = PenLineCap.Round,
                Stroke = new LinearGradientBrush(Color.FromRgb(155, 107, 255), Color.FromRgb(255, 122, 217), 45),
                RenderTransformOrigin = new Point(0.5, 0.5)
            };
            var rot = new RotateTransform(); arc.RenderTransform = rot;
            rot.BeginAnimation(RotateTransform.AngleProperty, new DoubleAnimation(0, 360, TimeSpan.FromSeconds(lite ? 1.4 : 0.9)) { RepeatBehavior = RepeatBehavior.Forever });
            g.Children.Add(arc);
            return g;
        }

        public void Update(int percent, string message, List<OptStep> steps)
        {
            _step.Text = message;
            _bar.BeginAnimation(WidthProperty, new DoubleAnimation(_barMax * Math.Max(0, Math.Min(100, percent)) / 100.0, TimeSpan.FromMilliseconds(250)));
            _list.Children.Clear();
            foreach (var s in steps)
                _list.Children.Add(new TextBlock
                {
                    Text = (s.state == "done" ? "✓  " : s.state == "run" ? "…  " : "•  ") + s.label + (string.IsNullOrEmpty(s.detail) ? "" : " - " + s.detail),
                    FontSize = 11.5, TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0, 2, 0, 2),
                    Foreground = s.state == "done" ? new SolidColorBrush(Color.FromRgb(69, 211, 154)) : new SolidColorBrush(Color.FromArgb(190, 255, 255, 255))
                });
        }

        public void FadeClose()
        {
            var a = new DoubleAnimation(1, 0, TimeSpan.FromMilliseconds(300));
            a.Completed += (s, e) => Close();
            BeginAnimation(OpacityProperty, a);
        }

        static RECT AeRect()
        {
            var ae = AeDetector.Running();
            if (ae != null && ae.MainWindowHandle != IntPtr.Zero && !IsIconic(ae.MainWindowHandle) && GetWindowRect(ae.MainWindowHandle, out var r) && r.Right - r.Left > 200)
                return r;
            var s = System.Windows.Forms.Screen.PrimaryScreen.Bounds;
            return new RECT { Left = s.Left, Top = s.Top, Right = s.Right, Bottom = s.Bottom };
        }

        /// <summary>Screenshot of the AE area, downscaled 10x: looks blurred and costs almost nothing to draw.</summary>
        static BitmapSource Capture(RECT r)
        {
            try
            {
                int w = r.Right - r.Left, h = r.Bottom - r.Top;
                using var bmp = new System.Drawing.Bitmap(w, h);
                using (var g = System.Drawing.Graphics.FromImage(bmp)) g.CopyFromScreen(r.Left, r.Top, 0, 0, new System.Drawing.Size(w, h));
                int sw = Math.Max(16, w / 10), sh = Math.Max(16, h / 10);
                using var small = new System.Drawing.Bitmap(sw, sh);
                using (var g = System.Drawing.Graphics.FromImage(small))
                {
                    g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBilinear;
                    g.DrawImage(bmp, 0, 0, sw, sh);
                }
                var hb = small.GetHbitmap();
                try { var src = Imaging.CreateBitmapSourceFromHBitmap(hb, IntPtr.Zero, Int32Rect.Empty, BitmapSizeOptions.FromEmptyOptions()); src.Freeze(); return src; }
                finally { DeleteObject(hb); }
            }
            catch { return null; }
        }
        [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr h);
    }
}
