import { composeInsult } from '../src/game/insults.js';
import { pools, templates, incompatible } from '../src/content/insults/pools.js';
let history = [];
document.getElementById('data').textContent = JSON.stringify(
  { pools, templates, incompatible },
  null,
  2,
);
function generate() {
  const list = document.getElementById('samples');
  list.replaceChildren();
  let fallbacks = 0;
  const tier = Number(document.getElementById('tier').value);
  const emptySlots = templates
    .filter((template) => tier >= template.tiers[0] && tier <= template.tiers[1])
    .flatMap((template) =>
      [...template.text.matchAll(/\{([a-z]+)(?:\.[a-z]+)?\}/gi)]
        .map((match) => match[1].toLowerCase())
        .filter((slot) => {
          if (!pools[slot]) return false;
          const filter = template.slots?.[slot] || {};
          return !pools[slot].some(
            (entry) =>
              tier >= entry.tiers[0] &&
              tier <= entry.tiers[1] &&
              (filter.needs || []).every((tag) => entry.tags.includes(tag)) &&
              !(filter.forbids || []).some((tag) => entry.tags.includes(tag)),
          );
        })
        .map((slot) => `${template.id}: ${slot}`),
    );
  for (let index = 0; index < 100; index++) {
    const result = composeInsult({
      tier: Number(document.getElementById('tier').value),
      context: document.getElementById('context').value,
      kind: document.getElementById('kind').value,
      history,
      values: { keys: 47, par: 18 },
    });
    history = result.history;
    if (result.id === 'fallback') fallbacks++;
    const row = document.getElementById('sample-template').content.cloneNode(true);
    row.querySelector('li').textContent = result.text;
    list.append(row);
  }
  document.getElementById('diagnostics').textContent =
    `${fallbacks} fallback draws. Empty candidate slots: ${emptySlots.length ? emptySlots.join(', ') : 'none'}.`;
}
document.getElementById('generate').addEventListener('click', generate);
generate();
