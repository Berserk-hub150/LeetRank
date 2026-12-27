# LeetRank

**Put your LeetCode progress on GitHub. Challenge a friend, track your weekly gains and keep your badges in your own repository.**

[Download the badge studio](https://github.com/Berserk-hub150/LeetRank/raw/refs/heads/main/LeetRank.html) · [Daily updates](#daily-updates) · [All sample assets](examples/sample/)

![Example LeetRank duel between lee215 and LeetCode](examples/sample/vs.svg)

![Solved](examples/sample/solved.svg) ![Rank](examples/sample/rank.svg) ![Streak](examples/sample/streak.svg) ![Contest rating](examples/sample/rating.svg) ![Contest rank](examples/sample/contest-rank.svg) ![Contest top percentage](examples/sample/percentile.svg)

## Make your first badge

1. Download [LeetRank.html](https://github.com/Berserk-hub150/LeetRank/raw/refs/heads/main/LeetRank.html) and open it in your browser. The initial preview uses a saved example.
2. Enter your **LeetCode** handle. Clear the rival field for a solo profile or enter up to five handles separated by commas. Click **Load public stats**.
3. Pick a theme, accent, goal and asset. Click **Download SVG** and save it under `leetrank/` in your GitHub profile repository.
4. Click **Copy Markdown** and paste it into your root README. Commit both files. The image works even when the data provider is offline.

![Example profile with difficulty breakdown and goal](examples/sample/card.svg)

## Daily updates

In the studio, expand **Update every day with GitHub Actions**. Save both downloads in your GitHub profile repository.

| File | Destination |
| --- | --- |
| [Config example](leetrank.json) | `leetrank.json` |
| [Workflow](examples/update.yml) | `.github/workflows/update.yml` |

Replace the sample handles with your own before committing. Enable Actions, then run **Actions → Refresh LeetRank → Run workflow** on the default branch. The workflow needs permission to push generated files there. It requests a daily run at 06:17 UTC and uses the built-in GitHub token. No LeetCode session cookie is required.

After the first successful run, use these lines in the root README or copy individual links from the studio.

```md
![My LeetCode profile](./leetrank/card.svg)
![My goal](./leetrank/goal.svg)
```

The generated `leetrank/README.md` lists available images. Reserve that folder for generated content. Keep `history.json` for weekly trends. If the main profile request fails, the workflow stops before committing.

## How scoring works

- **VS** compares the first two handles. One point each for more solved problems, more hard solves, a longer reported streak, a higher contest rating and a better global rank. Lower rank wins. Ties and unavailable values score zero.
- **Global rank** is the profile ranking. Contest rank and top percentage use the separate contest data.
- **Group** compares only selected users with matching public country fields and available ranks. It needs at least two such profiles and does not represent a national leaderboard.
- **Weekly** and **Climb** compare today's snapshot with exactly seven UTC days ago. Positive climb means an improved rank. The studio stores snapshots in browser storage when available. The exporter keeps its own history. Missing baselines hide these metrics.
- **Followers** is an optional manual value, labeled on the badge. Leave it empty to omit it.

## Run locally

Node.js 22 or newer. No packages to install.

```sh
npm test
npm start
```

Open [the local studio](http://127.0.0.1:3000/). To export static files, edit [leetrank.json](leetrank.json) and run `npm run export`, or specify both paths.

```sh
node cli.mjs leetrank.json leetrank
```

```json
{
  "users": ["lee215", "LeetCode"],
  "goal": 1000,
  "theme": "dark",
  "accent": "#ffac42",
  "followers": null
}
```

### Self-hosted SVG endpoints

- [Profile](http://127.0.0.1:3000/lee215/card.svg) — `/lee215/card.svg`
- [Comparison](http://127.0.0.1:3000/lee215/vs.svg?vs=LeetCode&theme=light) — `/lee215/vs.svg?vs=LeetCode&theme=light`
- [Custom goal](http://127.0.0.1:3000/lee215/goal.svg?goal=1000&color=22c55e) — `/lee215/goal.svg?goal=1000&color=22c55e`

Other names include `solved`, `rank`, `streak`, `rating`, `contest-rank`, `percentile` and `group`. Missing metrics return HTTP 404. The server caches successful profile reads for one hour. Set `HOST` and `PORT` to change the bind address. Use HTTPS and rate limiting before exposing it publicly. Localhost links work only on your machine.

## Data and development

Live requests send the entered handles to [alfa-leetcode-api](https://github.com/alfaarghya/alfa-leetcode-api), an unofficial third-party service. Availability and freshness vary. Only use information you want to share when committing config and generated assets to public repositories. LeetRank is independent of LeetCode.

Edit `src/core.mjs` or `src/studio.html` and run `npm run build` to rebuild the single-file studio. The example workflow pins the exporter to a specific commit. Review and update its reference before adopting changes to the exporter.
