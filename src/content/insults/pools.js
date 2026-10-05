export const pools = {
  quality: ['more decisive', 'positively athletic', 'dangerously efficient', 'ready for lunch'].map(
    (text, i) => ({ id: `quality-${i}`, text, art: '', tags: [], tiers: [1, 4] }),
  ),
  ability: [
    'pressed fewer keys',
    'taken a shorter route',
    'finished before lunch',
    'filed less paperwork',
  ].map((text, i) => ({ id: `ability-${i}`, text, art: '', tags: [], tiers: [1, 4] })),
  person: ['Gary from HR', 'your predecessor', 'Brenda from Facilities', 'the night guard'].map(
    (text, i) => ({ id: `person-${i}`, text, art: '', tags: ['person'], tiers: [1, 4] }),
  ),
  object: [
    ['stapler', 'stapler', 'office'],
    ['lanyard', 'lanyard', 'office'],
    ['fern', 'office fern', 'plant'],
    ['plant', 'houseplant', 'plant'],
    ['chair', 'swivel chair', 'furniture'],
    ['cabinet', 'filing cabinet', 'furniture'],
    ['duck', 'rubber duck', 'office'],
    ['toaster', 'toaster', 'office'],
    ['tortoise', 'sleepy tortoise', 'animal'],
    ['screen', 'screensaver', 'office'],
  ].map(([id, text, tag]) => ({ id, text, art: 'a', tags: [tag], tiers: [1, 4] })),
  dept: ['HR', 'Legal', 'Facilities', 'Accounts Payable', 'Compliance', 'IT Support'].map(
    (text, i) => ({ id: `dept-${i}`, text, art: '', tags: [], tiers: [1, 4] }),
  ),
  doc: [
    'incident report',
    'laminated memo',
    'cautionary poster',
    'footnote',
    'training slide',
    'audit appendix',
  ].map((text, i) => ({
    id: `doc-${i}`,
    text,
    art: /^[aeiou]/i.test(text) ? 'an' : 'a',
    tags: [],
    tiers: [1, 4],
  })),
  fate: [
    { id: 'plant', text: 'has been reassigned as a plant', tags: ['becomes-plant'], tiers: [3, 4] },
    {
      id: 'closet',
      text: 'has been promoted to a closet',
      tags: ['becomes-furniture'],
      tiers: [3, 4],
    },
  ],
};
export const incompatible = [
  ['plant', 'becomes-plant'],
  ['furniture', 'becomes-furniture'],
];
export const templates = [
  {
    id: 'comparison',
    kind: 'fail',
    tiers: [1, 4],
    context: 'any',
    weight: 1,
    text: 'Next to those {keys} keystrokes, {object.the} looks {quality}.',
    slots: { object: { forbids: ['person'] } },
  },
  {
    id: 'route',
    kind: 'fail',
    tiers: [2, 4],
    context: 'any',
    weight: 1,
    text: '{Person} could have {ability}. {dept} has requested a demonstration.',
  },
  {
    id: 'filing',
    kind: 'fail',
    tiers: [1, 4],
    context: 'any',
    text: '{dept} requested {doc.a} about those {keys} keystrokes.',
  },
  {
    id: 'pace',
    kind: 'fail',
    tiers: [1, 4],
    context: 'any',
    text: '{Object.the} finished its paperwork before this run. {dept} is investigating.',
  },
  {
    id: 'promotion',
    kind: 'fail',
    tiers: [3, 4],
    context: 'any',
    text: 'After reviewing this run, {object.the} {fate}. {dept} calls it restructuring.',
  },
  {
    id: 'spam',
    kind: 'fail',
    tiers: [1, 4],
    context: 'spam_motion',
    text: '{dept} counted {keys} keys. {Object.the} has requested a shorter route.',
  },
  {
    id: 'praise',
    kind: 'praise',
    tiers: [1, 4],
    context: 'any',
    text: '{dept} approved that extraction. {Object.the} has been asked to take notes.',
  },
  {
    id: 'hint',
    kind: 'hint',
    tiers: [1, 4],
    context: 'any',
    text: '{dept} has authorised :hint. {Object.the} will keep this off the record.',
  },
];
