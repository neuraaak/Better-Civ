<template>
    <nav
        ref="rail"
        class="tier-rail"
        :aria-label="ui.tiers"
        @touchstart.passive="scrubbing = false"
        @touchmove.prevent="scrub"
        @touchend="release"
        @touchcancel="release"
    >
        <div class="rail-plate" :style="plate" aria-hidden="true"></div>
        <button
            v-for="tierId in tierIds"
            :key="tierId"
            type="button"
            :data-tier="tierId"
            :aria-label="`${ui.tier} ${badge(tierId).letter}`"
            :aria-current="tierId === current ? 'true' : undefined"
            :style="{ '--tier-label': badge(tierId).label, '--tier-frame': badge(tierId).frame }"
            @click="jump(tierId)"
        >
            <span>{{ badge(tierId).letter }}</span>
        </button>
        <div v-if="scrubbing && current !== null" class="rail-bubble" aria-hidden="true">
            <CivTierComponent :tier_id="current" :size="76" />
        </div>
    </nav>
</template>

<script setup lang="ts">
    /**
     * S to D on the right edge of the phone tier list: a tap jumps to a tier, a finger
     * sliding along the letters runs through the list.
     */
    import { useEventListener } from '@vueuse/core';
    import { computed, onMounted, ref, watch } from 'vue';
    import type { TierId } from '../../data/taxonomy';
    import { useMessages } from '../../i18n/useMessages';
    import { useAppStore } from '../../stores/app';
    import { hapticTick } from '../../utils/touch';
    import CivTierComponent from './subcomponents/CivTierComponent.vue';
    import { tierBadge } from './tierDesign';

    const props = defineProps<{
        /** Tiers of the list, in display order; their sections have the id `tier-<tierId>`. */
        tierIds: TierId[];
    }>();

    /** Height (px) a section has to reach to become the current one. */
    const CURRENT_LINE = 160;

    const store = useAppStore();
    const t = useMessages();
    const ui = computed(() => t.value.ui);
    const rail = ref<HTMLElement | null>(null);
    const current = ref<TierId | null>(null);
    const scrubbing = ref(false);
    const plate = computed(() => {
        const { label, frame } = badge(current.value ?? props.tierIds[0]);
        return { '--tier-label': label, '--tier-frame': frame };
    });
    /** The last tiers may never reach the line: a jump settles the current one itself. */
    let jumped = false;

    function badge(tierId: TierId) {
        return tierBadge(tierId, store.lang);
    }
    function section(tierId: TierId) {
        return document.getElementById(`tier-${tierId}`);
    }

    function followScroll() {
        if (jumped || scrubbing.value) {
            jumped = false;
            return;
        }
        const reached = props.tierIds.filter(
            tierId => (section(tierId)?.getBoundingClientRect().top ?? Infinity) <= CURRENT_LINE
        );
        const { scrollHeight } = document.documentElement;
        // The page may end before the last tier gets that high
        const ended = window.scrollY > 0 && window.scrollY + window.innerHeight >= scrollHeight - 2;
        current.value = (ended ? props.tierIds : reached).slice(-1)[0] ?? props.tierIds[0] ?? null;
    }

    function jump(tierId: TierId) {
        const before = window.scrollY;
        section(tierId)?.scrollIntoView({ block: 'start' });
        jumped = window.scrollY !== before;
        current.value = tierId;
    }

    function scrub(event: TouchEvent) {
        const { clientY } = event.touches[0];
        const distance = (button: Element) => {
            const { top, height } = button.getBoundingClientRect();
            return Math.abs(clientY - (top + height / 2));
        };
        const buttons = [...rail.value!.querySelectorAll('button')];
        const [closest] = buttons.sort((a, b) => distance(a) - distance(b));
        const tierId = Number(closest.dataset.tier) as TierId;
        if (scrubbing.value && tierId === current.value) return;
        scrubbing.value = true;
        hapticTick();
        jump(tierId);
    }
    function release() {
        scrubbing.value = false;
    }

    useEventListener(window, 'scroll', followScroll, { passive: true });
    watch(() => props.tierIds, followScroll, { flush: 'post' });
    onMounted(followScroll);
</script>

<style scoped>
    /* Above the bottom bar, where the thumb already is */
    .tier-rail {
        position: fixed;
        right: env(safe-area-inset-right);
        bottom: calc(112px + env(safe-area-inset-bottom));
        z-index: 4;
        display: flex;
        flex-direction: column;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
    }
    /* Outlined in the colour of the current tier */
    .rail-plate {
        position: absolute;
        inset: -2px 5px;
        border-radius: 17px;
        background: var(--color-bg);
        box-shadow:
            inset 0 0 0 1px var(--tier-label),
            0 0 0 3px var(--color-bg),
            0 0 0 4px var(--tier-frame),
            0 0 18px var(--tier-frame);
        transition: box-shadow 0.25s;
    }
    button {
        position: relative;
        display: flex;
        width: 44px;
        height: 44px;
        align-items: center;
        justify-content: center;
        padding: 0;
        border: 0;
        color: var(--color-neutral-400);
        background: transparent;
        font: 600 15px/1 var(--font-display);
        touch-action: none;
        cursor: pointer;
    }
    button span {
        display: flex;
        width: 28px;
        height: 36px;
        align-items: center;
        justify-content: center;
        border-radius: 8px;
    }
    button[aria-current] {
        color: var(--tier-label);
    }
    button[aria-current] span {
        background: var(--color-neutral-900);
        box-shadow: inset 0 0 0 1px var(--tier-frame);
    }
    .rail-bubble {
        position: absolute;
        top: 50%;
        right: 62px;
        transform: translateY(-50%);
        pointer-events: none;
    }
</style>
