const text = 'MERIDIAN / VISITOR LOG\nName: \nDepartment: \n';
const target = 'MERIDIAN / VISITOR LOG\nName: Alex\nDepartment: Archives\n';
export default {
  id: '0.2',
  act: 0,
  order: 2,
  type: 'briefing',
  live: false,
  title: 'Typing Is for Amateurs',
  extract: 'wq',
  par: { keys: 18, seconds: null },
  solution: 'aAlex<Esc>jllaArchives<Esc>:wq<CR>',
  toolkit: { introduces: ['i', 'a', 'o', 'O'], recalls: ['hjkl', 'Esc'] },
  settings: { spamPenalty: null },
  buffers: [{ name: 'visitor-log.txt', text, cursor: [2, 5] }],
  dialogue: {
    intro: [
      'Fill in your cover name, Alex, and department, Archives. The visitor log is our first piece of convincing paperwork.',
      'i enters insert mode before the cursor; a enters after it. o opens a line below, O above; Esc returns to normal mode.',
      'Keep the labels and lines intact, then :wq and Enter to extract. This briefing is unscored; HR has enough numbers already.',
    ],
    outro: ['Archives now expects Alex. Try to look like someone who enjoys filing.'],
  },
  objectives: [
    {
      id: 'log',
      text: 'Enter Alex as Name and Archives as Department; preserve the rest of the log.',
      check: (s) =>
        s
          .buf('visitor-log.txt')
          .text.replace(/^(Name:)[ \t]*(Alex)[ \t]*$/gm, '$1 $2')
          .replace(/^(Department:)[ \t]*(Archives)[ \t]*$/gm, '$1 $2') === target,
    },
  ],
  hints: [
    'The cursor starts on the space after Name:. Append your name there.',
    'Use a to append Alex, Esc, j, ll, then a to append Archives.',
    'aAlex<Esc>jllaArchives<Esc>:wq<CR>',
  ],
  controls: [
    ['i / a', 'insert before / after cursor'],
    ['o / O', 'open a line below / above'],
    ['Esc / Ctrl-[', 'return to normal mode'],
    [':wq ↵', 'save & extract'],
    [':e! ↵', 'restart'],
    [':hint ↵', 'next hint'],
  ],
};
