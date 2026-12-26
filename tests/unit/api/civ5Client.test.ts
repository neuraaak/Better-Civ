import { afterEach, describe, expect, it, vi } from 'vitest';
import { CIVILIZATIONS_ENDPOINT, fetchCivilizations } from '@/api/civ5Client';

describe('fetchCivilizations', () => {
    afterEach(() => vi.unstubAllGlobals());

    const stubFetch = (response: Response) => {
        const fetchMock = vi.fn().mockResolvedValue(response);
        vi.stubGlobal('fetch', fetchMock);
        return fetchMock;
    };

    it('asks the server for the language and returns its list', async () => {
        const fetchMock = stubFetch(Response.json([{ id: 1, name: 'Babylone' }]));
        const { signal } = new AbortController();

        await expect(fetchCivilizations('fr', signal)).resolves.toEqual([
            { id: 1, name: 'Babylone' },
        ]);
        expect(fetchMock).toHaveBeenCalledWith(`${CIVILIZATIONS_ENDPOINT}?lang=fr`, {
            signal,
            headers: { Accept: 'application/json' },
        });
    });

    it('throws on an HTTP error', async () => {
        stubFetch(new Response('down', { status: 503 }));

        await expect(fetchCivilizations('fr')).rejects.toThrow('HTTP 503');
    });

    it('throws on a payload that is not a list', async () => {
        stubFetch(Response.json({ error: 'nope' }));

        await expect(fetchCivilizations('fr')).rejects.toThrow(TypeError);
    });
});
