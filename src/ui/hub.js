import { cloneTemplate } from './dom.js';
import { RANKS, careerRank } from '../game/scoring.js';

/** Render the hub for the currently available pack; Briefings don't promote career rank. */
export function renderHub(
  parent,
  pack,
  save,
  start,
  reset,
  careerLevels = pack.levels,
  developer = false,
) {
  const hub = cloneTemplate('hub-template');
  hub.querySelector('[data-action="reset-journey"]').addEventListener('click', reset);
  const continueButton = hub.querySelector('[data-action="continue"]');
  let nextLevel;
  const assignments = hub.querySelector('[data-field="assignments"]');
  hub.querySelector('.career strong').textContent = careerRank(careerLevels, save.progress);
  hub.querySelector('.assignment-count').textContent = String(pack.levels.length).padStart(2, '0');
  for (const [index, level] of pack.levels.entries()) {
    const previous = pack.levels[index - 1];
    const unlocked =
      developer ||
      !previous ||
      save.progress[level.id]?.completed ||
      save.progress[level.id]?.skipped ||
      save.progress[previous.id]?.completed ||
      save.progress[previous.id]?.skipped;
    const progress = save.progress[level.id];
    if (unlocked && !progress?.completed && !progress?.skipped) nextLevel ||= level;
    const card = cloneTemplate('mission-card-template');
    card.querySelector('[data-field="number"]').textContent = level.id;
    card.querySelector('[data-field="title"]').textContent = level.title;
    card.querySelector('.eyebrow').textContent = `ACT ${level.act} / ${pack.actTitles[level.act]}`;
    card.querySelector('.mission-meta').textContent =
      level.type === 'briefing'
        ? 'BRIEFING · UNSCORED · NO TERMINATION'
        : `${level.type.toUpperCase()} · SCORED`;
    card.querySelector('[data-field="completion"]').textContent = progress?.completed
      ? `✓ Completed · best ${RANKS[progress.bestRank]} · ${progress.bestPoints} keys`
      : '◆ Unlocked';
    card.querySelector('.mission-card-body > .muted').textContent = level.summary;
    if (!unlocked)
      card.querySelector('[data-field="completion"]').textContent =
        `Locked · complete ${previous.id}`;
    const launch = card.querySelector('[data-action="launch"]');
    launch.textContent = progress?.completed ? 'Replay →' : 'Start →';
    launch.disabled = !unlocked;
    launch.addEventListener('click', () => start(level.id));
    assignments.append(card);
  }
  nextLevel ||= pack.levels.find(
    (level) => save.progress[level.id]?.skipped && !save.progress[level.id]?.completed,
  );
  continueButton.disabled = !nextLevel;
  continueButton.title = nextLevel
    ? `Continue ${nextLevel.id} — ${nextLevel.title}`
    : 'All missions completed.';
  if (nextLevel) continueButton.addEventListener('click', () => start(nextLevel.id));
  const scrollTop = parent.querySelector('[data-field="assignments"]')?.scrollTop ?? 0;
  parent.replaceChildren(hub);
  assignments.scrollTop = scrollTop;
}
