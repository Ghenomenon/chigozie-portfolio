import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Theme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {VStack} from '@astryxdesign/core/VStack';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Theme theme={neutralTheme}>
      <VStack as="main" gap={4} padding={8} hAlign="start">
        <Heading level={1}>Astryx is running</Heading>
        <Button label="Hello" />
      </VStack>
    </Theme>
  </StrictMode>,
);
