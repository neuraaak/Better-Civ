import { vi } from 'vitest';

type Point = [x: number, y: number];

/** jsdom has no `Touch`: a plain event carrying the fields the gestures read. */
export function touch(element: Element, type: string, ...points: Point[]) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    const touches = points.map(([clientX, clientY]) => ({ clientX, clientY }));
    Object.defineProperty(event, 'touches', { value: touches });
    element.dispatchEvent(event);
    return event;
}

/** One finger from `from` to `to`; `duration` (ms) needs fake timers. */
export function swipe(element: Element, from: Point, to: Point, duration = 0) {
    touch(element, 'touchstart', from);
    if (duration) vi.advanceTimersByTime(duration);
    touch(element, 'touchmove', to);
    touch(element, 'touchend');
}
