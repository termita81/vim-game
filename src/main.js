import { createStore } from './store.js';
import { readSave, writeSave, resetJourney } from './save.js';
import { createLevelRunner } from './game/level-runner.js';
import { loadLevel } from './game/level-loader.js';
import { unlockCommands } from './game/toolkit.js';
import core from './content/packs/core/index.js';
import { cloneTemplate } from './ui/dom.js';
import { renderHub } from './ui/hub.js';
import { mountHud } from './ui/hud.js';
import { mountDialogue } from './ui/dialogue.js';
import { mountObjectives } from './ui/objectives-panel.js';
import { keyOverlay } from './ui/key-overlay.js';
import { mountSettings } from './ui/settings.js';
import { renderResult } from './ui/result-screen.js';

const stage = document.getElementById('stage');
const notice = document.getElementById('notice');
let storage;
try {
  storage = window.localStorage;
} catch {
  /* Unavailable storage is handled below. */
}
const saved = readSave(storage);
let persist = saved.status === 'ready';
let message =
  saved.status === 'unavailable'
    ? 'Storage is unavailable. You can play, but this session’s progress and settings won’t persist.'
    : '';
if (saved.status === 'reset-required') {
  persist = window.confirm(
    'Your saved Ghost Protocol data is corrupt or uses an unsupported version. Reset it? Cancel keeps the original data and plays without saving.',
  );
  if (persist) {
    persist = writeSave(storage, saved.data);
    message = persist
      ? 'Saved data was reset with your confirmation.'
      : 'Storage could not be written. This session won’t be saved.';
  } else message = 'Original save retained. You’re playing without saving this session.';
}
const store = createStore({
  screen: 'hub',
  save: saved.data,
  run: null,
  result: null,
  notice: message,
  loading: false,
});
const developer = new URLSearchParams(location.search).get('dev') === '1';
const careerLevels = developer
  ? [
      ...core.levels,
      ...core.levels.map((level) => ({ ...level, id: `dev.${level.id}`, type: 'drill' })),
    ]
  : core.levels;
const runner = createLevelRunner(store, {
  levels: careerLevels,
  applyRuleEdit: (_name, text) => editor?.applyRuleEdit(text),
});
let developerDrill = false;
if (developer) {
  const panel = cloneTemplate('developer-template');
  panel.querySelector('[data-action="drill"]').addEventListener('change', (event) => {
    developerDrill = event.target.checked;
  });
  const referenceButton = panel.querySelector('[data-action="solution"]');
  referenceButton.addEventListener('click', async () => {
    const run = store.getState().run;
    if (!run || run.phase !== 'playing') return;
    const session = run.session;
    referenceButton.disabled = true;
    let report;
    try {
      report = await editor.reference(run.level.solution);
    } finally {
      referenceButton.disabled = false;
    }
    if (store.getState().run?.session === session)
      runner.say(
        `Reference cost ${report.cost}; computed par ${report.cost + 2}. ${report.ready ? 'Objectives met.' : 'Objectives incomplete.'}`,
      );
  });
  panel
    .querySelector('[data-action="failure"]')
    .addEventListener('click', () => runner.failure('any'));
  document.querySelector('.app-shell').append(panel);
}
let editor;
let editorFactory;
let missionUI;
let screen;
let mountedSession;
let phase;
let previousSave = saved.data;
let previousSettings;
let loadRequest = 0;

const resetDialog = document.getElementById('reset-journey');

function openJourneyReset() {
  const state = store.getState();
  if (state.screen !== 'hub' || state.loading) return;
  resetDialog.returnValue = 'cancel';
  resetDialog.showModal();
}

resetDialog.addEventListener('close', () => {
  const state = store.getState();
  if (resetDialog.returnValue === 'reset' && state.screen === 'hub' && !state.loading) {
    runner.clearHistory();
    const { data, persisted } = resetJourney(storage, state.save);
    persist = persisted;
    previousSave = data;
    store.update((current) => ({
      ...current,
      save: data,
      run: null,
      result: null,
      notice: persisted
        ? 'Journey reset. Your display and keyboard settings were kept.'
        : 'Journey reset for this session only. Saving failed; old progress may return after reloading.',
    }));
  }
  stage.querySelector('[data-action="reset-journey"]')?.focus({ preventScroll: true });
});

