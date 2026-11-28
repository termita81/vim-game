import { lesson } from '../lesson.js';

export default lesson({
  id: '2.4',
  act: 2,
  order: 4,
  type: 'drill',
  title: 'Clean Sweep',
  text: `${Array.from({ length: 6 }, (_, i) => `DECOY ${i + 1} / obsolete routing record, do not retain`).join('\n')}\ndenied\nKEEP: badge intact\n`,
  target: 'granted\nKEEP: badge intact\n',
  targetDescription:
    'Delete all six DECOY lines, change denied to granted, and preserve KEEP: badge intact.',
  recalls: ['dd', 'cw', 'Esc'],
  par: { keys: 11.5, seconds: null },
  solution: '6ddcwgranted<Esc>',
  dialogue: {
    intro: [
      'Six decoy records stand between you and an access decision. Clear them, change denied to granted, and preserve the badge line using the commands you already know.',
      'This Drill is scored: a count can make six line deletions one operation. The shredder bills per key, a policy we are trying to exploit.',
    ],
    outro: [
      'The decoys are gone and your badge survives. Finance has approved the shredding discount.',
    ],
  },
  objectives: [],
  hints: [
    'Count the decoy lines before deleting; the access value will move under the cursor.',
    '6dd removes six lines; cw changes denied to granted.',
    '6ddcwgranted<Esc>',
  ],
});
