import { lesson, used, visit } from '../lesson.js';

export default lesson({
  id: '1.1',
  act: 1,
  order: 1,
  type: 'briefing',
  title: 'Word Salad',
  text: 'paper access granted\n',
  introduces: ['w', 'b', 'e'],
  recalls: ['hjkl', 'Esc'],
  par: { keys: 5, seconds: null },
  solution: 'wbe',
  dialogue: {
    intro: [
      'You have reception access; the archive corridor wants a cleaner approach. Word motions cross whole words instead of leaving a trail of l keys.',
      'w moves to the next word start; b moves back to a word start. Touch access, then use b to return to paper.',
      'e moves to a word end: finish on the r in paper. These locks extract automatically when every objective is met.',
    ],
    outro: ['Your cover now includes efficient reading. Gary has requested a demonstration.'],
  },
  objectives: [
    visit('access', 'Visit the a at the start of access.', 1, 6),
    used('back', 'Use b to return to a word start.', 'b'),
    used('end-motion', 'Use e to reach a word end.', 'e'),
    {
      id: 'finish',
      text: 'Finish on the r at the end of paper.',
      check: (s) => s.cursor().line === 1 && s.cursor().column === 4,
    },
  ],
  hints: ['Cross the space in one motion, then come back.', 'Use w, b, then e.', 'wbe'],
});