function cleanupMission() {
  editor?.destroy();
  missionUI?.overlay.destroy();
  missionUI?.dialogue.destroy();
  editor = null;
  missionUI = null;
  mountedSession = null;
  phase = null;
}
async function start(id) {
  if (store.getState().loading) return;
  const request = ++loadRequest;
  store.update((state) => ({ ...state, loading: true, notice: persist ? '' : state.notice }));
  try {
    const completed = core.levels.filter(
      (entry) => store.getState().save.progress[entry.id]?.completed,
    );
    const [level, module, learned] = await Promise.all([
      loadLevel([core], id.replace(/^dev\./, '')),
      import('./editor/vim-setup.js'),
      Promise.all(completed.map((entry) => loadLevel([core], entry.id))),
    ]);
    if (request !== loadRequest) return;
    editorFactory = module.createGameEditor;
    store.update((state) => ({
      ...state,
      loading: false,
      save: {
        ...state.save,
        toolkit: learned.reduce(unlockCommands, state.save.toolkit),
      },
    }));
    runner.start(
      developerDrill || (developer && id.startsWith('dev.'))
        ? {
            ...level,
            id: `dev.${level.id}`,
            type: 'drill',
            settings: {
              ...level.settings,
              spamPenalty: { keys: ['h', 'j', 'k', 'l'], threshold: 5, penalty: 2 },
            },
          }
        : level,
    );
  } catch (error) {
    store.update((state) => ({
      ...state,
      loading: false,
      notice:
        'The mission editor couldn’t load. Check your connection to esm.sh, then reload this page.',
    }));
    console.error('Mission load failed', error);
  }
}
function mountMission(run) {
  cleanupMission();
  mountedSession = run.session;
  const mission = cloneTemplate('mission-template').firstElementChild;
  mission.setAttribute('aria-label', `${run.level.title} mission`);
  const grid = mission.querySelector('.mission-grid');
  const hud = mountHud(grid);
  grid.prepend(grid.querySelector('.hud'));
  const workspace = mission.querySelector('.editor-shell');
  mission.querySelector('[data-field="filename"]').textContent = run.buffers[0].name;
  const mount = mission.querySelector('.editor-mount');
  const status = document.getElementById('game-status');
  const objectives = mountObjectives(grid, run.level, core.commands);
  const dialogue = mountDialogue(grid, {
    next: () =>
      store.getState().run?.phase === 'outro' ? runner.showResult() : runner.advanceIntro(),
    skip: () => runner.advanceIntro(true),
  });
  const overlay = keyOverlay(workspace);
  stage.replaceChildren(mission);
  missionUI = { hud, objectives, dialogue, overlay, status };
  const initialSettings = {
    ...store.getState().save.settings,
    relativeNumber:
      run.level.settings.relativeNumber ?? store.getState().save.settings.relativeNumber,
  };
  editor = editorFactory(
    mount,
    run.buffers[0],
    {
      active: () => store.getState().run?.phase === 'playing',
      snapshot: runner.snapshot,
      referenceCost: runner.referenceCost,
      ready: () => Boolean(store.getState().run?.ready),
      input(cost, label, mode) {
        runner.input(cost, mode, label);
        if (store.getState().save.settings.keyOverlay) overlay.push(label);
      },
      blocked: runner.blocked,
      command(name, force) {
        if (name === 'toolkit') missionUI.objectives.showToolkit();
        else runner.command(name, force);
      },
      say: runner.say,
      mode(mode) {
        store.update((state) => (state.run ? { ...state, run: { ...state.run, mode } } : state));
      },
      relative(value) {
        store.update((state) => ({
          ...state,
          save: { ...state.save, settings: { ...state.save.settings, relativeNumber: value } },
        }));
      },
    },
    initialSettings,
  );
}
function render(state) {
  if (state.save !== previousSave) {
    previousSave = state.save;
    if (persist && !writeSave(storage, state.save)) {
      persist = false;
      queueMicrotask(() =>
        store.update((current) => ({
          ...current,
          notice:
            'Saving failed. You can keep playing, but new progress and settings won’t persist.',
        })),
      );
    }
  }
  if (state.save.settings !== previousSettings) {
    previousSettings = state.save.settings;
    document.documentElement.dataset.theme = previousSettings.theme;
    document.documentElement.dataset.fontSize = previousSettings.fontSize;
    editor?.settings(previousSettings);
    if (!previousSettings.keyOverlay) missionUI?.overlay.clear();
  }
  notice.textContent = state.notice;
  notice.hidden = !state.notice;
  document.getElementById('connection').textContent = state.loading
    ? 'CONNECTING…'
    : 'SECURE CHANNEL';
  const missionHeading = document.getElementById('mission-heading');
  missionHeading.hidden = state.screen !== 'mission';
  document.getElementById('mission-shortcuts').hidden = state.screen !== 'mission';
  for (const link of document.querySelectorAll('#mission-shortcuts [data-command]')) {
    const enabled = state.screen === 'mission' && state.run?.phase === 'playing';
    link.setAttribute('aria-disabled', String(!enabled));
    link.tabIndex = enabled ? 0 : -1;
  }
  if (state.screen === 'mission') {
    document.getElementById('mission-act').textContent =
      `ACT ${state.run.level.act} / ${core.actTitles[state.run.level.act].toUpperCase()}`;
    document.getElementById('mission-title').textContent =
      `${state.run.level.id} / ${state.run.level.title}`;
  }
  stage.dataset.screen = state.screen;
  if (state.screen !== 'mission') {
    document.getElementById('game-status').textContent =
      state.screen === 'result' ? 'EXTRACTION COMPLETE' : 'ASSIGNMENTS';
  }
  if (state.screen === 'hub') {
    if (screen !== 'hub') cleanupMission();
    renderHub(stage, core, state.save, start, openJourneyReset, careerLevels, developer);
    for (const button of stage.querySelectorAll('[data-action="launch"], .journey-actions button'))
      button.disabled ||= state.loading;
  } else if (state.screen === 'mission') {
    if (mountedSession !== state.run.session) mountMission(state.run);
    missionUI.hud(state.run);
    missionUI.objectives(state.run, state.save.settings, state.save.toolkit);
    missionUI.dialogue.update(state.run);
    const modified = state.run.buffers[0].text !== state.run.buffers[0].savedText;
    missionUI.status.textContent = `${state.run.mode.toUpperCase()}${modified ? ' · MODIFIED' : ''}  /  ${state.run.cursor.line}:${state.run.cursor.column + 1}`;
    if (phase !== state.run.phase) {
      phase = state.run.phase;
      if (phase === 'outro') editor.freeze();
      if (phase === 'playing') editor.focus();
      else missionUI.dialogue.focus();
    }
  } else if (state.screen === 'result') {
    if (screen !== 'result') {
      cleanupMission();
      const { levelId } = state.result;
      const isTestDrill = levelId.startsWith('dev.');
      const levelIndex = core.levels.findIndex(
        (level) => level.id === levelId.replace(/^dev\./, ''),
      );
      const nextLevel = levelIndex < 0 ? null : core.levels[levelIndex + 1];
      const canContinue = nextLevel && (developer || state.save.progress[levelId]?.completed);
      renderResult(stage, state.result, {
        continue: canContinue
          ? () => start(isTestDrill ? `dev.${nextLevel.id}` : nextLevel.id)
          : null,
        hub: runner.abort,
        replay: () => start(levelId),
      });
    }
    for (const button of stage.querySelectorAll('.result-actions button'))
      button.disabled = state.loading;
  }
  screen = state.screen;
}
store.subscribe(render);
for (const link of document.querySelectorAll('#mission-shortcuts [data-command]')) {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    if (store.getState().run?.phase !== 'playing') return;
    runner.command(link.dataset.command, true);
    if (store.getState().run?.phase === 'playing') editor?.focus();
  });
}
const openSettings = mountSettings(document.getElementById('settings'), store, () => {
  if (store.getState().run?.phase === 'playing') editor?.focus();
});
document.getElementById('open-settings').addEventListener('click', openSettings);
render(store.getState());
