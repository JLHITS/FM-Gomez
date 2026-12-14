namespace Gomez;
static class Program
{
    [STAThread]
    public static int Main(string[] args)
    {
        if (args is ["--read"]) return Live.Read();
        string updatedFrom = null;
        if (args.Length > 0 && args[0] == "--updated")
        {
            Updater.FinishUpdate(args);
            updatedFrom = args.Length > 2 ? args[2] : "";
        }
        else Updater.CleanUp();
        ApplicationConfiguration.Initialize();
        Directory.CreateDirectory(Live.Home);
        using var mutex = new Mutex(true, @"Local\FMGomez.UI.v1", out bool first);
        if (!first && updatedFrom != null)
        {
            // The build that started this one may still be closing: wait for it rather than quit.
            try { first = mutex.WaitOne(TimeSpan.FromSeconds(30)); }
            catch (AbandonedMutexException) { first = true; }
        }
        if (!first)
        {
            if (EventWaitHandle.TryOpenExisting(@"Local\FMGomez.Show.v1", out var signal))
                using (signal) signal.Set();
            return 0;
        }
        using var show = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\FMGomez.Show.v1");
        using var main = new ScoutWindow(updatedFrom);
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
