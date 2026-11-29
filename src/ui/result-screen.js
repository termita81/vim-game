import { cloneTemplate } from './dom.js';

/** Render the completed run without awarding career points for a Briefing. */
export function renderResult(parent, result, actions) {
  const section = cloneTemplate('result-template');
  const values = {
    mission: `EXTRACTION CONFIRMED / MISSION ${result.levelId}`,
    summary: `${result.title} · Assignment complete.`,
    cost: result.cost,
    par: result.par,
    rank: result.rank,
    solution: result.solution,
  };
  for (const [field, value] of Object.entries(values)) {
    section.querySelector(`[data-field="${field}"]`).textContent = String(value);
  }
  section.querySelector('.result-note').textContent = result.unscored
    ? 'This was an unscored briefing. Practice as often as you like.'
    : 'Your best scored run contributes to your career rank.';
  section.querySelector('.solution .muted').textContent =
    'Reference uses Vim key notation: <Esc> returns to normal mode; <CR> is Enter.';
  const continueButton = section.querySelector('[data-action="continue"]');
  if (actions.continue) {
    continueButton.hidden = false;
    continueButton.addEventListener('click', actions.continue);
  }
  const hub = section.querySelector('[data-action="hub"]');
  if (!actions.continue) {
    hub.classList.remove('text-button');
    hub.classList.add('primary-button');
  }
  hub.addEventListener('click', actions.hub);
  const replay = section.querySelector('[data-action="replay"]');
  replay.textContent = result.unscored ? 'Replay briefing' : 'Replay mission';
  replay.addEventListener('click', actions.replay);
  parent.replaceChildren(section);
  (actions.continue ? continueButton : hub).focus({ preventScroll: true });
}
