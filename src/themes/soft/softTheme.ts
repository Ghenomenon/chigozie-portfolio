import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

// Panels share the page color. Paired light and dark shadows make them look
// raised, and inset shadows make them look pressed in.
const shade = 'light-dark(#c3c5cd, #14161a)';
const shine = 'light-dark(#ffffff, #333842)';
const raised = `6px 6px 16px ${shade}, -6px -6px 16px ${shine}`;
const lifted = `3px 3px 8px ${shade}, -3px -3px 8px ${shine}`;
const pressed = `inset 2px 2px 5px ${shade}, inset -2px -2px 5px ${shine}`;

export const softTheme = defineTheme({
  name: 'soft',
  extends: neutralTheme,
  typography: {
    body: {family: 'Hanken Grotesk', fallbacks: 'system-ui, sans-serif'},
    heading: {family: 'Hanken Grotesk', fallbacks: 'system-ui, sans-serif'},
  },
  tokens: {
    '--color-accent': ['#2560c4', '#7aabff'],
    '--color-text-accent': ['#1f55b0', '#8cb6ff'],
    '--color-icon-accent': ['#2560c4', '#7aabff'],
    '--color-accent-muted': ['#2560c41a', '#7aabff26'],
    '--color-on-accent': ['#ffffff', '#10131a'],
    '--color-background-body': ['#e6e7eb', '#23262d'],
    '--color-background-surface': ['#e6e7eb', '#23262d'],
    '--color-background-card': ['#e6e7eb', '#23262d'],
    '--color-background-popover': ['#eeeff2', '#2b2f37'],
    '--color-background-muted': ['#e0e1e6', '#1f2228'],
    '--color-text-primary': ['#191b21', '#eef0f4'],
    '--color-text-secondary': ['#555a66', '#a9afbb'],
    '--color-border': ['#d3d5dc', '#363b45'],
    '--color-track': ['#d6d8de', '#363b45'],
    '--color-data-categorical-blue': ['#2b6cd4', '#4a8af0'],
    '--color-data-categorical-orange': ['#d18a1f', '#c98a2c'],
    '--color-data-categorical-teal': ['#008577', '#1fa598'],
    '--color-data-categorical-purple': ['#7a52c7', '#9a7be6'],
    '--color-data-categorical-green': ['#3f8230', '#55a63f'],
    '--color-data-categorical-pink': ['#c2458b', '#d95f9f'],
  },
  components: {
    card: {
      base: {borderColor: 'transparent', borderRadius: '20px'},
      'variant:default': {boxShadow: raised},
      'variant:muted': {boxShadow: pressed, borderRadius: '12px'},
    },
    button: {
      base: {borderRadius: '12px'},
      'variant:secondary': {
        backgroundColor: 'var(--color-background-card)',
        boxShadow: lifted,
      },
      'variant:primary': {boxShadow: lifted},
    },
    selector: {
      base: {
        backgroundColor: 'var(--color-background-card)',
        borderColor: 'transparent',
        borderRadius: '12px',
        boxShadow: lifted,
      },
    },
    'text-input': {
      base: {
        backgroundColor: 'var(--color-background-muted)',
        borderColor: 'transparent',
        borderRadius: '12px',
        boxShadow: pressed,
      },
    },
    badge: {
      base: {borderRadius: '999px', boxShadow: lifted},
      'variant:neutral': {backgroundColor: 'var(--color-background-card)'},
      'variant:success': {
        backgroundColor: 'var(--color-background-card)',
        color: 'light-dark(#1b6b2c, #7fd38c)',
      },
      'variant:error': {
        backgroundColor: 'var(--color-background-card)',
        color: 'light-dark(#b3261e, #ff9d94)',
      },
    },
    'app-shell-sidenav': {base: {overflow: 'visible', padding: '16px 20px 24px 16px'}},
    'side-nav': {
      base: {borderRadius: '24px', boxShadow: raised},
      'mode:topbar': {borderRadius: '0', boxShadow: 'none'},
    },
    'side-nav-item': {
      base: {borderRadius: '12px'},
      selected: {
        backgroundColor: 'var(--color-background-card)',
        boxShadow: `${lifted}, inset 3px 0 0 var(--color-accent)`,
      },
    },
  },
});
