// Programmes officiels en vigueur (année 2026-2027), résumés pour l'appli.
// Sources : BO n° 41 du 31-10-2024 (français et maths cycle 2), BO n° 16 du 17-4-2025 (français et maths cycle 3),
// BO n° 10 du 5-3-2026 (français et maths cycle 4, en 5e depuis la rentrée 2026), BO n° 24 du 13-6-2024 (EMC),
// programmes de 2015 modifiés en 2018 et 2020 pour les autres matières (questionner le monde, histoire-géographie,
// sciences, technologie, langues, musique). Ivrith et Kodech n'ont pas de programme national : c'est l'école qui le fixe.
// Format : PROGRAMME[classe][matière] = { src, parties: [[titre, [notions…]]], periodes: { 1: "…", … } }

const P = (src, parties, periodes) => ({ src, parties, ...(periodes ? { periodes } : {}) });

const QLM_CP = "Questionner le monde, cycle 2 (programme 2020)";
const EMC_24 = "EMC, nouveau programme (BO n° 24 du 13 juin 2024)";

export const PROGRAMME = {
  CP: {
    "Français": P("Français cycle 2, nouveau programme (BO n° 41 du 31-10-2024), en CP depuis la rentrée 2025", [
      ["Lecture : identifier les mots", ["Les correspondances lettres-sons (CGP), environ 2 nouvelles par semaine", "Déchiffrer des syllabes, des mots puis des phrases", "Lire sans hésiter les mots fréquents (le, la, ami, rire, lune…)", "Lire environ 30 mots par minute en fin d'année"]],
      ["Lire à voix haute", ["Lire syllabes, mots et phrases à voix haute", "Lire un texte préparé (50 mots par minute après préparation)", "Commencer à lire avec expression"]],
      ["Comprendre un texte", ["Dire de quoi parle le texte", "Deviner le sens d'un mot inconnu", "Savoir qui est désigné par il, elle, le…", "Trouver une information qui n'est pas écrite (inférence simple)", "Justifier sa réponse avec le texte"]],
      ["Devenir lecteur", ["Lire 5 à 10 livres dans l'année", "Reconnaître les personnages types (le loup, la sorcière, le héros…)"]],
      ["Écriture", ["Écrire les lettres minuscules en cursive et les enchaîner", "Écrire sous dictée des syllabes, des mots puis des phrases (une dictée par semaine)", "Les lettres muettes apprises", "Copier un mot, une phrase et se relire", "Écrire un petit texte de 1 à 5 lignes"]],
      ["Oral", ["Écouter et retenir une consigne", "Raconter, décrire, expliquer", "Réciter un poème", "Attendre son tour pour parler, donner son avis"]],
      ["Vocabulaire", ["Les mots d'un même thème, les familles de mots", "Les synonymes et les contraires", "Commencer à utiliser un dictionnaire", "Les accents (é, è, ê)"]],
      ["Grammaire et orthographe", ["La phrase : majuscule et point", "Phrase déclarative, interrogative, impérative", "Masculin et féminin", "Singulier et pluriel", "Les accords dans le groupe nominal (le petit chat / les petits chats)", "Être et avoir au présent"]],
    ], { 1: "12 à 15 correspondances lettres-sons ; déchiffrer syllabes et mots ; copier une phrase avec l'aide du maître", 2: "Dictées de lettres, syllabes, mots puis phrases ; lettres muettes ; petits écrits de 1 à 5 lignes ; 25 à 30 correspondances vers le milieu d'année", 3: "Comprendre des textes qu'il déchiffre seul", 4: "Copie de phrases plus longues", 5: "Lire environ 30 mots par minute ; consolider" }),
    "Maths": P("Mathématiques cycle 2, nouveau programme (BO n° 41 du 31-10-2024), en CP depuis la rentrée 2025", [
      ["Les nombres jusqu'à 100", ["Dénombrer et comparer des collections", "Suite écrite et orale des nombres jusqu'à 100", "Dizaines et unités", "Comparer, ranger : =, < et >", "Placer un nombre sur une ligne graduée", "Les nombres ordinaux jusqu'à vingtième"]],
      ["Les opérations", ["Le sens de l'addition et de la soustraction", "Les signes +, − et =", "L'addition posée en colonnes", "Le sens de la multiplication"]],
      ["Calcul mental", ["Les tables d'addition dans les deux sens", "Doubles et moitiés", "Ajouter ou enlever 1, 2, 10, des dizaines", "Le complément à la dizaine", "Ajouter 9", "La moitié d'un nombre pair"]],
      ["Résolution de problèmes", ["Problèmes d'addition « parties-tout »", "Problèmes en deux étapes (jusqu'à 30)", "Problèmes de multiplication simples (jusqu'à 30)"]],
      ["Grandeurs et mesures", ["Long, court : comparer des longueurs", "Mesurer avec une règle en cm ; 1 m = 100 cm", "Lourd, léger : comparer des masses", "La monnaie : pièces, billets, rendre la monnaie", "Lire les heures entières"]],
      ["Espace et géométrie", ["Reconnaître cube, boule, pavé", "Carré, rectangle, triangle, cercle", "Tracer à la règle", "Se repérer : devant, derrière, gauche, droite, quadrillage"]],
      ["Données", ["Lire et remplir un tableau simple"]],
    ], { 1: "Dizaines et unités dès le début ; tables d'addition réintroduites", 2: "Nombres jusqu'à 59 ; tables d'addition ; monnaie (période 2 ou 3)", 3: "Nombres jusqu'à 100 ; soustractions en cassant les dizaines", 4: "Addition posée (période 4 ou 5)", 5: "Consolider les nombres jusqu'à 100 et l'addition posée" }),
    "Histoire": P(QLM_CP + " : se situer dans le temps", [["Se situer dans le temps", ["Avant, après, pendant", "La journée, la semaine, le mois, l'année", "Le calendrier et les saisons", "L'alternance jour-nuit", "Une frise de la journée ou de la semaine", "Les générations dans la famille"]]]),
    "Géographie": P(QLM_CP + " : se situer dans l'espace", [["Se situer dans l'espace", ["Se repérer dans l'école et la classe", "Lire un plan simple de la classe ou de l'école", "Gauche, droite, devant, derrière", "Son quartier, sa ville", "Comparer des paysages proches et lointains"]]]),
    "SVT": P(QLM_CP + " : le monde du vivant", [["Le vivant", ["Ce qui est vivant et ce qui ne l'est pas", "Naître, grandir, se nourrir, mourir", "Les besoins des plantes et des animaux", "Le corps : hygiène, sommeil, alimentation, les dents"]], ["La matière", ["L'eau : solide (glace) et liquide", "L'air existe"]]]),
    "Technologie": P(QLM_CP + " : les objets", [["Les objets", ["À quoi sert un objet, de quoi il est fait", "Utiliser des objets simples en sécurité", "Monter et démonter un objet simple"]]]),
    "EMC": P(EMC_24, [["Connaissance et maîtrise de soi", ["Comprendre ses émotions", "L'empathie", "La confiance en soi"]], ["Règles collectives", ["Respecter les règles de l'école", "Les droits et devoirs de l'élève", "Les droits de l'enfant (CIDE 1989)", "La sécurité à pied (APER)", "Respecter l'environnement et le vivant"]], ["Hygiène et intimité", ["Les règles d'hygiène", "L'intimité"]], ["Intégrité et protection", ["Égalité entre filles et garçons", "Le droit d'être protégé"]], ["La République", ["Le drapeau français", "La Marseillaise"]]]),
    "Anglais": P("Langues vivantes cycle 2 (programme 2020), à l'oral", [["Comprendre et parler", ["Saluer, se présenter (Hello, my name is…)", "Les couleurs", "Les nombres jusqu'à 10 ou 20", "Les animaux, la famille, le corps", "Comptines et chansons", "Comprendre des consignes simples de la classe"]]]),
    "Musique": P("Éducation musicale cycle 2 (programme 2020)", [["Chanter", ["Chanter juste et en rythme", "Mémoriser des comptines et des chansons"]], ["Écouter", ["Reconnaître des sons : aigu/grave, fort/doux, lent/rapide", "Reconnaître quelques instruments"]], ["Créer", ["Inventer des rythmes avec le corps ou des objets"]]]),
  },
  CM2: {
    "Français": P("Français cycle 3, nouveau programme (BO n° 16 du 17-4-2025), en CM2 depuis la rentrée 2026", [
      ["Lecture", ["Lire avec fluidité : 120 mots par minute en moyenne", "Lire à voix haute avec expression un texte préparé", "Comprendre seul des textes longs : l'explicite et l'implicite", "Reconnaître les grands genres littéraires", "Lire un document composite (texte, image, schéma)", "Lire au moins 7 œuvres complètes dans l'année"]],
      ["Culture littéraire", ["Héros et héroïnes", "Le merveilleux et l'étrange", "Imaginer et vivre d'autres vies", "Comprendre et interroger la morale", "Savourer les mots en poésie", "Se découvrir dans le rapport aux autres"]],
      ["Écriture", ["Copier sans erreur", "Reformuler une leçon, en phrases ou en schéma", "Décrire, faire dialoguer des personnages, donner un avis nuancé", "Écrire la suite d'un texte", "Utiliser le brouillon et améliorer son texte"]],
      ["Oral", ["Écouter une interview ou un reportage", "Raconter, expliquer, argumenter", "Débattre en respectant les règles"]],
      ["Vocabulaire", ["Comprendre un mot inconnu (contexte, préfixe, radical, suffixe)", "Utiliser le dictionnaire", "Les sens d'un mot (polysémie)", "Les familles de mots"]],
      ["Grammaire", ["Sujet (y compris inversé), groupe verbal, compléments", "COD, COI, attribut du sujet", "Compléments circonstanciels de temps, de lieu, de cause", "Prépositions, conjonctions de subordination, pronoms", "Le groupe nominal : adjectif, complément du nom", "Épithète et attribut", "Phrase simple et phrase complexe"]],
      ["Orthographe", ["Les accords dans le groupe nominal", "L'accord sujet-verbe (sujet inversé, attribut)", "Le participe passé avec être et avec avoir (COD)", "Les mots fréquents et leurs régularités", "Dictées régulières chaque semaine"]],
      ["Conjugaison", ["Passé simple et plus-que-parfait : être, avoir, 1er et 2e groupes", "Verbes faire, aller, dire, venir, pouvoir, voir, vouloir, prendre", "Les temps composés (auxiliaire + participe passé)", "La négation aux temps composés", "Les temps du récit et les temps du discours"]],
    ]),
    "Maths": P("Mathématiques cycle 3, nouveau programme (BO n° 16 du 17-4-2025), en CM2 depuis la rentrée 2026", [
      ["Nombres entiers", ["Les nombres jusqu'au milliard (999 999 999)", "Valeur de position des chiffres", "Ranger, placer sur une droite graduée", "Multiples et diviseurs", "Critères de divisibilité par 2, 5 et 10"]],
      ["Fractions", ["Fractions jusqu'à 60 (fractions décimales /10, /100, /1000)", "Écrire une fraction supérieure à 1 : entier + fraction", "Comparer, additionner, soustraire des fractions", "Entier × fraction", "Fraction d'une quantité"]],
      ["Nombres décimaux", ["Jusqu'aux millièmes", "Passer de l'écriture fractionnaire à l'écriture décimale", "Comparer, arrondir, placer sur une droite graduée"]],
      ["Calcul mental", ["× et ÷ par 10, 100, 1 000", "Double et moitié de décimaux", "× 5 et × 50, ÷ 4 et ÷ 8", "Ajouter ou soustraire 9, 19, 99…"]],
      ["Opérations", ["Estimer un résultat", "Calculs avec parenthèses", "Décimal × entier", "La division décimale par un nombre à un chiffre"]],
      ["Problèmes et algèbre", ["Problèmes additifs, multiplicatifs, mixtes (au moins 10 par semaine)", "Le nombre manquant dans une égalité", "Suites de nombres et motifs qui évoluent", "Programmes de calcul"]],
      ["Grandeurs et mesures", ["Les aires : cm², dm², m² et conversions", "Aire du carré et du rectangle", "Les angles : vocabulaire, mesure en degrés (angle droit = 90°)", "Heures, minutes, secondes et durées"]],
      ["Espace et géométrie", ["Perpendiculaires et parallèles", "Cercle et disque", "Trapèze, pentagone, hexagone", "Construire des figures", "La symétrie sur quadrillage", "Cube, pavé, pyramide, prisme ; patrons ; perspective", "Se déplacer sur un plan, programmer un déplacement"]],
      ["Données et probabilités", ["Tableaux et graphiques", "Le hasard : possible, impossible, certain"]],
    ], { 1: "Nombres entiers jusqu'à six chiffres ; fractions et décimaux dès le début", 2: "Nombres entiers jusqu'à six chiffres" }),
    "Histoire": P("Histoire cycle 3 (programme 2020), CM2", [
      ["Le temps de la République", ["1892 : la République fête ses 100 ans", "L'école primaire au temps de Jules Ferry", "Des républicains, des républicaines : le droit de vote des femmes"]],
      ["L'âge industriel en France", ["Énergies et machines", "Le travail à la mine, à l'usine, à l'atelier, au grand magasin", "La ville industrielle", "Le monde rural"]],
      ["La France, des guerres mondiales à l'Union européenne", ["Les deux guerres mondiales au XXe siècle", "La construction européenne"]],
    ]),
    "Géographie": P("Géographie cycle 3 (programme 2020), CM2", [
      ["Se déplacer", ["Se déplacer au quotidien en France", "Se déplacer au quotidien dans un autre lieu du monde", "Se déplacer de ville en ville, en France, en Europe et dans le monde"]],
      ["Communiquer d'un bout à l'autre du monde grâce à Internet", ["Un monde de réseaux", "Un habitant connecté au monde", "Des habitants inégalement connectés"]],
      ["Mieux habiter", ["La nature en ville", "Recycler", "Habiter un écoquartier"]],
    ]),
    "SVT": P("Sciences et technologie cycle 3 (programme 2020), partie vivant et Terre", [
      ["Le vivant", ["Classer les êtres vivants", "Les besoins alimentaires de l'être humain, l'origine des aliments", "Le développement des êtres vivants, la puberté", "Les fonctions de nutrition"]],
      ["La planète Terre", ["La Terre dans le système solaire (jour, nuit, saisons)", "Les êtres vivants dans leur milieu", "Les séismes, les volcans, les risques naturels"]],
    ]),
    "Technologie": P("Sciences et technologie cycle 3 (programme 2020), partie matière et objets", [
      ["Matière, mouvement, énergie", ["Les états de la matière et les mélanges", "Les sources et les formes d'énergie", "Décrire un mouvement, la vitesse", "Le signal et l'information"]],
      ["Matériaux et objets techniques", ["L'évolution d'un objet dans le temps", "Comment fonctionne un objet", "Les familles de matériaux", "Concevoir et fabriquer un objet", "Les objets numériques, programmer"]],
    ]),
    "EMC": P(EMC_24 + ", CM2", [["Citoyenneté", ["Les devoirs du citoyen (respecter les lois, payer l'impôt)", "Protéger l'environnement, un devoir civique", "Les symboles de la République"]], ["Libertés et droits fondamentaux", ["La liberté d'expression dans le cadre de la loi", "Le droit de vivre dans un environnement sain"]], ["Respecter les droits de tous", ["Les discriminations", "Les stéréotypes"]], ["L'École laïque", ["La laïcité"]]]),
    "Anglais": P("Langues vivantes cycle 3 (programme 2020), niveau A1", [["La personne et la vie quotidienne", ["Se présenter, la famille, le corps", "L'école, les loisirs, la maison", "Les jours, les mois, l'heure, la météo"]], ["Repères culturels", ["Les pays anglophones, fêtes et traditions"]], ["L'imaginaire", ["Contes, comptines, albums"]], ["Grammaire", ["Présent simple et be + -ing", "Can, have got", "Les pronoms, le pluriel, les questions (What, Where, How many…)"]]]),
    "Musique": P("Éducation musicale cycle 3 (programme 2020)", [["Chanter et interpréter", ["Chanter à plusieurs voix, en canon"]], ["Écouter, comparer, commenter", ["Reconnaître instruments, styles, époques", "Le vocabulaire : tempo, nuances, timbre"]], ["Créer", ["Inventer et jouer un rythme ou une courte mélodie"]]]),
  },
  "5e": {
    "Français": P("Français cycle 4, nouveau programme (BO n° 10 du 5-3-2026), en 5e depuis la rentrée 2026", [
      ["Lecture et littérature", ["Devenir héros ou héroïne : le récit", "Voyager en poésie", "Jouer au théâtre : la société sens dessus dessous", "Des histoires pour plaire et instruire : contes et fables", "Lire à voix haute une vingtaine de lignes, réciter un texte"]],
      ["Écriture", ["Écrits de travail : listes, synthèses, idée principale", "Textes narratifs et descriptifs", "Donner son avis et le justifier", "Réviser son texte au brouillon"]],
      ["Oral", ["Prendre la parole, dialoguer, débattre", "Lire et jouer un texte"]],
      ["Vocabulaire", ["Préfixes, radicaux, suffixes", "Racines latines et grecques", "Utiliser le dictionnaire"]],
      ["Grammaire", ["Ponctuation et types de phrases (exclamative, négative)", "Phrase simple, complexe, non verbale ; juxtaposition, coordination", "Sujet, COD, COI, attribut du sujet", "Compléments circonstanciels de lieu, temps, cause, manière", "Le groupe nominal, déterminants, pronoms, prépositions, adverbes", "Registres de langue, discours direct"]],
      ["Conjugaison", ["Présent, futur, imparfait, passé simple, conditionnel, impératif", "Passé composé, plus-que-parfait", "Passé antérieur et futur antérieur"]],
      ["Orthographe", ["Accords dans le groupe nominal et avec l'attribut", "Accord sujet-verbe dans les cas difficiles", "Participe passé avec être et avec avoir", "Dictées et rituels d'orthographe chaque semaine (orthographe rectifiée acceptée)"]],
    ]),
    "Maths": P("Mathématiques cycle 4, nouveau programme (BO n° 10 du 5-3-2026), en 5e depuis la rentrée 2026", [
      ["Nombres et calculs", ["Priorités opératoires, programme de calcul", "Distributivité simple", "Multiples, diviseurs, critères de divisibilité par 3 et 9", "Diviser par un décimal", "Nombres relatifs : opposé, comparer, placer, additionner, soustraire", "Fractions : comparer et additionner", "Carrés (0 à 12) et cubes", "Calcul littéral : formules, substitution, tester une égalité", "Développer, factoriser, réduire", "Équations simples (ax = c, x + b = c)"]],
      ["Espace et géométrie", ["Repère : abscisse et ordonnée", "Perspective cavalière et patrons", "Volumes : cube, pavé, prisme, cylindre ; aire du disque ; conversions", "La symétrie centrale", "Angles alternes-internes et correspondants, parallélisme", "Triangles : somme des angles, construction, médiatrices, hauteurs, médianes, aire", "Parallélogrammes : propriétés et aire"]],
      ["Données et probabilités", ["Effectifs et fréquences", "Tableaux et diagrammes", "La moyenne", "Probabilités : issue, événement, équiprobabilité"]],
      ["Proportionnalité et fonctions", ["Reconnaître la proportionnalité, coefficient", "Pourcentages", "Tableaux de valeurs et graphiques", "« En fonction de »"]],
      ["Pensée informatique", ["Séquences d'instructions, entrées et sorties", "Boucles simples (Scratch)"]],
    ]),
    "Histoire": P("Histoire cycle 4 (programme 2020), 5e", [
      ["Chrétientés et islam (VIe-XIIIe siècles), des mondes en contact", ["Byzance et l'Europe carolingienne", "De la naissance de l'islam à la prise de Bagdad par les Mongols"]],
      ["Société, Église et pouvoir dans l'Occident féodal (XIe-XVe siècles)", ["L'ordre seigneurial : la formation de la société féodale", "L'essor des villes", "L'affirmation de l'État monarchique (Capétiens et Valois)"]],
      ["Transformations de l'Europe et ouverture sur le monde (XVIe-XVIIe siècles)", ["Le monde au temps de Charles Quint et Soliman le Magnifique", "Humanisme, réformes et conflits religieux", "Du prince de la Renaissance au roi absolu (François Ier, Henri IV, Louis XIV)"]],
    ]),
    "Géographie": P("Géographie cycle 4 (programme 2020), 5e", [
      ["La question démographique et l'inégal développement", ["La croissance démographique et ses effets", "Richesse et pauvreté dans le monde"]],
      ["Des ressources limitées, à gérer et à renouveler", ["L'énergie, l'eau : des ressources à ménager", "L'alimentation : nourrir une humanité qui grandit"]],
      ["Prévenir les risques, s'adapter au changement global", ["Le changement global et ses effets", "Prévenir les risques industriels et technologiques"]],
    ]),
    "SVT": P("SVT cycle 4 (programme 2020) : programmé sur 3 ans, l'ordre dépend du professeur", [
      ["La planète Terre, l'environnement et l'action humaine", ["Roches, paysages et érosion", "Météo et climat", "Les risques naturels", "Les écosystèmes et l'action de l'homme"]],
      ["Le vivant et son évolution", ["La respiration des êtres vivants", "La nutrition des végétaux et des animaux", "La reproduction, la biodiversité", "Les cellules"]],
      ["Le corps humain et la santé", ["La digestion et l'alimentation", "L'effort physique : cœur, poumons", "Les microbes et l'hygiène"]],
    ]),
    "Physique-Chimie": P("Physique-chimie cycle 4 (programme 2020) : programmé sur 3 ans", [
      ["La matière", ["Les états de la matière et les changements d'état", "Mélanges et corps purs, la masse volumique", "Les solutions, dissolution"]],
      ["Mouvements et interactions", ["Décrire un mouvement, la vitesse"]],
      ["L'énergie", ["Les sources et formes d'énergie", "Le circuit électrique : série et dérivation"]],
      ["Les signaux", ["La lumière et sa propagation", "Le son"]],
    ]),
    "Technologie": P("Technologie cycle 4 (programme 2020) : programmé sur 3 ans", [
      ["Design, innovation et créativité", ["Le besoin, le cahier des charges", "Imaginer des solutions, croquis"]],
      ["Les objets techniques et la société", ["L'évolution des objets", "Matériaux et impact environnemental"]],
      ["Modéliser et simuler", ["Les chaînes d'énergie et d'information", "Capteurs et actionneurs"]],
      ["Informatique et programmation", ["Algorithmes, programmes par blocs", "Les réseaux"]],
    ]),
    "EMC": P(EMC_24 + ", 5e : égalité, fraternité, solidarité", [["Égalité et fraternité", ["L'égalité devant la loi", "Lutter contre les discriminations", "L'inclusion"]], ["La solidarité à toutes les échelles", ["La sécurité sociale, la protection contre les risques", "L'engagement et le bénévolat"]]]),
    "Anglais": P("Langues vivantes cycle 4, nouveau programme en 5e depuis la rentrée 2026 (niveau A2)", [["Axes de l'année", ["Portrait, autoportrait", "Le quotidien : lieux, rythmes, saisons", "École et loisirs"]], ["Grammaire", ["Présent simple et présent en be + -ing", "Le prétérit (verbes réguliers et irréguliers)", "Le futur (will, be going to)", "Comparatif et superlatif", "Les modaux can, must, should"]]]),
    "Musique": P("Éducation musicale cycle 4 (programme 2020)", [["Réaliser des projets musicaux", ["Chanter, interpréter"]], ["Écouter et comparer", ["Reconnaître styles, époques, instruments", "Le vocabulaire musical"]], ["Créer", ["Inventer, arranger"]], ["Échanger, argumenter", ["Donner un avis argumenté sur une œuvre"]]]),
  },
};

