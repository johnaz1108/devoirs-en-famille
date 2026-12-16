// Les outils : textes envoyés à Claude et formats de réponse attendus.

export const CLASSES = ["PS", "MS", "GS", "CP", "CE1", "CE2", "CM1", "CM2", "6e", "5e", "4e", "3e", "2nde", "1re", "Terminale"];
export const COULEURS = { "Rose": "#f7a1c4", "Parme": "#c3a6e0", "Bleu ciel": "#8fd0f5", "Vert menthe": "#8fe0b8", "Pêche": "#ffc09a", "Jaune": "#ffe066" };
export const ENFANTS_DEPART = [
  { id: "eden", nom: "Eden", age: 6, classe: "CP", couleur: "Rose", passions: "", difficultes: "", genre: "" },
  { id: "noa", nom: "Noa", age: 10, classe: "CM2", couleur: "Parme", passions: "", difficultes: "", genre: "" },
  { id: "aaron", nom: "Aaron", age: 12, classe: "5e", couleur: "Bleu ciel", passions: "", difficultes: "", genre: "garçon" },
];

/* ---------- Schémas JSON (sorties structurées) ---------- */
const S = t => ({ type: "string", description: t });
const A = (items, t) => ({ type: "array", items, ...(t ? { description: t } : {}) });
const O = (props) => ({ type: "object", properties: props, required: Object.keys(props), additionalProperties: false });

const ITEM = O({
  type: { type: "string", enum: ["qcm", "saisie", "vraifaux", "papier", "dictee"], description: "qcm = 4 choix ; saisie = réponse courte tapée ; vraifaux ; papier = à faire sur une feuille (tracé, construction, rédaction longue), correction montrée après ; dictee = phrase lue à voix haute que l'enfant écrit" },
  consigne: S("La question ou la consigne, courte. Pour une dictée : « Écris la phrase que tu entends. »"),
  choix: A({ type: "string" }, "qcm : exactement 4 réponses, les erreurs classiques en mauvaises réponses. Vide sinon."),
  bonne: S("qcm : le texte exact du bon choix ; vraifaux : « Vrai » ou « Faux » ; saisie : la réponse attendue ; papier : la correction complète ; dictee : la phrase exacte à écrire."),
  accepte: A({ type: "string" }, "saisie : toutes les formes correctes acceptées (ex. « 12 », « douze »). Vide sinon."),
  explication: S("Une ou deux phrases qui expliquent la bonne réponse, avec des mots de l'âge de l'enfant."),
  indice: S("Un indice qui aide sans donner la réponse."),
});
const COURS = O({
  titre: S("Titre de la notion"),
  definitions: A(O({ mot: S("Le mot"), def: S("La définition à savoir par cœur") })),
  essentiel: A({ type: "string" }, "Les fondamentaux, phrases courtes"),
  methodes: A(O({ titre: S("Nom de la méthode"), etapes: A({ type: "string" }) })),
  pieges: A({ type: "string" }, "Les pièges et erreurs fréquentes à éviter"),
  exemple: S("Un exemple concret corrigé, ou vide"),
});
export const ACTIVITE = O({
  titre: S("Titre court de l'activité"),
  intro: S("Un mot d'accueil court et rassurant, tutoiement"),
  cours: A(COURS, "La partie cours (peut être vide)"),
  exercices: A(ITEM),
});
const HTMLDOC = (extra = {}) => O({ html: S("Le document, en HTML selon le FORMAT décrit"), doutes: S("Ce qui était illisible, manquant ou contradictoire ; vide sinon"), ...extra });

