import "./style.css";
import * as store from "./store.js";
import { ask, photo, fichier, bloc, pret, serveur, cleLocale, suivreLot } from "./ai.js";
import { OUTILS, CLASSES, COULEURS, ENFANTS_DEPART, SYSTEM, SCHEMAS, prompt, profSystem, adapterPrompt, herosTexte, ctx, matieresDe, matieresClasse, normMatiere, emojiMatiere, estKodech } from "./tools.js";
import { programmeDe, notionsDe, texteProgramme } from "./programme.js";
import { jouer, coursHTML, parler, resumeResultats } from "./player.js";
import { afficherPages, pdf, coursEnPages, ajuster, orgaHTML, tenirSurUnePage, dicteeEnPages } from "./pages.js";
import { esc, $, $$, uid, aujourdhui, joursEntre } from "./util.js";

/* ---------- État ---------- */
let enfants = () => store.get("enfants") || ENFANTS_DEPART;
let cur = store.get("cur") || "eden";
const SOUVENIR = "dv-parent-jusqua";
const souvenu = () => { try { return +localStorage.getItem(SOUVENIR) > Date.now() } catch { return false } };
const seSouvenir = on => { try { on ? localStorage.setItem(SOUVENIR, Date.now() + 30 * 864e5) : localStorage.removeItem(SOUVENIR) } catch {} };
let parentOuvert = souvenu();
let photos = [];
let chat = null;
let tache = null; // AbortController de la génération en cours
let preOutil = null; // pré-remplissage d'un outil (matière, chapitre…)

const kid = () => enfants().find(k => k.id === cur) || enfants()[0];
const col = k => COULEURS[k.couleur] || k.couleur || "#eea704";
const acts = id => store.keys("act:").map(k => store.get(k)).filter(a => a && (!id || a.enfant === id || a.enfant === "famille")).sort((a, b) => b.date.localeCompare(a.date));
const sauverAct = a => store.set("act:" + a.id, a);
const MATIERE_OUTILS = ["test", "eval", "controle", "fiche", "cours", "prof", "film"];
/** Matière d'une activité, rangée dans la liste de l'enfant. */
const matDe = a => { const k = enfants().find(e => e.id === a.enfant); return a.outil === "vacances" ? "Toutes" : a.outil === "dictee" ? (k && normMatiere("Français", matieresDe(k))) || "Français" : a.matiere && k ? normMatiere(a.matiere, matieresDe(k)) : a.matiere || "" };
/** Matières de l'enfant + celles trouvées dans ses activités. */
const matieresVues = k => { const l = [...matieresDe(k)]; for (const a of acts(k.id)) { const m = matDe(a); if (m && m !== "Toutes" && !l.includes(m)) l.push(m) } return l };
const sauverEnfant = async k => { await store.set("enfants", enfants().map(e => e.id === k.id ? k : e)) };

/* ---------- Appareil ---------- */
function appareil() {
  const w = innerWidth, tactile = matchMedia("(pointer:coarse)").matches;
  const d = w < 600 ? "telephone" : (tactile || w < 1024) ? "tablette" : "ordinateur";
  document.documentElement.dataset.appareil = d;
  $("#dev").textContent = { telephone: "📱 Téléphone", tablette: "📲 Tablette", ordinateur: "💻 Ordinateur" }[d];
}
addEventListener("resize", appareil);

/* ---------- Coquille ---------- */
function peindre() {
  const k = kid();
  $("#kidstyle").textContent = enfants().map(e => `[data-enfant="${e.id}"]{--ek:${col(e)}}`).join("") + `:root{--k:${col(k)}}`;
  $("#kids").innerHTML = enfants().map(e => `<button class="kid" data-kid="${esc(e.id)}" aria-pressed="${e.id === cur}" style="--c:${esc(col(e))}"><span class="av">${esc(e.nom[0] || "?")}</span><span>${esc(e.nom)}<small>${esc(e.classe)}</small></span></button>`).join("");
  const vueP = /^(parent|outil-|reglages|resultats|elements)/.test(location.hash.slice(1) || (parentOuvert ? "parent" : "enfant"));
  $("#mode").textContent = vueP ? "👀 Vue enfant" : parentOuvert ? "🔓 Espace parent" : "🔒 Espace parent";
  $("#mode").setAttribute("aria-pressed", vueP);
  $("#verrou").hidden = !parentOuvert;
}
function route() {
  const h = location.hash.slice(1) || (parentOuvert ? "parent" : "enfant");
  if (tache && !h.startsWith("outil-")) { tache.abort(); tache = null }
  if (!h.startsWith("prof")) chat = null;
  speechSynthesis?.cancel?.();
  peindre();
  const v = $("#view");
  const besoinParent = /^(parent|outil-|reglages|resultats|elements)/.test(h);
  if (h.startsWith("matiere-")) return vueMatiere(v, decodeURIComponent(h.slice(8)));
  if (besoinParent && !parentOuvert) return ecranPin(h);
  if (h === "enfant") return vueEnfant(v);
  if (h === "parent") return vueParent(v);
  if (h === "reglages") return vueReglages(v);
  if (h === "elements") return vueElements(v);
  if (h.startsWith("resultats")) return vueResultats(v, h.includes("-") ? decodeURIComponent(h.slice(10)) : "");
  if (h === "prof") return vueProf(v, {});
  if (h.startsWith("outil-")) return vueOutil(v, h.slice(6));
  if (h.startsWith("act-")) return vueAct(v, h.slice(4));
  location.hash = "enfant";
}
const aller = h => { if (location.hash.slice(1) === h) route(); else location.hash = h };

/* ---------- Code parent ---------- */
function ecranPin(suite) {
  const pin = store.get("pin");
  if (!pin) { parentOuvert = true; return route() }
  $("#view").innerHTML = `<div class="panel etroit"><h2>Espace parent</h2><p>Entre ton code à 4 chiffres.</p>
    <form id="fpin"><input id="pin" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off" aria-label="Code"><button class="btn k">Ouvrir</button><label class="souvenir"><input type="checkbox" id="garder" checked> Rester ouvert sur cet appareil (30 jours)</label></form><p class="err" id="perr"></p></div>`;
  $("#pin").focus();
  $("#fpin").onsubmit = e => { e.preventDefault(); if ($("#pin").value === pin) { parentOuvert = true; seSouvenir($("#garder").checked); route() } else $("#perr").textContent = "Code incorrect." };
}

