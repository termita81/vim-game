import { lesson, used } from '../lesson.js';

export default lesson({
  id: '2.1',
  act: 2,
  order: 1,
  type: 'briefing',
  title: 'Cleanup Crew',
  text: 'XXpermit expired\nobsolete clearance\nKEEP: access granted\n',
  target: 'KEEP: access granted\n',
  targetDescription: 'Remove the first two lines; preserve KEEP: access granted.',
  introduces: ['dd', 'dw', 'D', 'u', 'Ctrl-r'],
  recalls: ['x'],
  par: { keys: 13, seconds: null },
  solution: 'xu<C-r>xdddwDdd',
  dialogue: {
    intro: [
      'Your cover now allows document cleanup: x deletes a character and dd deletes a whole line. Remove the expired permit and obsolete clearance, keeping the access line.',
      'dw deletes a word and its following space; D deletes from the cursor to the end of the line. Try both on the obsolete clearance line.',
      'u undoes a change; Ctrl-r redoes it. Delete an X, undo it, redo it, then finish the cleanup; even our mistakes need an audit trail.',
    ],
    outro: [
      'The expired credentials are gone. We will describe this as responsible retention policy.',
    ],
  },
  objectives: [
    used('undo', 'Undo a change with u.', 'u'),
    used('redo', 'Redo it with Ctrl-r.', 'Ctrl-r'),
    used('word', 'Use dw to delete a word.', 'dw'),
    used('tail', 'Use D to clear a line tail.', 'D'),
  ],
  hints: [
    'Use the two X characters to practice undo and redo before deleting their line.',
    'xu<C-r>x removes both Xs; dd removes the permit, dwD clears the next line, and dd removes its empty line.',
    'xu<C-r>xdddwDdd',
  ],
});
