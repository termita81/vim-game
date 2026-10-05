import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store.js';
import { defaultSave } from '../src/save.js';
import { createLevelRunner } from '../src/game/level-runner.js';
import { runRank, careerRank, motionPenalty } from '../src/game/scoring.js';
import { composeInsult } from '../src/game/insults.js';
import { referenceKeys } from '../src/game/reference.js';
import log from '../src/content/packs/core/act0/0.2.js';
import consent from '../src/content/packs/core/act0/0.3.js';

function setup(type = 'drill', level = log) {
  let time = 0;
  const pending = new Map();
  let serial = 0;
  const store = createStore({ save: defaultSave(), screen: 'hub', run: null, result: null });
  const runner = createLevelRunner(store, {
    now: () => time,
    schedule: (fn) => {
      pending.set(++serial, fn);
      return serial;
    },
    cancel: (id) => pending.delete(id),
  });
  runner.start({
    ...level,
    type,
    par: { keys: 10 },
    settings: { spamPenalty: { keys: ['h', 'j', 'k', 'l'], threshold: 5, penalty: 2 } },
  });
  runner.advanceIntro(true);
  return {
    runner,
    store,
    pending,
    tick: () => {
      time += 1500;
    },
    drain: () => {
      while (pending.size) {
        const [id, fn] = pending.entries().next().value;
        pending.delete(id);
        fn();
      }
    },
  };
}

test('failure events respect cooldown, rank boundaries, and typed automatic restart', () => {
  const { runner, store, tick, drain } = setup();
  runner.input(10, 'normal', 'x');
  assert.equal(runRank(10, 10, 'drill'), 0);
  assert.equal(runner.failure(), true);
  assert.equal(runner.failure(), false);
  tick();
  runner.failure();
  tick();
  runner.failure();
  tick();
  runner.failure();
  assert.equal(store.getState().run.phase, 'terminated');
  assert.equal(store.getState().save.progress['0.2'].completed, false);
  drain();
  assert.equal(store.getState().run.phase, 'playing');
  assert.equal(store.getState().run.cost, 0);
  assert.equal(store.getState().run.failureCount, 0);
  assert.equal(store.getState().save.progress['0.2'].attempts, 2);
});

test('four times par is allowed; extra cost terminates, Briefings never terminate', () => {
  const scored = setup();
  scored.runner.input(40);
  assert.equal(scored.store.getState().run.phase, 'playing');
  scored.runner.input(0.5);
  assert.equal(scored.store.getState().run.phase, 'terminated');
  scored.runner.abort();
  scored.drain();
  assert.equal(scored.store.getState().screen, 'hub');
  const briefing = setup('briefing');
  briefing.runner.input(1000);
  assert.equal(briefing.runner.failure(), false);
  assert.equal(briefing.store.getState().run.phase, 'playing');
});

test('motion spam begins on sixth repeat; count prefix, mode change and other commands reset it', () => {
  const config = { keys: ['j'], threshold: 5, penalty: 2 };
  let streak;
  for (let i = 1; i <= 8; i++) {
    streak = motionPenalty(streak, 'j', 'normal', config);
    assert.equal(streak.penalty, i > 5 ? 2 : 0);
  }
  for (const [key, mode] of [
    ['5', 'normal'],
    ['j', 'insert'],
    ['x', 'normal'],
  ]) {
    streak = motionPenalty(streak, key, mode, config);
    assert.equal(motionPenalty(streak, 'j', 'normal', config).count, 1);
  }
  const { runner, store } = setup();
  for (let i = 0; i < 8; i++) runner.input(1, 'normal', 'j');
  assert.equal(store.getState().run.cost, 14);
  assert.equal(store.getState().run.keys, 8);
});

test('hints escalate to solution, charge only tiers two and three, and can terminate', () => {
  const { runner, store } = setup();
  runner.command('hint');
  assert.equal(store.getState().run.cost, 0);
  runner.command('hint');
  assert.equal(store.getState().run.cost, 5);
  runner.command('hint');
  assert.equal(store.getState().run.cost, 10);
  assert.ok(store.getState().run.message.includes(log.solution));
  runner.input(30);
  runner.command('hint');
  assert.equal(store.getState().run.phase, 'terminated');
  const briefing = setup('briefing');
  for (let i = 0; i < 3; i++) briefing.runner.command('hint');
  assert.equal(briefing.store.getState().run.cost, 0);
});

test('consecutive terminations offer help and skip without marking completion', () => {
  const { runner, store, drain } = setup();
  for (let attempt = 1; attempt <= 5; attempt++) {
    runner.input(41);
    assert.equal(store.getState().run.consecutiveFailures, attempt);
    if (attempt >= 3) assert.ok(store.getState().run.message.includes(':hint'));
    if (attempt === 5) assert.ok(store.getState().run.message.includes(':skip'));
    drain();
  }
  runner.command('skip');
  assert.equal(store.getState().screen, 'hub');
  assert.equal(store.getState().save.progress['0.2'].skipped, true);
  assert.equal(store.getState().save.progress['0.2'].completed, false);
});

