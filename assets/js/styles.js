// Catalogue des rendus EPO LUXURY, tirés de chantiers réels.
// `photos` : réalisations (assets/img/realisations), avec leurs dimensions.
// `look` : réglages 3D. `texture` = photo du sol redressée (assets/textures) ;
// sinon le sol est généré à partir de `finish`, `base` et `accent`.

export const FAMILIES = Object.freeze([
  { id: 'tous', label: 'Tous' },
  { id: 'marbre', label: 'Marbre' },
  { id: 'metallise', label: 'Métallisé' },
  { id: 'couleur', label: 'Couleur' },
  { id: 'paillettes', label: 'Paillettes' },
]);

const photo = (name, width, height, alt) => Object.freeze({ src: `assets/img/realisations/${name}.jpg`, width, height, alt });

export const STYLES = Object.freeze([
  {
    id: 'blanc-noir',
    name: 'Marbre blanc & noir',
    family: 'marbre',
    tagline: 'Le grand classique, version résine.',
    description: 'Des veines noires profondes tracées à la main sur un blanc pur. L’allure d’un marbre de luxe, d’un seul tenant, sans aucun joint.',
    idealFor: ['Séjour', 'Salle de bain', 'Escalier'],
    photos: [
      photo('blanc-noir-puits-de-lumiere', 1206, 834, 'Séjour sous verrière, sol blanc à veines noires'),
      photo('blanc-noir-sejour', 1206, 857, 'Grand séjour ouvert, sol blanc et veines noires'),
      photo('blanc-noir-salle-de-bain', 1126, 1400, 'Salle de bain, sol blanc veiné de noir'),
      photo('blanc-noir-escalier', 1206, 1108, 'Palier et escalier en résine blanche veinée de noir'),
    ],
    look: { texture: 'blanc-noir', tileMeters: 4.5, metalness: 0, base: '#f2f1ee', accent: '#111111', textureSoften: 2 },
  },
  {
    id: 'blanc-veine',
    name: 'Blanc veiné gris & cuivre',
    family: 'marbre',
    tagline: 'La douceur d’un marbre clair.',
    description: 'Un blanc lumineux traversé de fines veines grises et cuivrées. Il agrandit l’espace et reflète la lumière comme un miroir.',
    idealFor: ['Séjour', 'Entrée', 'Bureau'],
    photos: [photo('blanc-veine-sejour', 1400, 1050, 'Séjour lumineux, sol blanc veiné de gris et de cuivre')],
    look: { texture: 'blanc-veine', tileMeters: 3, metalness: 0, base: '#f4f3f0', accent: '#8a8f98' },
  },
  {
    id: 'rose',
    name: 'Marbre rosé',
    family: 'marbre',
    tagline: 'Chaleureux et unique.',
    description: 'Des nuances rose poudré et bronze, mêlées de blanc nacré. Chaque coulée est différente : votre sol n’existe qu’une fois.',
    idealFor: ['Chambre', 'Dressing', 'Salon'],
    photos: [
      photo('rose-chambre-1', 1050, 1400, 'Chambre, sol marbré rosé et bronze'),
      photo('rose-chambre-2', 1050, 1400, 'Chambre, sol marbré rosé très brillant'),
    ],
    look: { texture: 'rose', tileMeters: 2.6, metalness: 0.25, base: '#d9c9bf', accent: '#8a5a48' },
  },
  {
    id: 'blanc-nuage',
    name: 'Blanc nuagé',
    family: 'marbre',
    tagline: 'Tout en légèreté.',
    description: 'Un fond blanc travaillé de touches taupe et grises, comme des nuages. Discret, raffiné, facile à vivre.',
    idealFor: ['Chambre', 'Séjour', 'Cabinet'],
    photos: [
      photo('blanc-nuage-1', 1346, 1400, 'Pièce blanche, sol blanc nuagé de taupe'),
      photo('blanc-nuage-2', 1313, 1400, 'Sol blanc nuagé sous spots'),
    ],
    look: { texture: 'blanc-nuage', tileMeters: 2.8, metalness: 0.1, base: '#f1efea', accent: '#9a8f80' },
  },
  {
    id: 'gris-fluide',
    name: 'Gris & blanc fluide',
    family: 'marbre',
    tagline: 'Du mouvement sous vos pieds.',
    description: 'Des coulées grises et blanches travaillées en vagues, ponctuées d’éclats noirs. Un sol vivant, très graphique.',
    idealFor: ['Couloir', 'Séjour', 'Local commercial'],
    photos: [
      photo('gris-fluide-couloir', 1097, 1400, 'Long couloir, sol gris et blanc en coulées'),
      photo('gris-fluide-salle', 960, 1262, 'Pièce aux murs anthracite, sol gris marbré'),
      photo('gris-fluide-application', 1050, 1400, 'Application en cours d’un sol noir et blanc'),
    ],
    look: { texture: 'gris-fluide', tileMeters: 3, metalness: 0.1, base: '#d7d8da', accent: '#2b2d31' },
  },
  {
    id: 'gris-argent',
    name: 'Gris argent métallisé',
    family: 'metallise',
    tagline: 'Reflets d’acier.',
    description: 'Des pigments métalliques argentés qui changent d’aspect selon la lumière. Moderne et très résistant.',
    idealFor: ['Bureau', 'Garage', 'Loft'],
    photos: [photo('gris-argent', 1400, 1050, 'Pièce au soleil, sol gris argent métallisé')],
    look: { texture: 'gris-argent', tileMeters: 3.4, metalness: 0.55, base: '#8f9396', accent: '#3d4044' },
  },
  {
    id: 'noir-or',
    name: 'Noir & or',
    family: 'metallise',
    tagline: 'Le luxe, sans compromis.',
    description: 'Un noir profond traversé de coulées d’or et de blanc. Un effet miroir spectaculaire, pour une pièce qui ne laisse personne indifférent.',
    idealFor: ['Salon', 'Bar', 'Boutique'],
    photos: [photo('noir-or', 1137, 1400, 'Pièce aux murs jaunes, sol noir et or effet miroir')],
    look: { finish: 'metallise', metalness: 0.55, base: '#0c0c0c', accent: '#d39b1c' },
  },
  {
    id: 'cuivre',
    name: 'Cuivre métallisé',
    family: 'metallise',
    tagline: 'Chaud comme le feu.',
    description: 'Des tons cuivre et caramel nuancés de noir, avec une profondeur presque liquide. Un sol chaleureux et unique.',
    idealFor: ['Entrée', 'Cuisine', 'Restaurant'],
    photos: [photo('cuivre', 1400, 1050, 'Entrée, sol cuivre métallisé très brillant')],
    look: { finish: 'metallise', metalness: 0.6, base: '#5e2a0c', accent: '#e38d2e' },
  },
  {
    id: 'noir-vert',
    name: 'Noir & vert',
    family: 'metallise',
    tagline: 'Un sol qui a du caractère.',
    description: 'Des cellules vert vif qui éclosent dans un noir miroir. Une finition audacieuse, pour ceux qui veulent marquer les esprits.',
    idealFor: ['Cuisine', 'Studio', 'Commerce'],
    photos: [photo('noir-vert', 1050, 1400, 'Cuisine en rénovation, sol noir et vert miroir')],
    look: { texture: 'noir-vert', tileMeters: 2.4, metalness: 0.3, base: '#0b0f0b', accent: '#3fbf4a' },
  },
  {
    id: 'emeraude',
    name: 'Vert émeraude miroir',
    family: 'couleur',
    tagline: 'Comme une eau profonde.',
    description: 'Une teinte émeraude intense avec un effet miroir total : le décor se reflète dans le sol comme à la surface de l’eau.',
    idealFor: ['Salon de coiffure', 'Boutique', 'Spa'],
    photos: [photo('emeraude-salon-coiffure', 1052, 1400, 'Salon de coiffure, sol vert émeraude effet miroir')],
    look: { finish: 'metallise', metalness: 0.35, base: '#0d4a40', accent: '#1f8a74' },
  },
  {
    id: 'sable-bleu',
    name: 'Sable & veines bleues',
    family: 'couleur',
    tagline: 'Votre couleur, vos veines.',
    description: 'Un fond sable chaud et des veines bleu roi : la preuve qu’on peut associer toutes les couleurs, selon votre projet.',
    idealFor: ['Chambre d’enfant', 'Cuisine', 'Atelier'],
    photos: [photo('sable-bleu', 1109, 1400, 'Pièce aux murs jaunes, sol sable veiné de bleu')],
    look: { finish: 'marbre', metalness: 0, base: '#c9b27a', accent: '#1f2fb5' },
  },
  {
    id: 'paillettes',
    name: 'Paillettes gris anthracite',
    family: 'paillettes',
    tagline: 'Le sol qui ne craint rien.',
    description: 'Des paillettes colorées semées dans la résine : antidérapant, résistant aux chocs et aux produits. Le choix des garages et ateliers.',
    idealFor: ['Garage', 'Atelier', 'Entrepôt'],
    photos: [photo('paillettes-garage', 1024, 768, 'Grand garage, sol à paillettes gris anthracite')],
    look: { finish: 'paillettes', metalness: 0.05, base: '#3a3b3e', accent: '#d9d9d9' },
  },
].map((style) => Object.freeze(style)));

