<template>
    <article ref="panel" class="civilization-panel" :style="palette">
        <div class="panel-bar">
            <button type="button" :title="ui.previous" :aria-label="ui.previous" @click="step(-1)">
                <PhIcon name="caret-left" />
            </button>
            <button type="button" :title="ui.next" :aria-label="ui.next" @click="step(1)">
                <PhIcon name="caret-right" />
            </button>
            <span v-if="position" class="panel-position">{{ position }}</span>
            <button
                class="panel-close"
                type="button"
                :title="ui.close"
                :aria-label="ui.close"
                @click="$emit('close')"
            >
                <PhIcon name="x" />
            </button>
            <div class="frieze bar-frieze" aria-hidden="true"></div>
        </div>

        <div class="panel-viewport">
            <div class="panel-track" :class="{ settling }" :style="trackStyle">
                <CivSheetComponent
                    v-for="page in pages"
                    :key="page.key"
                    :civ="page.civ"
                    class="panel-page"
                    :class="page.slot"
                    :inert="page.slot !== 'current'"
                />
            </div>
        </div>

        <footer class="panel-navigation">
            <button class="panel-previous" type="button" @click="step(-1)">
                <PhIcon name="arrow-left" />
                <span class="nav-text">
                    <small>{{ ui.previous }}</small>
                    <strong>{{ cleanName(previous_name) || displayName }}</strong>
                </span>
            </button>
            <button class="panel-next" type="button" @click="step(1)">
                <span class="nav-text">
                    <small>{{ ui.next }}</small>
                    <strong>{{ cleanName(next_name) || displayName }}</strong>
                </span>
                <PhIcon name="arrow-right" />
            </button>
        </footer>
    </article>
</template>

