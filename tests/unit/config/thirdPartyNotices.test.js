// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    packageDirectory,
    readNotice,
    thirdPartyNotices,
} from '../../../config/thirdPartyNotices.js';

describe('packageDirectory', () => {
    it.each([
        ['/app/node_modules/vue/dist/vue.js', '/app/node_modules/vue'],
        ['/app/node_modules/@vueuse/core/index.mjs', '/app/node_modules/@vueuse/core'],
        [
            '/app/node_modules/.pnpm/pinia@4.1.0/node_modules/pinia/dist/pinia.mjs',
            '/app/node_modules/.pnpm/pinia@4.1.0/node_modules/pinia',
        ],
        ['C:\\app\\node_modules\\vue\\dist\\vue.js', 'C:/app/node_modules/vue'],
    ])('finds the package of %s', (moduleId, directory) => {
        expect(packageDirectory(moduleId)).toBe(directory);
    });

    it('ignores the code of the app', () => {
        expect(packageDirectory('/app/src/main.ts')).toBeNull();
    });
});

describe('readNotice', () => {
    let directory;

    beforeEach(() => {
        directory = mkdtempSync(join(tmpdir(), 'notice-'));
        writeFileSync(
            join(directory, 'package.json'),
            JSON.stringify({ name: 'demo', version: '1.0.0', license: 'MIT' })
        );
    });
    afterEach(() => rmSync(directory, { recursive: true }));

    it('refuses a package without a licence file', () => {
        mkdirSync(join(directory, 'dist'));
        expect(() => readNotice(directory)).toThrow('demo is redistributed');
    });

    it('reads the title and the text', () => {
        writeFileSync(join(directory, 'LICENSE.md'), 'Copyright Demo\n');
        expect(readNotice(directory)).toEqual({
            title: 'demo 1.0.0 (MIT)',
            text: 'Copyright Demo',
        });
    });
});

describe('thirdPartyNotices', () => {
    it('lists the bundled libraries, the fonts, Tailwind and the copied icons once', () => {
        const root = process.cwd();
        const emitFile = vi.fn();
        const vueModule = join(root, 'node_modules/vue/dist/vue.runtime.esm-bundler.js');
        const bundle = {
            'a.js': { type: 'chunk', moduleIds: [vueModule, join(root, 'src/main.ts')] },
            'b.js': { type: 'chunk', moduleIds: [vueModule] },
            'index.css': { type: 'asset' },
        };

        thirdPartyNotices(root).generateBundle.call({ emitFile }, {}, bundle);

        const { fileName, source } = emitFile.mock.calls[0][0];
        expect(fileName).toBe('THIRD-PARTY-NOTICES.txt');
        expect(source.match(/^vue \d/gm)).toHaveLength(1);
        expect(source.match(/^@fontsource.*\(OFL-1\.1\)$/gm)).toHaveLength(4);
        expect(source).toContain('SIL OPEN FONT LICENSE');
        expect(source).toMatch(/^tailwindcss /m);
        expect(source).toContain('Copyright (c) 2023 Phosphor Icons');
    });
});
