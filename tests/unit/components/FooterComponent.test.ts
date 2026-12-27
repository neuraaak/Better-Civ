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
});
