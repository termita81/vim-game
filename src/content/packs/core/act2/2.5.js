import { lesson } from '../lesson.js';

const name = '2.5-assignment.txt';
export default lesson({
  id: '2.5',
  act: 2,
  order: 5,
  type: 'job',
  title: 'The Shredder Room',
  text: 'DECOY delivery schedule\nDECOY badge roster\nDECOY visitor record\nKEEP: archive access\n',
  target: 'KEEP: archive access\n',
  targetDescription: 'Remove the three DECOY lines and preserve KEEP: archive access.',
  recalls: ['dd', ':w'],
  par: { keys: 7.5, seconds: null },
  solution: '3dd:w<CR>',
  dialogue: {
    intro: [
      'The Watchdog restores unsaved work every 12 keys; :w writes a copy it will leave alone. Remove the three decoy lines, then save before the next check.',
      'A Watchdog wipe drops your run rank one tier and resets undo history. The restored text comes from your last write, so save before its next check.',
    ],
    outro: [
      'The archive copy is clean and saved. The Watchdog has filed a complaint about your competence.',
    ],
    lines: {
      watchdog: ['Watchdog restored your last saved copy. Use :w before its next 12-key check.'],
    },
  },
  objectives: [
    {
      id: 'saved',
      text: 'Save the cleaned file with :w and Enter.',
      check: (s) => s.writes > 0 && !s.buf(name).modified,
    },
  ],
  rules: [
    {
      id: 'watchdog',
      on: { every: { keys: 12 } },
      when: (s) => s.buf(name).modified,
      do: (s) => {
        s.buf(name).revert();
        s.fail('watchdog');
        s.say('watchdog');
      },
    },
  ],
  failureReasons: { watchdog: 'forgot_save' },
  hints: [
    'Counted deletion leaves enough time to write before the Watchdog checks.',
    'Use 3dd, then :w and Enter.',
    '3dd:w<CR>',
  ],
});
