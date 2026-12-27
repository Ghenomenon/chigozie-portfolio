import {useEffect, useState} from 'react';

const DARK = '(prefers-color-scheme: dark)';
const saved = () => {
  try {
    return localStorage.getItem('theme');
  } catch {
    return null;
  }
};
const current = () => saved() || (matchMedia(DARK).matches ? 'dark' : 'light');

// Shares the visitor's light or dark choice with the other pages (assets/site.js).
export function useSiteTheme() {
  const [mode, setMode] = useState(current);
  useEffect(() => {
    const media = matchMedia(DARK);
    const update = () => setMode(current());
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const choose = next => {
    try {
      localStorage.setItem('theme', next);
    } catch {
      // The choice still applies to this page.
    }
    setMode(next);
  };
  return [mode, choose];
}