/* ---------- Vue enfant ---------- */
function vueEnfant(v) {
  const k = kid(), liste = acts(k.id).filter(a => a.enfant === k.id && a.jeu !== false);
  const aFaire = liste.filter(a => !termine(a)), faits = liste.filter(termine);
  const carte = a => `<button class="tool act" data-go="act-${a.id}">${icone(a.outil)}<span><b>${esc(a.titre)}</b><span>${esc(etat(a))}</span></span></button>`;
  v.innerHTML = `<h2 class="salut">Salut ${esc(k.nom)} !</h2>
    ${aFaire.length ? `<h3>À faire</h3><div class="tools">${aFaire.map(carte).join("")}</div>` : `<p class="vide">Rien à faire pour l'instant. ${pret() ? "" : ""}</p>`}
    <h3>Mes matières</h3>${grilleMatieres(k)}
    <h3>Besoin d'aide ?</h3><div class="tools"><button class="tool" data-prof="">${icone("prof")}<span><b>Mon prof particulier</b><span>Pose ta question, il t'aide à trouver tout seul</span></span></button></div>
    ${faits.length ? `<h3>Déjà fait</h3><div class="tools">${faits.slice(0, 12).map(carte).join("")}</div>` : ""}`;
}
function grilleMatieres(k) {
  const l = acts(k.id).filter(a => a.enfant === k.id);
  const tuile = m => { const n = l.filter(a => matDe(a) === m && !termine(a) && a.jeu !== false).length; return `<button class="mat${estKodech(m) ? " kodech" : ""}" data-mat="${esc(m)}"><span class="emo" aria-hidden="true">${emojiMatiere(m)}</span><b>${esc(m)}</b>${n ? `<span class="badge">${n}</span>` : ""}</button>` };
  const tout = matieresVues(k), kod = tout.filter(estKodech), gen = tout.filter(m => !estKodech(m));
  return `<div class="mats">${gen.map(tuile).join("")}</div>${kod.length ? `<p class="groupe">Kodech</p><div class="mats">${kod.map(tuile).join("")}</div>` : ""}`;
}

/* ---------- Page d'une matière ---------- */
function vueMatiere(v, m) {
  const k = kid(), parent = parentOuvert;
  const liste = acts(k.id).filter(a => a.enfant === k.id && matDe(a) === m && (parent || a.jeu !== false));
  const aFaire = liste.filter(a => !termine(a)), faits = liste.filter(termine);
  const carte = a => `<button class="tool act" data-go="act-${a.id}">${icone(a.outil)}<span><b>${esc(a.titre)}</b><span>${esc(etat(a))}</span></span></button>`;
  const outils = OUTILS.filter(o => MATIERE_OUTILS.includes(o.id) || (o.id === "dictee" && /fran/i.test(m)));
  const notes = liste.filter(a => a.res?.total); const moy = notes.length ? Math.round(100 * notes.reduce((s, a) => s + a.res.score / a.res.total, 0) / notes.length) : null;
  v.innerHTML = `<div class="panel"><button class="back" data-go="${parent ? "parent" : "enfant"}">← ${parent ? "Espace parent" : "Accueil"}</button>
    <h2 class="titre-mat"><span class="emo">${emojiMatiere(m)}</span> ${esc(m)} <small>${esc(k.nom)} · ${esc(k.classe)}</small></h2>
    <div class="tools"><button class="tool" data-prof="${esc(m)}">${icone("prof")}<span><b>Mon prof de ${esc(m)}</b><span>Il t'aide à trouver tout seul, sans donner la réponse</span></span></button></div>
    ${aFaire.length ? `<h3>À faire</h3><div class="tools">${aFaire.map(carte).join("")}</div>` : `<p class="vide">Rien à faire en ${esc(m)} pour l'instant.</p>`}
    ${faits.length ? `<h3>Déjà fait</h3><div class="tools">${faits.slice(0, 12).map(carte).join("")}</div>` : ""}
    ${parent ? cartesPropositions(propositions(k, m)) : ""}
    ${blocProgramme(k, m, parent)}
    ${parent ? `<h3>Créer pour ${esc(k.nom)} en ${esc(m)}</h3><div class="tools">${outils.filter(o => o.id !== "prof").map(o => `<button class="tool" data-outil="${o.id}" data-m="${esc(m)}">${icone(o.id)}<span><b>${o.t}</b><span>${o.d}</span></span></button>`).join("")}</div>
      <h3>Profil en ${esc(m)}</h3><form id="fdm" class="row"><label>Ce qui lui pose problème en ${esc(m)}<input name="dm" value="${esc(k.diffMat?.[m] || "")}" placeholder="ex. les accords, la table de 7"></label><label>Programme ou progression de l'école en ${esc(m)} <span class="note">(facultatif, prioritaire sur le programme officiel)</span><textarea name="pe" placeholder="ex. Houmach : parachat Vayéchev à Mikets ; Michna : Berakhot chapitre 2…">${esc(k.progEcole?.[m] || "")}</textarea></label><div class="actions"><button class="btn alt">Enregistrer</button>${moy != null ? `<button class="btn alt" type="button" data-go="resultats-${encodeURIComponent(m)}">Résultats (${moy} % de réussite)</button>` : ""}</div></form><p class="note" id="dmok"></p>` : ""}</div>`;
  const f = $("#fdm");
  if (f) f.onsubmit = async e => { e.preventDefault(); const k2 = { ...kid(), diffMat: { ...kid().diffMat, [m]: f.dm.value.trim() }, progEcole: { ...kid().progEcole, [m]: f.pe.value.trim() } }; await sauverEnfant(k2); $("#dmok").textContent = "Enregistré : Claude en tiendra compte dans tout ce qu'il crée en " + m + "." };
}
/* ---------- Programme et propositions ---------- */
// Période scolaire approximative : 1 sept-oct, 2 nov-déc, 3 janv-fév, 4 mars-avril, 5 mai-juin
const periode = (d = new Date()) => ({ 8: 1, 9: 1, 10: 2, 11: 2, 0: 3, 1: 3, 2: 4, 3: 4, 4: 5, 5: 5 })[d.getMonth()] || 1;
const vacancesProches = (d = new Date()) => { const m = d.getMonth(), j = d.getDate(); return (m === 11 && j >= 5) || (m === 1 && j <= 20) || (m === 3 && j <= 15) || (m === 5 && j >= 10) };
const dejaTravaille = (k, m, n) => acts(k.id).some(a => matDe(a) === m && (a.titre || "").toLowerCase().includes(n.toLowerCase().slice(0, 18)));

function blocProgramme(k, m, parent) {
  const p = programmeDe(k.classe, m);
  if (!p) return `<details class="prog"><summary>📚 Programme de ${esc(k.classe)} en ${esc(m)}</summary><p class="note">${k.progEcole?.[m] ? "Programme de l'école : " + esc(k.progEcole[m]) : "Pas de programme national intégré pour cette matière : " + (parent ? "ajoute la progression de l'école plus bas, Claude s'en servira partout." : "ton professeur suit le programme de ton école.")}</p></details>`;
  const pe = periode();
  return `<details class="prog"><summary>📚 Programme officiel de ${esc(k.classe)} en ${esc(m)}</summary><p class="note">${esc(p.src)}</p>
    ${p.periodes ? `<p class="periode"><b>En ce moment (période ${pe}) :</b> ${esc(p.periodes[pe] || "")}</p>` : ""}
    ${p.parties.map(([t, n]) => `<h4>${esc(t)}</h4><ul class="notions">${n.map(x => `<li>${dejaTravaille(k, m, x) ? "✅ " : ""}${esc(x)}${parent ? ` <button class="mini lien" data-outil="eval" data-m="${esc(m)}" data-c="${esc(x)}">Réviser</button>` : ""}</li>`).join("")}</ul>`).join("")}</details>`;
}

/** Ébauches prêtes à lancer, tirées des prompts gardés en mémoire et du programme. */
function propositions(k, m) {
  const out = [], p = programmeDe(k.classe, m), pe = periode();
  const diff = k.diffMat?.[m] || "";
  const libres = notionsDe(p).filter(n => !dejaTravaille(k, m, n));
  const duMoment = p?.periodes?.[pe] ? p.periodes[pe].split(" ; ")[0] : libres[0];
  if (diff) out.push({ id: "eval", m, c: diff, niveau: "facile", t: `Retravailler « ${diff} »`, pq: `C'est ce qui lui pose problème en ${m} : une évaluation douce, avec la partie cours et les pièges.` });
  if (duMoment) out.push({ id: "test", m, c: duMoment, t: `Fiche + évaluation : ${duMoment}`, pq: p?.periodes?.[pe] ? `Au programme de la période ${pe}. Ajoute les photos du cours si tu les as.` : "Une notion du programme pas encore travaillée. Ajoute les photos du cours si tu les as." });
  if (libres[1]) out.push({ id: "controle", m, c: libres[1], t: `Contrôle annoncé ? 3 soirs sur « ${libres[1]} »`, pq: "Le parcours des 3 soirs, adapté chaque soir à ses réponses. Change le chapitre si besoin." });
  if (/fran/i.test(m)) out.push({ id: "dictee", m, t: "La dictée de la semaine", pq: "Prends la liste de dictée en photo (et ajoute ce que tu veux) : version papier + dictée lue à voix haute." });
  if (!p) out.push({ id: "fiche", m, t: `Fiches de révision en ${m}`, pq: "Prends le cours en photo : une fiche A4 par chapitre, sans rien ajouter, et les questions à lui poser." });
  if (libres[2] && k.passions) out.push({ id: "film", m, c: libres[2], t: `Film NotebookLM : ${libres[2]}`, pq: `Habillé avec ce qu'${k.genre === "fille" ? "elle" : "il"} adore : ${k.passions}.` });
  return out.slice(0, 4);
}
function propositionsGenerales(k) {
  const out = [];
  if (vacancesProches()) out.push({ id: "vacances", m: "", t: "Révisions de vacances (10 jours)", pq: "Les vacances approchent : 10 minutes par jour de jeux français + maths sur le programme du trimestre." });
  for (const m of matieresDe(k)) { const p = propositions(k, m); if (p[0]) out.push(p[0]); if (out.length >= 4) break }
  return out;
}
function cartesPropositions(l, titre = "Propositions prêtes à lancer") {
  if (!l.length) return "";
  return `<h3>💡 ${titre}</h3><div class="tools">${l.map(x => `<button class="tool propo" data-outil="${x.id}" data-m="${esc(x.m || "")}" data-c="${esc(x.c || "")}" data-n="${esc(x.niveau || "")}" data-pq="${esc(x.pq)}">${icone(x.id)}<span><b>${esc(x.t)}</b><span>${esc(x.pq)}</span></span></button>`).join("")}</div>`;
}

