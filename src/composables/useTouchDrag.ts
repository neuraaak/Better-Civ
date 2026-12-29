import { useEventListener } from '@vueuse/core';
import type { MaybeRefOrGetter } from 'vue';

// TYPES
// ##############
/** Sideways, or down: the two directions a sheet follows. */
export type DragAxis = 'x' | 'y';

export interface TouchDrag {
    axis: DragAxis;
    /** Distance from the first touch, in px. */
    dx: number;
    dy: number;
}

export interface TouchDragOptions {
    /** Directions allowed for a touch that starts on `event.target`. */
    allow: (event: TouchEvent) => { x?: boolean; down?: boolean };
    onMove: (drag: TouchDrag) => void;
    /** `committed` tells a real gesture from a move that has to spring back. */
    onEnd: (drag: TouchDrag, committed: boolean) => void;
}

// CONSTANTS
// ##############
/** Move (px) before the direction of the gesture is settled. */
const SLOP = 8;
/** Screen edges (px) left to the back gesture of the phone. */
const EDGE = 20;
/** Share of the width a sideways drag has to cover. */
const SIDE_RATIO = 0.28;
/** Distance (px) a downward drag has to cover. */
const DOWN_DISTANCE = 120;
/** Speeds (px/ms) that commit a gesture whatever its distance. */
const SIDE_SPEED = 0.4;
const DOWN_SPEED = 0.5;
/** A finger still for this long (ms) before it lifts has no speed left. */
const REST = 90;
const SAMPLES = 6;

// FUNCTIONS
// ##############
/**
 * Follows one finger dragging `target` sideways or down. The gesture takes over from
 * the native scroll only once its direction is allowed, and never from a screen edge.
 */
export function useTouchDrag(
    target: MaybeRefOrGetter<HTMLElement | null | undefined>,
    { allow, onMove, onEnd }: TouchDragOptions
) {
    interface Sample {
        time: number;
        x: number;
        y: number;
    }
    let samples: Sample[] = [];
    let origin: Sample | null = null;
    let allowed: { x?: boolean; down?: boolean } = {};
    let drag: TouchDrag | null = null;

    function release(committed: boolean) {
        const current = drag;
        origin = null;
        drag = null;
        if (current) onEnd(current, committed);
    }

    function isCommitted({ axis, dx, dy }: TouchDrag): boolean {
        const first = samples[0];
        const last = samples[samples.length - 1];
        const elapsed = Math.max(1, last.time - first.time);
        const resting = performance.now() - last.time > REST;
        if (axis === 'y') {
            const speed = resting ? 0 : (last.y - first.y) / elapsed;
            return dy > DOWN_DISTANCE || (dy > 0 && speed > DOWN_SPEED);
        }
        const speed = resting ? 0 : (last.x - first.x) / elapsed;
        return (
            Math.abs(dx) > window.innerWidth * SIDE_RATIO ||
            (Math.abs(speed) > SIDE_SPEED && Math.sign(speed) === Math.sign(dx))
        );
    }

    function onStart(event: TouchEvent) {
        if (event.touches.length > 1) {
            // A second finger is a zoom, not a drag
            release(false);
            return;
        }
        const { clientX: x, clientY: y } = event.touches[0];
        origin = { time: performance.now(), x, y };
        samples = [origin];
        allowed = allow(event);
        if (x < EDGE || x > window.innerWidth - EDGE) allowed = { ...allowed, x: false };
    }

    function onTouchMove(event: TouchEvent) {
        if (!origin) return;
        const { clientX: x, clientY: y } = event.touches[0];
        samples = [...samples, { time: performance.now(), x, y }].slice(-SAMPLES);
        const dx = x - origin.x;
        const dy = y - origin.y;

        if (!drag) {
            const sideways = Math.abs(dx) > Math.abs(dy) * 1.2;
            const down = dy > 0 && dy > Math.abs(dx);
            // iOS cannot take a scroll back once it has started: hold it from the first move
            if (allowed.down && down && event.cancelable) event.preventDefault();
            if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP) return;
            if (sideways && allowed.x) drag = { axis: 'x', dx, dy };
            else if (down && allowed.down) drag = { axis: 'y', dx, dy };
            else {
                origin = null;
                return;
            }
        }
        if (event.cancelable) event.preventDefault();
        drag = { axis: drag.axis, dx, dy };
        onMove(drag);
    }

    useEventListener(target, 'touchstart', onStart, { passive: true });
    useEventListener(target, 'touchmove', onTouchMove, { passive: false });
    useEventListener(target, 'touchend', () => release(drag !== null && isCommitted(drag)));
    useEventListener(target, 'touchcancel', () => release(false));
}
