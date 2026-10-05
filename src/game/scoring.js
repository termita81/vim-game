export const RANKS = ['Ghost', 'Shadow', 'Contractor', 'Intern', 'Cautionary Tale'];

/** Rate accumulated points, including discrete failure events. */
export function runRank(cost, par, type = 'briefing', failures = 0) {
  const index =
    cost <= par ? 0 : cost <= par * 2 ? 1 : cost <= par * 3 ? 2 : cost <= par * 4 ? 3 : 4;
  return Math.min(type === 'briefing' ? 3 : 4, index + (type === 'briefing' ? 0 : failures));
}

/** Career ratings use only the best completed scored runs. */
export function careerRank(levels, progress) {
  const completed = levels.filter(
    (level) => level.type !== 'briefing' && progress[level.id]?.completed,
  );
  const average =
    completed.reduce((sum, level) => sum + 4 - progress[level.id].bestRank, 0) / completed.length;
  return completed.length < 3
    ? 'Intern'
    : average >= 3.5
      ? 'Ghost'
      : average >= 2.75
        ? 'Shadow'
        : average >= 1.75
          ? 'Contractor'
          : 'Intern';
}

/** Track consecutive physical motions; counts and other commands break the streak. */
export function motionPenalty(previous, key, mode, config) {
  if (!config || mode !== 'normal' || !config.keys.includes(key))
    return { key: null, count: 0, penalty: 0 };
  const count = previous?.key === key ? previous.count + 1 : 1;
  return { key, count, penalty: count > config.threshold ? config.penalty : 0 };
}
