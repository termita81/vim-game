import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store.js';
import { defaultSave, validateSave } from '../src/save.js';
import { createLevelRunner } from '../src/game/level-runner.js';
import { matchCommand, unlockCommands } from '../src/game/toolkit.js';
import { dueKeyRules } from '../src/game/rules.js';
import { loadLevel } from '../src/game/level-loader.js';
import core from '../src/content/packs/core/index.js';
import { commands } from '../src/content/packs/core/commands.js';
import shredder from '../src/content/packs/core/act2/2.5.js';

function setup(level = shredder) {
  const store = createStore({ save: defaultSave(), screen: 'hub', run: null, result: null });
  const edits = [];
  const scheduled = new Map();
  let serial = 0;
  const runner = createLevelRunner(store, {
    applyRuleEdit: (name, text) => edits.push({ name, text }),
    schedule: (fn) => {
      scheduled.set(++serial, fn);
      return serial;
    },
    cancel: (id) => scheduled.delete(id),
  });
  runner.start(level);
  runner.advanceIntro(true);
  function snapshot(text) {
    runner.snapshot({ text, mode: 'normal', cursor: { offset: 0, line: 1, column: 0 } });
  }
  return { runner, store, edits, scheduled, snapshot };
}

test('Watchdog restores the latest write only at a crossed boundary, without charging keys', () => {
  const { runner, store, edits, snapshot } = setup();
  const original = shredder.buffers[0].text;
  const saved = original.replace('DECOY delivery schedule\n', '');
  snapshot(saved);
  runner.command('write');
  snapshot(saved.replace('DECOY badge roster\n', ''));
  for (let i = 0; i < 11; i++) runner.input(0.5, 'insert', 'a');
  snapshot(store.getState().run.buffers[0].text);
  assert.equal(edits.length, 0);
  runner.input(0.5, 'insert', 'a');
  snapshot(store.getState().run.buffers[0].text);
  assert.deepEqual(edits, [{ name: shredder.buffers[0].name, text: saved }]);
  assert.equal(store.getState().run.failureCount, 1);
  assert.equal(store.getState().run.keys, 12);
  assert.equal(store.getState().run.cost, 6);
  assert.equal(store.getState().run.buffers[0].text, saved);
  snapshot(saved);
  assert.equal(edits.length, 1);
});

test('saved work survives Watchdog and a restart clears rule counters and stale extraction', () => {
  const { runner, store, edits, scheduled, snapshot } = setup();
  const partial = shredder.buffers[0].text.replace('DECOY delivery schedule\n', '');
  snapshot(partial);
  runner.command('write');
  for (let i = 0; i < 12; i++) runner.input(0.5, 'insert', 'a');
  snapshot(partial);
  assert.equal(edits.length, 0);
  assert.equal(store.getState().run.failureCount, 0);
  snapshot('KEEP: archive access\n');
  assert.equal(store.getState().run.ready, false);
  runner.command('write');
  assert.equal(store.getState().run.ready, true);
  assert.equal(scheduled.size, 1);
  runner.command('edit', true);
  assert.equal(scheduled.size, 0);
  assert.equal(store.getState().run.ruleKeys, 0);
  assert.equal(store.getState().run.lastRuleKey, 0);
  assert.deepEqual(store.getState().run.rulesFired, {});
  runner.abort();
  assert.equal(scheduled.size, 0);
});

test('key rules coalesce missed intervals, respect once, and ignore unrelated triggers', () => {
  const repeating = { id: 'repeat', on: { every: { keys: 12 } } };
  const once = { id: 'once', on: { every: { keys: 12 } }, once: true };
  const rules = [repeating, once, { id: 'later', on: { tick: 1000 } }];
  assert.deepEqual(dueKeyRules(rules, 0, 11), []);
  assert.deepEqual(dueKeyRules(rules, 11, 37), [repeating, once]);
  assert.deepEqual(dueKeyRules(rules, 37, 48, { once: true }), [repeating]);
  assert.deepEqual(dueKeyRules(rules, 48, 48), []);
});