test('career uses best scored runs, excludes Briefings and requires three completions', () => {
  const levels = ['a', 'b', 'c'].map((id) => ({ id, type: 'drill' }));
  const progress = Object.fromEntries(
    levels.map(({ id }) => [id, { completed: true, bestRank: 0 }]),
  );
  assert.equal(careerRank(levels.slice(0, 2), progress), 'Intern');
  assert.equal(careerRank(levels, progress), 'Ghost');
  progress.c.bestRank = 3;
  assert.equal(careerRank(levels, progress), 'Shadow');
  progress.b.bestRank = 3;
  assert.equal(careerRank(levels, progress), 'Contractor');
  progress.a.bestRank = 3;
  assert.equal(careerRank(levels, progress), 'Intern');
  assert.equal(
    careerRank([...levels, { id: 'briefing', type: 'briefing' }], {
      ...progress,
      briefing: { completed: true, bestRank: 0 },
    }),
    'Intern',
  );
});

test('new missions require exact edits and explicit extraction; consent requires prior write', () => {
  for (const level of [log, consent]) {
    const { runner, store } = setup('briefing', level);
    const text =
      level === log
        ? level.buffers[0].text
            .replace('Name: ', 'Name: Alex')
            .replace('Department: ', 'Department: Archives')
        : level.buffers[0].text.replace('Alxe', 'Alex');
    runner.snapshot({ text, mode: 'normal', cursor: { offset: 0, line: 1, column: 0 } });
    if (level === consent) {
      runner.command('wq');
      assert.equal(store.getState().run.phase, 'playing');
      runner.command('write');
    }
    assert.equal(store.getState().run.ready, true);
    assert.equal(store.getState().run.phase, 'playing');
    runner.command('wq');
    assert.equal(store.getState().run.phase, 'outro');
  }
});

test('composer avoids recent repeats and incompatible tags through all tiers', () => {
  let seed = 83;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let tier = 1; tier <= 4; tier++) {
    let history = [];
    for (let i = 0; i < 100; i++) {
      const result = composeInsult({ tier, history, random, values: { keys: 47 } });
      assert.notEqual(result.id, 'fallback');
      assert.ok(!history.slice(-15).includes(result.id));
      assert.ok(
        !/fern.*as a plant|houseplant.*as a plant|chair.*to a closet|cabinet.*to a closet/.test(
          result.text,
        ),
      );
      assert.ok(!result.text.includes('{'));
      history = result.history;
    }
  }
  assert.deepEqual(referenceKeys('aAlex<Esc>:wq<CR>'), [
    'a',
    'A',
    'l',
    'e',
    'x',
    '<Esc>',
    ':',
    'w',
    'q',
    '<CR>',
  ]);
});

test('Level Lab measurement leaves physical keys and best scores untouched', () => {
  const { runner, store } = setup('briefing');
  const text = log.buffers[0].text
    .replace('Name: ', 'Name: Alex')
    .replace('Department: ', 'Department: Archives');
  runner.snapshot({ text, mode: 'normal', cursor: { offset: 0, line: 1, column: 0 } });
  runner.referenceCost(16);
  runner.command('wq');
  assert.equal(store.getState().run.keys, 0);
  assert.equal(store.getState().result.cost, 16);
  assert.equal(store.getState().save.progress['0.2'].completed, false);
  assert.equal(store.getState().save.progress['0.2'].bestPoints, null);
});

test('visitor log accepts field spacing without accepting wrong values or changed structure', () => {
  const valid = 'MERIDIAN / VISITOR LOG\nName:  Alex  \nDepartment:\tArchives \n';
  const { runner, store } = setup('briefing');
  const snapshot = (text) =>
    runner.snapshot({ text, mode: 'normal', cursor: { offset: 0, line: 1, column: 0 } });
  for (const text of [
    valid.replace('Alex', 'Alexa'),
    valid.replace('Name:', 'Names:'),
    valid.replace('MERIDIAN', 'OTHER'),
    `${valid}extra\n`,
  ]) {
    snapshot(text);
    runner.command('wq');
    assert.equal(store.getState().run.phase, 'playing');
    assert.ok(
      store.getState().run.message.includes('Enter Alex as Name and Archives as Department'),
    );
    assert.ok(!store.getState().run.message.includes('◆'));
  }
  snapshot(valid);
  assert.equal(store.getState().run.ready, true);
  snapshot(valid.replace('Archives', 'Archive'));
  assert.ok(!store.getState().run.message.includes('terminal'));
  snapshot(valid);
  runner.command('wq');
  assert.equal(store.getState().run.phase, 'outro');
});
