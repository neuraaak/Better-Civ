<template>
    <dialog
        ref="dialog"
        class="civ-preview"
        :style="{ '--tier-frame': badge.frame }"
        :aria-label="displayName"
        @click.self="$emit('close')"
        @keydown.esc.stop="$emit('close')"
        @close="$emit('close')"
    >
        <div v-if="civ" class="preview-body">
            <header class="preview-heading">
                <CivMedallionComponent
                    :icon="civ.icon"
                    :tier_id="civ.tier_id"
                    :size="60"
                    :badge_size="30"
                />
                <div>
                    <h2>{{ displayName }}</h2>
                    <p v-if="civ.leader?.name">{{ cleanName(civ.leader.name) }}</p>
                </div>
            </header>
            <div v-if="civ.leader?.trait" class="preview-bonus">
                <strong v-if="civ.leader.trait.name">{{ civ.leader.trait.name }}</strong>
                <p v-if="civ.leader.trait.effect">{{ civ.leader.trait.effect }}</p>
            </div>
            <button type="button" class="preview-open" @click="$emit('open', civ.id)">
                {{ ui.openDetails }}
            </button>
        </div>
    </dialog>
</template>

<script setup lang="ts">
    /** What a long press on a card shows: the bonus, without leaving the list. */
    import { computed, ref, watch } from 'vue';
    import { useMessages } from '../../i18n/useMessages';
    import { useAppStore } from '../../stores/app';
    import type { Civilization } from '../../types';
    import { cleanName } from '../../utils/civName';
    import CivMedallionComponent from './subcomponents/CivMedallionComponent.vue';
    import { tierBadge } from './tierDesign';

    const props = defineProps<{ civ: Civilization | null }>();
    defineEmits<{ open: [id: number]; close: [] }>();

    const store = useAppStore();
    const t = useMessages();
    const ui = computed(() => t.value.ui);
    const badge = computed(() => tierBadge(props.civ?.tier_id, store.lang));
    const displayName = computed(() => cleanName(props.civ?.name));

    const dialog = ref<HTMLDialogElement | null>(null);
    watch(
        () => props.civ !== null,
        open => {
            if (open) dialog.value?.showModal();
            else dialog.value?.close();
        },
        { flush: 'post' }
    );
</script>

<style scoped>
    .civ-preview {
        width: calc(100% - 40px);
        max-width: 420px;
        margin: auto;
        padding: 0;
        overflow: hidden;
        border: 0;
        border-radius: 22px;
        color: var(--color-text);
        background: var(--color-surface);
        box-shadow:
            0 0 0 1px var(--tier-frame),
            0 24px 60px rgba(0, 0, 0, 0.7);
    }
    .civ-preview[open] {
        animation: preview-in 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .civ-preview::backdrop {
        background: color-mix(in srgb, var(--color-neutral-900) 72%, transparent);
    }
    @keyframes preview-in {
        from {
            opacity: 0;
            transform: scale(0.9);
        }
    }
    .preview-body {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding: 22px 20px 18px;
    }
    .preview-heading {
        display: flex;
        align-items: center;
        gap: 20px;
    }
    h2 {
        margin: 0;
        font: 600 21px/1.1 var(--font-display);
        letter-spacing: 0.03em;
    }
    .preview-heading p {
        margin: 7px 0 0;
        color: var(--color-neutral-300);
        font-size: 14px;
    }
    .preview-bonus {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }
    .preview-bonus strong {
        color: var(--color-accent-100);
        font-size: 16px;
        font-weight: 500;
    }
    .preview-bonus p {
        margin: 0;
        color: var(--color-neutral-200);
        font-size: 15px;
        line-height: 1.55;
    }
    .preview-open {
        height: 48px;
        border: 0;
        border-radius: var(--radius-md);
        color: var(--color-accent-100);
        background: var(--color-accent-700);
        font: 500 15px var(--font-body);
        cursor: pointer;
    }
    @media (prefers-reduced-motion: reduce) {
        .civ-preview[open] {
            animation: none;
        }
    }
</style>
