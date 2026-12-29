<template>
    <main class="legal" :lang="text.lang">
        <h1>{{ text.title }}</h1>
        <section v-for="section in text.sections" :key="section.heading">
            <h2>{{ section.heading }}</h2>
            <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
            <ul v-if="section.links">
                <li v-for="link in section.links" :key="link.href">
                    <a :href="link.href">{{ link.label }}</a>
                </li>
            </ul>
        </section>
    </main>
</template>

<script setup lang="ts">
    /** Legal notice and privacy statement, linked from the footer of every page. */
    // IMPORT
    // ##############
    import { computed } from 'vue';
    import { legalText } from '../i18n/legal';
    import { useAppStore } from '../stores/app';

    // VARIABLES
    // ##############
    const store = useAppStore();
    const text = computed(() => legalText(store.lang));
</script>

<style scoped>
    .legal {
        max-width: 70ch;
        padding-top: 64px;
        color: var(--color-neutral-300);
        font-size: 15px;
        line-height: 1.6;
    }
    h1,
    h2 {
        margin: 0;
        color: var(--color-text);
        font-family: var(--font-heading);
        font-weight: 500;
        line-height: 1.2;
    }
    h1 {
        font-size: clamp(26px, 3.4vw, 36px);
        letter-spacing: -0.025em;
        text-wrap: balance;
    }
    h2 {
        font-size: 20px;
    }
    section {
        margin-top: 36px;
    }
    p {
        margin: 12px 0 0;
        text-wrap: pretty;
    }
    ul {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 20px;
        margin: 12px 0 0;
        padding: 0;
        list-style: none;
    }
    a {
        color: var(--color-accent-400);
        text-decoration: underline;
        text-underline-offset: 3px;
    }
    a:hover {
        color: var(--color-accent-300);
    }
    @media (max-width: 800px) {
        .legal {
            padding-top: 32px;
        }
    }
</style>