/* ---------- Onglet « Mes éléments » ---------- */
let elems = { photos: [] };
function vueElements(v) {
  const k = kid(); photos = elems.photos;
  v.innerHTML = `<div class="panel"><button class="back" data-go="parent">← Espace parent</button><h2>Mes éléments</h2>
    <p class="note">Donne ce que tu as sous la main pour ${esc(k.nom)} (${esc(k.classe)}). L'appli te propose ensuite quoi générer, avec les prompts que tu m'as confiés et le programme officiel.</p>
    <form id="fel">
      ${blocPhotos("Photos ou documents : cours, exercices, PDF, Word, captures École Directe ou agenda", "facultatif")}
      <div class="row"><label>Ces photos sont<select name="type"><option value="">— rien ou pas de photo —</option><option value="cours">le cours</option><option value="exos">des exercices</option><option value="cours+exos">le cours et des exercices</option><option value="agenda">École Directe / l'agenda (toute la famille)</option><option value="mots">la liste de mots de la semaine</option></select></label>
      <label>Matière<input name="matiere" list="lmat2" value="${esc(elems.matiere || "")}" autocomplete="off"><datalist id="lmat2">${matieresDe(k).map(m => `<option value="${esc(m)}">`).join("")}</datalist></label>
      ${champ("chapitre", "Chapitre", elems.chapitre, "ex. Les fractions")}</div>
      <div class="row"><label>Un contrôle est prévu le<input name="date" type="date" value="${esc(elems.date || "")}"></label>${champ("mots", "Mots de la semaine", elems.mots, "séparés par des virgules")}${champ("notion", "Notion du moment", elems.notion, "ex. le passé composé")}</div>
      <h3>Pour personnaliser</h3>
      <div class="row"><label>Ce qu'${k.genre === "fille" ? "elle" : "il"} adore<input name="passions" value="${esc(k.passions)}" placeholder="le foot, les mangas…"></label><label>Ce qui lui pose problème<input name="difficultes" value="${esc(k.difficultes)}" placeholder="les accords, la table de 7…"></label><label>C'est<select name="genre"><option value="">—</option><option value="fille" ${k.genre === "fille" ? "selected" : ""}>une fille</option><option value="garçon" ${k.genre === "garçon" ? "selected" : ""}>un garçon</option></select></label></div>
      <div class="actions"><button class="btn k">Voir ce que je peux générer</button></div>
    </form><div id="reco"></div></div>`;
  $("#files").onchange = async () => { await ajouterPhotos($("#files").files); elems.photos = photos };
  peindrePhotos();
  $("#fel").type.value = elems.type || "";
  $("#fel").onsubmit = async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    Object.assign(elems, f, { photos });
    if (f.matiere) elems.matiere = normMatiere(f.matiere, matieresDe(k));
    const k2 = { ...kid(), passions: f.passions.trim(), difficultes: f.difficultes.trim(), genre: f.genre };
    await sauverEnfant(k2);
    $("#reco").innerHTML = cartesPropositions(recommandations(k2, elems), "Ce que je te propose de générer") || `<p class="vide">Ajoute au moins une photo, une matière, une date de contrôle ou des mots de la semaine.</p>`;
    $("#reco").scrollIntoView({ behavior: "smooth" });
  };
}
function recommandations(k, e) {
  const m = e.matiere, c = e.chapitre, out = [], ph = e.photos.length;
  const jours = e.date ? joursEntre(aujourdhui(), e.date) : null;
  if (e.type === "agenda" && ph) out.push({ id: "orga", t: "L'orga de la semaine pour toute la famille", pq: "Planning A4 aux couleurs de chaque enfant, devoirs et révisions séparés, évaluations repérées." });
  if (e.mots || e.type === "mots") out.push({ id: "dictee", m: normMatiere("Français", matieresDe(k)), c: e.notion, t: "La dictée interactive", pq: "Exercices d'entraînement + dictée lue à voix haute, dans l'univers de ses passions." });
  if (jours != null && jours >= 0 && m) {
    if (jours <= 4) out.push({ id: "controle", m, c, t: `Contrôle dans ${jours} jour${jours > 1 ? "s" : ""} : le parcours des 3 soirs`, pq: "Petit test, cours, deux contrôles blancs ; chaque soir s'adapte à ses réponses." });
    else out.push({ id: "test", m, c, t: `Contrôle dans ${jours} jours : fiche + évaluation`, pq: `Tu as le temps : fiche à apprendre maintenant, puis le parcours des 3 soirs à lancer ${jours - 3 > 0 ? "dans " + (jours - 3) + " jours" : "bientôt"}.` });
  }
  if (m && /cours/.test(e.type)) { out.push({ id: "fiche", m, c, t: "Fiches de révision A4", pq: "Uniquement le cours, notions en gras, définitions encadrées, 3 questions par fiche + questions pour toi à l'oral." }); out.push({ id: "cours", m, c, t: "Cours illustré + QCM", pq: "Carte du chapitre, une fiche par notion, QCM et corrigé pour toi." }); if (k.passions) out.push({ id: "film", m, c, t: "Film NotebookLM", pq: "Les 2 textes remplis avec ses passions, prêts à coller." }) }
  if (m && /exos/.test(e.type)) out.push({ id: "eval", m, c, t: "Évaluation interactive", pq: "Inspirée de ses exercices, avec la partie cours et les pièges à éviter." });
  if (m && !out.some(x => x.m === m)) out.push({ id: ph ? "test" : "eval", m, c, t: ph ? "Fiche + évaluation" : "Évaluation à partir du programme", pq: ph ? "Le raccourci « test »." : "Sans photo, Claude s'appuie sur le programme officiel de la classe." });
  if (vacancesProches()) out.push({ id: "vacances", t: "Révisions de vacances", pq: "10 jours de jeux, un niveau débloqué par jour." });
  return out.map(x => ({ ...x, photos: ["orga", "dictee"].includes(x.id) && e.type !== (x.id === "orga" ? "agenda" : "mots") ? [] : e.photos, mots: e.mots, date: e.date }));
}

function termine(a) {
  if (a.type === "doc") return !!a.vu;
  if (a.outil === "controle") return (a.res || []).filter(Boolean).length >= 3;
  if (a.outil === "vacances") return Object.keys(a.res || {}).length >= 10;
  return !!a.res?.total && a.res.details.filter(Boolean).length >= a.res.total;
}
function etat(a) {
  if (a.type === "doc") return a.vu ? "Lu" : "À lire";
  if (a.outil === "controle") { const n = (a.res || []).filter(Boolean).length; return n >= 3 ? "Terminé" : `Soir ${n + 1} sur 3` }
  if (a.outil === "vacances") { const n = Object.keys(a.res || {}).length; return n >= 10 ? "Parcours terminé" : `Niveau ${n + 1} sur 10` }
  return a.res?.total ? `Score ${a.res.score}/${a.res.total}` : "À faire";
}

/* ---------- Vue parent ---------- */
function vueParent(v) {
  const k = kid();
  v.innerHTML = `<div class="layout">
    <aside class="profil">
      <h2>${esc(k.nom)}</h2><p class="note">${esc(k.classe)} · ${esc(k.age)} ans</p>
      <dl><dt>Ce qu'${k.genre === "fille" ? "elle" : k.genre === "garçon" ? "il" : "il ou elle"} adore</dt><dd>${esc(k.passions) || "<em>à compléter</em>"}</dd><dt>Ce qui pose problème</dt><dd>${esc(k.difficultes) || "<em>à compléter</em>"}</dd></dl>
      <div class="actions"><button class="btn alt" data-edit="${esc(k.id)}">Modifier</button><button class="btn alt" data-go="resultats">Résultats</button><button class="btn alt" data-go="reglages">Réglages</button></div>
      ${pret() ? "" : `<p class="alerte">Pour créer des activités, ${serveur() ? "connecte-toi" : "ajoute ta clé API"} dans <a href="#reglages">Réglages</a>.</p>`}
    </aside>
    <section><h3 class="h-creer">Que veux-tu préparer ?</h3>
    <div class="creer"><button class="vite k" data-go="elements"><span class="e">📎</span><b>J'ai des documents</b><small>Dépose photos ou PDF, je te propose quoi créer</small></button>${["dictee", "orga", "eval", "test", "fiche", "controle", "cours", "prof", "film", "vacances", "heros"].map(id => OUTILS.find(o => o.id === id)).filter(Boolean).map(o => `<button class="vite" data-outil="${o.id}">${icone(o.id)}<b>${o.t}</b></button>`).join("")}</div>
    ${cartesPropositions(propositionsGenerales(k), "Propositions pour " + esc(k.nom))}
    <h3 class="h-mat">Par matière</h3>${grilleMatieres(k)}
    ${(() => { const j = store.keys("job:").map(x => store.get(x)).filter(Boolean); return j.length ? `<h3>En préparation</h3><div class="liste">${j.map(x => `<div class="ligne"><span class="pastille" data-enfant="${esc(x.enfant || "")}"></span><b>${esc((OUTILS.find(o => o.id === x.sub) || { t: "Adaptation du soir suivant" }).t)}</b><span>${esc(nomDe(x.enfant))} · ${x.erreur ? "⚠️ " + esc(x.erreur) : "⏳ quelques minutes"}</span></div>`).join("")}</div>` : "" })()}
    <h3>Dernières créations</h3><div class="liste">${acts().slice(0, 10).map(a => `<button class="ligne" data-go="act-${a.id}"><span class="pastille" data-enfant="${esc(a.enfant)}"></span><b>${esc(a.titre)}</b><span>${esc(nomDe(a.enfant))} · ${new Date(a.date).toLocaleDateString("fr-FR")} · ${esc(etat(a))}</span></button>`).join("") || "<p class='note'>Rien encore.</p>"}</div></section></div>`;
}
const nomDe = id => id === "famille" ? "Famille" : enfants().find(e => e.id === id)?.nom || id;

/* ---------- Outils ---------- */
function champ(n, l, val = "", ph = "", extra = "") { return `<label>${l}<input name="${n}" value="${esc(val)}" placeholder="${esc(ph)}" ${extra}></label>` }
const ACCEPT = "image/*,application/pdf,.pdf,.docx,.txt,.md,text/plain";
function blocPhotos(t, statut) { return `<label class="drop" id="drop">📎 ${t}${statut === "obligatoire" ? "" : ` <span class="note">(${statut})</span>`}<br><span class="note">Photos, PDF, Word ou texte : appuie pour choisir, ou glisse les fichiers ici</span><input type="file" id="files" accept="${ACCEPT}" multiple hidden></label><div class="thumbs" id="thumbs"></div>` }

