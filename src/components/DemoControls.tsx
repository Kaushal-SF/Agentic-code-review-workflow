import { useState } from 'react';
import { demoConfig } from '../mocks/demoConfig';

type Key = keyof typeof demoConfig;

const LABELS: Record<Key, string> = {
  failAll: 'All requests fail (500)',
  failDeletes: 'Deletes and archives fail (500)',
  realisticLatency: 'Realistic latency',
};

/** Presenter-only panel to make the fake API misbehave during the demo. */
export function DemoControls() {
  const [, rerender] = useState(0);

  const toggle = (key: Key) => {
    demoConfig[key] = !demoConfig[key];
    rerender((n) => n + 1);
  };

  return (
    <aside className="demo-controls">
      <strong>Demo controls (fake API)</strong>
      {(Object.keys(LABELS) as Key[]).map((key) => (
        <label key={key}>
          <input type="checkbox" checked={demoConfig[key]} onChange={() => toggle(key)} />
          {LABELS[key]}
        </label>
      ))}
    </aside>
  );
}