// Rendu photoréaliste Blender (tools/blender/render-all.mjs), affiché après les photos.
export const RENDER_SIZE = Object.freeze({ width: 1080, height: 1350 });

/** Images du rendu 3D photoréaliste d'un style : la pièce entière, un gros plan rasant du sol, puis la pièce le soir. */
export function rendersOf(style) {
  return Object.freeze([
    Object.freeze({
      src: `assets/img/rendus-3d/${style.id}.jpg`,
      ...RENDER_SIZE,
      alt: `Rendu 3D photoréaliste : ${style.name} dans une pièce meublée et lumineuse`,
      isRender: true,
      tag: 'Rendu 3D · non contractuel',
      mood: 'jour',
    }),
    Object.freeze({
      src: `assets/img/rendus-3d/${style.id}-detail.jpg`,
      ...RENDER_SIZE,
      alt: `Rendu 3D, gros plan : reflets et profondeur de la résine ${style.name}`,
      isRender: true,
      tag: 'Rendu 3D · gros plan',
      mood: 'jour',
    }),
    Object.freeze({
      src: `assets/img/rendus-3d/${style.id}-soir.jpg`,
      ...RENDER_SIZE,
      alt: `Rendu 3D, ambiance du soir : la résine ${style.name} sous les spots et les lampes`,
      isRender: true,
      tag: 'Rendu 3D · ambiance du soir',
      mood: 'soir',
    }),
  ]);
}

export function findStyle(id) {
  return STYLES.find((style) => style.id === id);
}

/** Paramètres de configurateur pour afficher un style en 3D. */
export function styleToConfig(style) {
  return {
    style: style.id,
    finish: style.look.finish ?? 'marbre',
    base: style.look.base,
    accent: style.look.accent,
    gloss: 'brillant',
  };
}

/** Position de la première image de rendu dans l'ambiance demandée ('jour' ou 'soir'), ou -1. */
export function moodIndex(images, mood) {
  return images.findIndex((image) => image.isRender && image.mood === mood);
}