export const SCHEMAS = {
  orga: HTMLDOC({ evaluations: A(O({ enfant: S("identifiant de l'enfant"), matiere: S("matière"), chapitre: S("chapitre ou sujet"), date: S("date de l'évaluation telle qu'écrite") }), "Chaque évaluation/contrôle annoncé") }),
  fiche: HTMLDOC({ oral: A(O({ q: S("question à poser à l'oral"), r: S("réponse attendue") })) }),
  cours: HTMLDOC(),
  film: O({ texte1: S("Texte 1 rempli"), texte2: S("Texte 2 rempli"), doutes: S("mots illisibles ou infos manquantes, vide sinon") }),
  eval: ACTIVITE,
  controle: O({ mot: S("Un mot qui rassure, 2 phrases"), materiel: A({ type: "string" }), soirs: A(ACTIVITE, "Exactement 3 soirs") }),
  dictee: O({ titre: S("Titre"), intro: S("Mot d'accueil"), exercices: A(ITEM, "Exercices d'entraînement sur les mots et la notion (pas de type dictee ici)"), phrases: A({ type: "string" }, "Les phrases de la dictée finale") }),
  vacances: O({ titre: S("Nom du parcours, dans l'univers de l'enfant"), joueurIntro: S("Phrase d'accueil du joueur"), jours: A(O({ titre: S("Nom du niveau"), matieres: S("ex. Maths + Français"), intro: S("Une phrase de mise en scène"), exercices: A(ITEM, "6 à 8 exercices, 10 minutes maximum") }), "Exactement 10 jours") }),
  adapter: ACTIVITE,
};

/* ---------- Contexte enfant ---------- */
export function ctx(k) {
  const il = k.genre === "fille" ? "elle" : k.genre === "garçon" ? "il" : "il ou elle";
  return `Élève : ${k.nom}, ${k.age} ans, en ${k.classe}.` +
    (k.passions ? ` Ce qu'${il} adore : ${k.passions}. Sers-t'en dans les exemples, les mises en situation et les quiz (sans logo, marque, club ou joueur réel).` : "") +
    (k.difficultes ? ` Ce qui lui pose problème : ${k.difficultes} : insiste dessus avec bienveillance.` : "") +
    (k.age < 8 ? " Il apprend à lire : phrases très courtes, mots simples, consignes de quelques mots." : "");
}

export const SYSTEM = `Tu es le prof particulier et l'assistant pédagogique d'une famille française. Règles permanentes :
- Tu t'appuies d'abord sur les photos des cours et documents fournis. Si une info n'y est pas, tu le signales (champ « doutes » quand il existe). Tu ne devines jamais un mot illisible.
- Tu respectes le programme officiel français de la classe de l'élève et la méthode vue en classe.
- Tu expliques avec des mots de son âge et des exemples concrets ; tutoiement, phrases courtes, ton patient et encourageant, jamais bébé.
- Tu ne fais jamais le travail à la place de l'élève : tu guides avec des questions et des indices.
- Si tu as un doute sur une réponse, tu le dis au lieu d'inventer.
- Aucun nom d'école. Aucun logo, marque, club ou personnage existant.
- Tu réponds en français.`;

const FORMAT = `FORMAT du champ html :
- Uniquement du HTML, sans <html>, <head>, <style>, <script>, ni attribut style.
- Chaque page A4 est un <section class="page"> (794 × 1123 px, texte 19 px). Une page ne déborde jamais : crée une nouvelle section si besoin.
- Balises : h1, h2, h3, p, ul, ol, li, strong, em, table, tr, th, td, div, span, svg inline (couleurs en attributs fill/stroke, viewBox obligatoire).
- Classes : section.page + couleur c1…c6 ; div.def (encadré définition) ; div.cle (notions clés) ; div.astuce ; div.situation ; div.quiz ; span.tag ; div.questions (questions pour le parent).`;

