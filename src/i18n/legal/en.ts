import type { LegalText } from '../legal';
import { CDN, CONTACT, HOST } from './shared';

export const en: LegalText = {
    lang: 'en',
    title: 'Legal notice and privacy',
    sections: [
        {
            heading: 'Publisher',
            paragraphs: [
                'Better-Civ is a free fan site without advertising, published on a non-professional basis by Neuraaak.',
                'As French law no. 2004-575 of 21 June 2004 allows non-professional publishers, the identity of the publisher is not published here: the host knows it.',
            ],
            links: [{ label: 'Contact the publisher on GitHub', href: CONTACT }],
        },
        {
            heading: 'Hosting',
            paragraphs: [`Server of the site: ${HOST}`, `Delivery of the site and images: ${CDN}`],
        },
        {
            heading: 'Intellectual property',
            paragraphs: [
                'Better-Civ is not affiliated with Firaxis Games or 2K. Civilization, its texts and its images belong to their respective owners.',
                'The code of the site is published under the MIT License. Third-party libraries, fonts and icons keep their own licence.',
            ],
            links: [
                { label: 'Source code', href: 'https://github.com/neuraaak/Better-Civ' },
                { label: 'Third-party licences', href: '/THIRD-PARTY-NOTICES.txt' },
            ],
        },
        {
            heading: 'Personal data',
            paragraphs: [
                'The site has no account, no cookie and no analytics script. Your browser only keeps the language you chose and the fact that you have seen the touch hint; neither is sent to us.',
                'To display the pages and protect the site, Cloudflare and the server process the IP address and the technical data of each request: requested page, referring page, browser and device. Cloudflare may process them outside the European Union.',
                'The publisher keeps no visit statistics and no data about visitors. Technical logs of the server may contain the IP address until they are rotated automatically.',
                'This processing relies on the legitimate interest of the publisher in running and securing the site. The data is neither sold nor used for advertising.',
                'You can ask for access to your data, its erasure or the restriction of its processing, or object to it. Messages on GitHub are public: do not write your IP address there, ask for a private contact first. You can also lodge a complaint with the CNIL, the French data protection authority.',
            ],
            links: [
                {
                    label: 'Privacy at Cloudflare',
                    href: 'https://www.cloudflare.com/privacypolicy/',
                },
                { label: 'CNIL', href: 'https://www.cnil.fr/en' },
            ],
        },
    ],
};
