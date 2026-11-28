/** Content defaults; lessons depend on no engine or editor modules. */
export function lesson({ text, target, cursor = [1, 0], introduces = [], recalls = [], ...data }) {
  const name = `${data.id.toLowerCase()}-assignment.txt`;
  return {
    live: false,
    extract: 'auto',
    settings: { spamPenalty: null },
    toolkit: { introduces, recalls },
    buffers: [{ name, text, cursor }],
    controls: [
      ['Esc / Ctrl-[', 'return to normal mode'],
      [':w ↵', 'save current work'],
      [':wq ↵', 'save & extract when ready'],
      [':e! ↵', 'restart'],
      [':hint ↵', 'next hint'],
      [':toolkit ↵', 'open learned commands'],
    ],
    ...data,
    objectives: [
      ...(data.objectives || []),
      {
        id: 'document',
        text: target === undefined ? 'Keep the document intact.' : data.targetDescription,
        check: (s) => s.buf(name).text === (target ?? text),
      },
    ],
  };
}

export function used(id, text, command) {
  return { id, text, check: (s) => s.used(command) > 0 };
}

export function visit(id, text, line, column) {
  return {
    id,
    text,
    sticky: true,
    check: (s) =>
      s.cursor().line === line && (column === undefined || s.cursor().column === column),
  };
}
