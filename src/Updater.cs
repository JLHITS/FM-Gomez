using System.Diagnostics;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Text.Json;

namespace Gomez;

// Updates come only from this repository's GitHub releases. The API is read anonymously;
// no player data, save details or identifiers are sent. A download must match the
// SHA-256 published with the release before it replaces the running EXE.
internal static class Updater
{
    public const string Repo = "JLHITS/FM-Gomez";
    public const string ReleasesPage = "https://github.com/" + Repo + "/releases";
    const string DownloadPrefix = "https://github.com/" + Repo + "/releases/download/";

    public sealed record Release(Version Version, string Tag, string Notes, string Page, string Asset, long Size, string Sha256);

    public static readonly Version Current = ReadVersion();
    public static string CurrentText => Current.ToString(3);

    static readonly HttpClient Http = CreateClient();

    static Version ReadVersion()
    {
        var info = Assembly.GetExecutingAssembly().GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion;
        return TryParse(info) ?? Assembly.GetExecutingAssembly().GetName().Version ?? new Version(1, 0, 0);
    }

    static HttpClient CreateClient()
    {
        var http = new HttpClient(new SocketsHttpHandler { AutomaticDecompression = DecompressionMethods.All, ConnectTimeout = TimeSpan.FromSeconds(15) })
        { Timeout = Timeout.InfiniteTimeSpan };
        http.DefaultRequestHeaders.UserAgent.ParseAdd("FM-Gomez-Updater/" + CurrentText);
        return http;
    }

    // "v1.2.0", "1.2", "1.2.0+abc" -> 1.2.0
    public static Version TryParse(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return null;
        text = text.Trim().TrimStart('v', 'V').Split('+', '-', ' ')[0];
        if (!Version.TryParse(text, out var v)) return null;
        return new Version(v.Major, v.Minor, Math.Max(0, v.Build));
    }

