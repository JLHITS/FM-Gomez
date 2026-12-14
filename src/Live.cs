using System.Diagnostics;
using System.Text.Json;
using System.Text.Encodings.Web;
using FMSuperScout;

namespace Gomez;

internal static class Live
{
    public static readonly string Home = Path.Combine(Environment.GetFolderPath(
        Environment.SpecialFolder.LocalApplicationData), "FM Gomez");
    public static string Database => Path.Combine(Home, "players-v1.json");
    static readonly JsonSerializerOptions Json = new() { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

    // Deliberately limited to FM27. No PID, path or target supplied by the UI.
    static Process FindGame()
    {
        bool denied = false;
        foreach (var p in Process.GetProcessesByName("fm"))
        {
            try
            {
                string folder = Path.GetDirectoryName(p.MainModule!.FileName)!;
                var dll = Path.Combine(folder, "fm_Data", "Plugins", "x86_64", "game_plugin.dll");
                if (File.Exists(dll) && FileVersionInfo.GetVersionInfo(dll).FileMajorPart == 27) return p;
            }
            catch (System.ComponentModel.Win32Exception) { denied = true; }
            catch (InvalidOperationException) { }
            p.Dispose();
        }
        throw new InvalidOperationException(denied ? "FM27 is inaccessible. Run both applications normally under the same Windows account."
            : "Start Football Manager 27, load a career, then click Refresh game.");
    }

    public static bool Running()
    {
        try { using var p = FindGame(); return true; }
        catch { return false; }
    }

    public static string Date()
    {
        try
        {
            using var fm = FindGame();
            using var game = GameProcess.Open(fm);
            return GameClock.Read(new MemScan(game, clockOnly: true))?.ToString("yyyy-MM-dd");
        }
        catch { return null; }
    }

    // The child process exits after a single scan, releasing the reader's large buffers.
    public static int Read()
    {
        using var output = new StreamWriter(Console.OpenStandardOutput(), new System.Text.UTF8Encoding(false)) { AutoFlush = true };
        void Report(object value) => output.WriteLine(JsonSerializer.Serialize(value));
        using var gate = new Mutex(true, @"Local\FMGomez.PlayerReader.1", out bool first);
        if (!first) { Report(new { error = "A refresh is already running. Try again in a moment." }); return 2; }
        var temp = Database + ".tmp";
        try
        {
            Directory.CreateDirectory(Home);
            using var fm = FindGame();
            using var game = GameProcess.Open(fm);
            Host.Kind = "scanner";
            Dumper.Progress = f => Report(new { progress = (int)Math.Round(100 * f) });
            var people = Dumper.ReadPlayers(game);
            int pace = Array.FindIndex(Dumper.SkillFields, k => k.key == "Pace");
            var ordered = people.Where(p => p.Name?.Length > 0 && p.Suitability.Max() > 0).OrderBy(p => p.Uid).ToArray();
            if (fm.HasExited || ordered.Length < 100 || ordered.Length < people.Count * 0.85
                || ordered.Count(p => p.BirthYear > 0 && p.Nat.Count > 0 && p.Attrs[pace] > 0) < ordered.Length * 0.8)
                throw new InvalidOperationException("The player list looks incomplete. Pause FM27 in a fully loaded career and refresh. If this persists, the patch may need a reader update.");

            var keys = Dumper.SkillFields.Select(k => k.key).ToArray();
            string[] extra = ["Ambition", "Loyalty", "Professionalism", "Adaptability", "Pressure", "Sportsmanship", "Temperament", "Controversy", "LeftFoot", "RightFoot"];
            var meta = new
            {
                schema = 1, revision = 2, scanned = DateTimeOffset.Now, version = Dumper.GameVersion, verified = Dumper.VersionOk && Dumper.GameVersion != null,
                club = Dumper.MyClub, clubRep = Dumper.MyClubRep, manager = Dumper.ManagerName, gameDate = Dumper.GameDate?.ToString("yyyy-MM-dd"),
                gameYear = Dumper.GameYear, count = ordered.Length, keys = keys.Concat(extra).ToArray(),
                positions = Fields.Positions.Select(p => p.key).ToArray(),
                places = Dumper.Places
            };
            using (var stream = new FileStream(temp, FileMode.Create, FileAccess.Write, FileShare.None, 1 << 17))
            using (var writer = new Utf8JsonWriter(stream, new() { Encoder = Json.Encoder }))
            {
                writer.WriteStartObject();
                writer.WritePropertyName("meta");
                JsonSerializer.Serialize(writer, meta, Json);
                writer.WriteStartArray("players");
                int written = 0;
                var a = new int[keys.Length + extra.Length];
                foreach (var p in ordered)
                {
                    p.Attrs.CopyTo(a, 0);
                    int k = keys.Length;
                    a[k++] = p.Ambition; a[k++] = p.Loyalty; a[k++] = p.Professionalism; a[k++] = p.Adaptability;
                    a[k++] = p.Pressure; a[k++] = p.Sportsmanship; a[k++] = p.Temperament; a[k++] = p.Controversy;
                    a[k++] = p.LeftFoot; a[k] = p.RightFoot;
                    string dob = p.BirthYear > 0 ? new DateTime(p.BirthYear, 1, 1).AddDays(p.BirthDoy - 1).ToString("yyyy-MM-dd") : null;
                    JsonSerializer.Serialize(writer, new
                    {
                        id = p.Uid, name = p.Name, full = p.FullName != p.Name ? p.FullName : null, dob, nat = p.Nat.FirstOrDefault(), club = p.Club, div = p.Div, gender = p.Gender,
                        owner = p.OwnerClub != p.Club ? p.OwnerClub : null, team = p.TeamType,
                        ca = p.Ca, pa = p.Pa, height = p.Height, wage = p.Wage, value = p.Value, expires = p.Expires,
                        caps = p.Caps, goals = p.Goals, contract = p.ContractType, playing = p.PlayingTime, shirt = p.Shirt,
                        signed = p.Signed, asking = p.GuideValue, listed = p.Listed, loanListed = p.LoanListed, nfs = p.NotForSale, release = p.SetForRelease,
                        deal = p.TransferTo, when = p.TransferDate, rep = p.CurRep, world = p.WorldRep, home = p.HomeRep, clubRep = p.ClubRep,
                        divRep = p.DivRep, born = p.Born >= 0 ? p.Born : (int?)null,
                        pos = p.Suitability, a
                    }, Json);
                    if (++written % 10000 == 0)
                    {
                        writer.Flush();
                        Report(new { progress = 90 + written * 9 / ordered.Length });
                    }
                }
                writer.WriteEndArray();
                writer.WriteEndObject();
                writer.Flush();
            }
            // A short-lived file lock must not discard a completed read.
            for (int attempt = 0; ; attempt++)
            {
                try { File.Move(temp, Database, true); break; }
                catch (Exception e) when (attempt < 10 && (e is IOException or UnauthorizedAccessException))
                { Thread.Sleep(200); }
            }
            Report(new { count = ordered.Length, progress = 100 });
            return 0;
        }
        catch (Exception ex)
        {
            try { File.Delete(temp); } catch { }
            Report(new { error = ex is System.ComponentModel.Win32Exception ? "Windows denied read access to FM27. Run both apps normally under your account." : ex.Message });
            return 1;
        }
    }
}