<script setup lang="ts">
    /**
     * Detail panel: control bar, the civilization, and its neighbours in the footer. On
     * phones the neighbours also wait on each side and follow the finger.
     */
    import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
    import { useTouchDrag } from '../../composables/useTouchDrag';
    import { useMessages } from '../../i18n/useMessages';
    import { useAppStore } from '../../stores/app';
    import type { Civilization } from '../../types';
    import { cleanName } from '../../utils/civName';
    import { hapticTick, settleDuration } from '../../utils/touch';
    import PhIcon from '../icons/PhIcon.vue';
    import CivSheetComponent from './CivSheetComponent.vue';
    import { tierBadge } from './tierDesign';

    const props = withDefaults(
        defineProps<{
            civ: Civilization;
            /** "III / XII" position of the civilization in the visible list. */
            position?: string;
            previous_name?: string;
            next_name?: string;
            /** Neighbours drawn beside the civilization, on touch layouts only. */
            previous_civ?: Civilization;
            next_civ?: Civilization;
        }>(),
        {
            position: '',
            previous_name: undefined,
            next_name: undefined,
            previous_civ: undefined,
            next_civ: undefined,
        }
    );

    const emit = defineEmits<{
        close: [];
        previous: [];
        next: [];
        /** Distance (px) the panel is pulled down by, 0 once released. */
        pull: [distance: number];
    }>();

    const store = useAppStore();
    const t = useMessages();
    const ui = computed(() => t.value.ui);
    const badge = computed(() => tierBadge(props.civ.tier_id, store.lang));
    const palette = computed(() => ({
        '--tier-frame': badge.value.frame,
        '--tier-label': badge.value.label,
        '--frieze-color': badge.value.line,
    }));
    const displayName = computed(() => cleanName(props.civ.name));

    // PAGES
    // ##############
    interface Page {
        key: string;
        slot: 'previous' | 'current' | 'next';
        civ: Civilization;
    }
    /** Keyed by civilization, so the page that slides in is the one that stays. */
    const pages = computed<Page[]>(() => {
        const { civ, previous_civ: previous, next_civ: next } = props;
        const list: Page[] = [{ key: `${civ.id}`, slot: 'current', civ }];
        // A list of one has no neighbour; in a list of two, the same one waits on both sides
        if (next && next.id !== civ.id) list.push({ key: `${next.id}`, slot: 'next', civ: next });
        if (previous && previous.id !== civ.id) {
            const key = previous.id === next?.id ? `${previous.id}-before` : `${previous.id}`;
            list.push({ key, slot: 'previous', civ: previous });
        }
        return list;
    });
    const hasNeighbours = computed(() => pages.value.length > 1);

    /** Sideways offset of the pages, as a CSS length. */
    const offset = ref('');
    const settling = ref(false);
    const trackStyle = computed(() =>
        offset.value ? { transform: `translateX(${offset.value})` } : undefined
    );
    let timer: ReturnType<typeof setTimeout> | undefined;

    /** Slides the pages to `to`, then runs `done`. */
    function settle(to: string, done?: () => void) {
        clearTimeout(timer);
        settling.value = true;
        offset.value = to;
        timer = setTimeout(() => {
            timer = undefined;
            settling.value = false;
            offset.value = '';
            done?.();
        }, settleDuration());
    }

    let stepping = false;
    function step(direction: 1 | -1) {
        const change = () => (direction > 0 ? emit('next') : emit('previous'));
        if (!hasNeighbours.value) {
            change();
            return;
        }
        if (stepping) return;
        stepping = true;
        hapticTick();
        settle(direction > 0 ? '-100%' : '100%', () => {
            stepping = false;
            change();
        });
    }

    // A neighbour always starts from its top, even one that was scrolled before
    watch(
        () => props.civ.id,
        () => {
            const beside = panel.value?.querySelectorAll('.panel-page:not(.current)');
            beside?.forEach(page => (page.scrollTop = 0));
        },
        { flush: 'post' }
    );

    // GESTURES
    // ##############
    const panel = ref<HTMLElement | null>(null);
    useTouchDrag(panel, {
        allow(event) {
            if (stepping) return {};
            const page = (event.target as Element).closest('.panel-scroll');
            return { x: true, down: !page || page.scrollTop <= 0 };
        },
        onMove({ axis, dx, dy }) {
            if (axis === 'y') {
                emit('pull', Math.max(0, dy));
                return;
            }
            clearTimeout(timer);
            settling.value = false;
            // Nothing on either side: the page resists
            offset.value = `${hasNeighbours.value ? dx : dx / 4}px`;
        },
        onEnd({ axis, dx }, committed) {
            if (axis === 'y') {
                emit('pull', 0);
                if (committed) emit('close');
                return;
            }
            if (committed) step(dx < 0 ? 1 : -1);
            if (!committed || !hasNeighbours.value) settle('0px');
        },
    });

    // The first card opened on a phone leans aside once, to show that it slides
    const HINT_STORAGE_KEY = 'better-civ:swipe-hint';
    let hintTimer: ReturnType<typeof setTimeout> | undefined;
    onMounted(() => {
        if (!hasNeighbours.value || !settleDuration()) return;
        try {
            if (localStorage.getItem(HINT_STORAGE_KEY)) return;
            localStorage.setItem(HINT_STORAGE_KEY, '1');
        } catch {
            // Storage blocked: without a memory of it, the hint would come back every time
            return;
        }
        hintTimer = setTimeout(() => {
            if (!offset.value && !settling.value && !stepping) settle('-34px', () => settle('0px'));
        }, 620);
    });
    onUnmounted(() => {
        clearTimeout(timer);
        clearTimeout(hintTimer);
    });
</script>

