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
