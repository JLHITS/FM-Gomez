# FM Gomez

FM Gomez is a local, read-only scouting companion for Football Manager 27 on Windows x64. It reads the career open in FM27 and works from that snapshot until the next refresh. It never installs a game mod, edits a save or uploads a player list.

**Download:** get `FM-Gomez.exe` from the [latest release](https://github.com/JLHITS/FM-Gomez/releases/latest). After that the app updates itself.

## Start scouting

1. Open Football Manager 27 and load a single-player career. Pause while loading the data.
2. Run **FM Gomez.exe**. The first read starts automatically if FM27 is open. A recent snapshot can appear immediately. Select **Refresh game** or press **F5** to read the current game again.
3. Click a preset, then refine the filters. Select **All players** to start over. The pitch accepts multiple positions and a minimum positional rating.
4. Open **Contract** to search availability, wages, values and dates. Currency is GBP. Use `250`, `50k` or `1.5m`. Missing amounts are excluded when a range is set.
5. Open **Attributes** for minimum and maximum ratings from 1 to 20. **Allow misses** controls how many of these attribute checks can fail. All other filters still apply. The **More** tab adds role fit, height, foot, database, squad, reputation, international record, shirt number and player ID.
6. Click a row for a profile, star a player to shortlist them or tick up to three for comparison. **Export CSV** writes every matching row, including all ratings and the game date. **Columns** and **View** tailor the table.

Use **Ctrl K** to search names, full names, clubs, nations, birthplaces and IDs. Use **Ctrl S** to save filters, sort and view. **Saved** reopens a search. Click the information icon for additional guidance, update settings, third-party notices or optional automatic refresh when the game date changes. The latest successful snapshot is retained if a refresh fails.

## What's in 1.1

- **Self-updating.** FM Gomez checks GitHub when it opens and every six hours. When a newer release is out, a bar offers **What's new**, **Later** and **Update now**. One click downloads the release, checks its SHA-256, swaps the EXE and restarts. Your snapshot, settings, saved searches and shortlists are kept. Turn checks off or check now from the information dialog.
- **Growth (0–100).** An estimate of how likely a player is to grow into the gap between CA and PA. See [How Growth works](#how-growth-works). Filter it under **Profile**, sort by it, or use the **High growth** preset and the **Development** view.
- **Likely to sign.** An estimate of whether a player would join your club. Tick **Likely to sign for [your club]** under **Profile → Recruitment** or use the **Likely to sign** preset. See [How Likely to sign works](#how-likely-to-sign-works).
- **Place of birth.** Every player's birth city, region and nation from the game database. Filter by **Born in**, **Birth region** or **Birth nation** under **Profile**. Common English names work: *Basque Country*, *Canary Islands*, *Catalonia*, *Bavaria*, *Midlands* (East and West Midlands). Separate several places with commas. The **Origins** view shows the columns.
- **Every reputation.** Current, world and home reputation (0–10,000), club reputation and division reputation (0–200) can be filtered, sorted, compared and exported.
- **Copy full name.** The copy icon by a player's name (in the table and in the profile) copies his full name, for example *Pedro González López* for Pedri. Right-click a row (or press **Shift F10**) for a menu with **Copy full name**, **Copy display name**, profile, shortlist and compare.

## Reading the results

- **Non-league** starts with English free agents aged 30 or younger with CA 50–80 and no agreed transfer. **Wonderkids** starts with players aged 21 or younger with PA 150+. These are editable starting points.
- Current ability and potential ability are read on a 1–200 scale. The gap is PA minus CA. Green indicates strong ratings or, for injury proneness, dirtiness and controversy, low ratings.
- The 18 FM Gomez role scores average the eight attributes shown under **More** and multiply by five. They do not model the game engine. Position familiarity is a separate filter.
- The weekly wage is current pay. A missing asking price means an explicit price was unavailable. A recorded zero and a missing amount are treated differently. Players without a known club are classified as free agents. Loan, availability, playing time and squad classifications are best-effort readings.
- FM stores regions, not counties. *Nottingham* finds players born in Nottingham; *East Midlands* finds the region. About 12% of players have a birth city but no region, mostly from nations where the database lists none, such as Venezuela, Uzbekistan and Argentina.
- The footer shows when the data was read and the in-game date used for age and expiry. If FM updates to an unknown build, the app can estimate a season date. Click that date to correct it. Automatic refresh requires a supported game clock. It checks every 15 seconds, with a minimum of one minute between automatic reads. Refresh manually after same-day changes or a career switch.
- There is no editor, online database, staff search or match event feed. This version focuses on the player fields exposed by the reader. It does not expose every internal FM field. It can reveal hidden information normally masked by the game.

### How Growth works

Genie Scout shows a 1–10 "Progress Rate", but its formula has never been published. FM Gomez uses its own model, built from published development tests, and shows the reasons in each profile.

1. **Age sets the ceiling.** Most development happens before 21 and slows sharply after 23. Goalkeepers are treated as two years younger. By 27 there is almost nothing left to gain.
2. **Personality and playing time multiply it.** Professionalism matters most, then Ambition, then Determination. Regular first-team football matters more after 18. Youth and reserve players aged 20 or under get a floor for training-ground development.
3. **Injury proneness, natural fitness and the club's level** adjust it slightly.
4. The expected CA gain is compared with what the player needs: his gap to PA plus the shortfall most players finish with (tests found many players stall below PA). The result is mapped to 0–100. Professionalism of 5 or less caps the score at 35. Controversy of 15 or more costs 3 points.

Players within two points of PA show a dash. Growth is a probability, not a promise. Training, coaching, facilities and match ratings also matter and are not read.

### How Likely to sign works

FM decides interest by adding up many small factors. FM Gomez approximates the ones it can read and maps the total to 0–100:

- **Ability against your squad.** Players clearly better than your best eleven refuse, more strongly when they are famous.
- **Club and league reputation.** Your first team against his club's first team (not its youth side) and your division against his. Ambitious players and young players care more; veterans care less.
- **The role you can offer** compared with the status he has now, **wages** against your top earner, **loyalty**, **adaptability** for moves abroad, **contract length**, **transfer or loan listing**, **release** and **free agency**.
- **Hard limits.** Clubs in England's non-league pyramid cannot get work permits for players outside the UK and Ireland. Under-16s, players not for sale and players with an agreed move score low.

**Very likely** is 75+, **Likely** 55+, **Possible** 35+, **Unlikely** 15+. The checkbox filter shows 55 and above. FM also weighs things this reader cannot see, such as favoured clubs, time at the current club, budgets and the selling club's stance. Confirm with an in-game enquiry before you bid.

## Compatibility and privacy

The local build was exercised on Windows 11 with Football Manager 27.2.0+2531741 on Steam. The upstream player reader lists 27.0 and 27.1 as verified, so 27.2 keeps a patch notice. The game clock was independently checked against the open game. Repeated reads and range tests passed on a 132,162-player career. Individual fields have not all been verified against the in-game UI. Future patches may require reader changes.

The EXE includes the .NET runtime and uses the Microsoft Edge WebView2 Runtime. It is unsigned, so Windows SmartScreen may warn on first run. No installer or account is needed. The interface is embedded in the EXE. Its virtual origin is handled entirely inside the app.

The only network traffic is the update check: an anonymous request to `api.github.com` for this repository's latest release and, when you choose **Update now**, the download from `github.com`. No player data, save details or identifiers are sent. Only release assets from this repository with a matching SHA-256 are installed. If FM Gomez is in a folder Windows will not let it write to (such as Program Files), the update bar explains this and links to the release page instead.

The app uses `%LOCALAPPDATA%\FM Gomez` for `players-v1.json`, a temporary `update` folder and a WebView2 profile containing settings, saved searches and shortlists. Shortlists use manager name and player ID, so careers with the same manager name may share entries. The cache contains player and manager information. Keep it and CSV exports private. No cache, exported records, databases or FM game assets are part of this repository.

## Build and test

The project targets .NET 10 for Windows x64. The build used the .NET SDK 10.0.405 with locked NuGet versions and the Microsoft WebView2 SDK 1.0.4370.26. Use a matching SDK on PATH or in `work\sdk`. The first restore needs access to NuGet. Optional tests use Node.js 22 or later and npm. UI tests use jsdom in `work\test` and synthetic player records.

```powershell
.\build.ps1
.\build.ps1 -Test
.\build.ps1 -Test -CareerTest
```

The build writes `work\release\FM Gomez.exe`. Only this EXE is needed on a PC with the WebView2 Runtime. The career test separately reads the local player snapshot and does not start a refresh. Run the app once with a loaded game before that test. For a headless read, use `& '.\work\release\FM Gomez.exe' --read` in PowerShell. It replaces the local player cache on success.

## Releasing an update

Releases are published from a clean `main` with the [GitHub CLI](https://cli.github.com/) signed in to an account that can write to this repository.

```powershell
.\release.ps1 -Version 1.2.0 -Notes "What changed"
```

The script sets the version in `src\FM Gomez.csproj`, builds and tests, commits the version, tags `v1.2.0`, pushes, and creates the GitHub release with `FM-Gomez.exe` and `FM-Gomez.exe.sha256`. Every running copy will offer the update at its next check. Add `-Draft` to review the release before publishing it; drafts are not offered to users.

## Research and credits

- [Genie Scout guide](https://www.fmscout.com/a-genie-scout-guide.html) informed the filter groups and saved searches. [FM Scouting Tool 27](https://www.fmscout.com/a-fmst-27.html) provided a reference for live scouting and table views. The FM Gomez interface, filter engine, role scores, Growth and Likely to sign were written for this project.
- Growth draws on [FMStats: Ambition, Determination and Professionalism](https://fmstats.com/2022-03-14-ambition-determination-professionalism/), [FM-Arena: how minutes help development (FM24)](https://fm-arena.com/threads/fm24-match-experience-or-how-minutes-help-development.833/), [FM-Arena: summary of findings for FM24](https://fm-arena.com/threads/summary-of-recent-findings-for-optimal-play-in-fm24.152/), [When do players peak in Football Manager](https://sortitoutsi.net/content/67377/when-do-players-peak-in-football-manager-the-advise-from-si-is-a-lie) and [FM Scout: what is PR rating](https://www.fmscout.com/q-24380-What-is-PR-Rating.html).
- Likely to sign draws on [FM-Arena: FM27 player values, transfers, reputation and recruiting](https://fm-arena.com/threads/fm-27-beyond-the-match-engine-player-values-transfers-reputation-and-recruiting.742/), [how liked and disliked clubs work](https://sortitoutsi.net/content/77604/fm26-guide-how-liked-and-disliked-peopleclubs-work), [FM Scout: players not interested in joining](https://www.fmscout.com/q-3018-players-not-interested-in-joining-club.html) and the [player personalities guide](https://www.fmscout.com/a-guide-to-player-personalities-football-manager.html).
- The Windows reader in `src/Reader` is adapted from [mavarobli/FMSuperScout at 0a4f0fe](https://github.com/mavarobli/FMSuperScout/tree/0a4f0feba0a4d0593d70def8a71ba7ba9f5c975c/core). Its [MIT notice](src/Reader/LICENSE) is preserved and embedded in the app. Adaptations restrict the target to FM27, omit the snapshot clone and plugin paths, omit staff exports, batch attribute reads, preserve position and foot ratings, add birthplace, full name and reputation fields, and validate player data before committing the local snapshot.
- [FM27 field documentation from barak14/fm-editor](https://github.com/barak14/fm-editor/blob/main/docs/fm27/memory-layout.md) supplied build-specific clock information and field references for contracts, caps and goals. No editor is bundled.
- Microsoft WebView2 and .NET notices are available inside the app. Football Manager belongs to its respective owners. This independent companion is unaffiliated with Sports Interactive and SEGA.

## Licence

FM Gomez is released under the [MIT licence](LICENSE). The reader keeps its original MIT notice in [src/Reader/LICENSE](src/Reader/LICENSE).