/* ---------- Prompts ---------- */
export function prompt(id, v, k, enfants) {
  switch (id) {
    case "orga": return `Voici les devoirs de mes enfants pour la semaine${v.semaine ? " du " + v.semaine : ""} : captures d'École Directe et photos de l'agenda. Organise la semaine.
Enfants : ${enfants.map(e => `${e.nom} (${e.classe}, identifiant "${e.id}")`).join(", ")}.
- Une page A4 imprimable (deux au maximum). Un bloc par soir, du dimanche au vendredi, seulement les soirs qui ont du travail.
- Dans chaque soir, une ligne par enfant concerné, marquée avec l'attribut data-enfant="identifiant" (sa couleur s'applique toute seule).
- Pour chaque soir, sépare bien « Pour demain » et « Révisions pour les évaluations à venir ».
- Pour toute révision en vue d'un contrôle, écris « Préparer l'évaluation interactive ».
- Étale les révisions sur 2 ou 3 soirs avant chaque contrôle, jamais tout la veille. Équilibre la charge de chaque soir.
- N'invente aucun devoir : seulement ce qui est lisible.
- S'il manque une info ou si deux dates se contredisent, pose la question dans un div.questions en fin de page et dans « doutes ».
- Liste aussi chaque évaluation annoncée dans « evaluations ».
${FORMAT}`;
    case "fiche": return `${ctx(k)} Matière : ${v.matiere || "voir le cours"}.
À partir du cours en photo, prépare une fiche de révision par chapitre, une page A4 chacune.
- Uniquement ce qui est dans le cours : n'ajoute rien.
- Les notions clés en <strong>, les définitions dans un div.def.
- Un schéma ou pictogramme SVG simple pour chaque notion.
- Une couleur par chapitre (c1, c2…).
- À la fin de chaque fiche, un div.quiz avec 3 questions pour vérifier qu'il a compris, sans les réponses.
- Dans « oral », des questions que le parent posera à voix haute pour vérifier que le cours est parfaitement su, avec la réponse attendue (elles ne sont pas imprimées).
${FORMAT}`;
    case "cours": return `Tu es professeur de ${v.matiere || "la matière du cours"}, avec un vrai œil de directeur artistique. ${ctx(k)}
Crée un document A4 portrait à lire sur écran, dans cet ordre :
1. La carte du chapitre sur une page : l'idée centrale expliquée simplement et le lien entre les notions (schéma SVG).
2. Une fiche par notion, une page maximum : titre court ; div.def ; schéma SVG simple (si le cours contient un schéma, refais-le fidèlement) ; div.cle ; div.situation (mise en situation concrète et exacte) ; div.astuce (image, comparaison ou rime pour s'en souvenir).
3. Un QCM d'une dizaine de questions, 5 par page : 4 réponses A à D, une seule juste, difficultés variées, erreurs classiques dans les mauvaises réponses.
4. Le corrigé pour le parent, 5 par page : bonne réponse, une phrase d'explication, fiche à relire.
Règles : droit au but, à peu près une page de fiche par page de cours photographiée (hors QCM et corrigé), pas d'intro ni de remplissage. Définitions et notions : uniquement les photos. Passage illisible : mets-le dans « doutes » et dans un div.questions sur la carte.
Style : l'élève aime ${v.univers || k.passions || "des univers variés"}. Habille le document avec les codes de ces univers (décors SVG, niveaux, barre de progression, tableau de score…). Trois couleurs maximum : choisis une classe c1…c6 et garde-la partout.
Relis chaque affirmation contre le cours avant de répondre.
${FORMAT}`;
    case "film": return `${ctx(k)} Lis les photos du cours et remplis deux textes pour NotebookLM. Remplace chaque crochet à partir du cours et du profil, garde tout le reste mot pour mot.
Texte 1 : « Univers de ${v.univers || k.passions || "[CE QU'IL ADORE]"}, dessin animé dynamique aux traits épais. Un personnage héros d'environ ${k.age} ans évolue dans [DÉCOR LIÉ AU CHAPITRE] et progresse niveau par niveau. Décors sombres en [2 COULEURS] qui s'illuminent à chaque réussite. Cadrages spectaculaires, gros plans expressifs, effets de mouvement. Barre de progression et badges. Très peu de texte, écrit en gros, uniquement en français. Aucun écran vide. »
Texte 2 : « Vidéo en français pour un élève de ${k.classe} qui trouve ${v.matiere || "[MATIÈRE]"} ennuyeux. Chapitre : ${v.chapitre || "[TITRE DU CHAPITRE]"}. Durée : 5 à 6 minutes.
Raconte-le comme ${v.format || "une quête"} : chaque notion est un niveau avec une mission, le boss final est [LA GRANDE QUESTION DU CHAPITRE].
Appuie-toi d'abord sur les photos du cahier. N'invente rien et ne devine pas les mots illisibles. N'affiche pas les photos à l'écran.
Notions obligatoires, dans l'ordre : [NOTIONS DU COURS].
Ton : tutoiement, phrases courtes, un peu d'humour, jamais bébé. Explique chaque mot difficile avec un exemple de la vie ${k.age < 9 ? "d'un enfant de son âge" : "d'un ado"}. Aucune intro du type « dans cette vidéo ».
Tous les textes à l'écran sont en français. Quand tu annonces une liste, affiche tous ses éléments.
Fin : 3 choses à retenir, puis un quiz de 5 questions. 5 secondes de silence, et la réponse apparaît seulement après. »`;
    case "eval": return `${ctx(k)} Prépare l'évaluation de ${k.nom} en ${v.matiere || "voir les photos"}${v.chapitre ? ", chapitre « " + v.chapitre + " »" : ""}.
Inspire-toi des cours et des exercices en photo${v.chapitre && !v.nbPhotos ? " (pas de photo : pars du programme officiel de " + k.classe + " et dis-le dans l'intro)" : ""}.
1. « cours » : reprends les notions clés, les définitions à connaître par cœur, les méthodes et les pièges à éviter, une entrée par notion.
2. « exercices » : une évaluation interactive de 10 à 15 questions, niveau ${v.niveau || "moyen"}, du plus simple au plus dur, dans le style des exercices du cours. Varie les types. Ce qui se trace, se construit ou demande une rédaction longue est de type « papier ».
Chaque question a un indice et une explication.`;
    case "controle": return `${ctx(k)} Aide-moi à préparer ${k.nom} à son contrôle de ${v.matiere || "voir les photos"}${v.chapitre ? " sur « " + v.chapitre + " »" : ""}, dans 3 jours. ${k.nom} stresse facilement ; je suis à ses côtés.
Parcours de 3 soirs de 30 minutes :
- Soir 1 : un petit test de 4 à 6 questions pour voir ce qui coince, puis le cours (définitions, méthodes, pièges) dans « cours ».
- Soir 2 : les définitions dans « cours », puis le contrôle blanc 1 (8 à 12 questions).
- Soir 3 : un récap court dans « cours », puis le contrôle blanc 2, différent du premier.
« mot » : un mot qui rassure. « materiel » : le matériel à préparer${v.materiel ? " (le parent a cité : " + v.materiel + ")" : ""}.
Ce qui se dessine ou se construit est de type « papier ». Pars des photos du cours ; s'il ne suffit pas, complète avec le programme de ${k.classe} en vigueur et signale ce que tu ajoutes dans l'intro du soir concerné.`;
    case "dictee": return `${ctx(k)} Prépare une dictée interactive pour ${k.nom}.
Mots de la semaine : ${v.mots}.
Notion à travailler : ${v.notion || "celle des mots de la semaine"}.
- « exercices » : 8 à 10 exercices d'entraînement variés (qcm, saisie, vraifaux) sur l'orthographe de ces mots et sur la notion. Pas de type dictee.
- « phrases » : une dictée de ${v.nb || 2} phrases qui utilisent l'ensemble des mots de la semaine et la notion, au niveau de ${k.classe}${k.passions ? ", dans l'univers de ses passions" : ""}.`;
    case "vacances": return `${ctx(k)} Les vacances approchent. Crée un parcours ludique de 10 jours pour réviser tout le premier trimestre de ${k.classe} selon le programme officiel, 10 minutes maximum par jour.
Chaque jour mêle français et maths (6 à 8 exercices courts et variés), avec une difficulté qui monte doucement. L'habillage (titre du parcours, noms des niveaux, mise en scène, exemples) colle à ses passions : ${v.univers || k.passions || "jeux, aventure"}.
Chaque exercice a un indice. Pas de type papier ni dictee.`;
  }
}

