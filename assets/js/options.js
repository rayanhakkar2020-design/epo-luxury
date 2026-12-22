// Catalogue des choix proposés au client : pièces, finitions, teintes, brillance.
// Les textes sont des descriptions générales, à ajuster selon les prestations réelles.

export const ROOMS = Object.freeze([
  { id: 'salon', label: 'Salon', width: 7, depth: 5.5 },
  { id: 'cuisine', label: 'Cuisine', width: 6, depth: 4.5 },
  { id: 'sdb', label: 'Salle de bain', width: 4.5, depth: 3.8 },
  { id: 'garage', label: 'Garage', width: 7, depth: 6 },
  { id: 'commerce', label: 'Local commercial', width: 9, depth: 6.5 },
]);

export const FINISHES = Object.freeze([
  {
    id: 'uni',
    label: 'Uni',
    description: 'Une teinte pleine, lisse et continue, sans joint. Sobre et intemporel.',
  },
  {
    id: 'metallise',
    label: 'Métallisé',
    description: 'Pigments nacrés travaillés à la main : reflets mouvants et effet de profondeur.',
  },
  {
    id: 'marbre',
    label: 'Effet marbre',
    description: 'Veines dessinées dans la résine pour l’élégance du marbre, sans ses joints.',
  },
  {
    id: 'paillettes',
    label: 'Paillettes',
    description: 'Flocons colorés semés à la volée : antidérapant léger, idéal garages et commerces.',
  },
  {
    id: 'quartz',
    label: 'Quartz',
    description: 'Grains de quartz colorés : très résistant à l’usure, aspect minéral.',
  },
]);

export const COLORWAYS = Object.freeze([
  { id: 'perle', label: 'Blanc perle', base: '#ece8e1', accent: '#b9b0a2' },
  { id: 'beton', label: 'Gris béton', base: '#8e8d8a', accent: '#5a5956' },
  { id: 'anthracite', label: 'Anthracite', base: '#2e2f33', accent: '#7a7e86' },
  { id: 'noir-or', label: 'Noir & or', base: '#151515', accent: '#c8a96a' },
  { id: 'champagne', label: 'Champagne', base: '#cdb892', accent: '#f3e9d2' },
  { id: 'bronze', label: 'Bronze', base: '#6e4b2e', accent: '#c08a4f' },
  { id: 'nuit', label: 'Bleu nuit', base: '#1c2740', accent: '#8fa6c8' },
  { id: 'emeraude', label: 'Émeraude', base: '#1e4a3c', accent: '#8cc2a4' },
]);

// reflectivity : force du reflet miroir ; blur : flou du reflet en pixels.
export const GLOSS_LEVELS = Object.freeze([
  { id: 'mat', label: 'Mat', roughness: 0.62, clearcoat: 0, clearcoatRoughness: 0.6, reflectivity: 0, blur: 0 },
  { id: 'satine', label: 'Satiné', roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.3, reflectivity: 0.22, blur: 5 },
  { id: 'brillant', label: 'Brillant', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, reflectivity: 0.5, blur: 0.7 },
]);

export const LAYERS = Object.freeze([
  {
    id: 'vernis',
    label: 'Vernis de protection',
    color: '#e9dcc0',
    text: 'Protège des rayures, des taches et des UV. Il fixe l’aspect final : mat, satiné ou brillant.',
  },
  {
    id: 'deco',
    label: 'Couche décorative',
    color: '#c8a96a',
    text: 'La résine teintée est coulée et travaillée : effets métallisés, veines, paillettes ou quartz.',
  },
  {
    id: 'masse',
    label: 'Couche de masse',
    color: '#8a7a62',
    text: 'Résine autolissante qui donne l’épaisseur et une surface parfaitement plane.',
  },
  {
    id: 'primaire',
    label: 'Primaire d’accrochage',
    color: '#5d5448',
    text: 'Pénètre le support et garantit l’adhérence de toutes les couches suivantes.',
  },
  {
    id: 'support',
    label: 'Support préparé',
    color: '#3a3733',
    text: 'Béton ou chape poncé, dépoussiéré et réparé : la base d’un sol durable.',
  },
]);

export const STEPS = Object.freeze([
  { title: 'Visite & conseil', text: 'Nous venons voir le support, mesurer la surface et comprendre l’usage de la pièce.' },
  { title: 'Maquette 3D', text: 'Vous visualisez votre sol avant travaux : finition, teinte et brillance validées ensemble.' },
  { title: 'Préparation', text: 'Ponçage, réparation des fissures et dépoussiérage complet du support.' },
  { title: 'Application', text: 'Primaire, couche de masse puis couche décorative, appliqués dans les règles.' },
  { title: 'Finition', text: 'Pose du vernis de protection selon l’aspect choisi.' },
  { title: 'Réception', text: 'Séchage, contrôle avec vous et conseils d’entretien. Les délais exacts figurent au devis.' },
]);

export function findById(list, id) {
  return list.find((item) => item.id === id);
}
