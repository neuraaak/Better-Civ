import { beforeEach, describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { legalText } from '@/i18n/legal';
import { useAppStore } from '@/stores/app';
import LegalView from '@/views/LegalView.vue';

describe('LegalView.vue', () => {
    beforeEach(() => setActivePinia(createPinia()));

    it('shows the publisher, the hosts and the privacy statement in French', () => {
        useAppStore().lang = 'fr';
        const wrapper = mount(LegalView);

        expect(wrapper.find('main').attributes('lang')).toBe('fr');
        expect(wrapper.findAll('h2').map(title => title.text())).toEqual([
            'Éditeur',
            'Hébergement',
            'Propriété intellectuelle',
            'Données personnelles',
        ]);
        expect(wrapper.text()).toContain('Cloudflare, Inc.');
    });

    it('falls back to English, and says so to screen readers', () => {
        useAppStore().lang = 'de';
        const wrapper = mount(LegalView);

        expect(wrapper.find('main').attributes('lang')).toBe('en');
        expect(wrapper.find('h1').text()).toBe('Legal notice and privacy');
    });

    it('keeps both languages in step', () => {
        const shape = (lang: 'fr' | 'en') =>
            legalText(lang).sections.map(({ paragraphs, links }) => [
                paragraphs.length,
                links?.length,
            ]);

        expect(shape('en')).toEqual(shape('fr'));
    });
});
