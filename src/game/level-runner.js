import { evaluateObjectives, objectivesMet } from './objectives.js';
import { composeInsult } from './insults.js';
import { careerRank, motionPenalty } from './scoring.js';
import { runRank, RANKS } from './scoring.js';
import { unlockCommands, matchCommand } from './toolkit.js';
import { dueKeyRules } from './rules.js';

/** Run one mission, publishing all flow, progress, and cost changes through the store. */
export function createLevelRunner(
  store,
  {
    schedule = setTimeout,
    cancel = clearTimeout,
    now = Date.now,
    levels = [],
    applyRuleEdit = () => {},
  } = {},
) {
  let session = 0;
  let autoTimer = null;
  let restartTimer = null;
  const failures = new Map();
  function cancelAuto() {
    if (autoTimer !== null) cancel(autoTimer);
    autoTimer = null;
  }
  function cancelPending() {
    cancelAuto();
    if (restartTimer !== null) cancel(restartTimer);
    restartTimer = null;
  }
  function checkAuto() {
    const { run } = store.getState();
    if (!run || run.phase !== 'playing' || run.level.extract !== 'auto' || !run.ready) {
      cancelAuto();
      return;
    }
    if (autoTimer !== null) return;
    const expectedSession = run.session;
    autoTimer = schedule(() => {
      autoTimer = null;
      const current = store.getState().run;
      if (current?.session === expectedSession && current.phase === 'playing') complete();
    }, 150);
  }
  function context(run) {
    return {
      buf(name) {
        const buffer = run.buffers.find((item) => item.name === name);
        if (!buffer) throw new Error(`Unknown buffer: ${name}`);
        return {
          text: buffer.text,
          modified: buffer.text !== buffer.savedText,
          lines: buffer.text.split('\n'),
          line: (n) => buffer.text.split('\n')[n - 1],
          matches: (re) => new RegExp(re.source, re.flags).test(buffer.text),
        };
      },
      cursor: () => run.cursor,
      mode: run.mode,
      cost: run.cost,
      keys: run.keys,
      seconds: 0,
      writes: run.writes,
      used: (command) => run.usedCommands[command] || 0,
    };
  }
  function evaluate(run) {
    const objectives = evaluateObjectives(run.level.objectives, context(run), run.objectives);
    const ready = objectivesMet(run.level.objectives, objectives);
    const message =
      ready && !run.ready
        ? run.level.extract === 'auto'
          ? 'Extraction ready. Hold position.'
          : 'Extraction ready. Type :wq and press Enter; try to keep the paperwork brief.'
        : !ready && run.ready
          ? 'Objectives need another pass. Check the mission objectives before extracting.'
          : run.message;
    return { ...run, objectives, ready, message };
  }
  function updateRun(change) {
    store.update((state) => (state.run ? { ...state, run: change(state.run) } : state));
  }
  function start(level, restart = false) {
    cancelPending();
    const state = store.getState();
    const entry = state.save.progress[level.id] || {
      attempts: 0,
      completed: false,
      bestRank: null,
      bestPoints: null,
    };
    const buffers = level.buffers.map((buffer) => ({ ...buffer, savedText: buffer.text }));
    const [line, column] = buffers[0].cursor;
    const offset =
      buffers[0].text
        .split('\n')
        .slice(0, line - 1)
        .reduce((sum, value) => sum + value.length + 1, 0) + column;
    const skip = restart || state.save.seen[`${level.id}.intro`];
    const run = evaluate({
      session: ++session,
      level,
      phase: skip ? 'playing' : 'intro',
      dialogueIndex: 0,
      buffers,
      cursor: { line, column, offset },
      mode: 'normal',
      keys: 0,
      ruleKeys: 0,
      lastRuleKey: 0,
      rulesFired: {},
      usedCommands: {},
      commandState: {},
      failureCount: 0,
      lastFailure: -Infinity,
      streak: null,
      writes: 0,
      consecutiveFailures: failures.get(level.id) || 0,
      cost: 0,
      objectives: {},
      ready: false,
      hintIndex: 0,
      quitWarned: false,
      blockedSeen: {},
      message: restart
        ? 'Fresh start. The paperwork has been discreetly replaced.'
        : level.dialogue.intro[0],
    });
    if (restart && run.consecutiveFailures >= 3)
      run.message +=
        run.consecutiveFailures >= 5
          ? ' :hint is available; :skip lets you return later.'
          : ' :hint is available for a shorter route.';
    if (skip && !restart)
      run.message =
        level.extract === 'auto'
          ? 'Complete the objectives. Extraction is automatic.'
          : 'Complete the objectives, then :wq and Enter to extract.';
    store.update((current) => ({
      ...current,
      screen: 'mission',
      result: null,
      run,
      save: {
        ...current.save,
        toolkit: unlockCommands(current.save.toolkit, level),
        progress: {
          ...current.save.progress,
          [level.id]: { ...entry, attempts: entry.attempts + 1 },
        },
      },
    }));
    checkAuto();
  }
  function advanceIntro(skip = false) {
    const { run } = store.getState();
    if (!run || run.phase !== 'intro') return;
    if (!skip && run.dialogueIndex + 1 < run.level.dialogue.intro.length) {
      updateRun((current) => ({
        ...current,
        dialogueIndex: current.dialogueIndex + 1,
        message: current.level.dialogue.intro[current.dialogueIndex + 1],
      }));
      return;
    }
    store.update((state) => ({
      ...state,
      run: {
        ...state.run,
        phase: 'playing',
        message:
          run.level.extract === 'auto'
            ? 'Complete the objectives to extract automatically. :q! and Enter aborts.'
            : 'Complete the objectives. :wq and Enter extracts; :q! and Enter aborts.',
      },
      save: { ...state.save, seen: { ...state.save.seen, [`${run.level.id}.intro`]: true } },
    }));
    checkAuto();
  }
  function snapshot(value) {
    const { run } = store.getState();
    if (!run || run.phase !== 'playing') return;
    updateRun((current) =>
      evaluate({
        ...current,
        cursor: value.cursor,
        mode: value.mode,
        buffers: current.buffers.map((buffer, i) =>
          i === 0 ? { ...buffer, text: value.text } : buffer,
        ),
      }),
    );
    runRules();
    checkAuto();
  }
  function runRules() {
    const { run } = store.getState();
    if (!run || run.phase !== 'playing') return;
    const due = dueKeyRules(run.level.rules, run.lastRuleKey, run.ruleKeys, run.rulesFired);
    updateRun((current) => ({ ...current, lastRuleKey: current.ruleKeys }));
    for (const rule of due) {
      const current = store.getState().run;
      if (current?.session !== run.session || current.phase !== 'playing') break;
      const state = context(current);
      const api = {
        ...state,
        buf(name) {
          return {
            ...state.buf(name),
            revert() {
              const buffer = store.getState().run.buffers.find((item) => item.name === name);
              updateRun((latest) =>
                evaluate({
                  ...latest,
                  buffers: latest.buffers.map((item) =>
                    item.name === name ? { ...item, text: item.savedText } : item,
                  ),
                }),
              );
              applyRuleEdit(name, buffer.savedText);
            },
          };
        },
        say(line) {
          if (store.getState().run?.phase === 'playing')
            say(run.level.dialogue.lines?.[line]?.[0] || line);
        },
        fail(reason) {
          return failure(run.level.failureReasons?.[reason] || reason);
        },
      };
      if (rule.when && !rule.when(api)) continue;
      updateRun((latest) => ({
        ...latest,
        rulesFired: { ...latest.rulesFired, [rule.id]: true },
      }));
      rule.do(api);
    }
    updateRun((current) => evaluate(current));
  }
  function recognize(key, mode, measured = false) {
    if (!key) return;
    const { run, save } = store.getState();
    const commandState = matchCommand(run.commandState, key, mode);
    const command = commandState.command;
    store.update((state) => ({
      ...state,
      run: {
        ...state.run,
        commandState,
        usedCommands: command
          ? { ...state.run.usedCommands, [command]: (state.run.usedCommands[command] || 0) + 1 }
          : state.run.usedCommands,
      },
      save:
        command && save.toolkit[command]?.uses < 5 && !measured
          ? {
              ...state.save,
              toolkit: {
                ...state.save.toolkit,
                [command]: { uses: Math.min(5, save.toolkit[command].uses + 1) },
              },
            }
          : state.save,
    }));
  }
  function checkTermination() {
    const { run } = store.getState();
    if (
      !run ||
      run.phase !== 'playing' ||
      runRank(run.cost, run.level.par.keys, run.level.type, run.failureCount) < 4
    )
      return;
    cancelPending();
    const count = (failures.get(run.level.id) || 0) + 1;
    failures.set(run.level.id, count);
    const insult = composeInsult({
      tier: count,
      failures: count,
      history: store.getState().save.insultHistory,
      values: { keys: run.keys, par: run.level.par.keys },
      context: run.failureContext || 'any',
    });
    store.update((state) => ({
      ...state,
      run: {
        ...state.run,
        phase: 'terminated',
        consecutiveFailures: count,
        message: `TERMINATED. ${insult.text}`,
        restartCommand: '',
      },
      save: { ...state.save, insultHistory: insult.history },
    }));
    const expected = run.session;
    const command = ':e!';
    let index = 0;
    function typeRestart() {
      restartTimer = null;
      if (store.getState().run?.session !== expected) return;
      if (index === command.length) {
        start(run.level, true);
        return;
      }
      updateRun((current) => ({ ...current, restartCommand: command.slice(0, ++index) }));
      restartTimer = schedule(typeRestart, 350);
    }
    restartTimer = schedule(typeRestart, 2200);
  }
  function input(cost, mode, key) {
    if (store.getState().run?.phase !== 'playing') return;
    updateRun((run) => {
      const streak = motionPenalty(
        run.streak,
        key,
        mode,
        run.level.type === 'briefing' ? null : run.level.settings.spamPenalty,
      );
      return {
        ...run,
        mode: mode || run.mode,
        streak,
        cost: run.cost + cost + streak.penalty,
        keys: run.keys + (cost > 0 ? 1 : 0),
        ruleKeys: run.ruleKeys + (cost > 0 ? 1 : 0),
        failureContext: streak.penalty ? 'spam_motion' : run.failureContext,
      };
    });
    recognize(key, mode);
    checkTermination();
  }
  function failure(context = 'any') {
    const { run } = store.getState();
    if (
      !run ||
      run.phase !== 'playing' ||
      run.level.type === 'briefing' ||
      now() - run.lastFailure < 1500
    )
      return false;
    updateRun((current) => ({
      ...current,
      failureCount: current.failureCount + 1,
      lastFailure: now(),
      failureContext: context,
    }));
    const insult = composeInsult({
      tier: (failures.get(run.level.id) || 0) + 1,
      context,
      history: store.getState().save.insultHistory,
      values: { keys: run.keys },
    });
    store.update((state) => ({
      ...state,
      run: { ...state.run, message: insult.text },
      save: { ...state.save, insultHistory: insult.history },
    }));
    checkTermination();
    return true;
  }
  function referenceCost(cost, key, mode) {
    updateRun((run) => ({ ...run, cost, lab: true, ruleKeys: run.ruleKeys + (key ? 1 : 0) }));
    if (key) recognize(key, mode, true);
  }
  function clearHistory() {
    failures.clear();
  }
  function say(message) {
    updateRun((run) => ({ ...run, message }));
  }
  function blocked(kind) {
    const { run } = store.getState();
    if (!run || run.phase !== 'playing' || run.blockedSeen[kind]) return;
    updateRun((current) => ({
      ...current,
      blockedSeen: { ...current.blockedSeen, [kind]: true },
      message:
        kind === 'mouse'
          ? 'The mouse isn’t on the payroll. Keep your hands on hjkl.'
          : 'Arrow keys leave a trail. Use hjkl; the office fern is watching.',
    }));
  }
  function abort() {
    cancelPending();
    store.update((state) => ({ ...state, screen: 'hub', run: null, result: null }));
  }
  function complete() {
    const state = store.getState();
    if (!state.run || state.run.phase !== 'playing') return false;
    cancelPending();
    const run = evaluate(state.run);
    if (!run.ready) {
      const remaining = run.level.objectives
        .filter((objective) => !run.objectives[objective.id])
        .map((objective) => objective.text)
        .join(' ');
      say(`Extraction blocked. ${remaining}`);
      return false;
    }
    failures.delete(run.level.id);
    const rankIndex = runRank(run.cost, run.level.par.keys, run.level.type, run.failureCount);
    const result = {
      levelId: run.level.id,
      title: run.level.title,
      cost: run.cost,
      par: run.level.par.keys,
      rankIndex,
      rank: RANKS[rankIndex],
      unscored: run.level.type === 'briefing',
      solution: run.level.solution,
    };
    if (run.lab) {
      store.update((current) => ({
        ...current,
        result,
        run: { ...run, phase: 'outro', message: run.level.dialogue.outro[0] },
      }));
      return true;
    }
    const previous = state.save.progress[run.level.id];
    const oldCareer = careerRank(levels, state.save.progress);
    store.update((current) => ({
      ...current,
      result,
      run: { ...run, phase: 'outro', message: run.level.dialogue.outro[0] },
      save: {
        ...current.save,
        progress: {
          ...current.save.progress,
          [run.level.id]: {
            ...previous,
            completed: true,
            bestRank:
              previous.bestRank === null ? rankIndex : Math.min(previous.bestRank, rankIndex),
            bestPoints:
              previous.bestPoints === null ? run.cost : Math.min(previous.bestPoints, run.cost),
          },
        },
      },
    }));
    const newCareer = careerRank(levels, store.getState().save.progress);
    if (newCareer !== oldCareer)
      store.update((current) => ({
        ...current,
        notice: `Career rank changed: ${oldCareer} → ${newCareer}. HR has updated your cover story.`,
      }));
    return true;
  }
  function command(name, force = false) {
    const { run } = store.getState();
    if (!run || !['playing', 'terminated'].includes(run.phase)) return;
    if (name === 'quit' && force) {
      abort();
      return;
    }
    if (name === 'edit' && force) {
      start(run.level, true);
      return;
    }
    if (run.phase !== 'playing') return;
    if (name === 'skip') {
      if ((failures.get(run.level.id) || 0) < 5) {
        say('Skip is offered after five consecutive terminations.');
        return;
      }
      store.update((state) => ({
        ...state,
        save: {
          ...state.save,
          progress: {
            ...state.save.progress,
            [run.level.id]: { ...state.save.progress[run.level.id], skipped: true },
          },
        },
      }));
      abort();
      return;
    }
    if (name === 'hint') {
      const tier = Math.min(run.hintIndex, 2);
      const penalty = run.level.type !== 'briefing' && tier > 0 ? 5 : 0;
      say(
        `${tier === 2 ? run.level.solution : run.level.hints[tier]} (Hint ${tier + 1}/3; +${penalty} cost.)`,
      );
      updateRun((current) => ({
        ...current,
        hintIndex: current.hintIndex + 1,
        cost: current.cost + penalty,
      }));
      checkTermination();
      return;
    }
    if (name === 'write' || name === 'wq') {
      updateRun((current) =>
        evaluate({
          ...current,
          writes: current.writes + (name === 'write' ? 1 : 0),
          buffers: current.buffers.map((buffer) => ({ ...buffer, savedText: buffer.text })),
        }),
      );
      if (name === 'wq') complete();
      else {
        say(`"${run.buffers[0].name}" written. The filing cabinet sends its regards.`);
        checkAuto();
      }
      return;
    }
    if (name === 'quit') {
      if (run.buffers.some((buffer) => buffer.text !== buffer.savedText)) {
        say('E37: No write since last change (add ! to override)');
        return;
      }
      if (evaluate(run).ready) {
        complete();
        return;
      }
      if (!run.quitWarned) {
        updateRun((current) => ({
          ...current,
          quitWarned: true,
          message:
            'Objectives aren’t complete; :q again will abort. :q! aborts immediately, with no penalty.',
        }));
      } else abort();
      return;
    }
    if (name === 'edit') say('Use :e! to restart this mission from a fresh state.');
  }
  function showResult() {
    if (store.getState().run?.phase === 'outro')
      store.update((state) => ({ ...state, screen: 'result', run: null }));
  }
  return {
    start,
    advanceIntro,
    snapshot,
    input,
    referenceCost,
    clearHistory,
    failure,
    blocked,
    command,
    abort,
    showResult,
    say,
  };
}
