import { lesson, used } from '../lesson.js';

const text = Array.from({ length: 200 }, (_, i) =>
  [142, 170].includes(i)
    ? 'KEY-ARCHIVE grant'
    : `entry ${String(i + 1).padStart(3, '0')} / routine traffic`,
).join('\n');

export default lesson({
  id: '1.5',
  act: 1,
  order: 5,
  type: 'job',
  title: 'The Vault Keypad',
  text,
  introduces: ['/', 'n', 'N', '*', ':noh'],
  recalls: ['gg', 'G'],
  settings: { spamPenalty: { keys: ['h', 'j', 'k', 'l'], threshold: 5, penalty: 2 } },
  par: { keys: 16, seconds: null },
  solution: '/KEY-ARCHIVE<CR>nN*:noh<CR>',
  dialogue: {
    intro: [
      'Two hundred log entries hide the archive key: type /KEY-ARCHIVE and Enter to search. n repeats the search in the same direction; N reverses it.',
      '* searches for the word under the cursor; :noh clears search highlighting. Try each and finish on the KEY at line 171 with the document intact.',
      'Repeated hjkl motions now attract attention: after five identical motions, each extra repeat costs +2. Counts and other commands break the streak.',
    ],
    outro: [
      'The vault keypad accepts your access trail. Meridian has mistaken searching for diligence.',
    ],
  },
  objectives: [
    ...['/', 'n', 'N', '*', ':noh'].map((key, index) =>
      used(`search-${index}`, `Use ${key}${['/', ':noh'].includes(key) ? ' and Enter' : ''}.`, key),
    ),
    {
      id: 'key',
      text: 'Finish on the K of KEY-ARCHIVE at line 171.',
      check: (s) => s.cursor().line === 171 && s.cursor().column === 0,
    },
  ],
  hints: [
    'Search for the unique key label, then follow its repeated occurrence.',
    '/KEY-ARCHIVE, Enter, n, N, *, then :noh and Enter.',
    '/KEY-ARCHIVE<CR>nN*:noh<CR>',
  ],
});
