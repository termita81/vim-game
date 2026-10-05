const text = 'MERIDIAN / ACCESS CONSENT\nSignature: Alxe\nEmergency contact: Legal\n';
const target = 'MERIDIAN / ACCESS CONSENT\nSignature: Alex\nEmergency contact: Legal\n';
export default {
  id: '0.3',
  act: 0,
  order: 3,
  type: 'briefing',
  live: false,
  title: 'Sign Here',
  extract: 'wq',
  par: { keys: 16.5, seconds: null },
  solution: 'iAlex<Esc>lxxxx:w<CR>:wq<CR>',
  toolkit: { introduces: ['x', ':w'], recalls: ['i', 'Esc'] },
  settings: { spamPenalty: null },
  buffers: [{ name: 'consent.txt', text, cursor: [2, 11] }],
  dialogue: {
    intro: [
      'Your signature says Alxe; correct it to Alex. Legal is your emergency contact because they insist on being first at the scene.',
      'x deletes the character under the normal-mode cursor. Insert the correct name with i, return with Esc, and remove the old four letters with x.',
      ':w and Enter saves without leaving; the saved indicator should clear. Finish with :wq and Enter once the form is correct.',
    ],
    outro: ['Your signature is in order. Legal has reluctantly approved the spelling.'],
  },
  objectives: [
    {
      id: 'signature',
      text: 'Correct Alxe to Alex without changing the other fields.',
      check: (s) => s.buf('consent.txt').text === target,
    },
    {
      id: 'save',
      text: 'Save the corrected form with :w before extracting.',
      sticky: true,
      check: (s) =>
        s.buf('consent.txt').text === target && !s.buf('consent.txt').modified && s.writes > 0,
    },
  ],
  hints: [
    'Insert the correct name before the typo, then delete the old letters.',
    'Use iAlex, Esc, l, xxxx, then :w and :wq.',
    'iAlex<Esc>lxxxx:w<CR>:wq<CR>',
  ],
  controls: [
    ['i', 'insert before cursor'],
    ['x', 'delete character under cursor'],
    ['Esc / Ctrl-[', 'return to normal mode'],
    [':w ↵', 'save without leaving'],
    [':wq ↵', 'save & extract'],
    [':e! ↵', 'restart'],
    [':hint ↵', 'next hint'],
  ],
};
