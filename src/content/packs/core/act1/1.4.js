import { lesson, used } from '../lesson.js';

export default lesson({
  id: '1.4',
  act: 1,
  order: 4,
  type: 'briefing',
  title: 'Precision Work',
  text: 'LOCK (a,b,c) ◆\n',
  introduces: ['f', 't', ';', ',', '%'],
  recalls: ['w', 'b'],
  par: { keys: 9, seconds: null },
  solution: 'f,;,tc%',
  dialogue: {
    intro: [
      'Character finds stay on the current line: f followed by a character lands on it, while t stops just before it. Find a comma, then try t on c.',
      '; repeats the last character find; , repeats it in reverse. Find the first comma, repeat to the second, then reverse to the first.',
      '% jumps between matching brackets, scanning forward to one if needed. Finish on the opening parenthesis; the lock appreciates balanced paperwork.',
    ],
    outro: ['Precision access approved. We have avoided filing a comma-related incident.'],
  },
  objectives: [
    ...['f', 't', ';', ',', '%'].map((key, index) =>
      used(
        `find-${index}`,
        `Use ${key}${['f', 't'].includes(key) ? ' followed by a character' : ''}.`,
        key,
      ),
    ),
    {
      id: 'bracket',
      text: 'Finish on the opening parenthesis.',
      check: (s) => s.cursor().column === 5 && s.cursor().line === 1,
    },
  ],
  hints: [
    'Repeat a comma find, reverse it, then approach c and match its bracket.',
    'Use f, then ; and ,; tc stops before c, and % finds its matching bracket.',
    'f,;,tc%',
  ],
});