function vueOutil(v, id) {
  const o = OUTILS.find(x => x.id === id); if (!o) return aller("parent");
  const k = kid();
  const pre = preOutil?.id === id ? preOutil : {};
  photos = pre.photos ? [...pre.photos] : [];
  if (pre.matiere) pre.matiere = normMatiere(pre.matiere, matieresDe(k));
  const chap = (ph = "") => { const n = notionsDe(programmeDe(k.classe, pre.matiere)); return `<label>Chapitre ou notion<input name="chapitre" list="lchap" value="${esc(pre.chapitre || "")}" placeholder="${esc(ph)}" autocomplete="off"><datalist id="lchap">${n.map(x => `<option value="${esc(x)}">`).join("")}</datalist></label>` };
  const mat = (ph = "") => `<label>Matière<input name="matiere" list="lmat" value="${esc(pre.matiere || "")}" placeholder="${esc(ph)}" required autocomplete="off"><datalist id="lmat">${matieresDe(k).map(m => `<option value="${esc(m)}">`).join("")}</datalist></label>`;
  const F = {
    orga: () => `<p class="note">Couleurs : ${enfants().map(e => `<span class="puce" data-enfant="${esc(e.id)}">${esc(e.nom)}</span>`).join(" ")}</p>${blocPhotos("Captures École Directe, photos de l'agenda ou PDF", "obligatoire")}<div class="row">${champ("semaine", "Semaine du", pre.semaine, "ex. lundi 4 janvier")}</div>`,
    fiche: () => `<div class="row">${mat("ex. Histoire")}</div>${blocPhotos("Le cours : photos, PDF ou Word", "obligatoire")}`,
    cours: () => `<div class="row">${mat("ex. Technologie")}${champ("univers", "Son univers (pour le style)", k.passions, "le foot, les mangas…")}</div>${blocPhotos("Le cours : photos, PDF ou Word", "obligatoire")}`,
    test: () => `<div class="row">${mat("ex. Maths")}${chap("ex. Les fractions")}${niveau()}</div>${blocPhotos("Le cours et les exercices : photos, PDF ou Word", "obligatoire")}`,
    eval: () => `<div class="row">${mat("ex. Maths")}${chap("ex. Les fractions")}${niveau()}</div>${blocPhotos("Le cours et les exercices : photos, PDF ou Word", "conseillé")}`,
    controle: () => `<div class="row">${mat("ex. Maths")}${chap("ex. Symétrie centrale")}${champ("materiel", "Matériel", pre.materiel, "feuille, stylo, équerre, compas…")}</div>${blocPhotos("Le cours : photos, PDF ou Word", "conseillé")}`,
    dictee: () => `${blocPhotos("La dictée : photo, PDF ou Word (liste de mots, leçons, dates)", "conseillé")}<p class="note">Tout est en général sur la photo : tu peux laisser le reste vide.</p><label>Mots de la semaine <span class="note">(facultatif si la photo les montre)</span><textarea name="mots" placeholder="séparés par des virgules">${esc(pre.mots || "")}</textarea></label><div class="row">${champ("notion", "Notion du moment (facultatif)", pre.notion || pre.chapitre, "ex. les accords des verbes au présent")}<label>Phrases de dictée<select name="nb"><option>2</option><option>3</option><option>4</option><option>5</option></select></label></div><label>À ajouter en plus <span class="note">(facultatif)</span><textarea name="ajout" placeholder="ex. insiste sur les accents ; ajoute le mot « trésor » ; thème foot ; une phrase plus courte"></textarea></label>`,
    prof: () => `<div class="row">${mat("ex. Houmach")}</div>${blocPhotos("Le cours ou l'exercice", "facultatif")}`,
    vacances: () => `<div class="row">${champ("univers", "Ses passions", k.passions, "le foot, la magie, les jeux vidéo")}</div>`,
    film: () => `<div class="row">${mat("ex. Histoire")}${chap("ex. La Révolution française")}<label>Format<select name="format"><option>une quête</option><option>une enquête</option><option>un championnat</option></select></label>${champ("univers", "Ce qu'il ou elle adore", k.passions)}</div>${blocPhotos("Le cours : photos, PDF ou Word", "obligatoire")}`,
    heros: () => { const p = (k.passions || "").split(/,|\set\s/).map(s => s.trim()); return `<div class="row">${champ("p1", "Passion 1", p[0] || "")}${champ("p2", "Passion 2", p[1] || "")}${champ("detail", "Un détail à garder", "", "coiffure, lunettes, doudou")}</div>` },
  };
  const pour = o.fam ? "toute la famille" : `${esc(k.nom)} (${esc(k.classe)})`;
  // Ce que la mémoire demande toujours : ses passions et ce qui lui pose problème (demandés s'ils manquent)
  const manque = !k.passions || !k.difficultes;
  const profil = o.fam || id === "heros" ? "" : `<details class="profil-outil" ${manque ? "open" : ""}><summary>Adapté à ${esc(k.nom)} : ${esc(k.passions || "passions à compléter")}${k.difficultes ? " · " + esc(k.difficultes) : ""}</summary><div class="row"><label>Ce qu'${k.genre === "fille" ? "elle" : k.genre === "garçon" ? "il" : "il ou elle"} adore<input name="_passions" value="${esc(k.passions)}" placeholder="le foot, les mangas…"></label><label>Ce qui lui pose problème<input name="_difficultes" value="${esc(k.difficultes)}" placeholder="les accords, la table de 7…"></label></div><p class="note">Enregistré dans son profil : Claude s'en sert dans les exemples et les quiz de tous les outils.</p></details>`;
  v.innerHTML = `<div class="panel"><button class="back" data-go="${pre.matiere ? "matiere-" + encodeURIComponent(pre.matiere) : "parent"}">← ${pre.matiere ? esc(pre.matiere) : "Tous les outils"}</button>${icone(id)}<h2>${o.t}</h2><p class="note">Pour ${pour}${o.fam ? "" : " · change d'enfant en haut"}</p>
    <form id="tform">${F[id]()}${profil}<div class="actions"><button class="btn k" id="go">${id === "heros" ? "Préparer le texte" : id === "prof" ? "Ouvrir le prof particulier" : "Créer"}</button></div></form><div id="out"></div></div>`;
  const inp = $("#files");
  if (inp) {
    inp.onchange = () => ajouterPhotos(inp.files);
    const d = $("#drop");
    d.ondragover = e => { e.preventDefault(); d.classList.add("on") }; d.ondragleave = () => d.classList.remove("on");
    d.ondrop = e => { e.preventDefault(); d.classList.remove("on"); ajouterPhotos(e.dataTransfer.files) };
  }
  peindrePhotos();
  const im = $("#tform [name=matiere]");
  if (im && $("#lchap")) im.onchange = () => { $("#lchap").innerHTML = notionsDe(programmeDe(k.classe, normMatiere(im.value, matieresDe(k)))).map(x => `<option value="${esc(x)}">`).join("") };
  if (pre.pourquoi) $("#tform").insertAdjacentHTML("beforebegin", `<p class="status">💡 ${esc(pre.pourquoi)}</p>`);
  $("#tform").onsubmit = e => { e.preventDefault(); lancer(o, Object.fromEntries(new FormData(e.target))) };
}
const niveau = () => { const n = preOutil?.niveau || "moyen"; return `<label>Difficulté<select name="niveau">${["facile", "moyen", "difficile"].map(x => `<option ${x === n ? "selected" : ""}>${x}</option>`).join("")}</select></label>` };

async function ajouterPhotos(list) {
  const erreurs = [];
  for (const f of list) { try { photos.push(await fichier(f)) } catch (e) { erreurs.push(e.message || `« ${f.name} » n'a pas pu être lu.`) } }
  peindrePhotos();
  if (erreurs.length) alert(erreurs.join("\n"));
}
function peindrePhotos() {
  const t = $("#thumbs"); if (!t) return;
  t.innerHTML = photos.map((p, i) => `<div>${p.url ? `<img src="${p.url}" alt="Photo ${i + 1}">` : `<span class="doc-vignette" title="${esc(p.nom)}">${p.icone || "📄"}<small>${esc(p.nom)}</small></span>`}<button type="button" data-rm="${i}" aria-label="Retirer la photo">✕</button></div>`).join("");
}

const statut = (t, err) => { const o = $("#out"); if (!o) return; let s = o.querySelector(".status"); if (!s) { s = document.createElement("div"); o.prepend(s) } s.className = "status" + (err ? " err" : ""); s.textContent = t };

async function lancer(o, val) {
  let k = kid(); const id = o.id;
  if ("_passions" in val) {
    const p = val._passions.trim(), d = val._difficultes.trim(); delete val._passions; delete val._difficultes;
    if (p !== (k.passions || "") || d !== (k.difficultes || "")) { k = { ...k, passions: p, difficultes: d }; await sauverEnfant(k) }
  }
  if (val.matiere) val.matiere = normMatiere(val.matiere, matieresDe(k));
  if (id === "dictee") { val.matiere = normMatiere("Français", matieresDe(k)); if (!photos.length && !(val.mots || "").trim()) return statut("Ajoute la photo de la dictée ou écris les mots de la semaine.", true) }
  if (id === "heros") return montrerTexte($("#out"), [["Le texte", herosTexte(k, val)]], etapesHeros(k));
  if (id === "prof") { chat = { matiere: val.matiere, photos: [...photos] }; return aller("prof") }
  if (o.photos === "obligatoire" && !photos.length) return statut("Ajoute au moins une photo ou un document.", true);
  if (!pret()) return statut(serveur() ? "Connecte-toi d'abord dans Réglages." : "Ajoute ta clé API dans Réglages.", true);
  const go = $("#go"); go.disabled = true; $("#out").innerHTML = "";
  statut("Claude lit les photos et prépare tout… compte 1 à 4 minutes ☕ Tu peux laisser cet écran ouvert.");
  tache = new AbortController();
  const base = { enfant: o.fam ? "famille" : k.id, val, matiere: val.matiere || "", date: new Date().toISOString() };
  const LONG = ["orga", "fiche", "cours", "controle", "vacances"];
  const demande = sub => ask({
    system: SYSTEM, images: photos, schema: SCHEMAS[sub], effort: sub === "film" ? "medium" : "high", signal: tache.signal, long: LONG.includes(sub),
    text: prompt(sub, { ...val, nbPhotos: photos.length }, k, enfants()) + refProgramme(sub, k, val),
    onText: t => statut(`Rédaction en cours… ${Math.min(99, Math.max(1, Math.round(t.length / 120)))} %`),
  });
  try {
    const subs = id === "test" ? ["fiche", "eval"] : [id];
    const rs = await Promise.all(subs.map(demande));
    const faits = [], attente = [];
    for (let i = 0; i < subs.length; i++) {
      if (rs[i]?.lot) { await store.set("job:" + uid(), { lot: rs[i].lot, sub: subs[i], ...base }); attente.push(subs[i]) }
      else if (subs[i] === "film") return montrerTexte($("#out"), [["Texte 1", rs[i].texte1], ["Texte 2", rs[i].texte2]], etapesFilm, rs[i].doutes);
      else faits.push(await construire(subs[i], rs[i], base));
    }
    if (faits.length) montrerCreation(faits);
    if (attente.length) { statut(`C'est lancé ! ${attente.length > 1 ? "Les documents se préparent" : "Le document se prépare"} en arrière-plan (quelques minutes). Tu peux fermer l'appli : ${attente.length > 1 ? "ils apparaîtront" : "il apparaîtra"} tout seul dans l'espace de ${nomDe(base.enfant)}.`); suivreJobs() }
  } catch (e) {
    if (e.name === "AbortError" || /abort/i.test(e.message)) return;
    statut(e.message || String(e), true);
  } finally { go.disabled = false; tache = null }
}

