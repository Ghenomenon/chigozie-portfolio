import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
// Keep this first: the theme's CSS must load after the core styles.
import './styles.css';
import {Theme} from '@astryxdesign/core/theme';
import {themes, defaultThemeSlug} from '../../astryx-themes.js';
import {Dashboard} from './Dashboard.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Theme theme={themes[defaultThemeSlug]}>
      <Dashboard />
    </Theme>
  </StrictMode>,
);
