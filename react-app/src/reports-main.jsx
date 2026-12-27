import {StrictMode, useState} from 'react';
import {createRoot} from 'react-dom/client';
// Keep this first: the theme's CSS must load after the core styles.
import './styles.css';
import {Theme} from '@astryxdesign/core/theme';
import {themes} from '../../astryx-themes.js';
import {Reports} from './Reports.jsx';

function App() {
  const [mode, setMode] = useState('light');
  return (
    <Theme theme={themes.soft} mode={mode}>
      <Reports mode={mode} onModeChange={setMode} />
    </Theme>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
