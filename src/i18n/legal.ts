import type { Lang } from './languages';

/**
 * Copy of the legal notice. French is the reference text, English its
 * translation; the other languages of the selector fall back to English.
 */

// TYPES
// ##############
interface LegalLink {
    label: string;
    href: string;
}

export interface LegalSection {
    heading: string;
    paragraphs: readonly string[];
    links?: readonly LegalLink[];
}

export interface LegalText {
    /** Language the text is really written in. */
    lang: 'fr' | 'en';
    title: string;
    sections: readonly LegalSection[];
}

// CONSTANTS
// ##############
/** Holder of the server's address range in the RIPE registry, read on 2026-12-29. */
const HOST = 'NVHCloud, RDC Le Bourg, 15320 Clavières, France';
const CDN = 'Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA';
const CONTACT = 'https://github.com/neuraaak/Better-Civ/issues';

const fr: LegalText = {
    lang: 'fr',
    title: 'Mentions légales et confidentialité',
    sections: [
        {
            heading: 'Éditeur',
            paragraphs: [
                'Better-Civ est un site de fans, gratuit et sans publicité, édité à titre non professionnel par Neuraaak.',
                "Comme la loi n° 2004-575 du 21 juin 2004 le permet aux éditeurs non professionnels, l'identité de l'éditeur n'est pas publiée ici : elle est connue de l'hébergeur.",
            ],
            links: [{ label: "Contacter l'éditeur sur GitHub", href: CONTACT }],
        },
        {
            heading: 'Hébergement',
            paragraphs: [`Serveur du site : ${HOST}`, `Diffusion du site et des images : ${CDN}`],
        },
        {
            heading: 'Propriété intellectuelle',
            paragraphs: [
                "Better-Civ n'est pas affilié à Firaxis Games ni à 2K. Civilization, ses textes et ses images appartiennent à leurs propriétaires respectifs.",
                'Le code du site est publié sous licence MIT. Les bibliothèques, polices et icônes tierces gardent leur propre licence.',
            ],
            links: [
                { label: 'Code source', href: 'https://github.com/neuraaak/Better-Civ' },
                { label: 'Licences tierces', href: '/THIRD-PARTY-NOTICES.txt' },
            ],
        },
        {
            heading: 'Données personnelles',
            paragraphs: [
                "Le site n'a ni compte, ni cookie, ni script de mesure d'audience. Votre navigateur garde seulement la langue choisie et le fait que l'aide tactile a été vue ; ces informations ne nous sont pas envoyées.",
                "Pour afficher les pages et protéger le site, Cloudflare et le serveur traitent l'adresse IP et les données techniques de chaque requête : page demandée, page d'origine, navigateur et appareil. Cloudflare peut les traiter hors de l'Union européenne.",
                'Le serveur en tire des statistiques de fréquentation, avec les adresses IP et leur localisation approximative (pays, ville). Le détail par heure est gardé 30 jours, le détail par jour 395 jours.',
                "Ce traitement repose sur l'intérêt légitime de l'éditeur à faire fonctionner et à sécuriser le site. Les données ne sont ni vendues ni utilisées pour de la publicité.",
                "Vous pouvez demander l'accès à vos données, leur effacement ou la limitation de leur traitement, ou vous y opposer. Les messages sur GitHub sont publics : n'y écrivez pas votre adresse IP, demandez d'abord un contact privé. Vous pouvez aussi adresser une réclamation à la CNIL.",
            ],
            links: [
                {
                    label: 'Confidentialité chez Cloudflare',
                    href: 'https://www.cloudflare.com/fr-fr/privacypolicy/',
                },
                { label: 'CNIL', href: 'https://www.cnil.fr/fr/plaintes' },
            ],
        },
    ],
};

const en: LegalText = {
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
                'The server turns them into visit statistics, with the IP addresses and their approximate location (country, city). Hourly figures are kept for 30 days, daily figures for 395 days.',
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

// FUNCTIONS
// ##############
export function legalText(lang: Lang): LegalText {
    return lang === 'fr' ? fr : en;
}
