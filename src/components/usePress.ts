import { useEffect, useState } from 'react';

/** Je li element upravo pritisnut: pritisak se vidi i pri kratkom dodiru (barem 140 ms). */
export function usePress() {
  const [pressed, setPressed] = useState(false);
  const [downAt, setDownAt] = useState(0);
  useEffect(() => {
    if (pressed || !downAt) return;
    const id = setTimeout(() => setDownAt(0), Math.max(0, 140 - (Date.now() - downAt)));
    return () => clearTimeout(id);
  }, [pressed, downAt]);
  return {
    down: pressed || downAt > 0,
    onPressIn: () => {
      setPressed(true);
      setDownAt(Date.now());
    },
    onPressOut: () => setPressed(false)
  };
}