    public static async Task<Release> Latest(CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, $"https://api.github.com/repos/{Repo}/releases/latest");
        request.Headers.Accept.ParseAdd("application/vnd.github+json");
        request.Headers.Add("X-GitHub-Api-Version", "2022-11-28");
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(20));
        using var response = await Http.SendAsync(request, timeout.Token);
        if (response.StatusCode == HttpStatusCode.NotFound) return null;   // no published release yet
        if ((int)response.StatusCode is 403 or 429) throw new InvalidOperationException("GitHub is limiting update checks. Try again later.");
        response.EnsureSuccessStatusCode();
        using var json = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(timeout.Token), default, timeout.Token);
        var root = json.RootElement;
        if (root.TryGetProperty("draft", out var draft) && draft.GetBoolean()) return null;
        if (root.TryGetProperty("prerelease", out var pre) && pre.GetBoolean()) return null;
        string tag = root.GetProperty("tag_name").GetString();
        var version = TryParse(tag);
        if (version == null) return null;
        string notes = root.TryGetProperty("body", out var body) && body.ValueKind == JsonValueKind.String ? body.GetString() : "";
        string page = root.TryGetProperty("html_url", out var html) ? html.GetString() : ReleasesPage;
        if (page == null || !page.StartsWith(ReleasesPage, StringComparison.Ordinal)) page = ReleasesPage;

        string asset = null, sha = null, shaUrl = null;
        long size = 0;
        foreach (var a in root.GetProperty("assets").EnumerateArray())
        {
            string name = a.GetProperty("name").GetString() ?? "";
            string url = a.GetProperty("browser_download_url").GetString() ?? "";
            if (!url.StartsWith(DownloadPrefix, StringComparison.Ordinal)) continue;
            if (name.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) && asset == null)
            {
                asset = url;
                size = a.GetProperty("size").GetInt64();
                if (a.TryGetProperty("digest", out var d) && d.ValueKind == JsonValueKind.String && d.GetString() is string ds
                    && ds.StartsWith("sha256:", StringComparison.OrdinalIgnoreCase))
                    sha = ds[7..];
            }
            else if (name.EndsWith(".sha256", StringComparison.OrdinalIgnoreCase)) shaUrl = url;
        }
        if (asset == null) return null;
        if (sha == null && shaUrl != null)
        {
            string text = await Http.GetStringAsync(shaUrl, timeout.Token);
            sha = text.Split((char[])null, StringSplitOptions.RemoveEmptyEntries).FirstOrDefault();
        }
        if (sha == null || sha.Length != 64 || !sha.All(Uri.IsHexDigit)) return null;   // never install an unverifiable file
        return new Release(version, tag, notes.Length > 4000 ? notes[..4000] : notes, page, asset, size, sha.ToLowerInvariant());
    }

    static string Folder => Path.Combine(Live.Home, "update");

    public static async Task<string> Download(Release release, Action<int> progress, CancellationToken ct)
    {
        Directory.CreateDirectory(Folder);
        string target = Path.Combine(Folder, $"FM Gomez {release.Version.ToString(3)}.exe");
        string partial = target + ".part";
        using var response = await Http.GetAsync(release.Asset, HttpCompletionOption.ResponseHeadersRead, ct);
        response.EnsureSuccessStatusCode();
        long total = response.Content.Headers.ContentLength ?? release.Size;
        using var hash = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
        await using (var input = await response.Content.ReadAsStreamAsync(ct))
        await using (var output = new FileStream(partial, FileMode.Create, FileAccess.Write, FileShare.None, 1 << 16))
        {
            var buffer = new byte[1 << 16];
            long done = 0;
            int last = -1, n;
            using var stall = CancellationTokenSource.CreateLinkedTokenSource(ct);
            while (true)
            {
                stall.CancelAfter(TimeSpan.FromSeconds(60));
                n = await input.ReadAsync(buffer, stall.Token);
                if (n == 0) break;
                hash.AppendData(buffer, 0, n);
                await output.WriteAsync(buffer.AsMemory(0, n), ct);
                done += n;
                int pct = total > 0 ? (int)Math.Min(99, done * 100 / total) : 0;
                if (pct != last) { last = pct; progress(pct); }
            }
        }
        string actual = Convert.ToHexString(hash.GetHashAndReset()).ToLowerInvariant();
        if (actual != release.Sha256)
        {
            TryDelete(partial);
            throw new InvalidDataException("The downloaded update failed its checksum and was discarded. Try again later.");
        }
        File.Move(partial, target, true);
        progress(100);
        return target;
    }

    // Windows lets a running EXE be renamed but not deleted. Move it aside, put the new
    // build in its place, then start that copy. On failure the original is restored.
    public static void Install(string downloaded)
    {
        string exe = Environment.ProcessPath ?? throw new InvalidOperationException("Cannot locate FM Gomez.exe.");
        string old = exe + ".old";
        TryDelete(old);
        try { File.Move(exe, old); }
        catch (Exception e) when (e is UnauthorizedAccessException or IOException)
        {
            throw new InvalidOperationException("Windows did not allow FM Gomez to replace its EXE in " + Path.GetDirectoryName(exe)
                + ". Move FM Gomez.exe to a folder you can write to, such as Documents, or download the update from GitHub.", e);
        }
        try { File.Copy(downloaded, exe, false); }
        catch
        {
            try { File.Move(old, exe, true); } catch { }
            throw;
        }
        TryDelete(downloaded);
        Process.Start(new ProcessStartInfo(exe, $"--updated {Environment.ProcessId} {CurrentText}") { UseShellExecute = false });
    }

    // Called by the new build: wait for the previous process, then remove the moved-aside EXE.
    public static void FinishUpdate(string[] args)
    {
        if (args.Length > 1 && int.TryParse(args[1], out int pid))
        {
            try { using var previous = Process.GetProcessById(pid); previous.WaitForExit(20000); }
            catch (ArgumentException) { }
        }
        CleanUp();
    }

    public static void CleanUp()
    {
        if (Environment.ProcessPath is string exe)
            for (int i = 0; i < 10 && File.Exists(exe + ".old"); i++)
            {
                if (TryDelete(exe + ".old")) break;
                Thread.Sleep(300);
            }
        try
        {
            if (Directory.Exists(Folder))
                foreach (var file in Directory.EnumerateFiles(Folder)) TryDelete(file);
        }
        catch (IOException) { }
    }

    public static void OpenPage(string url)
    {
        if (url == null || !url.StartsWith(ReleasesPage, StringComparison.Ordinal)) url = ReleasesPage;
        Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
    }

    static bool TryDelete(string path)
    {
        try { if (File.Exists(path)) File.Delete(path); return true; }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return false; }
    }
}
