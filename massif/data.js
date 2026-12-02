/* Massif — données : ingrédients, recettes, exercices.
   Valeurs nutritionnelles pour 100 g (ou 100 ml), arrondies, issues de tables courantes. */

const RAYONS = {
  fl: 'Fruits et légumes',
  viande: 'Viandes et poissons',
  frais: 'Rayon frais',
  cremerie: 'Crémerie et œufs',
  boulangerie: 'Boulangerie',
  epicerie: 'Épicerie',
  conserves: 'Conserves',
  surgeles: 'Surgelés',
};

// k = kcal / 100 g, p = protéines g / 100 g, r = rayon
// u = unité d'affichage { g: grammes par unité, s: singulier, pl: pluriel, step: pas d'arrondi, noshop: liste de courses en grammes }
const ING = {
  avoine:       { n: "Flocons d'avoine", k: 370, p: 13, r: 'epicerie' },
  lait:         { n: 'Lait demi-écrémé', k: 46, p: 3.3, r: 'cremerie', ml: true },
  banane:       { n: 'Banane', k: 90, p: 1.1, r: 'fl', u: { g: 120, s: 'banane', pl: 'bananes', step: 0.5 } },
  pomme:        { n: 'Pomme', k: 52, p: 0.3, r: 'fl', u: { g: 150, s: 'pomme', pl: 'pommes', step: 1 } },
  cacahuete:    { n: 'Beurre de cacahuète', k: 600, p: 25, r: 'epicerie' },
  oeuf:         { n: 'Œufs', k: 145, p: 12.5, r: 'cremerie', u: { g: 60, s: 'œuf', pl: 'œufs', step: 1 } },
  pain:         { n: 'Pain complet', k: 250, p: 9, r: 'boulangerie' },
  tortilla:     { n: 'Tortillas de blé', k: 300, p: 8.5, r: 'boulangerie', u: { g: 60, s: 'tortilla', pl: 'tortillas', step: 1 } },
  fromageblanc: { n: 'Fromage blanc', k: 75, p: 7.5, r: 'cremerie' },
  skyr:         { n: 'Skyr nature', k: 60, p: 10, r: 'cremerie' },
  yaourt:       { n: 'Yaourt nature', k: 60, p: 4, r: 'cremerie', u: { g: 125, s: 'yaourt', pl: 'yaourts', step: 1 } },
  emmental:     { n: 'Emmental râpé', k: 380, p: 28, r: 'cremerie' },
  miel:         { n: 'Miel', k: 320, p: 0.3, r: 'epicerie' },
  riz:          { n: 'Riz (cru)', k: 350, p: 7, r: 'epicerie' },
  pates:        { n: 'Pâtes (crues)', k: 355, p: 12.5, r: 'epicerie' },
  semoule:      { n: 'Semoule (crue)', k: 360, p: 12, r: 'epicerie' },
  lentilles:    { n: 'Lentilles corail (crues)', k: 340, p: 24, r: 'epicerie' },
  amandes:      { n: 'Amandes', k: 600, p: 21, r: 'epicerie' },
  cacao:        { n: 'Cacao non sucré', k: 380, p: 20, r: 'epicerie' },
  soja:         { n: 'Sauce soja', k: 60, p: 8, r: 'epicerie' },
  huile:        { n: "Huile d'olive", k: 900, p: 0, r: 'epicerie', u: { g: 10, s: 'c. à soupe', pl: 'c. à soupe', step: 0.5, noshop: true } },
  poulet:       { n: 'Blanc de poulet', k: 110, p: 23, r: 'viande' },
  steak:        { n: 'Steak haché 5 %', k: 125, p: 21, r: 'viande' },
  jambon:       { n: 'Jambon blanc', k: 115, p: 20, r: 'frais', u: { g: 45, s: 'tranche', pl: 'tranches', step: 1 } },
  tofu:         { n: 'Tofu ferme', k: 130, p: 13, r: 'frais' },
  thon:         { n: 'Thon au naturel (boîte)', k: 115, p: 26, r: 'conserves' },
  sardines:     { n: 'Sardines (boîte, égouttées)', k: 210, p: 24, r: 'conserves' },
  poischiches:  { n: 'Pois chiches (boîte, égouttés)', k: 130, p: 7, r: 'conserves' },
  haricots:     { n: 'Haricots rouges (boîte, égouttés)', k: 110, p: 8, r: 'conserves' },
  tomates:      { n: 'Tomates concassées (boîte)', k: 25, p: 1.2, r: 'conserves' },
  mais:         { n: 'Maïs (boîte)', k: 80, p: 2.5, r: 'conserves' },
  pdt:          { n: 'Pommes de terre', k: 80, p: 2, r: 'fl' },
  oignon:       { n: 'Oignon', k: 40, p: 1.2, r: 'fl' },
  carottes:     { n: 'Carottes', k: 40, p: 1, r: 'fl' },
  colin:        { n: 'Filets de colin', k: 80, p: 17, r: 'surgeles' },
  poelee:       { n: 'Poêlée de légumes', k: 50, p: 2.5, r: 'surgeles' },
  epinards:     { n: 'Épinards', k: 25, p: 3, r: 'surgeles' },
  fruitsrouges: { n: 'Fruits rouges', k: 45, p: 1, r: 'surgeles' },
};

