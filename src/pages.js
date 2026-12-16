// Pages A4 : nettoyage du HTML de Claude, aperçu, PDF.
import DOMPurify from "dompurify";
import { esc } from "./util.js";

export function propre(html) {
  html = String(html || "").replace(/^```(html)?|```$/gm, "");
  return DOMPurify.sanitize(html, { FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select", "iframe", "img", "script", "a"], FORBID_ATTR: ["style", "color", "bgcolor"] });
}

/** Affiche les pages dans el, renvoie le nombre de pages qui débordent. */
export function afficherPages(el, html) {
  el.innerHTML = `<div class="feuilles">${propre(html)}</div>`;
  const f = el.querySelector(".feuilles");
  if (!f.querySelector(".page")) { const s = document.createElement("section"); s.className = "page"; s.append(...f.childNodes); f.append(s) }
  ajuster(el);
  const trop = [...f.querySelectorAll(".page")].filter(p => p.scrollHeight > 1130);
  trop.forEach(p => p.classList.add("trop"));
  return trop.length;
}
export function ajuster(root = document) {
  root.querySelectorAll(".feuilles").forEach(f => { const w = f.parentElement.clientWidth; f.style.zoom = Math.min(1, w / 810) });
}
addEventListener("resize", () => ajuster());

/** Construit un PDF à partir des .page de el et le télécharge (ou le partage sur mobile). */
export async function pdf(el, nom, bouton) {
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import("jspdf"), import("html2canvas-pro")]);
  const f = el.querySelector(".feuilles"), z = f.style.zoom; f.style.zoom = 1;
  const pages = [...f.querySelectorAll(".page")];
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  try {
    for (let i = 0; i < pages.length; i++) {
      if (bouton) bouton.textContent = `Page ${i + 1}/${pages.length}…`;
      pages[i].classList.remove("trop");
      const c = await html2canvas(pages[i], { scale: 2, backgroundColor: "#ffffff", width: 794 });
      if (i) doc.addPage();
      doc.addImage(c.toDataURL("image/jpeg", 0.9), "JPEG", 0, 0, 210, Math.min(297, c.height * 210 / c.width));
    }
  } finally { f.style.zoom = z }
  const blob = doc.output("blob");
  const file = new File([blob], nom, { type: "application/pdf" });
  if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer:coarse)").matches) {
    try { await navigator.share({ files: [file], title: nom }); return } catch (e) { if (e.name === "AbortError") return }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nom; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/** Partie cours d'une activité -> HTML de pages A4 (sans appel à Claude). */
export function coursEnPages(act, couleur = "c1") {
  const blocs = (act.cours || []).map(c => `<h2>${esc(c.titre)}</h2>
    ${(c.definitions || []).map(d => `<div class="def"><strong>${esc(d.mot)}</strong> : ${esc(d.def)}</div>`).join("")}
    ${c.essentiel?.length ? `<div class="cle"><ul>${c.essentiel.map(e => `<li>${esc(e)}</li>`).join("")}</ul></div>` : ""}
    ${(c.methodes || []).map(m => `<h3>Méthode : ${esc(m.titre)}</h3><ol>${m.etapes.map(e => `<li>${esc(e)}</li>`).join("")}</ol>`).join("")}
    ${c.pieges?.length ? `<div class="astuce"><strong>Pièges à éviter</strong><ul>${c.pieges.map(e => `<li>${esc(e)}</li>`).join("")}</ul></div>` : ""}
    ${c.exemple ? `<div class="situation"><strong>Exemple :</strong> ${esc(c.exemple)}</div>` : ""}`);
  // Deux notions par page environ ; le contrôle de débordement signale le reste
  const pages = [];
  for (let i = 0; i < blocs.length; i += 2) pages.push(`<section class="page ${couleur}">${i ? "" : `<h1>${esc(act.titre)}</h1>`}${blocs.slice(i, i + 2).join("")}</section>`);
  return pages.join("") || `<section class="page ${couleur}"><h1>${esc(act.titre)}</h1><p>Pas de partie cours.</p></section>`;
}

