import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Theme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';
import {Button} from '@astryxdesign/core/Button';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Theme theme={neutralTheme}>
      <main style={{padding: 32}}>
        <h1>Astryx is running</h1>
        <Button label="Hello" />
      </main>
    </Theme>
  </StrictMode>,
);
