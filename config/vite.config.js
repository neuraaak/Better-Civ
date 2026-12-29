import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { thirdPartyNotices } from './thirdPartyNotices.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [vue(), thirdPartyNotices(resolve(__dirname, '..'))],
    root: resolve(__dirname, '..'),
    css: {
        postcss: resolve(__dirname, 'postcss.config.js'),
    },
    // `pnpm dev:server` answers the API locally; Vite forwards it.
    server: {
        proxy: { '/api': 'http://localhost:3000' },
    },
    build: {
        outDir: resolve(__dirname, '../dist'),
        emptyOutDir: true,
    },
    resolve: {
        alias: {
            '@': resolve(__dirname, '../src'),
        },
    },
});
