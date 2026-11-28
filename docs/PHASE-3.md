# Phase 3 — archive access

Implemented on 2026-11-28. Owner playtest and exit-criteria signoff remain pending.

## Missions

The core pack has 14 missions through A1: three onboarding Briefings, Act 1 — Lockpicking,
Act 2 — Sabotage, and Mandatory Compliance Training. Ordinary play unlocks them in sequence;
completed and skipped assignments remain replayable. Hub cards show act names, summaries,
and the correct scored/unscored mission type.

| Mission                            | Reference cost |  Par |
| ---------------------------------- | -------------: | ---: |
| 1.1 — Word Salad                   |              3 |    5 |
| 1.2 — Line Dancing                 |             23 |   25 |
| 1.3 — Speed Lockpick               |              8 |   10 |
| 1.4 — Precision Work               |              7 |    9 |
| 1.5 — The Vault Keypad             |             14 |   16 |
| 2.1 — Cleanup Crew                 |             11 |   13 |
| 2.2 — Intern's Mistake             |           33.5 | 35.5 |
| 2.3 — Dot and Paste                |           14.5 | 16.5 |
| 2.4 — Clean Sweep                  |            9.5 | 11.5 |
| 2.5 — The Shredder Room            |            5.5 |  7.5 |
| A1 — Mandatory Compliance Training |           18.5 | 20.5 |

Act 1 teaches word/line/paragraph motions, counts, relative numbers, character finds,
matching brackets, and search through 200 lines. Act 2 teaches delete/change operators,
undo/redo, dot repeat, yank/put, and saving against the Watchdog. A1 requires explicit `:wq`;
other new missions extract automatically when all objectives are met.

The Briefings follow Appendix A's grouped curriculum, which conflicts with section 13's
two-new-command limit. Whether to split them into smaller missions needs an owner decision
before content signoff.

## Toolkit and rules

The Toolkit retains mission controls and adds unlocked commands, explanations, and examples.
Highlights fade over five recognized physical uses and persist through reload/restart.
`:toolkit` opens and focuses the panel. Completed missions recover their command unlocks on
launch, including saves made before Toolkit tracking existed. Recognition is best effort:
it records command attempts, not proof that each motion succeeded. Insert and prompt text,
count prefixes, operator sequences, and character-find arguments are distinguished.

The minimal rules core supports key intervals, guards, `once`, named dialogue, failure-context
mapping, and restore. Other triggers remain Phase 4 work. The Shredder Room checks every 12
counted keys and restores modified text to the latest `:w`, without charging keys or cost.
Its failure drops the run rank with the existing cooldown. Restart clears rule state and
abort/restart cancel pending extraction and termination.

**A Watchdog restore resets undo history.** Excluding a restore alone from history let older
inverse edits duplicate restored text. The briefing states this checkpoint behavior; the
policy for granular live edits remains Phase 4 work. Registers are retained and the cursor
maps through the restore.

## Verification

`npm run check` includes Watchdog boundaries/latest-write restoration, saved-work survival,
restart cleanup, termination scheduling, mastery recognition/persistence, and curriculum checks.
Snapshots flush before physical input so fast repeats cannot skip targets. Saving schedules
automatic extraction when the write satisfies the last objective.

`/?dev=1` allows launching any mission. Level Lab recognizes control-key notation, checks
command-use objectives, advances rule key clocks, and flushes each replayed key. Replays add
no physical key totals or saved mastery and do not overwrite best scores.

A temporary jsdom harness outside the repository exercised every reference through CodeMirror
state 6.7.6 / view 6.43.13 and Vim 6.4.0, plus template bindings, Toolkit focus, hub metadata and
unlocks, and non-undoable restore behavior. It supplies logical coordinates for vertical
motions because jsdom has no layout. This verifies parsing, edits, objectives, and costs;
it does not establish rendering, CDN delivery, browser shortcuts, or actual browser movement.
No verification dependency was added to the project.

## Owner playtest

- [ ] Run the smoke test and Phase 2 feedback checks with real CDN imports.
- [ ] Play Acts 1–2 and A1 in order; judge teaching, pacing, par, and enjoyment.
- [ ] Check 1.2 relative numbers and their persistence.
- [ ] Visit all eight diamonds in 1.3, including with fast key repeats.
- [ ] Check search highlighting and `:noh` in 1.5.
- [ ] In 2.5, trigger a restore; check rank drop, latest-write text, and undo reset.
- [ ] Use learned commands five times, reload, and check Toolkit mastery/examples.
- [ ] Finish A1 with `:wq`; check saved results and career progression.
- [ ] Recheck Continue / Begin mission across compact/desktop sizes, themes, and fonts.
- [ ] Run each Level Lab reference from a fresh restart.

The briefing-button layout now wraps, prevents button shrinkage, reserves scrollbar space,
and wraps long handler text. Manual confirmation of the intermittent clipping report is open.