/** Le programme officiel (et celui de l'école) joint à chaque demande. */
function refProgramme(sub, k, val) {
  if (sub === "orga") return "";
  if (sub === "vacances") return "\n\nRéférence (premier trimestre = périodes 1 et 2) :\n" + ["Français", "Maths"].map(m => texteProgramme(k, normMatiere(m, matieresDe(k)), k.progEcole?.[m])).join("\n");
  if (!val.matiere) return "";
  const t = texteProgramme(k, val.matiere, k.progEcole?.[val.matiere]);
  return t ? `\n\nRéférence pour situer le travail${["fiche", "cours", "film"].includes(sub) ? " (le contenu vient d'abord des photos du cours ; s'il n'y a pas de photo, appuie-toi sur ce programme et signale-le)" : " (les photos du cours restent prioritaires)"} :\n${t}` : "";
}

/** Transforme une réponse de Claude en activité rangée chez l'enfant. */
async function construire(sub, r, base) {
  const val = base.val || {};
  const a = { id: uid(), enfant: base.enfant, outil: sub, matiere: base.matiere || val.matiere || "", date: base.date || new Date().toISOString() };
  if (sub === "orga") Object.assign(a, { type: "doc", jeu: false, titre: "Orga de la semaine" + (r.titreSemaine ? " · " + r.titreSemaine.replace(/^semaine\s*/i, "") : val.semaine ? " · " + val.semaine : ""), orga: r, doutes: r.doutes, evaluations: r.evaluations, coches: {} });
  else if (["orga", "fiche", "cours"].includes(sub)) Object.assign(a, { type: "doc", jeu: sub !== "orga", titre: { orga: "Orga de la semaine", fiche: "Fiches de révision", cours: "Cours illustré" }[sub] + (val.chapitre ? " · " + val.chapitre : val.matiere ? " · " + val.matiere : val.semaine ? " · " + val.semaine : ""), html: r.html, oral: r.oral, doutes: r.doutes, evaluations: r.evaluations });
  else if (sub === "dictee") Object.assign(a, { titre: r.titre || "Dictée", data: { titre: r.titre, intro: r.intro, cours: [], exercices: [...r.exercices, ...r.phrases.map(p => ({ type: "dictee", consigne: "Écris la phrase que tu entends.", choix: [], bonne: p, accepte: [], explication: "", indice: "Écoute-la autant de fois que tu veux, et pense aux accords." }))], papier: r.papier, phrases: r.phrases, mots: val.mots, notion: val.notion } });
  else if (sub === "controle") Object.assign(a, { titre: `Contrôle · ${val.chapitre || val.matiere || ""}`, data: r, res: [] });
  else if (sub === "vacances") Object.assign(a, { titre: r.titre || "Révisions de vacances", data: r, res: {} });
  else Object.assign(a, { outil: "eval", titre: r.titre || `Évaluation · ${val.chapitre || val.matiere || ""}`, data: r });
  await sauverAct(a);
  return a;
}

/* ---------- Traitements en arrière-plan ---------- */
let suivi = null;
async function suivreJobs() {
  clearTimeout(suivi);
  const jobs = store.keys("job:").map(k => [k, store.get(k)]).filter(([, j]) => j);
  if (!jobs.length || !pret()) return;
  let change = false;
  for (const [cle, j] of jobs) {
    try {
      const r = await suivreLot(j.lot, SCHEMAS[j.sub]);
      if (!r) continue;
      if (j.sub === "adapter") { const a = store.get("act:" + j.act); if (a) { a.data.soirs[j.soir] = r; await sauverAct(a) } }
      else await construire(j.sub, r, j);
      await store.set(cle, null); change = true;
    } catch (e) { j.erreur = e.message; await store.set(cle, j); if (/autoris|Connecte/.test(e.message)) break }
  }
  if (change && /^(parent|enfant)?$/.test(location.hash.slice(1))) route();
  suivi = setTimeout(suivreJobs, 20000);
}

function montrerCreation(list) {
  const o = $("#out"); o.innerHTML = "";
  statut(`C'est prêt et rangé dans l'espace de ${nomDe(list[0].enfant)}.`);
  for (const a of list) { const d = document.createElement("div"); o.append(d); rendreAct(d, a, true) }
}

/* ---------- Affichage d'une activité ---------- */
function vueAct(v, id) {
  const a = store.get("act:" + id); if (!a) return aller(parentOuvert ? "parent" : "enfant");
  v.innerHTML = `<div class="panel"><button class="back" data-go="${parentOuvert ? "parent" : "enfant"}">← Retour</button><div id="act"></div></div>`;
  rendreAct($("#act"), a, parentOuvert);
}

function rendreAct(el, a, parent) {
  const k = enfants().find(e => e.id === a.enfant) || kid();
  el.innerHTML = `${icone(a.outil)}<h2>${esc(a.titre)}</h2>`;
  const corps = document.createElement("div"); el.append(corps);
  if (a.type === "doc") return rendreDoc(corps, a, parent);
  if (parent) {
    const bar = document.createElement("div"); bar.className = "actions";
    bar.innerHTML = `${a.outil === "dictee" ? `<button class="btn k" data-papier>Version papier (PDF)</button>` : ""}${a.data.cours?.length || a.outil === "controle" ? `<button class="btn alt" data-pdfcours>Partie cours en PDF</button>` : ""}<button class="btn alt" data-voir>Voir les réponses de ${esc(k.nom)}</button><button class="btn alt danger" data-suppr>Supprimer</button>`;
    el.insertBefore(bar, corps);
    bar.querySelector("[data-suppr]").onclick = async () => { if (bar.dataset.sure) { await store.set("act:" + a.id, null); aller("parent") } else { bar.dataset.sure = 1; bar.querySelector("[data-suppr]").textContent = "Confirmer la suppression" } };
    bar.querySelector("[data-voir]").onclick = () => { const p = document.createElement("pre"); p.className = "resume"; p.textContent = a.outil === "controle" ? (a.res || []).map((r, i) => `Soir ${i + 1}\n${resumeResultats(r)}`).join("\n\n") || "Pas encore fait." : a.outil === "vacances" ? Object.entries(a.res || {}).map(([j, r]) => `Jour ${+j + 1} : ${r.score}/${r.total}`).join("\n") || "Pas encore commencé." : resumeResultats(a.res); bar.after(p) };
    const pp = bar.querySelector("[data-papier]");
    if (pp) pp.onclick = async () => { const tmp = document.createElement("div"); tmp.className = "hors-ecran"; document.body.append(tmp); afficherPages(tmp, dicteeEnPages(a, k.nom)); pp.disabled = true; try { await pdf(tmp, nomFichier(a, "dictee-papier"), pp) } catch (e) { alert("PDF non créé : " + e.message) } finally { tmp.remove(); pp.disabled = false; pp.textContent = "Version papier (PDF)" } };
    const pc = bar.querySelector("[data-pdfcours]");
    if (pc) pc.onclick = async () => { const tmp = document.createElement("div"); tmp.className = "hors-ecran"; document.body.append(tmp); const d = a.outil === "controle" ? { titre: a.titre, cours: a.data.soirs.flatMap(s => s.cours || []) } : a.data; afficherPages(tmp, coursEnPages(d)); pc.disabled = true; try { await pdf(tmp, nomFichier(a, "cours"), pc) } finally { tmp.remove(); pc.disabled = false; pc.textContent = "Partie cours en PDF" } };
  }
  if (a.outil === "controle") return rendreControle(corps, a, k);
  if (a.outil === "vacances") return rendreVacances(corps, a, k);
  jouer(corps, a.data, { age: k.age, prenom: k.nom, deja: a.res, onReponse: d => { a.res = { score: d.filter(r => r?.ok).length, total: a.data.exercices.length, details: d }; sauverAct(a) } });
}
const nomFichier = (a, s) => `${s}-${nomDe(a.enfant)}-${(a.titre || "").replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40)}.pdf`;

