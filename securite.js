/* Sécurité SAPIORA : avertit si l'enregistrement échoue, garde une copie des données illisibles, et enrichit la mémoire. Ne supprime rien. */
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

  // B. Garder une copie des données illisibles, sans rien effacer
  const DONNEES = ["nathan-pilot-conversations", "nathan-pilot-favoris", "nathan-pilot-journal", "nathan-pilot-taches", "nathan-pilot-pilotage", "nathan-pilot-afaire"];
  const PREFIXE_COPIE = "nathan-pilot-sauvegarde-";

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
        localStorage.setItem(PREFIXE_COPIE + cle.replace("nathan-pilot-", "") + "-" + Date.now(), texte);
        copieCreee = true;
      } catch (e) {}
    });
    if (copieCreee) {
      alert("Une donnée de l'application n'a pas pu être lue. Une copie de secours a été gardée sur ce téléphone. Rien n'a été effacé.");
    }
  }

  sauvegarderIllisibles();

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

  // Texte affiché : « 3 dernières conversations » devient « 10 dernières conversations »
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
  corrigerTexte();
  new MutationObserver(corrigerTexte).observe(document.body, { childList: true, subtree: true });
})();