export function profSystem(k, v) {
  return `${SYSTEM}

Tu es maintenant le prof particulier de ${k.nom} (${k.age} ans, ${k.classe})${v.matiere ? ", en " + v.matiere : ""}. C'est ${k.nom} qui t'écrit.
${ctx(k)}
- Une étape à la fois. Pose une question, attends sa réponse.
- Réponses courtes : 4 phrases au maximum, texte simple sans mise en forme.
- S'il te demande la réponse directement, donne un indice de plus, jamais la réponse.`;
}

export function adapterPrompt(k, act, soir, resultats) {
  return `${ctx(k)} Voici les réponses de ${k.nom} au soir ${soir} de sa préparation de contrôle « ${act.titre || ""} » :
${resultats}
Adapte le soir suivant (ci-dessous en JSON) : garde la même structure, renforce ce qui a été raté, allège ce qui est acquis, ajoute un mot d'encouragement personnalisé dans l'intro.
${JSON.stringify(act)}`;
}

export function herosTexte(k, v) {
  return `Prénom : ${k.nom}
Classe : ${k.classe}
Passion 1 : ${v.p1}
Passion 2 : ${v.p2}
Un détail à garder (coiffure, lunettes, doudou) : ${v.detail}

Avec ces infos et les 2 photos, crée un livre à colorier dont mon enfant est le héros. Utilise seulement ces 2 passions.
Choisis un trésor lié à la passion 1, un ami rigolo et un méchant farceur lié à la passion 2, tous inventés, avec des noms drôles à la sonorité italienne. Aucun personnage, logo ou marque existants.
L'histoire, à suivre exactement (accorde si c'est une fille) :
1. Aujourd'hui, c'est un grand jour : [prénom] reçoit [le trésor].
2. Soudain, [le méchant] l'attrape et s'enfuit !
3. [Prénom] part à sa poursuite avec son ami [l'ami].
4. Une rivière bloque le chemin. [Prénom] trouve une idée pour traverser.
5. Voici la cachette ! [Prénom] reprend son trésor.
6. [Le méchant] voulait juste jouer. [Prénom] l'invite et ils font la fête.
10 pages : couverture, coloriage 1, coloriage 2, jeu 1, coloriage 3, jeu 2, coloriage 4, jeu 3, coloriage 5, coloriage 6.`;
}

