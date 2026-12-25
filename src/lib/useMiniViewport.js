import { useEffect, useState } from 'react';
import { telegram } from './telegram';

const sides = ['top', 'right', 'bottom', 'left'];
const events = ['viewportChanged', 'safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged'];
const px = value => Math.max(0, Number(value) || 0) + 'px';

function isEditing() {
  const field = document.activeElement;
  return Boolean(field?.matches('textarea, [contenteditable="true"], input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"])'));
}

export function useMiniViewport(inTelegram) {
  const [viewport, setViewport] = useState({ style: {}, editing: false });

  useEffect(() => {
    if (!inTelegram) return;
    let frame = 0;
    const visual = window.visualViewport;

    function update() {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const style = {};
        for (const side of sides) {
          style['--mini-tg-safe-' + side] = px(telegram.safeAreaInset?.[side]);
          style['--mini-tg-content-' + side] = px(telegram.contentSafeAreaInset?.[side]);
        }
        if (telegram.viewportStableHeight > 0) {
          style['--mini-stable-height'] = px(telegram.viewportStableHeight);
        }
        const visibleHeight = visual?.height || window.innerHeight;
        const reference = Math.max(telegram.viewportStableHeight || 0, window.innerHeight);
        const keyboard = (visual?.scale ?? 1) < 1.03 && reference - visibleHeight > 120;
        setViewport({ style, editing: isEditing() || keyboard });
      });
    }

    telegram.ready?.();
    telegram.expand?.();
    telegram.setHeaderColor?.('#fbf7f0');
    telegram.setBackgroundColor?.('#fbf7f0');
    update();
    for (const event of events) telegram.onEvent?.(event, update);
    visual?.addEventListener('resize', update);
    window.addEventListener('resize', update);
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', update);

    return () => {
      window.cancelAnimationFrame(frame);
      for (const event of events) telegram.offEvent?.(event, update);
      visual?.removeEventListener('resize', update);
      window.removeEventListener('resize', update);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', update);
    };
  }, [inTelegram]);

  return viewport;
}