test('a terminating Watchdog failure keeps its automatic restart scheduled', () => {
  const { runner, store, scheduled, snapshot } = setup({ ...shredder, par: { keys: 3 } });
  snapshot(shredder.buffers[0].text.slice(1));
  for (let i = 0; i < 12; i++) runner.input(1, 'normal', 'w');
  snapshot(store.getState().run.buffers[0].text);
  assert.equal(store.getState().run.phase, 'terminated');
  assert.match(store.getState().run.message, /^TERMINATED/);
  assert.equal(scheduled.size, 1);
  while (scheduled.size) {
    const [id, callback] = scheduled.entries().next().value;
    scheduled.delete(id);
    callback();
  }
  assert.equal(store.getState().run.phase, 'playing');
  assert.equal(store.getState().run.cost, 0);
});

test('mastery recognizes command sequences while ignoring insert and prompt text', () => {
  function recognize(keys) {
    let state;
    const found = [];
    for (const [key, mode = 'normal'] of keys) {
      state = matchCommand(state, key, mode);
      if (state.command) found.push(state.command);
    }
    return found;
  }
  assert.deepEqual(
    recognize([['3'], ['d'], ['d'], ['c'], ['w'], ['w', 'insert'], ['Esc', 'insert'], ['^R']]),
    ['dd', 'cw', 'Esc', 'Ctrl-r'],
  );
  assert.deepEqual(recognize([['f'], ['w'], [';'], [','], ['t'], ['x']]), ['f', ';', ',', 't']);
  assert.deepEqual(
    recognize([
      [':'],
      ...Array.from('set rnu', (key) => [key === ' ' ? 'Space' : key, 'command-line']),
      ['↵', 'command-line'],
    ]),
    [':set relativenumber'],
  );
  assert.deepEqual(recognize([['/'], ['w', 'command-line'], ['↵', 'command-line']]), ['/']);
  assert.deepEqual(
    recognize([
      [':'],
      ['w', 'command-line'],
      ['⌫', 'command-line'],
      ['q', 'command-line'],
      ['↵', 'command-line'],
    ]),
    [],
  );
});

test('Toolkit unlocks persist, cap mastery at five, and lab replays leave saved uses intact', () => {
  const { runner, store } = setup();
  for (let i = 0; i < 8; i++) {
    runner.input(1, 'normal', 'd');
    runner.input(1, 'normal', 'd');
  }
  assert.equal(store.getState().save.toolkit.dd.uses, 5);
  assert.equal(store.getState().run.usedCommands.dd, 8);
  runner.command('edit', true);
  runner.referenceCost(1, 'd', 'normal');
  runner.referenceCost(2, 'd', 'normal');
  assert.equal(store.getState().run.usedCommands.dd, 1);
  assert.equal(store.getState().run.keys, 0);
  assert.equal(store.getState().save.toolkit.dd.uses, 5);
  assert.equal(validateSave(store.getState().save), true);
  const learned = unlockCommands(store.getState().save.toolkit, { toolkit: { introduces: ['w'] } });
  assert.equal(learned.dd.uses, 5);
  assert.equal(learned.w.uses, 0);
  assert.equal(store.getState().save.toolkit.w, undefined);
});

test('all curriculum missions load with registered commands and no new Drill or Audit commands', async () => {
  const ids = new Set(commands.map((command) => command.id));
  assert.equal(core.levels.length, 14);
  for (const entry of core.levels) {
    const level = await loadLevel([core], entry.id);
    for (const id of [...level.toolkit.introduces, ...level.toolkit.recalls])
      assert.ok(ids.has(id), `${level.id}: ${id}`);
    if (['drill', 'audit'].includes(level.type)) assert.equal(level.toolkit.introduces.length, 0);
    assert.ok(level.objectives.every((objective) => objective.text));
  }
});
