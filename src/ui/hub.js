import { cloneTemplate } from './dom.js';
import { RANKS, careerRank } from '../game/scoring.js';

/** Render the hub for the currently available pack; Briefings don't promote career rank. */
export function renderHub(parent, pack, save, start, reset, careerLevels = pack.levels) {
  const hub = cloneTemplate('hub-template');
  hub.querySelector('[data-action="reset-journey"]').addEventListener('click', reset);
  const assignments = hub.querySelector('[data-field="assignments"]');
  hub.querySelector('.career strong').textContent = careerRank(careerLevels, save.progress);
  hub.querySelector('.assignment-count').textContent = String(pack.levels.length).padStart(2, '0');
  for (const [index, level] of pack.levels.entries()) {
    const previous = pack.levels[index - 1];
    const unlocked =
      !previous || save.progress[previous.id]?.completed || save.progress[previous.id]?.skipped;
    const progress = save.progress[level.id];
    const card = cloneTemplate('mission-card-template');
    card.querySelector('[data-field="number"]').textContent = level.id;
    card.querySelector('[data-field="title"]').textContent = level.title;
    card.querySelector('[data-field="completion"]').textContent = progress?.completed
      ? `✓ Completed · best ${RANKS[progress.bestRank]} · ${progress.bestPoints} keys`
      : '◆ Unlocked';
    card.querySelector('.mission-card-body > .muted').textContent =
      level.id === '0.1'
        ? 'Establish your cover at reception. Learn h / j / k / l to move.'
        : level.id === '0.2'
          ? 'Fill in a visitor log using insert mode.'
          : 'Correct your signature and save the consent form.';
    if (!unlocked)
      card.querySelector('[data-field="completion"]').textContent =
        `Locked · complete ${previous.id}`;
    const launch = card.querySelector('[data-action="launch"]');
    launch.textContent = progress?.completed ? 'Replay →' : 'Start →';
    launch.disabled = !unlocked;
    launch.addEventListener('click', () => start(level.id));
    assignments.append(card);
  }
  parent.replaceChildren(hub);
}
