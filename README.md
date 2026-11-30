# Stella Compass

A fan-made **Stella Sora** toolkit: a database, team builder, collection tracker and team recommender, hosted free on **GitHub Pages**. Game data refreshes automatically every day.

> Not affiliated with Yostar. Stella Sora and all its assets © Yostar, Inc.

## Features

| Area | Pages |
|---|---|
| **Home** | Dashboard: daily and weekly reset timers, events (on now / next / archive), live banners, upcoming birthdays, trekker of the day |
| **My account** | **My Collection**: mark owned trekkers and discs, with bulk actions, progress stats and JSON export/import · **Team Builder**: preset visualizer with share links, PNG export, saved presets, Musical Note and Harmony tracking, **recommendations for any main trekker** |
| **Library** | Trekkers (skills with level sliders, potentials, talents, stats, gifts, upgrade costs) · Discs (Melody and Harmony skills, note requirements, support notes) · Emblems · Enemies · Monolith · Birthdays |
| **Teams** | Community Builds (StellaDB guides, rendered with potential, disc and skill icons) |
| **Schedule** | Banners · Events & Roadmap (interactive timeline) |
| **Combat** | Raids · Raid Ranking · Boss Blitz · Blitz Ranking · World Boss |
| **Calculators** | Affinity (gift planner with loved-gift bonus) · Resources (EXP, promotion and skill materials) |
| **Site** | ⌘K / Ctrl+K search, light and dark themes, mobile layout, Changelog, About & Credits |

### How the recommender works

Pick a main (vanguard) trekker in the Team Builder. Every candidate support, main disc and support disc gets a score from four signals, and each reason is shown next to its pick:

1. **Element & role synergy**: same element, Support/Versatile role, and whether a support's potentials buff the damage type your main relies on (Auto Attack, Skill, Ultimate, Mark or Minion, worked out from the main's skills and potentials).
2. **Community builds**: appearances in curated StellaDB builds for that main.
3. **Leaderboard meta**: how often top-100 Boss Blitz and raid players pair them, across every tracked season (weighted down when only a few teams exist).
4. **Disc notes / Harmony fit**: main discs that boost your main's damage type and element, and support discs whose Musical Notes unlock those main discs' Harmony skills.

Turn on **Only what I own** and anything you don't own is replaced with your closest owned option (same element and role, overlapping buffs). The original pick stays visible so you know what you're missing.

The logic lives in `src/lib/recommend.ts` if you want to tune the weights.

---

## Put it on GitHub Pages

1. **Create a repo** on GitHub (for example `stella-compass`). It can be public or private, but free GitHub Pages needs a public repo.
2. **Upload the code.** The easiest way is from a terminal in this folder:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/stella-compass.git
   git push -u origin main
   ```
   (Or use GitHub Desktop, or drag the files into the repo's **Add file → Upload files** page. Upload the contents of the folder, including the hidden `.github` folder.)
3. **Turn on Pages:** in the repo go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
4. **Allow the bot to commit data:** **Settings → Actions → General → Workflow permissions** → **Read and write permissions** → Save.
5. Open the **Actions** tab. The "Sync data & deploy" workflow runs on every push (start it by hand with **Run workflow** if needed). After about 2 minutes the site is live at
   `https://YOUR-USERNAME.github.io/stella-compass/`
6. Edit `src/config.ts` to set your site name and repo URL (used by the Feedback and Source links).

From then on the workflow runs **every day at 21:15 UTC**, just after the global daily reset. It pulls fresh data, commits it to `public/data/`, and redeploys. If an upstream source is down, the site keeps building with the last good data.

## Run it locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm run sync       # refresh public/data from the upstream repos
npm run build      # production build in dist/
```

## Project layout

```
.github/workflows/deploy.yml   daily sync + GitHub Pages deploy
scripts/sync-data.mjs          pulls and slims upstream data → public/data/*.json
public/data/                   the synced data (committed, so builds work offline)
src/config.ts                  site name, repo URL, version
src/lib/recommend.ts           team recommender
src/lib/collection.ts          collection store (localStorage + export/import)
src/pages/                     one file per page
src/components/                layout, search, pickers, markdown renderer, UI bits
```

Your collection and saved presets live only in the visitor's browser (`localStorage`). There is no server or account system.

## Data sources & credits

- Game data: [AutumnVN/ss-data](https://github.com/AutumnVN/ss-data) (GPL-3.0)
- Images: [AutumnVN/ssassets](https://github.com/AutumnVN/ssassets), loaded straight from GitHub
- Rankings: [AutumnVN/ssleaderboard](https://github.com/AutumnVN/ssleaderboard) (GPL-3.0)
- Community builds: [AutumnVN/stelladb](https://github.com/AutumnVN/stelladb) (AGPL-3.0)
- Inspired by [KiyoStella](https://kiyostella.vercel.app/) and [StellaBase](https://stella.ennead.cc/)

## License

**AGPL-3.0-or-later**, because the site includes StellaDB's AGPL-licensed community builds. If you run a modified version publicly, you must make your source available. Hosting it on a public GitHub repo does that.
