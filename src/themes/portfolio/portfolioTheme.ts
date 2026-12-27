import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

// The live site's colors and type (assets/theme.css) on top of Neutral.
// Hex values match the site's oklch values.
export const portfolioTheme = defineTheme({
  name: 'portfolio',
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
    '--color-background-body': ['#e9edf1', '#091017'],
    '--color-background-surface': ['#f9fbfd', '#141b24'],
    '--color-background-card': ['#f9fbfd', '#141b24'],
    '--color-background-popover': ['#f9fbfd', '#141b24'],
    '--color-background-muted': ['#dae0e6', '#212a33'],
    '--color-text-primary': ['#07121e', '#ebeff2'],
    '--color-text-secondary': ['#4a545d', '#a0a9b1'],
    '--color-border': ['#c4cbd2', '#353e47'],
    '--color-track': ['#dae0e6', '#212a33'],
  },
});
