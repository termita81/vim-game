import { lesson, used } from '../lesson.js';

export default lesson({
  id: '2.2',
  act: 2,
  order: 2,
  type: 'briefing',
  title: "Intern's Mistake",
  text: 'status: denied\nowner: Gary\ncode: 000\nroute: public\n',
  cursor: [1, 8],
  target: 'status: granted\nowner: Alex\ncode: 009\nroute: private\n',
  targetDescription:
    'Set status to granted, owner to Alex, code to 009, and route to private; keep all four labels.',
  introduces: ['cw', 'cc', 'C', 'r', 's'],
  recalls: ['$', '0'],
  par: { keys: 35.5, seconds: null },
  solution: 'cwgranted<Esc>jccowner: Alex<Esc>j$r7s9<Esc>j0Croute: private<Esc>',
  dialogue: {
    intro: [
      'The access record names Gary and denies entry: change operators fix both. cw changes a word; cc changes a whole line, entering insert mode until Esc.',
      'C changes from the cursor to the end of the line. Set the route to private, leaving every label and the four-line structure intact.',
      'r replaces one character without insert mode; s substitutes a character with inserted text. On the last digit of 000, try r7, then s9 and Esc to leave 009.',
    ],
    outro: [
      'The record now grants Alex private access. Gary will discover this during his next promotion review.',
    ],
  },
  objectives: ['cw', 'cc', 'C', 'r', 's'].map((key, index) =>
    used(`change-${index}`, `Use ${key}${key === 'r' ? ' followed by a character' : ''}.`, key),
  ),
  hints: [
    'The cursor starts on denied; change that word before moving down.',
    'Use cw for granted, cc for owner: Alex, $r7s9<Esc> for the code, and 0C for the route.',
    'cwgranted<Esc>jccowner: Alex<Esc>j$r7s9<Esc>j0Croute: private<Esc>',
  ],
});
