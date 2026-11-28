/** Key rules fire once per crossed interval, even when snapshots coalesce input. */
export function dueKeyRules(rules, previous, current, fired = {}) {
  return (rules || []).filter((rule) => {
    const interval = rule.on?.every?.keys;
    return (
      Number.isInteger(interval) &&
      interval > 0 &&
      Math.floor(current / interval) > Math.floor(previous / interval) &&
      !(rule.once && fired[rule.id])
    );
  });
}
