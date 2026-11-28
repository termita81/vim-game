import { lesson, used } from '../lesson.js';

const text = [
  'MERIDIAN / SERVICE ROUTE',
  '    east corridor',
  '',
  '    loading bay',
  '    lift',
  'ARCHIVES ◆',
  '    camera',
  '    desk',
  '',
  '    stairwell',
  '    mailroom',
  '    reception',
  '',
  '    records',
  '    maintenance',
  '    ventilation',
  '    emergency exit',
  '',
  'Maintenance ends',
  'End of route.',
].join('\n');

export default lesson({
  id: '1.2',
  act: 1,
  order: 2,
  type: 'briefing',
  title: 'Line Dancing',
  text,
  cursor: [2, 8],
  introduces: ['0', '^', '$', 'gg', 'G', '{', '}', ':set relativenumber'],
  recalls: ['hjkl'],
  par: { keys: 25, seconds: null },
  solution: ':set relativenumber<CR>0^$ggG{}gg5j',
  dialogue: {
    intro: [
      'Line motions handle the corridor: 0 reaches column zero, ^ the first nonblank character, and $ the line end. Try all three on the indented line.',
      'gg goes to the first line and G to the last; { and } move between paragraph boundaries. Visit both ends and try both paragraph motions.',
      'Type :set relativenumber and Enter to show line distances. A count prefixes a motion: from the top, 5j reaches the archive on line 6.',
    ],
    outro: ['The service route is memorized. Facilities will now move the signs.'],
  },
  objectives: [
    used('relative', 'Type :set relativenumber (or :set rnu) and Enter.', ':set relativenumber'),
    ...['0', '^', '$', 'gg', 'G', '{', '}'].map((key, index) =>
      used(`motion-${index}`, `Try ${key}.`, key),
    ),
    {
      id: 'archive',
      text: 'Finish on line 6, the ARCHIVES line.',
      check: (s) => s.cursor().line === 6,
    },
  ],
  hints: [
    'Read the relative gutter as a distance, not a line address.',
    'Try 0 ^ $ gg G { }, then gg5j.',
    ':set relativenumber<CR>0^$ggG{}gg5j',
  ],
});
