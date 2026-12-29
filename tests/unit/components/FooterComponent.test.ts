import { beforeEach, describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import FooterComponent from '@/components/layout/FooterComponent.vue';
import { version } from '../../../package.json';

describe('FooterComponent', () => {
    beforeEach(() => setActivePinia(createPinia()));

    it('shows the version of the app and the disclaimer', () => {
        const wrapper = mount(FooterComponent);

        expect(wrapper.find('.footer-brand').text()).toBe(`Better-Civ v${version}`);
        expect(wrapper.text()).toContain('non affilié à Firaxis');
    });

    it('credits the sources and links the third-party licences', () => {
        const wrapper = mount(FooterComponent);
        const links = wrapper.findAll('a').map(link => link.attributes('href'));

        expect(links).toContain('https://github.com/Eyefyre/civvapi');
        expect(links).toContain('https://civilization.fandom.com/wiki/Civilization_V');
        expect(links).toContain('/THIRD-PARTY-NOTICES.txt');
    });
});
