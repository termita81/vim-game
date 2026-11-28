import { lesson } from '../lesson.js';

export default lesson({
  id: 'A1',
  act: 2,
  order: 6,
  type: 'audit',
  title: 'Mandatory Compliance Training',
  extract: 'wq',
  text: 'MERIDIAN / ARCHIVE ACCESS\nDECOY badge record\naccess: denied\ncopy: approved\nKEEP: checksum 7419\n',
  target:
    'MERIDIAN / ARCHIVE ACCESS\naccess: granted\ncopy: approved\ncopy: approved\nKEEP: checksum 7419\n',
  targetDescription:
    'Remove the DECOY, grant access, and leave two approved copies; preserve the header and checksum.',
  recalls: ['hjkl', 'dd', 'w', 'cw', 'yy', 'P', ':wq'],
  par: { keys: 20.5, seconds: null },
  solution: 'jddwwcwgranted<Esc>jyyP:wq<CR>',
  dialogue: {
    intro: [
      'Your first Audit combines movement, deletion, change, and copying. Remove the decoy badge, change access to granted, and duplicate the approved copy line.',
      'Preserve the header and checksum, then explicitly extract with :wq and Enter. Finish this and Meridian will mistake your archive access for a training outcome.',
    ],
    outro: [
      'Compliance training complete: the archive door is yours. The Ghost Protocol file is deeper inside, and your cover is finally useful.',
    ],
  },
  objectives: [],
  hints: [
    'Work downward: remove the decoy, change the access value, then copy the approved line.',
    'jdd, ww to denied, cwgranted<Esc>, jyyP, then :wq and Enter.',
    'jddwwcwgranted<Esc>jyyP:wq<CR>',
  ],
});
