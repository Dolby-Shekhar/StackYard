import type { PointerEvent } from 'react';

const set = (el: HTMLElement, x: number, y: number): void => {
  el.style.setProperty('--rx', `${-y * 10}deg`);
  el.style.setProperty('--ry', `${x * 12}deg`);
  el.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
  el.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
};

/** Spread onto an element with the `tilt` class. Mouse only, so touch scrolling is unaffected. */
export const tilt = {
  onPointerMove(e: PointerEvent<HTMLElement>): void {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    set(e.currentTarget, (e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
  },
  onPointerLeave(e: PointerEvent<HTMLElement>): void {
    set(e.currentTarget, 0, 0);
  },
};
