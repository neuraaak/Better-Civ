import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const FILE_NAME = 'THIRD-PARTY-NOTICES.txt';
const SEPARATOR = `\n${'='.repeat(78)}\n\n`;

/** Redistributed work that no module path of the bundle gives away. */
const COPIED_WORK = [
    {
        title: '@phosphor-icons/core 2.1.1 (MIT), paths copied into the scripts',
        file: 'config/licenses/phosphor-icons.txt',
    },
];

/** Folder of the npm package that owns a module, or null for the app's own code. */
export function packageDirectory(moduleId) {
    const path = moduleId.replace(/^\0/, '').replaceAll('\\', '/');
    // Greedy: pnpm nests the real folder under node_modules/.pnpm/<id>/node_modules/.
    return path.match(/^.*\/node_modules\/(?:@[^/]+\/)?[^/]+(?=\/)/)?.[0] ?? null;
}

/** Title and licence text of a package; throws when it ships no licence file. */
export function readNotice(directory) {
    const { name, version, license } = JSON.parse(
        readFileSync(join(directory, 'package.json'), 'utf8')
    );
    const file = readdirSync(directory).find(entry => /^licen[cs]e(\.|$)/i.test(entry));
    if (!file) throw new Error(`${name} is redistributed but ships no licence file`);
    return {
        title: `${name} ${version} (${license})`,
        text: readFileSync(join(directory, file), 'utf8').trim(),
    };
}

/**
 * Writes the licence of every redistributed package next to the build: the
 * packages found in the scripts, then the fonts and Tailwind, whose stylesheets
 * are inlined before the bundle and leave no module behind.
 */
export function thirdPartyNotices(root) {
    return {
        name: 'third-party-notices',
        apply: 'build',
        generateBundle(_options, bundle) {
            const { dependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
            const directories = Object.values(bundle)
                .flatMap(output => (output.type === 'chunk' ? output.moduleIds : []))
                .map(packageDirectory)
                .filter(directory => directory !== null);
            const styles = Object.keys(dependencies)
                .filter(name => name.startsWith('@fontsource'))
                .concat('tailwindcss')
                .map(name => join(root, 'node_modules', name));

            const notices = [...new Set([...directories, ...styles])].map(readNotice);
            for (const { title, file } of COPIED_WORK) {
                notices.push({ title, text: readFileSync(join(root, file), 'utf8').trim() });
            }
            const sections = [...new Map(notices.map(notice => [notice.title, notice])).values()]
                .sort((a, b) => a.title.localeCompare(b.title, 'en'))
                .map(({ title, text }) => `${title}\n\n${text}\n`);

            this.emitFile({
                type: 'asset',
                fileName: FILE_NAME,
                source: [
                    'Better-Civ redistributes the third-party work listed below.\n',
                    ...sections,
                ].join(SEPARATOR),
            });
        },
    };
}
