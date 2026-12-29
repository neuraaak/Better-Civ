import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, type EffectScope } from 'vue';
import { useTouchDrag } from '@/composables/useTouchDrag';
import { swipe, touch } from '../touch';

describe('useTouchDrag', () => {
    let scope: EffectScope;
    let element: HTMLElement;
    const onMove = vi.fn();
    const onEnd = vi.fn();
    let allowed = { x: true, down: true };

    beforeEach(() => {
        vi.useFakeTimers();
        vi.clearAllMocks();
        allowed = { x: true, down: true };
        window.innerWidth = 400;
        element = document.createElement('div');
        scope = effectScope();
        scope.run(() => useTouchDrag(element, { allow: () => allowed, onMove, onEnd }));
    });
    afterEach(() => {
        scope.stop();
        vi.useRealTimers();
        window.innerWidth = 1024;
    });

    /** `committed` of the last gesture. */
    const committed = () => onEnd.mock.lastCall?.[1];

    it('commits a slow sideways drag past 28 % of the width only', () => {
        swipe(element, [300, 200], [200, 200], 1000);
        expect(committed()).toBe(false);
        swipe(element, [300, 200], [180, 200], 1000);
        expect(committed()).toBe(true);
    });

    it('commits a slow pull down past 120 px only', () => {
        swipe(element, [200, 100], [200, 210], 1000);
        expect(committed()).toBe(false);
        swipe(element, [200, 100], [200, 230], 1000);
        expect(committed()).toBe(true);
    });

    it('commits a short but quick flick, unless the finger rested before lifting', () => {
        swipe(element, [200, 200], [150, 200], 50);
        expect(committed()).toBe(true);

        touch(element, 'touchstart', [200, 200]);
        vi.advanceTimersByTime(50);
        touch(element, 'touchmove', [150, 200]);
        vi.advanceTimersByTime(200);
        touch(element, 'touchend');
        expect(committed()).toBe(false);
    });

    it('leaves the screen edges to the phone', () => {
        swipe(element, [10, 200], [300, 200]);
        swipe(element, [390, 200], [100, 200]);
        expect(onMove).not.toHaveBeenCalled();
    });

    it('leaves a scroll alone', () => {
        touch(element, 'touchstart', [200, 300]);
        expect(touch(element, 'touchmove', [200, 200]).defaultPrevented).toBe(false);
        // The direction is settled for the whole touch
        expect(touch(element, 'touchmove', [50, 200]).defaultPrevented).toBe(false);
        allowed = { x: true, down: false };
        swipe(element, [200, 100], [200, 300]);
        expect(onMove).not.toHaveBeenCalled();
    });

    it('springs back when a second finger lands or the system takes the touch', () => {
        touch(element, 'touchstart', [300, 200]);
        touch(element, 'touchmove', [100, 200]);
        touch(element, 'touchstart', [100, 200], [200, 200]);
        expect(committed()).toBe(false);

        touch(element, 'touchstart', [300, 200]);
        touch(element, 'touchmove', [100, 200]);
        touch(element, 'touchcancel');
        expect(onEnd).toHaveBeenCalledTimes(2);
        expect(committed()).toBe(false);
    });
});
