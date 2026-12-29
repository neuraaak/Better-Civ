import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import TierRailComponent from '@/components/civilisations/TierRailComponent.vue';
import type { TierId } from '@/data/taxonomy';
import { touch } from '../touch';

enableAutoUnmount(afterEach);

describe('TierRailComponent', () => {
    const tierIds: TierId[] = [0, 1, 3];
    const jumps: string[] = [];

    beforeEach(() => {
        setActivePinia(createPinia());
        jumps.length = 0;
        document.body.innerHTML = '';
        // Sections 400 px apart, the second one already past the top of the screen
        tierIds.forEach((tierId, index) => {
            const section = document.createElement('section');
            section.id = `tier-${tierId}`;
            section.getBoundingClientRect = () => ({ top: -500 + index * 400 }) as DOMRect;
            section.scrollIntoView = () => void jumps.push(section.id);
            document.body.append(section);
        });
    });

    function mountRail() {
        const wrapper = mount(TierRailComponent, {
            props: { tierIds },
            attachTo: document.body,
        });
        wrapper.findAll('button').forEach((button, index) => {
            button.element.getBoundingClientRect = () =>
                ({ top: index * 44, height: 44 }) as DOMRect;
        });
        return wrapper;
    }
    const current = (wrapper: ReturnType<typeof mountRail>) =>
        wrapper.findAll('[aria-current]').map(button => button.text());

    it('names its letters and marks the tier on screen', async () => {
        const wrapper = mountRail();
        await wrapper.vm.$nextTick();

        expect(wrapper.findAll('button').map(button => button.attributes('aria-label'))).toEqual([
            'Tier S',
            'Tier A',
            'Tier C',
        ]);
        expect(current(wrapper)).toEqual(['A']);
    });

    it('marks the last tier at the end of the page', async () => {
        const wrapper = mountRail();
        // jsdom has no layout: the document is 0 px high, so any scroll reaches its end
        Object.defineProperty(window, 'scrollY', { value: 10, configurable: true });
        window.dispatchEvent(new Event('scroll'));
        await wrapper.vm.$nextTick();
        expect(current(wrapper)).toEqual(['C']);
        Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    });

    it('jumps on a tap', async () => {
        const wrapper = mountRail();

        await wrapper.findAll('button')[2].trigger('click');
        expect(jumps).toEqual(['tier-3']);
        expect(current(wrapper)).toEqual(['C']);
    });

    it('runs through the list under a sliding finger, once per tier', async () => {
        const vibrate = vi.fn();
        Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
        const wrapper = mountRail();

        touch(wrapper.element, 'touchstart', [380, 10]);
        for (const y of [20, 30, 60, 70, 300]) touch(wrapper.element, 'touchmove', [380, y]);
        await wrapper.vm.$nextTick();
        expect(jumps).toEqual(['tier-0', 'tier-1', 'tier-3']);
        expect(vibrate).toHaveBeenCalledTimes(3);
        expect(wrapper.find('.rail-bubble').exists()).toBe(true);

        touch(wrapper.element, 'touchend');
        await wrapper.vm.$nextTick();
        expect(wrapper.find('.rail-bubble').exists()).toBe(false);
        Reflect.deleteProperty(navigator, 'vibrate');
    });
});
