import { lesson, used } from '../lesson.js';

export default lesson({
  id: '2.3',
  act: 2,
  order: 3,
  type: 'briefing',
  title: 'Dot and Paste',
  text: 'copy: pending\ncopy: pending\nDROP BELOW\n',
  cursor: [1, 6],
  target: 'copy: ready\ncopy: ready\ncopy: ready\ncopy: ready\nDROP BELOW\n',
  targetDescription: 'Leave four copy: ready lines above the unchanged DROP BELOW marker.',
  introduces: ['.', 'yy', 'p', 'P'],
  recalls: ['cw', 'w'],
  par: { keys: 16.5, seconds: null },
  solution: 'cwready<Esc>j0ww.yypP',
  dialogue: {
    intro: [
      'The dot command, ., repeats your last change. Change the first pending to ready with cw, move to the start of the next pending, and repeat with a dot.',
      'yy yanks a line: Vim’s term for copying. p puts a yanked line below the current line; P puts it above, so try both to leave four ready copies.',
      'Preserve the DROP BELOW marker. The board considers four identical approvals independent evidence.',
    ],
    outro: ['Four approvals filed. None of the signatories were inconvenienced by reading them.'],
  },
  objectives: ['.', 'yy', 'p', 'P'].map((key, index) => used(`copy-${index}`, `Use ${key}.`, key)),
  hints: [
    'Make the change once, repeat it once, then copy a ready line twice.',
    'cwready<Esc>, j0ww. on the next value, then yypP.',
    'cwready<Esc>j0ww.yypP',
  ],
});