const SLOTS = ['pdj', 'dej', 'col', 'din'];
const SLOT_NAMES = { pdj: 'Petit-déjeuner', dej: 'Déjeuner', col: 'Collation', din: 'Dîner' };
const SHARE = { pdj: 0.25, dej: 0.30, col: 0.15, din: 0.30 };

// ing : [ingrédient, quantité de base] (grammes/ml, ou nombre d'unités si l'ingrédient a une unité)
const RECIPES = [
  // Petit-déjeuner
  { id: 'pdj1', slot: 'pdj', n: 'Porridge banane-cacahuète', t: 8,
    ing: [['avoine', 80], ['lait', 300], ['banane', 1], ['cacahuete', 20]],
    steps: ["Fais chauffer le lait avec l'avoine 4 à 5 min en remuant.", 'Ajoute la banane en rondelles et le beurre de cacahuète.'] },
  { id: 'pdj2', slot: 'pdj', n: 'Œufs brouillés et tartines', t: 10,
    ing: [['oeuf', 3], ['pain', 80], ['emmental', 20], ['huile', 0.5]],
    steps: ['Bats les œufs, verse-les dans la poêle huilée à feu doux.', 'Remue sans arrêt, ajoute le fromage à la fin.', 'Sers avec le pain grillé.'] },
  { id: 'pdj3', slot: 'pdj', n: 'Bol skyr, avoine et fruits rouges', t: 3,
    ing: [['skyr', 250], ['avoine', 60], ['fruitsrouges', 100], ['miel', 15], ['amandes', 15]],
    steps: ['Mets le skyr dans un bol.', "Ajoute l'avoine, les fruits rouges (décongelés au micro-ondes 1 min), le miel et les amandes."] },
  { id: 'pdj4', slot: 'pdj', n: 'Overnight oats au cacao', t: 5,
    ing: [['avoine', 80], ['lait', 250], ['skyr', 100], ['cacao', 10], ['banane', 1], ['miel', 10]],
    steps: ["La veille : mélange l'avoine, le lait, le skyr, le cacao et le miel dans un bocal.", 'Le matin : ajoute la banane coupée.'] },
  { id: 'pdj5', slot: 'pdj', n: 'Tartines jambon-œuf', t: 8,
    ing: [['pain', 100], ['oeuf', 2], ['jambon', 1], ['emmental', 15], ['huile', 0.5]],
    steps: ['Fais cuire les œufs au plat.', 'Pose le jambon et le fromage sur le pain grillé, puis les œufs.'] },
  { id: 'pdj6', slot: 'pdj', n: 'Fromage blanc, banane et avoine', t: 3,
    ing: [['fromageblanc', 250], ['banane', 1], ['avoine', 50], ['cacahuete', 15]],
    steps: ["Mélange le fromage blanc et l'avoine.", 'Ajoute la banane en rondelles et le beurre de cacahuète.'] },

  // Déjeuner
  { id: 'dej1', slot: 'dej', n: 'Riz, poulet et légumes sautés', t: 20,
    ing: [['riz', 100], ['poulet', 150], ['poelee', 200], ['huile', 1], ['soja', 10]],
    steps: ['Fais cuire le riz.', 'Coupe le poulet en dés et fais-le dorer dans l’huile.', 'Ajoute les légumes et la sauce soja, laisse cuire 8 min.'] },
  { id: 'dej2', slot: 'dej', n: 'Pâtes au thon et à la tomate', t: 15,
    ing: [['pates', 110], ['thon', 140], ['tomates', 200], ['oignon', 50], ['huile', 1], ['emmental', 20]],
    steps: ['Fais cuire les pâtes.', 'Fais revenir l’oignon dans l’huile, ajoute les tomates 5 min puis le thon.', 'Mélange avec les pâtes et le fromage.'] },
  { id: 'dej3', slot: 'dej', n: 'Chili con carne', t: 25,
    ing: [['steak', 125], ['haricots', 150], ['riz', 80], ['tomates', 200], ['oignon', 50], ['huile', 0.5]],
    steps: ['Fais cuire le riz.', 'Fais revenir l’oignon et la viande hachée.', 'Ajoute tomates et haricots, laisse mijoter 10 min (cumin ou paprika si tu en as).'] },
  { id: 'dej4', slot: 'dej', n: 'Dhal de lentilles corail', t: 25,
    ing: [['lentilles', 90], ['riz', 70], ['tomates', 200], ['oignon', 50], ['epinards', 150], ['huile', 1]],
    steps: ['Fais revenir l’oignon dans l’huile.', 'Ajoute lentilles, tomates et 2 fois leur volume d’eau, 15 min à feu moyen.', 'Ajoute les épinards 3 min avant la fin. Sers avec le riz.'] },
  { id: 'dej5', slot: 'dej', n: 'Wraps poulet-maïs', t: 15,
    ing: [['tortilla', 2], ['poulet', 130], ['mais', 60], ['emmental', 30], ['carottes', 80], ['fromageblanc', 50]],
    steps: ['Fais cuire le poulet en lamelles.', 'Râpe les carottes.', 'Garnis les tortillas : fromage blanc, poulet, maïs, carottes, fromage. Roule.'] },
  { id: 'dej6', slot: 'dej', n: 'Semoule, pois chiches et œufs durs', t: 15,
    ing: [['semoule', 90], ['poischiches', 150], ['oeuf', 2], ['carottes', 100], ['huile', 1]],
    steps: ['Fais cuire les œufs 10 min dans l’eau bouillante.', 'Verse autant d’eau bouillante que de semoule, couvre 5 min.', 'Ajoute pois chiches, carottes râpées, huile et les œufs coupés.'] },
  { id: 'dej7', slot: 'dej', n: 'Parmentier express', t: 30,
    ing: [['pdt', 350], ['steak', 125], ['lait', 100], ['emmental', 25], ['oignon', 50]],
    steps: ['Fais cuire les pommes de terre et écrase-les avec le lait.', 'Fais revenir l’oignon et la viande.', 'Mets la viande dans un plat, la purée dessus, le fromage, puis 10 min au four.'] },

  // Collation
  { id: 'col1', slot: 'col', n: 'Tartine cacahuète-banane', t: 3,
    ing: [['pain', 60], ['cacahuete', 25], ['banane', 1]],
    steps: ['Tartine le beurre de cacahuète sur le pain.', 'Ajoute la banane en rondelles.'] },
  { id: 'col2', slot: 'col', n: 'Skyr, miel et amandes', t: 2,
    ing: [['skyr', 200], ['miel', 15], ['amandes', 20]],
    steps: ['Mélange le tout dans un bol.'] },
  { id: 'col3', slot: 'col', n: 'Shake maison banane-avoine', t: 5,
    ing: [['lait', 350], ['banane', 1], ['avoine', 40], ['cacahuete', 15]],
    steps: ['Mixe tout jusqu’à ce que ce soit lisse.', 'Fait maison, avec des aliments simples.'] },
  { id: 'col4', slot: 'col', n: 'Yaourt, pomme et amandes', t: 2,
    ing: [['yaourt', 1], ['pomme', 1], ['amandes', 25]],
    steps: ['Coupe la pomme et mange-la avec le yaourt et les amandes.'] },
  { id: 'col5', slot: 'col', n: 'Sandwich jambon-emmental', t: 3,
    ing: [['pain', 80], ['jambon', 2], ['emmental', 20]],
    steps: ['Garnis le pain de jambon et de fromage.'] },
  { id: 'col6', slot: 'col', n: 'Fromage blanc et fruits rouges', t: 3,
    ing: [['fromageblanc', 200], ['fruitsrouges', 100], ['avoine', 30], ['miel', 10]],
    steps: ['Mélange le fromage blanc, l’avoine et le miel.', 'Ajoute les fruits rouges décongelés.'] },

  // Dîner
  { id: 'din1', slot: 'din', n: 'Pâtes poulet-épinards', t: 20,
    ing: [['pates', 100], ['poulet', 130], ['epinards', 150], ['emmental', 20], ['huile', 1]],
    steps: ['Fais cuire les pâtes.', 'Fais dorer le poulet en dés dans l’huile, ajoute les épinards 5 min.', 'Mélange avec les pâtes et le fromage.'] },
  { id: 'din2', slot: 'din', n: 'Colin, pommes de terre et légumes', t: 25,
    ing: [['colin', 200], ['pdt', 350], ['poelee', 150], ['huile', 1.5]],
    steps: ['Fais cuire les pommes de terre à l’eau 20 min.', 'Fais cuire le colin à la poêle avec un peu d’huile, 4 min par face.', 'Réchauffe les légumes.'] },
  { id: 'din3', slot: 'din', n: 'Omelette aux pommes de terre', t: 25,
    ing: [['oeuf', 4], ['pdt', 300], ['oignon', 50], ['emmental', 20], ['huile', 1]],
    steps: ['Coupe les pommes de terre en fines rondelles, fais-les dorer avec l’oignon 15 min.', 'Verse les œufs battus et le fromage, couvre et laisse prendre à feu doux.'] },
  { id: 'din4', slot: 'din', n: 'Riz sauté au tofu', t: 20,
    ing: [['riz', 100], ['tofu', 200], ['poelee', 200], ['soja', 15], ['huile', 1]],
    steps: ['Fais cuire le riz.', 'Fais dorer le tofu en dés dans l’huile.', 'Ajoute légumes, riz et sauce soja, fais sauter 5 min.'] },
  { id: 'din5', slot: 'din', n: 'Pâtes sardines-tomate', t: 15,
    ing: [['pates', 100], ['sardines', 100], ['tomates', 200], ['oignon', 50]],
    steps: ['Fais cuire les pâtes.', 'Fais revenir l’oignon, ajoute les tomates 5 min puis les sardines émiettées.'] },
  { id: 'din6', slot: 'din', n: 'Steak haché, riz et légumes', t: 15,
    ing: [['steak', 125], ['riz', 90], ['poelee', 200], ['huile', 0.5]],
    steps: ['Fais cuire le riz.', 'Fais cuire le steak à la poêle et réchauffe les légumes.'] },
];

