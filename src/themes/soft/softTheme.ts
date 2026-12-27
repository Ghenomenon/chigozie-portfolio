import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

// The live site's page and text colors, with colorful charts. Panels share the
// page color. Paired light and dark shadows make them look
// raised, and inset shadows make them look pressed in.
const shade = 'light-dark(#c3cad3, #03060a)';
const shine = 'light-dark(#ffffff, #1f2a36)';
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
    '--color-accent': ['#9e075d', '#f075aa'],
    '--color-text-accent': ['#9e075d', '#f075aa'],
    '--color-icon-accent': ['#9e075d', '#f075aa'],
    '--color-accent-muted': ['#9e075d14', '#f075aa24'],
    '--color-on-accent': ['#fbf7f8', '#091017'],
    '--color-background-body': ['#e9edf1', '#111922'],
    '--color-background-surface': ['#e9edf1', '#111922'],
    '--color-background-card': ['#e9edf1', '#111922'],
    '--color-background-popover': ['#f9fbfd', '#1b2530'],
    '--color-background-muted': ['#e2e7ec', '#0d141b'],
    '--color-text-primary': ['#07121e', '#ebeff2'],
    '--color-text-secondary': ['#4a545d', '#a0a9b1'],
    '--color-border': ['#d0d7de', '#2b3641'],
    '--color-track': ['#d5dbe2', '#2b3641'],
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
    'top-nav-item': {
      selected: {
        backgroundColor: 'transparent',
        textDecoration: 'underline',
        textDecorationColor: 'var(--color-accent)',
        textDecorationThickness: '2px',
        textUnderlineOffset: '6px',
      },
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
