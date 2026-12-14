using System.Diagnostics;
using System.Text;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Gomez;

internal sealed class ScoutWindow : Form
{
    const string Origin = "https://gomez.invalid/";
    readonly WebView2 view = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(15, 19, 25), AllowExternalDrop = false };
    CoreWebView2 Web => view.CoreWebView2;
    bool scanning, checking, installing;
    Process scanner;
    Updater.Release latest;
    readonly string updatedFrom;
    readonly CancellationTokenSource closing = new();
    public ScoutWindow(string updatedFrom = null)
    {
        this.updatedFrom = updatedFrom;
        Text = "FM Gomez";
        BackColor = view.DefaultBackgroundColor;
        AutoScaleMode = AutoScaleMode.Dpi;
        Icon = Icon.ExtractAssociatedIcon(Environment.ProcessPath);
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(940, 620);
        var area = Screen.PrimaryScreen.WorkingArea;
        Size = new Size(Math.Min(area.Width, (int)(1580 * DeviceDpi / 96.0)), Math.Min(area.Height, (int)(990 * DeviceDpi / 96.0)));
        if (area.Width <= Width + 120 || area.Height <= Height + 40) WindowState = FormWindowState.Maximized;
        Controls.Add(view);
        Shown += Start;
        FormClosing += (_,_) =>
        {
            closing.Cancel();
            try { if (scanner is { HasExited: false }) scanner.Kill(); } catch { }
        };
    }

    async void Start(object sender, EventArgs e)
    {
        try
        {
            var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Live.Home, "WebView"));
            await view.EnsureCoreWebView2Async(env);
            var web = Web;
            web.Settings.AreDevToolsEnabled = false;
            web.Settings.AreDefaultContextMenusEnabled = false;
            web.Settings.AreHostObjectsAllowed = false;
            web.Settings.IsPasswordAutosaveEnabled = false;
            web.Settings.IsGeneralAutofillEnabled = false;
            web.Settings.IsStatusBarEnabled = false;
            web.Settings.IsZoomControlEnabled = false;
            web.NavigationStarting += (_,a) => a.Cancel = a.Uri != Origin;
            web.NewWindowRequested += (_,a) => a.Handled = true;
            web.PermissionRequested += (_,a) => a.State = CoreWebView2PermissionState.Deny;
            web.DownloadStarting += Export;
            web.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All, CoreWebView2WebResourceRequestSourceKinds.All);
            web.WebResourceRequested += Resource;
            web.WebMessageReceived += HandleMessage;
            web.Navigate(Origin);
        }
        catch (Exception ex)
        {
            if (IsDisposed) return;
            MessageBox.Show(this, "Could not open FM Gomez. Check that the Microsoft Edge WebView2 Runtime is installed.\n\n" + ex.Message, Text);
            Close();
        }
    }

    static Stream Asset(string name) => typeof(ScoutWindow).Assembly.GetManifestResourceStream("ui/" + name);

    // Virtual origin. No HTTP listener, external CDN or remote navigation.
    void Resource(object sender, CoreWebView2WebResourceRequestedEventArgs e)
    {
        string path = e.Request.Uri.StartsWith(Origin, StringComparison.Ordinal) ? e.Request.Uri[Origin.Length..].Split('?')[0] : null;
        if (path == "") path = "index.html";
        Stream stream = null;
        string mime = "text/plain";
        try
        {
            if (path == "players.json")
            {
                // Chromium may retain the response stream after fetch completes. Never
                // pass it a file handle to the snapshot that the next read must replace.
                stream = new MemoryStream(File.ReadAllBytes(Live.Database), writable: false);
                mime = "application/json";
            }
            else if (path != null && !path.Contains('/') && !path.Contains('\\'))
            {
                stream = Asset(path);
                mime = Path.GetExtension(path) switch
                {
                    ".html" => "text/html", ".css" => "text/css", ".js" => "text/javascript",
                    ".svg" => "image/svg+xml", _ => mime
                };
            }
        }
        catch (Exception err) when (err is IOException or UnauthorizedAccessException) { }
        bool ok = stream != null;
        e.Response = Web.Environment.CreateWebResourceResponse(stream ?? new MemoryStream(), ok ? 200 : 404,
            ok ? "OK" : "Not found", $"Content-Type: {mime}; charset=utf-8\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nContent-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    }

    void Export(object sender, CoreWebView2DownloadStartingEventArgs e)
    {
        if (!e.DownloadOperation.Uri.StartsWith("blob:" + Origin, StringComparison.Ordinal)) { e.Cancel = true; return; }
        var deferral = e.GetDeferral();
        BeginInvoke(() => {
            try
            {
                using var dialog = new SaveFileDialog
                {
                    DefaultExt = "csv", FileName = $"FM Gomez {DateTime.Now:yyyy-MM-dd HHmm}.csv",
                    AddExtension = true, Filter = "CSV spreadsheet (*.csv)|*.csv", Title = "Export matching players"
                };
                if (dialog.ShowDialog(this) != DialogResult.OK || !dialog.FileName.EndsWith(".csv", StringComparison.OrdinalIgnoreCase))
                    e.Cancel = true;
                else
                {
                    e.ResultFilePath = dialog.FileName;
                    e.Handled = true;
                    var op = e.DownloadOperation;
                    op.StateChanged += (_,_) =>
                    {
                        if (op.State == CoreWebView2DownloadState.Completed) Post(new { message = "Export saved" });
                        if (op.State == CoreWebView2DownloadState.Interrupted) Post(new { message = "Export interrupted" });
                    };
                }
            }
            catch { e.Cancel = true; }
            finally { deferral.Complete(); }
        });
    }

    void Post(object payload)
    {
        if (!IsDisposed && !view.IsDisposed && Web != null) Web.PostWebMessageAsJson(JsonSerializer.Serialize(payload));
    }

    async void HandleMessage(object sender, CoreWebView2WebMessageReceivedEventArgs args)
    {
        if (args.Source != Origin) return;
        try
        {
            string message = args.TryGetWebMessageAsString();
            if (message.StartsWith("copy:", StringComparison.Ordinal))
            {
                Copy(message[5..]);
                return;
            }
            switch (message)
            {
                case "ready":
                    var running = Live.Running();
                    Post(new { ready = true, running, cached = File.Exists(Live.Database), scanning, version = Updater.CurrentText, updatedFrom });
                    break;
                case "update-check": await CheckForUpdate(false); break;
                case "update-check-manual": await CheckForUpdate(true); break;
                case "update-install": await InstallUpdate(); break;
                case "update-page": Updater.OpenPage(latest?.Page); break;
                case "clock":
                    if (!scanning)
                    {
                        var day = await Task.Run(Live.Date);
                        Post(new { clock = true, day, running = day != null || Live.Running() });
                    }
                    break;
                case "refresh": if (!scanning && !installing) await RefreshGame(); break;
            }
        }
        catch (Exception ex) { Post(new { error = ex.Message }); }
    }

    void Copy(string text)
    {
        text = text.Trim();
        if (text.Length is 0 or > 200) return;
        try
        {
            Clipboard.SetDataObject(text, true, 10, 60);
            Post(new { copied = text });
        }
        catch (System.Runtime.InteropServices.ExternalException) { Post(new { message = "The clipboard is busy. Try again." }); }
    }

    async Task CheckForUpdate(bool manual)
    {
        if (checking || installing) return;
        checking = true;
        try
        {
            var release = await Updater.Latest(closing.Token);
            if (release != null && release.Version > Updater.Current)
            {
                latest = release;
                Post(new { update = new { version = release.Version.ToString(3), notes = release.Notes, size = release.Size, page = release.Page } });
            }
            else if (manual) Post(new { upToDate = true, version = Updater.CurrentText });
        }
        catch (Exception ex) when (!closing.IsCancellationRequested)
        {
            if (manual) Post(new { updateError = "Could not check for updates. " + ex.Message });
        }
        finally { checking = false; }
    }

    async Task InstallUpdate()
    {
        if (latest == null || installing) return;
        if (scanning) { Post(new { updateError = "Wait for the game read to finish, then update." }); return; }
        installing = true;
        try
        {
            Post(new { updateProgress = 0 });
            string file = await Updater.Download(latest, n => { if (!IsDisposed) BeginInvoke(() => Post(new { updateProgress = n })); }, closing.Token);
            Updater.Install(file);
            Post(new { restarting = latest.Version.ToString(3) });
            await Task.Delay(500);
            Close();
        }
        catch (Exception ex) when (!closing.IsCancellationRequested)
        {
            Post(new { updateError = ex.Message, page = latest.Page });
        }
        finally { installing = false; }
    }

    async Task RefreshGame()
    {
        scanning = true;
        Post(new { progress = 0 });
        try
        {
            using var p = new Process
            {
                StartInfo = new ProcessStartInfo(Environment.ProcessPath, "--read")
                {
                    UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true,
                    StandardOutputEncoding = Encoding.UTF8, WindowStyle = ProcessWindowStyle.Hidden
                }
            };
            scanner = p;
            p.Start();
            using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(6));
            string error = null;
            try
            {
                while (await p.StandardOutput.ReadLineAsync(timeout.Token) is string line)
                {
                    using var json = JsonDocument.Parse(line);
                    var msg = json.RootElement;
                    if (msg.TryGetProperty("error", out var err)) error = err.GetString();
                    if (msg.TryGetProperty("progress", out var n)) Post(new { progress = n.GetInt32() });
                }
                await p.WaitForExitAsync(timeout.Token);
            }
            catch (OperationCanceledException)
            {
                if (!p.HasExited) p.Kill();
                throw new TimeoutException("The read timed out. Let FM27 finish processing, then refresh again.");
            }
            if (p.ExitCode != 0) Post(new { error = error ?? "Read interrupted. Wait for the game to finish processing and try again." });
            else Post(new { updated = true });
        }
        finally { scanning = false; scanner = null; }
    }
}

