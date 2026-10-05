export default {
  id: 'core',
  title: 'Ghost Protocol',
  acts: [0],
  toolkit: ['hjkl', 'Esc'],
  levels: [
    { id: '0.1', title: 'Day One', act: 0, type: 'briefing', load: () => import('./act0/0.1.js') },
    {
      id: '0.2',
      title: 'Typing Is for Amateurs',
      act: 0,
      type: 'briefing',
      load: () => import('./act0/0.2.js'),
    },
    {
      id: '0.3',
      title: 'Sign Here',
      act: 0,
      type: 'briefing',
      load: () => import('./act0/0.3.js'),
    },
  ],
};
