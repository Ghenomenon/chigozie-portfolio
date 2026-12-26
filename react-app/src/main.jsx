import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
// Keep this first: the theme's CSS must load after the core styles.
import './styles.css';
import {Theme} from '@astryxdesign/core/theme';
import {VStack} from '@astryxdesign/core/VStack';
import {themes, defaultThemeSlug} from '../../astryx-themes.js';
import {Sample} from './Sample.jsx';

const theme = themes[defaultThemeSlug];

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Theme theme={theme}>
      <VStack as="main" padding={8} maxWidth={640}>
        <Sample themeName="Neutral" />
      </VStack>
    </Theme>
  </StrictMode>,
);
