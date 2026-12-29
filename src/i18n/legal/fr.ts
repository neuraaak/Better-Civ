import type { LegalText } from '../legal';
import { CDN, CONTACT, HOST } from './shared';

export const fr: LegalText = {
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
                "L'éditeur ne tient aucune statistique de fréquentation et ne conserve pas de données sur les visiteurs. Des journaux techniques du serveur peuvent contenir l'adresse IP, le temps de leur rotation automatique.",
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
