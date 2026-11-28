import { cloneTemplate } from './dom.js';

/** Mount the handler panel with explicit intro/outro progression. */
export function mountDialogue(parent, actions) {
  const panel = cloneTemplate('dialogue-template').firstElementChild;
  const message = panel.querySelector('[data-field="message"]');
  const controls = panel.querySelector('.dialogue-actions');
  const next = panel.querySelector('[data-action="next"]');
  const skip = panel.querySelector('[data-action="skip"]');
  const position = panel.querySelector('[data-field="position"]');
  let briefing = false;
  let attentionTimer;
  function clearAttention() {
    clearTimeout(attentionTimer);
    panel.classList.remove('is-attention');
  }
  function attend() {
    if (!briefing) return;
    // Keep repeated attempts highlighted without rapidly restarting the pulse.
    clearTimeout(attentionTimer);
    panel.classList.add('is-attention');
    attentionTimer = setTimeout(clearAttention, 700);
    if (!panel.contains(document.activeElement)) next.focus({ preventScroll: true });
  }
  function blockedKey(event) {
    if (
      !briefing ||
      event.defaultPrevented ||
      event.metaKey ||
      event.altKey ||
      ['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock'].includes(event.key) ||
      event.target.closest('dialog, input, select, textarea')
    )
      return;
    const control = event.target.closest('button, a, [role="tab"]');
    if (control && control.getAttribute('aria-disabled') !== 'true') {
      if (['Enter', ' '].includes(event.key)) return;
      if (
        control.getAttribute('role') === 'tab' &&
        ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
      )
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    attend();
  }
  function blockedPointer(event) {
    if (
      !briefing ||
      !event.target.closest('.editor-shell, #mission-shortcuts [aria-disabled="true"]')
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    attend();
  }
  document.addEventListener('keydown', blockedKey, true);
  for (const event of ['pointerdown', 'mousedown', 'click'])
    document.addEventListener(event, blockedPointer, true);
  next.addEventListener('click', actions.next);
  skip.addEventListener('click', actions.skip);
  parent.append(panel);
  return {
    update(run) {
      clearAttention();
      briefing = run.phase === 'intro';
      message.textContent = `${run.message}${run.phase === 'terminated' ? ` ${run.restartCommand || ''}` : ''}`;
      controls.hidden = ['playing', 'terminated'].includes(run.phase);
      skip.hidden = run.phase !== 'intro';
      next.textContent =
        run.phase === 'outro'
          ? 'View debrief →'
          : run.dialogueIndex === run.level.dialogue.intro.length - 1
            ? 'Begin mission →'
            : 'Continue →';
      position.textContent =
        run.phase === 'intro'
          ? `${run.dialogueIndex + 1} / ${run.level.dialogue.intro.length}`
          : 'EXTRACTION CONFIRMED';
    },
    focus: () => next.focus({ preventScroll: true }),
    destroy() {
      briefing = false;
      clearAttention();
      document.removeEventListener('keydown', blockedKey, true);
      for (const event of ['pointerdown', 'mousedown', 'click'])
        document.removeEventListener(event, blockedPointer, true);
    },
  };
}
