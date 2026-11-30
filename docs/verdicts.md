# County verdicts

Code: `apps/web/src/lib/verdict.ts`. Shown on each county overview and the compare page.

| Verdict | Rule (in order) |
|---|---|
| **Not now: expect organized opposition** (rebuild trust first) | Two or more public-record flags (organized opposition, litigation, moratorium votes, permits denied) and community sentiment under 45 or unknown |
| **Not now: power** | Energy Score under 60 |
| **Not now: opposition** | Community sentiment under 40 |
| **Pursue** | Energy 70+, community 50+, best project fit 70+ |
| **Pursue with conditions** | Everything else |

Each verdict lists its reasons in plain language. Public-record flags and events live in `counties.context` (migration 0006) with a source link for every event.

**Contrast case:** Taylor County (Pursue) vs Hood County (Not now). Both have strong grid access (Taylor 80, Hood 73 of 100) and strong Energy Scores (Taylor 89, Hood 92); Hood's record includes a rejected settlement that offered setbacks, cooling methods, light limits and road repairs.

**"Not now" is a risk forecast, not a ban.** It means building here, as usually done, means a fight. Shelby County is the real-world test: the data reads Not now, xAI built Colossus anyway, and the public record since shows protests, a permit appeal and a Clean Air Act lawsuit.
