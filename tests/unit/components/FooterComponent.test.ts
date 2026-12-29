import { beforeEach, describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import FooterComponent from '@/components/layout/FooterComponent.vue';
import { createTestRouter } from '../../utils/router';
import { version } from '../../../package.json';

const mountFooter = async () =>
    mount(FooterComponent, { global: { plugins: [await createTestRouter()] } });

describe('FooterComponent', () => {
    beforeEach(() => setActivePinia(createPinia()));

    it('shows the version of the app and the disclaimer', async () => {
        const wrapper = await mountFooter();

        expect(wrapper.find('.footer-brand').text()).toBe(`Better-Civ v${version}`);
        expect(wrapper.text()).toContain('non affilié à Firaxis');
    });

    it('credits the sources and links the licences and the legal notice', async () => {
        const wrapper = await mountFooter();
        const links = wrapper.findAll('a').map(link => link.attributes('href'));

        expect(links).toContain('https://github.com/Eyefyre/civvapi');
        expect(links).toContain('https://civilization.fandom.com/wiki/Civilization_V');
        expect(links).toContain('/mentions-legales');
        expect(links).toContain('/THIRD-PARTY-NOTICES.txt');
    });
});
