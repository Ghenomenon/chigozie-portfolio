import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
// Keep this first: the theme's CSS must load after the core styles.
import './styles.css';
import {Theme} from '@astryxdesign/core/theme';
import {themes} from '../../astryx-themes.js';
import {StockExplorer} from './StockExplorer.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Theme theme={themes.portfolio}>
      <StockExplorer />
    </Theme>
  </StrictMode>,
);
