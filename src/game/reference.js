/** Tokenize the supported Vim notation without confusing text with special keys. */
export function referenceKeys(solution) {
  return solution.match(/<[^>]+>|[^]/gu) || [];
}
