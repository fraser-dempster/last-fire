import { useLayoutEffect } from 'react';

/** Anything that hides this much of the page, in CSS pixels, is a keyboard and not a toolbar. */
const KEYBOARD = 120;

/** Keeps the game inside the part of the screen you can see. iPhones slide the keyboard over it. */
export function useVisibleScreen() {
  // Before the first paint, and before the scene measures itself.
  useLayoutEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const page = document.documentElement;
    const measure = () => {
      if (view.scale > 1.01) return; // Someone zooming in to read should see it get bigger.
      page.style.setProperty('--screen-top', `${view.offsetTop}px`);
      page.style.setProperty('--screen-height', `${view.height}px`);
      page.classList.toggle('keyboard', page.clientHeight - view.height > KEYBOARD);
    };
    measure();
    view.addEventListener('resize', measure);
    view.addEventListener('scroll', measure);
    return () => {
      view.removeEventListener('resize', measure);
      view.removeEventListener('scroll', measure);
    };
  }, []);
}