const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

/** Le programme officiel d'une classe et d'une matière (null s'il n'est pas intégré). */
export function programmeDe(classe, matiere) {
  const c = PROGRAMME[classe]; if (!c || !matiere) return null;
  const k = Object.keys(c).find(m => norm(m) === norm(matiere)) || (/scien/i.test(matiere) ? "SVT" : null);
  return c[k] || null;
}
/** Toutes les notions, à plat (pour proposer des chapitres). */
export const notionsDe = p => p ? p.parties.flatMap(([, n]) => n) : [];

/** Texte de référence ajouté aux demandes envoyées à Claude. */
export function texteProgramme(k, matiere, ecole) {
  const p = programmeDe(k.classe, matiere), parts = [];
  if (ecole) parts.push(`Programme / progression de l'école en ${matiere} (donné par le parent, prioritaire) : ${ecole}`);
  if (p) parts.push(`Programme officiel en vigueur, ${p.src} :\n${p.parties.map(([t, n]) => `- ${t} : ${n.join(" ; ")}`).join("\n")}${p.periodes ? "\nRepères par période : " + Object.entries(p.periodes).map(([i, t]) => `P${i} ${t}`).join(" | ") : ""}`);
  else if (matiere) parts.push(`Pas de programme national intégré pour ${matiere} en ${k.classe} : suis le cours et la progression de l'école${/ivrith|houmach|michna|neviim|kodech|guemara|halakha/i.test(norm(matiere)) ? " (enseignement propre à l'école)" : ", sinon le programme officiel en vigueur de " + k.classe}.`);
  return parts.join("\n");
}
