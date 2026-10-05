# Phase 2 — scoring and feedback

Implemented on 2026-10-05. Owner playtest and exit-criteria signoff remain pending.

## Playable missions

The hub unlocks assignments in order. Day One leads to **0.2 — Typing Is for Amateurs**, which teaches insert mode (`i`, `a`, `o`, `O`) through a visitor log, then **0.3 — Sign Here**, which teaches `x` and `:w` through a corrected consent form. Both are Briefings: free hints, no failure events, no termination, and no career points. All three missions require explicit extraction. The visitor log accepts extra spaces or tabs around the field values while requiring the correct names, labels, and document structure. Blocked extraction lists the remaining objectives. Sign Here requires a separate `:w` before `:wq`.

Reference routes and par (two keys of slack):

| Mission | Reference                            | Cost | Par  |
| ------- | ------------------------------------ | ---- | ---- |
| 0.1     | `jjjllllllllll:wq<CR>`               | 16   | 18   |
| 0.2     | `aAlex<Esc>jllaArchives<Esc>:wq<CR>` | 16   | 18   |
| 0.3     | `iAlex<Esc>lxxxx:w<CR>:wq<CR>`       | 14.5 | 16.5 |

## Scoring and feedback

Scored runs follow the inclusive 1× / 2× / 3× / 4× thresholds. Configured physical motion spam adds +2 after the fifth repeated motion; count prefixes and other commands reset the streak. Macro and dot replay do not generate physical keydown costs. Failure events add one rank tier with a 1.5-second cooldown. Crossing into Cautionary Tale shows a contextual handler line, types `:e!`, and restarts with fresh cost, editor state, and objectives. Restart timers are cancelled when leaving or restarting the mission.

Consecutive terminations escalate feedback; three offer hints and five offer `:skip` to defer the assignment without completing or scoring it. Current developer Drills have no matching curriculum Drill, so skip returns to the hub and keeps the mission available. Consecutive failure counts last for the current session and clear on completion or journey reset.

Hints progress from nudge to command to the exact reference solution. Outside Briefings, tiers two and three each cost +5, and that cost can terminate a run. Career ratings use best completed scored ranks, require three scored completions, and announce a rank change. The ordinary curriculum has only Briefings until Phase 3.

The insult composer supports tier/context/kind selection, articles and capitalization, slot tag filters, incompatible tag pairs, recent-combination exclusion, recency penalties, and safe fallback. History retains 30 combinations in the save. The initial pools are deliberately smaller than the Phase 10 release targets; human tone review remains required.

## Developer labs

Open `http://localhost:8000/?dev=1` for Level Lab. Restart before running a reference. The tool replays the authored Vim route, reports weighted reference cost and computed par, and checks objectives. Lab reference completion does not overwrite saved best scores.

Select **Launch as scored test Drill**, then launch an unlocked mission to exercise scoring, spam, hints, termination, and failure events. These use separate `dev.*` progress. Three completed test Drills can demonstrate a career promotion in dev mode; ordinary mode excludes those test records. Uncheck the option to return to ordinary Briefings.

Open `http://localhost:8000/tools/insult-lab.html` to inspect pools/templates/constraints and generate 100 samples by tier, context, or kind. Fallback counts identify failed draws for review.

## Verification and pending signoff

`npm run check` covers formatting, lint, and 34 deterministic tests, including exact scoring boundaries, spam resets, failure cooldown, cancellation of termination restart, hint costs, mercy/skip boundaries, career averages, new mission extraction, and 100 insult draws at each tier with no recent repeats or incompatible combinations.

Chromium passed physical-key completion of all three missions, the separate-save extraction gate, all three Level Lab reference replays with matching cost/par and objectives, scored termination and automatic restart, scored replay, dev career promotion after three Ghost completions with test scores excluded in ordinary mode, theme changes and completion persistence across reload, and 100-sample Insult Lab generation with no page JavaScript errors.

Browser verification uses a temporary Playwright installation and cached Chromium outside the repository. The harness supplies pinned npm module sources for the esm.sh URLs, so it checks editor integration without claiming CDN delivery or cross-browser fidelity.

Owner checks still required:

- Run the smoke test and Phase 2 playtest from `specs/roadmap.md` with real CDN delivery.
- Review all four tiers in Insult Lab for tone and variety.
- Confirm new mission teaching, hints, termination pacing, and mercy offers are clear.
- Check theme/font/layout combinations and physical keyboard behavior.
- The intermittent right-side clipping of Continue / Begin mission remains open in `docs/PHASE-1.md`; it was retained and deferred at the owner's request.
