<template>
    <!-- "Filtres" and the grouping, within reach of the thumb on phones -->
    <div class="bottom-bar">
        <div class="bottom-bar-inner">
            <button
                type="button"
                class="filters-toggle"
                :class="{ active: activeCount > 0 }"
                aria-controls="filter-panel"
                :aria-expanded="filtersOpen"
                @click="$emit('toggle-filters')"
            >
                <PhIcon name="sliders-horizontal" />{{ ui.filtersButton }}
                <span v-if="activeCount" class="filters-count">{{ activeCount }}</span>
            </button>
            <div class="sort-toggle" role="group" :aria-label="ui.filters">
                <button
                    type="button"
                    :class="{ active: groupMode === 'tier' }"
                    :aria-pressed="groupMode === 'tier'"
                    :aria-label="ui.byTier"
                    @click="groupMode = 'tier'"
                >
                    <PhIcon name="ranking" />{{ ui.tier }}
                </button>
                <button
                    type="button"
                    :class="{ active: groupMode === 'alpha' }"
                    :aria-pressed="groupMode === 'alpha'"
                    :aria-label="ui.alphabetical"
                    @click="groupMode = 'alpha'"
                >
                    <PhIcon name="sort-ascending" />{{ ui.alphabeticalShort }}
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { computed } from 'vue';
    import type { GroupMode } from '../../data/displayOptions';
    import { useMessages } from '../../i18n/useMessages';
    import PhIcon from '../icons/PhIcon.vue';

    defineProps<{ filtersOpen: boolean; activeCount: number }>();
    defineEmits<{ 'toggle-filters': [] }>();
    const groupMode = defineModel<GroupMode>('groupMode', { required: true });

    const t = useMessages();
    const ui = computed(() => t.value.ui);
</script>

<style scoped>
    .bottom-bar {
        position: fixed;
        right: 0;
        bottom: 0;
        left: 0;
        z-index: 5;
        padding: 28px max(16px, env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom))
            max(16px, env(safe-area-inset-left));
        background: linear-gradient(to bottom, transparent, var(--color-bg) 78%);
        pointer-events: none;
    }
    .bottom-bar-inner {
        display: flex;
        gap: 6px;
        max-width: 480px;
        margin: 0 auto;
        padding: 6px;
        border-radius: 18px;
        background: var(--color-surface);
        box-shadow:
            0 0 0 1px var(--color-neutral-700),
            0 14px 34px rgba(0, 0, 0, 0.6);
        pointer-events: auto;
    }
    button {
        display: flex;
        min-width: 0;
        height: 48px;
        align-items: center;
        justify-content: center;
        gap: 7px;
        padding: 0 8px;
        border: 0;
        border-radius: 12px;
        color: var(--color-neutral-300);
        background: transparent;
        font: 400 15px var(--font-body);
        white-space: nowrap;
        touch-action: manipulation;
        cursor: pointer;
    }
    button:active {
        background: color-mix(in srgb, var(--color-text) 8%, transparent);
    }
    .ph {
        font-size: 17px;
    }
    .filters-toggle {
        flex: 1.15 1 auto;
        font-weight: 500;
    }
    .filters-toggle.active {
        color: var(--color-accent-200);
        background: color-mix(in srgb, var(--color-accent) 12%, transparent);
    }
    .filters-count {
        display: flex;
        min-width: 20px;
        height: 20px;
        align-items: center;
        justify-content: center;
        padding: 0 6px;
        border-radius: 10px;
        color: var(--color-accent-100);
        background: var(--color-accent-700);
        font: 600 12px/1 var(--font-body);
    }
    .sort-toggle {
        display: flex;
        flex: 1.5 1 auto;
        border-radius: 12px;
        background: var(--color-bg);
    }
    .sort-toggle button {
        flex: 1 1 auto;
    }
    .sort-toggle button.active {
        color: var(--color-accent-300);
        box-shadow: inset 0 0 0 1px var(--color-accent);
    }
    /* The longest labels (Russian) on the narrowest phones */
    @media (max-width: 360px) {
        button {
            gap: 5px;
            padding: 0 5px;
            font-size: 14px;
        }
    }
</style>

<style>
    /* The end of the page scrolls clear of the bar */
    body:has(> .bottom-bar) .footer {
        padding-bottom: 72px;
    }
</style>