function rendreDoc(el, a, parent) {
  if (!a.vu && !parent) { a.vu = true; sauverAct(a) }
  el.innerHTML = `<div class="actions"><button class="btn k" data-pdf>Télécharger le PDF</button></div>
    ${a.doutes ? `<div class="status err">À vérifier : ${esc(a.doutes)}</div>` : ""}
    ${a.evaluations?.length ? `<div class="panel evals"><h3>Évaluations repérées</h3>${a.evaluations.map((e, i) => `<div class="ligne-eval"><span class="puce" data-enfant="${esc(e.enfant)}">${esc(nomDe(e.enfant))}</span> ${esc(e.matiere)} · ${esc(e.chapitre)} <span class="note">${esc(e.date)}</span> <button class="btn alt" data-prep="${i}">Préparer l'évaluation interactive</button></div>`).join("")}</div>` : ""}
    ${a.orga ? `<p class="note">Tout tient sur une page A4. Touche une ligne pour la cocher.</p>` : ""}<div class="sheet"></div>
    ${parent && a.oral?.length ? `<div class="panel"><h3>Questions à poser à l'oral</h3><ol>${a.oral.map(q => `<li>${esc(q.q)} <span class="note">(${esc(q.r)})</span></li>`).join("")}</ol></div>` : ""}`;
  const sheet = el.querySelector(".sheet");
  let n;
  if (a.orga) {
    const peindreOrga = () => { afficherPages(sheet, orgaHTML(a.orga, enfants(), a.coches || {})); const pg = sheet.querySelector(".page"); const lg = new Image(); lg.src = import.meta.env.BASE_URL + "logo.png"; lg.className = "logo"; lg.alt = ""; pg.prepend(lg); tenirSurUnePage(pg); n = 0 };
    peindreOrga();
    sheet.onclick = e => { const it = e.target.closest("[data-k]"); if (!it) return; a.coches = { ...a.coches, [it.dataset.k]: !a.coches?.[it.dataset.k] }; sauverAct(a); peindreOrga() };
  } else n = afficherPages(sheet, a.html);
  if (n && parent) el.querySelector(".actions").insertAdjacentHTML("beforeend", `<p class="note">${n} page(s) trop longue(s), encadrée(s) en rouge.</p>`);
  const b = el.querySelector("[data-pdf]");
  b.onclick = async () => { b.disabled = true; try { await pdf(el.querySelector(".sheet"), nomFichier(a, a.outil), b) } catch (e) { alert("PDF non créé : " + e.message) } b.disabled = false; b.textContent = "Télécharger le PDF" };
  el.querySelectorAll("[data-prep]").forEach(x => x.onclick = () => {
    const e = a.evaluations[+x.dataset.prep];
    if (enfants().some(k => k.id === e.enfant)) { cur = e.enfant; store.set("cur", cur) }
    preOutil = { id: "eval", matiere: e.matiere, chapitre: e.chapitre }; aller("outil-eval");
  });
}

function rendreControle(el, a, k) {
  const r = a.res || [], n = Math.min(r.filter(Boolean).length, 2);
  const d = a.data;
  el.innerHTML = `<div class="parcours">${d.soirs.map((s, i) => `<div class="soir ${r[i] ? "fait" : i === n ? "actuel" : ""}"><b>Soir ${i + 1}</b><span>${esc(s.titre)}</span>${r[i] ? `<span class="note">${r[i].score}/${r[i].total}</span>` : ""}</div>`).join("")}</div>
    <p class="intro">${esc(d.mot)}</p>${d.materiel?.length ? `<p><b>Matériel :</b> ${d.materiel.map(esc).join(", ")}</p>` : ""}
    <div class="choix-soir">${d.soirs.map((s, i) => `<button class="btn ${i === n ? "k" : "alt"}" data-soir="${i}" ${i > n ? "disabled" : ""}>Soir ${i + 1}</button>`).join("")}</div><div class="jeu"></div>`;
  const ouvrir = i => {
    $$("[data-soir]", el).forEach(b => b.classList.toggle("k", +b.dataset.soir === i));
    const deja = r[i] || (a.partiel?.i === i ? { details: a.partiel.details } : null);
    jouer(el.querySelector(".jeu"), d.soirs[i], { age: k.age, prenom: k.nom, ouvrirCours: true, deja,
      onReponse: det => { if (!r[i]) { a.partiel = { i, details: det }; sauverAct(a) } },
      onFin: async res => { if (r[i]) return; r[i] = res; a.res = r; a.partiel = null; await sauverAct(a); if (i < 2 && pret()) adapter(a, k, i) } });
  };
  $$("[data-soir]", el).forEach(b => b.onclick = () => ouvrir(+b.dataset.soir));
  ouvrir(n);
}
// Adapte automatiquement le soir suivant à partir des réponses
async function adapter(a, k, i) {
  try {
    const next = await ask({ system: SYSTEM, text: adapterPrompt(k, { ...a.data.soirs[i + 1], matiere: a.matiere }, i + 1, resumeResultats(a.res[i])) + (a.matiere ? "\n\n" + texteProgramme(k, a.matiere, k.progEcole?.[a.matiere]) : ""), schema: SCHEMAS.adapter, effort: "medium" });
    if (next.lot) { await store.set("job:" + uid(), { lot: next.lot, sub: "adapter", act: a.id, soir: i + 1 }); return suivreJobs() }
    a.data.soirs[i + 1] = next; a.adapte = (a.adapte || 0) + 1; await sauverAct(a);
  } catch (e) { console.warn("adaptation", e) }
}

function rendreVacances(el, a, k) {
  const d = a.data, res = a.res || {};
  if (!a.joueur) {
    el.innerHTML = `<div class="panel etroit"><p class="intro">${esc(d.joueurIntro)}</p><form id="fj"><label>Ton prénom de joueur<input name="j" required maxlength="20"></label><button class="btn k">C'est parti</button></form></div>`;
    $("#fj", el).onsubmit = e => { e.preventDefault(); a.joueur = e.target.j.value.trim(); a.debut = aujourdhui(); sauverAct(a); rendreVacances(el, a, k) };
    return;
  }
  const ouverts = Math.min(10, joursEntre(a.debut, aujourdhui()) + 1);
  el.innerHTML = `<p class="intro">Joueur : <b>${esc(a.joueur)}</b></p><div class="niveaux">${d.jours.map((j, i) => {
    const etat = res[i] ? "fait" : i < ouverts ? "ouvert" : "ferme";
    return `<button class="niveau ${etat}" data-j="${i}" ${etat === "ferme" ? "disabled" : ""}><b>${i + 1}</b><span>${esc(j.titre)}</span><small>${res[i] ? res[i].score + "/" + res[i].total : etat === "ferme" ? "🔒 demain" : esc(j.matieres)}</small></button>`;
  }).join("")}</div><div class="jeu"></div>`;
  $$("[data-j]", el).forEach(b => b.onclick = () => {
    const i = +b.dataset.j, j = d.jours[i];
    el.querySelector(".niveaux").hidden = true;
    const zone = el.querySelector(".jeu");
    zone.innerHTML = `<button class="back" data-retour>← Tous les niveaux</button><h3>Niveau ${i + 1} · ${esc(j.titre)}</h3><div></div>`;
    zone.querySelector("[data-retour]").onclick = () => rendreVacances(el, a, k);
    jouer(zone.lastElementChild, j, { age: k.age, prenom: a.joueur, deja: res[i], onFin: r => { res[i] = r; a.res = res; sauverAct(a) } });
  });
}

/* ---------- Textes à copier (film, héros) ---------- */
const etapesFilm = `<ol class="steps"><li>Ouvre <a href="https://notebooklm.google.com" target="_blank" rel="noopener">notebooklm.google.com</a>, crée un notebook et ajoute les photos du cours.</li><li>Clique sur le crayon de « Résumé vidéo ».</li><li>Choisis « Vidéo explicative » (pas « Court »), en français.</li><li>Style « Personnalisé » : colle le texte 1.</li><li>« Thème personnalisé » : colle le texte 2.</li><li>Génère, et prévois un café ☕</li></ol>`;
const etapesHeros = k => `<ol class="steps"><li>Ouvre <a href="https://chatgpt.com" target="_blank" rel="noopener">ChatGPT</a> (compte adulte), nouvelle conversation.</li><li>Ajoute 2 photos de ${esc(k.nom)}.</li><li>Colle le texte ci-dessous.</li><li>ChatGPT montre le héros, l'ami et le méchant : valide ou corrige.</li><li>Une page à chaque « suivant » (environ 15 min pour 10 pages ☕).</li><li>Une erreur sur un dessin : dis-le, il refait.</li></ol>`;
function montrerTexte(o, blocs, etapes, doutes) {
  o.innerHTML = `${etapes}${doutes ? `<div class="status err">À vérifier : ${esc(doutes)}</div>` : ""}${blocs.map(([t, x], i) => `<h3>${t}</h3><div class="copy" id="cp${i}">${esc(x)}</div><button class="btn alt" data-copy="cp${i}">Copier ${t.toLowerCase()}</button>`).join("")}`;
}

