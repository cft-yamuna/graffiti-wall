import { useCallback } from 'react';

export default function useHitTest() {
  const hitTest = useCallback((cursor, elementRefs) => {
    if (!cursor) return -1;

    for (let i = 0; i < elementRefs.length; i++) {
      const el = elementRefs[i]?.current;
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        cursor.x >= rect.left &&
        cursor.x <= rect.right &&
        cursor.y >= rect.top &&
        cursor.y <= rect.bottom
      ) {
        return i;
      }
    }
    return -1;
  }, []);

  return hitTest;
}
