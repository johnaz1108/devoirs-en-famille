// Moteur des activités interactives : cours + exercices, correction immédiate, score.
import { esc } from "./util.js";

const norm = s => String(s ?? "").toLowerCase().normalize("NFC").replace(/[’']/g, "'").replace(/\s+/g, " ").replace(/[.!?;:,\s]+$/, "").replace(/,/g, ".").trim();
const sansAccent = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "");

export function parler(texte, lent) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texte);
    u.lang = "fr-FR"; u.rate = lent ? 0.7 : 0.95;
    const v = speechSynthesis.getVoices().find(v => v.lang?.startsWith("fr"));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch {}
}
const ecoute = (t, age) => age < 9 ? `<button class="mini" data-say="${esc(t)}" aria-label="Écouter">🔊</button>` : "";

export function coursHTML(cours) {
  return (cours || []).map(c => `<article class="carte-cours">
    <h3>${esc(c.titre)}</h3>
    ${(c.definitions || []).map(d => `<div class="def"><strong>${esc(d.mot)}</strong> : ${esc(d.def)}</div>`).join("")}
    ${c.essentiel?.length ? `<h4>L'essentiel</h4><ul>${c.essentiel.map(e => `<li>${esc(e)}</li>`).join("")}</ul>` : ""}
    ${(c.methodes || []).map(m => `<h4>Méthode : ${esc(m.titre)}</h4><ol>${m.etapes.map(e => `<li>${esc(e)}</li>`).join("")}</ol>`).join("")}
    ${c.pieges?.length ? `<div class="piege"><h4>Pièges à éviter</h4><ul>${c.pieges.map(e => `<li>${esc(e)}</li>`).join("")}</ul></div>` : ""}
    ${c.exemple ? `<div class="exemple"><h4>Exemple</h4><p>${esc(c.exemple)}</p></div>` : ""}
  </article>`).join("");
}

/**
 * Joue une activité dans el. opts : {age, prenom, deja: résultats précédents, onFin(resultats)}
 * Les exercices dictee utilisent le champ bonne comme phrase.
 */
export function jouer(el, act, opts = {}) {
  const items = act.exercices || [];
  const rep = opts.deja?.details ? [...opts.deja.details] : [];
  const age = opts.age || 10;
  el.innerHTML = `
    ${act.intro ? `<p class="intro">${esc(act.intro)} ${ecoute(act.intro, age)}</p>` : ""}
    ${act.cours?.length ? `<details class="bloc-cours" ${opts.ouvrirCours ? "open" : ""}><summary>Le cours</summary>${coursHTML(act.cours)}</details>` : ""}
    <div class="progress" aria-hidden="true"><i></i></div>
    <ol class="items">${items.map((it, i) => `<li class="item" data-i="${i}">${itemHTML(it, i, age)}</li>`).join("")}</ol>
    <div class="fin" hidden></div>`;
  const maj = () => {
    const faits = rep.filter(Boolean).length;
    el.querySelector(".progress i").style.width = (items.length ? faits / items.length * 100 : 0) + "%";
    if (faits === items.length && items.length) finir();
  };
  function finir() {
    const ok = rep.filter(r => r?.ok).length;
    const f = el.querySelector(".fin"); f.hidden = false;
    const pct = ok / items.length;
    f.innerHTML = `<h3>${pct >= .8 ? "Bravo" : pct >= .5 ? "Bien joué" : "Courage"}${opts.prenom ? " " + esc(opts.prenom) : ""} !</h3><p class="score"><b>${ok}</b> / ${items.length}</p><p>${pct >= .8 ? "Tu maîtrises." : pct >= .5 ? "Encore un petit effort sur les questions en orange." : "Relis le cours, puis refais les questions en orange."}</p>`;
    opts.onFin?.({ score: ok, total: items.length, details: rep, date: new Date().toISOString() });
  }
  // Réponses déjà données (reprise)
  rep.forEach((r, i) => { if (r) montrer(i, r.ok, r.reponse, true) });
  maj();

  el.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.say != null) return parler(b.dataset.say, b.dataset.lent != null);
    const li = b.closest(".item"); if (!li) return;
    const i = +li.dataset.i, it = items[i];
    if (b.dataset.indice != null) { li.querySelector(".indice").hidden = false; b.hidden = true; return }
    if (rep[i]) return;
    if (b.dataset.choix != null) return repondre(i, b.dataset.choix, norm(b.dataset.choix) === norm(it.bonne));
    if (b.dataset.valider != null) {
      const v = li.querySelector("input,textarea").value.trim(); if (!v) return;
      if (it.type === "dictee") return repondre(i, v, norm(v) === norm(it.bonne));
      const ok = [it.bonne, ...(it.accepte || [])].some(a => norm(a) === norm(v) || (age < 9 && sansAccent(norm(a)) === sansAccent(norm(v))));
      return repondre(i, v, ok);
    }
    if (b.dataset.fini != null) { li.querySelector(".autocorr").hidden = false; li.querySelector(".corr-papier").hidden = false; b.hidden = true; return }
    if (b.dataset.auto != null) return repondre(i, b.dataset.auto === "1" ? "réussi sur papier" : "à revoir sur papier", b.dataset.auto === "1");
  });
  el.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); e.target.closest(".item").querySelector("[data-valider]")?.click() } });

  function repondre(i, reponse, ok) { rep[i] = { consigne: items[i].consigne, reponse, ok }; montrer(i, ok, reponse); opts.onReponse?.(rep); maj() }
  function montrer(i, ok, reponse, reprise) {
    const it = items[i], li = el.querySelector(`.item[data-i="${i}"]`);
    li.classList.add(ok ? "ok" : "ko");
    li.querySelectorAll("button[data-choix]").forEach(b => { if (norm(b.dataset.choix) === norm(it.bonne)) b.classList.add("juste"); else if (b.dataset.choix === reponse) b.classList.add("faux"); b.disabled = true });
    li.querySelectorAll("input,textarea").forEach(x => { if (reprise) x.value = reponse; x.disabled = true });
    li.querySelectorAll("[data-valider],[data-indice],[data-auto],[data-fini]").forEach(b => b.hidden = true);
    const c = li.querySelector(".corr"); c.hidden = false;
    c.innerHTML = `<b>${ok ? "Juste !" : "Pas tout à fait."}</b> ${it.type === "dictee" ? `<span class="diff">${diff(reponse, it.bonne)}</span><br>La phrase : <em>${esc(it.bonne)}</em>` : it.type !== "papier" && !ok ? `La réponse : <em>${esc(it.bonne)}</em>.` : ""} ${esc(it.explication || "")}`;
  }
}

function itemHTML(it, i, age) {
  const indice = it.indice ? `<button class="mini" data-indice>💡 Indice</button><p class="indice" hidden>${esc(it.indice)}</p>` : "";
  let body = "";
  if (it.type === "qcm" || it.type === "vraifaux") {
    const ch = it.type === "vraifaux" ? ["Vrai", "Faux"] : it.choix;
    body = `<div class="choix">${ch.map(c => `<button class="opt" data-choix="${esc(c)}">${esc(c)}</button>`).join("")}</div>`;
  } else if (it.type === "saisie") {
    body = `<div class="saisie"><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Ta réponse"><button class="btn k" data-valider>Valider</button></div>`;
  } else if (it.type === "dictee") {
    body = `<div class="dictee-ctl"><button class="btn alt" data-say="${esc(it.bonne)}">🔊 Écouter</button><button class="btn alt" data-say="${esc(it.bonne)}" data-lent>🐢 Plus lentement</button></div>
      <textarea rows="3" autocomplete="off" spellcheck="false" autocapitalize="sentences" aria-label="La phrase"></textarea><button class="btn k" data-valider>Valider</button>`;
  } else {
    body = `<p class="note">À faire sur ta feuille.</p><button class="btn k" data-fini>J'ai fini sur ma feuille</button>
      <div class="corr-papier" hidden><b>Correction :</b> ${esc(it.bonne)}</div>
      <div class="autocorr" hidden><p>Compare avec ta feuille :</p><button class="btn k" data-auto="1">J'ai réussi</button> <button class="btn alt" data-auto="0">À revoir</button></div>`;
  }
  return `<p class="q"><span class="num">${i + 1}</span> ${esc(it.consigne)} ${ecoute(it.consigne, age)}</p>${body}${indice}<p class="corr" hidden></p>`;
}

// Différence mot à mot pour la dictée
function diff(a, b) {
  const x = String(a).split(/\s+/), y = String(b).split(/\s+/);
  return x.map((w, i) => norm(w) === norm(y[i] ?? "") ? esc(w) : `<mark>${esc(w)}</mark>`).join(" ");
}

export function resumeResultats(r) {
  if (!r) return "Pas encore fait.";
  return r.details.filter(Boolean).map((d, i) => `${i + 1}. ${d.consigne} → « ${d.reponse} » ${d.ok ? "(juste)" : "(faux)"}`).join("\n") + `\nScore : ${r.score}/${r.total}`;
}
