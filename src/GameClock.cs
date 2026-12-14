using System.Diagnostics;
using FMSuperScout;

namespace Gomez;

static class GameClock
{
    // Only use known Steam build dates, never convert a fixture into today's date.
    // Source: https://github.com/barak14/fm-editor/blob/main/docs/fm27/memory-layout.md
    internal static DateTime? Read(MemScan mem)
    {
        if (string.IsNullOrEmpty(mem.GpPath)) return null;
        var offset = FileVersionInfo.GetVersionInfo(mem.GpPath).ProductVersion switch
        {
            "27.2.0+2531741" => 0x5883560u,
            "27.1.1+2511875" or "27.1.0+2505117" => 0x58268E0u,
            "27.0.1+2503222" or "27.0.1+2494687" => 0x57CA3B8u,
            "27.0.0+2493426" => 0x56AF378u,
            "27.0.0+2486695" => 0x56AD378u,
            _ => 0u
        };
        if (offset == 0 || mem.GpBase + offset + 4 > mem.GpEnd) return null;
        var date = mem.U32(mem.GpBase + offset);
        int year = (int)(date >> 16), day = (int)(date & 511);
        if (year is < 1900 or > 2200 || day < 1 || day > (DateTime.IsLeapYear(year) ? 366 : 365)) return null;
        return new DateTime(year, 1, 1).AddDays(day - 1);
    }
}