const ACTIVITY = {
  sedentaire: { f: 1.2, n: 'Sédentaire', d: 'Assis la plupart de la journée, peu de marche.' },
  leger:      { f: 1.375, n: 'Légèrement actif', d: 'Tu marches un peu chaque jour, ou du sport 1 à 2 fois par semaine.' },
  actif:      { f: 1.55, n: 'Actif', d: 'Debout souvent, ou du sport 3 à 5 fois par semaine.' },
  tresactif:  { f: 1.725, n: 'Très actif', d: 'Métier physique, ou du sport presque tous les jours.' },
};

/* Entraînement */
// Types de charge : bar = barre, db = haltère par main, machine, pack = sac à dos chargé
const KINDS = {
  bar:     { min: 20, round: 2.5, inc: 2.5 },
  db:      { min: 2, round: 2, inc: 2 },
  machine: { min: 5, round: 5, inc: 5 },
  pack:    { min: 3, round: 1, inc: 1 },
};

// type load : f = fraction du poids de corps au départ ; type reps : base/max ; type time : secondes
const EX = {
  // Salle
  squat:     { n: 'Squat à la barre', type: 'load', kind: 'bar', f: 0.5, sets: 3, reps: 8, tip: 'Pieds largeur d’épaules, descends en gardant le dos droit, cuisses parallèles au sol.' },
  bench:     { n: 'Développé couché', type: 'load', kind: 'bar', f: 0.4, sets: 3, reps: 8, tip: 'Omoplates serrées, descends la barre au bas des pectoraux, pousse.' },
  rowdb:     { n: 'Rowing haltère', type: 'load', kind: 'db', f: 0.15, sets: 3, reps: 10, unit: 'par bras', tip: 'Un genou sur le banc, tire le coude vers la hanche.' },
  ohp:       { n: 'Développé épaules haltères', type: 'load', kind: 'db', f: 0.1, sets: 3, reps: 10, unit: 'par main', tip: 'Assis, dos contre le dossier, pousse au-dessus de la tête.' },
  rdl:       { n: 'Soulevé de terre jambes tendues', type: 'load', kind: 'bar', f: 0.5, sets: 3, reps: 10, tip: 'Genoux légèrement fléchis, pousse les fesses en arrière, dos plat.' },
  latpull:   { n: 'Tirage vertical', type: 'load', kind: 'machine', f: 0.45, sets: 3, reps: 10, tip: 'Tire la barre vers le haut de la poitrine, coudes vers le bas.' },
  incline:   { n: 'Développé incliné haltères', type: 'load', kind: 'db', f: 0.12, sets: 3, reps: 10, unit: 'par main', tip: 'Banc à 30°, descends les haltères au niveau de la poitrine.' },
  lunges:    { n: 'Fentes haltères', type: 'load', kind: 'db', f: 0.1, sets: 3, reps: 10, unit: 'par main', repsNote: 'par jambe', tip: 'Grand pas en avant, le genou arrière frôle le sol.' },
  curl:      { n: 'Curl biceps haltères', type: 'load', kind: 'db', f: 0.08, sets: 3, reps: 12, unit: 'par main', tip: 'Coudes collés au corps, monte sans balancer.' },
  legpress:  { n: 'Presse à cuisses', type: 'load', kind: 'machine', f: 1, sets: 3, reps: 10, tip: 'Pieds largeur d’épaules, descends jusqu’à 90° aux genoux.' },
  seatrow:   { n: 'Tirage horizontal assis', type: 'load', kind: 'machine', f: 0.4, sets: 3, reps: 10, tip: 'Dos droit, tire la poignée vers le nombril.' },
  hipthrust: { n: 'Hip thrust à la barre', type: 'load', kind: 'bar', f: 0.6, sets: 3, reps: 10, tip: 'Haut du dos sur le banc, pousse les hanches vers le plafond.' },
  triceps:   { n: 'Extension triceps à la poulie', type: 'load', kind: 'machine', f: 0.15, sets: 3, reps: 12, tip: 'Coudes fixes, pousse la corde vers le bas.' },
  lateral:   { n: 'Élévations latérales', type: 'load', kind: 'db', f: 0.05, sets: 3, reps: 12, unit: 'par main', tip: 'Monte les bras sur les côtés jusqu’à hauteur d’épaules.' },
  plank:     { n: 'Gainage planche', type: 'time', sets: 3, base: 30, max: 60, tip: 'Sur les avant-bras, corps bien aligné, serre les abdos.' },
  // Maison
  pushup:    { n: 'Pompes', type: 'reps', sets: 3, base: 8, baseF: 6, max: 20, harder: 'pompes pieds surélevés sur une chaise', tip: 'Trop dur ? Fais-les sur les genoux.' },
  squatbw:   { n: 'Squat au poids du corps', type: 'reps', sets: 3, base: 15, max: 30, harder: 'squat sauté ou squat bulgare', tip: 'Descends lentement, remonte en poussant dans les talons.' },
  lunge:     { n: 'Fentes alternées', type: 'reps', sets: 3, base: 10, max: 20, repsNote: 'par jambe', harder: 'fentes avec un sac à dos chargé', tip: 'Grand pas en avant, buste droit.' },
  tablerow:  { n: 'Tirage sous une table', type: 'reps', sets: 3, base: 6, max: 15, harder: 'pieds posés sur une chaise', tip: 'Allongé sous une table solide, tire ta poitrine vers le bord.' },
  pike:      { n: 'Pompes piquées', type: 'reps', sets: 3, base: 6, baseF: 5, max: 15, harder: 'pieds surélevés sur une chaise', tip: 'Fesses en l’air, descends la tête vers le sol entre tes mains.' },
  bridge:    { n: 'Pont fessier', type: 'reps', sets: 3, base: 15, max: 30, harder: 'pont fessier sur une jambe', tip: 'Allongé sur le dos, pousse les hanches vers le haut.' },
  dips:      { n: 'Dips sur chaise', type: 'reps', sets: 3, base: 8, baseF: 6, max: 20, harder: 'jambes tendues, pieds sur une autre chaise', tip: 'Mains sur le bord d’une chaise stable, descends les fesses vers le sol.' },
  packrow:   { n: 'Rowing avec sac à dos', type: 'load', kind: 'pack', f: 0.1, sets: 3, reps: 12, tip: 'Remplis un sac de livres ou de bouteilles, penche-toi en avant, tire-le vers le ventre.' },
  bulgarian: { n: 'Squat bulgare', type: 'reps', sets: 3, base: 8, max: 15, repsNote: 'par jambe', harder: 'avec un sac à dos chargé', tip: 'Pied arrière sur une chaise, descends sur la jambe avant.' },
  superman:  { n: 'Superman', type: 'reps', sets: 3, base: 12, max: 20, harder: 'tenir 3 s en haut à chaque répétition', tip: 'Allongé sur le ventre, décolle bras et jambes en même temps.' },
};

