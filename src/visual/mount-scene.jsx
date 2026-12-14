import React from 'react';
import { createRoot } from 'react-dom/client';
import TalantScene from './TalantScene.jsx';

export function mountScene(target, signal) {
  const root = createRoot(target);
  root.render(<TalantScene />);
  signal.addEventListener('abort', () => root.unmount(), { once: true });
}
