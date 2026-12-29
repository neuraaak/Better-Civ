<template>
    <div class="page">
        <div v-if="DISPLAY_OPTIONS.ambientGlow" class="ambient-glow" aria-hidden="true"></div>
        <div class="ambient-dots" aria-hidden="true"></div>

        <div
            class="page-inner"
            :class="{ behind: detailOpen }"
            :style="{ '--view-top': `${viewTop}px` }"
        >
            <HeaderComponent />
            <RouterView />
            <FooterComponent />
        </div>
    </div>
</template>

<script setup lang="ts">
    // IMPORT
    // ##############
    import { storeToRefs } from 'pinia';
    import { defineAsyncComponent, ref, watch, watchEffect } from 'vue';
    import { useRoute } from 'vue-router';
    import FooterComponent from './components/layout/FooterComponent.vue';
    import { DISPLAY_OPTIONS } from './data/displayOptions';
    import { htmlLang } from './i18n/languages';
    import { useAppStore } from './stores/app';

    // Lazy loading des composants lourds (each game view is lazy-loaded by the router)
    const HeaderComponent = defineAsyncComponent(
        () => import('./components/layout/HeaderComponent.vue')
    );

    // VARIABLES
    // ##############
    const store = useAppStore();
    const { detailOpen } = storeToRefs(store);
    const route = useRoute();
    /** Top of the visible part of the page, which steps back behind the phone detail sheet. */
    const viewTop = ref(0);

    // HOOKS
    // ##############
    watch(detailOpen, open => {
        if (open) viewTop.value = window.scrollY;
    });
    watchEffect(() => {
        // `meta.title` of the current route, see router/index.ts
        const { title } = route.meta;
        document.title = typeof title === 'string' ? title : 'Better Civ';
    });
    // Screen readers and hyphenation follow the language picked in the selector
    watchEffect(() => {
        document.documentElement.lang = htmlLang(store.lang);
    });
</script>

<style scoped>
    .page {
        position: relative;
        min-height: 100vh;
        min-height: 100dvh;
        overflow-x: clip;
        color: var(--color-text);
        background: var(--color-bg);
        font-family: var(--font-body);
    }
    .ambient-glow,
    .ambient-dots {
        position: absolute;
        inset: 0;
        pointer-events: none;
    }
    .ambient-glow {
        background:
            radial-gradient(
                900px 520px at 12% -8%,
                color-mix(in srgb, var(--color-accent) 16%, transparent),
                transparent 70%
            ),
            radial-gradient(
                700px 500px at 100% 0%,
                color-mix(in srgb, var(--color-section) 60%, transparent),
                transparent 70%
            );
    }
    .ambient-dots {
        background-image: radial-gradient(
            color-mix(in srgb, var(--color-text) 7%, transparent) 1px,
            transparent 1px
        );
        background-size: 22px 22px;
        -webkit-mask-image: linear-gradient(to bottom, #000, transparent 640px);
        mask-image: linear-gradient(to bottom, #000, transparent 640px);
    }
    .page-inner {
        position: relative;
        display: flex;
        flex-direction: column;
        max-width: 1480px;
        min-height: inherit;
        margin: 0 auto;
        padding: 0 40px 80px;
    }
    @media (max-width: 800px) {
        /* Clears the notch and the home indicator of edge-to-edge phones */
        .page-inner {
            padding-right: max(16px, env(safe-area-inset-right));
            padding-bottom: calc(48px + env(safe-area-inset-bottom));
            padding-left: max(16px, env(safe-area-inset-left));
            transform-origin: 50% var(--view-top);
            transition: transform 0.32s cubic-bezier(0.2, 0.8, 0.2, 1);
        }
        .page-inner.behind {
            transform: scale(0.94);
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .page-inner {
            transition: none;
        }
        .page-inner.behind {
            transform: none;
        }
    }
</style>