<style scoped>
    .civilization-panel {
        display: flex;
        flex-direction: column;
        height: 100%;
        color: var(--color-text);
    }

    /* — control bar — */
    .panel-bar {
        position: relative;
        display: flex;
        flex: none;
        align-items: center;
        gap: 6px;
        padding: max(12px, env(safe-area-inset-top)) 14px 12px;
    }
    .panel-bar button {
        display: flex;
        width: 34px;
        height: 34px;
        align-items: center;
        justify-content: center;
        padding: 0;
        border: 0;
        border-radius: var(--radius-md);
        color: var(--color-neutral-300);
        background: transparent;
        box-shadow: var(--shadow-sm);
        font-size: 15px;
        cursor: pointer;
    }
    .panel-bar button:hover {
        color: var(--color-accent-300);
        box-shadow: 0 0 0 1px var(--color-accent);
    }
    .panel-bar .panel-close {
        margin-left: auto;
    }
    .panel-position {
        margin-left: 6px;
        color: var(--color-neutral-400);
        font: 500 11px var(--font-mono);
        letter-spacing: 0.08em;
    }
    .bar-frieze {
        position: absolute;
        right: 14px;
        bottom: 0;
        left: 14px;
        opacity: 0.55;
    }
    .panel-viewport {
        flex: 1;
        min-height: 0;
        overflow: hidden;
    }
    .panel-track {
        position: relative;
        display: flex;
        height: 100%;
    }
    .panel-track.settling {
        transition: transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .panel-page.previous,
    .panel-page.next {
        position: absolute;
        inset: 0;
    }
    .panel-page.previous {
        transform: translateX(-100%);
    }
    .panel-page.next {
        transform: translateX(100%);
        box-shadow: -1px 0 0 var(--color-neutral-800);
    }

    /* — pinned footer — */
    .panel-navigation {
        display: grid;
        flex: none;
        grid-template-columns: 1fr 1fr;
        box-shadow: 0 -1px 0 var(--color-neutral-800);
    }
    .panel-navigation button {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
        padding: 14px 24px calc(14px + env(safe-area-inset-bottom));
        border: 0;
        color: var(--color-text);
        background: transparent;
        font: inherit;
        text-align: left;
        cursor: pointer;
    }
    .panel-navigation button:hover {
        background: color-mix(in srgb, var(--color-text) 5%, transparent);
    }
    .panel-navigation .ph {
        font-size: 16px;
        color: var(--color-neutral-500);
    }
    .nav-text {
        display: flex;
        min-width: 0;
        flex-direction: column;
        gap: 3px;
    }
    .nav-text small {
        color: var(--color-neutral-500);
        font: 500 10px var(--font-mono);
        letter-spacing: 0.14em;
        text-transform: uppercase;
    }
    .nav-text strong {
        overflow: hidden;
        font: 600 14px var(--font-display);
        letter-spacing: 0.03em;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    .panel-navigation .panel-next {
        justify-content: flex-end;
        text-align: right;
        box-shadow: -1px 0 0 var(--color-neutral-800);
    }

    /* Bottom sheet on phones (see ContentComponent): the bar is its handle, and the footer
       keeps the only previous and next buttons */
    @media (max-width: 800px) {
        .panel-bar {
            height: 64px;
            padding: 12px 8px 0 20px;
            touch-action: none;
        }
        .panel-bar::before {
            content: '';
            position: absolute;
            top: 8px;
            left: 50%;
            width: 40px;
            height: 5px;
            border-radius: 3px;
            background: var(--color-neutral-600);
            transform: translateX(-50%);
        }
        .panel-bar button {
            display: none;
        }
        .panel-bar .panel-close {
            display: flex;
            width: 44px;
            height: 44px;
            box-shadow: none;
            font-size: 19px;
        }
        .panel-position {
            margin-left: 0;
            font-size: 13px;
        }
        .bar-frieze {
            display: none;
        }
        .panel-page {
            touch-action: pan-y;
            overscroll-behavior: contain;
        }
        .panel-navigation {
            touch-action: manipulation;
        }
    }
    @media (max-width: 420px) {
        .panel-navigation button {
            padding-inline: 16px;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .panel-track.settling {
            transition: none;
        }
    }
</style>