const SESSIONS = {
  salle: {
    A:  { n: 'Full body A', ex: ['squat', 'bench', 'rowdb', 'plank'] },
    B:  { n: 'Full body B', ex: ['rdl', 'latpull', 'incline', 'lunges', 'curl'] },
    C:  { n: 'Full body C', ex: ['legpress', 'ohp', 'seatrow', 'hipthrust', 'lateral'] },
    HA: { n: 'Haut du corps A', ex: ['bench', 'rowdb', 'ohp', 'curl', 'triceps'] },
    BA: { n: 'Bas du corps A', ex: ['squat', 'rdl', 'lunges', 'plank'] },
    HB: { n: 'Haut du corps B', ex: ['incline', 'latpull', 'seatrow', 'lateral', 'curl'] },
    BB: { n: 'Bas du corps B', ex: ['legpress', 'hipthrust', 'lunges', 'plank'] },
  },
  maison: {
    A:  { n: 'Full body A', ex: ['squatbw', 'pushup', 'tablerow', 'bridge', 'plank'] },
    B:  { n: 'Full body B', ex: ['lunge', 'pike', 'packrow', 'dips', 'superman'] },
    C:  { n: 'Full body C', ex: ['bulgarian', 'pushup', 'packrow', 'bridge', 'plank'] },
    HA: { n: 'Haut du corps A', ex: ['pushup', 'tablerow', 'pike', 'dips'] },
    BA: { n: 'Bas du corps A', ex: ['squatbw', 'bridge', 'lunge', 'plank'] },
    HB: { n: 'Haut du corps B', ex: ['pushup', 'packrow', 'pike', 'superman'] },
    BB: { n: 'Bas du corps B', ex: ['bulgarian', 'bridge', 'squatbw', 'plank'] },
  },
};

// Lundi = 0 … Dimanche = 6
const SCHEDULES = {
  2: ['A', null, null, 'B', null, null, null],
  3: ['A', null, 'B', null, 'C', null, null],
  4: ['HA', 'BA', null, 'HB', 'BB', null, null],
};