/* ---------- Prof particulier ---------- */
function vueProf(v) {
  const k = kid();
  if (!chat) chat = { matiere: "", photos: [] };
  chat.msgs ||= [];
  v.innerHTML = `<div class="panel"><button class="back" data-go="${parentOuvert ? "parent" : "enfant"}">← Retour</button>${icone("prof")}<h2>Le prof de ${esc(k.nom)}${chat.matiere ? " · " + esc(chat.matiere) : ""}</h2>
    ${pret() ? "" : `<p class="alerte">Le prof n'est pas encore branché : un parent doit ${serveur() ? "se connecter" : "ajouter la clé API"} dans Réglages.</p>`}
    <div class="chat" id="chat"></div>
    <label class="drop petit" id="drop">📎 Ajouter une photo ou un document<input type="file" id="files" accept="${ACCEPT}" multiple hidden></label><div class="thumbs" id="thumbs"></div>
    <form class="chatbar" id="cform"><input id="cin" placeholder="Écris ta question ici…" autocomplete="off" aria-label="Ta question"><button class="btn k">Envoyer</button></form></div>`;
  photos = chat.photos; peindrePhotos();
  $("#files").onchange = async () => { await ajouterPhotos($("#files").files); chat.photos = photos };
  peindreChat();
  $("#cform").onsubmit = e => { e.preventDefault(); const t = $("#cin").value.trim(); if (t) { $("#cin").value = ""; dire(t) } };
  if (!chat.matiere) {
    $("#chat").innerHTML = `<div class="msg a">Salut ${esc(k.nom)} ! On travaille quelle matière ?</div>`;
    $("#cform").style.display = "none"; $("#drop").style.display = "none";
    $("#chat").insertAdjacentHTML("afterend", `<div class="mats choix-mat">${matieresDe(k).map(m => `<button class="mat" data-prof="${esc(m)}"><span class="emo">${emojiMatiere(m)}</span><b>${esc(m)}</b></button>`).join("")}</div>`);
    return;
  }
  if (!chat.msgs.length) chat.msgs.push({ role: "assistant", content: `Salut ${k.nom} ! On travaille en ${chat.matiere}. C'est sur quoi ? Tu peux m'envoyer une photo de ton exercice ou de ton cours.` });
  peindreChat();
}
function peindreChat() {
  const c = $("#chat"); if (!c) return;
  const age = kid().age;
  c.innerHTML = chat.msgs.map(m => `<div class="msg ${m.role === "user" ? "u" : "a"}">${esc(m.content)}${m.role === "assistant" && age < 9 ? ` <button class="mini" data-say="${esc(m.content)}" aria-label="Écouter">🔊</button>` : ""}</div>`).join("");
  c.scrollTop = 1e9;
}
async function dire(t) {
  const k = kid();
  if (!pret()) { chat.msgs.push({ role: "user", content: t }, { role: "assistant", content: "Je ne suis pas encore branché : un parent doit d'abord se connecter dans Réglages (⚙️ Espace parent › Réglages)." }); return peindreChat() }
  chat.msgs.push({ role: "user", content: t });
  const r = { role: "assistant", content: "…" }; chat.msgs.push(r); peindreChat();
  // Les photos accompagnent le premier message de la conversation
  const hist = chat.msgs.slice(1, -1).map(m => ({ role: m.role, content: m.content }));
  if (chat.photos.length) hist[0] = { role: "user", content: [...chat.photos.map(bloc), { type: "text", text: hist[0].content }] };
  try { r.content = await ask({ system: profSystem(k, chat) + (chat.matiere ? "\n\nRéférence :\n" + texteProgramme(k, chat.matiere, k.progEcole?.[chat.matiere]) : ""), messages: hist, effort: "low", onText: x => { r.content = x; peindreChat() } }) }
  catch (e) { r.content = "Je n'ai pas pu répondre : " + e.message }
  peindreChat();
  if (k.age < 9) parler(r.content);
}

/* ---------- Résultats ---------- */
function vueResultats(v, m) {
  const k = kid(), liste = acts(k.id).filter(a => a.enfant === k.id && a.type !== "doc" && (!m || matDe(a) === m));
  const parMat = [...new Set(liste.map(matDe))].map(x => { const n = liste.filter(a => matDe(a) === x && a.res?.total); return [x, n.length ? Math.round(100 * n.reduce((s, a) => s + a.res.score / a.res.total, 0) / n.length) : null] });
  const ratees = liste.flatMap(a => (a.outil === "controle" ? (a.res || []).filter(Boolean) : a.outil === "vacances" ? Object.values(a.res || {}) : a.res ? [a.res] : []).flatMap(r => r.details.filter(d => d && !d.ok).map(d => ({ ...d, act: a.titre }))));
  v.innerHTML = `<div class="panel"><button class="back" data-go="${m ? "matiere-" + encodeURIComponent(m) : "parent"}">← Retour</button><h2>Résultats de ${esc(k.nom)}${m ? " en " + esc(m) : ""}</h2>
    ${!m && parMat.length ? `<div class="mats">${parMat.map(([x, p]) => `<button class="mat" data-go="resultats-${encodeURIComponent(x || "Autre")}"><span class="emo">${emojiMatiere(x)}</span><b>${esc(x || "Autre")}</b><span class="note">${p == null ? "—" : p + " %"}</span></button>`).join("")}</div>` : ""}
    <div class="liste">${liste.map(a => `<button class="ligne" data-go="act-${a.id}"><b>${esc(a.titre)}</b><span>${new Date(a.date).toLocaleDateString("fr-FR")} · ${esc(etat(a))}</span></button>`).join("") || "<p class='note'>Rien encore.</p>"}</div>
    ${ratees.length ? `<h3>Questions à reprendre</h3><ul class="ratees">${ratees.slice(0, 30).map(d => `<li>${esc(d.consigne)} <span class="note">(${esc(d.act)} · a répondu « ${esc(d.reponse)} »)</span></li>`).join("")}</ul>
    <button class="btn k" id="revoir">Créer une évaluation sur ces erreurs</button>` : ""}</div>`;
  const b = $("#revoir");
  if (b) b.onclick = async () => {
    b.disabled = true; b.textContent = "Création…";
    try {
      const r = await ask({ system: SYSTEM, schema: SCHEMAS.eval, effort: "high", text: `${ctx(k, m)} Voici les questions que ${k.nom} a ratées récemment :\n${ratees.slice(0, 30).map(d => `- ${d.consigne} (a répondu « ${d.reponse} »)`).join("\n")}\nCrée une évaluation interactive de remédiation : une courte partie cours sur les notions en cause, puis 10 questions nouvelles sur les mêmes notions, du plus simple au plus dur.` });
      if (r.lot) { await store.set("job:" + uid(), { lot: r.lot, sub: "eval", enfant: k.id, matiere: m, val: { chapitre: "mes erreurs", matiere: m } }); suivreJobs(); b.textContent = "En préparation, elle apparaîtra dans quelques minutes."; return }
      const a = await construire("eval", { ...r, titre: r.titre || "Revoir mes erreurs" }, { enfant: k.id, matiere: m }); aller("act-" + a.id);
    } catch (e) { b.textContent = e.message; b.disabled = false }
  };
}

/* ---------- Réglages ---------- */
function vueReglages(v) {
  const s = store.session();
  v.innerHTML = `<div class="panel"><button class="back" data-go="parent">← Retour</button><h2>Réglages</h2>
    <h3>Connexion à Claude</h3>
    ${serveur() ? (s ? `<p>Connecté : <b>${esc(s.user.email)}</b>. Ta clé API reste sur le serveur, jamais sur les appareils.</p>
        <form id="fmdp" class="row"><label>Nouveau mot de passe<input name="mdp" type="password" minlength="8" autocomplete="new-password"></label><div class="actions"><button class="btn alt">Changer</button><button class="btn alt" type="button" id="logout">Se déconnecter</button></div></form>`
      : `<p>Connecte-toi une fois sur chaque appareil (le tien et ceux des enfants) avec le compte de la famille.</p>
        <form id="flog" class="row"><label>E-mail<input name="email" type="email" required autocomplete="email"></label><label>Mot de passe<input name="mdp" type="password" required minlength="8" autocomplete="current-password"></label><div class="actions"><button class="btn k">Se connecter</button><button class="btn alt" type="button" id="creer">Créer le compte</button></div></form><p class="err" id="lerr"></p>`)
      : `<p>Colle ta clé API Claude (console.anthropic.com › API keys). Elle reste sur cet appareil.</p>
        <form id="fcle" class="row"><label>Clé API<input name="cle" type="password" value="${esc(cleLocale.get())}" autocomplete="off"></label><div class="actions"><button class="btn k">Enregistrer</button></div></form>`}
    <h3>Code de l'espace parent</h3><p class="note">Empêche les enfants d'ouvrir les outils et les réglages.</p>
    <form id="fpinset" class="row"><label>Nouveau code (4 à 6 chiffres, vide = aucun)<input name="pin" inputmode="numeric" pattern="[0-9]{4,6}" autocomplete="off"></label><div class="actions"><button class="btn alt">Enregistrer</button></div></form>
    <h3>Enfants</h3><div class="actions">${enfants().map(e => `<button class="btn alt" data-edit="${esc(e.id)}">${esc(e.nom)}</button>`).join("")}<button class="btn alt" data-edit="">+ Ajouter un enfant</button></div>
    <h3>Installer l'appli</h3><p>Sur iPhone ou iPad : bouton Partager › « Sur l'écran d'accueil ». Sur Android : menu ⋮ › « Installer l'application ». Sur ordinateur : icône d'installation dans la barre d'adresse.</p>
    <p class="note" id="okmsg"></p></div>`;
  $("#logout")?.addEventListener("click", async () => { await store.logout(); route() });
  const f = $("#flog");
  f?.addEventListener("submit", async e => { e.preventDefault(); try { await store.login(f.email.value.trim(), f.mdp.value); parentOuvert = true; route(); suivreJobs() } catch (x) { $("#lerr").textContent = x.message } });
  $("#creer")?.addEventListener("click", async () => { if (!f.reportValidity()) return; try { const conf = await store.creerCompte(f.email.value.trim(), f.mdp.value); $("#lerr").textContent = conf ? "Compte créé. Clique sur le lien reçu par e-mail, puis reviens te connecter ici." : "Compte créé." } catch (x) { $("#lerr").textContent = x.message } });
  $("#fmdp")?.addEventListener("submit", async e => { e.preventDefault(); try { await store.changerMdp(e.target.mdp.value); $("#okmsg").textContent = "Mot de passe changé." } catch (x) { $("#okmsg").textContent = x.message } });
  $("#fcle")?.addEventListener("submit", e => { e.preventDefault(); cleLocale.set(e.target.cle.value); $("#okmsg").textContent = "Clé enregistrée." });
  $("#fpinset").onsubmit = e => { e.preventDefault(); store.set("pin", e.target.pin.value || null); $("#okmsg").textContent = e.target.pin.value ? "Code enregistré." : "Code supprimé." };
}

/* ---------- Profils ---------- */
function editer(id) {
  const k = enfants().find(x => x.id === id) || { id: "", nom: "", age: "", classe: "6e", couleur: "Vert menthe", passions: "", difficultes: "", genre: "" };
  const f = $("#pform"); f.dataset.id = k.id;
  $("#ptitle").textContent = k.id ? "Profil de " + k.nom : "Nouvel enfant";
  f.classe.innerHTML = CLASSES.map(c => `<option ${c === k.classe ? "selected" : ""}>${c}</option>`).join("");
  f.genre.value = k.genre || "";
  $("#swatches").innerHTML = Object.entries(COULEURS).map(([n, c]) => `<label title="${n}"><input type="radio" name="couleur" value="${n}" ${n === k.couleur ? "checked" : ""}><span style="background:${c}"></span></label>`).join("");
  for (const n of ["nom", "age", "passions", "difficultes"]) f[n].value = k[n] ?? "";
  f.matieres.value = matieresDe(k).join(", ");
  f.dataset.defaut = matieresClasse(k.classe).join(", ");
  $("#pdel").hidden = !k.id || enfants().length < 2;
  $("#dlg").showModal();
}
$("#dlg").addEventListener("close", () => {
  const f = $("#pform"), r = $("#dlg").returnValue, id = f.dataset.id;
  let liste = enfants();
  if (r === "del") { liste = liste.filter(k => k.id !== id); cur = liste[0].id }
  if (r === "ok") {
    const d = Object.fromEntries(new FormData(f)); d.age = +d.age || "";
    const lm = d.matieres.split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
    d.matieres = !lm.length || lm.join(", ") === f.dataset.defaut ? null : lm; // vide ou inchangé = suit la classe
    const nid = id || (d.nom.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "") || "enfant") + uid().slice(-3);
    const k = { ...liste.find(x => x.id === id), ...d, id: nid };
    liste = id ? liste.map(x => x.id === id ? k : x) : [...liste, k]; cur = nid;
  }
  if (r === "ok" || r === "del") { store.set("enfants", liste); store.set("cur", cur) }
  route();
});

/* ---------- Icônes ---------- */
function icone(id) {
  const I = {
    orga: '<rect x="6" y="10" width="44" height="40" rx="8" fill="#eea704"/><rect x="6" y="10" width="44" height="12" rx="6" fill="#043f4d"/><rect x="13" y="28" width="8" height="7" rx="2" fill="#043f4d"/><rect x="24" y="28" width="8" height="7" rx="2" fill="#f7a1c4"/><rect x="35" y="28" width="8" height="7" rx="2" fill="#c3a6e0"/><rect x="13" y="38" width="8" height="7" rx="2" fill="#8fd0f5"/>',
    fiche: '<rect x="10" y="6" width="36" height="44" rx="6" fill="#8fe0b8"/><rect x="16" y="14" width="24" height="8" rx="3" fill="#043f4d"/><rect x="16" y="27" width="24" height="3" rx="1.5" fill="#043f4d"/><rect x="16" y="34" width="18" height="3" rx="1.5" fill="#043f4d"/>',
    cours: '<rect x="8" y="8" width="40" height="30" rx="6" fill="#8fd0f5"/><path d="M24 16v14l12-7z" fill="#043f4d"/><rect x="8" y="42" width="40" height="6" rx="3" fill="#e8e3d3"/><rect x="8" y="42" width="26" height="6" rx="3" fill="#043f4d"/>',
    prof: '<path d="M8 12h40a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H24l-10 9v-9H8a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z" fill="#c3a6e0"/><circle cx="18" cy="26" r="3" fill="#043f4d"/><circle cx="28" cy="26" r="3" fill="#043f4d"/><circle cx="38" cy="26" r="3" fill="#043f4d"/>',
    film: '<rect x="6" y="14" width="34" height="28" rx="6" fill="#ffc09a"/><path d="M40 24l12-7v22l-12-7z" fill="#043f4d"/><circle cx="18" cy="28" r="6" fill="#043f4d"/>',
    heros: '<path d="M28 6l6 13 14 2-10 10 2 14-12-7-12 7 2-14L8 21l14-2z" fill="#f7a1c4" stroke="#043f4d" stroke-width="2.5" stroke-linejoin="round"/>',
    eval: '<rect x="8" y="6" width="40" height="44" rx="7" fill="#ffe066"/><path d="M16 20l4 4 8-8M16 36l4 4 8-8" stroke="#043f4d" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="32" y="18" width="10" height="4" rx="2" fill="#043f4d"/><rect x="32" y="34" width="10" height="4" rx="2" fill="#043f4d"/>',
    test: '<rect x="4" y="10" width="28" height="38" rx="6" fill="#8fe0b8"/><rect x="24" y="6" width="28" height="38" rx="6" fill="#ffe066" stroke="#043f4d" stroke-width="2"/><path d="M31 24l4 4 8-8" stroke="#043f4d" stroke-width="4" fill="none" stroke-linecap="round"/>',
    controle: '<circle cx="28" cy="28" r="22" fill="#043f4d"/><path d="M28 10a18 18 0 1 0 0 36" fill="#eea704"/><circle cx="20" cy="22" r="3" fill="#fff"/><circle cx="32" cy="16" r="2" fill="#fff"/><circle cx="38" cy="30" r="2.5" fill="#fff"/>',
    dictee: '<rect x="10" y="12" width="36" height="36" rx="7" fill="#c3a6e0"/><path d="M18 26q5-6 10 0t10 0M18 36q5-6 10 0t10 0" stroke="#043f4d" stroke-width="3" fill="none"/><circle cx="44" cy="12" r="8" fill="#eea704" stroke="#043f4d" stroke-width="2"/>',
    vacances: '<circle cx="40" cy="16" r="9" fill="#eea704"/><path d="M4 46q12-10 24 0t24 0v6H4z" fill="#8fd0f5"/><path d="M18 46V22" stroke="#043f4d" stroke-width="3"/><path d="M18 22q-10 0-12 8M18 22q10 0 12 8M18 22q-2-8-10-10M18 22q2-8 10-10" stroke="#1f9d6b" stroke-width="4" fill="none" stroke-linecap="round"/>',
  };
  return `<svg class="ico" viewBox="0 0 56 56" aria-hidden="true">${I[id] || I.eval}</svg>`;
}

/* ---------- Événements ---------- */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-go],[data-kid],[data-edit],[data-rm],[data-copy],#mode,[data-say],[data-mat],[data-outil],[data-prof],#verrou"); if (!t) return;
  if (t.closest(".items")) return; // géré par le moteur de jeu
  if (t.dataset.say != null) return parler(t.dataset.say);
  if (t.dataset.go) return aller(t.dataset.go);
  if (t.dataset.mat != null) return aller("matiere-" + encodeURIComponent(t.dataset.mat));
  if (t.dataset.outil) {
    const fromReco = location.hash === "#elements";
    preOutil = { id: t.dataset.outil, matiere: t.dataset.m || "", chapitre: t.dataset.c || "", niveau: t.dataset.n || "", pourquoi: t.dataset.pq || "" };
    if (fromReco) { const typ = elems.type; Object.assign(preOutil, { mots: elems.mots, notion: elems.notion, photos: (t.dataset.outil === "orga") === (typ === "agenda") && (t.dataset.outil !== "dictee" || typ === "mots") ? elems.photos : [] }) }
    return aller("outil-" + t.dataset.outil);
  }
  if (t.dataset.prof != null) { chat = { matiere: t.dataset.prof, photos: [] }; return location.hash.slice(1) === "prof" ? vueProf($("#view")) : aller("prof") }
  if (t.dataset.kid) { cur = t.dataset.kid; store.set("cur", cur); const h = location.hash.slice(1); if (h.startsWith("act-") || h === "prof" || h.startsWith("matiere-")) aller(parentOuvert ? "parent" : "enfant"); else route(); return }
  if (t.dataset.edit != null) return editer(t.dataset.edit);
  if (t.dataset.rm != null) { photos.splice(+t.dataset.rm, 1); if (chat) chat.photos = photos; return peindrePhotos() }
  if (t.dataset.copy) { const x = $("#" + t.dataset.copy).textContent; navigator.clipboard.writeText(x).then(() => t.textContent = "Copié ✓", () => t.textContent = "Sélectionne le texte pour le copier"); return }
  if (t.id === "mode") { const h = location.hash.slice(1) || (parentOuvert ? "parent" : "enfant"); aller(/^(parent|outil-|reglages|resultats|elements)/.test(h) ? "enfant" : "parent") }
  if (t.id === "verrou") { parentOuvert = false; seSouvenir(false); aller("enfant") }
});
addEventListener("hashchange", route);

/* ---------- Démarrage ---------- */
// Eden et Noa sont des filles (précisé par le parent)
{ const l = store.get("enfants"); if (l?.some(e => ["eden", "noa"].includes(e.id) && !e.genre)) store.set("enfants", l.map(e => ["eden", "noa"].includes(e.id) && !e.genre ? { ...e, genre: "fille" } : e)) }
appareil();
store.onChange(route);
route();
store.init().then(() => { route(); suivreJobs() }).catch(e => console.warn(e));
document.addEventListener("visibilitychange", () => { if (!document.hidden) suivreJobs() });
if ("serviceWorker" in navigator && import.meta.env.PROD) navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js").catch(() => {});
