# FM Gomez

FM Gomez is a local, read-only scouting companion for Football Manager 27 on Windows x64. It reads the career open in FM27 and works from that snapshot until the next refresh. It never installs a game mod, edits a save or uploads a player list.

## Start scouting

1. Open Football Manager 27 and load a single-player career. Pause while loading the data.
2. Run **FM Gomez.exe**. The first read starts automatically if FM27 is open. A recent snapshot can appear immediately. Select **Refresh game** or press **F5** to read the current game again.
3. Click a preset, then refine the filters. Select **All players** to start over. The pitch accepts multiple positions and a minimum positional rating.
4. Open **Contract** to search availability, wages, values and dates. Currency is GBP. Use `250`, `50k` or `1.5m`. Missing amounts are excluded when a range is set.
5. Open **Attributes** for minimum and maximum ratings from 1 to 20. **Allow misses** controls how many of these attribute checks can fail. All other filters still apply. The **More** tab adds role fit, height, foot, database, squad, reputation, international record, shirt number and player ID.
6. Click a row for a profile, star a player to shortlist them or tick up to three for comparison. **Export CSV** writes every matching row, including all ratings and the game date. **Columns** and **View** tailor the table.

Use **Ctrl K** to search names, clubs, nations and IDs. Use **Ctrl S** to save filters, sort and view. **Saved** reopens a search. Click the information icon for additional guidance, third-party notices or optional automatic refresh when the game date changes. The latest successful snapshot is retained if a refresh fails.

## Reading the results

- **Non-league** starts with English free agents aged 30 or younger with CA 50–80 and no agreed transfer. **Wonderkids** starts with players aged 21 or younger with PA 150+. These are editable starting points. Neither proves that a player will sign.
- Current ability and potential ability are read on a 1–200 scale. The gap is PA minus CA. It does not predict future growth. Green indicates strong ratings or, for injury proneness, dirtiness and controversy, low ratings.
- The 18 FM Gomez role scores average the eight attributes shown under **More** and multiply by five. They do not model the game engine. Position familiarity is a separate filter.
- The weekly wage is current pay. A missing asking price means an explicit price was unavailable. A recorded zero and a missing amount are treated differently. Players without a known club are classified as free agents. Loan, availability, playing time and squad classifications are best-effort readings.
- The footer shows when the data was read and the in-game date used for age and expiry. If FM updates to an unknown build, the app can estimate a season date. Click that date to correct it. Automatic refresh requires a supported game clock. It checks every 15 seconds, with a minimum of one minute between automatic reads. Refresh manually after same-day changes or a career switch.
- There is no editor, online database, staff search or match event feed. This version focuses on the player fields exposed by the reader. It does not expose every internal FM field. It can reveal hidden information normally masked by the game.

## Compatibility and privacy

The local build was exercised on Windows 11 with Football Manager 27.2.0+2531741 on Steam. The upstream player reader lists 27.0 and 27.1 as verified, so 27.2 keeps a patch notice. The game clock was independently checked against the open game. Repeated reads and range tests passed on a 132,156-player career. Individual fields have not all been verified against the in-game UI. Future patches may require reader changes.

The EXE includes the .NET runtime and uses the Microsoft Edge WebView2 Runtime. It is an unsigned local build. No installer, account, network service or Vercel deployment is needed. The interface is embedded in the EXE. Its virtual origin is handled entirely inside the app.

The app uses `%LOCALAPPDATA%\FM Gomez` for `players-v1.json` and a WebView2 profile containing settings, saved searches and shortlists. Shortlists use manager name and player ID, so careers with the same manager name may share entries. The cache contains player and manager information. Keep it and CSV exports private. No cache, exported records, databases or FM game assets are part of this source package.

## Build and test

The project targets .NET 10 for Windows x64. The build used the .NET SDK 10.0.405 with locked NuGet versions and the Microsoft WebView2 SDK 1.0.4370.26. Use a matching SDK on PATH or in `work\sdk`. The first restore needs access to NuGet. Optional tests use Node.js 22 or later and npm. UI tests use jsdom in `work\test` and synthetic player records.

```powershell
.\build.ps1
.\build.ps1 -Test
.\build.ps1 -Test -CareerTest
```

The build writes `work\release\FM Gomez.exe`. Only this EXE is needed on a PC with the WebView2 Runtime. The career test separately reads the local player snapshot and does not start a refresh. Run the app once with a loaded game before that test. For a headless read, use `& '.\work\release\FM Gomez.exe' --read` in PowerShell. It replaces the local player cache on success.

The working project is a local Git repository. The source ZIP is a snapshot of the release tree, without the Git history. Build files and personal data are excluded from version control.

## Research and credits

- [Genie Scout guide](https://www.fmscout.com/a-genie-scout-guide.html) informed the filter groups and saved searches. [FM Scouting Tool 27](https://www.fmscout.com/a-fmst-27.html) provided a reference for live scouting and table views. The FM Gomez interface, filter engine and role scores were written for this project.
- The Windows reader in `src/Reader` is adapted from [mavarobli/FMSuperScout at 0a4f0fe](https://github.com/mavarobli/FMSuperScout/tree/0a4f0feba0a4d0593d70def8a71ba7ba9f5c975c/core). Its [MIT notice](src/Reader/LICENSE) is preserved and embedded in the app. Adaptations restrict the target to FM27, omit the snapshot clone and plugin paths, omit staff exports, batch attribute reads, preserve position and foot ratings and validate player data before committing the local snapshot.
- [FM27 field documentation from barak14/fm-editor](https://github.com/barak14/fm-editor/blob/main/docs/fm27/memory-layout.md) supplied build-specific clock information and field references for contracts, caps and goals. No editor is bundled.
- Microsoft WebView2 and .NET notices are available inside the app. Football Manager belongs to its respective owners. This independent companion is unaffiliated with Sports Interactive and SEGA.