/* ---------- Catalogue ---------- */
export const OUTILS = [
  { id: "orga", t: "Orga de la semaine", d: "Captures École Directe + agenda → planning A4 de toute la famille", fam: true, photos: "obligatoire" },
  { id: "test", t: "Fiche + évaluation", d: "Le raccourci « test » : fiche de révision et évaluation interactive d'un coup", photos: "obligatoire" },
  { id: "eval", t: "Évaluation interactive", d: "Cours + exercices en photo → partie cours et évaluation à faire sur l'écran", photos: "conseillé", jeu: true },
  { id: "controle", t: "Contrôle dans 3 jours", d: "Parcours de 3 soirs, adapté chaque soir à ses réponses", photos: "conseillé", jeu: true },
  { id: "dictee", t: "Dictée interactive", d: "Mots de la semaine → entraînement + dictée lue à voix haute", jeu: true },
  { id: "fiche", t: "Fiches de révision", d: "Une fiche A4 par chapitre + questions à lui poser à l'oral", photos: "obligatoire" },
  { id: "cours", t: "Cours illustré + QCM", d: "Carte du chapitre, fiches illustrées, QCM et corrigé", photos: "obligatoire" },
  { id: "prof", t: "Prof particulier", d: "Une discussion qui guide sans donner les réponses", photos: "facultatif" },
  { id: "vacances", t: "Révisions de vacances", d: "10 jours de jeux, un niveau débloqué par jour", jeu: true },
  { id: "film", t: "Film NotebookLM", d: "Les 2 textes remplis, prêts à coller", photos: "obligatoire" },
  { id: "heros", t: "Livre-héros à colorier", d: "Le texte rempli, prêt à coller dans ChatGPT" },
];
