import { lesson, visit } from '../lesson.js';

export default lesson({
  id: '1.3',
  act: 1,
  order: 3,
  type: 'drill',
  title: 'Speed Lockpick',
  text: Array.from({ length: 8 }, (_, i) => `LOCK 0${i + 1} ◆`).join('\n'),
  recalls: ['$', 'hjkl'],
  par: { keys: 10, seconds: null },
  solution: '$jjjjjjj',
  dialogue: {
    intro: [
      'Eight lock faces, eight diamonds: visit each ◆ without editing the panel. Your first Drill is scored; fewer keys preserve a better cover.',
      'Use what you already know, and let the aligned targets do the work. :hint offers help; :e! gives you a fresh attempt.',
    ],
    outro: ['Eight locks opened. The expense report will describe this as one door.'],
  },
  objectives: Array.from({ length: 8 }, (_, i) =>
    visit(`lock-${i}`, `Touch the ◆ on lock 0${i + 1}.`, i + 1, 8),
  ),
  hints: [
    'The targets all sit at the ends of equally long lines.',
    '$ reaches the first diamond; j keeps the same column below.',
    '$jjjjjjj',
  ],
});
