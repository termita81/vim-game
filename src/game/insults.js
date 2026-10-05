import { pools, templates, incompatible } from '../content/insults/pools.js';

const within = (entry, tier) => tier >= entry.tiers[0] && tier <= entry.tiers[1];
const pick = (items, random) => {
  const total = items.reduce((sum, item) => sum + (item.weight ?? 1), 0);
  let draw = random() * total;
  for (const item of items) {
    draw -= item.weight ?? 1;
    if (draw < 0) return item;
  }
  return items.at(-1);
};

/** Compose constrained, contextual feedback with persisted recent combinations. */
export function composeInsult({
  tier = 1,
  context = 'any',
  kind = 'fail',
  history = [],
  values = {},
  random = Math.random,
  failures = 0,
} = {}) {
  tier = Math.max(1, Math.min(4, tier));
  const candidates = templates.filter((item) => item.kind === kind && within(item, tier));
  const specific = candidates.filter((item) => item.context === context && context !== 'any');
  const generic = candidates.filter((item) => item.context === 'any');
  for (let attempt = 0; attempt < 200; attempt++) {
    const template = pick(specific.length && random() < 0.7 ? specific : generic, random);
    if (!template) break;
    const chosen = {};
    const slots = [...template.text.matchAll(/\{([a-z]+)(?:\.[a-z]+)?\}/gi)].map((match) =>
      match[1].toLowerCase(),
    );
    for (const slot of new Set(slots)) {
      if (!pools[slot]) continue;
      const filter = template.slots?.[slot] || {};
      const entries = pools[slot].filter(
        (entry) =>
          within(entry, tier) &&
          (filter.needs || []).every((tag) => entry.tags.includes(tag)) &&
          !(filter.forbids || []).some((tag) => entry.tags.includes(tag)),
      );
      if (entries.length) chosen[slot] = pick(entries, random);
    }
    if (slots.some((slot) => pools[slot] && !chosen[slot])) continue;
    const tags = Object.values(chosen).flatMap((entry) => entry.tags);
    if (incompatible.some(([a, b]) => tags.includes(a) && tags.includes(b))) continue;
    const id = [template.id, ...Object.values(chosen).map((entry) => entry.id)].join('|');
    if (history.slice(-15).includes(id)) continue;
    // Reused templates/entries are less likely while preserving a bounded fallback.
    const recent = history.slice(-30).join('|').split('|');
    if (attempt < 20 && random() < 0.7 && id.split('|').some((part) => recent.includes(part)))
      continue;
    let text = template.text.replace(/\{([a-z]+)(?:\.([a-z]+))?\}/gi, (_, slot, article) => {
      const entry = chosen[slot.toLowerCase()];
      let value = entry
        ? `${article === 'the' ? 'the ' : article === 'a' && entry.art ? `${entry.art} ` : ''}${entry.text}`
        : String(values[slot.toLowerCase()] ?? 0);
      if (slot[0] !== slot[0].toLowerCase()) value = value[0].toUpperCase() + value.slice(1);
      return value;
    });
    if (failures >= 5) text += ' Use :hint, or :skip to return later.';
    else if (failures >= 3) text += ' Use :hint for a shorter route.';
    return { text, id, history: [...history, id].slice(-30) };
  }
  return {
    text: 'The paperwork needs another pass. Use :hint if you need a route.',
    id: 'fallback',
    history: [...history, 'fallback'].slice(-30),
  };
}
