import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { assetUrl } from './lib/brand';
import './styles/global.css';

/** Cairo is loaded once, before the first paint, so Arabic metrics are the ones we measure. */
async function loadUiFont(): Promise<void> {
  try {
    const face = new FontFace('Cairo', `url(${assetUrl('fonts/cairo.woff2')})`, {
      weight: '200 1000',
    });
    await face.load();
    document.fonts.add(face);
  } catch {
    // A missing font is a fallback, not a crash: the system Arabic font still renders.
  }
}

void loadUiFont().finally(() => {
  const root = document.getElementById('root');
  if (!root) return;
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
