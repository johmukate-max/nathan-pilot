/* Sécurité SAPIORA : avertit si l'enregistrement échoue, garde des copies, enrichit la mémoire et permet de remettre une copie. Ne supprime rien. */
(function () {
  // A. Avertir si l'enregistrement échoue
  let avertiEnregistrement = false;
  const enregistrer = Storage.prototype.setItem;
  Storage.prototype.setItem = function (cle, valeur) {
    try {
      return enregistrer.call(this, cle, valeur);
    } catch (e) {
      if (String(cle).startsWith("nathan-pilot-") && !avertiEnregistrement) {
        avertiEnregistrement = true;
        alert("Impossible d'enregistrer sur ce téléphone. Libérez de la place, puis réessayez.");
      }
      throw e;
    }
  };

  // B. Copies : données illisibles mises de côté, et bonne copie à jour
  const DONNEES = ["nathan-pilot-conversations", "nathan-pilot-favoris", "nathan-pilot-journal", "nathan-pilot-taches", "nathan-pilot-pilotage", "nathan-pilot-afaire"];
  const PREFIXE_COPIE = "nathan-pilot-sauvegarde-";
  const PREFIXE_BONNE = "nathan-pilot-bonne-copie-";
  const PREFIXE_AVANT = "nathan-pilot-avant-restauration-";
  const LIBELLES = { conversations: "Conversations", favoris: "Favoris", journal: "Journal", taches: "Tâches", pilotage: "Pilotage", afaire: "À faire" };
  const nomDe = cle => cle.replace("nathan-pilot-", "");

  function estLisible(texte) {
    try { JSON.parse(texte); return true; } catch (e) { return false; }
  }

  function copieDejaFaite(texte) {
    for (let i = 0; i < localStorage.length; i++) {
      const cle = localStorage.key(i);
      if (cle && cle.startsWith(PREFIXE_COPIE) && localStorage.getItem(cle) === texte) return true;
    }
    return false;
  }

  function sauvegarderIllisibles() {
    let copieCreee = false;
    DONNEES.forEach(cle => {
      let texte;
      try { texte = localStorage.getItem(cle); } catch (e) { return; }
      if (texte === null || estLisible(texte) || copieDejaFaite(texte)) return;
      try {
        localStorage.setItem(PREFIXE_COPIE + nomDe(cle) + "-" + Date.now(), texte);
        copieCreee = true;
      } catch (e) {}
    });
    if (copieCreee) {
      alert("Une donnée de l'application n'a pas pu être lue. Une copie de secours a été gardée sur ce téléphone. Rien n'a été effacé.");
    }
  }

  function sauverBonnesCopies() {
    DONNEES.forEach(cle => {
      let texte;
      try { texte = localStorage.getItem(cle); } catch (e) { return; }
      if (texte === null || !estLisible(texte)) return;
      const copie = PREFIXE_BONNE + nomDe(cle);
      try {
        if (localStorage.getItem(copie) !== texte) localStorage.setItem(copie, texte);
      } catch (e) {}
    });
  }

  sauvegarderIllisibles();
  sauverBonnesCopies();

  // C. Mémoire plus riche : 10 conversations, et 2 favoris au maximum
  const LIMITE_MEMOIRE = 2000;
  const coupe = (t, n) => String(t || "").replace(/\s+/g, " ").trim().slice(0, n);

  window.resumeMemoire = function () {
    try {
      if (localStorage.getItem("nathan-pilot-memoire") !== "on") return "";
      const liste = typeof conversations !== "undefined" && Array.isArray(conversations) ? conversations : [];
      const actuelle = typeof courante !== "undefined" && courante ? courante : null;
      const autres = liste
        .filter(c => c && Array.isArray(c.messages) && c.messages.length && !(actuelle && c.id === actuelle.id))
        .slice(-10);
      if (!autres.length) return "";

      const lignes = [];
      let total = 0;
      for (const c of autres.slice().reverse()) {
        const question = (c.messages.find(m => m.role === "user") || {}).content;
        const reponse = c.messages.slice().reverse().find(m => m.role === "assistant");
        let ligne = "- Sujet : " + coupe(c.titre || "Conversation", 30) + ". Question : " + coupe(question, 60);
        if (reponse) ligne += ". Réponse : " + coupe(reponse.content, 60);
        if (total + ligne.length + 1 > LIMITE_MEMOIRE) break;
        lignes.unshift(ligne);
        total += ligne.length + 1;
      }

      const favs = typeof favoris !== "undefined" && Array.isArray(favoris) ? favoris.slice(-2) : [];
      const lignesFav = favs.map(f => "- " + coupe(f && f.question, 80)).filter(l => l.length > 2);
      if (lignesFav.length) {
        const bloc = "Favoris gardés :\n" + lignesFav.join("\n");
        if (total + bloc.length + 1 <= LIMITE_MEMOIRE) lignes.push(bloc);
      }
      return lignes.join("\n");
    } catch (e) {
      return "";
    }
  };

  // D. Remettre une bonne copie, après avoir gardé l'état actuel
  function restaurables() {
    return DONNEES.filter(cle => {
      try { return localStorage.getItem(PREFIXE_BONNE + nomDe(cle)) !== null; } catch (e) { return false; }
    });
  }

  function restaurer(cle) {
    const bonne = localStorage.getItem(PREFIXE_BONNE + nomDe(cle));
    if (bonne === null) return;
    if (!confirm("Remettre la copie de « " + LIBELLES[nomDe(cle)] + " » ? Ce qui est enregistré maintenant sera d'abord gardé dans une copie.")) return;
    try {
      const actuel = localStorage.getItem(cle);
      if (actuel !== null) localStorage.setItem(PREFIXE_AVANT + nomDe(cle) + "-" + Date.now(), actuel);
    } catch (e) {
      alert("Impossible de garder l'état actuel. Rien n'a été remis.");
      return;
    }
    try {
      localStorage.setItem(cle, bonne);
    } catch (e) {
      alert("Impossible de remettre la copie. Rien n'a été effacé.");
      return;
    }
    alert("Copie remise. L'application va se recharger.");
    location.reload();
  }

  function ajouterCarteRestauration() {
    if (document.getElementById("carte-restauration")) return;
    const titres = Array.from(document.querySelectorAll(".q")).filter(q => q.textContent.trim() === "Mes données");
    if (!titres.length) return;
    const dispo = restaurables();
    if (!dispo.length) return;
    const carte = document.createElement("div");
    carte.className = "carte";
    carte.id = "carte-restauration";
    const titre = document.createElement("div");
    titre.className = "q";
    titre.textContent = "Copie de secours";
    carte.appendChild(titre);
    const texte = document.createElement("div");
    texte.className = "r";
    texte.textContent = "Si une donnée a été abîmée, tu peux la remettre ici. Rien n'est effacé sans copie.";
    carte.appendChild(texte);
    dispo.forEach(cle => {
      const b = document.createElement("button");
      b.className = "bouton-choix";
      b.textContent = "Remettre « " + LIBELLES[nomDe(cle)] + " »";
      b.onclick = () => restaurer(cle);
      carte.appendChild(b);
    });
    const parent = titres[0].closest(".carte");
    if (parent) parent.after(carte);
  }

  // Affichage : texte corrigé et carte de restauration
  const ANCIEN_TEXTE = "3 dernières conversations";
  const NOUVEAU_TEXTE = "10 dernières conversations";
  function corrigerTexte() {
    const marche = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = marche.nextNode())) {
      const parent = n.parentElement;
      if (!parent || parent.closest("script,style,textarea")) continue;
      if (n.nodeValue.includes(ANCIEN_TEXTE)) n.nodeValue = n.nodeValue.split(ANCIEN_TEXTE).join(NOUVEAU_TEXTE);
    }
  }
  function surAffichage() {
    corrigerTexte();
    ajouterCarteRestauration();
  }
  surAffichage();
  new MutationObserver(surAffichage).observe(document.body, { childList: true, subtree: true });
})();
