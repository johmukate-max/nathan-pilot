/* Nathan Pilot v=17 : menu, Pilotage, Connecteurs, Outils simples */
(function () {
  const CLE_PIL = "nathan-pilot-pilotage";
  const CLE_AF = "nathan-pilot-afaire";
  const lire = cle => { try { return JSON.parse(localStorage.getItem(cle) || "[]"); } catch (e) { return []; } };
  const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { alert("Impossible d'enregistrer sur ce téléphone."); } };
  let taches = lire(CLE_PIL), choses = lire(CLE_AF), finMinuteur = 0;

  const style = document.createElement("style");
  style.textContent = ".champ{display:block;width:100%;margin-bottom:8px;border-radius:16px;color-scheme:dark}.fait{text-decoration:line-through;color:#bdbdbd}.plein{background:#2F8BFF;border-color:#2F8BFF}";
  document.head.appendChild(style);

  function el(type, classe, texte) {
    const e = document.createElement(type);
    if (classe) e.className = classe;
    if (texte) e.textContent = texte;
    return e;
  }
  function bouton(texte, action, classe) {
    const b = el("button", classe || "bouton-danger", texte);
    b.onclick = action;
    return b;
  }
  function champ(type, aide) {
    const c = el("input", "champ");
    c.type = type;
    c.placeholder = aide;
    c.setAttribute("aria-label", aide);
    return c;
  }
  function carte(titre) {
    const c = el("div", "carte");
    c.appendChild(el("div", "q", titre));
    fil.appendChild(c);
    return c;
  }
  function page(titre) {
    fil.innerHTML = "";
    rapides.style.display = "none";
    fil.appendChild(el("div", "titre-page", titre));
  }

  function pilotage() {
    page("Pilotage");
    const ajout = carte("Nouvelle tâche");
    const nom = champ("text", "Que faut-il faire ?");
    const quand = champ("datetime-local", "Date et heure");
    ajout.append(nom, quand, bouton("Ajouter", () => {
      if (!nom.value.trim()) return alert("Écrivez d'abord la tâche.");
      taches.push({ id: Date.now(), nom: nom.value.trim(), quand: quand.value, fait: false, sonne: false });
      ecrire(CLE_PIL, taches);
      pilotage();
    }, "bouton-danger plein"));
    ajout.appendChild(el("small", "", "Le rappel marche seulement si Nathan Pilot reste ouvert dans Chrome."));
    if (!taches.length) fil.appendChild(el("div", "vide", "Aucune tâche. Ajoutez la première ci-dessus."));
    taches.slice().sort((a, b) => (a.quand || "9").localeCompare(b.quand || "9")).forEach(t => {
      const c = carte(t.nom);
      if (t.fait) c.firstChild.classList.add("fait");
      c.appendChild(el("small", "", t.quand ? new Date(t.quand).toLocaleString("fr-FR") : "Sans date"));
      c.append(
        bouton(t.fait ? "Remettre à faire" : "Marquer comme fait", () => { t.fait = !t.fait; ecrire(CLE_PIL, taches); pilotage(); }),
        bouton("Supprimer", () => {
          if (!confirm("Supprimer cette tâche ?")) return;
          taches = taches.filter(x => x !== t);
          ecrire(CLE_PIL, taches);
          pilotage();
        })
      );
    });
  }

  function connecteurs() {
    page("Connecteurs");
    ["Facebook", "YouTube", "Instagram", "TikTok", "WhatsApp", "Telegram"].forEach(n => {
      carte(n).appendChild(el("small", "", "Pas encore branché"));
    });
  }

  function outils() {
    page("Outils simples");
    const calc = carte("Calculatrice");
    const exp = champ("text", "Exemple : 12*3+5");
    const res = el("div", "r");
    calc.append(exp, bouton("Calculer", () => {
      const s = exp.value.replace(/,/g, ".").replace(/[x×]/g, "*").replace(/÷/g, "/").trim();
      let v = NaN;
      if (/^[\d+\-*/(). ]+$/.test(s) && !/\*\*|\/\//.test(s)) {
        try { v = Function("return (" + s + ")")(); } catch (e) {}
      }
      res.textContent = Number.isFinite(v) ? "Résultat : " + Math.round(v * 1e8) / 1e8 : "Calcul non compris.";
    }), res);

    const min = carte("Minuteur");
    const duree = champ("number", "Nombre de minutes");
    const reste = el("div", "r");
    reste.id = "reste";
    min.append(duree, bouton("Démarrer", () => {
      const m = Number(duree.value);
      if (!(m > 0)) return alert("Écrivez un nombre de minutes.");
      finMinuteur = Date.now() + m * 60000;
      verifier();
    }), bouton("Arrêter", () => { finMinuteur = 0; reste.textContent = ""; }), reste);

    const liste = carte("Choses à faire");
    const nouv = champ("text", "Écrire ici");
    liste.append(nouv, bouton("Ajouter", () => {
      if (!nouv.value.trim()) return;
      choses.push({ nom: nouv.value.trim(), fait: false });
      ecrire(CLE_AF, choses);
      outils();
    }));
    choses.forEach(x => {
      const ligne = el("div", "ligne");
      ligne.style.marginTop = "8px";
      ligne.append(
        bouton(x.nom, () => { x.fait = !x.fait; ecrire(CLE_AF, choses); outils(); }, "titre" + (x.fait ? " fait" : "")),
        bouton("✕", () => {
          if (!confirm("Supprimer ?")) return;
          choses = choses.filter(y => y !== x);
          ecrire(CLE_AF, choses);
          outils();
        }, "suppr")
      );
      liste.appendChild(ligne);
    });
  }

  function verifier() {
    if (finMinuteur) {
      const s = Math.ceil((finMinuteur - Date.now()) / 1000);
      const zone = $("reste");
      if (s <= 0) {
        finMinuteur = 0;
        if (zone) zone.textContent = "Terminé !";
        alert("Le minuteur est terminé.");
      } else if (zone) {
        zone.textContent = "Reste : " + Math.floor(s / 60) + " min " + (s % 60) + " s";
      }
    }
    taches.forEach(t => {
      if (t.quand && !t.fait && !t.sonne && new Date(t.quand) <= new Date()) {
        t.sonne = true;
        ecrire(CLE_PIL, taches);
        alert("Rappel : " + t.nom);
      }
    });
  }
  setInterval(verifier, 1000);

  const tiroir = $("tiroir"), auteur = $("auteur");
  tiroir.querySelectorAll("button").forEach(b => b.remove());
  [
    ["🏠 Accueil", accueil],
    ["💬 Conversations", listeConversations],
    ["🗓️ Pilotage", pilotage],
    ["🔌 Connecteurs", connecteurs],
    ["🧰 Outils simples", outils],
    ["📅 Verset du jour (bientôt)", pageBientot],
    ["⭐ Favoris", listeFavoris],
    ["⚙️ Paramètres", listeParametres]
  ].forEach(([nom, action]) => {
    tiroir.insertBefore(bouton(nom, () => { document.body.classList.remove("ouvert"); action(); }, "tir"), auteur);
  });
  $("b2").onclick = pilotage;
  $("r2").onclick = pilotage;

})();
