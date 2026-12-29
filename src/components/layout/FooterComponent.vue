<template>
    <footer class="footer">
        <span class="footer-brand">Better-Civ v{{ version }}</span>
        <span>{{ t.ui.footerDisclaimer }}</span>
        <span>
            {{ t.ui.footerSources }}
            <a href="https://github.com/Eyefyre/civvapi">civvapi</a>,
            <a href="https://civilization.fandom.com/wiki/Civilization_V">Civilization Wiki</a>
        </span>
        <RouterLink to="/mentions-legales">{{ t.ui.footerLegal }}</RouterLink>
        <!-- Written by the production build, see config/thirdPartyNotices.js -->
        <a href="/THIRD-PARTY-NOTICES.txt">{{ t.ui.footerLicenses }}</a>
    </footer>
</template>

<script setup lang="ts">
    // IMPORT
    // ##############
    import { version } from '../../../package.json';
    import { useMessages } from '../../i18n/useMessages';

    // VARIABLES
    // ##############
    const t = useMessages();
</script>

<style scoped>
    .footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 16px;
        margin-top: auto;
        padding-top: 48px;
        color: var(--color-neutral-500);
        font-size: 12px;
    }
    .footer a {
        color: inherit;
        text-decoration: underline;
        text-underline-offset: 3px;
    }
    .footer a:hover {
        color: var(--color-text);
    }
    .footer-brand {
        font: 500 10px var(--font-mono);
        letter-spacing: 0.14em;
        text-transform: uppercase;
    }
    @media (max-width: 800px) {
        .footer {
            padding-top: 36px;
        }
    }
</style>