/** L'orga de la semaine sur UNE page A4 : évaluations en haut, puis chaque soir (devoirs à gauche, révisions à droite). */
export function orgaHTML(o, enfants, coches = {}) {
  const K = id => enfants.find(e => e.id === id);
  const tag = id => { const k = K(id); return k ? `<span class="cl" data-enfant="${esc(id)}">${esc(k.classe)} · ${esc(k.nom)}</span>` : "" };
  const evs = [...(o.evaluations || [])].sort((a, b) => (a.date || "9").localeCompare(b.date || "9"));
  const jours = [...new Set(evs.map(e => e.jour || e.date || "?"))];
  const ligne = (x, cle) => `<div class="it" data-enfant="${esc(x.enfant)}" data-k="${cle}"><span class="box">${coches[cle] ? "☑" : "☐"}</span>${tag(x.enfant)} <b>${esc(x.matiere)}</b> : ${esc(x.texte)}</div>`;
  return `<section class="page orga">
    <h1>Organisation des devoirs</h1>
    <p class="sous">${esc(o.titreSemaine || "")} · à cocher au fur et à mesure</p>
    <p class="legende">${enfants.map(e => `<span class="cl" data-enfant="${esc(e.id)}">${esc(e.classe)} · ${esc(e.nom)}</span>`).join(" ")}</p>
    ${evs.length ? `<div class="evals"><h2>Les évaluations de la semaine</h2><div class="cols">${jours.map(j => `<div class="col"><b>${esc(j)}</b>${evs.filter(e => (e.jour || e.date || "?") === j).map(e => `<div class="ev" data-enfant="${esc(e.enfant)}"><strong>${esc(K(e.enfant)?.classe || "")} ${esc(e.type)}</strong> ${esc(e.matiere)}${e.chapitre ? " : " + esc(e.chapitre) : ""}</div>`).join("")}</div>`).join("")}</div></div>` : ""}
    ${(o.soirs || []).map((s, i) => `<div class="osoir"><div class="bar"><b>${esc(s.jour)}</b>${s.note ? `<span>${esc(s.note)}</span>` : ""}</div><div class="deux">
      <div><h3>Devoirs pour demain</h3>${(s.devoirs || []).map((x, j) => ligne(x, `s${i}d${j}`)).join("") || '<p class="rien">Rien</p>'}</div>
      <div><h3>Révisions pour les évaluations à venir</h3>${(s.revisions || []).map((x, j) => ligne(x, `s${i}r${j}`)).join("") || '<p class="rien">Rien</p>'}</div></div></div>`).join("")}
    ${o.questions?.length ? `<div class="questions"><h3>J'ai besoin de toi</h3>${o.questions.map(q => `<p>${q.enfant ? tag(q.enfant) + " " : ""}${esc(q.texte)}</p>`).join("")}</div>` : ""}
  </section>`;
}
/** Réduit la taille du texte jusqu'à ce que la page tienne sur une feuille A4. */
export function tenirSurUnePage(page) {
  for (let fs = 14; fs >= 7; fs -= 0.5) { page.style.setProperty("--fs", fs + "px"); if (page.scrollHeight <= 1123) return fs }
  return 7;
}

/** Dictée en version papier (sans appel à Claude) : exercices à trous, page de dictée, page parent avec texte et corrigé. */
export function dicteeEnPages(act, prenom = "") {
  if (act.data?.papier?.sections?.length) return dicteePapierRiche(act, prenom);
  const d = act.data || {}, ex = (d.exercices || []).filter(e => e.type !== "dictee"), phrases = (d.exercices || []).filter(e => e.type === "dictee").map(e => e.bonne);
  const trou = `<span class="trou"></span>`;
  const item = e => e.type === "qcm" ? `${esc(e.consigne)}<div class="choix-papier">${e.choix.map(c => `<span>☐ ${esc(c)}</span>`).join("")}</div>`
    : e.type === "vraifaux" ? `${esc(e.consigne)} <span class="vf">☐ Vrai ☐ Faux</span>`
    : `${esc(e.consigne)}<br>${trou}`;
  const pied = n => `<div class="pied">Marelle · Les devoirs, case après case<span>${n}</span></div>`;
  const tete = (t, s) => `<div class="tete-papier"><div class="titre-p">${esc(t)}</div><div class="sous-p">${s}</div></div>`;
  const titre = d.titre || act.titre || "Dictée";
  const coupe = p => esc(p).replace(/([,;:])\s/g, '$1 <b class="cut">/</b> ').replace(/\s(et|avec|pour|qui|quand)\s/g, ' <b class="cut">/</b> $1 ');
  return `<section class="page dictee-papier">${tete(titre, `${esc(prenom)} · Entraînement · Date : ……………`)}
    ${d.intro ? `<div class="sous-p">${esc(d.intro)}</div>` : ""}
    <ol class="ex-papier">${ex.map(e => `<li>${item(e)}${e.indice ? `<div class="aide-p">Indice : ${esc(e.indice)}</div>` : ""}</li>`).join("")}</ol>${pied("Page 1 · pour " + esc(prenom))}</section>
  <section class="page dictee-papier">${tete("La dictée", "Écris sous la dictée, puis relis-toi.")}
    <div class="lignes">${"<div></div>".repeat(18)}</div>
    <div class="relire"><b>Ma relecture</b><br>☐ les accords (pluriel, féminin) &nbsp; ☐ les terminaisons des verbes<br>☐ les accents &nbsp; ☐ la ponctuation et les majuscules</div>${pied("Page 2 · pour " + esc(prenom))}</section>
  <section class="page dictee-papier">${tete("Pour le parent", "Texte à dicter et corrigé. À garder de côté.")}
    <div class="h-p">Texte à dicter</div><p class="note-p">Lis tout le texte une fois, puis dicte groupe par groupe (marqués par <b class="cut">/</b>), deux fois chacun, en donnant la ponctuation. Relis tout à la fin.</p>
    <div class="texte-dicte">${phrases.map(p => `<p>${coupe(p)}</p>`).join("")}</div>
    <div class="h-p">Corrigé des exercices</div><ol class="corrige">${ex.map(e => `<li><b>${esc(e.bonne)}</b>${e.explication ? ` · ${esc(e.explication)}` : ""}</li>`).join("")}</ol>${pied("Page 3 · pour le parent")}</section>`;
}

/** Version papier « comme le modèle » : mots par catégorie, à retenir, exercices à trous, page dictée, page parent. */
function dicteePapierRiche(act, prenom) {
  const d = act.data, P = d.papier, titre = d.titre || act.titre || "Dictée";
  const trous = t => esc(t).replace(/_{2,}/g, '<span class="trou-c"></span>');
  const pied = n => `<div class="pied">Marelle · Les devoirs, case après case<span>${n}</span></div>`;
  const tete = (t, sous, droite = "") => `<div class="tete-papier"><div class="ligne-t"><div><div class="titre-p">${esc(t)}</div><div class="sous-p">${sous}</div></div><div class="sous-p">${droite}</div></div></div>`;
  const groupes = P.groupes?.length ? P.groupes : (d.phrases || []);
  const p1 = `<section class="page dictee-papier riche">${tete(titre, esc(prenom), "Date : ……………")}
    <div class="h-p">1. Les mots à savoir écrire</div>
    <div class="cadre-mots">${(P.mots || []).map(m => `<b>${esc(m.categorie)}</b><span>${esc(m.liste)}</span>`).join("")}</div>
    ${P.retenir ? `<div class="astuce-p">${esc(P.retenir)}</div>` : ""}
    ${P.sections.map((x, i) => `<div class="h-p">${i + 2}. ${esc(x.titre)}</div>${x.astuce ? `<div class="astuce-p">${esc(x.astuce)}</div>` : ""}<ol class="ex-c">${x.items.map(it => `<li>${trous(it.texte)}</li>`).join("")}</ol>`).join("")}
    ${pied("Page 1 · pour " + esc(prenom))}</section>`;
  const p2 = `<section class="page dictee-papier riche">${tete("La dictée", "Écris sous la dictée, puis relis-toi.", esc(prenom))}
    <div class="lignes">${"<div></div>".repeat(16)}</div>
    <div class="h-p">Ma relecture</div><div class="cadre">☐ J'ai vérifié les mots de la liste.<br>☐ J'ai vérifié les terminaisons des verbes.<br>☐ J'ai vérifié les accords (pluriels, féminin).<br>☐ J'ai vérifié les accents et la ponctuation.</div>
    ${pied("Page 2 · pour " + esc(prenom))}</section>`;
  const p3 = `<section class="page dictee-papier riche">${tete("Pour le parent", "Texte à dicter et corrigé. À garder de côté.", esc(titre))}
    <div class="h-p">Texte à dicter</div><div class="sous-p">Lis d'abord tout le texte une fois. Puis dicte groupe par groupe (marqués par <b class="cut">/</b>), deux fois chacun, en donnant la ponctuation. Relis tout à la fin.</div>
    <div class="texte-dicte"><p>${groupes.map(esc).join(' <b class="cut">/</b> ')}</p></div>
    ${P.surveiller ? `<div class="astuce-p">Points à surveiller : ${esc(P.surveiller)}</div>` : ""}
    <div class="h-p">Corrigé des exercices</div>
    <div class="corr-grille">${P.sections.map((x, i) => `<div><b>${i + 2}. ${esc(x.titre)}</b><ol>${x.items.map(it => `<li>${esc(it.reponse)}</li>`).join("")}</ol></div>`).join("")}</div>
    ${pied("Page 3 · pour le parent")}</section>`;
  return p1 + p2 + p3;
}
