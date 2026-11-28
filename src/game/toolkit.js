/** Add newly taught commands without resetting their saved mastery. */
export function unlockCommands(toolkit, level) {
  const next = { ...toolkit };
  for (const id of [...(level.toolkit?.introduces || []), ...(level.toolkit?.recalls || [])])
    next[id] ||= { uses: 0 };
  return next;
}

const single = new Set([
  'w',
  'b',
  'e',
  '0',
  '^',
  '$',
  'G',
  '{',
  '}',
  ';',
  ',',
  '%',
  'n',
  'N',
  '*',
  'i',
  'a',
  'o',
  'O',
  'x',
  'D',
  'u',
  'C',
  's',
  '.',
  'p',
  'P',
]);

/** Best-effort physical command recognition; insert and prompt text aren't motions. */
export function matchCommand(previous, key, mode) {
  const state = previous || {};
  if (key === 'Esc' || key === '^[') return { command: 'Esc' };
  if (mode === 'insert') return {};
  if (mode === 'command-line') {
    if (key === '⌫') return { line: (state.line || '').slice(0, -1) };
    if (key !== '↵') return { line: (state.line || '') + (key === 'Space' ? ' ' : key) };
    const line = state.line || '';
    if (/^[/?]/.test(line)) return { command: '/' };
    if (/^:set\s+(rnu|relativenumber)$/.test(line)) return { command: ':set relativenumber' };
    if (/^:noh(?:lsearch)?$/.test(line)) return { command: ':noh' };
    if (/^:w(?:rite)?$/.test(line)) return { command: ':w' };
    if (line === ':wq') return { command: ':wq' };
    return {};
  }
  if (mode !== 'normal') return {};
  if (state.argument) return { command: state.argument };
  if (['f', 't', 'r'].includes(key)) return { argument: key };
  if ([':', '/', '?'].includes(key)) return { line: key };
  if (key === '^R') return { command: 'Ctrl-r' };
  if (/^[1-9]$/.test(key) || (key === '0' && state.count))
    return { pending: state.pending, count: true };
  if (state.pending) {
    const command = state.pending + key;
    if (['dd', 'dw', 'cw', 'cc', 'yy', 'gg'].includes(command)) return { command };
  }
  if (['d', 'c', 'y', 'g'].includes(key)) return { pending: key };
  if ('hjkl'.includes(key) && key.length === 1) return { command: 'hjkl' };
  return single.has(key) ? { command: key } : {};
}
