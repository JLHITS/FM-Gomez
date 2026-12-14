namespace Gomez;
static class Program
{
    [STAThread]
    public static int Main(string[] args)
    {
        if (args is ["--read"]) return Live.Read();
        ApplicationConfiguration.Initialize();
        Directory.CreateDirectory(Live.Home);
        using var mutex = new Mutex(true, @"Local\FMGomez.UI.v1", out bool first);
        if (!first)
        {
            if (EventWaitHandle.TryOpenExisting(@"Local\FMGomez.Show.v1", out var signal))
                using (signal) signal.Set();
            return 0;
        }
        using var show = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\FMGomez.Show.v1");
        using var main = new ScoutWindow();
        using var timer = new System.Windows.Forms.Timer { Interval = 400 };
        timer.Tick += (_, _) =>
        {
            if (!show.WaitOne(0)) return;
            if (main.WindowState == FormWindowState.Minimized) main.WindowState = FormWindowState.Normal;
            main.Activate();
        };
        timer.Start();
        Application.Run(main);
        return 0;
    }
}
